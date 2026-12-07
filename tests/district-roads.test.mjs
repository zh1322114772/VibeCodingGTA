import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_HUBS, BUILDING_PARCELS, districtLots, generateBuildingParcels, parcelFootprintsOverlap, parcelIntersectsRoads, parcelStructureIntersectsRoads } from '../src/world/buildings.mjs';
import { renderedLocalOffsetToWorld, rotatedFootprintCorners } from '../src/world/map-geometry.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { DISTRICT_ROADS } from '../src/world/district-roads.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { REGIONS, ROAD_EDGES, WORLD_MANIFEST, isLegacyGroundWorldArea, isWorldLand, legacyToWorld, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import { planRegionalRoute } from '../src/world/routing.mjs';
import { roadLengthMeters } from '../src/world/roads.mjs';
import { isRoadCorridorClear, roadHalfWidth } from '../src/world/road-surface.mjs';
import { sampleClippedTriangulatedGridHeight } from '../src/world/terrain-surface.mjs';
import { blendLegacyEdgeElevation } from '../src/world/terrain-edge.mjs';
import { createLocalTrafficGraph } from '../src/world/local-traffic.mjs';
import { createRuralStopPlan } from '../src/world/intersection-controls.mjs';

function pointAlong(points, fraction) {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[1] - points[i][1]));
  const targetDistance = lengths.reduce((sum, length) => sum + length, 0) * fraction;
  let distance = 0;
  for (let i = 0; i < lengths.length; i += 1) {
    const length = lengths[i];
    if (distance + length >= targetDistance) {
      const t = (targetDistance - distance) / length;
      return [
        points[i][0] + (points[i + 1][0] - points[i][0]) * t,
        points[i][1] + (points[i + 1][1] - points[i][1]) * t,
      ];
    }
    distance += length;
  }
  return points.at(-1);
}

function distanceToRoad(point, points) {
  let nearest = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((point[0] - ax) * dx + (point[1] - az) * dz) / (dx * dx + dz * dz)));
    nearest = Math.min(nearest, Math.hypot(point[0] - ax - dx * t, point[1] - az - dz * t));
  }
  return nearest;
}

function distanceToRoadStation(point, points) {
  let station = 0;
  let best = { distance: Infinity, station: 0 };
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((point[0] - ax) * dx + (point[1] - az) * dz) / (length * length)));
    const distance = Math.hypot(point[0] - ax - dx * t, point[1] - az - dz * t);
    if (distance < best.distance) best = { distance, station: station + length * t };
    station += length;
  }
  return best.station;
}

test('regional street plans replace generated square grids and stay on land', () => {
  assert.equal(DISTRICT_ROADS.length, ROAD_EDGES.filter(edge => edge.id.startsWith('local-') && !edge.id.startsWith('local-westbrook-')).length);
  assert.ok(DISTRICT_ROADS.length >= 90);
  assert.ok(!ROAD_EDGES.some(edge => /local-(palm-heights|golden-valley|redstone|san-amaro-airfield|starfish-key)-[en]-/.test(edge.id)));
  assert.ok(roadLengthMeters(ROAD_EDGES) >= 180_000);

  for (const edge of DISTRICT_ROADS) {
    assert.ok(edge.points.length >= 2, `${edge.id} needs a centerline`);
    for (const [x, z] of edge.points) assert.ok(isWorldLand(x, z), `${edge.id} leaves land at ${x}, ${z}`);
  }
});

test('pedestrian sidewalks are authored only on the urban district streets that need them', () => {
  const sidewalkRegions = new Set(['downtown', 'neon-mile', 'port-azure', 'palm-heights', 'redstone', 'starfish-key', 'west-cape']);
  for (const edge of DISTRICT_ROADS) {
    assert.equal(Boolean(edge.sidewalk), sidewalkRegions.has(edge.from), `${edge.id} sidewalk style should match its district`);
  }
  for (const region of sidewalkRegions) {
    assert.ok(DISTRICT_ROADS.some(edge => edge.from === region && edge.sidewalk), `${region} needs walkable street edges`);
  }
});

test('Golden Valley uses winding field spines and branching lanes instead of a rectangular farm grid', () => {
  const roads = DISTRICT_ROADS.filter(edge => edge.from === 'golden-valley');
  const directions = new Set();
  let nearAxisSegments = 0;
  let segmentCount = 0;
  for (const edge of roads) {
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      let angle = Math.atan2(bz - az, bx - ax) % Math.PI;
      if (angle < 0) angle += Math.PI;
      directions.add(Math.round(angle / Math.PI * 16) % 16);
      if (angle < Math.PI / 12 || angle > Math.PI - Math.PI / 12 || Math.abs(angle - Math.PI / 2) < Math.PI / 12) nearAxisSegments += 1;
      segmentCount += 1;
    }
  }
  assert.ok(roads.length >= 40, 'farm roads should make a connected field network');
  assert.ok(directions.size >= 12, 'the layout should bend through a broad range of directions');
  assert.ok(nearAxisSegments / segmentCount < 0.42, 'farm roads should not be dominated by straight grid lines');
});

test('Golden Valley field lanes form a deterministic open branch network', () => {
  const roads = DISTRICT_ROADS.filter(edge => edge.from === 'golden-valley');
  const spines = roads.filter(edge => /farmstead-loop|orchard-loop-west|irrigation-loop-north|harvest-loop-south|outer-field-lane/.test(edge.id));
  const branches = roads.filter(edge => edge.id.includes('field-lane-'));
  assert.equal(roads.length, 41, 'the authored farm road inventory stays stable');
  assert.equal(spines.length, 5);
  assert.equal(branches.length, 36);
  assert.ok(roads.every(edge => edge.points[0][0] !== edge.points.at(-1)[0]
    || edge.points[0][1] !== edge.points.at(-1)[1]), 'field roads remain open-ended instead of forming concentric loops');
  assert.deepEqual(spines[0].points, [[-2810,-590],[-2780,-360],[-2550,-270],[-2320,-320],[-2080,-500],[-1840,-450]],
    'the main farm access spine joins the collector away from the highway junction');
  for (const branch of branches) {
    assert.ok(spines.some(spine => distanceToRoad(branch.points[0], spine.points) < 0.1),
      `${branch.id} begins at a named field spine junction`);
  }
});

test('Palm Heights uses irregular hillside streets instead of concentric contour rings', () => {
  const roads = DISTRICT_ROADS.filter(edge => edge.from === 'palm-heights');
  const directions = new Set();
  let nearAxisSegments = 0, segmentCount = 0;
  assert.ok(roads.length >= 18);
  assert.ok(roads.every(edge => !edge.id.includes('contour-')));
  for (const edge of roads) {
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      let angle = Math.atan2(bz - az, bx - ax) % Math.PI;
      if (angle < 0) angle += Math.PI;
      directions.add(Math.round(angle / Math.PI * 18) % 18);
      if (angle < Math.PI / 12 || angle > Math.PI - Math.PI / 12 || Math.abs(angle - Math.PI / 2) < Math.PI / 12) nearAxisSegments += 1;
      segmentCount += 1;
    }
  }
  assert.ok(directions.size >= 14, 'streets should follow several hillside directions');
  assert.ok(nearAxisSegments / segmentCount < 0.48, 'streets should not form a rectilinear pattern');
});

test('the central city has a connected mixed-grain street plan and distinct urban frontage', () => {
  const downtown = DISTRICT_ROADS.filter(edge => edge.from === 'downtown');
  const neonMile = DISTRICT_ROADS.filter(edge => edge.from === 'neon-mile');
  const portAzure = DISTRICT_ROADS.filter(edge => edge.from === 'port-azure');
  assert.ok(downtown.length >= 14, 'Downtown needs multiple connected neighborhood streets');
  assert.ok(neonMile.length >= 7, 'Neon Mile needs its own street pattern');
  assert.ok(portAzure.length >= 8, 'Port Azure needs a usable local network');
  assert.ok(downtown.some(edge => edge.roadClass === 'boulevard'));
  assert.ok(downtown.some(edge => edge.roadClass === 'street'));
  assert.ok(downtown.every(edge => edge.sidewalk));
  assert.ok(BUILDING_PARCELS.some(parcel => parcel.hub === 'downtown' && parcel.kit === 'office-tower'));
  assert.ok(BUILDING_PARCELS.some(parcel => parcel.hub === 'neon-mile' && parcel.kit === 'art-deco'));
  assert.ok(BUILDING_PARCELS.some(parcel => parcel.hub === 'port-azure' && parcel.kit === 'industrial'));
  assert.ok(BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile', 'port-azure'].includes(parcel.hub)).length >= 800,
    'the metropolitan core needs dense frontage across its distinct districts');
});

