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

function goldenValleyRoads() {
  const region = 'golden-valley';
  const center = [-3000, -400];
  const offsets = [-820, -540, -260, 0, 300, 600, 850];
  const pointAt = (lane, t) => {
    const phase = lane === 3 ? 0 : lane * 0.61;
    const x = center[0] - 1020 + 2040 * t;
    const z = center[1] + offsets[lane]
      + 42 * Math.sin(Math.PI * 2 * t + phase)
      + 18 * Math.sin(Math.PI * 4 * t - phase * 0.4);
    return [x, z];
  };
  const roads = [];
  const laneCount = 100;
  for (let lane = 0; lane < offsets.length; lane += 1) {
    roads.push(road(`field-lane-${String(lane + 1).padStart(2, '0')}`, region,
      Array.from({ length: laneCount + 1 }, (_, i) => pointAt(lane, i / laneCount))));
  }
  const accessPositions = [0.12, 0.32, 0.52, 0.72, 0.92];
  for (let lane = 0; lane < offsets.length - 1; lane += 1) {
    accessPositions.forEach((t, index) => {
      const t2 = Math.max(0.05, Math.min(0.95, t + (index % 2 ? -0.045 : 0.045)));
      const a = pointAt(lane, t), b = pointAt(lane + 1, t2);
      const middle = [(a[0] + b[0]) / 2 + (index % 2 ? -42 : 42), (a[1] + b[1]) / 2];
      roads.push(road(`field-access-${lane + 1}-${index + 1}`, region, [a, middle, b]));
    });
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
  ...contourNeighborhood('palm-heights', [1300, 200], [150, 285, 430, 585, 745, 895, 1040], 0.72, 0.25, [0, 6, 13, 20, 27, 34]),
  ...goldenValleyRoads(),
  ...redstoneRoads(),
  ...airportRoads(),
  ...starfishRoads(),
  ...pinewoodRoads(),
  ...northernRangeRoads(),
  ...silverLakeRoads(),
  ...westCapeRoads(),
]);
