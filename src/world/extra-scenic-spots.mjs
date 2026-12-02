import { DESTINATIONS } from './destinations.mjs';

const FEATURED_STOPS = Object.freeze({
  downtown: 'Civic Plaza Steps',
  'neon-mile': 'Neon Mile Murals',
  'ocean-drive': 'Pier Lights Promenade',
  'port-azure': 'Port Azure Crane View',
  'palm-heights': 'Palm Heights Terrace',
  'starfish-key': 'Key Resort Marina',
  'san-amaro-airfield': 'Runway View Cafe',
  westbrook: 'Westbrook Garden',
  'golden-valley': 'Golden Valley Orchard',
  redstone: 'Redstone Rock Arch',
  'northern-range': 'Eagle Pass Overlook',
  pinewood: 'Fern Hollow',
  'silver-lake': 'Silver Lake Dam',
  'west-cape': 'West Cape Cliffs',
});

const COLORS = ['#ffd37c', '#ff68b5', '#5ef1dc', '#ff8d68', '#a7ef67', '#70f0cd', '#b7e7d4'];

export const EXTRA_SCENIC_SPOTS = Object.freeze(DESTINATIONS
  .filter(destination => destination.category === 'landmark')
  .map((destination, index) => ({
    name: FEATURED_STOPS[destination.regionId],
    x: destination.center[0],
    z: destination.center[1],
    color: COLORS[index % COLORS.length],
    regionId: destination.regionId,
  })));