test('Port Azure distributes yard access across connected service streets', () => {
  const portRoads = ROAD_EDGES.filter(edge => edge.from === 'port-azure' && edge.kind === 'local');
  const ring = portRoads.find(edge => edge.id === 'local-port-azure-container-terminal-loop');
  const crossStreet = portRoads.find(edge => edge.id === 'local-port-azure-yard-cross-street');
  const serviceLane = portRoads.find(edge => edge.id === 'local-port-azure-container-service-lane');
  const connectors = portRoads.filter(edge => /local-port-azure-yard-connector-/.test(edge.id));
  const customs = portRoads.find(edge => edge.id === 'local-port-azure-customs-approach');
  const pier = portRoads.find(edge => edge.id === 'local-port-azure-pier-service-road');
  assert.ok(ring && crossStreet && serviceLane && customs && pier);
  assert.equal(connectors.length, 8, 'the terminal loop should retain eight named yard access routes');

  const oldHub = [0, 3300];
  const cityHubRoads = ROAD_EDGES.filter(edge => distanceToRoad(oldHub, edge.points) < 0.1);
  assert.deepEqual(cityHubRoads.map(edge => edge.id).sort(), [
    'downtown-port-truck-route', 'ocean-drive-port-coast-road', 'port-azure-west-cape',
  ].sort(), 'the coast, cape and truck route should form a clear three-road arterial junction');
  assert.ok(!portRoads.some(edge => distanceToRoad(oldHub, edge.points) < 0.1),
    'port service roads should connect to the regional arterials away from the main junction');
  const customsGate = ROAD_EDGES.filter(edge => distanceToRoad([-170, 3280], edge.points) < 0.1);
  assert.ok(customsGate.some(edge => edge.id === 'port-azure-west-cape')
    && customsGate.some(edge => edge.id === crossStreet.id)
    && customsGate.some(edge => edge.id === customs.id),
  'the customs gate should meet the cape arterial at a separate, legible junction');
  assert.ok(!customsGate.some(edge => edge.id === serviceLane.id),
    'the inner container lane must not continue through the arterial junction');
  const roadsAt = point => portRoads.filter(edge => distanceToRoad(point, edge.points) < 0.1);
  const pierJunction = roadsAt([100,3200]);
  assert.deepEqual(pierJunction.map(edge => edge.id).sort(), [
    crossStreet.id,
    'local-port-azure-yard-connector-08',
    pier.id,
  ].sort(), 'the east pier junction should stay separate from the arterial hub');
  for (const connector of connectors) {
    assert.ok(roadsAt(connector.points.at(-1)).length <= 3,
      `${connector.id} should meet one internal through street without creating another hub`);
  }
  assert.ok(!portRoads.some(edge => [edge.points[0], edge.points.at(-1)]
    .some(point => Math.hypot(point[0] - oldHub[0], point[1] - oldHub[1]) < 0.1)),
  'the district hub should not be the shared endpoint of a spoke starburst');

  for (const connector of connectors) {
    assert.ok(distanceToRoad(connector.points[0], ring.points) < 0.1,
      `${connector.id} should meet the container-terminal loop`);
    assert.ok(Math.min(distanceToRoad(connector.points.at(-1), crossStreet.points),
      distanceToRoad(connector.points.at(-1), serviceLane.points)) < 0.1,
    `${connector.id} should feed an internal yard street at a staggered junction`);
    assert.equal(connector.roadClass, 'local');
    assert.equal(connector.pavedWidthM, 7.6);
    assert.equal(connector.laneCount, 2);
  }
  assert.ok(distanceToRoad(customs.points[0], crossStreet.points) < 0.1,
    'the customs gate should feed the west side of the yard cross street');
  assert.ok(distanceToRoad(pier.points[0], crossStreet.points) < 0.1,
    'the pier road should join at the east service junction');
  assert.deepEqual([customs.roadClass, customs.pavedWidthM, customs.laneCount], ['boulevard', 14.4, 4]);
  assert.deepEqual([pier.roadClass, pier.pavedWidthM, pier.laneCount], ['collector', 11, 2]);
  const warehouseFrontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith('parcel-v2-local-port-azure-warehouse-loading-road-'));
  assert.ok(warehouseFrontage.some(parcel => parcel.kit === 'industrial'),
    'the loading lane should seed industrial warehouse frontage');

  for (const edge of portRoads) {
    const target = pointAlong(edge.points, 0.5);
    const route = planRegionalRoute(
      { x: oldHub[0], z: oldHub[1] },
      { center: target, regionId: 'port-azure' },
    );
    assert.ok(route, `${edge.id} should remain reachable from the Port Azure hub`);
    assert.ok(route.edgeIds.includes(edge.id), `${edge.id} should participate in the service-yard route graph`);
  }
  for (const edge of [customs, pier, portRoads.find(candidate => candidate.id === 'local-port-azure-warehouse-loading-road')]) {
    const route = planRegionalRoute(
      { x: oldHub[0], z: oldHub[1] },
      { center: edge.points.at(-1), regionId: 'port-azure' },
    );
    assert.ok(route?.edgeIds.includes(edge.id), `${edge.id} terminal endpoint should be connected from the port hub`);
  }
});

test('Downtown northeast infill connects to the shared street graph and adds clear frontage', () => {
  const ids = ['gallery-quarter-link', 'east-campus-lane', 'museum-arterial-link'];
  const additions = ids.map(name => ROAD_EDGES.find(edge => edge.id === `local-downtown-${name}`));
  assert.ok(additions.every(Boolean), 'both angled Downtown links should be in ROAD_EDGES');
  assert.equal(additions[0].roadClass, 'collector', 'Gallery Quarter should collect campus traffic onto the east boulevard');
  assert.equal(additions[1].roadClass, 'street');
  assert.equal(additions[2].roadClass, 'collector', 'the museum connection should feed the east arterial through its own junction');
  assert.ok(additions.every(edge => edge.sidewalk));

  for (const edge of additions) {
    for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
      assert.ok(Math.min(...ROAD_EDGES.filter(other => other.id !== edge.id)
        .map(other => distanceToRoad(endpoint, other.points))) < 0.1,
      `${edge.id} should connect at both ends to an existing shared centerline`);
    }
    const frontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    const minimumFrontage = edge.id.endsWith('museum-arterial-link') ? 2 : 8;
    assert.ok(frontage.length >= minimumFrontage, `${edge.id} should add usable frontage parcels`);
    assert.ok(frontage.every(parcel => !parcelIntersectsRoads(parcel)), `${edge.id} frontage should clear all road corridors`);
  }

  assert.ok(BUILDING_PARCELS.filter(parcel => parcel.hub === 'downtown').length >= 340,
    'Downtown should retain its minimum parcel coverage after the infill');
});

test('Downtown east arterial and Gallery Quarter collector form a connected hierarchy', () => {
  const arterial = ROAD_EDGES.find(edge => edge.id === 'local-downtown-east-boulevard');
  const collector = ROAD_EDGES.find(edge => edge.id === 'local-downtown-gallery-quarter-link');
  assert.ok(arterial && collector, 'the named downtown hierarchy should stay in the shared road graph');
  assert.equal(arterial.roadClass, 'arterial');
  assert.equal(arterial.laneCount, 4);
  assert.equal(arterial.speedLimitKph, 70);
  assert.equal(arterial.pavedWidthM, 14.4);
  assert.equal(collector.roadClass, 'collector');
  assert.equal(collector.laneCount, 2);
  assert.equal(collector.speedLimitKph, 40);
  assert.equal(collector.pavedWidthM, 11);
  assert.equal(arterial.sidewalk, true);
  assert.equal(collector.sidewalk, true);

  for (const edge of [arterial, collector]) {
    for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
      assert.ok(Math.min(...ROAD_EDGES.filter(other => other.id !== edge.id)
        .map(other => distanceToRoad(endpoint, other.points))) < 0.1,
      `${edge.id} endpoints should join existing district centerlines`);
    }
    const frontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    assert.ok(frontage.length > 0, `${edge.id} should retain road-front parcels`);
    assert.ok(frontage.every(parcel => !parcelIntersectsRoads(parcel)),
      `${edge.id} parcels must clear the arterial/collector paved width`);
  }

  const route = planRegionalRoute(
    { x: 1510, z: 820 },
    { center: pointAlong(collector.points, 0.5), regionId: 'downtown' },
  );
  assert.ok(route, 'the east arterial should reach its collector frontage');
  assert.ok(route.edgeIds.includes(arterial.id), 'the route should use the named east arterial');
  assert.ok(route.edgeIds.includes(collector.id), 'the route should continue onto the named collector');
});

test('Neon Mile lantern cross street breaks an oversized block with connected frontage', () => {
  const edge = ROAD_EDGES.find(road => road.id === 'local-neon-mile-lantern-cross-street');
  assert.ok(edge, 'the crooked Lantern cross street should join the Neon Mile plan');
  assert.equal(edge.roadClass, 'street');
  assert.equal(edge.sidewalk, true);
  assert.notDeepEqual(edge.points[0], edge.points.at(-1), 'the cross street should stay open-ended');
  assert.ok(roadLengthMeters([edge]) >= 100, 'the cross street should form a usable block face');
  for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
    assert.ok(Math.min(...ROAD_EDGES.filter(other => other.id !== edge.id)
      .map(other => distanceToRoad(endpoint, other.points))) < 0.1,
    `${edge.id} should join an existing centerline at each end`);
  }

  const frontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
  assert.ok(frontage.length >= 3, 'the new block face should seed several road-front parcels');
  assert.ok(frontage.every(parcel => !parcelIntersectsRoads(parcel)),
    'cross street frontage should clear every paved road corridor');
  const route = planRegionalRoute(
    { x: 1870, z: 1890 },
    { center: pointAlong(edge.points, 0.5), regionId: 'neon-mile' },
  );
  assert.ok(route, 'the new diagonal should remain reachable from the connected street network');
});

