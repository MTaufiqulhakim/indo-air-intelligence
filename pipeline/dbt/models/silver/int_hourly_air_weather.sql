with aq as (
    select * from {{ ref('stg_air_quality') }}
),

weather as (
    select * from {{ ref('stg_weather_stitched') }}
),

cities as (
    select * from {{ ref('dim_city_seed') }}
),

joined as (
    select
        aq.city_id,
        aq.timestamp_utc,
        (aq.timestamp_utc at time zone 'UTC') + (cast(cities.utc_offset_hours as bigint) * interval '1 hour') as local_timestamp,
        cities.iana_timezone,
        cities.utc_offset_hours,
        aq.pm2_5,
        aq.pm10,
        aq.nitrogen_dioxide,
        aq.sulphur_dioxide,
        aq.ozone,
        aq.carbon_monoxide,
        aq.us_aqi,
        aq.had_negative_pollutant_flag,
        coalesce(weather.weather_source, 'missing_weather') as weather_source,
        weather.temperature_2m,
        weather.relative_humidity_2m,
        weather.precipitation,
        weather.wind_speed_10m,
        weather.wind_direction_10m,
        weather.surface_pressure,
        weather.shortwave_radiation,
        (aq.pm2_5 is null) as is_pm25_missing,
        (weather.temperature_2m is null or weather.wind_speed_10m is null) as is_weather_missing
    from aq
    inner join cities
        on aq.city_id = cities.city_id
    left join weather
        on aq.city_id = weather.city_id
        and aq.timestamp_utc = weather.timestamp_utc
)

select
    city_id,
    timestamp_utc,
    local_timestamp,
    cast(local_timestamp as date) as local_date,
    cast(strftime(local_timestamp, '%Y%m%d') as integer) as local_date_key,
    cast(extract(hour from local_timestamp) as integer) as local_hour,
    case
        when extract(hour from local_timestamp) >= 22 or extract(hour from local_timestamp) <= 5
            then 'night_trapping'
        when extract(hour from local_timestamp) between 6 and 9
            then 'morning_rush'
        when extract(hour from local_timestamp) between 10 and 15
            then 'midday'
        else 'evening_rush'
    end as day_period,
    iana_timezone,
    utc_offset_hours,
    weather_source,
    pm2_5,
    pm10,
    nitrogen_dioxide,
    sulphur_dioxide,
    ozone,
    carbon_monoxide,
    us_aqi,
    temperature_2m,
    relative_humidity_2m,
    precipitation,
    wind_speed_10m,
    wind_direction_10m,
    surface_pressure,
    shortwave_radiation,
    had_negative_pollutant_flag,
    is_pm25_missing,
    is_weather_missing
from joined
