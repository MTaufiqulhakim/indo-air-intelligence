with daily_full as (
    select
        city_id,
        local_date,
        bool_or(is_in_active_180d_window) as is_in_active_180d_window,
        avg(pm2_5) as pm25_mean,
        quantile_cont(pm2_5, 0.90) as pm25_p90,
        avg(nitrogen_dioxide) as no2_mean,
        avg(sulphur_dioxide) as so2_mean,
        sum(coalesce(precipitation, 0.0)) as precipitation_sum,
        avg(wind_speed_10m) as wind_speed_mean,
        avg(temperature_2m) as temp_mean,
        count(*) as observed_hours
    from {{ ref('fact_hourly_air_weather') }}
    group by city_id, local_date
),

with_rolling as (
    select
        *,
        avg(pm25_mean) over (
            partition by city_id
            order by local_date
            rows between 6 preceding and current row
        ) as pm25_rolling_7d
    from daily_full
)

select
    city_id,
    local_date,
    round(pm25_mean, 2) as pm25_mean,
    round(pm25_p90, 2) as pm25_p90,
    round(no2_mean, 2) as no2_mean,
    round(so2_mean, 2) as so2_mean,
    round(precipitation_sum, 2) as precipitation_sum,
    round(wind_speed_mean, 2) as wind_speed_mean,
    round(temp_mean, 1) as temp_mean,
    (pm25_mean > 15.0) as who_exceeded_flag,
    round(pm25_rolling_7d, 2) as pm25_rolling_7d,
    cast(observed_hours as integer) as observed_hours
from with_rolling
where is_in_active_180d_window
order by city_id, local_date
