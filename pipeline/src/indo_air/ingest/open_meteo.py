"""Open-Meteo Air Quality, ERA5 Archive, and Weather Forecast hourly fetchers."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from typing import Any

from indo_air.config import (
    AIR_QUALITY_VARS,
    OPEN_METEO_AIR_QUALITY_URL,
    OPEN_METEO_WEATHER_ERA5_URL,
    OPEN_METEO_WEATHER_FORECAST_URL,
    WEATHER_VARS,
    CitySpec,
)
from indo_air.ingest.client import OpenMeteoClient


def latest_completed_utc_hour(now_utc: datetime | None = None) -> datetime:
    """Return the latest fully elapsed UTC hour strictly before current UTC time."""
    ref = datetime.now(UTC) if now_utc is None else now_utc.astimezone(UTC)
    return ref.replace(minute=0, second=0, microsecond=0) - timedelta(hours=1)


def _parse_utc_hour(raw_time: str) -> datetime:
    parsed = datetime.fromisoformat(raw_time)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def _to_nullable_float(value: Any) -> float | None:
    if value is None:
        return None
    return float(value)


def _normalize_hourly_payload(
    *,
    payload: dict[str, Any],
    city: CitySpec,
    variables: tuple[str, ...],
    source_api: str,
    cutoff_utc: datetime,
    ingested_at_utc: datetime,
) -> list[dict[str, Any]]:
    hourly = payload.get("hourly")
    if not isinstance(hourly, dict):
        return []
    times = hourly.get("time")
    if not isinstance(times, list):
        return []

    series_by_var = {var: hourly.get(var) for var in variables}
    rows: list[dict[str, Any]] = []
    for idx, raw_time in enumerate(times):
        ts_utc = _parse_utc_hour(str(raw_time))
        if ts_utc > cutoff_utc:
            continue
        row: dict[str, Any] = {
            "city_id": city.city_id,
            "timestamp_utc": ts_utc,
            "_ingested_at_utc": ingested_at_utc,
            "_source_api": source_api,
        }
        for var in variables:
            values = series_by_var[var]
            raw_val = values[idx] if isinstance(values, list) and idx < len(values) else None
            row[var] = _to_nullable_float(raw_val)
        rows.append(row)
    return rows


def fetch_air_quality(
    client: OpenMeteoClient,
    city: CitySpec,
    start_date: date,
    end_date: date,
    *,
    now_utc: datetime | None = None,
) -> list[dict[str, Any]]:
    """Fetch hourly CAMS global air-quality measurements for one city in UTC."""
    ingested_at = datetime.now(UTC) if now_utc is None else now_utc.astimezone(UTC)
    cutoff_utc = latest_completed_utc_hour(ingested_at)
    payload = client.get_json(
        OPEN_METEO_AIR_QUALITY_URL,
        {
            "latitude": city.latitude,
            "longitude": city.longitude,
            "hourly": ",".join(AIR_QUALITY_VARS),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "timezone": "GMT",
        },
    )
    return _normalize_hourly_payload(
        payload=payload,
        city=city,
        variables=AIR_QUALITY_VARS,
        source_api="open_meteo_air_quality",
        cutoff_utc=cutoff_utc,
        ingested_at_utc=ingested_at,
    )


def fetch_weather_era5(
    client: OpenMeteoClient,
    city: CitySpec,
    start_date: date,
    end_date: date,
    *,
    now_utc: datetime | None = None,
) -> list[dict[str, Any]]:
    """Fetch hourly ECMWF ERA5 reanalysis weather measurements for one city in UTC."""
    ingested_at = datetime.now(UTC) if now_utc is None else now_utc.astimezone(UTC)
    cutoff_utc = latest_completed_utc_hour(ingested_at)
    payload = client.get_json(
        OPEN_METEO_WEATHER_ERA5_URL,
        {
            "latitude": city.latitude,
            "longitude": city.longitude,
            "hourly": ",".join(WEATHER_VARS),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "timezone": "GMT",
        },
    )
    return _normalize_hourly_payload(
        payload=payload,
        city=city,
        variables=WEATHER_VARS,
        source_api="open_meteo_era5",
        cutoff_utc=cutoff_utc,
        ingested_at_utc=ingested_at,
    )


def fetch_weather_forecast(
    client: OpenMeteoClient,
    city: CitySpec,
    past_days: int = 10,
    *,
    now_utc: datetime | None = None,
) -> list[dict[str, Any]]:
    """Fetch recent hourly forecast actuals to bridge the ~5-day ERA5 publication lag."""
    ingested_at = datetime.now(UTC) if now_utc is None else now_utc.astimezone(UTC)
    cutoff_utc = latest_completed_utc_hour(ingested_at)
    payload = client.get_json(
        OPEN_METEO_WEATHER_FORECAST_URL,
        {
            "latitude": city.latitude,
            "longitude": city.longitude,
            "hourly": ",".join(WEATHER_VARS),
            "past_days": past_days,
            "forecast_days": 1,
            "timezone": "GMT",
        },
    )
    return _normalize_hourly_payload(
        payload=payload,
        city=city,
        variables=WEATHER_VARS,
        source_api="open_meteo_forecast",
        cutoff_utc=cutoff_utc,
        ingested_at_utc=ingested_at,
    )
