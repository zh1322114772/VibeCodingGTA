const MAX_RASTER_CELLS = 1_000_000;
const MAX_FEATURES_PER_FACE = 96;
const MAX_OBSTACLES = 4_096;
const BED = Object.freeze({ width: 2, depth: 1.8, height: .4 });
const FLOWER = Object.freeze({ width: 1.884, depth: 1.616, height: .82 });
const EPSILON = 1e-8;
const MAX_CANDIDATE_CLUSTERS = 512;
const MAX_PLANTING_SITES = 256;
const MAX_SITE_PROBES = 2_048;
const MAX_COMPONENT_SAMPLES = 512;
const CANDIDATE_ORIENTATIONS = 8;
const PLANTING_EVIDENCE_DISTANCE_M = 10;
const MIN_BED_CLEARANCE_M = 1.4;
const MIN_CLUSTER_SITE_DISTANCE_M = 3.4;

function hashString(value) {
  let hash = 2166136261;
  for (const character of String(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return hash || 1;
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 0x100000000;
  };
}

function polygon(center, width, depth, rotation) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center.x + cosine * x + sine * z, center.z - sine * x + cosine * z];
  });
}

function polygonBounds(points) {
  return points.reduce((bounds, [x, z]) => ({
    minX: Math.min(bounds.minX, x), maxX: Math.max(bounds.maxX, x),
    minZ: Math.min(bounds.minZ, z), maxZ: Math.max(bounds.maxZ, z),
  }), { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity });
}

function boundsOverlap(first, second) {
  return first.minX <= second.maxX && first.maxX >= second.minX
    && first.minZ <= second.maxZ && first.maxZ >= second.minZ;
}

function pointToBoundsDistance(point, bounds) {
  return Math.hypot(Math.max(bounds.minX - point[0], 0, point[0] - bounds.maxX),
    Math.max(bounds.minZ - point[1], 0, point[1] - bounds.maxZ));
}

