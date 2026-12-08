import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from '../src/world/urban-a13-layout.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from '../src/world/urban-public-surface.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';

const CELL_SIZE_M = Number(process.argv[2] ?? 1);
if (!Number.isFinite(CELL_SIZE_M) || CELL_SIZE_M <= 0 || CELL_SIZE_M > 5) {
  throw new RangeError('Raster cell size must be greater than 0 and at most 5 meters');
}

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function rectangle(center, width, depth, rotation = 0) {
  return rotatedFootprintCorners(center[0], center[1], width, depth, rotation)
    .map(({ x, z }) => [x, z]);
}

function roadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= Number.EPSILON) return rectangle(a, width, width);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function polygonBounds(polygon) {
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

function parcelFootprint(parcel) {
  const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
  return rotatedFootprintCorners(center[0], center[1], parcel.width ?? parcel.w,
    parcel.depth ?? parcel.d, parcel.rotation ?? 0).map(({ x, z }) => [x, z]);
}

function gridMask(face, blockingLayers, includeAscii = false) {
  const bounds = polygonBounds(face.polygon);
  const columns = Math.ceil((bounds.maxX - bounds.minX) / CELL_SIZE_M);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / CELL_SIZE_M);
  const open = new Uint8Array(columns * rows);
  const labels = new Uint8Array(columns * rows);
  const indexAt = (column, row) => row * columns + column;
  const pointAt = (column, row) => [bounds.minX + (column + .5) * CELL_SIZE_M,
    bounds.minZ + (row + .5) * CELL_SIZE_M];
  let residualCells = 0;
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    if (!pointInPolygon(pointAt(column, row), face.polygon)) continue;
    open[indexAt(column, row)] = 1;
    labels[indexAt(column, row)] = 1;
    residualCells += 1;
  }
  for (const [layerIndex, blockingPolygons] of blockingLayers.entries()) for (const polygon of blockingPolygons) {
    const polygonBox = polygonBounds(polygon);
    if (!boundsOverlap(bounds, polygonBox)) continue;
    const minColumn = Math.max(0, Math.floor((polygonBox.minX - bounds.minX) / CELL_SIZE_M));
    const maxColumn = Math.min(columns - 1, Math.floor((polygonBox.maxX - bounds.minX) / CELL_SIZE_M));
    const minRow = Math.max(0, Math.floor((polygonBox.minZ - bounds.minZ) / CELL_SIZE_M));
    const maxRow = Math.min(rows - 1, Math.floor((polygonBox.maxZ - bounds.minZ) / CELL_SIZE_M));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      const index = indexAt(column, row);
      if (open[index] && pointInPolygon(pointAt(column, row), polygon)) {
        open[index] = 0;
        labels[index] = blockingLayers.length === 1 ? 2 : layerIndex === 0 ? 0 : layerIndex + 1;
      }
    }
  }
  let largestGapCells = 0, componentCount = 0, largestGapBounds = null, unprogrammedCells = 0;
  const largeGapComponents = [];
  for (const value of open) if (value) unprogrammedCells += 1;
  let ascii = null;
  if (includeAscii) {
    const sampleWidth = Math.ceil(columns / 5), sampleHeight = Math.ceil(rows / 5), lines = [];
    for (let row = 0; row < sampleHeight; row += 1) {
      let line = '';
      for (let column = 0; column < sampleWidth; column += 1) {
        const observed = new Set();
        for (let dy = 0; dy < 5 && row * 5 + dy < rows; dy += 1) {
          for (let dx = 0; dx < 5 && column * 5 + dx < columns; dx += 1) {
            observed.add(labels[indexAt(column * 5 + dx, row * 5 + dy)]);
          }
        }
        line += blockingLayers.length === 1
          ? observed.has(2) ? 'P' : observed.has(1) ? '.' : '#'
          : observed.has(1) ? '.' : observed.has(2) ? 'P' : observed.has(3) ? 'B' : '#';
      }
      lines.push(line);
    }
    ascii = lines.join('\n');
  }
  const queue = new Int32Array(open.length);
  const offsets = [-columns, -1, 1, columns];
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start]) continue;
    componentCount += 1;
    let head = 0, tail = 0;
    queue[tail++] = start;
    open[start] = 0;
    let minColumn = columns, maxColumn = 0, minRow = rows, maxRow = 0;
    while (head < tail) {
      const current = queue[head++];
      const row = Math.floor(current / columns), column = current - row * columns;
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      for (const offset of offsets) {
        const next = current + offset;
        if (next < 0 || next >= open.length || !open[next]) continue;
        const nextRow = Math.floor(next / columns), nextColumn = next - nextRow * columns;
        if (Math.abs(nextRow - row) + Math.abs(nextColumn - column) !== 1) continue;
        open[next] = 0;
        queue[tail++] = next;
      }
    }
    const gapBounds = {
        minX: +(bounds.minX + minColumn * CELL_SIZE_M).toFixed(1),
        maxX: +(bounds.minX + (maxColumn + 1) * CELL_SIZE_M).toFixed(1),
        minZ: +(bounds.minZ + minRow * CELL_SIZE_M).toFixed(1),
        maxZ: +(bounds.minZ + (maxRow + 1) * CELL_SIZE_M).toFixed(1),
    };
    if (tail * CELL_SIZE_M ** 2 > 100) largeGapComponents.push({
      areaM2: +(tail * CELL_SIZE_M ** 2).toFixed(1),
      bounds: gapBounds,
    });
    if (tail > largestGapCells) {
      largestGapCells = tail;
      largestGapBounds = gapBounds;
    }
  }
  return {
    rasterFaceAreaM2: +(residualCells * CELL_SIZE_M ** 2).toFixed(1),
    unprogrammedTurfAreaM2: +(unprogrammedCells * CELL_SIZE_M ** 2).toFixed(1),
    largestUnprogrammedGapM2: +(largestGapCells * CELL_SIZE_M ** 2).toFixed(1),
    largestGapBounds,
    largeGapCount: largeGapComponents.length,
    largeGapComponents: largeGapComponents.sort((a, b) => b.areaM2 - a.areaM2).slice(0, 12),
    connectedGapCount: componentCount,
    ...(includeAscii ? { ascii } : {}),
  };
}

