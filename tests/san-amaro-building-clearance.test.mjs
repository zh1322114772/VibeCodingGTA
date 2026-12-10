import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDING_PARCELS,
  SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS,
  parcelIntersectsCircle,
  parcelIntersectsRoads,
} from '../src/world/buildings.mjs';
import { DESTINATIONS } from '../src/world/destinations.mjs';
import { LANDMARKS } from '../src/world/landmarks.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';
import { ROAD_EDGES, isWorldRoad, worldToLegacy } from '../src/world/manifest.mjs';
import {
  SAN_AMARO_ROUNDABOUT_CENTER,
  SAN_AMARO_ROUNDABOUT_GATES,
  SAN_AMARO_ROUNDABOUT_ID,
  SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS,
} from '../src/world/san-amaro-roundabout.mjs';

const roundaboutEntryRoads = ROAD_EDGES.filter(road => road.id === SAN_AMARO_ROUNDABOUT_ID
  || road.points.some(point => Object.values(SAN_AMARO_ROUNDABOUT_GATES)
    .some(gate => Math.hypot(point[0] - gate[0], point[1] - gate[1]) < 1e-5)));

test('parcel-circle collision handles rotated rectangles, interior centers, and safe tangency', () => {
  const circle = [0, 0];
  assert.equal(parcelIntersectsCircle({ center: [0, 0], width: 2, depth: 2, rotation: 0 }, circle, 0.5), true);
  assert.equal(parcelIntersectsCircle({ center: [2, 0], width: 2, depth: 2, rotation: 0 }, circle, 0.5), false);
  assert.equal(parcelIntersectsCircle({ center: [2, 0], width: 2, depth: 2, rotation: 0 }, circle, 1), true,
    'footprints tangent to a keepout circle are treated as intersecting');
  assert.equal(parcelIntersectsCircle({ center: [0, 2], width: 1, depth: 4, rotation: Math.PI / 2 }, circle, 0.5), false,
    'the rotated rectangle keeps the circle outside its actual footprint');
  assert.equal(parcelIntersectsCircle({ center: [0, 1.5], width: 1, depth: 4, rotation: Math.PI / 2 }, circle, 1), true,
    'the rotated rectangle still detects a circle tangent to its actual footprint');
  assert.throws(() => parcelIntersectsCircle({ center: [0, 0], width: 0, depth: 2, rotation: 0 }, circle, 1), RangeError);
});

test('San Amaro parcels clear the raised island apron and every roundabout entry lane', () => {
  const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === 'san-amaro-airfield');
  assert.ok(parcels.length > 0, 'the airfield retains its authored building shells');
  assert.equal(roundaboutEntryRoads.length, 7, 'all six gates and the ring are represented by the shared road graph');

  const islandKeepoutRadius = SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS
    + SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS;
  for (const parcel of parcels) {
    assert.equal(parcelIntersectsCircle(parcel, SAN_AMARO_ROUNDABOUT_CENTER, islandKeepoutRadius), false,
      `${parcel.id} clears the roundabout island and ${SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS} m apron`);
    assert.equal(parcelIntersectsRoads(parcel, roundaboutEntryRoads), false,
      `${parcel.id} clears every paved roundabout entry lane`);
  }
});

test('San Amaro Flight School stays on the airport perimeter and its landmark clears the roundabout', () => {
  const flightSchool = DESTINATIONS.find(destination => destination.id === 'destination-v1-san-amaro-airfield-0');
  const landmark = LANDMARKS.find(item => item.destinationId === flightSchool?.id);
  const perimeterRoad = ROAD_EDGES.find(road => road.id === 'local-san-amaro-airfield-airport-access-loop');
  assert.ok(flightSchool, 'the authored flight-school destination ID remains available for routing/discovery');
  assert.ok(landmark, 'the generated landmark remains attached to the flight-school destination');
  assert.ok(perimeterRoad);
  assert.deepEqual(flightSchool.center, perimeterRoad.points[6], 'destination remains road-accessible on the airport perimeter');
  assert.equal(isWorldRoad(...flightSchool.center, 1), true);
  assert.equal(flightSchool.name, 'San Amaro Flight School');
  assert.equal(landmark.id, 'landmark-v1-destination-v1-san-amaro-airfield-0');

  const landmarkParcel = { center: landmark.center, width: landmark.width, depth: landmark.depth, rotation: 0 };
  const islandKeepoutRadius = SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS
    + SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS;
  assert.equal(parcelIntersectsCircle(landmarkParcel, SAN_AMARO_ROUNDABOUT_CENTER, islandKeepoutRadius), false,
    'the actual generated landmark clears the island apron');
  assert.equal(parcelIntersectsRoads(landmarkParcel, roundaboutEntryRoads), false,
    'the actual generated landmark clears the ring and all entry lanes');
  assert.ok(Math.hypot(landmark.center[0] - SAN_AMARO_ROUNDABOUT_CENTER[0],
    landmark.center[1] - SAN_AMARO_ROUNDABOUT_CENTER[1]) > 100,
  'the landmark is placed at the airport and outside the roundabout approaches');

  const localLandmark = worldToLegacy(...landmark.center);
  const collisionBound = {
    ...landmark,
    x: localLandmark.x,
    z: localLandmark.z,
    w: landmark.width,
    d: landmark.depth,
    y: landmark.elevation,
    h: landmark.height,
    rotation: 0,
  };
  const localRoundabout = worldToLegacy(...SAN_AMARO_ROUNDABOUT_CENTER);
  assert.equal(blocksWalking(collisionBound, localRoundabout.x, localRoundabout.z, 0), false,
    'the landmark collision does not reach the roundabout center');
  assert.equal(blocksWalking(collisionBound, localLandmark.x, localLandmark.z, 0), true,
    'the relocated landmark still blocks at its actual footprint');

  for (const airportLandmark of LANDMARKS.filter(item => item.regionId === 'san-amaro-airfield')) {
    const footprint = { center: airportLandmark.center, width: airportLandmark.width,
      depth: airportLandmark.depth, rotation: 0 };
    assert.equal(parcelIntersectsCircle(footprint, SAN_AMARO_ROUNDABOUT_CENTER, islandKeepoutRadius), false,
      `${airportLandmark.id} clears the island apron`);
    assert.equal(parcelIntersectsRoads(footprint, roundaboutEntryRoads), false,
      `${airportLandmark.id} clears the ring and every entry lane`);
  }
});
