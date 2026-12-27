{% set bronze_dir = env_var('INDO_AIR_BRONZE_DIR', '../data/bronze') | replace('\\', '/') %}

with era5_rows as (
    select
        cast(city_id as varchar) as city_id,
        cast(timestamp_utc as timestamptz) as timestamp_utc,
        cast(_ingested_at_utc as timestamptz) as _ingested_at_utc,
        'era5_archive' as weather_source,
        1 as source_priority,
        cast(temperature_2m as double) as temperature_2m,
        cast(relative_humidity_2m as double) as relative_humidity_2m,
        cast(precipitation as double) as precipitation,
        cast(wind_speed_10m as double) as wind_speed_10m,
        cast(wind_direction_10m as double) as wind_direction_10m,
        cast(surface_pressure as double) as surface_pressure,
        cast(shortwave_radiation as double) as shortwave_radiation
    from read_parquet('{{ bronze_dir }}/weather_era5/*.parquet', union_by_name=true)
),

forecast_rows as (
    select
        cast(city_id as varchar) as city_id,
        cast(timestamp_utc as timestamptz) as timestamp_utc,
        cast(_ingested_at_utc as timestamptz) as _ingested_at_utc,
        'forecast_recent' as weather_source,
        2 as source_priority,
        cast(temperature_2m as double) as temperature_2m,
        cast(relative_humidity_2m as double) as relative_humidity_2m,
        cast(precipitation as double) as precipitation,
        cast(wind_speed_10m as double) as wind_speed_10m,
        cast(wind_direction_10m as double) as wind_direction_10m,
        cast(surface_pressure as double) as surface_pressure,
        cast(shortwave_radiation as double) as shortwave_radiation
    from read_parquet('{{ bronze_dir }}/weather_forecast/*.parquet', union_by_name=true)
),

unioned as (
    select * from era5_rows
    union all
    select * from forecast_rows
),

ranked as (
    select
        *,
        row_number() over (
            partition by city_id, timestamp_utc
            order by source_priority asc, _ingested_at_utc desc
        ) as _rn
    from unioned
)

select
    city_id,
    timestamp_utc,
    _ingested_at_utc,
    weather_source,
    temperature_2m,
    relative_humidity_2m,
    precipitation,
    wind_speed_10m,
    wind_direction_10m,
    surface_pressure,
    shortwave_radiation
from ranked
where _rn = 1
