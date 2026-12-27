with base as (
    select * from {{ ref('int_hourly_air_weather') }}
),

window_cutoff as (
    select
        max(local_date) - interval '179 days' as active_start_date
    from base
),

enriched as (
    select
        md5(
            base.city_id
            || '|'
            || strftime(base.timestamp_utc at time zone 'UTC', '%Y-%m-%dT%H:%M:%SZ')
        ) as hourly_obs_sk,
        base.city_id,
        base.timestamp_utc,
        base.local_timestamp,
        base.local_date,
        base.local_date_key,
        base.local_hour,
        base.day_period,
        base.weather_source,
        (base.local_date >= cast(window_cutoff.active_start_date as date)) as is_in_active_180d_window,
        base.pm2_5,
        base.pm10,
        base.nitrogen_dioxide,
        base.sulphur_dioxide,
        base.ozone,
        base.carbon_monoxide,
        base.us_aqi,
        base.temperature_2m,
        base.relative_humidity_2m,
        base.precipitation,
        base.wind_speed_10m,
        base.wind_direction_10m,
        base.surface_pressure,
        base.shortwave_radiation,
        avg(base.pm2_5) over (
            partition by base.city_id
            order by base.timestamp_utc
            rows between 23 preceding and current row
        ) as pm25_rolling_24h,
        base.had_negative_pollutant_flag,
        base.is_pm25_missing,
        base.is_weather_missing
    from base
    cross join window_cutoff
)

select
    *,
    case
        when pm25_rolling_24h is null then null
        else pm25_rolling_24h > 15.0
    end as pm25_above_who_15_flag
from enriched
order by city_id, timestamp_utc
