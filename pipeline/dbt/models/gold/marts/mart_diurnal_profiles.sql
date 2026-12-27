with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

per_city as (
    select
        city_id,
        local_hour,
        round(avg(pm2_5), 2) as pm25_mean,
        round(quantile_cont(pm2_5, 0.25), 2) as pm25_p25,
        round(quantile_cont(pm2_5, 0.75), 2) as pm25_p75,
        round(avg(nitrogen_dioxide), 2) as no2_mean,
        round(avg(sulphur_dioxide), 2) as so2_mean,
        round(avg(wind_speed_10m), 2) as wind_speed_mean,
        round(avg(relative_humidity_2m), 2) as humidity_mean,
        count(*) as sample_hours
    from active_facts
    group by city_id, local_hour
),

national as (
    select
        'all_cities' as city_id,
        local_hour,
        round(avg(pm2_5), 2) as pm25_mean,
        round(quantile_cont(pm2_5, 0.25), 2) as pm25_p25,
        round(quantile_cont(pm2_5, 0.75), 2) as pm25_p75,
        round(avg(nitrogen_dioxide), 2) as no2_mean,
        round(avg(sulphur_dioxide), 2) as so2_mean,
        round(avg(wind_speed_10m), 2) as wind_speed_mean,
        round(avg(relative_humidity_2m), 2) as humidity_mean,
        count(*) as sample_hours
    from active_facts
    group by local_hour
)

select * from per_city
union all
select * from national
order by city_id, local_hour
