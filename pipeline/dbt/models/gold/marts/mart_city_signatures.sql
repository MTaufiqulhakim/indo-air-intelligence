with active_facts as (
    select *
    from {{ ref('fact_hourly_air_weather') }}
    where is_in_active_180d_window
),

city_metrics as (
    select
        city_id,
        avg(pm2_5) as pm25_mean_180d,
        median(pm2_5) as pm25_median_180d,
        avg(pm2_5) / nullif(avg(pm10), 0.0) as pm25_to_pm10_ratio,
        avg(nitrogen_dioxide) filter (
            where local_hour in (6, 7, 8, 9, 17, 18, 19, 20)
        ) as no2_rush_mean,
        avg(nitrogen_dioxide) filter (
            where local_hour in (11, 12, 13, 14, 15)
        ) as no2_midday_mean,
        median(sulphur_dioxide) as so2_median,
        quantile_cont(sulphur_dioxide, 0.90) as so2_p90,
        avg(sulphur_dioxide) filter (where day_period = 'night_trapping')
            / nullif(avg(sulphur_dioxide) filter (where day_period <> 'night_trapping'), 0.0)
            as so2_night_to_day_ratio,
        avg(sulphur_dioxide) / nullif(avg(nitrogen_dioxide), 0.0) as so2_to_no2_ratio
    from active_facts
    group by city_id
),

ratios as (
    select
        *,
        no2_rush_mean / nullif(no2_midday_mean, 0.0) as no2_rush_to_midday_ratio
    from city_metrics
),

cohort as (
    select
        median(so2_median) as cohort_median_so2,
        median(no2_rush_mean) as cohort_median_no2,
        median(no2_rush_to_midday_ratio) as cohort_median_no2_ratio,
        quantile_cont(so2_to_no2_ratio, 0.75) as cohort_p75_so2_to_no2,
        avg(so2_median) as mean_so2,
        stddev_samp(so2_median) as std_so2,
        avg(no2_rush_mean) as mean_no2,
        stddev_samp(no2_rush_mean) as std_no2
    from ratios
),

scored as (
    select
        r.*,
        c.cohort_median_so2,
        c.cohort_median_no2,
        c.cohort_median_no2_ratio,
        c.cohort_p75_so2_to_no2,
        (r.so2_median - c.mean_so2) / nullif(c.std_so2, 0.0) as so2_median_zscore,
        (r.no2_rush_mean - c.mean_no2) / nullif(c.std_no2, 0.0) as no2_rush_zscore
    from ratios r
    cross join cohort c
)

select
    d.city_id,
    d.city_name,
    d.corridor_type,
    round(s.pm25_mean_180d, 2) as pm25_mean_180d,
    round(s.pm25_median_180d, 2) as pm25_median_180d,
    round(s.pm25_to_pm10_ratio, 3) as pm25_to_pm10_ratio,
    round(s.no2_rush_mean, 2) as no2_rush_mean,
    round(s.no2_midday_mean, 2) as no2_midday_mean,
    round(s.no2_rush_to_midday_ratio, 3) as no2_rush_to_midday_ratio,
    round(s.so2_median, 2) as so2_median,
    round(s.so2_p90, 2) as so2_p90,
    round(s.so2_night_to_day_ratio, 3) as so2_night_to_day_ratio,
    round(s.so2_to_no2_ratio, 3) as so2_to_no2_ratio,
    round(coalesce(s.so2_median_zscore, 0.0), 3) as so2_median_zscore,
    round(coalesce(s.no2_rush_zscore, 0.0), 3) as no2_rush_zscore,
    case
        when s.pm25_mean_180d <= 15.0
            and s.so2_median < s.cohort_median_so2
            and s.no2_rush_mean < s.cohort_median_no2
            then 'Coastal Clean Baseline'
        when coalesce(s.so2_median_zscore, 0.0) >= 0.5
            and (
                coalesce(s.so2_night_to_day_ratio, 0.0) >= 0.85
                or coalesce(s.so2_to_no2_ratio, 0.0) >= s.cohort_p75_so2_to_no2
            )
            then 'Industrial-Persistent'
        when s.no2_rush_to_midday_ratio >= s.cohort_median_no2_ratio
            and s.no2_rush_mean >= s.cohort_median_no2
            then 'Transport-Dominated'
        else 'Mixed Urban-Industrial'
    end as signature_archetype
from scored s
inner join {{ ref('dim_city') }} d
    on s.city_id = d.city_id
order by s.pm25_mean_180d desc nulls last
