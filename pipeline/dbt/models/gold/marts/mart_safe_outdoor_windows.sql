with active_facts as (
    select
        f.city_id,
        f.local_hour,
        f.pm2_5,
        f.temperature_2m,
        f.relative_humidity_2m,
        f.precipitation,
        d.is_weekend
    from {{ ref('fact_hourly_air_weather') }} f
    inner join {{ ref('dim_date') }} d
        on f.local_date_key = d.date_key
    where f.is_in_active_180d_window
),

sliced as (
    select city_id, 'all' as day_type, local_hour, pm2_5, temperature_2m, relative_humidity_2m, precipitation
    from active_facts
    union all
    select city_id, 'weekday' as day_type, local_hour, pm2_5, temperature_2m, relative_humidity_2m, precipitation
    from active_facts
    where not is_weekend
    union all
    select city_id, 'weekend' as day_type, local_hour, pm2_5, temperature_2m, relative_humidity_2m, precipitation
    from active_facts
    where is_weekend
),

hourly_agg as (
    select
        city_id,
        day_type,
        local_hour,
        avg(pm2_5) as pm25_mean,
        quantile_cont(pm2_5, 0.75) as pm25_p75,
        avg(case when pm2_5 <= 15.0 then 100.0 else 0.0 end) filter (where pm2_5 is not null)
            as pct_hours_within_who_15,
        avg(temperature_2m) as temp_mean_c,
        avg(relative_humidity_2m) as humidity_mean_pct,
        avg(case when precipitation >= 0.5 then 100.0 else 0.0 end) filter (where precipitation is not null)
            as precip_prob_pct
    from sliced
    group by city_id, day_type, local_hour
),

rolling_3h as (
    select
        *,
        avg(pm25_mean) over (
            partition by city_id, day_type
            order by local_hour
            rows between current row and 2 following
        ) as window_3h_pm25_mean,
        count(*) over (
            partition by city_id, day_type
            order by local_hour
            rows between current row and 2 following
        ) as window_3h_hours
    from hourly_agg
),

best_windows as (
    select
        city_id,
        day_type,
        local_hour as best_start_hour,
        printf('%02d:00-%02d:00', local_hour, local_hour + 3) as best_outdoor_window_label,
        round(window_3h_pm25_mean, 2) as best_window_pm25_mean,
        row_number() over (
            partition by city_id, day_type
            order by window_3h_pm25_mean asc nulls last, local_hour asc
        ) as rn
    from rolling_3h
    where local_hour between 5 and 19
        and window_3h_hours = 3
),

worst_windows as (
    select
        city_id,
        day_type,
        local_hour as worst_start_hour,
        printf('%02d:00-%02d:00', local_hour, (local_hour + 3) % 24) as worst_window_label,
        round(window_3h_pm25_mean, 2) as worst_window_pm25_mean,
        row_number() over (
            partition by city_id, day_type
            order by window_3h_pm25_mean desc nulls last, local_hour asc
        ) as rn
    from rolling_3h
    where window_3h_hours = 3
)

select
    h.city_id,
    c.city_name,
    c.iana_timezone,
    h.day_type,
    h.local_hour,
    round(h.pm25_mean, 2) as pm25_mean,
    round(h.pm25_p75, 2) as pm25_p75,
    round(h.pct_hours_within_who_15, 1) as pct_hours_within_who_15,
    round(h.temp_mean_c, 1) as temp_mean_c,
    round(h.humidity_mean_pct, 1) as humidity_mean_pct,
    round(h.precip_prob_pct, 1) as precip_prob_pct,
    b.best_start_hour,
    b.best_outdoor_window_label,
    b.best_window_pm25_mean,
    w.worst_start_hour,
    w.worst_window_label,
    w.worst_window_pm25_mean
from hourly_agg h
inner join {{ ref('dim_city') }} c
    on h.city_id = c.city_id
left join best_windows b
    on h.city_id = b.city_id
    and h.day_type = b.day_type
    and b.rn = 1
left join worst_windows w
    on h.city_id = w.city_id
    and h.day_type = w.day_type
    and w.rn = 1
order by h.city_id, h.day_type, h.local_hour