const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const targetIds = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
const targetFaces = faces.filter(face => targetIds.has(face.id));
const a13 = planUrbanA13AccessPaths(targetFaces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
});
const features = planUrbanBlockFurnishings(faces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
  pathPlansByFace: a13.pathPlansByFace,
  reservedFeaturesByFace: a13.reservedFeaturesByFace,
});

const results = targetFaces.map(face => {
  const faceBounds = polygonBounds(face.polygon);
  const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcelFootprint)
    .filter(polygon => boundsOverlap(faceBounds, polygonBounds(polygon)));
  const faceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const plantedSurfaces = faceFeatures.filter(feature => ['landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature.kind))
    .map(feature => feature.footprint);
  const pathSurfaces = a13.pathPlansByFace.get(face.id)?.quads ?? [];
  const roadSurfaces = face.boundarySegments.flatMap(segment => segment.roads.map(road => roadCorridor(
    segment.a, segment.b, (road.pavedWidthM ?? 7.6) + (road.sidewalk ? 5 : 0))));
  const networkDiagnosticPlan = planUrbanPublicAccessPaths(face, {
    parcels: BUILDING_PARCELS,
    interiorSpacing: face.regionId === 'neon-mile'
      ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
    interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    includeNetworkDiagnostics: true,
  });
  const componentDiagnostic = networkDiagnosticPlan.networkComponents ?? [];
  const pathOnly = gridMask(face, [pathSurfaces], process.argv[3] === 'ascii');
  return {
    id: face.id,
    region: face.regionId,
    program: face.program,
    residualAreaM2: Math.round(face.area - (face.parcelFootprintAreaM2 ?? 0)),
    plantedBeds: plantedSurfaces.length,
    pathQuads: pathSurfaces.length,
    networkComponentCount: componentDiagnostic.length,
    anchoredNetworkComponents: componentDiagnostic.filter(component => component.anchors.length > 0).length,
    networkComponentsOver1000m2: componentDiagnostic.filter(component => {
      const { minX, maxX, minZ, maxZ } = component.bounds;
      return (maxX - minX) * (maxZ - minZ) > 1_000;
    }).length,
    networkComponents: componentDiagnostic.map(component => ({
      nodes: component.nodeCount,
      bounds: component.bounds,
      anchorCount: component.anchors.length,
    })),
    faceBounds,
    pathBounds: pathSurfaces.length ? polygonBounds(pathSurfaces.flat()) : null,
    pathOnlyLargestGapM2: pathOnly.largestUnprogrammedGapM2,
    pathOnlyAscii: pathOnly.ascii,
    ...gridMask(face, [parcels, pathSurfaces, plantedSurfaces, roadSurfaces], process.argv[3] === 'ascii'),
  };
});

if (process.argv[3] === 'ascii') {
  for (const result of results.filter(item => item.id === (process.argv[4] ?? 'urban-block-b3987242')))
    console.log(`\n${result.region} ${result.id} path-only (${result.pathOnlyLargestGapM2} m² largest):\n${result.pathOnlyAscii}`
      + `\n\n${result.region} ${result.id} after beds and buildings (${result.largestUnprogrammedGapM2} m² largest):\n${result.ascii}`);
  process.exit(0);
}

const meets100m2GapLimit = results.every(result => result.largestUnprogrammedGapM2 <= 100);
console.log(JSON.stringify({
  cellSizeM: CELL_SIZE_M,
  connectivity: '4-neighbor; edge-connected open area',
  faceCount: results.length,
  plannerMs: +a13.pathPlanningMs.toFixed(1),
  bedReservationMs: +a13.bedReservationMs.toFixed(1),
  results,
  meets100m2GapLimit,
}, null, 2));
if (!meets100m2GapLimit) process.exitCode = 1;