test('Downtown civic interior streets subdivide the oversized City Hall block with connected frontage', () => {
  const spine = ROAD_EDGES.find(edge => edge.id === 'local-downtown-civic-interior-lane');
  const branch = ROAD_EDGES.find(edge => edge.id === 'local-downtown-campus-court-link');
  const crescent = ROAD_EDGES.find(edge => edge.id === 'local-downtown-city-hall-crescent');
  assert.ok(spine && branch && crescent, 'the interior street pair and its boundary road should be in the shared graph');

  for (const edge of [spine, branch]) {
    assert.equal(edge.roadClass, 'street');
    assert.equal(edge.pavedWidthM, 7.6);
    assert.equal(edge.laneCount, 2);
    assert.ok(edge.speedLimitKph <= 30, `${edge.id} stays a low-speed local street`);
    assert.equal(edge.sidewalk, true);
  }
  assert.ok(distanceToRoad(spine.points[0], crescent.points) < 0.1);
  assert.ok(distanceToRoad(spine.points.at(-1), crescent.points) < 0.1,
    'the crooked spine should rejoin City Hall Crescent at both ends');
  assert.ok(distanceToRoad(branch.points[0], crescent.points) < 0.1,
    'the short court link should enter from City Hall Crescent');
  assert.ok(distanceToRoad(branch.points.at(-1), spine.points) < 0.01,
    'the court link should terminate at the spine as a true T-junction');

  // Every point on these flat Downtown centerlines stays within the urban
  // local-street grade limit, sampled at no more than 2 m spacing.
  for (const edge of [spine, branch]) {
    for (let index = 1; index < edge.points.length; index += 1) {
      const start = edge.points[index - 1], end = edge.points[index];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const steps = Math.max(1, Math.ceil(length / 2));
      let previous = worldElevation(...start);
      for (let step = 1; step <= steps; step += 1) {
        const t = step / steps;
        const x = start[0] + (end[0] - start[0]) * t;
        const z = start[1] + (end[1] - start[1]) * t;
        const height = worldElevation(x, z);
        assert.ok(Math.abs(height - previous) / (length / steps) <= 0.12,
          `${edge.id} exceeds the 12% local-street grade limit near ${x.toFixed(1)}, ${z.toFixed(1)}`);
        previous = height;
      }
    }
  }

  const targetBoundary = [
    'local-downtown-central-bridge-street',
    'local-downtown-city-hall-crescent',
    'local-downtown-east-campus-lane',
    'local-downtown-theatre-row',
  ];
  const splitFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, minArea: 0 })
    .filter(face => face.boundaryRoadIds.some(id => id === spine.id || id === branch.id)
      && face.boundaryRoadIds.some(id => targetBoundary.includes(id)));
  assert.ok(splitFaces.length >= 2, 'the pair should split the audited City Hall block into usable street faces');
  assert.ok(splitFaces.every(face => face.area > 1_000 && face.area < 60_000),
    'the resulting faces should be block-scale parcels instead of the original oversized face');

  const pointInPolygon = (point, polygon) => {
    let inside = false;
    for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
      const current = polygon[index], prior = polygon[previous];
      if ((current[1] > point[1]) !== (prior[1] > point[1])
          && point[0] < (prior[0] - current[0]) * (point[1] - current[1])
            / (prior[1] - current[1]) + current[0]) inside = !inside;
    }
    return inside;
  };
  const newFrontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith(`parcel-v2-${spine.id}-`)
    || parcel.id.startsWith(`parcel-v2-${branch.id}-`));
  assert.ok(newFrontage.length >= 15, 'the interior streets should generate a substantive row of new buildings');
  assert.ok(newFrontage.every(parcel => splitFaces.some(face => pointInPolygon(parcel.center, face.polygon))),
    'new parcels should occupy the split target block faces');

  const route = planRegionalRoute(
    { x: spine.points[0][0], z: spine.points[0][1] },
    { center: [1175, 855], regionId: 'downtown' },
  );
  assert.ok(route && route.edgeIds.includes(spine.id) && route.edgeIds.includes(branch.id),
    'the spine and T-branch should both be reachable through the shared routing graph');
  assert.ok(BUILDING_PARCELS.every(parcel => !parcelIntersectsRoads(parcel, ROAD_EDGES)),
    'all generated building footprints must clear every paved road corridor');
});

test('Palm Avenue mid-block connector halves the oversized Downtown face without cutting existing lots', () => {
  const connector = ROAD_EDGES.find(edge => edge.id === 'local-downtown-palm-market-connector');
  const bayview = ROAD_EDGES.find(edge => edge.id === 'local-downtown-bayview-market-link');
  const crescent = ROAD_EDGES.find(edge => edge.id === 'local-downtown-city-hall-crescent');
  assert.ok(connector && bayview && crescent, 'the connector and both existing streets must share the live graph');
  assert.equal(connector.kind, 'local');
  assert.equal(connector.roadClass, 'street');
  assert.equal(connector.pavedWidthM, 7.6);
  assert.equal(connector.sidewalk, true);
  assert.ok(distanceToRoad(connector.points[0], bayview.points) < 0.02,
    'the west junction must meet Bayview Market Link');
  assert.ok(distanceToRoad(connector.points.at(-1), crescent.points) < 0.02,
    'the east junction must meet City Hall Crescent');

  const reviewedFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, minArea: 0 })
    .filter(face => face.regionId === 'downtown' && face.boundaryRoadIds.includes(connector.id));
  assert.equal(reviewedFaces.length, 2, 'the oversized Palm Avenue face should become two faces');
  assert.ok(reviewedFaces.every(face => face.area < 33_000 && face.area > 28_000),
    'both new frontage faces should remain compact after the street-network redesign');
  assert.ok(Math.abs(reviewedFaces.reduce((sum, face) => sum + face.area, 0) - 61_585.87) < 1,
    'the connector must partition the revised block face without losing area');

  const newFrontage = BUILDING_PARCELS.filter(parcel => parcel.id.startsWith(`parcel-v2-${connector.id}-`));
  assert.ok(newFrontage.length >= 8, 'the new street should produce a substantive deterministic frontage row');
  assert.ok(newFrontage.every(parcel => parcel.frontageWidth === 24),
    'new Downtown frontage should retain the established 24 m rhythm');
  assert.ok(BUILDING_PARCELS.every(parcel => !parcelIntersectsRoads(parcel, ROAD_EDGES)),
    'existing and generated building footprints must all clear the new paved corridor');

  const route = planRegionalRoute(
    { x: connector.points[0][0], z: connector.points[0][1] },
    { center: [700, 1280], regionId: 'downtown' },
  );
  assert.ok(route?.edgeIds.includes(connector.id), 'the new frontage must be reachable through the shared route graph');

  for (let index = 1; index < connector.points.length; index += 1) {
    const start = connector.points[index - 1], end = connector.points[index];
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const steps = Math.max(1, Math.ceil(length / 2));
    let previous = worldElevation(...start);
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      const height = worldElevation(start[0] + (end[0] - start[0]) * t,
        start[1] + (end[1] - start[1]) * t);
      assert.ok(Math.abs(height - previous) / (length / steps) <= 0.12,
        'the local connector must remain within the urban street grade limit');
      previous = height;
    }
  }
});

