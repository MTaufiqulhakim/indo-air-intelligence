-- Fails if any of the 15 cities is missing, has < 90% hourly span coverage,
-- has < 90% non-null PM2.5 + weather completeness, or has any interior calendar day
-- (including completely absent 0-row days) with < 17 hourly rows (> 30% drop).
with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

city_coverage as (
    select
        c.city_id,
        count(f.hourly_obs_sk) as observed_rows,
        count(*) filter (
            where not coalesce(f.is_pm25_missing, true)
              and not coalesce(f.is_weather_missing, true)
        ) as complete_rows,
        min(f.timestamp_utc) as min_ts,
        max(f.timestamp_utc) as max_ts,
        case
            when min(f.timestamp_utc) is null then 0.0
            else (
                count(f.hourly_obs_sk) * 100.0
                / greatest(1.0, datediff('hour', min(f.timestamp_utc), max(f.timestamp_utc)) + 1.0)
            )
        end as span_coverage_pct,
        case
            when count(f.hourly_obs_sk) = 0 then 0.0
            else (
                count(*) filter (
                    where not coalesce(f.is_pm25_missing, true)
                      and not coalesce(f.is_weather_missing, true)
                ) * 100.0 / count(f.hourly_obs_sk)
            )
        end as non_null_completeness_pct
    from {{ ref('dim_city') }} c
    left join active_facts f
        on c.city_id = f.city_id
    group by c.city_id
),

missing_or_low_coverage as (
    select
        city_id,
        case
            when observed_rows = 0 or span_coverage_pct < 90.0 then 'low_span_coverage'
            else 'low_non_null_completeness'
        end as issue_type,
        least(span_coverage_pct, non_null_completeness_pct) as metric_value
    from city_coverage
    where observed_rows = 0
       or span_coverage_pct < 90.0
       or non_null_completeness_pct < 90.0
),

city_date_bounds as (
    select
        city_id,
        min(local_date) as min_local_date,
        max(local_date) as max_local_date
    from active_facts
    group by city_id
),

expected_interior_days as (
    select
        b.city_id,
        d.date_day as local_date
    from city_date_bounds b
    inner join {{ ref('dim_date') }} d
        on d.date_day > b.min_local_date
       and d.date_day < b.max_local_date
),

interior_day_counts as (
    select
        e.city_id,
        e.local_date,
        count(f.hourly_obs_sk) as row_count
    from expected_interior_days e
    left join active_facts f
        on e.city_id = f.city_id
       and e.local_date = f.local_date
    group by e.city_id, e.local_date
),

interior_day_drops as (
    select
        city_id,
        'interior_daily_row_drop_' || cast(local_date as varchar) as issue_type,
        cast(row_count as double) as metric_value
    from interior_day_counts
    where row_count < 17
)

select * from missing_or_low_coverage
union all
select * from interior_day_drops
