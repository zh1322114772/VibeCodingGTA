import { LANDMARKS } from '../src/world/landmarks.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { planCinemaApproach } from '../src/world/cinema-approach.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCinemaLandmarkGeometry } from '../src/world/cinema-landmark-geometry.mjs';

test('cinema landmark is a bounded, colored high-detail instancing mesh', () => {
  const geometry = createCinemaLandmarkGeometry(THREE);
  const positions = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color');
  assert.ok(positions.count > 4_000, `expected detailed facade geometry, got ${positions.count} vertices`);
  assert.equal(colors.count, positions.count);
  assert.ok(geometry.index.count > 6_000);
  assert.ok(geometry.boundingBox.min.x >= -0.57 && geometry.boundingBox.max.x <= 0.57);
  assert.ok(geometry.boundingBox.min.y >= 0 && geometry.boundingBox.max.y <= 1);
  assert.ok(geometry.boundingBox.min.z >= -0.57 && geometry.boundingBox.max.z <= 0.57);
  assert.ok(geometry.boundingSphere.radius < 1);
  geometry.dispose();
});

test('cinema landmark geometry requires the renderer geometry API', () => {
  assert.throws(() => createCinemaLandmarkGeometry(null), TypeError);
  assert.throws(() => createCinemaLandmarkGeometry({}), TypeError);
});

test('Sunset Cinema connects the crossing to the entrance with a clear five metre walk', () => {
  const cinema = LANDMARKS.find(site => site.name === 'Sunset Cinema');
  const { features, surface } = planCinemaApproach(ROAD_EDGES, cinema);
  const [route] = surface.pathRoutes;
  const [start, hub, door] = route.points;
  assert.deepEqual(door, [cinema.center[0], cinema.center[1] - cinema.depth / 2]);
  assert.equal(route.width, 5);
  assert.ok(Math.hypot(hub[0]-start[0], hub[1]-start[1]) > 70);
  for (const index of [0,1]) {
    const [x,z] = route.points[index], [endX,endZ] = route.points[index+1];
    const length = Math.hypot(endX-x,endZ-z);
    for (let i = 0; i <= Math.ceil(length*2); i++) {
      const t = Math.min(1, i/(2*length));
      const px = x + t*(endX-x), pz = z + t*(endZ-z);
      for (const f of features) {
        const a = px-f.position.x, b = pz-f.position.z;
        const c = Math.cos(f.rotation), s = Math.sin(f.rotation);
        const dx = Math.max(0, Math.abs(a*c-b*s)-f.width/2);
        const dz = Math.max(0, Math.abs(a*s+b*c)-f.depth/2);
        assert.ok(Math.hypot(dx,dz) >= route.width/2, f.id);
      }
    }
  }
});

test('sloped cinema site has a buried foundation without moving the roof', () => {
  const sloped = createCinemaLandmarkGeometry(THREE, { skirt: .05 });
  const flat = createCinemaLandmarkGeometry(THREE);
  assert.ok(Math.abs(sloped.boundingBox.min.y + .05) < 1e-6);
  assert.equal(sloped.boundingBox.max.y, flat.boundingBox.max.y);
  flat.dispose();
  sloped.dispose();
});
