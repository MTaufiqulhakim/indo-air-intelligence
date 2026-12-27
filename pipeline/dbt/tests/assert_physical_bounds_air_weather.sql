-- Fails if any non-null hourly reading falls outside physically valid bounds for Indonesia.
select
    hourly_obs_sk,
    city_id,
    timestamp_utc,
    pm2_5,
    pm10,
    nitrogen_dioxide,
    sulphur_dioxide,
    ozone,
    carbon_monoxide,
    us_aqi,
    temperature_2m,
    relative_humidity_2m,
    wind_speed_10m,
    precipitation,
    surface_pressure
from {{ ref('fact_hourly_air_weather') }}
where
    (pm2_5 is not null and (pm2_5 < 0 or pm2_5 > 1500))
    or (pm10 is not null and (pm10 < 0 or pm10 > 2500))
    or (nitrogen_dioxide is not null and (nitrogen_dioxide < 0 or nitrogen_dioxide > 1000))
    or (sulphur_dioxide is not null and (sulphur_dioxide < 0 or sulphur_dioxide > 1500))
    or (ozone is not null and (ozone < 0 or ozone > 1000))
    or (carbon_monoxide is not null and (carbon_monoxide < 0 or carbon_monoxide > 50000))
    or (us_aqi is not null and (us_aqi < 0 or us_aqi > 500))
    or (temperature_2m is not null and (temperature_2m < 5 or temperature_2m > 48))
    or (relative_humidity_2m is not null and (relative_humidity_2m < 0 or relative_humidity_2m > 100))
    or (wind_speed_10m is not null and (wind_speed_10m < 0 or wind_speed_10m > 150))
    or (precipitation is not null and (precipitation < 0 or precipitation > 300))
    or (surface_pressure is not null and (surface_pressure < 850 or surface_pressure > 1085))
