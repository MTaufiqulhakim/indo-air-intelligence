with facts as (
    select
        city_id,
        timestamp_utc,
        is_in_active_180d_window,
        pm2_5,
        precipitation
    from {{ ref('fact_hourly_air_weather') }}
),

sequenced as (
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
        lead(timestamp_utc, 1) over (partition by city_id order by timestamp_utc) as ts_p1,
        lead(precipitation, 1) over (partition by city_id order by timestamp_utc) as p_p1
    from facts
),

onsets as (
    select
        city_id,
        timestamp_utc as onset_utc,
        case
            when greatest(
                precipitation,
                case
                    when ts_p1 = timestamp_utc + interval '1 hour'
                        then coalesce(p_p1, 0.0)
                    else 0.0
                end
            ) >= 7.5 then 'heavy'
            when greatest(
                precipitation,
                case
                    when ts_p1 = timestamp_utc + interval '1 hour'
                        then coalesce(p_p1, 0.0)
                    else 0.0
                end
            ) >= 2.5 then 'moderate'
            else 'light'
        end as intensity_tier,
        (
            coalesce(pm_m1, 0.0) + coalesce(pm_m2, 0.0) + coalesce(pm_m3, 0.0)
        ) / nullif(
            (case when pm_m1 is not null then 1 else 0 end)
            + (case when pm_m2 is not null then 1 else 0 end)
            + (case when pm_m3 is not null then 1 else 0 end),
            0
        ) as baseline_pm25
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

lags as (
    select unnest([1, 2, 3, 4, 5, 6]) as lag_hour
),

valid_lags as (
    select
        o.city_id,
        o.intensity_tier,
        l.lag_hour,
        o.baseline_pm25,
        f.pm2_5 as post_pm25,
        ((f.pm2_5 - o.baseline_pm25) / nullif(o.baseline_pm25, 0.0)) * 100.0 as pct_change
    from onsets o
    cross join lags l
    inner join facts f
        on f.city_id = o.city_id
       and f.timestamp_utc = o.onset_utc + (l.lag_hour * interval '1 hour')
    where o.baseline_pm25 > 0
      and f.pm2_5 is not null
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