function pointInPolygon(point, points) {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
    const a = points[previous], b = points[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function pointWithinPolygonDistance(point, points, maximumDistance) {
  if (pointInPolygon(point, points)) return true;
  for (let index = 0; index < points.length; index += 1) {
    if (pointSegmentDistance(point, points[index], points[(index + 1) % points.length]) <= maximumDistance) return true;
  }
  return false;
}

function featurePolygon(feature) {
  if (Array.isArray(feature) && feature.length >= 3) return feature;
  if (Array.isArray(feature?.footprint) && feature.footprint.length >= 3) return feature.footprint;
  const x = feature?.position?.x, z = feature?.position?.z;
  if (![x, z, feature?.width, feature?.depth, feature?.rotation ?? 0].every(Number.isFinite)) return null;
  return polygon({ x, z }, feature.width, feature.depth, feature.rotation ?? 0);
}

function polygonsOverlap(first, second) {
  for (const points of [first, second]) for (let edge = 0; edge < points.length; edge += 1) {
    const a = points[edge], b = points[(edge + 1) % points.length];
    const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
    let firstMin = Infinity, firstMax = -Infinity, secondMin = Infinity, secondMax = -Infinity;
    for (const [x, z] of first) { const value = x * axisX + z * axisZ; firstMin = Math.min(firstMin, value); firstMax = Math.max(firstMax, value); }
    for (const [x, z] of second) { const value = x * axisX + z * axisZ; secondMin = Math.min(secondMin, value); secondMax = Math.max(secondMax, value); }
    if (firstMax <= secondMin + EPSILON || secondMax <= firstMin + EPSILON) return false;
  }
  return true;
}

function polygonDistance(first, second) {
  if (polygonsOverlap(first, second)) return 0;
  let minimum = Infinity;
  for (let index = 0; index < first.length; index += 1) {
    const a = first[index], b = first[(index + 1) % first.length];
    for (const point of second) minimum = Math.min(minimum, pointSegmentDistance(point, a, b));
  }
  for (let index = 0; index < second.length; index += 1) {
    const a = second[index], b = second[(index + 1) % second.length];
    for (const point of first) minimum = Math.min(minimum, pointSegmentDistance(point, a, b));
  }
  return minimum;
}

function polygonIntersectsCell(points, minX, minZ, maxX, maxZ) {
  // Cell axes are already covered by the caller's tight polygon bounds. Only
  // polygon edge normals remain necessary for SAT; evaluating those directly
  // avoids allocating four cell-corner arrays for every candidate cell.
  for (let edge = 0; edge < points.length; edge += 1) {
    const a = points[edge], b = points[(edge + 1) % points.length];
    const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
    let firstMin = Infinity, firstMax = -Infinity;
    for (const [x, z] of points) {
      const value = x * axisX + z * axisZ;
      firstMin = Math.min(firstMin, value); firstMax = Math.max(firstMax, value);
    }
    const corner0 = minX * axisX + minZ * axisZ;
    const corner1 = maxX * axisX + minZ * axisZ;
    const corner2 = maxX * axisX + maxZ * axisZ;
    const corner3 = minX * axisX + maxZ * axisZ;
    const secondMin = Math.min(corner0, corner1, corner2, corner3);
    const secondMax = Math.max(corner0, corner1, corner2, corner3);
    if (firstMax <= secondMin + EPSILON || secondMax <= firstMin + EPSILON) return false;
  }
  return true;
}

function labelComponents(raster) {
  const { open, columns, rows } = raster;
  const labels = new Int32Array(open.length); labels.fill(-1);
  const queue = new Int32Array(open.length), components = [];
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || labels[start] >= 0) continue;
    const id = components.length, cells = [];
    let minColumn = columns, maxColumn = -1, minRow = rows, maxRow = -1;
    let head = 0, tail = 0;
    queue[tail++] = start; labels[start] = id;
    while (head < tail) {
      const index = queue[head++], row = Math.floor(index / columns), column = index % columns;
      cells.push(index);
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      // Keep the same BFS order as assessUrbanA13GapProgramEvidence so its
      // bounded area samples and this planner's marginal scores are identical.
      const neighbors = [row ? index - columns : -1, column ? index - 1 : -1,
        column + 1 < columns ? index + 1 : -1, row + 1 < rows ? index + columns : -1];
      for (const next of neighbors) if (next >= 0 && open[next] && labels[next] < 0) {
        labels[next] = id; queue[tail++] = next;
      }
    }
    components.push({ id, cells, areaM2: cells.length * raster.cellSizeM ** 2,
      bounds: {
        minX: raster.bounds.minX + minColumn * raster.cellSizeM,
        maxX: raster.bounds.minX + (maxColumn + 1) * raster.cellSizeM,
        minZ: raster.bounds.minZ + minRow * raster.cellSizeM,
        maxZ: raster.bounds.minZ + (maxRow + 1) * raster.cellSizeM,
      } });
  }
  return { labels, components };
}

// Every raster cell with positive-area intersection against the full rotated
// footprint must belong to this same 4-neighbor open component.
function footprintFits(points, raster, labels, componentId) {
  const { bounds, cellSizeM, columns, rows } = raster, box = polygonBounds(points);
  const minColumn = Math.floor((box.minX - bounds.minX) / cellSizeM);
  const maxColumn = Math.floor((box.maxX - bounds.minX - EPSILON) / cellSizeM);
  const minRow = Math.floor((box.minZ - bounds.minZ) / cellSizeM);
  const maxRow = Math.floor((box.maxZ - bounds.minZ - EPSILON) / cellSizeM);
  if (minColumn < 0 || minRow < 0 || maxColumn >= columns || maxRow >= rows) return false;
  for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
    const x = bounds.minX + column * cellSizeM, z = bounds.minZ + row * cellSizeM;
    if (polygonIntersectsCell(points, x, z, x + cellSizeM, z + cellSizeM)
        && labels[row * columns + column] !== componentId) return false;
  }
  return true;
}

