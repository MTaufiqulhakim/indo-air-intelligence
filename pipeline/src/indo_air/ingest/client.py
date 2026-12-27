"""Resilient HTTP client for Open-Meteo endpoints with retry, backoff, and pacing."""

from __future__ import annotations

import random
import time
from collections.abc import Callable
from typing import Any

import httpx

RETRYABLE_STATUS_CODES = frozenset({429, 500, 502, 503, 504})


class OpenMeteoClient:
    """Bounded-retry httpx client tuned for Open-Meteo rate limits."""

    def __init__(
        self,
        *,
        timeout: float = 30.0,
        max_retries: int = 5,
        base_backoff: float = 1.0,
        min_delay_s: float = 0.15,
        transport: httpx.BaseTransport | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
    ) -> None:
        self._max_retries = max_retries
        self._base_backoff = base_backoff
        self._min_delay_s = min_delay_s
        self._sleep_fn = sleep_fn
        self._last_request_at = 0.0
        self._client = httpx.Client(
            timeout=timeout,
            transport=transport,
            headers={"User-Agent": "indo-air-intelligence/0.1 (+open-meteo-elt)"},
        )

    def __enter__(self) -> OpenMeteoClient:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def close(self) -> None:
        self._client.close()

    def _pace(self) -> None:
        if self._min_delay_s <= 0:
            return
        elapsed = time.monotonic() - self._last_request_at
        if elapsed < self._min_delay_s and self._last_request_at > 0:
            self._sleep_fn(self._min_delay_s - elapsed)

    def _retry_delay(self, attempt: int, response: httpx.Response | None) -> float:
        if response is not None:
            retry_after = response.headers.get("Retry-After")
            if retry_after is not None:
                try:
                    return max(0.0, float(retry_after))
                except ValueError:
                    pass
        jitter = random.uniform(0.0, 0.5 * self._base_backoff)
        return float(self._base_backoff * (2**attempt) + jitter)

    def get_json(self, url: str, params: dict[str, Any]) -> dict[str, Any]:
        last_exc: Exception | None = None
        for attempt in range(self._max_retries + 1):
            self._pace()
            self._last_request_at = time.monotonic()
            try:
                response = self._client.get(url, params=params)
            except httpx.TransportError as exc:
                last_exc = exc
                if attempt >= self._max_retries:
                    raise
                self._sleep_fn(self._retry_delay(attempt, None))
                continue

            if response.status_code in RETRYABLE_STATUS_CODES:
                if attempt >= self._max_retries:
                    response.raise_for_status()
                self._sleep_fn(self._retry_delay(attempt, response))
                continue

            response.raise_for_status()
            payload = response.json()
            if not isinstance(payload, dict):
                msg = f"Expected JSON object from {url}, got {type(payload).__name__}"
                raise ValueError(msg)
            return payload

        if last_exc is not None:
            raise last_exc
        raise RuntimeError(f"Exhausted retries requesting {url}")
