import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from '../src/world/urban-public-surface.mjs';

const CELL = 1;

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function bounds(polygon) {
  return {
    minX: Math.min(...polygon.map(point => point[0])), maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])), maxZ: Math.max(...polygon.map(point => point[1])),
  };
}

function parcelFootprint(parcel) {
  const cosine = Math.cos(parcel.rotation ?? 0), sine = Math.sin(parcel.rotation ?? 0);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * parcel.width / 2, z = sz * parcel.depth / 2;
    return [parcel.center[0] + cosine * x + sine * z,
      parcel.center[1] - sine * x + cosine * z];
  });
}

function featureFootprint(feature, padding = .85) {
  const width = feature.width + padding, depth = feature.depth + padding;
  const cosine = Math.cos(feature.rotation), sine = Math.sin(feature.rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [feature.position.x + cosine * x + sine * z,
      feature.position.z - sine * x + cosine * z];
  });
}

function roadAndSidewalkFootprint(segment) {
  const width = Math.max(...segment.roads.map(road => Number.isFinite(road.pavedWidthM) ? road.pavedWidthM : 7.6)
    .map((pavedWidth, index) => pavedWidth + (segment.roads[index]?.sidewalk ? 5 : 0)));
  const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
  const length = Math.hypot(dx, dz) || 1;
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[segment.a[0] + nx, segment.a[1] + nz], [segment.b[0] + nx, segment.b[1] + nz],
    [segment.b[0] - nx, segment.b[1] - nz], [segment.a[0] - nx, segment.a[1] - nz]];
}

