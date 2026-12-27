from indo_air.config import (
    ACTIVE_ANALYSIS_DAYS,
    AIR_QUALITY_VARS,
    BRONZE_RETENTION_DAYS,
    CITIES,
    CITY_BY_ID,
    ERA5_LAG_DAYS,
    PHYSICAL_BOUNDS,
    WEATHER_VARS,
    WHO_PM25_24H_GUIDELINE,
)


def test_city_registry_matches_spec() -> None:
    assert len(CITIES) == 15
    assert len(CITY_BY_ID) == 15
    wita_ids = {c.city_id for c in CITIES if c.utc_offset_hours == 8}
    assert wita_ids == {"denpasar", "makassar", "balikpapan", "manado"}
    for city in CITIES:
        assert -11.0 <= city.latitude <= 6.0
        assert 95.0 <= city.longitude <= 141.0
        assert (city.iana_timezone, city.utc_offset_hours) in {
            ("Asia/Jakarta", 7),
            ("Asia/Makassar", 8),
        }


def test_api_variable_and_window_constants() -> None:
    assert len(AIR_QUALITY_VARS) == 7
    assert len(WEATHER_VARS) == 7
    assert BRONZE_RETENTION_DAYS == 187
    assert ACTIVE_ANALYSIS_DAYS == 180
    assert ERA5_LAG_DAYS == 6
    assert WHO_PM25_24H_GUIDELINE == 15.0
    assert PHYSICAL_BOUNDS["pm2_5"] == (0.0, 1500.0)
    assert PHYSICAL_BOUNDS["relative_humidity_2m"] == (0.0, 100.0)
