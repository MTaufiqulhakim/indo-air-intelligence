with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

agg as (
    select
        city_id,
        avg(pm2_5) filter (where day_period = 'night_trapping') as night_pm25_mean,
        avg(pm2_5) filter (where day_period <> 'night_trapping') as daytime_pm25_mean,
        avg(pm2_5) filter (where day_period = 'midday') as midday_pm25_mean,
        avg(wind_speed_10m) filter (where day_period = 'night_trapping') as night_wind_mean_kmh,
        avg(wind_speed_10m) filter (where day_period <> 'night_trapping') as day_wind_mean_kmh,
        avg(relative_humidity_2m) filter (where day_period = 'night_trapping') as night_humidity_mean_pct,
        avg(relative_humidity_2m) filter (where day_period <> 'night_trapping') as day_humidity_mean_pct,
        corr(pm2_5, wind_speed_10m) as raw_corr_wind,
        corr(pm2_5, relative_humidity_2m) as raw_corr_humidity
    from active_facts
    group by city_id
)

select
    c.city_id,
    c.city_name,
    c.corridor_type,
    round(a.night_pm25_mean, 2) as night_pm25_mean,
    round(a.daytime_pm25_mean, 2) as daytime_pm25_mean,
    round(a.midday_pm25_mean, 2) as midday_pm25_mean,
    round(a.night_pm25_mean / nullif(a.daytime_pm25_mean, 0), 3) as night_to_day_ratio,
    round(a.night_pm25_mean - a.daytime_pm25_mean, 2) as night_minus_day_ugm3,
    round(a.night_wind_mean_kmh, 2) as night_wind_mean_kmh,
    round(a.day_wind_mean_kmh, 2) as day_wind_mean_kmh,
    round(a.night_humidity_mean_pct, 2) as night_humidity_mean_pct,
    round(a.day_humidity_mean_pct, 2) as day_humidity_mean_pct,
    case
        when a.raw_corr_wind is null or isnan(a.raw_corr_wind) then null
        else round(a.raw_corr_wind, 3)
    end as corr_pm25_wind,
    case
        when a.raw_corr_humidity is null or isnan(a.raw_corr_humidity) then null
        else round(a.raw_corr_humidity, 3)
    end as corr_pm25_humidity
from agg a
inner join {{ ref('dim_city') }} c
    on a.city_id = c.city_id
order by night_minus_day_ugm3 desc nulls last
