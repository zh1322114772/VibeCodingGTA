const DEFAULT_LIMITS = Object.freeze({
  maximumPathDistanceM: 8,
  maximumPlantingDistanceM: 10,
  maximumAmenityDistanceM: 15,
  minimumFeaturesPerPlantingLayer: 2,
  minimumPathCoverageRatio: .25,
  minimumLayeredPlantingCoverageRatio: .25,
});

function validPoint(point) {
  return Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
}

function polygonBounds(polygon) {
  return {
    minX: Math.min(...polygon.map(point => point[0])),
    maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])),
    maxZ: Math.max(...polygon.map(point => point[1])),
  };
}

function boundsDistance(point, bounds) {
  return Math.hypot(Math.max(bounds.minX - point[0], 0, point[0] - bounds.maxX),
    Math.max(bounds.minZ - point[1], 0, point[1] - bounds.maxZ));
}

function boundsToBoundsDistance(first, second) {
  return Math.hypot(Math.max(first.minX - second.maxX, second.minX - first.maxX, 0),
    Math.max(first.minZ - second.maxZ, second.minZ - first.maxZ, 0));
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > 0
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function pointPolygonDistance(point, polygon) {
  if (pointInPolygon(point, polygon)) return 0;
  let minimum = Infinity;
  for (let index = 0; index < polygon.length; index += 1) {
    minimum = Math.min(minimum, pointSegmentDistance(point, polygon[index], polygon[(index + 1) % polygon.length]));
  }
  return minimum;
}

function componentDistanceToPoint(component, point) {
  let minimum = Infinity;
  for (const cell of component.cells) minimum = Math.min(minimum, Math.hypot(cell[0] - point[0], cell[1] - point[1]));
  return minimum;
}

function componentDistanceToPolygon(component, polygon) {
  let minimum = Infinity;
  for (const cell of component.cells) minimum = Math.min(minimum, pointPolygonDistance(cell, polygon));
  return minimum;
}

function componentDistanceToSegment(component, segment) {
  let minimum = Infinity;
  for (const cell of component.cells) minimum = Math.min(minimum,
    pointSegmentDistance(cell, segment.a, segment.b));
  return minimum;
}

function sampleComponentCells(component, maximumSamples = 512) {
  const stride = Math.max(1, Math.ceil(component.cells.length / maximumSamples));
  const samples = [];
  for (let index = 0; index < component.cells.length; index += stride) samples.push(component.cells[index]);
  return samples;
}

function readRaster(raster) {
  const { open, columns, rows, bounds, cellSizeM } = raster ?? {};
  if (!(open instanceof Uint8Array) || !Number.isInteger(columns) || columns < 1
      || !Number.isInteger(rows) || rows < 1 || open.length !== columns * rows || !bounds
      || !Number.isFinite(cellSizeM) || cellSizeM <= 0) {
    throw new TypeError('A13 component evidence requires a valid audit raster');
  }
  return { open, columns, rows, bounds, cellSizeM };
}

function rasterComponents(raster, minimumAreaM2) {
  const { open, columns, rows, bounds, cellSizeM } = raster;
  const visited = new Uint8Array(open.length), queue = new Int32Array(open.length), components = [];
  const offsets = [-columns, -1, 1, columns];
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    const cells = [];
    let minColumn = columns, maxColumn = 0, minRow = rows, maxRow = 0;
    while (head < tail) {
      const index = queue[head++], row = Math.floor(index / columns), column = index - row * columns;
      cells.push([bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM]);
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      for (const offset of offsets) {
        const next = index + offset;
        if (next < 0 || next >= open.length || !open[next] || visited[next]) continue;
        const nextRow = Math.floor(next / columns), nextColumn = next - nextRow * columns;
        if (Math.abs(nextRow - row) + Math.abs(nextColumn - column) !== 1) continue;
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
    const areaM2 = tail * cellSizeM ** 2;
    if (areaM2 <= minimumAreaM2) continue;
    components.push({
      areaM2,
      bounds: {
        minX: +(bounds.minX + minColumn * cellSizeM).toFixed(1),
        maxX: +(bounds.minX + (maxColumn + 1) * cellSizeM).toFixed(1),
        minZ: +(bounds.minZ + minRow * cellSizeM).toFixed(1),
        maxZ: +(bounds.minZ + (maxRow + 1) * cellSizeM).toFixed(1),
      },
      boundsExact: {
        minX: bounds.minX + minColumn * cellSizeM,
        maxX: bounds.minX + (maxColumn + 1) * cellSizeM,
        minZ: bounds.minZ + minRow * cellSizeM,
        maxZ: bounds.minZ + (maxRow + 1) * cellSizeM,
      },
      cells,
    });
  }
  return components.sort((a, b) => b.areaM2 - a.areaM2
    || a.bounds.minZ - b.bounds.minZ || a.bounds.minX - b.bounds.minX);
}

function plantingLayer(feature) {
  if (feature.kind === 'tree') return 'canopy';
  if (feature.kind === 'flowerCluster') return 'groundcover';
  if (['landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature.kind)) return 'bed';
  return null;
}

/**
 * Assess oversized raw open components using their own nearby routes, planting,
 * and amenities. This is a geometric diagnostic only; visual intent still needs
 * eye-level review. `pathSegments` must be rendered segments in the connected
 * pedestrian network; face-wide counts and public-use labels are never credited.
 */
export function assessUrbanA13GapProgramEvidence(raster, {
  pathSegments = [],
  plantingFeatures = [],
  amenityFeatures = [],
  minimumAreaM2 = 100,
  maximumPathDistanceM = DEFAULT_LIMITS.maximumPathDistanceM,
  maximumPlantingDistanceM = DEFAULT_LIMITS.maximumPlantingDistanceM,
  maximumAmenityDistanceM = DEFAULT_LIMITS.maximumAmenityDistanceM,
  minimumFeaturesPerPlantingLayer = DEFAULT_LIMITS.minimumFeaturesPerPlantingLayer,
  minimumPathCoverageRatio = DEFAULT_LIMITS.minimumPathCoverageRatio,
  minimumLayeredPlantingCoverageRatio = DEFAULT_LIMITS.minimumLayeredPlantingCoverageRatio,
} = {}) {
  const valid = readRaster(raster);
  if (!Number.isFinite(minimumAreaM2) || minimumAreaM2 < 0
      || !Number.isFinite(maximumPathDistanceM) || maximumPathDistanceM < 0
      || !Number.isFinite(maximumPlantingDistanceM) || maximumPlantingDistanceM < 0
      || !Number.isFinite(maximumAmenityDistanceM) || maximumAmenityDistanceM < 0
      || !Number.isInteger(minimumFeaturesPerPlantingLayer) || minimumFeaturesPerPlantingLayer < 1
      || !Number.isFinite(minimumPathCoverageRatio) || minimumPathCoverageRatio < 0 || minimumPathCoverageRatio > 1
      || !Number.isFinite(minimumLayeredPlantingCoverageRatio) || minimumLayeredPlantingCoverageRatio < 0
      || minimumLayeredPlantingCoverageRatio > 1
      || !Array.isArray(pathSegments) || pathSegments.some(segment => !validPoint(segment?.a) || !validPoint(segment?.b))
      || !Array.isArray(plantingFeatures) || plantingFeatures.some(feature => !plantingLayer(feature)
        || !Array.isArray(feature.footprint) || feature.footprint.length < 3
        || feature.footprint.some(point => !validPoint(point)))
      || !Array.isArray(amenityFeatures) || amenityFeatures.some(feature => !validPoint(feature.position))) {
    throw new TypeError('A13 component evidence inputs are malformed');
  }

  const components = rasterComponents(valid, minimumAreaM2);
  const assessed = components.map(component => {
    const sampleCells = sampleComponentCells(component);
    const nearbySegments = pathSegments.filter(segment => {
      const segmentBounds = {
        minX: Math.min(segment.a[0], segment.b[0]), maxX: Math.max(segment.a[0], segment.b[0]),
        minZ: Math.min(segment.a[1], segment.b[1]), maxZ: Math.max(segment.a[1], segment.b[1]),
      };
      return boundsToBoundsDistance(segmentBounds, component.boundsExact) <= maximumPathDistanceM;
    });
    let nearestPathDistanceM = Infinity;
    for (const segment of nearbySegments) {
      nearestPathDistanceM = Math.min(nearestPathDistanceM, componentDistanceToSegment(component, segment));
    }

    const plantingCounts = { bed: 0, groundcover: 0, canopy: 0 };
    const nearbyPlantingFeatures = [];
    for (const feature of plantingFeatures) {
      const layer = plantingLayer(feature), featureBounds = polygonBounds(feature.footprint);
      if (boundsToBoundsDistance(featureBounds, component.boundsExact) > maximumPlantingDistanceM) continue;
      if (componentDistanceToPolygon(component, feature.footprint) <= maximumPlantingDistanceM) {
        plantingCounts[layer] += 1;
        nearbyPlantingFeatures.push({ layer, footprint: feature.footprint });
      }
    }
    const plantingLayersNear = Object.entries(plantingCounts)
      .filter(([, count]) => count >= minimumFeaturesPerPlantingLayer).map(([layer]) => layer);

    let pathCoveredSamples = 0, layeredPlantingCoveredSamples = 0;
    for (const cell of sampleCells) {
      if (nearbySegments.some(segment => pointSegmentDistance(cell, segment.a, segment.b) <= maximumPathDistanceM))
        pathCoveredSamples += 1;
      const cellPlantingCounts = { bed: 0, groundcover: 0, canopy: 0 };
      for (const feature of nearbyPlantingFeatures) {
        if (pointPolygonDistance(cell, feature.footprint) <= maximumPlantingDistanceM)
          cellPlantingCounts[feature.layer] += 1;
      }
      const layersAtCell = Object.values(cellPlantingCounts)
        .filter(count => count >= minimumFeaturesPerPlantingLayer).length;
      if (layersAtCell >= 2) layeredPlantingCoveredSamples += 1;
    }
    const pathCoverageRatio = sampleCells.length ? pathCoveredSamples / sampleCells.length : 0;
    const layeredPlantingCoverageRatio = sampleCells.length
      ? layeredPlantingCoveredSamples / sampleCells.length : 0;

    let nearestAmenityDistanceM = Infinity;
    const nearbyAmenities = [];
    for (const feature of amenityFeatures) {
      if (boundsDistance(feature.position, component.boundsExact) > maximumAmenityDistanceM) continue;
      const distance = componentDistanceToPoint(component, feature.position);
      if (distance <= maximumAmenityDistanceM) {
        nearbyAmenities.push(feature.kind);
        nearestAmenityDistanceM = Math.min(nearestAmenityDistanceM, distance);
      }
    }
    const pathNear = nearestPathDistanceM <= maximumPathDistanceM
      && pathCoverageRatio >= minimumPathCoverageRatio;
    const amenityNear = nearbyAmenities.length > 0;
    const layeredPlantingNear = plantingLayersNear.length >= 2
      && layeredPlantingCoverageRatio >= minimumLayeredPlantingCoverageRatio;
    const missingEvidence = [];
    if (nearestPathDistanceM > maximumPathDistanceM) missingEvidence.push('connected-path');
    else if (pathCoverageRatio < minimumPathCoverageRatio) missingEvidence.push('connected-path-distribution');
    if (plantingLayersNear.length < 2) missingEvidence.push('layered-planting');
    else if (layeredPlantingCoverageRatio < minimumLayeredPlantingCoverageRatio)
      missingEvidence.push('layered-planting-distribution');
    if (!amenityNear) missingEvidence.push('public-amenity');
    return {
      areaM2: component.areaM2,
      bounds: component.bounds,
      status: missingEvidence.length === 0 ? 'locally-programmed-evidence' : 'unprogrammed',
      evidence: {
        nearestConnectedPathM: Number.isFinite(nearestPathDistanceM) ? +nearestPathDistanceM.toFixed(1) : null,
        pathCoverageRatio: +pathCoverageRatio.toFixed(3),
        plantingLayersNear,
        plantingFeatureCountsNear: plantingCounts,
        layeredPlantingCoverageRatio: +layeredPlantingCoverageRatio.toFixed(3),
        nearbyAmenities: [...new Set(nearbyAmenities)].sort(),
        nearestAmenityM: Number.isFinite(nearestAmenityDistanceM) ? +nearestAmenityDistanceM.toFixed(1) : null,
      },
      missingEvidence,
    };
  });
  const unprogrammed = assessed.filter(component => component.status === 'unprogrammed');
  return {
    componentsOverThreshold: assessed.map(({ cells, ...component }) => component),
    componentCountOverThreshold: assessed.length,
    programmedComponentCount: assessed.length - unprogrammed.length,
    unprogrammedComponentCount: unprogrammed.length,
    largestUnprogrammedComponent: unprogrammed[0] ?? null,
    largestUnprogrammedGapM2: unprogrammed[0]?.areaM2 ?? 0,
    visualReviewRequired: assessed.length > 0,
  };
}