test('Downtown core lots form compact, sidewalk-close commercial frontages', () => {
  const downtown = BUILDING_PARCELS.filter(parcel => parcel.hub === 'downtown');
  assert.ok(downtown.length >= 500, 'Downtown needs dense, seeded frontage along its mixed-grain streets');
  assert.ok(downtown.filter(parcel => Math.hypot(parcel.center[0] - 1150.4, parcel.center[1] - 1269.9) < 100).length >= 12,
    'the reviewed City Hall blocks should have more continuous building frontage');

  const roadsById = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  const sidewalkClearances = downtown.map(parcel => {
    const road = [...roadsById.values()].find(edge => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    assert.ok(road, `${parcel.id} should retain its source road`);
    assert.equal(parcel.frontageWidth, 24, `${parcel.id} should use the Downtown 24 m rhythm`);
    assert.ok(parcel.width >= 18 && parcel.width < 24 && parcel.depth >= 15 && parcel.depth < 21,
      `${parcel.id} should use a compact commercial footprint`);
    assert.equal(parcelIntersectsRoads(parcel), false, `${parcel.id} should clear every paved road`);
    return parcel.frontageSetback - parcel.depth / 2 - (roadHalfWidth(road) + 2.15);
  });

  assert.ok(sidewalkClearances.every(clearance => clearance >= 0 && clearance <= 6),
    'Downtown commercial facades should sit within six metres of the sidewalk outer edge');
});

test('urban frontage stations vary deterministically while preserving block rhythm', () => {
  const metroParcels = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile', 'port-azure'].includes(parcel.hub));
  assert.ok(metroParcels.length >= 1290,
    `the metropolitan core should retain at least 1,290 parcels after removing overlapping street frontage (got ${metroParcels.length})`);
  assert.ok(BUILDING_PARCELS.filter(parcel => parcel.hub === 'downtown').length >= 500,
    'Downtown should retain its 500-parcel floor');
  assert.ok(BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile').length >= 400,
    'Neon Mile should retain its 400-parcel floor');
  assert.ok(BUILDING_PARCELS.filter(parcel => parcel.hub === 'port-azure').length >= 95,
    'Port Azure should retain its 95-parcel floor');

  for (const [hubId, expectedSpacing] of [['downtown', 24], ['neon-mile', 20]]) {
    const hub = BUILDING_HUBS.find(candidate => candidate.id === hubId);
    const candidates = districtLots(hub);
    assert.deepEqual(candidates, districtLots(hub), `${hubId} frontage variation should be deterministic`);
    assert.notDeepEqual(candidates.map(item => item.roadAnchor), districtLots(hub, WORLD_MANIFEST.seed + 1)
      .map(item => item.roadAnchor), `${hubId} should vary frontage stations with the world seed`);
    const roadIds = new Set(candidates.map(candidate => candidate.roadId));
    const spacings = [];

    for (const roadId of roadIds) {
      const anchors = new Map();
      for (const candidate of candidates.filter(item => item.roadId === roadId)) {
        anchors.set(candidate.roadAnchor.join(','), candidate.roadAnchor);
      }
      const road = ROAD_EDGES.find(edge => edge.id === roadId);
      const stations = [...anchors.values()].map(anchor => distanceToRoadStation(anchor, road.points))
        .sort((a, b) => a - b);
      for (let index = 1; index < stations.length; index += 1) {
        spacings.push(stations[index] - stations[index - 1]);
      }
    }

    assert.ok(spacings.length > 100, `${hubId} should retain a continuous frontage plan`);
    assert.ok(Math.max(...spacings) - Math.min(...spacings) > 1,
      `${hubId} should avoid perfectly ruler-spaced building stations`);
    const meanSpacing = spacings.reduce((sum, value) => sum + value, 0) / spacings.length;
    assert.ok(Math.abs(meanSpacing - expectedSpacing) < 1.5,
      `${hubId} should preserve an average ${expectedSpacing} m frontage rhythm (got ${meanSpacing.toFixed(2)} m)`);
  }
});

test('Neon Mile forms irregular blocks between its marquee curves', () => {
  const names = [
    'lantern-row', 'arts-market-lane', 'theatre-market-link', 'arcade-cut-through',
    'arts-quarter-lane', 'music-quarter-link', 'canal-crescent-diagonal', 'harbor-backstreet',
  ];
  const coreRoads = DISTRICT_ROADS.filter(edge => edge.from === 'neon-mile');
  const links = names.map(name => coreRoads.find(edge => edge.id === `local-neon-mile-${name}`));
  const linkIds = new Set(links.map(edge => edge?.id));
  // Lantern Row is the established curved spine for the new Theatre Market
  // connector, so keep it in the junction endpoint checks.
  const establishedRoads = coreRoads.filter(edge => !linkIds.has(edge.id)
    || edge.id === 'local-neon-mile-lantern-row');
  const neonMile = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile');
  const linkParcels = neonMile.filter(parcel => names.some(name => parcel.id.startsWith(`parcel-v2-local-neon-mile-${name}-`)));
  const theatreBoulevard = coreRoads.find(edge => edge.id === 'local-neon-mile-theatre-boulevard');

  assert.ok(links.every(Boolean), 'all eight named links should appear in the shared Neon Mile road graph');
  assert.ok(links.every(edge => edge.sidewalk && edge.roadClass === 'street'));
  assert.ok(Math.hypot(theatreBoulevard.points[0][0] - theatreBoulevard.points.at(-1)[0],
    theatreBoulevard.points[0][1] - theatreBoulevard.points.at(-1)[1]) > 200,
  'the theatre avenue should remain an open sweep instead of closing a large city ring');
  assert.ok(new Set(links.map(edge => Math.round(Math.atan2(
    edge.points.at(-1)[1] - edge.points[0][1], edge.points.at(-1)[0] - edge.points[0][0],
  ) * 8))).size >= 6, 'the links should cross the old loops in several directions');
  for (const edge of links) {
    for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
      assert.ok(Math.min(...establishedRoads.map(road => distanceToRoad(endpoint, road.points))) < 0.1,
        `${edge.id} endpoints should connect to the established street network`);
    }
  }

  assert.ok(linkParcels.length >= 70, 'the local street network should add substantial working storefront frontage');
  assert.ok(neonMile.length >= 490, 'the reshaped frontage should retain dense Neon Mile coverage');
  assert.ok(neonMile.filter(parcel => Math.hypot(parcel.center[0] - 1900, parcel.center[1] - 2195) < 100).length >= 12,
    'the reviewed commercial block should gain additional street-front lots');
});

test('Neon Mile central hub has a compact main junction with offsets for local streets', () => {
  const center = [2000, 2000];
  const hubRoads = ROAD_EDGES.filter(edge => edge.points.some(point =>
    Math.hypot(point[0] - center[0], point[1] - center[1]) < 0.01));
  assert.deepEqual(hubRoads.map(edge => edge.id).sort(), [
    'downtown-neon-mile',
    'local-neon-mile-arts-district-avenue',
    'neon-mile-ocean-drive',
  ].sort(), 'the core should have one three-leg junction without a duplicate corridor');
  assert.ok(!ROAD_EDGES.some(edge => edge.id === 'local-downtown-neon-mile-connector'),
    'the duplicate boulevard should not widen the Downtown-to-Neon Mile approach');

  const theatre = ROAD_EDGES.find(edge => edge.id === 'local-neon-mile-theatre-boulevard');
  const cinema = ROAD_EDGES.find(edge => edge.id === 'local-neon-mile-cinema-street');
  const oceanDrive = ROAD_EDGES.find(edge => edge.id === 'neon-mile-ocean-drive');
  const crescent = ROAD_EDGES.find(edge => edge.id === 'local-neon-mile-neon-crescent-east');
  const artsAvenue = ROAD_EDGES.find(edge => edge.id === 'local-neon-mile-arts-district-avenue');
  assert.ok(Math.hypot(theatre.points[0][0] - 1940, theatre.points[0][1] - 1950) < 0.01);
  assert.ok(Math.hypot(cinema.points.at(-1)[0] - 1940, cinema.points.at(-1)[1] - 1950) < 0.01,
    'Cinema Street should meet the theatre boulevard at an offset T-junction');
  assert.ok(oceanDrive.points.some(([x, z]) =>
    Math.hypot(x - crescent.points[0][0], z - crescent.points[0][1]) < 0.01),
  'the eastern crescent should branch from the ocean route beyond the central hub and garden');
  assert.ok(artsAvenue.points.some(([x, z]) =>
    Math.hypot(crescent.points.at(-1)[0] - x, crescent.points.at(-1)[1] - z) < 0.01),
  'the arts avenue should join the crescent at its southern neighborhood node');
});

test('Neon Mile avoids uncontrolled multi-road knots at same-grade junctions', () => {
  const roads = ROAD_EDGES.filter(edge => edge.id.includes('neon-mile')
    || edge.from === 'neon-mile' || edge.to === 'neon-mile');
  const graph = createLocalTrafficGraph(roads);
  const knots = [...graph.nodes.values()].filter(node => node.edges.length > 4);
  assert.deepEqual(knots.map(node => [node.x, node.z, node.edges.length]), []);
  const theatreNode = [...graph.nodes.values()].find(node => Math.hypot(node.x - 1870, node.z - 1890) < 0.01);
  assert.ok(theatreNode, 'the reviewed theatre junction remains connected');
  assert.equal(theatreNode.edges.length, 4, 'the central junction has four approaches or fewer');
});

test('Neon Mile connects Downtown to its expanded irregular waterfront frontage', () => {
  const names = [
    'studio-row', 'midtown-market-avenue', 'arts-market-esplanade', 'west-market-street', 'arts-market-lane',
    'oceanfront-avenue', 'east-marina-drive', 'marina-cut', 'harbor-ward-lane', 'crescent-waterfront-link',
  ];
  const neonRoads = ROAD_EDGES.filter(edge => edge.from === 'neon-mile' && edge.kind === 'local');
  const additions = names.map(name => neonRoads.find(edge => edge.id === `local-neon-mile-${name}`));
  const neonLots = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile');
  const metroLots = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile', 'port-azure'].includes(parcel.hub));
  const addedLots = BUILDING_PARCELS.filter(parcel => names.some(name =>
    parcel.id.startsWith(`parcel-v2-local-neon-mile-${name}-`)));

  assert.ok(additions.every(Boolean), 'the downtown links and waterfront streets should share the live road graph');
  assert.ok(additions.every(edge => edge.sidewalk), 'all new urban streets should remain walkable');
  for (const edge of additions) {
    for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
      assert.ok(Math.min(...ROAD_EDGES.filter(road => road.id !== edge.id)
        .map(road => distanceToRoad(endpoint, road.points))) < 0.1,
      `${edge.id} should join the shared city street network at both ends`);
    }
  }
  assert.ok(addedLots.length >= 90, 'the west and waterfront links should create substantial new urban frontage');
  assert.ok(neonLots.length >= 550, 'Neon Mile should retain its dense frontage as it expands along the coast');
  assert.ok(metroLots.length >= 900, 'the connected three-district metropolitan core should keep growing');

  const route = planRegionalRoute(
    { x: 2000, z: 2000 },
    { center: [2900, 2700], regionId: 'neon-mile' },
  );
  assert.ok(route, 'the expanded eastern waterfront should remain reachable through the shared route graph');
  assert.ok(Math.hypot(route.points.at(-1)[0] - 2900, route.points.at(-1)[1] - 2700) < 1);
});

