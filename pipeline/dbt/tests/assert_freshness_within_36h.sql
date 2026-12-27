{{ config(tags=['live_freshness']) }}

-- Fails if any city's latest ingested observation is stale (> 36 hours behind current UTC time).
with per_city as (
    select
        c.city_id,
        max(f.timestamp_utc) as latest_ts_utc
    from {{ ref('dim_city') }} c
    left join {{ ref('fact_hourly_air_weather') }} f
        on c.city_id = f.city_id
    group by c.city_id
)

select
    city_id,
    latest_ts_utc,
    current_timestamp as checked_at_utc
from per_city
where latest_ts_utc is null
   or latest_ts_utc < (current_timestamp - interval '36 hours')
