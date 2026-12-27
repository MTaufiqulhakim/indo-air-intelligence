"""Canonical configuration, 15-city registry, API endpoints, and domain constants."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

CorridorType = Literal[
    "megacity_metro",
    "industrial_corridor",
    "regional_urban",
    "coastal_baseline",
]


@dataclass(frozen=True, slots=True)
class CitySpec:
    city_id: str
    city_name: str
    province: str
    island_region: str
    corridor_type: CorridorType
    latitude: float
    longitude: float
    iana_timezone: str
    utc_offset_hours: int


CITIES: tuple[CitySpec, ...] = (
    CitySpec(
        city_id="jakarta",
        city_name="Jakarta",
        province="DKI Jakarta",
        island_region="Java",
        corridor_type="megacity_metro",
        latitude=-6.2088,
        longitude=106.8456,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="bekasi",
        city_name="Bekasi",
        province="West Java",
        island_region="Java",
        corridor_type="industrial_corridor",
        latitude=-6.2383,
        longitude=106.9756,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="tangerang",
        city_name="Tangerang",
        province="Banten",
        island_region="Java",
        corridor_type="industrial_corridor",
        latitude=-6.1783,
        longitude=106.6319,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="cilegon",
        city_name="Cilegon",
        province="Banten",
        island_region="Java",
        corridor_type="industrial_corridor",
        latitude=-6.0025,
        longitude=106.0112,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="karawang",
        city_name="Karawang",
        province="West Java",
        island_region="Java",
        corridor_type="industrial_corridor",
        latitude=-6.3227,
        longitude=107.3376,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="bandung",
        city_name="Bandung",
        province="West Java",
        island_region="Java",
        corridor_type="megacity_metro",
        latitude=-6.9175,
        longitude=107.6191,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="semarang",
        city_name="Semarang",
        province="Central Java",
        island_region="Java",
        corridor_type="regional_urban",
        latitude=-6.9667,
        longitude=110.4167,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="yogyakarta",
        city_name="Yogyakarta",
        province="DI Yogyakarta",
        island_region="Java",
        corridor_type="regional_urban",
        latitude=-7.7956,
        longitude=110.3695,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="surabaya",
        city_name="Surabaya",
        province="East Java",
        island_region="Java",
        corridor_type="megacity_metro",
        latitude=-7.2575,
        longitude=112.7521,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="denpasar",
        city_name="Denpasar",
        province="Bali",
        island_region="Bali-Nusa",
        corridor_type="regional_urban",
        latitude=-8.6705,
        longitude=115.2126,
        iana_timezone="Asia/Makassar",
        utc_offset_hours=8,
    ),
    CitySpec(
        city_id="medan",
        city_name="Medan",
        province="North Sumatra",
        island_region="Sumatra",
        corridor_type="megacity_metro",
        latitude=3.5952,
        longitude=98.6722,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="palembang",
        city_name="Palembang",
        province="South Sumatra",
        island_region="Sumatra",
        corridor_type="regional_urban",
        latitude=-2.9761,
        longitude=104.7754,
        iana_timezone="Asia/Jakarta",
        utc_offset_hours=7,
    ),
    CitySpec(
        city_id="makassar",
        city_name="Makassar",
        province="South Sulawesi",
        island_region="Sulawesi",
        corridor_type="regional_urban",
        latitude=-5.1477,
        longitude=119.4327,
        iana_timezone="Asia/Makassar",
        utc_offset_hours=8,
    ),
    CitySpec(
        city_id="balikpapan",
        city_name="Balikpapan",
        province="East Kalimantan",
        island_region="Kalimantan",
        corridor_type="industrial_corridor",
        latitude=-1.2379,
        longitude=116.8529,
        iana_timezone="Asia/Makassar",
        utc_offset_hours=8,
    ),
    CitySpec(
        city_id="manado",
        city_name="Manado",
        province="North Sulawesi",
        island_region="Sulawesi",
        corridor_type="coastal_baseline",
        latitude=1.4748,
        longitude=124.8421,
        iana_timezone="Asia/Makassar",
        utc_offset_hours=8,
    ),
)

CITY_BY_ID: dict[str, CitySpec] = {city.city_id: city for city in CITIES}

OPEN_METEO_AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
OPEN_METEO_WEATHER_ERA5_URL = "https://archive-api.open-meteo.com/v1/archive"
OPEN_METEO_WEATHER_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

AIR_QUALITY_VARS: tuple[str, ...] = (
    "pm2_5",
    "pm10",
    "nitrogen_dioxide",
    "sulphur_dioxide",
    "ozone",
    "carbon_monoxide",
    "us_aqi",
)

WEATHER_VARS: tuple[str, ...] = (
    "temperature_2m",
    "relative_humidity_2m",
    "precipitation",
    "wind_speed_10m",
    "wind_direction_10m",
    "surface_pressure",
    "shortwave_radiation",
)

BRONZE_RETENTION_DAYS = 187
ACTIVE_ANALYSIS_DAYS = 180
ERA5_LAG_DAYS = 6
WHO_PM25_24H_GUIDELINE = 15.0

PHYSICAL_BOUNDS: dict[str, tuple[float, float]] = {
    "pm2_5": (0.0, 1500.0),
    "pm10": (0.0, 2500.0),
    "nitrogen_dioxide": (0.0, 1000.0),
    "sulphur_dioxide": (0.0, 1500.0),
    "ozone": (0.0, 1000.0),
    "carbon_monoxide": (0.0, 50000.0),
    "us_aqi": (0.0, 500.0),
    "temperature_2m": (5.0, 48.0),
    "relative_humidity_2m": (0.0, 100.0),
    "wind_speed_10m": (0.0, 150.0),
    "precipitation": (0.0, 300.0),
    "surface_pressure": (850.0, 1085.0),
}