test('Neon Mile has compact, tightly packed storefront frontages without overlapping buildings', () => {
  const neonMile = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile');
  const metro = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile', 'port-azure'].includes(parcel.hub));
  const roadsById = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  assert.ok(neonMile.length >= 400, 'Neon Mile should read as a dense urban district');

  for (const parcel of neonMile) {
    const road = [...roadsById.values()].find(edge => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    assert.ok(road, `${parcel.id} should retain its street-derived identity`);
    assert.ok(parcel.width >= 16 && parcel.width < 21, `${parcel.id} should fill most of its compact frontage interval`);
    assert.equal(parcel.frontageWidth, 20, `${parcel.id} should use the revised urban lot rhythm`);
    assert.ok(parcel.depth >= 14 && parcel.depth < 20, `${parcel.id} should keep a compact urban footprint`);
    const sidewalkToFacade = parcel.frontageSetback - parcel.depth / 2 - (roadHalfWidth(road) + 2.15);
    assert.ok(Math.abs(sidewalkToFacade - 3.2) < 1e-6, `${parcel.id} should leave a deliberate 3.2 m storefront forecourt`);
    const start = parcel.depth / 2 + .12, end = parcel.frontageSetback - (roadHalfWidth(road) + 2.15);
    for (let distance = start; distance <= end; distance += 1) {
      const offset = renderedLocalOffsetToWorld(parcel.rotation, 0, distance);
      assert.equal(isRoadCorridorClear(ROAD_EDGES, parcel.center[0] + offset.x, parcel.center[1] + offset.z, .5), true,
        `${parcel.id} entry paving must reach the sidewalk outside every road corridor`);
    }
    const endOffset = renderedLocalOffsetToWorld(parcel.rotation, 0, end);
    assert.equal(isRoadCorridorClear(ROAD_EDGES,
      parcel.center[0] + endOffset.x, parcel.center[1] + endOffset.z, .5), true,
      `${parcel.id} entry paving must meet the sidewalk outside every road corridor`);
  }

  for (let first = 0; first < metro.length; first += 1) {
    for (let second = first + 1; second < metro.length; second += 1) {
      assert.equal(parcelFootprintsOverlap(metro[first], metro[second]), false,
        `${metro[first].id} must not overlap ${metro[second].id}`);
    }
  }
});

test('road corridor clearance uses each road class width', () => {
  const roads = [
    { id: 'wide-boulevard', roadClass: 'boulevard', pavedWidthM: 14.4, points: [[0, 0], [0, 20]] },
    { id: 'narrow-local', kind: 'local', points: [[20, 0], [20, 20]] },
  ];
  assert.equal(isRoadCorridorClear(roads, 7.5, 10, .5), false);
  assert.equal(isRoadCorridorClear(roads, 17, 10, .5), false);
  assert.equal(isRoadCorridorClear(roads, 15.6, 10, .5), true);
  assert.throws(() => isRoadCorridorClear(roads, 0, 0, -1), RangeError);
});

test('parcel footprint overlap follows rotated rectangles instead of conservative circles', () => {
  const first = { center: [0, 0], width: 32, depth: 20, rotation: 0 };
  assert.equal(parcelFootprintsOverlap(first, { ...first, center: [34, 0] }), false);
  assert.equal(parcelFootprintsOverlap(first, { ...first, center: [31, 0] }), true);
  const angle = Math.PI / 4;
  const second = { ...first, rotation: angle };
  const widthAxis = [Math.cos(angle), Math.sin(angle)];
  assert.equal(parcelFootprintsOverlap(second, { ...second, center: [34 * widthAxis[0], 34 * widthAxis[1]] }), false);
  assert.throws(() => parcelFootprintsOverlap(first, { ...first, width: 0 }), RangeError);
});

test('rotated parcel corners clear curved and crossing road corridors', () => {
  const parcel = { center: [0, 0], width: 12, depth: 4, rotation: Math.PI / 4 };
  const curvedApproach = { roadClass: 'boulevard', pavedWidthM: 14.4, points: [[8.5, 4.5], [11, 4.5], [12, 6]] };
  const crossing = { kind: 'local', points: [[-20, -20], [20, 20]] };
  const safeOffset = { kind: 'local', points: [[0, 12], [0, 20]] };

  assert.equal(parcelIntersectsRoads(parcel, [curvedApproach]), true,
    'a rotated corner near a bend must keep clear of the boulevard edge');
  assert.equal(parcelIntersectsRoads(parcel, [crossing]), true,
    'a centerline crossing the footprint must reject the parcel');
  assert.equal(parcelIntersectsRoads(parcel, [safeOffset]), false,
    'a road beyond the footprint and its actual clearance remains safe');
});

test('road clearance uses the source-world corners of a non-cardinal parcel', () => {
  const parcel = { center: [0, 0], width: 12, depth: 4, rotation: Math.PI / 4 };
  const corners = rotatedFootprintCorners(
    parcel.center[0], parcel.center[1], parcel.width, parcel.depth, parcel.rotation,
  );
  const corner = corners[0];
  const cornerRoad = {
    kind: 'local',
    points: [[corner.x - 6, corner.z], [corner.x, corner.z]],
  };

  assert.ok(Math.abs(corner.x + 4 * Math.SQRT2) < 1e-9);
  assert.ok(Math.abs(corner.z - 2 * Math.SQRT2) < 1e-9);
  assert.equal(parcelIntersectsRoads(parcel, [cornerRoad], 0), true,
    'a road ending at a true rotated footprint corner must meet the parcel');
});

test('road checks use source-world yaw for the Neon Mile ramp parcel and preserve safe frontage', () => {
  // This parcel is clear at its source-world rotation; its mirrored yaw would
  // reach the eastside ramp, so the regression distinguishes both footprints.
  const neonRampParcel = {
    id: 'parcel-v2-local-neon-mile-canal-side-drive-8--1',
    center: [2281.0700471416576, 2134.269712284368],
    width: 16.01871927990578,
    depth: 19.082249806262553,
    rotation: -2.766742826616884,
  };
  const eastsideRamp = ROAD_EDGES.find(road => road.id === 'local-neon-mile-eastside-ramp');
  assert.ok(eastsideRamp);
  assert.equal(parcelIntersectsRoads(neonRampParcel, [eastsideRamp], 0), false,
    'the source-world parcel footprint should clear the ramp');
  assert.equal(parcelIntersectsRoads({ ...neonRampParcel, rotation: -neonRampParcel.rotation }, [eastsideRamp], 0), true,
    'the mirrored footprint should intersect the ramp');

  const safeFrontage = BUILDING_PARCELS.find(parcel =>
    parcel.id.startsWith('parcel-v2-local-downtown-museum-quarter-loop-'));
  assert.ok(safeFrontage, 'the rotated Downtown control street should retain generated frontage');
  assert.equal(parcelIntersectsRoads(safeFrontage), false,
    'a current rotated parcel with road clearance should stay clear');
  const generatedRampParcel = BUILDING_PARCELS
    .filter(parcel => parcel.id.includes('local-neon-mile-canal-side-drive-'))
    .find(parcel => Math.hypot(parcel.center[0] - neonRampParcel.center[0],
      parcel.center[1] - neonRampParcel.center[1]) < 25);
  assert.ok(generatedRampParcel,
    'the ramp-adjacent canal block should retain a generated frontage parcel after junction infill');
  assert.equal(parcelIntersectsRoads(generatedRampParcel, [eastsideRamp], 0), false,
    'the generated source-world footprint should clear the ramp');
});

test('West Cape house collision checks use the rendered reflected component frame', () => {
  const id = 'parcel-v2-local-west-cape-fishing-village-loop-39--1';
  const generated = BUILDING_PARCELS.find(parcel => parcel.id === id);
  const arterial = ROAD_EDGES.find(road => road.id === 'west-cape-westbrook');
  assert.ok(generated, 'the road-front house should retain its source-derived parcel ID');
  assert.ok(arterial);
  const layout = residentialHouseLayout(generated);
  const wing = layout.wings[0];
  const offset = renderedLocalOffsetToWorld(generated.rotation, wing.x, wing.z);
  const renderedWing = {
    center: [generated.center[0] + offset.x, generated.center[1] + offset.z],
    width: wing.width,
    depth: wing.depth,
    rotation: generated.rotation,
  };
  assert.equal(parcelIntersectsRoads(renderedWing, [arterial]), false,
    'the wing rendered from its reflected local offset clears the arterial');
  assert.equal(parcelStructureIntersectsRoads(generated, [arterial]), false,
    'the complete generated house matches its rendered component locations');
});

test('detached-house structural road checks keep already-clear frontage in place', () => {
  const id = 'parcel-v2-local-westbrook-market-collector-1-0--1';
  const generated = BUILDING_PARCELS.find(parcel => parcel.id === id);
  const westbrookArterial = ROAD_EDGES.find(road => road.id === 'westbrook-downtown-arterial');
  assert.ok(generated);
  assert.ok(westbrookArterial);

  const originalPosition = {
    ...generated,
    center: [-1404.283872229481, 1043.7203404316956],
  };
  assert.equal(parcelIntersectsRoads(originalPosition, [westbrookArterial]), false,
    'the base parcel at the authored slot is clear');
  assert.equal(parcelStructureIntersectsRoads(originalPosition, [westbrookArterial]), false,
    'a rendered house wing near the arterial remains outside its actual paved corridor');
  assert.equal(parcelStructureIntersectsRoads(generated, [westbrookArterial]), false,
    'the generated parcel stays structurally clear');
  assert.deepEqual(generated.center, originalPosition.center,
    'the generator should not shift this safe house frontage because of a false road overlap');

  const safeControl = BUILDING_PARCELS.find(parcel =>
    parcel.id === 'parcel-v2-local-starfish-key-resort-lane-03-2-1');
  assert.ok(safeControl, 'the safe rotated house control should remain generated');
  assert.equal(parcelStructureIntersectsRoads(safeControl), false,
    'a current detached-house parcel with clear structural setbacks remains safe');
});

test('each regional street joins the shared route graph from its named district center', () => {
  for (const region of REGIONS) {
    const roads = ROAD_EDGES.filter(edge => edge.from === region.id && edge.kind === 'local');
    if (!roads.length) continue;
    for (const edge of roads) {
      for (const fraction of [0.37, 0.71]) {
        const target = pointAlong(edge.points, fraction);
        const route = planRegionalRoute(
          { x: region.center[0], z: region.center[1] },
          { center: target, regionId: region.id },
        );
        assert.ok(route, `${edge.id} must be reachable from ${region.id}`);
        assert.ok(Math.hypot(route.points.at(-1)[0] - target[0], route.points.at(-1)[1] - target[1]) < 1, `${edge.id} route must finish near its sampled centerline`);
      }
    }
  }
});

test('regional mountain, forest, desert and lake roads follow accessible contours', () => {
  const hub = [100, -3400];
  const gridCells = 400;
  const step = (WORLD_MANIFEST.envelope.maxX - WORLD_MANIFEST.envelope.minX) / gridCells;
  const side = gridCells + 1;
  const heights = new Float32Array(side * side);
  const smoothstep = (value, low, high) => {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };
  const ridgeHeight = (x, z) => {
    const rise = smoothstep(z, 850, 930);
    const fall = 1 - smoothstep(z, 944, 1005);
    const cross = smoothstep(1 - Math.abs(x + 300) / 120, 0, 1);
    return Math.max(0, 16 * rise * fall * cross);
  };
  for (let iz = 0; iz <= gridCells; iz += 1) for (let ix = 0; ix <= gridCells; ix += 1) {
    const x = WORLD_MANIFEST.envelope.minX + ix * step;
    const z = WORLD_MANIFEST.envelope.minZ + iz * step;
    const local = worldToLegacy(x, z);
    heights[iz * side + ix] = blendLegacyEdgeElevation(local.x, local.z,
      worldElevation(x, z), ridgeHeight(local.x, local.z));
  }
  const terrainGrid = {
    columns: side, rows: side,
    minX: WORLD_MANIFEST.envelope.minX, minZ: WORLD_MANIFEST.envelope.minZ,
    stepX: step, stepZ: step,
  };
  const renderedElevation = (x, z) => {
    const local = worldToLegacy(x, z);
    const world = legacyToWorld(local.x, local.z);
    if (isLegacyGroundWorldArea(world.x, world.z)) return ridgeHeight(local.x, local.z);
    return sampleClippedTriangulatedGridHeight(heights, terrainGrid, x, z, {
      isInside: (sampleX, sampleZ) => isWorldLand(sampleX, sampleZ)
        && !isLegacyGroundWorldArea(sampleX, sampleZ),
      heightAtBoundary: (sampleX, sampleZ) => {
        const boundaryLocal = worldToLegacy(sampleX, sampleZ);
        return blendLegacyEdgeElevation(boundaryLocal.x, boundaryLocal.z,
          worldElevation(sampleX, sampleZ), ridgeHeight(boundaryLocal.x, boundaryLocal.z));
      },
    }) ?? worldElevation(x, z);
  };
  const roads = ROAD_EDGES.filter(edge => edge.from === 'northern-range' && edge.kind === 'local');
  const spine = roads.find(edge => edge.id === 'local-northern-range-timberline-contour-road');
  const spurs = [
    'local-northern-range-timber-lookout-spur',
    'local-northern-range-eagle-pass-overlook-spur',
    'local-northern-range-north-trailhead-spur',
  ].map(id => roads.find(edge => edge.id === id));

  assert.ok(spine, 'the region should have one named contouring spine');
  assert.ok(spurs.every(Boolean), 'the timber lookout, pass overlook and trailhead should have access spurs');
  assert.equal(roads.length, 4, 'the mountain locals should stay focused on one spine and three purposeful spurs');
  assert.deepEqual(spine.points[0], hub, 'the contour road should begin at the published Northern Range hub');
  assert.ok(Math.hypot(spine.points.at(-1)[0] - hub[0], spine.points.at(-1)[1] - hub[1]) > 700,
    'the contouring spine should carry traffic out toward the foothills');
  assert.notDeepEqual(spine.points.at(-1), hub, 'the spine should be an open route rather than a repeated circuit');
  assert.ok(roads.every(edge => edge.roadClass === 'mountain'), 'the full local network should keep its mountain class');

  let totalLength = 0;
  for (const edge of roads) {
    totalLength += roadLengthMeters([edge]);
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(length / 2));
      let previous = [ax, az];
      let previousElevation = worldElevation(...previous);
      let previousRenderedElevation = renderedElevation(...previous);
      for (let step = 1; step <= steps; step += 1) {
        const fraction = step / steps;
        const point = [ax + (bx - ax) * fraction, az + (bz - az) * fraction];
        const elevation = worldElevation(...point);
        const ground = renderedElevation(...point);
        assert.ok(isWorldLand(...point), `${edge.id} should stay on land at ${point.join(', ')}`);
        const sampleLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        const grade = Math.abs(elevation - previousElevation) / sampleLength;
        assert.ok(grade <= 0.15, `${edge.id} sampled grade ${(grade * 100).toFixed(2)}% should not exceed 15%`);
        const renderedGrade = Math.abs(ground - previousRenderedElevation) / sampleLength;
        assert.ok(renderedGrade <= 0.15,
          `${edge.id} rendered terrain grade ${(renderedGrade * 100).toFixed(2)}% should not exceed 15%`);
        previous = point;
        previousElevation = elevation;
        previousRenderedElevation = ground;
      }
    }
  }
  assert.ok(totalLength < 12_500, `the mountain locals should stay compact (${Math.round(totalLength)} m total)`);

  for (const edge of roads) {
    for (const endpoint of [edge.points[0], edge.points.at(-1)]) {
      const route = planRegionalRoute(
        { x: hub[0], z: hub[1] },
        { center: endpoint, regionId: 'northern-range' },
      );
      assert.ok(route, `${edge.id} endpoint should be reachable from the regional hub`);
      assert.ok(Math.hypot(route.points.at(-1)[0] - endpoint[0], route.points.at(-1)[1] - endpoint[1]) < 1,
        `${edge.id} route should finish at its shared centerline endpoint`);
    }
  }
  const pinewoodApproach = planRegionalRoute(
    { x: 2000, z: -2800 },
    { center: spurs[0].points.at(-1), regionId: 'northern-range' },
  );
  const silverLakeApproach = planRegionalRoute(
    { x: -1400, z: -2000 },
    { center: spurs[1].points.at(-1), regionId: 'northern-range' },
  );
  assert.ok(pinewoodApproach && silverLakeApproach,
    'the contour road should connect the existing Pinewood and Silver Lake regional approaches to its spurs');

  const pinewoodHub = [2000, -2800];
  const pinewoodRoads = ROAD_EDGES.filter(edge => edge.from === 'pinewood' && edge.kind === 'local');
  const pinewoodAirfield = ROAD_EDGES.find(edge => edge.id === 'pinewood-airfield');
  const pinewoodSpines = [
    'local-pinewood-forest-spine-north',
    'local-pinewood-forest-spine-south',
  ].map(id => pinewoodRoads.find(edge => edge.id === id));
  const pinewoodSpurs = [
    'local-pinewood-pinewood-campground-access',
    'local-pinewood-logging-creek-access',
    'local-pinewood-pinewood-trailhead-access',
  ].map(id => pinewoodRoads.find(edge => edge.id === id));
  const pinewoodCollectorLink = pinewoodRoads.find(edge => edge.id === 'local-pinewood-forest-road-south');
  assert.equal(pinewoodRoads.length, 6,
    'Pinewood should use two contour legs, one collector link and three destination spurs');
  assert.ok(pinewoodSpines.every(Boolean) && pinewoodSpurs.every(Boolean),
    'the forest spine should reach the campground, creek and trailhead access roads');
  assert.ok(pinewoodCollectorLink, 'the eastern forest spine should connect to the shared Pinewood collector');
  assert.deepEqual(pinewoodCollectorLink.points[2], [2320, -2370],
    'the existing forest road should retain the collector junction at its expected point');
  assert.deepEqual(pinewoodCollectorLink.points[0], pinewoodSpines[1].points[6],
    'the collector link should join the south forest spine at a shallow-grade T beyond the main hub');
  assert.deepEqual(pinewoodSpines[1].points[0], pinewoodHub,
    'the south contour leg should remain on the published Pinewood hub');
  assert.deepEqual(pinewoodSpines[0].points[0], pinewoodHub,
    'the north spine should leave the shared Pinewood hub');
  assert.ok(distanceToRoad(pinewoodSpines[0].points[0], pinewoodAirfield.points) < 0.01,
    'the north spine should share only its Pinewood hub with the airfield approach');
  const airfieldHeading = Math.atan2(
    pinewoodAirfield.points[1][1] - pinewoodAirfield.points[0][1],
    pinewoodAirfield.points[1][0] - pinewoodAirfield.points[0][0],
  );
  const northSpineHeading = Math.atan2(
    pinewoodSpines[0].points[1][1] - pinewoodSpines[0].points[0][1],
    pinewoodSpines[0].points[1][0] - pinewoodSpines[0].points[0][0],
  );
  const junctionAngle = Math.abs(Math.atan2(Math.sin(airfieldHeading - northSpineHeading),
    Math.cos(airfieldHeading - northSpineHeading)));
  assert.ok(junctionAngle >= 15 * Math.PI / 180,
    'the forest spine should leave the nearly coincident airfield alignment');
  assert.ok(distanceToRoad(pinewoodSpines[0].points[1], pinewoodAirfield.points) > 30,
    'the offset contour should not overlap the airfield pavement');

  let northSpineStation = 0;
  let minimumNorthSpineSeparationAfterJunction = Infinity;
  for (let segment = 1; segment < pinewoodSpines[0].points.length; segment += 1) {
    const start = pinewoodSpines[0].points[segment - 1];
    const end = pinewoodSpines[0].points[segment];
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const steps = Math.max(1, Math.ceil(length / 2));
    for (let step = 0; step <= steps; step += 1) {
      const station = northSpineStation + length * (step / steps);
      if (station < 60) continue; // The two roads intentionally meet at their shared hub.
      const fraction = step / steps;
      const point = [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction];
      minimumNorthSpineSeparationAfterJunction = Math.min(
        minimumNorthSpineSeparationAfterJunction,
        distanceToRoad(point, pinewoodAirfield.points),
      );
    }
    northSpineStation += length;
  }
  assert.ok(minimumNorthSpineSeparationAfterJunction > 15,
    `the forest spine should stay separate from the airfield after the junction (${minimumNorthSpineSeparationAfterJunction.toFixed(2)} m)`);

  const { nodes } = createLocalTrafficGraph(ROAD_EDGES);
  for (const [name, hub] of [['Golden Valley', [-2550, -270]], ['Pinewood', pinewoodHub]]) {
    const junction = [...nodes.values()].find(node => Math.hypot(node.x - hub[0], node.z - hub[1]) < 0.01);
    assert.ok(junction, `${name} hub should remain in the shared road graph`);
    const atGradeApproaches = junction.edges.filter(edge => !edge.bridge && edge.roadClass !== 'ramp');
    assert.ok(atGradeApproaches.length <= 4,
      `${name} hub must not remain an uncontrolled five-road knot`);
  }
  const goldenStops = createRuralStopPlan(ROAD_EDGES.filter(edge =>
    edge.from === 'golden-valley' || edge.to === 'golden-valley'));
  assert.equal(goldenStops.find(control => Math.hypot(control.x + 2550, control.z + 270) < 0.01)?.approaches.length, 4,
    'the Golden Valley four-way hub should have a stop-controlled approach on every arm');
  const pinewoodStops = createRuralStopPlan(ROAD_EDGES.filter(edge =>
    edge.from === 'pinewood' || edge.to === 'pinewood'));
  assert.equal(pinewoodStops.find(control => Math.hypot(control.x - pinewoodHub[0], control.z - pinewoodHub[1]) < 0.01)?.approaches.length, 2,
    'Pinewood should give the collector spine priority and control both minor approaches');

  let pinewoodLength = 0;
  for (const edge of pinewoodRoads) {
    pinewoodLength += roadLengthMeters([edge]);
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(length / 2));
      let previous = [ax, az];
      let previousElevation = worldElevation(...previous);
      let previousRenderedElevation = renderedElevation(...previous);
      for (let step = 1; step <= steps; step += 1) {
        const fraction = step / steps;
        const point = [ax + (bx - ax) * fraction, az + (bz - az) * fraction];
        const elevation = worldElevation(...point);
        const ground = renderedElevation(...point);
        assert.ok(isWorldLand(...point), `${edge.id} should stay on land at ${point.join(', ')}`);
        const sampleLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        const grade = Math.abs(elevation - previousElevation) / sampleLength;
        const gradeLimit = edge.roadClass === 'rural' ? 0.12 : 0.15;
        assert.ok(grade <= gradeLimit,
          `${edge.id} sampled grade ${(grade * 100).toFixed(2)}% should not exceed ${(gradeLimit * 100).toFixed(0)}%`);
        const renderedGrade = Math.abs(ground - previousRenderedElevation) / sampleLength;
        assert.ok(renderedGrade <= 0.15,
          `${edge.id} rendered terrain grade ${(renderedGrade * 100).toFixed(2)}% should not exceed 15%`);
        previous = point;
        previousElevation = elevation;
        previousRenderedElevation = ground;
      }
    }
  }
  assert.ok(pinewoodLength < 12_000,
    `Pinewood's local network should remain compact (${Math.round(pinewoodLength)} m total)`);
  for (const edge of [...pinewoodSpines, pinewoodCollectorLink, ...pinewoodSpurs]) {
    const endpoint = edge.points.at(-1);
    const route = planRegionalRoute(
      { x: pinewoodHub[0], z: pinewoodHub[1] },
      { center: endpoint, regionId: 'pinewood' },
    );
    assert.ok(route, `${edge.id} should connect to the Pinewood hub and shared regional graph`);
    assert.ok(Math.hypot(route.points.at(-1)[0] - endpoint[0], route.points.at(-1)[1] - endpoint[1]) < 1,
      `${edge.id} route should finish at its shared centerline endpoint`);
  }

  const silverHub = [-1400, -2000];
  const silverEntry = [-2200, -2050];
  const silverRoads = ROAD_EDGES.filter(edge => edge.from === 'silver-lake' && edge.kind === 'local');
  assert.equal(isWorldLand(...silverHub), false, 'the lake hub remains water in the shared world mask');
  assert.equal(silverRoads.length, 2, 'Silver Lake should use two open shoreline access roads');
  assert.ok(silverRoads.every(edge => edge.roadClass === 'scenic'), 'Silver Lake access should retain its scenic profile');
  assert.ok(silverRoads.every(edge => edge.points[0][0] === silverEntry[0]
    && edge.points[0][1] === silverEntry[1]),
  'both shore roads should join the established land-side arterial node');
  const marinaStop = silverRoads.find(edge => edge.id === 'local-silver-lake-northwest-marina-access');
  const campgroundStop = silverRoads.find(edge => edge.id === 'local-silver-lake-south-shore-campground-access');
  assert.ok(Math.hypot(marinaStop.points.at(-1)[0] + 1380, marinaStop.points.at(-1)[1] + 2880) < 25,
    'the northwest contour road should reach the established marina shore stop');
  assert.ok(Math.hypot(campgroundStop.points.at(-1)[0] + 1500, campgroundStop.points.at(-1)[1] + 1150) < 25,
    'the south-shore road should reach the established campground stop');
  let silverLength = 0;
  for (const edge of silverRoads) {
    silverLength += roadLengthMeters([edge]);
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(length / 2));
      let previous = [ax, az];
      let previousRenderedElevation = renderedElevation(...previous);
      for (let step = 1; step <= steps; step += 1) {
        const fraction = step / steps;
        const point = [ax + (bx - ax) * fraction, az + (bz - az) * fraction];
        assert.ok(isWorldLand(...point), `${edge.id} should stay on the lake shore at ${point.join(', ')}`);
        const ground = renderedElevation(...point);
        const sampleLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        const grade = Math.abs(ground - previousRenderedElevation) / sampleLength;
        assert.ok(grade <= 0.15,
          `${edge.id} clipped terrain grade ${(grade * 100).toFixed(2)}% near ${point.join(', ')} should not exceed 15%`);
        previous = point;
        previousRenderedElevation = ground;
      }
    }
    const endpoint = edge.points.at(-1);
    const route = planRegionalRoute(
      { x: silverEntry[0], z: silverEntry[1] },
      { center: endpoint, regionId: 'silver-lake' },
    );
    assert.ok(route, `${edge.id} should connect its lakeshore stop to the shared road graph`);
    assert.ok(Math.hypot(route.points.at(-1)[0] - endpoint[0], route.points.at(-1)[1] - endpoint[1]) < 1,
      `${edge.id} route should finish at its shared centerline endpoint`);
  }
  assert.ok(silverLength < 12_000, `Silver Lake locals should stay compact (${Math.round(silverLength)} m)`);

  const mountainLinks = [
    { id: 'ring-silver-lake-range', from: 'silver-lake', to: 'northern-range', start: [-2200, -2050], end: [100, -3400] },
    { id: 'range-pinewood-scenic', from: 'northern-range', to: 'pinewood', start: [100, -3400], end: [2000, -2800] },
  ];
  for (const expected of mountainLinks) {
    const edge = ROAD_EDGES.find(candidate => candidate.id === expected.id);
    assert.ok(edge, `${expected.id} should remain in the shared road graph`);
    assert.equal(edge.from, expected.from);
    assert.equal(edge.to, expected.to);
    assert.equal(edge.roadClass, 'mountain', `${edge.id} should keep its authored mountain class`);
    assert.deepEqual(edge.points[0], expected.start, `${edge.id} should begin at its exact regional link`);
    assert.deepEqual(edge.points.at(-1), expected.end, `${edge.id} should end at its exact regional link`);
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const length = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(length / 2));
      let previous = [ax, az];
      let previousElevation = renderedElevation(...previous);
      for (let step = 1; step <= steps; step += 1) {
        const fraction = step / steps;
        const point = [ax + (bx - ax) * fraction, az + (bz - az) * fraction];
        assert.ok(isWorldLand(...point), `${edge.id} should stay on land at ${point.join(', ')}`);
        const elevation = renderedElevation(...point);
        const sampleLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        const grade = Math.abs(elevation - previousElevation) / sampleLength;
        assert.ok(grade <= 0.15,
          `${edge.id} clipped terrain grade ${(grade * 100).toFixed(2)}% should not exceed 15%`);
        previous = point;
        previousElevation = elevation;
      }
    }
  }

  for (const regionId of ['redstone', 'palm-heights']) {
    const districtLocals = ROAD_EDGES.filter(edge => edge.from === regionId && edge.kind === 'local');
    assert.ok(districtLocals.length > 0, `${regionId} should retain its local terrain roads`);
    for (const edge of districtLocals) {
      if (regionId === 'redstone') {
        assert.ok(['rural', 'main-street'].includes(edge.roadClass),
          `${edge.id} should keep its rural or main-street profile`);
      } else {
        assert.equal(edge.roadClass, 'local', `${edge.id} should keep its local profile`);
      }
      for (let segment = 1; segment < edge.points.length; segment += 1) {
        const [ax, az] = edge.points[segment - 1];
        const [bx, bz] = edge.points[segment];
        const length = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.ceil(length / 2));
        let previous = [ax, az];
        let previousElevation = renderedElevation(...previous);
        for (let step = 1; step <= steps; step += 1) {
          const fraction = step / steps;
          const point = [ax + (bx - ax) * fraction, az + (bz - az) * fraction];
          assert.ok(isWorldLand(...point), `${edge.id} should stay on land at ${point.join(', ')}`);
          const elevation = renderedElevation(...point);
          const sampleLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
          const grade = Math.abs(elevation - previousElevation) / sampleLength;
          assert.ok(grade <= 0.12,
            `${edge.id} clipped terrain grade ${(grade * 100).toFixed(2)}% should not exceed its 12% cap`);
          previous = point;
          previousElevation = elevation;
        }
      }
    }
  }
});

