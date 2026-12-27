with bounds as (
    select
        min(local_date) as min_date,
        max(local_date) as max_date
    from {{ ref('int_hourly_air_weather') }}
),

spine as (
    select
        cast(gs.day_ts as date) as date_day
    from bounds,
        generate_series(
            cast(bounds.min_date as timestamp),
            cast(bounds.max_date as timestamp),
            interval '1 day'
        ) as gs(day_ts)
)

select
    cast(strftime(date_day, '%Y%m%d') as integer) as date_key,
    date_day,
    cast(extract(year from date_day) as integer) as year,
    cast(extract(month from date_day) as integer) as month,
    strftime(date_day, '%B') as month_name,
    cast(extract(isodow from date_day) as integer) as day_of_week,
    strftime(date_day, '%A') as day_name,
    (extract(isodow from date_day) in (6, 7)) as is_weekend,
    case
        when extract(month from date_day) in (11, 12, 1, 2, 3) then 'wet_monsoon'
        when extract(month from date_day) in (4, 10) then 'transition'
        else 'dry_season'
    end as season_band
from spine
order by date_day
