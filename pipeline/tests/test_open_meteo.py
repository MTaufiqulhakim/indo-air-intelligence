from datetime import UTC, date, datetime

import httpx
import pytest
import respx

from indo_air.config import (
    CITY_BY_ID,
    OPEN_METEO_AIR_QUALITY_URL,
    OPEN_METEO_WEATHER_ERA5_URL,
    OPEN_METEO_WEATHER_FORECAST_URL,
)
from indo_air.ingest.client import OpenMeteoClient
from indo_air.ingest.open_meteo import (
    fetch_air_quality,
    fetch_weather_era5,
    fetch_weather_forecast,
    latest_completed_utc_hour,
)


def test_client_retries_on_429_and_503_then_succeeds() -> None:
    sleeps: list[float] = []
    with respx.mock(assert_all_called=True) as mock:
        route = mock.get("https://example.test/data").mock(
            side_effect=[
                httpx.Response(429, headers={"Retry-After": "0.1"}),
                httpx.Response(503),
                httpx.Response(200, json={"ok": True}),
            ]
        )
        with OpenMeteoClient(
            max_retries=4,
            base_backoff=0.01,
            min_delay_s=0.0,
            sleep_fn=sleeps.append,
        ) as client:
            payload = client.get_json("https://example.test/data", {"k": "v"})

    assert payload == {"ok": True}
    assert route.call_count == 3
    assert len(sleeps) == 2


def test_client_fails_fast_on_400_without_retry() -> None:
    with respx.mock(assert_all_called=True) as mock:
        route = mock.get("https://example.test/bad").mock(
            return_value=httpx.Response(400, json={"error": True, "reason": "bad param"})
        )
        with (
            OpenMeteoClient(max_retries=4, min_delay_s=0.0, sleep_fn=lambda _: None) as client,
            pytest.raises(httpx.HTTPStatusError),
        ):
            client.get_json("https://example.test/bad", {})

    assert route.call_count == 1


def test_fetch_air_quality_trims_future_hours_and_preserves_nulls() -> None:
    now_utc = datetime(2026, 6, 15, 10, 25, tzinfo=UTC)
    assert latest_completed_utc_hour(now_utc) == datetime(2026, 6, 15, 9, 0, tzinfo=UTC)

    city = CITY_BY_ID["jakarta"]
    with respx.mock(assert_all_called=True) as mock:
        route = mock.get(OPEN_METEO_AIR_QUALITY_URL).mock(
            return_value=httpx.Response(
                200,
                json={
                    "hourly": {
                        "time": [
                            "2026-06-15T08:00",
                            "2026-06-15T09:00",
                            "2026-06-15T10:00",
                            "2026-06-15T11:00",
                        ],
                        "pm2_5": [28.4, None, 31.2, 33.0],
                        "pm10": [45.0, 41.0, 50.0, 52.0],
                        "nitrogen_dioxide": [19.2, 18.0, 17.5, 16.0],
                        "sulphur_dioxide": [6.1, 5.9, 6.2, 6.5],
                        "ozone": [34.0, 36.0, 40.0, 42.0],
                        "carbon_monoxide": [420.0, None, 410.0, 390.0],
                        "us_aqi": [85.0, 82.0, 90.0, 92.0],
                    }
                },
            )
        )
        with OpenMeteoClient(min_delay_s=0.0, sleep_fn=lambda _: None) as client:
            rows = fetch_air_quality(
                client,
                city,
                date(2026, 6, 15),
                date(2026, 6, 15),
                now_utc=now_utc,
            )

    req_params = route.calls[0].request.url.params
    assert req_params["timezone"] == "GMT"
    assert len(rows) == 2
    assert rows[0]["timestamp_utc"] == datetime(2026, 6, 15, 8, 0, tzinfo=UTC)
    assert rows[0]["pm2_5"] == 28.4
    assert rows[1]["timestamp_utc"] == datetime(2026, 6, 15, 9, 0, tzinfo=UTC)
    assert rows[1]["pm2_5"] is None
    assert rows[1]["carbon_monoxide"] is None
    assert rows[1]["_source_api"] == "open_meteo_air_quality"
    assert rows[1]["_ingested_at_utc"].tzinfo == UTC


def test_fetch_weather_era5_and_forecast_attach_source_metadata() -> None:
    now_utc = datetime(2026, 6, 15, 10, 15, tzinfo=UTC)
    city = CITY_BY_ID["makassar"]
    hourly_payload = {
        "hourly": {
            "time": ["2026-06-15T08:00", "2026-06-15T10:00"],
            "temperature_2m": [29.4, 30.1],
            "relative_humidity_2m": [78.0, 74.0],
            "precipitation": [0.0, 1.2],
            "wind_speed_10m": [8.5, 10.2],
            "wind_direction_10m": [140.0, 145.0],
            "surface_pressure": [1010.5, 1010.0],
            "shortwave_radiation": [220.0, 480.0],
        }
    }
    with respx.mock(assert_all_called=True) as mock:
        era5_route = mock.get(OPEN_METEO_WEATHER_ERA5_URL).mock(
            return_value=httpx.Response(200, json=hourly_payload)
        )
        fc_route = mock.get(OPEN_METEO_WEATHER_FORECAST_URL).mock(
            return_value=httpx.Response(200, json=hourly_payload)
        )
        with OpenMeteoClient(min_delay_s=0.0, sleep_fn=lambda _: None) as client:
            era5_rows = fetch_weather_era5(
                client,
                city,
                date(2026, 6, 1),
                date(2026, 6, 15),
                now_utc=now_utc,
            )
            fc_rows = fetch_weather_forecast(client, city, past_days=10, now_utc=now_utc)

    assert era5_route.calls[0].request.url.params["timezone"] == "GMT"
    assert fc_route.calls[0].request.url.params["timezone"] == "GMT"
    assert fc_route.calls[0].request.url.params["past_days"] == "10"
    assert fc_route.calls[0].request.url.params["forecast_days"] == "1"
    assert len(era5_rows) == 1
    assert era5_rows[0]["_source_api"] == "open_meteo_era5"
    assert len(fc_rows) == 1
    assert fc_rows[0]["_source_api"] == "open_meteo_forecast"
    assert fc_rows[0]["city_id"] == "makassar"
