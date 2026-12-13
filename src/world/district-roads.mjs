import { withRoadClass } from './road-classes.mjs';
import {
  DOWNTOWN_CIVIC_EXITS,
  DOWNTOWN_CIVIC_ROUNDABOUT_ID,
  DOWNTOWN_CIVIC_ROUNDABOUT_POINTS,
} from './downtown-civic-plaza.mjs';
import {
  SAN_AMARO_ROUNDABOUT_GATES,
  SAN_AMARO_ROUNDABOUT_ID,
  SAN_AMARO_ROUNDABOUT_POINTS,
} from './san-amaro-roundabout.mjs';

// Authored regional centerlines. Each network has its own land-use pattern;
// these routes feed the atlas, navigation, collision, traffic and parcels.
const SIDEWALK_REGIONS = new Set(['downtown', 'neon-mile', 'port-azure', 'palm-heights', 'redstone', 'starfish-key', 'west-cape']);

const DEFAULT_ROAD_CLASS_BY_REGION = Object.freeze({
  'golden-valley': 'rural',
  redstone: 'rural',
  pinewood: 'rural',
  'northern-range': 'mountain',
  'silver-lake': 'scenic',
  'west-cape': 'scenic',
  'starfish-key': 'scenic',
});

const road = (id, region, points, roadClass = DEFAULT_ROAD_CLASS_BY_REGION[region] ?? 'local', postedSpeedLimitKph) => withRoadClass({
  id: `local-${region}-${id}`,
  from: region,
  to: region,
  kind: 'local',
  sidewalk: SIDEWALK_REGIONS.has(region),
  points: Object.freeze(points.map(point => Object.freeze(point))),
  ...(postedSpeedLimitKph === undefined ? {} : { postedSpeedLimitKph }),
}, roadClass);

function ellipseRoad(id, region, center, radiusX, radiusZ, options = {}) {
  const { segments = 40, phase = 0, roughness = 0.025, eccentricity = 0.04 } = options;
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = Math.PI * 2 * i / segments;
    const scale = 1 + roughness * Math.sin(3 * angle + phase) + roughness * 0.46 * Math.sin(7 * angle - phase * 0.7);
    const twist = eccentricity * Math.sin(2 * angle + phase);
    points.push([
      center[0] + radiusX * scale * Math.cos(angle + twist),
      center[1] + radiusZ * scale * Math.sin(angle),
    ]);
  }
  points[points.length - 1] = points[0];
  return road(id, region, points);
}

function spokeRoads(region, center, rings, indices, prefix) {
  return indices.map((index, spoke) => road(`${prefix}-${String(spoke + 1).padStart(2, '0')}`, region, [
    center,
    ...rings.map(ring => ring.points[index]),
  ]));
}

function contourNeighborhood(region, center, radii, zScale, phase, spokeIndices) {
  const rings = radii.map((radius, index) => ellipseRoad(
    `contour-${String(index + 1).padStart(2, '0')}`,
    region,
    center,
    radius,
    radius * zScale,
    { segments: 48, phase: phase + index * 0.53, roughness: 0.024 + index * 0.002, eccentricity: 0.035 },
  ));
  return [...rings, ...spokeRoads(region, center, rings, spokeIndices, 'ridge-connector')];
}


