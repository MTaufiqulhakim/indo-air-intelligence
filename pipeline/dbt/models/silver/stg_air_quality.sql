{% set bronze_dir = env_var('INDO_AIR_BRONZE_DIR', '../data/bronze') | replace('\\', '/') %}

with raw_aq as (
    select
        cast(city_id as varchar) as city_id,
        cast(timestamp_utc as timestamptz) as timestamp_utc,
        cast(_ingested_at_utc as timestamptz) as _ingested_at_utc,
        cast(_source_api as varchar) as _source_api,
        cast(pm2_5 as double) as raw_pm2_5,
        cast(pm10 as double) as raw_pm10,
        cast(nitrogen_dioxide as double) as raw_nitrogen_dioxide,
        cast(sulphur_dioxide as double) as raw_sulphur_dioxide,
        cast(ozone as double) as raw_ozone,
        cast(carbon_monoxide as double) as raw_carbon_monoxide,
        cast(us_aqi as double) as raw_us_aqi
    from read_parquet('{{ bronze_dir }}/air_quality/*.parquet', union_by_name=true)
),

deduped as (
    select
        *,
        row_number() over (
            partition by city_id, timestamp_utc
            order by _ingested_at_utc desc
        ) as _rn
    from raw_aq
)

select
    city_id,
    timestamp_utc,
    _ingested_at_utc,
    _source_api,
    case when raw_pm2_5 < 0 then null else raw_pm2_5 end as pm2_5,
    case when raw_pm10 < 0 then null else raw_pm10 end as pm10,
    case when raw_nitrogen_dioxide < 0 then null else raw_nitrogen_dioxide end as nitrogen_dioxide,
    case when raw_sulphur_dioxide < 0 then null else raw_sulphur_dioxide end as sulphur_dioxide,
    case when raw_ozone < 0 then null else raw_ozone end as ozone,
    case when raw_carbon_monoxide < 0 then null else raw_carbon_monoxide end as carbon_monoxide,
    case when raw_us_aqi < 0 then null else raw_us_aqi end as us_aqi,
    (
        coalesce(raw_pm2_5 < 0, false)
        or coalesce(raw_pm10 < 0, false)
        or coalesce(raw_nitrogen_dioxide < 0, false)
        or coalesce(raw_sulphur_dioxide < 0, false)
        or coalesce(raw_ozone < 0, false)
        or coalesce(raw_carbon_monoxide < 0, false)
        or coalesce(raw_us_aqi < 0, false)
    ) as had_negative_pollutant_flag
from deduped
where _rn = 1