test('district buildings are seeded road-front parcels across the regional settlements', () => {
  assert.deepEqual(generateBuildingParcels(), BUILDING_PARCELS);
  assert.ok(BUILDING_PARCELS.length >= 3_000);
  assert.equal(new Set(BUILDING_PARCELS.map(parcel => parcel.id)).size, BUILDING_PARCELS.length);
  assert.equal(BUILDING_HUBS.length, 13);
  for (const [hub, minimum] of Object.entries({ downtown: 500, 'port-azure': 95, westbrook: 424, 'palm-heights': 775 })) {
    assert.ok(BUILDING_PARCELS.filter(parcel => parcel.hub === hub).length >= minimum,
      `${hub} needs a minimum road-front parcel density`);
  }

  const roadsById = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  for (const parcel of BUILDING_PARCELS) {
    assert.ok(parcel.id.startsWith('parcel-v2-local-'), `${parcel.id} must use a stable street-derived identity`);
    const road = [...roadsById.values()].find(edge => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    assert.ok(road, `${parcel.id} must belong to a named street`);
    assert.ok(isWorldLand(...parcel.center), `${parcel.id} must be on land`);
    assert.equal(parcelIntersectsRoads(parcel), false, `${parcel.id} must clear every paved road corridor`);
    if (parcel.kit === 'detached-house') {
      assert.equal(parcelStructureIntersectsRoads(parcel), false,
        `${parcel.id} rendered structural components must clear every paved road corridor`);
    }
    let nearest = Infinity;
    for (let i = 1; i < road.points.length; i += 1) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az;
      const length2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((parcel.center[0] - ax) * dx + (parcel.center[1] - az) * dz) / length2));
      nearest = Math.min(nearest, Math.hypot(parcel.center[0] - ax - dx * t, parcel.center[1] - az - dz * t));
    }
    const minimumStreetOffset = ['downtown', 'neon-mile'].includes(parcel.hub) ? 12 : 18;
    assert.ok(nearest >= minimumStreetOffset && nearest <= 58, `${parcel.id} setback ${nearest.toFixed(1)} m should face its street`);
  }

  const hubs = new Set(BUILDING_PARCELS.map(parcel => parcel.hub));
  for (const hub of BUILDING_HUBS) assert.ok(hubs.has(hub.id), `${hub.id} needs buildings along its local network`);

  const palmHeights = BUILDING_PARCELS.filter(parcel => parcel.hub === 'palm-heights');
  assert.ok(palmHeights.filter(parcel => parcel.kit === 'detached-house').length / palmHeights.length >= 0.55,
    'Palm Heights should read as a residential hillside neighborhood');
  const homes = palmHeights.filter(parcel => parcel.kit === 'detached-house');
  assert.ok(homes.every(parcel => parcel.width >= 13 && parcel.width < 20 && parcel.depth >= 14 && parcel.depth < 20),
    'Palm Heights houses should keep a human-scale hillside footprint');
  assert.ok(homes.every(parcel => parcel.frontageSetback === 22),
    'Palm Heights houses should sit closer to streets to avoid oversized empty front lawns');
  assert.ok(palmHeights.some(parcel => parcel.kit === 'apartment') && palmHeights.some(parcel => parcel.kit === 'resort'),
    'Palm Heights should retain some denser and resort buildings');
});

