with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

city_bounds as (
    select
        city_id,
        max(timestamp_utc) as latest_observed_utc,
        max(local_date) as max_local_date,
        min(local_date) as min_local_date
    from active_facts
    group by city_id
),

latest_obs as (
    select
        city_id,
        us_aqi as latest_us_aqi,
        row_number() over (partition by city_id order by timestamp_utc desc) as rn
    from active_facts
    where us_aqi is not null
),

hourly_stats as (
    select
        f.city_id,
        avg(f.pm2_5) as pm25_mean_180d,
        median(f.pm2_5) as pm25_median_180d,
        quantile_cont(f.pm2_5, 0.90) as pm25_p90_180d,
        avg(f.pm2_5) filter (
            where f.timestamp_utc > b.latest_observed_utc - interval '24 hours'
        ) as pm25_mean_24h,
        avg(case when f.pm2_5 > 15.0 then 100.0 else 0.0 end) filter (
            where f.pm2_5 is not null
        ) as who_hourly_exceedance_pct,
        avg(case when f.weather_source = 'era5_archive' then 100.0 else 0.0 end)
            as era5_coverage_pct,
        avg(case when not f.is_pm25_missing and not f.is_weather_missing then 100.0 else 0.0 end)
            as data_completeness_pct,
        count(*) as active_hourly_rows
    from active_facts f
    inner join city_bounds b
        on f.city_id = b.city_id
    group by f.city_id
),

daily_deltas as (
    select
        d.city_id,
        avg(case when d.who_exceeded_flag then 100.0 else 0.0 end) filter (
            where d.who_exceeded_flag is not null
        ) as who_daily_exceedance_pct,
        avg(d.pm25_mean) filter (
            where d.local_date > b.max_local_date - interval '7 days'
        ) as pm25_last_7d,
        avg(d.pm25_mean) filter (
            where d.local_date <= b.max_local_date - interval '7 days'
              and d.local_date > b.max_local_date - interval '14 days'
        ) as pm25_prev_7d,
        avg(d.pm25_mean) filter (
            where d.local_date > b.max_local_date - interval '30 days'
        ) as pm25_last_30d,
        avg(d.pm25_mean) filter (
            where d.local_date <= b.max_local_date - interval '30 days'
              and d.local_date > b.max_local_date - interval '60 days'
        ) as pm25_prev_30d
    from {{ ref('mart_daily_city_trends') }} d
    inner join city_bounds b
        on d.city_id = b.city_id
    group by d.city_id
),

exceedance_days as (
    select
        city_id,
        local_date,
        cast(
            datediff('day', date '2020-01-01', local_date)
            - row_number() over (partition by city_id order by local_date)
            as bigint
        ) as streak_group
    from {{ ref('mart_daily_city_trends') }}
    where who_exceeded_flag = true
),

streaks as (
    select
        city_id,
        cast(max(streak_len) as integer) as longest_who_exceedance_streak_days
    from (
        select city_id, streak_group, count(*) as streak_len
        from exceedance_days
        group by city_id, streak_group
    )
    group by city_id
),

best_safe as (
    select distinct
        city_id,
        best_outdoor_window_label,
        best_window_pm25_mean
    from {{ ref('mart_safe_outdoor_windows') }}
    where day_type = 'all'
)

select
    c.city_id,
    c.city_name,
    c.province,
    c.island_region,
    c.corridor_type,
    c.latitude,
    c.longitude,
    c.iana_timezone,
    c.utc_offset_hours,
    round(h.pm25_mean_180d, 2) as pm25_mean_180d,
    round(h.pm25_median_180d, 2) as pm25_median_180d,
    round(h.pm25_p90_180d, 2) as pm25_p90_180d,
    round(h.pm25_mean_24h, 2) as pm25_mean_24h,
    round(lo.latest_us_aqi, 1) as latest_us_aqi,
    b.latest_observed_utc,
    round(
        ((dd.pm25_last_7d - dd.pm25_prev_7d) / nullif(dd.pm25_prev_7d, 0.0)) * 100.0,
        1
    ) as pm25_wow_delta_pct,
    round(
        ((dd.pm25_last_30d - dd.pm25_prev_30d) / nullif(dd.pm25_prev_30d, 0.0)) * 100.0,
        1
    ) as pm25_mom_delta_pct,
    round(dd.who_daily_exceedance_pct, 1) as who_daily_exceedance_pct,
    round(h.who_hourly_exceedance_pct, 1) as who_hourly_exceedance_pct,
    coalesce(st.longest_who_exceedance_streak_days, 0) as longest_who_exceedance_streak_days,
    round(h.era5_coverage_pct, 1) as era5_coverage_pct,
    round(h.data_completeness_pct, 1) as data_completeness_pct,
    cast(h.active_hourly_rows as integer) as active_hourly_rows,
    nt.night_to_day_ratio,
    nt.night_minus_day_ugm3,
    sig.signature_archetype,
    bs.best_outdoor_window_label,
    bs.best_window_pm25_mean
from {{ ref('dim_city') }} c
inner join hourly_stats h on c.city_id = h.city_id
inner join city_bounds b on c.city_id = b.city_id
left join latest_obs lo on c.city_id = lo.city_id and lo.rn = 1
left join daily_deltas dd on c.city_id = dd.city_id
left join streaks st on c.city_id = st.city_id
left join {{ ref('mart_night_trapping') }} nt on c.city_id = nt.city_id
left join {{ ref('mart_city_signatures') }} sig on c.city_id = sig.city_id
left join best_safe bs on c.city_id = bs.city_id
order by h.pm25_mean_180d desc nulls last
