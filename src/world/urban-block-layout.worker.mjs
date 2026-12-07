import { extractUrbanBlockFaces, selectFurnishedEmptyBlockFaces } from './urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import { planPortYardDetails } from './port-yard-details.mjs';
import { planUrbanPublicSurfaceTiles } from './urban-public-surface.mjs';

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index], b = polygon[previous];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

self.addEventListener('message', ({ data }) => {
  try {
    const courtyardCenters = Array.isArray(data?.courtyardCenters) ? data.courtyardCenters : [];
    const originalFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
    const designedFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
    const authoredCourtyardFaceIds = designedFaces.filter(face => courtyardCenters.some(center =>
      pointInPolygon(center, face.polygon))).map(face => face.id);
    const urbanBlockFurnishingPlan = planUrbanBlockFurnishings(designedFaces, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      excludedFaceIds: authoredCourtyardFaceIds,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 32,
      residualAreaPerFeature: 360,
    });
    const urbanBlockFaces = selectFurnishedEmptyBlockFaces(originalFaces, designedFaces, urbanBlockFurnishingPlan);
    const authoredFaceSet = new Set(authoredCourtyardFaceIds);
    const pavedUses = new Set(['forecourt', 'ground-hardscape', 'civic', 'service']);
    const urbanPublicSurfacePlans = urbanBlockFaces
      .filter(face => !authoredFaceSet.has(face.id) && pavedUses.has(face.use))
      .map(face => ({ use: face.use, tiles: planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS }) }));
    const portYardDetailPlan = planPortYardDetails(urbanBlockFaces, {
      parcels: BUILDING_PARCELS,
      groundHeightAt: worldElevation,
    });
    self.postMessage({ urbanBlockFaces, urbanBlockFurnishingPlan, authoredCourtyardFaceIds,
      urbanPublicSurfacePlans, portYardDetailPlan });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
});