test('Westbrook residential frontages use a deterministic 32 m rhythm and 22 m setback', () => {
  const westbrook = BUILDING_PARCELS.filter(parcel => parcel.hub === 'westbrook');
  const regenerated = generateBuildingParcels().filter(parcel => parcel.hub === 'westbrook');
  assert.deepEqual(regenerated, westbrook, 'Westbrook frontage IDs and placements should remain deterministic');
  assert.equal(westbrook.length, 477, 'the corrected parcel axes should retain the expected Westbrook frontage count');
  assert.ok(westbrook.every(parcel => parcel.frontageWidth === 32),
    'Westbrook frontage metadata should reflect its 32 m spacing');
  assert.ok(westbrook.every(parcel => parcel.frontageSetback === 22),
    'Westbrook houses should keep a 22 m setback for yard depth and road clearance');
});

test('Westbrook lanes form one irregular hierarchy with T-junctions and bulb dead ends', () => {
  const localRoads = ROAD_EDGES.filter(edge => edge.from === 'westbrook' && edge.kind === 'local');
  const externalLinks = ROAD_EDGES.filter(edge => edge.kind !== 'local'
    && (edge.from === 'westbrook' || edge.to === 'westbrook'));
  const roads = [...localRoads, ...externalLinks];
  const centerlinesTouch = (first, second) => {
    for (let a = 1; a < first.points.length; a += 1) {
      const [ax, az] = first.points[a - 1], [bx, bz] = first.points[a];
      const rx = bx - ax, rz = bz - az;
      for (let b = 1; b < second.points.length; b += 1) {
        const [cx, cz] = second.points[b - 1], [dx, dz] = second.points[b];
        const sx = dx - cx, sz = dz - cz;
        const denominator = rx * sz - rz * sx;
        if (Math.abs(denominator) < 1e-9) continue;
        const qx = cx - ax, qz = cz - az;
        const t = (qx * sz - qz * sx) / denominator;
        const u = (qx * rz - qz * rx) / denominator;
        if (t >= -1e-7 && t <= 1 + 1e-7 && u >= -1e-7 && u <= 1 + 1e-7) return true;
      }
    }
    return false;
  };
  const adjacent = new Map(roads.map(edge => [edge.id, new Set()]));

  for (let first = 0; first < roads.length; first += 1) {
    for (let second = first + 1; second < roads.length; second += 1) {
      const a = roads[first], b = roads[second];
      const sharedEndpoint = [a.points[0], a.points.at(-1)].some(point => distanceToRoad(point, b.points) < 0.1)
        || [b.points[0], b.points.at(-1)].some(point => distanceToRoad(point, a.points) < 0.1);
      if (sharedEndpoint || centerlinesTouch(a, b)) {
        adjacent.get(a.id).add(b.id);
        adjacent.get(b.id).add(a.id);
      }
    }
  }

  const visited = new Set();
  const pending = [roads.find(edge => edge.id === 'local-westbrook-market-collector').id];
  while (pending.length) {
    const id = pending.pop();
    if (visited.has(id)) continue;
    visited.add(id);
    pending.push(...adjacent.get(id));
  }
  assert.equal(visited.size, roads.length,
    `all Westbrook roads should feed the connected collector hierarchy; unreachable: ${roads.filter(edge => !visited.has(edge.id)).map(edge => edge.id).join(', ')}`);

  const directions = new Set();
  let nearAxis = 0, segmentCount = 0;
  for (const edge of localRoads) {
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      let angle = Math.atan2(bz - az, bx - ax) % Math.PI;
      if (angle < 0) angle += Math.PI;
      directions.add(Math.round(angle / Math.PI * 16) % 16);
      if (angle < Math.PI / 12 || angle > Math.PI - Math.PI / 12
          || Math.abs(angle - Math.PI / 2) < Math.PI / 12) nearAxis += 1;
      segmentCount += 1;
    }
  }
  assert.ok(directions.size >= 10, 'Westbrook lanes should use varied curved and diagonal bearings');
  assert.ok(nearAxis / segmentCount < 0.62, 'the neighborhood should not read as a repeated orthogonal grid');

  for (const [name, center] of [
    ['north-branch', [-2060, 2100]],
    ['south-branch', [-1180, 200]],
  ]) {
    const edge = localRoads.find(candidate => candidate.id === `local-westbrook-${name}`);
    assert.ok(edge, `${name} should remain a named local lane`);
    assert.ok(adjacent.get(edge.id).size >= 1, `${name} should feed an existing neighborhood lane`);
    const parentLanes = localRoads.filter(other => other.id !== edge.id
      && distanceToRoad(edge.points[0], other.points) < 0.1
      && Math.hypot(edge.points[0][0] - other.points[0][0], edge.points[0][1] - other.points[0][1]) > 5
      && Math.hypot(edge.points[0][0] - other.points.at(-1)[0], edge.points[0][1] - other.points.at(-1)[1]) > 5);
    assert.ok(parentLanes.length >= 1, `${name} should enter an existing lane as a T-junction`);
    const bulbCenterline = edge.points.slice(-12);
    assert.ok(bulbCenterline.every(point => Math.abs(Math.hypot(point[0] - center[0], point[1] - center[1]) - 12) < 0.01),
      `${name} should describe a compact, 12 m turnaround bulb`);
    assert.ok(Math.hypot(edge.points.at(-1)[0] - edge.points.at(-13)[0], edge.points.at(-1)[1] - edge.points.at(-13)[1]) < 4,
      `${name} should finish near its bulb entry while remaining an open dead end`);
    assert.ok(localRoads.filter(other => other.id !== edge.id)
      .every(other => distanceToRoad(edge.points.at(-1), other.points) > 5),
    `${name} bulb should have no through street at its terminal end`);
  }
});