function rasterAudit(face, paths, features) {
  const xs = face.polygon.map(point => point[0]), zs = face.polygon.map(point => point[1]);
  const minX = Math.floor(Math.min(...xs) / CELL) * CELL, maxX = Math.ceil(Math.max(...xs) / CELL) * CELL;
  const minZ = Math.floor(Math.min(...zs) / CELL) * CELL, maxZ = Math.ceil(Math.max(...zs) / CELL) * CELL;
  const columns = Math.ceil((maxX - minX) / CELL), rows = Math.ceil((maxZ - minZ) / CELL);
  const occupied = new Uint8Array(columns * rows), inside = new Uint8Array(columns * rows);
  const markPolygon = polygon => {
    const box = bounds(polygon);
    const minColumn = Math.max(0, Math.floor((box.minX - minX) / CELL));
    const maxColumn = Math.min(columns - 1, Math.floor((box.maxX - minX) / CELL));
    const minRow = Math.max(0, Math.floor((box.minZ - minZ) / CELL));
    const maxRow = Math.min(rows - 1, Math.floor((box.maxZ - minZ) / CELL));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      const index = row * columns + column;
      const point = [minX + (column + .5) * CELL, minZ + (row + .5) * CELL];
      if (pointInPolygon(point, polygon)) occupied[index] = 1;
    }
  };
  const markTreeCanopy = feature => {
    const radius = feature.height * .56 * 1.1;
    const minColumn = Math.max(0, Math.floor((feature.position.x - radius - minX) / CELL));
    const maxColumn = Math.min(columns - 1, Math.floor((feature.position.x + radius - minX) / CELL));
    const minRow = Math.max(0, Math.floor((feature.position.z - radius - minZ) / CELL));
    const maxRow = Math.min(rows - 1, Math.floor((feature.position.z + radius - minZ) / CELL));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      const x = minX + (column + .5) * CELL, z = minZ + (row + .5) * CELL;
      if (Math.hypot(x - feature.position.x, z - feature.position.z) <= radius) occupied[row * columns + column] = 1;
    }
  };
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const index = row * columns + column;
    inside[index] = pointInPolygon([minX + (column + .5) * CELL, minZ + (row + .5) * CELL], face.polygon) ? 1 : 0;
  }
  const faceBounds = { minX, maxX, minZ, maxZ };
  for (const parcel of BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)) {
    const polygon = parcelFootprint(parcel), box = bounds(polygon);
    if (box.maxX >= faceBounds.minX && box.minX <= faceBounds.maxX
        && box.maxZ >= faceBounds.minZ && box.minZ <= faceBounds.maxZ) markPolygon(polygon);
  }
  for (const segment of face.boundarySegments) if (segment.roads?.length) markPolygon(roadAndSidewalkFootprint(segment));
  for (const quad of paths.quads) markPolygon(quad);
  for (const feature of features) {
    if (feature.kind === 'tree') markTreeCanopy(feature);
    else if (['landscapeBed', 'raisedBed', 'gardenIsland', 'fountain', 'sculpture', 'flowerCluster'].includes(feature.kind)) {
      markPolygon(feature.footprint);
    }
  }

  const visited = new Uint8Array(columns * rows), neighbors = [
    [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1],
  ];
  let largest = 0, openCells = 0, largestBounds = null, largestMask = null;
  for (let start = 0; start < inside.length; start += 1) {
    if (!inside[start] || occupied[start] || visited[start]) continue;
    const queue = [start], componentBounds = { minColumn: columns, maxColumn: -1, minRow: rows, maxRow: -1 };
    visited[start] = 1;
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head], column = index % columns, row = Math.floor(index / columns);
      componentBounds.minColumn = Math.min(componentBounds.minColumn, column);
      componentBounds.maxColumn = Math.max(componentBounds.maxColumn, column);
      componentBounds.minRow = Math.min(componentBounds.minRow, row);
      componentBounds.maxRow = Math.max(componentBounds.maxRow, row);
      for (const [dx, dz] of neighbors) {
        const nextColumn = column + dx, nextRow = row + dz;
        if (nextColumn < 0 || nextColumn >= columns || nextRow < 0 || nextRow >= rows) continue;
        const next = nextRow * columns + nextColumn;
        if (!inside[next] || occupied[next] || visited[next]) continue;
        visited[next] = 1;
        queue.push(next);
      }
    }
    openCells += queue.length;
    if (queue.length > largest) {
      largest = queue.length;
      largestMask = new Uint8Array(columns * rows);
      for (const index of queue) largestMask[index] = 1;
      largestBounds = {
        minX: minX + componentBounds.minColumn * CELL,
        maxX: minX + (componentBounds.maxColumn + 1) * CELL,
        minZ: minZ + componentBounds.minRow * CELL,
        maxZ: minZ + (componentBounds.maxRow + 1) * CELL,
      };
    }
  }
  const largestRuns = [];
  if (largestMask) for (let row = 0; row < rows; row += 1) {
    let start = -1;
    for (let column = 0; column <= columns; column += 1) {
      const active = column < columns && largestMask[row * columns + column] === 1;
      if (active && start < 0) start = column;
      if (!active && start >= 0) {
        largestRuns.push({ row, start, end: column });
        start = -1;
      }
    }
  }
  const pathBounds = paths.quads.length ? bounds(paths.quads.flat()) : null;
  return { largestOpenPatchM2: +(largest * CELL * CELL).toFixed(1), openTurfAreaM2: +(openCells * CELL * CELL).toFixed(1), largestBounds, largestRuns, pathBounds, minX, minZ };
}

