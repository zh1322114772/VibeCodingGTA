import { withRoadClass } from './road-classes.mjs';

// Authored centerlines in world meters. Shared coordinates join collectors and
// neighborhood loops; the central junction is also an arterial junction.
const streets = [
  ['market-collector', [[-1425,1020],[-1430,1110],[-1260,1280],[-1120,1450],[-1050,1650]], 'collector'],
  ['south-collector', [[-1762.5,900],[-1580,800],[-1460,820],[-1280,690],[-1100,570],[-980,400]], 'collector'],
  ['west-collector', [[-1600,1000],[-1810,1050],[-2030,1130],[-2260,1250],[-2420,1440]], 'collector'],
  ['north-collector', [[-1530,1008],[-1650,1200],[-1690,1430],[-1650,1650],[-1540,1850]], 'collector'],
  ['east-loop', [[-1430,1110],[-1330,1000],[-1200,970],[-1110,1050],[-1115,1190],[-1260,1280]]],
  ['east-branch', [[-1200,970],[-1020,940],[-900,1020],[-890,1130]]],
  ['northeast-loop', [[-1260,1280],[-1410,1390],[-1510,1540],[-1540,1690],[-1450,1790],[-1290,1760],[-1120,1450]]],
  ['northwest-loop', [[-1690,1430],[-1880,1440],[-2040,1510],[-2100,1680],[-2000,1800],[-1830,1810],[-1650,1650]]],
  ['west-loop', [[-2030,1130],[-2080,970],[-2220,900],[-2360,960],[-2400,1100],[-2260,1250]]],
  ['southwest-loop', [[-1810,1050],[-1870,900],[-1830,720],[-1700,620],[-1540,650],[-1460,820]]],
  ['south-loop', [[-1280,690],[-1280,530],[-1400,410],[-1540,410],[-1650,500],[-1700,620]]],
  ['west-branch', [[-2360,960],[-2480,800],[-2520,650],[-2460,580]]],
  ['north-branch', [[-2000,1800],[-2070,1930],[-2020,2040]]],
  ['south-branch', [[-1400,410],[-1350,260],[-1240,160]]],
];

export const WESTBROOK_STREETS = Object.freeze(streets.map(([name, points, roadClass = 'local']) => withRoadClass({
  id: `local-westbrook-${name}`,
  from: 'westbrook',
  to: 'westbrook',
  kind: 'local',
  points: Object.freeze(points.map(point => Object.freeze(point))),
}, roadClass)));
