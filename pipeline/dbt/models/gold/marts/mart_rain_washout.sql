with sequenced as (
    select
        city_id,
        timestamp_utc,
        is_in_active_180d_window,
        pm2_5,
        precipitation,
        lag(timestamp_utc, 1) over (partition by city_id order by timestamp_utc) as ts_m1,
        lag(timestamp_utc, 2) over (partition by city_id order by timestamp_utc) as ts_m2,
        lag(timestamp_utc, 3) over (partition by city_id order by timestamp_utc) as ts_m3,
        lag(precipitation, 1) over (partition by city_id order by timestamp_utc) as p_m1,
        lag(precipitation, 2) over (partition by city_id order by timestamp_utc) as p_m2,
        lag(precipitation, 3) over (partition by city_id order by timestamp_utc) as p_m3,
        lag(pm2_5, 1) over (partition by city_id order by timestamp_utc) as pm_m1,
        lag(pm2_5, 2) over (partition by city_id order by timestamp_utc) as pm_m2,
        lag(pm2_5, 3) over (partition by city_id order by timestamp_utc) as pm_m3,
        lead(precipitation, 1) over (partition by city_id order by timestamp_utc) as p_p1,
        lead(timestamp_utc, 1) over (partition by city_id order by timestamp_utc) as ts_p1,
        lead(timestamp_utc, 2) over (partition by city_id order by timestamp_utc) as ts_p2,
        lead(timestamp_utc, 3) over (partition by city_id order by timestamp_utc) as ts_p3,
        lead(timestamp_utc, 4) over (partition by city_id order by timestamp_utc) as ts_p4,
        lead(timestamp_utc, 5) over (partition by city_id order by timestamp_utc) as ts_p5,
        lead(timestamp_utc, 6) over (partition by city_id order by timestamp_utc) as ts_p6,
        lead(pm2_5, 1) over (partition by city_id order by timestamp_utc) as pm_p1,
        lead(pm2_5, 2) over (partition by city_id order by timestamp_utc) as pm_p2,
        lead(pm2_5, 3) over (partition by city_id order by timestamp_utc) as pm_p3,
        lead(pm2_5, 4) over (partition by city_id order by timestamp_utc) as pm_p4,
        lead(pm2_5, 5) over (partition by city_id order by timestamp_utc) as pm_p5,
        lead(pm2_5, 6) over (partition by city_id order by timestamp_utc) as pm_p6
    from {{ ref('fact_hourly_air_weather') }}
),

onsets as (
    select
        city_id,
        timestamp_utc as onset_utc,
        case
            when greatest(precipitation, coalesce(p_p1, 0.0)) >= 7.5 then 'heavy'
            when greatest(precipitation, coalesce(p_p1, 0.0)) >= 2.5 then 'moderate'
            else 'light'
        end as intensity_tier,
        (
            coalesce(pm_m1, 0.0) + coalesce(pm_m2, 0.0) + coalesce(pm_m3, 0.0)
        ) / nullif(
            (case when pm_m1 is not null then 1 else 0 end)
            + (case when pm_m2 is not null then 1 else 0 end)
            + (case when pm_m3 is not null then 1 else 0 end),
            0
        ) as baseline_pm25,
        case when ts_p1 = timestamp_utc + interval '1 hour' then pm_p1 end as post_pm_1,
        case when ts_p2 = timestamp_utc + interval '2 hours' then pm_p2 end as post_pm_2,
        case when ts_p3 = timestamp_utc + interval '3 hours' then pm_p3 end as post_pm_3,
        case when ts_p4 = timestamp_utc + interval '4 hours' then pm_p4 end as post_pm_4,
        case when ts_p5 = timestamp_utc + interval '5 hours' then pm_p5 end as post_pm_5,
        case when ts_p6 = timestamp_utc + interval '6 hours' then pm_p6 end as post_pm_6
    from sequenced
    where is_in_active_180d_window
        and precipitation >= 0.5
        and ts_m1 = timestamp_utc - interval '1 hour'
        and ts_m2 = timestamp_utc - interval '2 hours'
        and ts_m3 = timestamp_utc - interval '3 hours'
        and p_m1 is not null and p_m1 < 0.2
        and p_m2 is not null and p_m2 < 0.2
        and p_m3 is not null and p_m3 < 0.2
        and (
            (case when pm_m1 is not null then 1 else 0 end)
            + (case when pm_m2 is not null then 1 else 0 end)
            + (case when pm_m3 is not null then 1 else 0 end)
        ) >= 2
),

unpivoted as (
    select city_id, intensity_tier, 1 as lag_hour, baseline_pm25, post_pm_1 as post_pm25 from onsets
    union all
    select city_id, intensity_tier, 2 as lag_hour, baseline_pm25, post_pm_2 as post_pm25 from onsets
    union all
    select city_id, intensity_tier, 3 as lag_hour, baseline_pm25, post_pm_3 as post_pm25 from onsets
    union all
    select city_id, intensity_tier, 4 as lag_hour, baseline_pm25, post_pm_4 as post_pm25 from onsets
    union all
    select city_id, intensity_tier, 5 as lag_hour, baseline_pm25, post_pm_5 as post_pm25 from onsets
    union all
    select city_id, intensity_tier, 6 as lag_hour, baseline_pm25, post_pm_6 as post_pm25 from onsets
),

valid_lags as (
    select
        city_id,
        intensity_tier,
        lag_hour,
        baseline_pm25,
        post_pm25,
        ((post_pm25 - baseline_pm25) / nullif(baseline_pm25, 0.0)) * 100.0 as pct_change
    from unpivoted
    where baseline_pm25 > 0 and post_pm25 is not null
),

per_city as (
    select
        city_id,
        intensity_tier,
        lag_hour,
        cast(count(*) as integer) as event_count,
        round(avg(baseline_pm25), 2) as baseline_pm25_mean,
        round(avg(post_pm25), 2) as post_pm25_mean,
        round(avg(pct_change), 2) as mean_pct_change,
        round(median(pct_change), 2) as median_pct_change,
        (count(*) < 5) as is_low_sample
    from valid_lags
    group by city_id, intensity_tier, lag_hour
),

national as (
    select
        'all_cities' as city_id,
        intensity_tier,
        lag_hour,
        cast(count(*) as integer) as event_count,
        round(avg(baseline_pm25), 2) as baseline_pm25_mean,
        round(avg(post_pm25), 2) as post_pm25_mean,
        round(avg(pct_change), 2) as mean_pct_change,
        round(median(pct_change), 2) as median_pct_change,
        (count(*) < 5) as is_low_sample
    from valid_lags
    group by intensity_tier, lag_hour
)

select * from per_city
union all
select * from national
order by city_id, intensity_tier, lag_hour