function curvedRoad(id, region, controls, stepsPerSpan = 5, roadClass = 'local') {
  const points = [];
  for (let segment = 0; segment < controls.length - 1; segment += 1) {
    const p0 = controls[Math.max(0, segment - 1)];
    const p1 = controls[segment];
    const p2 = controls[segment + 1];
    const p3 = controls[Math.min(controls.length - 1, segment + 2)];
    for (let step = 0; step < stepsPerSpan; step += 1) {
      const t = step / stepsPerSpan, t2 = t * t, t3 = t2 * t;
      const sample = axis => 0.5 * ((2 * p1[axis]) + (-p0[axis] + p2[axis]) * t
        + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2
        + (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3);
      points.push([sample(0), sample(1)]);
    }
  }
  points.push(controls.at(-1));
  return road(id, region, points, roadClass);
}

function curvedRoadSection(id, region, controls, stepsPerSpan, startPoint, endPoint) {
  const route = curvedRoad(id, region, controls, stepsPerSpan);
  const pointIndex = point => route.points.findIndex(sample =>
    Math.hypot(sample[0] - point[0], sample[1] - point[1]) < 1e-6);
  const start = startPoint ? pointIndex(startPoint) : 0;
  const end = endPoint ? pointIndex(endPoint) : route.points.length - 1;
  if (start < 0 || end < start) throw new RangeError(`Invalid authored section for ${route.id}`);
  return Object.freeze({ ...route, points: Object.freeze(route.points.slice(start, end + 1)) });
}

function culDeSacTurnaround(id, region, endpoint, tangentToward, radius = 15) {
  const dx = tangentToward[0] - endpoint[0], dz = tangentToward[1] - endpoint[1];
  const length = Math.hypot(dx, dz);
  if (length < 1e-6) throw new RangeError(`Invalid turnaround tangent for ${id}`);
  const center = [endpoint[0] - dz / length * radius, endpoint[1] + dx / length * radius];
  const startAngle = Math.atan2(endpoint[1] - center[1], endpoint[0] - center[0]);
  const points = Array.from({ length: 21 }, (_, index) => {
    const angle = startAngle + Math.PI * 2 * index / 20;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
  points[0] = endpoint;
  points[points.length - 1] = endpoint;
  return Object.freeze({ ...road(id, region, points), turnaround: true });
}

function downtownRoads() {
  const region = 'downtown';
  return [
    Object.freeze({
      ...road('civic-roundabout', region, DOWNTOWN_CIVIC_ROUNDABOUT_POINTS, 'collector'),
      roundaboutId: DOWNTOWN_CIVIC_ROUNDABOUT_ID,
      roundaboutDirection: 1,
    }),
    curvedRoad('city-hall-crescent', region, [DOWNTOWN_CIVIC_EXITS.cityHall,[850,1400],[810,1080],[830,940],[950,830],[1110,790],[1270,850],[1380,980],[1360,1130],[1210,1250],[1100,1440],DOWNTOWN_CIVIC_EXITS.cityHall], 6, 'collector'),
    curvedRoad('waterfront-parkway', region, [[470,1450],[650,1480],[820,1435],[930,1340],DOWNTOWN_CIVIC_EXITS.waterfront,[1160,1370],[1330,1460]], 7, 'boulevard'),
    curvedRoad('market-avenue', region, [DOWNTOWN_CIVIC_EXITS.marketAvenue,[850,1210],[720,1080],[650,920],[700,760],[850,640]], 7, 'boulevard'),
    curvedRoad('university-row', region, [[850,640],[1020,610],[1180,690]], 6, 'collector'),
    curvedRoad('museum-quarter-loop', region, [[950,830],[900,700],[930,570],[1080,500],[1240,550],[1320,680]], 6, 'collector'),
    curvedRoad('garden-quarter-road', region, [[650,920],[590,1040],[500,1120],[510,1270],[620,1380],[820,1435]], 6, 'collector'),
    curvedRoad('civic-square-link', region, [[830,940],[700,900],[560,820],[480,700],[540,590],[690,540],[850,640]], 6, 'collector'),
    curvedRoad('theatre-row', region, [[950,830],[1100,930],[1210,1090],[1240,1160],[1240,1260],[1160,1370]], 6, 'street'),
    // This east-side spine carries the downtown-to-Neon Mile approach; its
    // Gallery Quarter branch steps down to a two-lane collector below.
    curvedRoad('east-boulevard', region, [[1270,850],[1450,790],[1590,850],[1640,1010],[1580,1170],[1450,1270],[1330,1460],[1500,1430]], 7, 'arterial'),
    curvedRoad('old-market-lane', region, [[500,1120],[620,1130],[720,1080],[810,1080],[890,1220]], 6, 'street'),
    curvedRoad('grand-theatre-avenue', region, [[1110,790],[1180,750],[1240,720],[1320,680]], 6, 'collector'),
    curvedRoad('museum-steps', region, [[930,570],[1080,550],[1190,610],[1180,690]], 5, 'street'),
    curvedRoad('civic-center-drive', region, [DOWNTOWN_CIVIC_EXITS.civicCenter,[1080,1190],[1110,1080],[1100,930]], 6, 'collector'),
    curvedRoad('east-market-lane', region, [[1360,1130],[1510,1210],[1660,1200],[1760,1090],[1640,1010]], 6, 'street'),
    curvedRoad('arts-quarter-link', region, [[1210,1250],[1310,1265],[1380,1310]], 6, 'collector'),
    curvedRoad('southwest-esplanade', region, [[470,1450],[450,1320],[510,1270]], 5, 'street'),
    curvedRoad('bayview-market-link', region, [[510,1270],[640,1180],[780,1140],[890,1220]], 6, 'street'),
    // A direct mid-block connector subdivides the oversized Palm Avenue block
    // between Bayview Market Link and City Hall Crescent. Its junctions use
    // shared centerline coordinates so parcels, routing, collision and maps
    // all receive the same frontage cut.
    road('palm-market-connector', region, [
      [517.0145188224108,1264.8143491213862],
      [827.5644062740901,1293.2802729892153],
    ], 'street'),
    curvedRoad('academy-street', region, [[700,760],[850,720],[1020,610]], 6, 'street'),
    curvedRoad('harbor-market-avenue', region, [[820,1435],[810,1350],[900,1260],DOWNTOWN_CIVIC_EXITS.harborMarket], 6, 'collector'),
    curvedRoad('east-wharf-street', region, [[1640,1240],[1550,1250],[1450,1270]], 5, 'street'),
    // Angled local cuts fill the lightly developed northeast blocks between
    // the museum/university streets and the eastern boulevard.
    curvedRoad('gallery-quarter-link', region, [[1320,680],[1385,650],[1450,690],[1510,770],[1590,850]], 6, 'collector'),
    curvedRoad('museum-arterial-link', region, [[1320,680],[1370,730],[1410,765],[1450,790]], 6, 'collector'),
    curvedRoad('east-campus-lane', region, [[1270,850],[1340,900],[1420,920],[1510,900],[1590,930],[1640,1010]], 6, 'street'),
    // Subdivide the oversized City Hall / Theatre / Campus block with a
    // crooked two-lane interior spine. Both ends meet City Hall Crescent in
    // open frontage gaps; the short campus branch forms a real T-junction at
    // the spine instead of stopping as a decorative stub.
    road('civic-interior-lane', region, [
      [1042.1931377069768,796.1685543967217],[1090,824],[1140,860],[1190,900],
      [1250,950],[1310,1000],[1359.2,1038],[1387.2,1039.6],
    ], 'street'),
    road('campus-court-link', region, [
      [1202.2901216406942,813.3229326013865],[1190,835],[1175,855],[1140,860],
    ], 'street'),
  ];
}

function neonMileRoads() {
  const region = 'neon-mile';
  return [
    // Keep the theatre boulevard's signature sweep, but let it end at the
    // southern arts streets instead of closing a large ring around the core.
    curvedRoad('theatre-boulevard', region, [[1940,1950],[1870,1890],[1810,1880],[1740,1870],[1710,1970],[1690,2110],[1730,2250],[1810,2305],[1900,2320]], 7, 'boulevard'),
    // Keep the marquee crescent, but branch it from the ocean route beyond
    // Lantern Garden instead of stacking another approach on the city hub.
    curvedRoad('neon-crescent-east', region, [[2300,2260],[2430,2030],[2480,2200],[2400,2350],[2220,2410],[2050,2280]], 7, 'collector'),
    // The studio connector meets the downtown arterial once at a deliberate
    // four-arm junction. Keep its eastern leg north of the arterial so the two
    // road ribbons do not cross again a few metres beyond the junction.
    curvedRoad('studio-row', region, [[1810,1880],[1810,1700],[1950,1680],[2110,1740],[2195,1825],[2300,1910]], 6, 'collector'),
    curvedRoad('music-quarter-loop', region, [[1660,2400],[1775,2515],[1960,2605],[2140,2575],[2290,2470],[2220,2410]], 7, 'collector'),
    curvedRoad('canal-side-drive', region, [[2190,2120],[2270,2150],[2390,2195],[2480,2200]], 6, 'street'),
    curvedRoad('grand-arcade', region, [[1900,2320],[1940,2370],[1930,2445],[2030,2530],[2140,2575]], 6, 'street'),
    curvedRoad('arts-district-avenue', region, [[2000,2000],[1980,2080],[2040,2140],[2050,2280],[1940,2440],[1850,2560],[1760,2540]], 7, 'boulevard'),
    curvedRoad('harbor-approach-east', region, [[2430,2030],[2580,1970],[2720,2030],[2810,2170],[2790,2320],[2680,2440],[2480,2400],[2400,2350]], 7, 'collector'),
    curvedRoad('cinema-street', region, [[1950,1680],[1955,1760],[1945,1840],[1970,1920],[1940,1950]], 6, 'street'),
    // Break the long cinema/theatre block with a crooked diagonal between
    // the existing theater corner and the western theater boulevard bend.
    curvedRoad('lantern-cross-street', region, [[1840,1970],[1810,1940],[1790,1900],[1760,1925],[1735,1945],[1690,1970]], 6, 'street'),
    curvedRoad('night-market-boulevard', region, [[1730,2250],[1900,2190],[2110,2140],[2270,2150]], 6, 'collector'),
    curvedRoad('eastside-ramp', region, [[2300,1910],[2260,2070],[2270,2150]], 6, 'street'),
    curvedRoad('crescent-connector', region, [[2140,1900],[2210,1830],[2330,1860],[2300,1910]], 6, 'street'),
    curvedRoad('arts-quarter-crossing', region, [[1660,2400],[1810,2360],[1950,2320],[2050,2280]], 6, 'collector'),
    curvedRoad('midtown-connector', region, [[1710,1855],[1690,1970],[1690,2110]], 6, 'collector'),
    // Keep one short market street from the arterial junction into the west
    // market blocks. The previous pair of diagonals tracked alongside the
    // arterial and then crossed it again, creating overlapping pavement.
    curvedRoad('west-market-street', region, [[1660,1540],[1670,1600],[1680,1650],[1685,1700],[1690,1760],[1705,1815],[1710,1855]], 6, 'street'),
    // A separate south-side connector fills a real block-length route between
    // the arterial and Theatre Boulevard while staying clear of the arterial.
    curvedRoad('midtown-market-avenue', region, [[1660,1540],[1700,1610],[1740,1695],[1780,1790],[1810,1880]], 6, 'collector'),
    // This boulevard crosses the arterial at one authored, signal-controlled
    // node, then feeds Theatre Boulevard. The matching arterial point lives in
    // the regional manifest so map, collision and traffic share the same node.
    road('arts-market-esplanade', region, [[1950,1680],[1950,1750],[1935,1810],[1915,1866],[1880,1882],[1870,1890]], 'boulevard'),
    curvedRoad('arts-market-lane', region, [[1685,1700],[1735,1715],[1760,1760],[1735,1800],[1710,1855]], 6, 'street'),
    // Extend the entertainment district into connected, irregular waterfront
    // blocks and join the existing Ocean Drive shore route at its true node.
    curvedRoad('oceanfront-avenue', region, [[2480,2400],[2580,2435],[2700,2495],[2790,2580],[2900,2700]], 7, 'boulevard'),
    curvedRoad('east-marina-drive', region, [[2810,2170],[2870,2220],[2950,2290],[3005,2390],[2990,2500],[2930,2585],[2859.504373177843,2655.131195335277]], 7, 'collector'),
    curvedRoad('marina-cut', region, [[2790,2320],[2840,2380],[2870,2440],[2910,2490],[2990,2500]], 6, 'street'),
    curvedRoad('harbor-ward-lane', region, [[2680,2440],[2745,2470],[2800,2510],[2860,2550],[2930,2585]], 6, 'street'),
    curvedRoad('crescent-waterfront-link', region, [[2400,2350],[2440,2390],[2500,2410],[2580,2435]], 6, 'street'),
    // Crooked cross streets are long enough to form real frontages and varied
    // block faces. Their endpoints are shared centerline nodes, so routing,
    // traffic, sidewalks, parcels and the atlas use the same street plan.
    curvedRoad('lantern-row', region, [[1870,1890],[1840,1970],[1865,2050],[1850,2125],[1900,2190]], 6, 'street'),
    // Make this connector a separate T-junction on Lantern Row. The previous
    // S-curve crossed Lantern Row and then rejoined it, creating two closely
    // spaced four-arm nodes.
    curvedRoad('theatre-market-link', region, [[1690,2110],[1750,2160],[1820,2180],[1850,2125]], 6, 'street'),
    curvedRoad('arcade-cut-through', region, [[1900,2320],[1960,2340],[2005,2385],[1970,2425],[1940,2440]], 6, 'street'),
    curvedRoad('arts-quarter-lane', region, [[1730,2250],[1790,2255],[1830,2290],[1810,2345],[1810,2360]], 6, 'street'),
    curvedRoad('music-quarter-link', region, [[1940,2440],[1980,2495],[2050,2520],[2120,2480],[2175,2435],[2220,2410]], 6, 'street'),
    curvedRoad('canal-crescent-diagonal', region, [[2190,2120],[2210,2080],[2275,2090],[2365,2030],[2430,2030]], 6, 'street'),
    curvedRoad('harbor-backstreet', region, [[2480,2200],[2530,2250],[2595,2290],[2635,2370],[2680,2440]], 6, 'street'),
  ];
}

function portAzureRoads() {
  const region = 'port-azure';
  const ring = ellipseRoad('container-terminal-loop', region, [-30,3280], 465, 275,
    { segments: 48, phase: .42, roughness: .07, eccentricity: .09 });
  const yardCrossStreet = road('yard-cross-street', region, [
    [-170,3280],[-140,3240],[-110,3230],[-80,3220],[-15,3240],
    [40,3220],[75,3210],[100,3200],
  ], 'local');
  const containerServiceLane = road('container-service-lane', region, [
    ring.points[38],[0,3120],[25,3185],[-15,3240],
  ], 'local');
  const connectorLayouts = [
    { ringIndex: 2, junction: [75,3210], bend: [300,3270] },
    { ringIndex: 8, junction: [40,3220], bend: [115,3435] },
    { ringIndex: 14, junction: [-80,3220], bend: [-95,3490] },
    { ringIndex: 20, junction: [-140,3240], bend: [-300,3350] },
    { ringIndex: 26, junction: [-110,3230], bend: [-265,3200] },
    { ringIndex: 32, junction: [-15,3240], bend: [-150,3140] },
    { ringIndex: 38, junction: [25,3185], bend: [60,3100] },
    { ringIndex: 44, junction: [100,3200], bend: [300,3230] },
  ];
  const connectors = connectorLayouts.map(({ ringIndex, junction, bend }, index) => curvedRoad(
    `yard-connector-${String(index + 1).padStart(2, '0')}`,
    region,
    [ring.points[ringIndex], bend, junction],
    5,
    'local',
  ));
  return [ring, ...connectors,
    yardCrossStreet,
    containerServiceLane,
    road('warehouse-loading-road', region, [[40,3220],[100,3280],[120,3316],[170,3390],[260,3420]], 'local'),
    curvedRoad('customs-approach', region, [[-170,3280],[-160,3350],[-250,3480],[-410,3440]], 6, 'boulevard'),
    road('pier-service-road', region, [[100,3200],[300,3230],[390,3190]], 'collector'),
  ];
}

function palmHeightsRoads() {
  const region = 'palm-heights';
  const vistaRidgeTurnaround = Object.freeze({
    ...ellipseRoad('vista-ridge-turnaround', region, [1215, 40], 15, 15,
      { segments: 20, phase: Math.PI, roughness: 0, eccentricity: 0 }),
    turnaround: true,
  });
  const ridgeAccessWestEndpoint = [596.2962962962964, -302.2222222222223];
  const northHillsideEndpoint = [515.5102040816327, -560.5830903790087];
  const westHillsideEndpoint = [727.4052478134112, -317.2594752186589];
  const ridgeAccessWest = curvedRoadSection('ridge-access-west', region,
    [[650, -360], [540, -260], [220, -90], [520, 10]], 6, ridgeAccessWestEndpoint);
  const northHillsideDrive = curvedRoadSection('north-hillside-drive', region,
    [[420, -200], [320, -340], [280, -470], [390, -560], [560, -540], [650, -360]],
    7, null, northHillsideEndpoint);
  const westHillsideLoop = curvedRoadSection('west-hillside-loop', region,
    [[360, 80], [470, -40], [560, -140], [650, -240], [740, -340], [650, -360]],
    7, null, westHillsideEndpoint);
  const ridgeAccessWestTurnaround = culDeSacTurnaround('ridge-access-west-turnaround', region,
    ridgeAccessWestEndpoint, [571.7592592592592, -281.87499999999994]);
  const northHillsideTurnaround = culDeSacTurnaround('north-hillside-turnaround', region,
    northHillsideEndpoint, [489.5918367346939, -565.539358600583]);
  const westHillsideTurnaround = culDeSacTurnaround('west-hillside-turnaround', region,
    westHillsideEndpoint, [714.0233236151604, -302.74052478134104]);
  return [
    curvedRoad('vista-ridge-drive', region, [
      [1200, 40], [1080, -140], [900, -290], [650, -360],
      [420, -200], [220, 80], [500, 360], [730, 580], [1040, 700],
      [1380, 700], [1680, 610], [1920, 430], [2100, 160], [2060, -100],
      [1840, -320], [1550, -430], [1360, -340],
    ], 5),
    vistaRidgeTurnaround,
    curvedRoad('west-canyon-crescent', region, [
      [650, -360], [750, -230], [910, -180], [1020, -40], [970, 120],
      [790, 150], [930, 40], [650, -360],
    ], 6),
    curvedRoad('west-view-terrace', region, [
      [500, 360], [460, 190], [520, 10], [650, -70], [790, 150], [970, 120],
    ], 6),
    curvedRoad('north-estates-loop', region, [
      [1550, -430], [1370, -260], [1230, -170], [1270, -5], [1400, 45],
      [1530, -40], [1640, -210], [1550, -430],
    ], 6),
    curvedRoad('east-overlook-loop', region, [
      [1920, 430], [1810, 270], [1870, 80], [2030, -10], [2130, 140],
      [2100, 320], [1920, 430],
    ], 6),
    curvedRoad('south-terrace-loop', region, [
      [1040, 700], [900, 520], [940, 330], [1110, 260], [1260, 330],
      [1350, 500], [1220, 640],
    ], 6),
    curvedRoad('east-estates-loop', region, [
      [1810, 270], [1670, 180], [1640, -30], [1760, -170], [1930, -190],
      [2030, -10], [1870, 80], [1810, 270],
    ], 6),
    ridgeAccessWest,
    ridgeAccessWestTurnaround,
    curvedRoad('ridge-access-center', region, [[1020, -40], [1160, 35], [1300, 200], [1400, 45]], 6),
    curvedRoad('ridge-access-east', region, [[1680, 610], [1770, 470], [1850, 360], [1963.36, 381.6]], 6),
    curvedRoad('overlook-court-west', region, [[500, 360], [610, 670], [500, 620], [460, 500]], 6),
    curvedRoad('palmetto-drive-north', region, [[900, -290], [890, -450], [1030, -510], [1220, -450], [1360, -340]], 6),
    curvedRoad('ridge-view-spur', region, [[1680, 610], [1770, 760], [1930, 820], [2070, 740], [2100, 560]], 6),
    curvedRoad('community-drive-south', region, [[1260, 330], [1420, 360], [1560, 460], [1620, 590], [1624.48, 635.2]], 6),
    curvedRoad('canopy-lane', region, [[940, 330], [940, 150]], 6),
    northHillsideDrive,
    northHillsideTurnaround,
    curvedRoad('southern-overlook-drive', region, [[730, 580], [760, 730], [930, 850], [1150, 870], [1320, 790], [1380, 700]], 7),
    curvedRoad('canopy-cross-street', region, [[970, 120], [1120, 190], [1110, 260], [980, 250]], 7),
    curvedRoad('west-garden-avenue', region, [[360, 80], [300, 210], [340, 380], [500, 500], [730, 580]], 7),
    westHillsideLoop,
    westHillsideTurnaround,
    curvedRoad('north-saddle-estates', region, [[1602.72, -422.56], [1650, -550], [1830, -610], [2020, -500], [2060, -320], [1840, -320]], 7),
    curvedRoad('south-estates-lane', region, [[786.4, 612.32], [820, 730], [1010, 800], [1190, 840], [1380, 790], [1380, 700]], 7),
    curvedRoad('south-ridge-connection', region, [[1260, 330], [1120, 450], [1050, 580], [1040, 700]], 7),
  ];
}

function goldenValleyRoads() {
  const region = 'golden-valley';
  // Keep the regional highway connection at a simple rural T-junction. The
  // collector follows the drainage swale, and individual farm lanes branch
  // from it at separated points instead of converging into a six-way knot.
  const spines = [
    { id: 'farmstead-loop', points: [[-2810, -590], [-2780, -360], [-2550, -270], [-2320, -320], [-2080, -500], [-1840, -450]] },
    { id: 'orchard-loop-west', points: [[-2550, -270], [-2740, -215], [-2914.938396, -144.815187], [-3070.823, -234.815], [-3018.908, -204.815], [-2810.969, -84.815], [-2759.992, -54.815], [-2700, 100], [-2900, 300], [-3200, 230], [-3560, 110], [-3830, 40]] },
    { id: 'irrigation-loop-north', points: [[-2550, -850], [-2720, -800], [-2920, -700], [-3150, -600], [-3300, -820], [-3560, -910], [-3850, -850]] },
    { id: 'harvest-loop-south', points: [[-2550, -270], [-2450, -30], [-2260, 160], [-2050, 230], [-1820, 150]] },
    { id: 'outer-field-lane', points: [[-3180, -230], [-3000, 10], [-2820, 210], [-2560, 300], [-2443.203176, 422.897089], [-2400, 580], [-2250, 650]] },
  ];
  const roads = spines.map(({ id, points }) => road(id, region, points));
  const branches = [
    [[-2795,-475],[-2730,-520],[-2590,-660]], [[-2630,-301],[-2390,-440],[-2220,-540]],
    [[-2320,-320],[-2200,-180],[-2040,-120]], [[-2080,-500],[-1940,-670],[-1760,-700]],
    [[-3180,-230],[-3370,-350],[-3580,-310]], [[-3320,20],[-3450,250],[-3650,340]],
    [[-3560,110],[-3760,220],[-3980,200]], [[-3830,40],[-4030,-80],[-4160,-250]],
    [[-3150,-600],[-2980,-780],[-2790,-850]], [[-3300,-820],[-3240,-1040],[-3060,-1170]],
    [[-3560,-910],[-3740,-1050],[-3960,-1060]], [[-3850,-850],[-4060,-720],[-4230,-760]],
    [[-2450,-30],[-2570,100],[-2700,160]], [[-2260,160],[-2310,380],[-2460,510]],
    [[-2050,230],[-1920,420],[-1730,480]], [[-1820,150],[-1660,10],[-1480,-20]],
    [[-3000,10],[-3150,180],[-3350,260]], [[-2820,210],[-2910,410],[-3080,540]],
    [[-2560,300],[-2510,500],[-2350,640]], [[-2280,280],[-2130,430],[-1950,480]],
    [[-2730,-520],[-2800,-690],[-2890,-800]], [[-2390,-440],[-2310,-620],[-2150,-720]],
    [[-2200,-180],[-2090,-330],[-1930,-360]], [[-1940,-670],[-1810,-850],[-1610,-880]],
    [[-3370,-350],[-3500,-500],[-3700,-550]], [[-3450,250],[-3410,450],[-3260,570]],
    [[-3760,220],[-3920,400],[-4130,420]], [[-4030,-80],[-4220,20],[-4380,-50]],
    [[-2980,-780],[-2800,-990],[-2610,-1010]], [[-3240,-1040],[-3180,-1230],[-3010,-1320]],
    [[-3740,-1050],[-3890,-1240],[-4110,-1290]], [[-4060,-720],[-4230,-590],[-4390,-610]],
    [[-2080,-500],[-1970,-300],[-1810,-220]], [[-3830,40],[-4020,300],[-4250,330]],
    [[-3850,-850],[-3970,-970],[-4180,-960]], [[-2280,280],[-2200,80],[-2030,-20]],
  ];
  const joinToSpine = point => {
    let nearest = null;
    for (const spine of spines) {
      for (let index = 1; index < spine.points.length; index += 1) {
        const [ax, az] = spine.points[index - 1], [bx, bz] = spine.points[index];
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((point[0] - ax) * dx + (point[1] - az) * dz) / (dx * dx + dz * dz)));
        const projected = [ax + dx * t, az + dz * t];
        const distance = Math.hypot(point[0] - projected[0], point[1] - projected[1]);
        if (!nearest || distance < nearest.distance) nearest = { point: projected, distance };
      }
    }
    return nearest.point;
  };
  branches.forEach(([start, ...rest], index) => roads.push(road(
    `field-lane-${String(index + 1).padStart(2, '0')}`, region, [joinToSpine(start), ...rest])));
  return roads;
}

function redstoneRoads() {
  const region = 'redstone';
  const center = [-3400, -2600];
  // Keep the settlement spine distinct from the arroyo route. The former
  // layout stacked three centerlines on one approach and crossed itself at
  // the same nodes, creating five to seven approaches at every stop.
  const washRoads = [
    road('west-arroyo-road', region, [[-3540, -2510], [-3720, -2200], [-3280, -2050]]),
    road('north-dry-wash-road', region, [[-3160, -2200], [-3060, -2020], [-2980, -1900]]),
    road('rock-arch-access', region, [[-3540, -2510], [-3615, -2615], [-3700, -2750]]),
  ];
  const mainStreet = road('main-street', region, [
    center, [-3220, -2370], [-3160, -2200], [-3280, -2050], [-3480, -1980],
    [-3680, -2050], [-3760, -2210], [-3670, -2380], [-3540, -2510], center,
  ], 'main-street');
  return [...washRoads, mainStreet];
}

function airportRoads() {
  const region = 'san-amaro-airfield';
  const center = [2400, -900];
  const roundabout = Object.freeze({
    ...road('roundabout', region, SAN_AMARO_ROUNDABOUT_POINTS, 'collector', 20),
    id: SAN_AMARO_ROUNDABOUT_ID,
    roundaboutId: SAN_AMARO_ROUNDABOUT_ID,
    roundaboutDirection: 1,
  });
  const perimeter = ellipseRoad('airport-access-loop', region, center, 720, 860,
    { segments: 48, phase: 0.3, roughness: 0.018, eccentricity: 0.015 });
  const terminal = ellipseRoad('terminal-circulation', region, [2570, -720], 120, 90,
    { segments: 24, phase: 0.6, roughness: 0.02, eccentricity: 0.01 });
  return [
    roundabout,
    perimeter,
    terminal,
    road('airport-loop-connector', region, [SAN_AMARO_ROUNDABOUT_GATES.airportLoop, perimeter.points[0]]),
    road('terminal-connector', region, [SAN_AMARO_ROUNDABOUT_GATES.terminal, [2445, -820], terminal.points[12]]),
    road('west-hangar-access', region, [SAN_AMARO_ROUNDABOUT_GATES.westHangar, [2290, -980], [2160, -730], [2140, -590], [2220, -470]]),
    road('east-service-access', region, [SAN_AMARO_ROUNDABOUT_GATES.eastService, [2530, -1010], [2670, -1160], [2750, -1300]]),
  ];
}

function starfishRoads() {
  const region = 'starfish-key';
  const center = [4000, 3800];
  const ring = ellipseRoad('island-shore-drive', region, center, 500, 395,
    { segments: 40, phase: 0.9, roughness: 0.035, eccentricity: 0.025 });
  return [ring, ...spokeRoads(region, center, [ring], [0, 10, 20, 30], 'resort-lane')];
}

function pinewoodRoads() {
  const region = 'pinewood';
  const center = [2000, -2800];
  // Keep the forest spine 40 m southwest of its former airfield-parallel
  // alignment. Both roads meet only at the Pinewood hub, and the campground
  // spur now branches from the offset contour instead of the airfield ribbon.
  const forestContourOffset = [-80 / Math.sqrt(5), -40 / Math.sqrt(5)];
  const originalNorthContour = [
    center, [1962.435940808697,-2707.3324236522953], [1920.876997140253,-2616.3857571906965],
    [1875.5195365793993,-2527.272168762539], [1826.54486186106,-2440.0936932419963],
    [1774.1185877130667,-2354.9458722656923], [1718.3902146130672,-2271.921417785752],
    [1659.4926921307456,-2191.114088024144], [1597.5419503567432,-2112.6229204298647],
    [1532.6365221187937,-2036.556892211178], [1464.8574853420644,-1963.0399886751734],
    [1394.2690336152662,-1892.2165558401257], [1320.9200429608252,-1824.256689048854],
    [1244.8470458951927,-1759.3612482817753], [1166.0790368777468,-1697.765877103786],
    [1084.644480019996,-1639.743131130909], [1000.5807075937506,-1585.60152285303],
    [913.9455063939795,-1535.6800558126793], [824.8300290251825,-1490.3368355376429],
    [788.5182630379135,-1473.5623734118997],
  ];
  // The north/south forest spine is Pinewood's collector route. Keeping it
  // above the access roads in the hierarchy makes the central junction legible
  // and gives the scenic and airfield approaches clear stop control.
  const northForestSpine = road('forest-spine-north', region, originalNorthContour.map((point, index) => (
    index === 0 ? point : [point[0] + forestContourOffset[0], point[1] + forestContourOffset[1]]
  )), 'collector');
  const southForestSpine = road('forest-spine-south', region, [
    center, [2033.3589900829509,-2894.262387509653], [2062.2914385239887,-2989.9755076812535],
    [2086.5692397823736,-3086.973104594849], [2105.9653325389518,-3185.062808482911],
    [2120.2650940709746,-3284.0232730167327], [2129.281552230398,-3383.603580454461],
    [2132.8734705420743,-3483.526278076899], [2130.9640038281154,-3583.495108427675],
    [2123.556388103808,-3683.207550054518], [2110.7426832713295,-3782.3708107971997],
    [2092.702476513325,-3880.718436798442], [2069.6906415572644,-3978.0239658564205],
    [2042.0159406710552,-4074.1085588259407], [2010.0143067747217,-4168.841125116975],
    [1974.0212812541229,-4262.131370661683], [1934.3473421858973,-4353.917619651745],
    [1891.258393080082,-4444.151792910717], [1844.9622504878635,-4532.783680413015],
    [1813.2200436652263,-4589.504440677914],
  ], 'collector');
  return [
    northForestSpine,
    southForestSpine,
    road('forest-road-south', region, [southForestSpine.points[6], [2220,-3060], [2320,-2370]]),
    road('pinewood-campground-access', region, [
      northForestSpine.points[4], [1768,-2440], [1758.1241994999227,-2417.3593095505757],
    ]),
    road('logging-creek-access', region, [
      southForestSpine.points[8], [2095.1638078158867,-3706.959054442234], [2059.363611803658,-3830.423000456793],
    ]),
    road('pinewood-trailhead-access', region, [
      southForestSpine.points[14], [1939.2427396317557,-4276.155547652479], [1868.4711724887898,-4383.469970187983],
    ]),
  ];
}

function northernRangeRoads() {
  const region = 'northern-range';
  const center = [100, -3400];
  // This single switchback spine contours the broad summit instead of
  // repeating oval circuits. Its authored samples keep the descent gradual
  // while carrying the road from the regional hub through the high country
  // toward lower foothills.
  const spine = road('timberline-contour-road', region, [
    center, [122.57196739837435,-3395.3994755057574], [143.1110536634855,-3381.664912813232],
    [160.48844400651123,-3358.334113106512], [172.66593172545606,-3324.541660819447],
    [176.4680177173556,-3279.505684725832], [167.4289282494068,-3223.2359722417164],
    [139.98654415760248,-3157.4099313002857], [88.15826594638033,-3086.0370701511315],
    [6.395626678974551,-3015.4360880897248], [-110.10066871303218,-2953.5133517321415],
    [-266.15874083303834,-2909.1180602429927], [-467.89916209561306,-2892.9525153803315],
    [-719.3039357660185,-2922.3876757687635], [-992.4984964323392,-3029.784564807251],
    [-1165.229735660965,-3240.1643139024163], [-1113.9349237336435,-3491.702375518838],
    [-919.6454890486777,-3689.299588772215], [-712.5599692688457,-3820.471649285475],
    [-529.1430997095675,-3907.291988203425], [-366.55621083657434,-3963.9695786953444],
    [-218.22157956463377,-3996.4770815076427], [-80.42643949306992,-4006.775387986803],
    [47.473762494401676,-3995.5883652756065], [164.0809017143959,-3964.181714690969],
    [267.37134401870776,-3915.116030081273], [355.886657519281,-3851.90999896672],
    [429.1842450620309,-3778.1496463776903], [487.59943753617705,-3696.771147168673],
    [531.7483971808539,-3609.8320321182755], [562.1075302906888,-3518.6490475759565],
    [578.7774388345688,-3424.086267975752], [581.3972766634585,-3326.851704988325],
    [569.1573292705641,-3227.7554899397537], [540.8701718038224,-3127.925580845418],
    [495.0844037560477,-3028.991049799435], [430.2489487712311,-2933.227284127829],
    [344.9277731144002,-2843.622731228932], [238.01992398456278,-2763.7832609622938],
    [108.82707420179128,-2697.6007290242223], [-43.304431315843146,-2648.7718630553277],
    [-219.99391134988537,-2620.5493214183716], [-425.3968060936709,-2616.3556462680267],
    [-667.4130161803207,-2642.170491355776], [-953.8439161783654,-2712.4834863902697],
    [-1265.283593788645,-2859.4459852670648], [-1496.3700755160778,-3116.218063081658],
    [-1503.0224933021454,-3440.2968344266606], [-1305.3644833468074,-3723.4206986926747],
    [-1053.8733792893863,-3925.3640425805042], [-822.6623152625341,-4070.3534110261203],
    [-614.3231411255595,-4180.093429902169], [-417.4825898053159,-4262.599170037068],
    [-223.73041274958587,-4317.237945989874], [-30.645994284475165,-4339.106936472873],
    [158.10061277573539,-4323.48279521999], [335.00659236495994,-4269.765906894306],
    [492.52999493043427,-4182.499337843763], [625.8202140665028,-4069.159049959854],
    [732.9831390704005,-3937.188716254955], [813.8115634660282,-3792.4212278044447],
    [868.489155193787,-3639.063472761083], [896.9592744323168,-3480.390087635954],
    [901.268744468689,-3400.0000000000005],
  ]);
  return [
    spine,
    road('timber-lookout-spur', region, [
      spine.points[14], [-1069.490864611234,-3106.6045323965636], [-1146.4832327901286,-3183.4244999858756],
    ]),
    road('eagle-pass-overlook-spur', region, [
      spine.points[30], [563.7195087248073,-3390.00921327855], [565.3314871589258,-3261.3693789811437],
    ]),
    road('north-trailhead-spur', region, [
      spine.points[56], [442.2145981643671,-4191.892790745776], [549.4226039637742,-4114.019674597247],
    ]),
  ];
}

function silverLakeRoads() {
  const region = 'silver-lake';
  // Silver Lake's center is water. Both scenic access roads enter from the
  // established west-shore arterial node and follow land-side contours to
  // the northwest marina shore and southern campground shore.
  const entry = [-2200, -2050];
  return [
    road('northwest-marina-access', region, [
      entry, [-2170,-2040], [-2140,-2030], [-2110,-2020], [-2080,-2010], [-2090,-2030],
      [-2100,-2050], [-2110,-2070], [-2120,-2090], [-2130,-2110], [-2140,-2130], [-2150,-2150],
      [-2160,-2170], [-2170,-2190], [-2180,-2210], [-2190,-2230], [-2200,-2250], [-2210,-2270],
      [-2180,-2260], [-2150,-2250], [-2120,-2240], [-2090,-2230], [-2060,-2220], [-2030,-2210],
      [-2000,-2200], [-2020,-2230], [-2040,-2260], [-2060,-2290], [-2080,-2320], [-2030,-2280],
      [-2000,-2270], [-1970,-2260], [-1940,-2250], [-1960,-2280], [-1980,-2310], [-2000,-2340],
      [-2020,-2370], [-2040,-2400], [-2060,-2430], [-2080,-2460], [-2100,-2490], [-2110,-2510],
      [-2120,-2530], [-2130,-2550], [-2140,-2570], [-2150,-2590], [-2160,-2610], [-2170,-2630],
      [-2140,-2610], [-2110,-2590], [-2080,-2570], [-2050,-2550], [-2030,-2540], [-2010,-2530],
      [-1990,-2520], [-1970,-2510], [-1950,-2500], [-1930,-2490], [-1910,-2480], [-1890,-2470],
      [-1910,-2500], [-1930,-2530], [-1950,-2560], [-1970,-2590], [-1990,-2620], [-2000,-2640],
      [-2010,-2660], [-2020,-2680], [-2030,-2700], [-2040,-2720], [-2010,-2700], [-1980,-2680],
      [-1950,-2660], [-1920,-2640], [-1890,-2620], [-1870,-2610], [-1850,-2600], [-1830,-2590],
      [-1810,-2580], [-1790,-2570], [-1810,-2600], [-1830,-2630], [-1810,-2620], [-1790,-2610],
      [-1770,-2600], [-1790,-2630], [-1810,-2660], [-1830,-2690], [-1850,-2720], [-1860,-2740],
      [-1870,-2760], [-1880,-2780], [-1850,-2760], [-1820,-2740], [-1790,-2720], [-1760,-2700],
      [-1740,-2690], [-1720,-2680], [-1700,-2670], [-1680,-2660], [-1700,-2690], [-1720,-2720],
      [-1740,-2750], [-1760,-2780], [-1770,-2800], [-1780,-2820], [-1790,-2840], [-1760,-2820],
      [-1730,-2800], [-1700,-2780], [-1670,-2760], [-1650,-2750], [-1630,-2740], [-1610,-2730],
      [-1590,-2720], [-1610,-2750], [-1630,-2780], [-1610,-2770], [-1590,-2760], [-1570,-2750],
      [-1550,-2740], [-1570,-2770], [-1590,-2800], [-1610,-2830], [-1620,-2850], [-1630,-2870],
      [-1640,-2890], [-1650,-2910], [-1620,-2890], [-1590,-2870], [-1560,-2850], [-1540,-2840],
      [-1520,-2830], [-1500,-2820], [-1480,-2810], [-1500,-2840], [-1520,-2870], [-1530,-2890],
      [-1540,-2910], [-1550,-2930], [-1560,-2950], [-1570,-2980], [-1560,-2970], [-1530,-2950],
      [-1500,-2930], [-1470,-2910], [-1450,-2900], [-1430,-2890], [-1410,-2880], [-1390,-2870],
    ]),
    road('south-shore-campground-access', region, [
      entry, [-2180,-2020], [-2160,-1990], [-2140,-1960], [-2120,-1930], [-2100,-1900],
      [-2080,-1870], [-2060,-1840], [-2040,-1810], [-2020,-1780], [-2000,-1750], [-1980,-1720],
      [-1960,-1690], [-1940,-1660], [-1920,-1630], [-1900,-1600], [-1880,-1570], [-1860,-1540],
      [-1840,-1510], [-1820,-1480], [-1800,-1450], [-1790,-1440], [-1780,-1430], [-1770,-1420],
      [-1760,-1410], [-1750,-1400], [-1740,-1390], [-1730,-1380], [-1720,-1370], [-1710,-1360],
      [-1700,-1350], [-1690,-1340], [-1680,-1330], [-1670,-1320], [-1660,-1310], [-1650,-1300],
      [-1640,-1290], [-1630,-1280], [-1620,-1270], [-1610,-1260], [-1600,-1250], [-1590,-1240],
      [-1580,-1230], [-1570,-1220], [-1560,-1210], [-1550,-1200], [-1540,-1190], [-1530,-1180],
      [-1520,-1170], [-1510,-1160], [-1500,-1150],
    ]),
  ];
}

function westCapeRoads() {
  const region = 'west-cape';
  const center = [-3300, 2800];
  const ring = ellipseRoad('fishing-village-loop', region, center, 620, 300,
    { segments: 36, phase: 0.8, roughness: 0.035, eccentricity: 0.02 });
  return [
    ring,
    road('village-radial-connector', region, [center, ring.points[0]]),
    road('cliffside-lane', region, [center, [-3040, 2500], [-2830, 2320], [-2740, 2140], [-2810, 1960]]),
    road('harbor-approach', region, [ring.points[13], [-3820, 3210], [-3760, 3370]]),
  ];
}

export const DISTRICT_ROADS = Object.freeze([
  ...downtownRoads(),
  ...neonMileRoads(),
  ...portAzureRoads(),
  ...palmHeightsRoads(),
  ...goldenValleyRoads(),
  ...redstoneRoads(),
  ...airportRoads(),
  ...starfishRoads(),
  ...pinewoodRoads(),
  ...northernRangeRoads(),
  ...silverLakeRoads(),
  ...westCapeRoads(),
]);
