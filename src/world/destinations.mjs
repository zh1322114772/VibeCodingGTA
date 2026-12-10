import { REGIONS, ROAD_EDGES, WORLD_MANIFEST, isWorldLand, isWorldRoad } from './manifest.mjs';

const DESTINATION_NAMES = Object.freeze({
  downtown: ['Civic Plaza', 'Union Station', 'Neon Coast Exchange', 'Lantern Market', 'Museum Steps'],
  'neon-mile': ['Sunset Cinema', 'Marquee Row', 'Art Deco Arcade', 'Palm Court Hotel'],
  'ocean-drive': ['Ocean Drive Boardwalk', 'Pier Lights Ferris Wheel', 'Bluewater Aquarium', 'Seabreeze Cafe'],
  'port-azure': ['Port Azure Terminal', 'Crane Point', 'Fisherman’s Wharf', 'Harbor Exchange'],
  'palm-heights': ['Palm Heights Overlook', 'Terrace Gardens', 'Hillside Tennis Club', 'Suncrest Estates'],
  'starfish-key': ['Starfish Light', 'Key Resort Marina', 'Coral Point Cabins', 'Causeway Beach'],
  'san-amaro-airfield': ['San Amaro Flight School', 'Runway View Cafe', 'Aviation Heritage Hangar', 'Airfield Terminal'],
  westbrook: ['Westbrook School', 'Suburbia Park', 'Westbrook Market', 'Cypress Community Center', 'Westbrook Shopping Strip'],
  'golden-valley': ['Golden Valley Farmstand', 'Orchard House', 'Irrigation Works', 'Harvest Barn', 'Golden Valley Grange'],
  redstone: ['Redstone Fuel Stop', 'Dry Creek Camp', 'Redstone Rock Arch', 'Coyote Ridge Trading Post'],
  'northern-range': ['Timber Lookout', 'North Range Trailhead', 'Eagle Pass Overlook', 'Switchback Lodge'],
  pinewood: ['Pinewood Campground', 'Logging Creek Bridge', 'Fern Hollow Picnic Area', 'Pinewood Ranger Station'],
  'silver-lake': ['Silver Lake Marina', 'Silver Lake Dam', 'Reedbank Picnic Point', 'Lakeview Boat House'],
  'west-cape': ['West Cape Fishing Village', 'Cape Cliffs Lookout', 'Sea Cave Trailhead', 'West Cape Lighthouse'],
});

const SAN_AMARO_AIRFIELD_DESTINATION_ROAD_ID = 'local-san-amaro-airfield-airport-access-loop';
const SAN_AMARO_AIRFIELD_DESTINATION_POINT_INDEX = 6;

function sanAmaroAirfieldDestinationAnchor() {
  const road = ROAD_EDGES.find(edge => edge.id === SAN_AMARO_AIRFIELD_DESTINATION_ROAD_ID);
  const point = road?.points[SAN_AMARO_AIRFIELD_DESTINATION_POINT_INDEX];
  if (!point || !isWorldLand(point[0], point[1]) || !isWorldRoad(point[0], point[1], 1)) {
    throw new Error('San Amaro Flight School needs an accessible airport perimeter-road anchor');
  }
  return Object.freeze({ x: point[0], z: point[1] });
}

function roadSamples() {
  const samples = new Map();
  for (const edge of ROAD_EDGES) {
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(length / 65));
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        if (!isWorldLand(x, z) || !isWorldRoad(x, z, 1)) continue;
        const key = `${Math.round(x / 10)},${Math.round(z / 10)}`;
        if (!samples.has(key)) samples.set(key, [x, z]);
      }
    }
  }
  return [...samples.values()];
}

export function generateDestinations(seed = WORLD_MANIFEST.seed) {
  const candidates = roadSamples();
  const used = [];
  const destinations = [];
  const extraRegions = new Set(['downtown', 'palm-heights']);
  for (const region of REGIONS) {
    const [cx, cz] = region.entry;
    const names = DESTINATION_NAMES[region.id];
    const wanted = names.length === 5 || extraRegions.has(region.id) ? 5 : 4;
    const nearby = candidates
      .map(([x, z]) => ({ x, z, distance: Math.hypot(x - cx, z - cz) }))
      .filter(candidate => candidate.distance <= 1900)
      .sort((a, b) => a.distance - b.distance);
    const chosen = [];
    if (region.id === 'san-amaro-airfield') {
      // Keep the named flight-school destination at the perimeter instead of
      // on the central roundabout gate. Landmark placement grows around this
      // road-accessible point, away from the island and all six entry lanes.
      const anchor = sanAmaroAirfieldDestinationAnchor();
      if (!used.some(other => Math.hypot(anchor.x - other.x, anchor.z - other.z) < 55)) {
        chosen.push({ ...anchor, distance: Math.hypot(anchor.x - cx, anchor.z - cz) });
      }
    }
    for (const candidate of nearby) {
      if (chosen.length >= wanted) break;
      if (chosen.some(other => Math.hypot(candidate.x - other.x, candidate.z - other.z) < 125)) continue;
      if (used.some(other => Math.hypot(candidate.x - other.x, candidate.z - other.z) < 55)) continue;
      chosen.push(candidate);
    }
    for (const [index, point] of chosen.entries()) {
      const name = names[index];
      destinations.push(Object.freeze({
        id: `destination-v1-${region.id}-${index}`,
        name,
        regionId: region.id,
        category: index === 0 ? 'landmark' : index === 1 ? 'public-space' : index === 2 ? 'service' : 'attraction',
        center: Object.freeze([point.x, point.z]),
        seed: seed >>> 0,
      }));
      used.push(point);
    }
  }
  return Object.freeze(destinations);
}

export const DESTINATIONS = generateDestinations();
