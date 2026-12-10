import test from 'node:test';
import assert from 'node:assert/strict';
import { assessUrbanA13GapProgramEvidence } from '../scripts/a13-gap-program-evidence.mjs';
import { buildUrbanA13AuditMask } from '../src/world/urban-a13-audit-mask.mjs';

const rectangle = (minX, minZ, maxX, maxZ) => [
  [minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ],
];

test('only oversized components with local paths, multiple planting layers, and amenities receive design evidence', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 55, 20) }, {
    blockingLayers: [[rectangle(20, 0, 35, 20)]],
  });
  const result = assessUrbanA13GapProgramEvidence(raster, {
    pathSegments: [{ a: [0, 10.5], b: [20, 10.5], width: 1.5 }],
    plantingFeatures: [
      { kind: 'landscapeBed', footprint: rectangle(3, 3, 4, 4) },
      { kind: 'landscapeBed', footprint: rectangle(6, 3, 7, 4) },
      { kind: 'flowerCluster', footprint: rectangle(8, 6, 9, 7) },
      { kind: 'flowerCluster', footprint: rectangle(11, 6, 12, 7) },
    ],
    amenityFeatures: [{ kind: 'bench', position: [5, 8] }],
  });

  assert.equal(result.componentCountOverThreshold, 2);
  assert.equal(result.programmedComponentCount, 1);
  assert.equal(result.unprogrammedComponentCount, 1);
  assert.equal(result.componentsOverThreshold[0].status, 'locally-programmed-evidence');
  assert.deepEqual(result.componentsOverThreshold[0].evidence.plantingLayersNear, ['bed', 'groundcover']);
  assert.equal(result.componentsOverThreshold[1].status, 'unprogrammed');
  assert.deepEqual(result.componentsOverThreshold[1].missingEvidence,
    ['connected-path', 'layered-planting', 'public-amenity']);
  assert.equal(result.largestUnprogrammedGapM2, 400);
  assert.equal(result.visualReviewRequired, true);
});

test('a single planting layer does not certify a component as locally programmed', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 20, 20) });
  const result = assessUrbanA13GapProgramEvidence(raster, {
    pathSegments: [{ a: [0, 10], b: [20, 10], width: 1.5 }],
    plantingFeatures: [
      { kind: 'landscapeBed', footprint: rectangle(3, 3, 4, 4) },
      { kind: 'landscapeBed', footprint: rectangle(6, 3, 7, 4) },
    ],
    amenityFeatures: [{ kind: 'bench', position: [5, 8] }],
  });
  assert.equal(result.largestUnprogrammedGapM2, 400);
  assert.deepEqual(result.componentsOverThreshold[0].missingEvidence, ['layered-planting']);
});

test('a long open component is not programmed by paths and planting concentrated at one end', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 100, 20) });
  const result = assessUrbanA13GapProgramEvidence(raster, {
    pathSegments: [{ a: [0, 10], b: [12, 10], width: 1.5 }],
    plantingFeatures: [
      { kind: 'landscapeBed', footprint: rectangle(3, 3, 4, 4) },
      { kind: 'landscapeBed', footprint: rectangle(6, 3, 7, 4) },
      { kind: 'flowerCluster', footprint: rectangle(8, 6, 9, 7) },
      { kind: 'flowerCluster', footprint: rectangle(11, 6, 12, 7) },
    ],
    amenityFeatures: [{ kind: 'bench', position: [5, 8] }],
  });

  assert.equal(result.componentsOverThreshold[0].status, 'unprogrammed');
  assert.deepEqual(result.componentsOverThreshold[0].missingEvidence,
    ['connected-path-distribution', 'layered-planting-distribution']);
  assert.ok(result.componentsOverThreshold[0].evidence.pathCoverageRatio < .25);
  assert.ok(result.componentsOverThreshold[0].evidence.layeredPlantingCoverageRatio < .25);
});
