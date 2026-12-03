// Authored regional centerlines. Each network has its own land-use pattern;
// these routes feed the atlas, navigation, collision, traffic and parcels.
const SIDEWALK_REGIONS = new Set(['palm-heights', 'redstone', 'starfish-key', 'west-cape']);

const road = (id, region, points) => Object.freeze({
  id: `local-${region}-${id}`,
  from: region,
  to: region,
  kind: 'local',
  sidewalk: SIDEWALK_REGIONS.has(region),
  points: Object.freeze(points.map(point => Object.freeze(point))),
});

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


function curvedRoad(id, region, controls, stepsPerSpan = 5) {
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
  return road(id, region, points);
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
  const rings = [
    ellipseRoad('farmstead-loop', region, [-3000, -400], 210, 145,
      { segments: 36, phase: 0.24, roughness: 0.13, eccentricity: 0.12 }),
    ellipseRoad('orchard-loop-west', region, [-3060, -410], 450, 300,
      { segments: 40, phase: 0.88, roughness: 0.12, eccentricity: 0.13 }),
    ellipseRoad('irrigation-loop-north', region, [-2970, -330], 700, 465,
      { segments: 44, phase: 1.57, roughness: 0.11, eccentricity: 0.14 }),
    ellipseRoad('harvest-loop-south', region, [-3100, -470], 930, 610,
      { segments: 48, phase: 2.21, roughness: 0.105, eccentricity: 0.15 }),
    ellipseRoad('outer-field-lane', region, [-2960, -335], 1160, 760,
      { segments: 52, phase: 2.83, roughness: 0.095, eccentricity: 0.16 }),
  ];
  const roads = [...rings];
  const spokeCount = 8;
  const wrap = (index, segmentCount) => (index % segmentCount + segmentCount) % segmentCount;

  for (let spoke = 0; spoke < spokeCount; spoke += 1) {
    const angle = Math.PI * 2 * spoke / spokeCount + (spoke % 2 ? 0.06 : -0.035);
    const firstRingSegments = rings[0].points.length - 1;
    const firstPoint = rings[0].points[wrap(Math.round(angle / (Math.PI * 2) * firstRingSegments), firstRingSegments)];
    roads.push(road(`farmstead-approach-${String(spoke + 1).padStart(2, '0')}`, region, [center, firstPoint]));

    for (let ringIndex = 0; ringIndex < rings.length - 1; ringIndex += 1) {
      const from = rings[ringIndex], to = rings[ringIndex + 1];
      const fromSegments = from.points.length - 1, toSegments = to.points.length - 1;
      const phase = angle + ringIndex * 0.085;
      const drift = [0.13, -0.09, 0.17, -0.12, 0.08, -0.16, 0.1, -0.06][spoke];
      const fromPoint = from.points[wrap(Math.round(phase / (Math.PI * 2) * fromSegments), fromSegments)];
      const toPoint = to.points[wrap(Math.round((phase + drift) / (Math.PI * 2) * toSegments), toSegments)];
      const dx = toPoint[0] - fromPoint[0], dz = toPoint[1] - fromPoint[1];
      const bend = (spoke % 2 ? -1 : 1) * (34 + ringIndex * 9);
      const middle = [(fromPoint[0] + toPoint[0]) / 2 - dz / Math.hypot(dx, dz) * bend,
        (fromPoint[1] + toPoint[1]) / 2 + dx / Math.hypot(dx, dz) * bend];
      roads.push(road(`orchard-connector-${ringIndex + 1}-${String(spoke + 1).padStart(2, '0')}`,
        region, [fromPoint, middle, toPoint]));
    }
  }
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
  ]);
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
