import { withRoadClass } from './road-classes.mjs';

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

const road = (id, region, points, roadClass = DEFAULT_ROAD_CLASS_BY_REGION[region] ?? 'local') => withRoadClass({
  id: `local-${region}-${id}`,
  from: region,
  to: region,
  kind: 'local',
  sidewalk: SIDEWALK_REGIONS.has(region),
  points: Object.freeze(points.map(point => Object.freeze(point))),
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

function downtownRoads() {
  const region = 'downtown';
  return [
    curvedRoad('city-hall-crescent', region, [[1000,1300],[890,1220],[810,1080],[830,940],[950,830],[1110,790],[1270,850],[1380,980],[1360,1130],[1210,1250],[1000,1300]], 6, 'collector'),
    curvedRoad('waterfront-parkway', region, [[470,1450],[650,1480],[820,1435],[930,1340],[1000,1300],[1160,1370],[1330,1460],[1500,1430]], 7, 'boulevard'),
    curvedRoad('market-avenue', region, [[1000,1300],[850,1210],[720,1080],[650,920],[700,760],[850,640]], 7, 'boulevard'),
    curvedRoad('university-row', region, [[850,640],[1020,610],[1180,690],[1270,850]], 6, 'collector'),
    curvedRoad('museum-quarter-loop', region, [[950,830],[900,700],[930,570],[1080,500],[1240,550],[1320,680],[1270,850]], 6, 'collector'),
    curvedRoad('garden-quarter-road', region, [[720,1080],[590,1040],[500,1120],[510,1270],[620,1380],[820,1435]], 6, 'collector'),
    curvedRoad('civic-square-link', region, [[830,940],[700,900],[560,820],[480,700],[540,590],[690,540],[850,640]], 6, 'collector'),
    curvedRoad('theatre-row', region, [[950,830],[1100,930],[1210,1090],[1210,1250],[1160,1370]], 6, 'street'),
    // This east-side spine carries the downtown-to-Neon Mile approach; its
    // Gallery Quarter branch steps down to a two-lane collector below.
    curvedRoad('east-boulevard', region, [[1270,850],[1450,790],[1590,850],[1640,1010],[1580,1170],[1450,1270],[1330,1460],[1500,1430]], 7, 'arterial'),
    curvedRoad('old-market-lane', region, [[500,1120],[620,1130],[720,1080],[810,1080],[890,1220]], 6, 'street'),
    curvedRoad('museum-steps', region, [[930,570],[1080,550],[1190,610],[1180,690]], 5, 'street'),
    curvedRoad('civic-center-drive', region, [[1000,1300],[1080,1190],[1110,1080],[1100,930]], 6, 'collector'),
    curvedRoad('east-market-lane', region, [[1360,1130],[1510,1210],[1660,1200],[1760,1090],[1640,1010]], 6, 'street'),
    curvedRoad('arts-quarter-link', region, [[1210,1250],[1370,1320],[1500,1430]], 6, 'collector'),
    curvedRoad('southwest-esplanade', region, [[470,1450],[450,1320],[510,1270],[620,1380]], 5, 'street'),
    curvedRoad('bayview-market-link', region, [[510,1270],[640,1180],[780,1140],[890,1220]], 6, 'street'),
    curvedRoad('grand-theatre-avenue', region, [[950,830],[1040,760],[1180,690],[1270,850]], 6, 'collector'),
    curvedRoad('academy-street', region, [[700,760],[850,720],[1020,610]], 6, 'street'),
    curvedRoad('central-bridge-street', region, [[720,1080],[830,940],[950,1000],[1100,930],[1210,1090]], 6, 'collector'),
    curvedRoad('civic-park-approach', region, [[930,570],[850,640],[700,760]], 6, 'street'),
    curvedRoad('harbor-market-avenue', region, [[820,1435],[810,1350],[900,1260],[1000,1300]], 6, 'collector'),
    curvedRoad('east-wharf-street', region, [[1450,1270],[1530,1370],[1500,1430]], 5, 'street'),
    // Angled local cuts fill the lightly developed northeast blocks between
    // the museum/university streets and the eastern boulevard.
    curvedRoad('gallery-quarter-link', region, [[1320,680],[1385,650],[1450,690],[1510,770],[1590,850]], 6, 'collector'),
    curvedRoad('east-campus-lane', region, [[1270,850],[1340,900],[1420,920],[1510,900],[1590,930],[1640,1010]], 6, 'street'),
  ];
}

function neonMileRoads() {
  const region = 'neon-mile';
  return [
    // Keep the theatre boulevard's signature sweep, but let it end at the
    // southern arts streets instead of closing a large ring around the core.
    curvedRoad('theatre-boulevard', region, [[1940,1950],[1870,1890],[1740,1870],[1710,1970],[1690,2110],[1730,2250],[1810,2305],[1900,2320]], 7, 'boulevard'),
    // Keep the marquee crescent, but branch it from the ocean route beyond
    // Lantern Garden instead of stacking another approach on the city hub.
    curvedRoad('neon-crescent-east', region, [[2300,2260],[2430,2030],[2480,2200],[2400,2350],[2220,2410],[2050,2280]], 7, 'collector'),
    curvedRoad('studio-row', region, [[1740,1870],[1810,1740],[1960,1695],[2110,1740],[2195,1825],[2300,1910]], 6, 'collector'),
    curvedRoad('music-quarter-loop', region, [[1730,2250],[1660,2400],[1775,2515],[1960,2605],[2140,2575],[2290,2470],[2220,2410]], 7, 'collector'),
    curvedRoad('night-market-link', region, [[1690,2110],[1730,2140],[1760,2205],[1715,2330],[1730,2250]], 6, 'street'),
    curvedRoad('canal-side-drive', region, [[2110,2140],[2190,2120],[2270,2150],[2390,2195],[2480,2200]], 6, 'street'),
    curvedRoad('grand-arcade', region, [[1900,2320],[1940,2370],[1930,2445],[2030,2530],[2140,2575]], 6, 'street'),
    curvedRoad('arts-district-avenue', region, [[2000,2000],[1980,2080],[2040,2140],[2050,2280],[1940,2440],[1850,2560],[1760,2540]], 7, 'boulevard'),
    curvedRoad('harbor-approach-east', region, [[2430,2030],[2580,1970],[2720,2030],[2810,2170],[2790,2320],[2680,2440],[2480,2400],[2400,2350]], 7, 'collector'),
    curvedRoad('cinema-street', region, [[1950,1680],[1955,1760],[1945,1840],[1970,1920],[1940,1950]], 6, 'street'),
    curvedRoad('night-market-boulevard', region, [[1730,2250],[1900,2190],[2110,2140],[2270,2150]], 6, 'collector'),
    curvedRoad('eastside-ramp', region, [[2300,1910],[2260,2070],[2270,2150]], 6, 'street'),
    curvedRoad('crescent-connector', region, [[2140,1900],[2210,1830],[2330,1860],[2430,2030]], 6, 'street'),
    curvedRoad('arts-quarter-crossing', region, [[1660,2400],[1810,2360],[1950,2320],[2050,2280]], 6, 'collector'),
    curvedRoad('midtown-connector', region, [[1810,1700],[1760,1770],[1710,1855],[1690,1970],[1690,2110]], 6, 'collector'),
    // Carry the walkable city west across the Downtown/Neon Mile arterial gap.
    // These diagonals create irregular frontage blocks rather than an empty
    // connector corridor or a second copy of either district's street pattern.
    curvedRoad('midtown-market-avenue', region, [[1660,1540],[1700,1575],[1750,1630],[1810,1700],[1850,1790],[1870,1890]], 6, 'collector'),
    curvedRoad('arts-market-esplanade', region, [[1810,1700],[1830,1760],[1895,1790],[1905,1850],[1870,1890]], 6, 'boulevard'),
    curvedRoad('west-market-street', region, [[1660,1540],[1690,1590],[1705,1645],[1685,1700],[1710,1740],[1810,1700]], 6, 'street'),
    curvedRoad('arts-market-lane', region, [[1685,1700],[1735,1715],[1760,1760],[1735,1800],[1710,1855]], 6, 'street'),
    // Extend the entertainment district into connected, irregular waterfront
    // blocks and join the existing Ocean Drive shore route at its true node.
    curvedRoad('oceanfront-avenue', region, [[2480,2400],[2580,2435],[2700,2495],[2790,2580],[2900,2700]], 7, 'boulevard'),
    curvedRoad('east-marina-drive', region, [[2810,2170],[2870,2220],[2950,2290],[3005,2390],[2990,2500],[2930,2585],[2900,2700]], 7, 'collector'),
    curvedRoad('marina-cut', region, [[2790,2320],[2840,2380],[2870,2440],[2910,2490],[2990,2500]], 6, 'street'),
    curvedRoad('harbor-ward-lane', region, [[2680,2440],[2745,2470],[2800,2510],[2860,2550],[2930,2585]], 6, 'street'),
    curvedRoad('crescent-waterfront-link', region, [[2400,2350],[2440,2390],[2500,2410],[2580,2435]], 6, 'street'),
    // Crooked cross streets are long enough to form real frontages and varied
    // block faces. Their endpoints are shared centerline nodes, so routing,
    // traffic, sidewalks, parcels and the atlas use the same street plan.
    curvedRoad('lantern-row', region, [[1870,1890],[1840,1970],[1865,2050],[1850,2125],[1900,2190]], 6, 'street'),
    curvedRoad('studio-cinema-link', region, [[1810,1740],[1850,1700],[1890,1670],[1940,1665],[1950,1680]], 6, 'street'),
    curvedRoad('theatre-market-link', region, [[1690,2110],[1750,2070],[1820,2090],[1875,2140],[1900,2190]], 6, 'street'),
    curvedRoad('arcade-cut-through', region, [[1900,2320],[1960,2340],[2005,2385],[1970,2425],[1940,2440]], 6, 'street'),
    curvedRoad('arts-quarter-lane', region, [[1730,2250],[1790,2255],[1830,2290],[1810,2345],[1810,2360]], 6, 'street'),
    curvedRoad('music-quarter-link', region, [[1940,2440],[1980,2495],[2050,2520],[2120,2480],[2175,2435],[2220,2410]], 6, 'street'),
    curvedRoad('canal-crescent-diagonal', region, [[2110,2140],[2180,2080],[2275,2090],[2365,2030],[2430,2030]], 6, 'street'),
    curvedRoad('harbor-backstreet', region, [[2480,2200],[2530,2250],[2595,2290],[2635,2370],[2680,2440]], 6, 'street'),
  ];
}

function portAzureRoads() {
  const region = 'port-azure';
  const ring = ellipseRoad('container-terminal-loop', region, [-30,3280], 440, 260,
    { segments: 48, phase: .42, roughness: .07, eccentricity: .09 });
  const connectors = spokeRoads(region, [0,3300], [ring], [2,8,14,20,26,32,38,44], 'yard-connector');
  return [ring, ...connectors,
    curvedRoad('customs-approach', region, [[0,3300],[-110,3410],[-250,3480],[-410,3440]], 6, 'boulevard'),
    curvedRoad('pier-service-road', region, [[0,3300],[120,3200],[255,3150],[390,3190]], 6, 'collector'),
  ];
}

function palmHeightsRoads() {
  const region = 'palm-heights';
  return [
    curvedRoad('vista-ridge-drive', region, [
      [1300, 200], [1200, 40], [1080, -140], [900, -290], [650, -360],
      [420, -200], [360, 80], [500, 360], [730, 580], [1040, 700],
      [1380, 700], [1680, 610], [1920, 430], [2100, 160], [2060, -100],
      [1840, -320], [1550, -430], [1360, -340], [1300, 200],
    ], 5),
    curvedRoad('west-canyon-crescent', region, [
      [650, -360], [750, -230], [910, -180], [1020, -40], [970, 120],
      [790, 150], [640, 40], [650, -360],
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
      [1350, 500], [1220, 640], [1040, 700],
    ], 6),
    curvedRoad('terrace-park-loop', region, [
      [790, 150], [860, 270], [980, 250], [1110, 260], [1260, 330],
      [1110, 430], [930, 390], [790, 150],
    ], 6),
    curvedRoad('east-estates-loop', region, [
      [1810, 270], [1670, 180], [1640, -30], [1760, -170], [1930, -190],
      [2030, -10], [1870, 80], [1810, 270],
    ], 6),
    curvedRoad('ridge-access-west', region, [[650, -360], [540, -260], [470, -90], [520, 10]], 6),
    curvedRoad('ridge-access-center', region, [[1020, -40], [1160, 35], [1300, 200], [1400, 45]], 6),
    curvedRoad('ridge-access-east', region, [[1680, 610], [1770, 470], [1810, 270], [1920, 430]], 6),
    curvedRoad('overlook-court-west', region, [[730, 580], [610, 670], [500, 620], [460, 500]], 6),
    curvedRoad('palmetto-drive-north', region, [[900, -290], [890, -450], [1030, -510], [1220, -450], [1360, -340]], 6),
    curvedRoad('ridge-view-spur', region, [[1680, 610], [1770, 760], [1930, 820], [2070, 740], [2100, 560]], 6),
    curvedRoad('community-drive-south', region, [[1260, 330], [1420, 360], [1560, 460], [1620, 590], [1680, 610]], 6),
    curvedRoad('canopy-lane', region, [[940, 330], [800, 390], [690, 300], [650, 180], [790, 150]], 6),
    curvedRoad('north-hillside-drive', region, [[420, -200], [320, -340], [280, -470], [390, -560], [560, -540], [650, -360]], 7),
    curvedRoad('southern-overlook-drive', region, [[730, 580], [760, 730], [930, 850], [1150, 870], [1320, 790], [1380, 700]], 7),
    curvedRoad('canopy-cross-street', region, [[970, 120], [1120, 190], [1110, 260], [980, 250]], 7),
    curvedRoad('west-garden-avenue', region, [[360, 80], [300, 210], [340, 380], [500, 500], [730, 580]], 7),
    curvedRoad('west-hillside-loop', region, [[360, 80], [330, -110], [470, -250], [650, -360]], 7),
    curvedRoad('north-saddle-estates', region, [[1550, -430], [1650, -550], [1830, -610], [2020, -500], [2060, -320], [1840, -320]], 7),
    curvedRoad('south-estates-lane', region, [[730, 580], [820, 730], [1010, 800], [1190, 840], [1380, 790], [1380, 700]], 7),
    curvedRoad('south-ridge-connection', region, [[1260, 330], [1120, 450], [1050, 580], [1040, 700]], 7),
  ];
}

function goldenValleyRoads() {
  const region = 'golden-valley';
  const center = [-3000, -400];
  // Field access follows two broad drainage swales. Short farm lanes branch
  // off those spines toward orchard and farmstead plots instead of circling
  // the district in nested loops.
  const spines = [
    { id: 'farmstead-loop', points: [center, [-2780, -360], [-2550, -270], [-2320, -320], [-2080, -500], [-1840, -450]] },
    { id: 'orchard-loop-west', points: [center, [-3070.823, -234.815], [-3018.908, -204.815], [-2914.938396, -144.815187], [-2810.969, -84.815], [-2759.992, -54.815], [-2700, 100], [-2900, 300], [-3200, 230], [-3560, 110], [-3830, 40]] },
    { id: 'irrigation-loop-north', points: [center, [-3150, -600], [-3300, -820], [-3560, -910], [-3850, -850]] },
    { id: 'harvest-loop-south', points: [[-2550, -270], [-2450, -30], [-2260, 160], [-2050, 230], [-1820, 150]] },
    { id: 'outer-field-lane', points: [[-3180, -230], [-3000, 10], [-2820, 210], [-2560, 300], [-2443.203176, 422.897089], [-2400, 580], [-2250, 650]] },
  ];
  const roads = spines.map(({ id, points }) => road(id, region, points));
  const branches = [
    [[-2780,-360],[-2730,-520],[-2590,-660]], [[-2550,-270],[-2390,-440],[-2220,-540]],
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
  const rings = [
    [260, 205], [390, 300], [535, 405], [690, 520], [850, 635],
  ].map(([rx, rz], i) => ellipseRoad(`wash-loop-${i + 1}`, region,
    [center[0] + (i - 2) * 24, center[1] + (2 - i) * 32], rx, rz,
    { segments: 36, phase: i * 0.77, roughness: 0.075, eccentricity: 0.09 }));
  const connectors = spokeRoads(region, center, rings, [1, 7, 13, 19, 25, 31], 'dry-wash-road');
  const mainStreet = road('main-street', region, [
    center, [-3540, -2510], [-3670, -2380], [-3760, -2210], [-3680, -2050],
    [-3480, -1980], [-3280, -2050], [-3160, -2200], [-3220, -2370], [-3400, -2600],
  ], 'main-street');
  return [...rings, ...connectors, mainStreet];
}

function airportRoads() {
  const region = 'san-amaro-airfield';
  const center = [2400, -900];
  const perimeter = ellipseRoad('airport-access-loop', region, center, 720, 860,
    { segments: 48, phase: 0.3, roughness: 0.018, eccentricity: 0.015 });
  const terminal = ellipseRoad('terminal-circulation', region, [2480, -780], 185, 135,
    { segments: 24, phase: 0.6, roughness: 0.02, eccentricity: 0.01 });
  return [
    perimeter,
    terminal,
    road('airport-loop-connector', region, [center, perimeter.points[0]]),
    road('terminal-connector', region, [[2400, -900], [2450, -850], [2480, -780], terminal.points[0]]),
    road('west-hangar-access', region, [[2400, -900], [2270, -840], [2160, -730], [2140, -590], [2220, -470]]),
    road('east-service-access', region, [[2400, -900], [2530, -1010], [2670, -1160], [2750, -1300]]),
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
  const rings = [
    ellipseRoad('logging-loop-west', region, [1790, -2790], 610, 390, { phase: 0.4, roughness: 0.055 }),
    ellipseRoad('logging-loop-east', region, [2260, -2740], 580, 420, { phase: 1.3, roughness: 0.045 }),
  ];
  return [
    ...rings,
    road('logging-loop-connector', region, [center, rings[0].points[0]]),
    road('logging-cross-valley', region, [rings[0].points[0], center, rings[1].points[0]]),
    road('forest-road-north', region, [center, [1880, -3040], [1720, -3290], [1810, -3500], [2040, -3600]]),
    road('forest-road-south', region, [center, [2160, -2580], [2320, -2370], [2250, -2180], [2030, -2050]]),
    road('creek-access', region, [[1790, -2790], [1620, -2670], [1500, -2480], [1530, -2310]]),
    road('outer-logging-road', region, [center, [2440, -2930], [2750, -3150], [2940, -3470], [2820, -3770], [2500, -3910], [2190, -3770], [2010, -3500]]),
    road('timberline-scenic-road', region, [center, [1640, -3020], [1230, -3180], [920, -3450], [980, -3780], [1290, -4020], [1710, -4050], [2040, -3830]]),
  ];
}

function northernRangeRoads() {
  const region = 'northern-range';
  const center = [100, -3400];
  const rings = [
    ellipseRoad('foothill-circuit', region, [-20, -3460], 670, 500,
      { segments: 48, phase: 0.7, roughness: 0.045, eccentricity: 0.04 }),
    ellipseRoad('high-country-loop', region, [180, -3500], 1040, 760,
      { segments: 56, phase: 1.2, roughness: 0.055, eccentricity: 0.06 }),
  ];
  return [
    ...rings,
    road('foothill-access', region, [center, rings[0].points[0]]),
    road('high-country-access', region, [center, rings[0].points[0], rings[1].points[0]]),
    road('switchback-west', region, [center, [-310, -3290], [-520, -3020], [-410, -2770], [-100, -2640], [170, -2730]]),
    road('switchback-east', region, [center, [470, -3260], [690, -3020], [630, -2740], [380, -2550], [120, -2450]]),
    road('switchback-south', region, [center, [-120, -3600], [-310, -3830], [-240, -4080], [40, -4230], [340, -4140], [510, -3900]]),
  ];
}

function silverLakeRoads() {
  const region = 'silver-lake';
  const center = [-1400, -2000];
  const ring = ellipseRoad('lakeside-scenic-loop', region, center, 850, 600,
    { segments: 48, phase: 0.35, roughness: 0.02, eccentricity: 0.01 });
  return [
    ring,
    road('west-shore-entry', region, [[-2200, -2050], ring.points[24]]),
    road('north-marina-road', region, [ring.points[36], [-1560, -2780], [-1380, -2880], [-1150, -2800], ring.points[42]]),
    road('south-campground-road', region, [ring.points[12], [-1280, -1220], [-1500, -1140], [-1730, -1230], ring.points[18]]),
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
    road('harbor-approach', region, [center, [-3510, 2910], [-3690, 3050], [-3820, 3210], [-3760, 3370]]),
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