function faceSvg(face, paths, features, audit, offsetX, offsetY, panelSize = 520) {
  const faceBounds = bounds(face.polygon);
  const scale = Math.min((panelSize - 36) / (faceBounds.maxX - faceBounds.minX),
    (panelSize - 64) / (faceBounds.maxZ - faceBounds.minZ));
  const project = ([x, z]) => [offsetX + 18 + (x - faceBounds.minX) * scale,
    offsetY + 42 + (faceBounds.maxZ - z) * scale];
  const points = polygon => polygon.map(point => project(point).join(',')).join(' ');
  const body = [`<polygon points="${points(face.polygon)}" fill="#66795a" stroke="#d7d0bb" stroke-width="2"/>`];
  for (const segment of face.boundarySegments) if (segment.roads?.length) {
    body.push(`<polygon points="${points(roadAndSidewalkFootprint(segment))}" fill="#3c4344"/>`);
  }
  for (const parcel of BUILDING_PARCELS.filter(item => item.hub === face.regionId)) {
    const footprint = parcelFootprint(parcel);
    const box = bounds(footprint);
    if (box.maxX < faceBounds.minX || box.minX > faceBounds.maxX || box.maxZ < faceBounds.minZ || box.minZ > faceBounds.maxZ) continue;
    body.push(`<polygon points="${points(footprint)}" fill="#58493f" stroke="#362f2a" stroke-width=".7"/>`);
  }
  for (const run of audit.largestRuns) {
    const topLeft = project([audit.minX + run.start * CELL, audit.minZ + (run.row + 1) * CELL]);
    const bottomRight = project([audit.minX + run.end * CELL, audit.minZ + run.row * CELL]);
    body.push(`<rect x="${topLeft[0]}" y="${topLeft[1]}" width="${bottomRight[0] - topLeft[0]}" height="${bottomRight[1] - topLeft[1]}" fill="#ee3c93" fill-opacity=".52"/>`);
  }
  for (const quad of paths.quads) body.push(`<polygon points="${points(quad)}" fill="#ded7c6"/>`);
  for (const feature of features) {
    const color = feature.kind === 'landscapeBed' ? '#a3b74a'
      : feature.kind === 'tree' ? '#1f492b' : '#e3c171';
    const center = project([feature.position.x, feature.position.z]);
    const radius = feature.kind === 'tree' ? Math.max(1.5, feature.width * scale * .28) : 1.6;
    body.push(`<circle cx="${center[0]}" cy="${center[1]}" r="${radius}" fill="${color}"/>`);
  }
  body.unshift(`<text x="${offsetX + 16}" y="${offsetY + 24}" fill="#fff" font-size="15" font-family="sans-serif">${face.id} · largest unprogrammed turf ${audit.largestOpenPatchM2.toLocaleString()} m²</text>`);
  return body.join('\n');
}

const targetIds = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true })
  .filter(face => targetIds.has(face.id));
const pathPlansByFace = new Map(faces.map(face => [face.id,
  planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
const commonOptions = {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
};
const preliminaryFeatures = planUrbanBlockFurnishings(faces, { ...commonOptions, pathPlansByFace });
for (const face of faces) {
  const faceFeatures = preliminaryFeatures.filter(feature => feature.id.startsWith(`${face.id}:`));
  pathPlansByFace.set(face.id, planUrbanPublicAccessPaths(face, {
    parcels: BUILDING_PARCELS,
    interiorSpacing: face.regionId === 'neon-mile'
      ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
    interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    obstacles: faceFeatures.filter(feature => feature.blocksMovement !== false)
      .map(feature => featureFootprint(feature)),
    includeNetworkDiagnostics: true,
  }));
}
const features = planUrbanBlockFurnishings(faces, { ...commonOptions, pathPlansByFace });
const result = faces.map(face => {
  const faceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const audit = rasterAudit(face, pathPlansByFace.get(face.id), faceFeatures);
  return {
    id: face.id,
    ...audit,
    beds: faceFeatures.filter(feature => feature.kind === 'landscapeBed').length,
    trees: faceFeatures.filter(feature => feature.kind === 'tree').length,
    flowerClusters: faceFeatures.filter(feature => feature.kind === 'flowerCluster').length,
    landscapeCells: pathPlansByFace.get(face.id).landscapeSites.length,
    pathSegments: pathPlansByFace.get(face.id).networkSegments.length,
    pathQuads: pathPlansByFace.get(face.id).quads.length,
    _audit: audit,
  };
});
for (const item of result) delete item._audit;
console.log(JSON.stringify(result.map(({ largestRuns, minX: _minX, minZ: _minZ, ...item }) => item), null, 2));
const mapPath = process.argv[2];
if (mapPath) {
  const panels = faces.map((face, index) => faceSvg(face, pathPlansByFace.get(face.id),
    features.filter(feature => feature.id.startsWith(`${face.id}:`)), result[index],
    index % 2 * 560, Math.floor(index / 2) * 560));
  await writeFile(mapPath, `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="1120" viewBox="0 0 1120 1120">${panels.join('\n')}</svg>`);
}
import { writeFile } from 'node:fs/promises';