function plantingSiteForCell(index, rotation, raster, columns) {
  const row = Math.floor(index / columns), column = index % columns;
  const center = { x: raster.bounds.minX + (column + .5) * raster.cellSizeM,
    z: raster.bounds.minZ + (row + .5) * raster.cellSizeM };
  return { center, rotation, bedFootprint: polygon(center, BED.width, BED.depth, rotation),
    flowerFootprint: polygon(center, FLOWER.width, FLOWER.depth, rotation) };
}

function componentSamples(component, raster, columns) {
  const stride = Math.max(1, Math.ceil(component.cells.length / MAX_COMPONENT_SAMPLES));
  const samples = [];
  for (let index = 0; index < component.cells.length; index += stride) {
    const cell = component.cells[index], row = Math.floor(cell / columns), column = cell % columns;
    samples.push([raster.bounds.minX + (column + .5) * raster.cellSizeM,
      raster.bounds.minZ + (row + .5) * raster.cellSizeM]);
  }
  return samples;
}

function plantingLayers(features) {
  const layers = { bed: [], groundcover: [], canopy: [] };
  for (const feature of features) {
    const layer = feature?.kind === 'flowerCluster' ? 'groundcover'
      : feature?.kind === 'tree' ? 'canopy'
      : ['landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature?.kind) ? 'bed' : null;
    const footprint = featurePolygon(feature);
    if (layer && footprint) layers[layer].push({ polygon: footprint, bounds: polygonBounds(footprint) });
  }
  return layers;
}

function candidateLayerCounts(candidate, samples) {
  const bedCounts = new Uint8Array(samples.length), flowerCounts = new Uint8Array(samples.length);
  for (const bed of candidate.beds) {
    const cosine = Math.cos(bed.rotation), sine = Math.sin(bed.rotation);
    for (let index = 0; index < samples.length; index += 1) {
      const dx = samples[index][0] - bed.center.x, dz = samples[index][1] - bed.center.z;
      const localX = cosine * dx - sine * dz, localZ = sine * dx + cosine * dz;
      if (Math.hypot(Math.max(Math.abs(localX) - BED.width / 2, 0),
        Math.max(Math.abs(localZ) - BED.depth / 2, 0)) <= PLANTING_EVIDENCE_DISTANCE_M) bedCounts[index] += 1;
      if (Math.hypot(Math.max(Math.abs(localX) - FLOWER.width / 2, 0),
        Math.max(Math.abs(localZ) - FLOWER.depth / 2, 0)) <= PLANTING_EVIDENCE_DISTANCE_M) flowerCounts[index] += 1;
    }
  }
  return { bedCounts, flowerCounts, canopyCounts: new Uint8Array(samples.length) };
}

function isLayered({ bed, groundcover, canopy }) {
  return Number(bed >= 2) + Number(groundcover >= 2) + Number(canopy >= 2) >= 2;
}

function candidateFitsClearance(candidate, selectedBeds) {
  return candidate.beds.every(bed => selectedBeds.every(previous => {
    return polygonDistance(bed.bedFootprint, previous) >= MIN_BED_CLEARANCE_M;
  }));
}

function blockedCellsForFootprints(component, raster, labels, componentId, footprints) {
  const blocked = [];
  for (const footprint of footprints) {
    const box = polygonBounds(footprint);
    const minColumn = Math.max(0, Math.floor((box.minX - raster.bounds.minX) / raster.cellSizeM));
    const maxColumn = Math.min(raster.columns - 1,
      Math.floor((box.maxX - raster.bounds.minX) / raster.cellSizeM));
    const minRow = Math.max(0, Math.floor((box.minZ - raster.bounds.minZ) / raster.cellSizeM));
    const maxRow = Math.min(raster.rows - 1,
      Math.floor((box.maxZ - raster.bounds.minZ) / raster.cellSizeM));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      const cell = row * raster.columns + column;
      if (labels[cell] !== componentId) continue;
      const point = [raster.bounds.minX + (column + .5) * raster.cellSizeM,
        raster.bounds.minZ + (row + .5) * raster.cellSizeM];
      if (pointInPolygon(point, footprint)) blocked.push(cell);
    }
  }
  return [...new Set(blocked)];
}

