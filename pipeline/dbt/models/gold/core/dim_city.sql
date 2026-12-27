select
    cast(city_id as varchar) as city_id,
    cast(city_name as varchar) as city_name,
    cast(province as varchar) as province,
    cast(island_region as varchar) as island_region,
    cast(corridor_type as varchar) as corridor_type,
    cast(latitude as double) as latitude,
    cast(longitude as double) as longitude,
    cast(iana_timezone as varchar) as iana_timezone,
    cast(utc_offset_hours as integer) as utc_offset_hours
from {{ ref('dim_city_seed') }}
order by city_id
