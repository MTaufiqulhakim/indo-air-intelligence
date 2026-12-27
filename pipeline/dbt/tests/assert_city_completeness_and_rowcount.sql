-- Fails if any of the 15 cities is missing, has < 90% hourly span coverage,
-- or has any complete interior local calendar day with > 30% missing hourly rows (< 17 hours).
with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

city_coverage as (
    select
        c.city_id,
        count(f.hourly_obs_sk) as observed_rows,
        min(f.timestamp_utc) as min_ts,
        max(f.timestamp_utc) as max_ts,
        case
            when min(f.timestamp_utc) is null then 0.0
            else (
                count(f.hourly_obs_sk) * 100.0
                / greatest(1.0, datediff('hour', min(f.timestamp_utc), max(f.timestamp_utc)) + 1.0)
            )
        end as span_coverage_pct
    from {{ ref('dim_city') }} c
    left join active_facts f
        on c.city_id = f.city_id
    group by c.city_id
),

missing_or_low_coverage as (
    select
        city_id,
        'low_span_coverage' as issue_type,
        observed_rows as metric_value
    from city_coverage
    where observed_rows = 0 or span_coverage_pct < 90.0
),

city_date_bounds as (
    select
        city_id,
        min(local_date) as min_local_date,
        max(local_date) as max_local_date
    from active_facts
    group by city_id
),

interior_day_drops as (
    select
        f.city_id,
        'interior_daily_row_drop_' || cast(f.local_date as varchar) as issue_type,
        count(*) as metric_value
    from active_facts f
    inner join city_date_bounds b
        on f.city_id = b.city_id
    where f.local_date > b.min_local_date
      and f.local_date < b.max_local_date
    group by f.city_id, f.local_date
    having count(*) < 17
)

select * from missing_or_low_coverage
union all
select * from interior_day_drops