function connectivityWorkspace(component, labels, columns, rows, localIndexByRasterCell) {
  const neighbors = new Int32Array(component.cells.length * 4); neighbors.fill(-1);
  const directions = [-columns, -1, 1, columns];
  for (let local = 0; local < component.cells.length; local += 1) {
    const cell = component.cells[local];
    localIndexByRasterCell[cell] = local;
  }
  for (let local = 0; local < component.cells.length; local += 1) {
    const cell = component.cells[local], row = Math.floor(cell / columns), column = cell % columns;
    for (let direction = 0; direction < directions.length; direction += 1) {
      const next = cell + directions[direction];
      if (next < 0 || next >= labels.length || labels[next] !== component.id) continue;
      const nextRow = Math.floor(next / columns), nextColumn = next % columns;
      if (Math.abs(nextRow - row) + Math.abs(nextColumn - column) === 1)
        neighbors[local * 4 + direction] = localIndexByRasterCell[next];
    }
  }
  return {
    neighbors,
    blockedMarks: new Uint32Array(component.cells.length),
    visitedMarks: new Uint32Array(component.cells.length),
    queue: new Int32Array(component.cells.length),
    markToken: 0,
    visitToken: 0,
  };
}

function largestConnectedRemainder(component, workspace, selectedBlocked, candidateBlocked) {
  const token = ++workspace.markToken;
  let blockedCount = 0;
  for (const local of selectedBlocked) {
    if (workspace.blockedMarks[local] !== token) {
      workspace.blockedMarks[local] = token;
      blockedCount += 1;
    }
  }
  for (const local of candidateBlocked) {
    if (workspace.blockedMarks[local] !== token) {
      workspace.blockedMarks[local] = token;
      blockedCount += 1;
    }
  }
  const remainingCount = component.cells.length - blockedCount;
  if (remainingCount < component.cells.length * .9) return remainingCount;
  const visitToken = ++workspace.visitToken;
  let largest = 0;
  for (let start = 0; start < component.cells.length; start += 1) {
    if (workspace.blockedMarks[start] === token || workspace.visitedMarks[start] === visitToken) continue;
    let head = 0, tail = 0;
    workspace.queue[tail++] = start;
    workspace.visitedMarks[start] = visitToken;
    while (head < tail) {
      const local = workspace.queue[head++];
      for (let direction = 0; direction < 4; direction += 1) {
        const next = workspace.neighbors[local * 4 + direction];
        if (next >= 0 && workspace.blockedMarks[next] !== token
            && workspace.visitedMarks[next] !== visitToken) {
          workspace.visitedMarks[next] = visitToken;
          workspace.queue[tail++] = next;
        }
      }
    }
    largest = Math.max(largest, tail);
  }
  return largest;
}

function localAxisOrientation(index, labels, componentId, columns, rows) {
  const row = Math.floor(index / columns), column = index % columns;
  let count = 0, sumX = 0, sumZ = 0;
  for (let dz = -5; dz <= 5; dz += 1) for (let dx = -5; dx <= 5; dx += 1) {
    const nx = column + dx, nz = row + dz;
    if ((dx || dz) && dx * dx + dz * dz <= 25 && nx >= 0 && nx < columns && nz >= 0 && nz < rows
        && labels[nz * columns + nx] === componentId) {
      count += 1; sumX += dx; sumZ += dz;
    }
  }
  if (count < 3) return null;
  const meanX = sumX / count, meanZ = sumZ / count;
  let xx = 0, zz = 0, xz = 0;
  for (let dz = -5; dz <= 5; dz += 1) for (let dx = -5; dx <= 5; dx += 1) {
    const nx = column + dx, nz = row + dz;
    if (!(dx || dz) || dx * dx + dz * dz > 25 || nx < 0 || nx >= columns || nz < 0 || nz >= rows
        || labels[nz * columns + nx] !== componentId) continue;
    xx += (dx - meanX) ** 2; zz += (dz - meanZ) ** 2; xz += (dx - meanX) * (dz - meanZ);
  }
  const theta = .5 * Math.atan2(2 * xz, xx - zz);
  return -theta;
}

