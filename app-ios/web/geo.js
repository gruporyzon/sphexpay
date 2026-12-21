import {geoOrthographic,geoPath,geoGraticule10,geoDistance} from 'd3-geo'
import {feature} from 'topojson-client'
import mundo from 'world-atlas/land-110m.json'
export const GEO={geoOrthographic,geoPath,geoGraticule10,geoDistance,land:feature(mundo,mundo.objects.land)}