/**
 * Adds deterministic paired beds and flower clusters across large remaining
 * open components. Every micro-garden pairs two beds at least 3.4 m apart,
 * leaving a 1.4 m clear gap, with a flower cluster in each bed. The raster is
 * the authority for path and obstacle safety;
 * existingHardFeaturePolygons may be polygons, feature records, or footprint
 * arrays. Existing planting features may be passed to score marginal coverage.
 * Options: seed, minimumComponentAreaM2 (80), clusterAreaM2 (80),
 * maxFeaturesPerFace (<=96), district and groundHeightAt.
 */
export function planA13GapPlanting(faceId, raster, {
  existingHardFeaturePolygons = [], existingPlantingFeatures = [], seed = faceId,
  minimumComponentAreaM2 = 80, clusterAreaM2 = 80,
  maxFeaturesPerFace = MAX_FEATURES_PER_FACE, district = 'a13-public-space',
  groundHeightAt = () => 0,
} = {}) {
  if (!raster) return Object.freeze([]);
  const { open, columns, rows, bounds, cellSizeM } = raster;
  const gridWidthM = columns * cellSizeM, gridDepthM = rows * cellSizeM;
  const extentFitsGrid = (min, max, cellCount, gridExtent) => {
    const extent = max - min;
    return extent > 0 && extent <= gridExtent + EPSILON
      && extent > (cellCount - 1) * cellSizeM - EPSILON;
  };
  if (typeof faceId !== 'string' || !faceId || !(open instanceof Uint8Array)
      || !Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1
      || columns * rows !== open.length || open.length > MAX_RASTER_CELLS
      || !bounds || ![bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ, cellSizeM].every(Number.isFinite)
      || cellSizeM <= 0
      || !extentFitsGrid(bounds.minX, bounds.maxX, columns, gridWidthM)
      || !extentFitsGrid(bounds.minZ, bounds.maxZ, rows, gridDepthM)
      || open.some(value => value !== 0 && value !== 1)
      || !Array.isArray(existingHardFeaturePolygons) || existingHardFeaturePolygons.length > MAX_OBSTACLES
      || !Array.isArray(existingPlantingFeatures) || existingPlantingFeatures.length > MAX_OBSTACLES
      || !Number.isFinite(minimumComponentAreaM2) || minimumComponentAreaM2 < 0
      || !Number.isFinite(clusterAreaM2) || clusterAreaM2 < 16
      || !Number.isInteger(maxFeaturesPerFace) || maxFeaturesPerFace < 0 || maxFeaturesPerFace > MAX_FEATURES_PER_FACE
      || typeof groundHeightAt !== 'function') {
    throw new TypeError('A13 gap planting needs a bounded open raster and feature cap');
  }
  if (maxFeaturesPerFace < 2) return Object.freeze([]);
  const obstacles = existingHardFeaturePolygons.map(featurePolygon).filter(Boolean)
    .map(polygon => ({ polygon, bounds: polygonBounds(polygon) }));
  const existingLayers = plantingLayers(existingPlantingFeatures);
  const { labels, components } = labelComponents(raster);
  const localIndexByRasterCell = new Int32Array(open.length);
  const random = randomGenerator(hashString(seed));
  const placed = [];
  let nextClusterId = 0;
  const eligible = components.filter(component => component.areaM2 >= minimumComponentAreaM2)
    .sort((a, b) => b.areaM2 - a.areaM2 || a.id - b.id);
  for (const component of eligible) {
    const componentPlacedBeds = [];
    const connectivity = connectivityWorkspace(component, labels, columns, rows, localIndexByRasterCell);
    const clusterTarget = Math.min(Math.max(1, Math.ceil(component.areaM2 / clusterAreaM2)),
      Math.floor((maxFeaturesPerFace - placed.length) / 4));
    if (!clusterTarget) break;
    const samples = componentSamples(component, raster, columns);
    const existingBounds = { ...component.bounds, minX: component.bounds.minX - PLANTING_EVIDENCE_DISTANCE_M,
      maxX: component.bounds.maxX + PLANTING_EVIDENCE_DISTANCE_M,
      minZ: component.bounds.minZ - PLANTING_EVIDENCE_DISTANCE_M,
      maxZ: component.bounds.maxZ + PLANTING_EVIDENCE_DISTANCE_M };
    const nearbyExistingLayers = Object.fromEntries(Object.entries(existingLayers).map(([layer, features]) =>
      [layer, features.filter(feature => boundsOverlap(feature.bounds, existingBounds))]));
    const existingBedCounts = new Uint16Array(samples.length), existingFlowerCounts = new Uint16Array(samples.length);
    const existingCanopyCounts = new Uint16Array(samples.length);
    for (let index = 0; index < samples.length; index += 1) {
      for (const feature of nearbyExistingLayers.bed)
        if (pointToBoundsDistance(samples[index], feature.bounds) <= PLANTING_EVIDENCE_DISTANCE_M
            && pointWithinPolygonDistance(samples[index], feature.polygon, PLANTING_EVIDENCE_DISTANCE_M))
          existingBedCounts[index] += 1;
      for (const feature of nearbyExistingLayers.groundcover)
        if (pointToBoundsDistance(samples[index], feature.bounds) <= PLANTING_EVIDENCE_DISTANCE_M
            && pointWithinPolygonDistance(samples[index], feature.polygon, PLANTING_EVIDENCE_DISTANCE_M))
          existingFlowerCounts[index] += 1;
      for (const feature of nearbyExistingLayers.canopy)
        if (pointToBoundsDistance(samples[index], feature.bounds) <= PLANTING_EVIDENCE_DISTANCE_M
            && pointWithinPolygonDistance(samples[index], feature.polygon, PLANTING_EVIDENCE_DISTANCE_M))
          existingCanopyCounts[index] += 1;
    }
    const initiallyCovered = samples.reduce((sum, _, index) => sum + Number(isLayered({
      bed: existingBedCounts[index], groundcover: existingFlowerCounts[index], canopy: existingCanopyCounts[index],
    })), 0);
    // Already-supported components don't need extra blockers. Existing beds
    // and flowers remain untouched; existing canopy also counts as a layer.
    if (samples.length && initiallyCovered / samples.length >= .25) continue;
    // Probe up to 2,048 evenly indexed component cells. This preserves narrow
    // safe placements that a coarse world-space lattice can miss.
    const siteProbeStride = Math.max(1, Math.ceil(component.cells.length / MAX_SITE_PROBES));
    const candidateSites = [];
    for (let cellIndex = 0; cellIndex < component.cells.length; cellIndex += siteProbeStride) {
      const cell = component.cells[cellIndex];
      const localAxis = localAxisOrientation(cell, labels, component.id, columns, rows);
      const orientations = [...Array.from({ length: CANDIDATE_ORIENTATIONS }, (_, index) => index * Math.PI / CANDIDATE_ORIENTATIONS),
        ...(Number.isFinite(localAxis) ? [localAxis] : [])];
      const uniqueOrientations = orientations.filter((angle, index) => orientations.findIndex(other =>
        Math.min(Math.abs(angle - other), Math.PI - Math.abs(angle - other)) < .025) === index);
      for (const rotation of uniqueOrientations) {
        const site = plantingSiteForCell(cell, rotation, raster, columns);
        if (!footprintFits(site.bedFootprint, raster, labels, component.id)
            || !footprintFits(site.flowerFootprint, raster, labels, component.id)
            ) continue;
        const bedBounds = polygonBounds(site.bedFootprint), flowerBounds = polygonBounds(site.flowerFootprint);
        if (obstacles.some(obstacle => (boundsOverlap(bedBounds, obstacle.bounds)
            && polygonsOverlap(site.bedFootprint, obstacle.polygon))
            || (boundsOverlap(flowerBounds, obstacle.bounds)
              && polygonsOverlap(site.flowerFootprint, obstacle.polygon)))) continue;
        // Rank every geometrically valid site first. Coverage scoring and
        // blocked-cell extraction are only needed for the small, retained set
        // below; doing them for all probes spends most planner time on sites
        // that are immediately discarded by the candidate cap.
        candidateSites.push({ ...site, rank: random() });
      }
    }
    candidateSites.sort((a, b) => a.rank - b.rank);
    candidateSites.length = Math.min(candidateSites.length, MAX_PLANTING_SITES);
    for (const site of candidateSites) {
      const blockedCells = blockedCellsForFootprints(component, raster, labels, component.id, [site.bedFootprint]);
      site.blockedLocalCells = blockedCells.map(cell => localIndexByRasterCell[cell]);
      site.layerCounts = candidateLayerCounts({ beds: [site] }, samples);
    }
    const pairCandidates = [];
    const siteBuckets = new Map();
    for (let index = 0; index < candidateSites.length; index += 1) {
      const site = candidateSites[index], key = `${Math.floor(site.center.x / 10)}:${Math.floor(site.center.z / 10)}`;
      const bucket = siteBuckets.get(key) ?? [];
      bucket.push(index); siteBuckets.set(key, bucket);
    }
    for (let first = 0; first < candidateSites.length; first += 1) {
      const near = [];
      const firstSite = candidateSites[first], bx = Math.floor(firstSite.center.x / 10), bz = Math.floor(firstSite.center.z / 10);
      for (let x = bx - 1; x <= bx + 1; x += 1) for (let z = bz - 1; z <= bz + 1; z += 1) {
        for (const second of siteBuckets.get(`${x}:${z}`) ?? []) {
          if (second <= first) continue;
          const distance = Math.hypot(firstSite.center.x - candidateSites[second].center.x,
            firstSite.center.z - candidateSites[second].center.z);
          if (distance < MIN_CLUSTER_SITE_DISTANCE_M || distance > PLANTING_EVIDENCE_DISTANCE_M) continue;
          if (polygonDistance(firstSite.bedFootprint, candidateSites[second].bedFootprint) < MIN_BED_CLEARANCE_M) continue;
          near.push({ second, distance });
        }
      }
      near.sort((a, b) => a.distance - b.distance || candidateSites[a.second].rank - candidateSites[b.second].rank);
      for (const item of near.slice(0, 12)) {
        const beds = [candidateSites[first], candidateSites[item.second]].map((site, bedIndex) => ({
          ...site, bedIndex,
        }));
        pairCandidates.push({ anchor: { x: (beds[0].center.x + beds[1].center.x) / 2,
          z: (beds[0].center.z + beds[1].center.z) / 2 }, beds, rank: random(),
        blockedCells: [...new Set([...beds[0].blockedLocalCells, ...beds[1].blockedLocalCells])],
        bedCounts: Uint8Array.from(beds[0].layerCounts.bedCounts, (value, sample) => value + beds[1].layerCounts.bedCounts[sample]),
        flowerCounts: Uint8Array.from(beds[0].layerCounts.flowerCounts, (value, sample) => value + beds[1].layerCounts.flowerCounts[sample]),
        canopyCounts: new Uint8Array(samples.length) });
      }
    }
    pairCandidates.sort((a, b) => a.rank - b.rank);
    pairCandidates.length = Math.min(pairCandidates.length, MAX_CANDIDATE_CLUSTERS);
    const candidates = pairCandidates;
    const chosen = [];
    const selectedBlockedCells = [];
    const selectedCounts = Array.from({ length: samples.length }, (_, index) => ({
      bed: existingBedCounts[index], groundcover: existingFlowerCounts[index], canopy: existingCanopyCounts[index],
    }));
    while (chosen.length < clusterTarget && candidates.length) {
      const rankedCandidates = [];
      for (let index = 0; index < candidates.length; index += 1) {
        const candidate = candidates[index];
        if (!candidateFitsClearance(candidate, componentPlacedBeds)) continue;
        let score = 0;
        for (let sample = 0; sample < samples.length; sample += 1) {
          if (isLayered(selectedCounts[sample])) continue;
          if (isLayered({
            bed: selectedCounts[sample].bed + candidate.bedCounts[sample],
            groundcover: selectedCounts[sample].groundcover + candidate.flowerCounts[sample],
            canopy: selectedCounts[sample].canopy + candidate.canopyCounts[sample],
          })) score += 1;
        }
        if (score > 0) rankedCandidates.push({ index, score, rank: candidate.rank });
      }
      rankedCandidates.sort((a, b) => b.score - a.score || a.rank - b.rank);
      let bestIndex = -1;
      for (const { index } of rankedCandidates) {
        if (largestConnectedRemainder(component, connectivity, selectedBlockedCells,
          candidates[index].blockedCells) >= component.cells.length * .9) {
          bestIndex = index;
          break;
        }
      }
      if (bestIndex < 0) break;
      const candidate = candidates.splice(bestIndex, 1)[0];
      chosen.push(candidate);
      componentPlacedBeds.push(...candidate.beds.map(bed => bed.bedFootprint));
      selectedBlockedCells.push(...candidate.blockedCells);
      for (let sample = 0; sample < samples.length; sample += 1) {
        selectedCounts[sample].bed += candidate.bedCounts[sample];
        selectedCounts[sample].groundcover += candidate.flowerCounts[sample];
        selectedCounts[sample].canopy += candidate.canopyCounts[sample];
      }
    }
    for (const cluster of chosen) {
      const records = [];
      const baseId = `${faceId}:gap-planting:${nextClusterId++}`;
      for (const item of cluster.beds) {
        const { x, z } = item.center, y = groundHeightAt(x, z);
        if (!Number.isFinite(y)) throw new TypeError('A13 gap planting needs finite ground height');
        records.push(Object.freeze({
          id: `${baseId}:landscapeBed:${item.bedIndex}`, kind: 'landscapeBed', blocksMovement: true,
          position: Object.freeze({ x, y, z }), rotation: item.rotation,
          width: BED.width, depth: BED.depth, height: BED.height,
          footprint: Object.freeze(item.bedFootprint.map(point => Object.freeze(point))),
          seed: hashString(`${seed}:${component.id}:${baseId}:bed:${item.bedIndex}`),
          district, material: `${district}-landscapeBed`,
        }));
      }
      for (const item of cluster.beds) {
        const { x, z } = item.center, y = groundHeightAt(x, z);
        records.push(Object.freeze({
          id: `${baseId}:flowerCluster:${item.bedIndex}`, kind: 'flowerCluster', blocksMovement: false,
          position: Object.freeze({ x, y, z }), rotation: item.rotation,
          width: FLOWER.width, depth: FLOWER.depth, height: FLOWER.height,
          footprint: Object.freeze(item.flowerFootprint.map(point => Object.freeze(point))),
          seed: hashString(`${seed}:${component.id}:${baseId}:flower:${item.bedIndex}`),
          district, material: `${district}-flowerCluster`,
        }));
      }
      placed.push(...records);
      if (placed.length >= maxFeaturesPerFace) break;
    }
    if (placed.length >= maxFeaturesPerFace) break;
  }
  return Object.freeze(placed);
}
