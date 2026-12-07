import { isFencedPasturePaddock } from './farm-fields.mjs';

function fieldPoint(field, across, along) {
  const cosine = Math.cos(field.rotation), sine = Math.sin(field.rotation);
  return [field.center[0] + cosine * across - sine * along,
    field.center[1] + sine * across + cosine * along];
}

function clipEdge(points, axis, limit, keepGreater) {
  const output = [];
  if (!points.length) return output;
  const coordinate = point => point[axis];
  let previous = points[points.length - 1];
  let previousInside = keepGreater ? coordinate(previous) >= limit : coordinate(previous) <= limit;
  for (const current of points) {
    const currentInside = keepGreater ? coordinate(current) >= limit : coordinate(current) <= limit;
    if (currentInside !== previousInside) {
      const amount = (limit - coordinate(previous)) / (coordinate(current) - coordinate(previous));
      output.push([previous[0] + (current[0] - previous[0]) * amount,
        previous[1] + (current[1] - previous[1]) * amount]);
    }
    if (currentInside) output.push(current);
    previous = current;
    previousInside = currentInside;
  }
  return output;
}

function clipPolygon(points, bounds) {
  return clipEdge(
    clipEdge(
      clipEdge(clipEdge(points, 0, bounds.minX, true), 0, bounds.maxX, false),
      1, bounds.minZ, true,
    ),
    1, bounds.maxZ, false,
  );
}

function linearChannel(hex, offset) {
  const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

const FIELD_PALETTES = Object.freeze({
  crop: Object.freeze(['#596543', '#626b47', '#536340', '#676b45', '#576540', '#606744']),
  pasture: Object.freeze(['#556545', '#606c49', '#506342', '#68714e', '#526341', '#5d6947']),
  orchard: Object.freeze(['#536340', '#5d6b45', '#4d603c', '#637047', '#52613b', '#5b6842']),
});
const ROW_COLORS = Object.freeze(['#66824b', '#6d8751', '#617b47', '#768957', '#66814d', '#71844e']);

function colorFor(kind, variant) {
  const palette = FIELD_PALETTES[kind] ?? FIELD_PALETTES.crop;
  const hex = palette[variant % palette.length];
  return [linearChannel(hex, 1), linearChannel(hex, 3), linearChannel(hex, 5)];
}

function rowColor(variant, row) {
  const hex = ROW_COLORS[(variant + row * 3) % ROW_COLORS.length];
  return [linearChannel(hex, 1), linearChannel(hex, 3), linearChannel(hex, 5)];
}

function patchTint(fieldId, cellX, cellZ) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < fieldId.length; index += 1) hash = Math.imul(hash ^ fieldId.charCodeAt(index), 0x01000193);
  hash = Math.imul(hash ^ (cellX + 0x4000), 0x45d9f3b);
  hash = Math.imul(hash ^ (cellZ + 0x4000), 0x119de1f3);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x1_0000_0000;
}

function appendTriangle(data, a, b, c, color) {
  const start = data.positions.length / 3;
  for (const [x, z, y] of [a, b, c]) data.positions.push(x, y, z);
  for (let index = 0; index < 3; index += 1) data.colors.push(...color);
  data.indices.push(start, start + 1, start + 2);
}

function chunkFor(point, bounds) {
  return point[0] >= bounds.minX && point[0] <= bounds.maxX
    && point[1] >= bounds.minZ && point[1] <= bounds.maxZ;
}

/** Build streamed field surfaces, crop rows and hedge sites for one world chunk. */
export function* buildFarmFieldChunkData(fields, {
  bounds,
  heightAt,
  rowSpacing = 2.15,
  rowWidth = 0.56,
  rowSegmentLength = 8,
  hedgeSpacing = 4.2,
  rowsPerBatch = 8,
  patchesPerBatch = 32,
  pasturePlantsPerBatch = 128,
} = {}) {
  if (!Array.isArray(fields) || !bounds || typeof heightAt !== 'function') {
    throw new TypeError('Farm field chunk data needs field plans, world bounds and a terrain sampler');
  }
  for (const value of [bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ, rowSpacing, rowWidth, rowSegmentLength, hedgeSpacing]) {
    if (!Number.isFinite(value)) throw new TypeError('Farm field geometry settings must be finite');
  }
  if (bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ || rowSpacing <= 0 || rowWidth <= 0
      || rowSegmentLength <= 0 || hedgeSpacing <= 0 || !Number.isSafeInteger(rowsPerBatch) || rowsPerBatch < 1
      || !Number.isSafeInteger(patchesPerBatch) || patchesPerBatch < 1
      || !Number.isSafeInteger(pasturePlantsPerBatch) || pasturePlantsPerBatch < 1) {
    throw new RangeError('Farm field geometry bounds and spacing must be positive');
  }

  const surface = { positions: [], colors: [], indices: [] };
  const cropRows = { positions: [], colors: [], indices: [] };
  const hedges = [], pasturePlants = [];
  let totalRows = 0, cropSegmentCount = 0, totalPatches = 0, totalPasturePlants = 0;
  for (let fieldIndex = 0; fieldIndex < fields.length; fieldIndex += 1) {
    const field = fields[fieldIndex];
    const [centerX, centerZ] = field.center;
    const corners = [
      fieldPoint(field, -field.width / 2, -field.depth / 2),
      fieldPoint(field, field.width / 2, -field.depth / 2),
      fieldPoint(field, field.width / 2, field.depth / 2),
      fieldPoint(field, -field.width / 2, field.depth / 2),
    ];
    const patchSpacing = 12;
    const patchColumns = Math.ceil(field.width / patchSpacing), patchRows = Math.ceil(field.depth / patchSpacing);
    for (let cellZ = 0; cellZ < patchRows; cellZ += 1) {
      const localZ0 = -field.depth / 2 + cellZ * patchSpacing;
      const localZ1 = Math.min(localZ0 + patchSpacing, field.depth / 2);
      for (let cellX = 0; cellX < patchColumns; cellX += 1) {
        const localX0 = -field.width / 2 + cellX * patchSpacing;
        const localX1 = Math.min(localX0 + patchSpacing, field.width / 2);
        const patch = clipPolygon([
          fieldPoint(field, localX0, localZ0), fieldPoint(field, localX1, localZ0),
          fieldPoint(field, localX1, localZ1), fieldPoint(field, localX0, localZ1),
        ], bounds);
        if (patch.length < 3) {
          totalPatches += 1;
          if (totalPatches % patchesPerBatch === 0) {
            yield { phase: 'surface-patches', fieldId: field.id, completedFields: fieldIndex, completedPatches: totalPatches };
          }
          continue;
        }
        const tint = 0.9 + patchTint(field.id, cellX, cellZ) * 0.18;
        const color = colorFor(field.kind, field.variant).map(channel => Math.min(1, channel * tint));
        const center = patch.reduce((sum, point) => [sum[0] + point[0] / patch.length, sum[1] + point[1] / patch.length], [0, 0]);
        const centerVertex = [center[0], center[1], heightAt(center[0], center[1]) + 0.035];
        for (let index = 0; index < patch.length; index += 1) {
          const a = patch[index], b = patch[(index + 1) % patch.length];
          appendTriangle(surface, centerVertex,
            [a[0], a[1], heightAt(a[0], a[1]) + 0.035],
            [b[0], b[1], heightAt(b[0], b[1]) + 0.035], color);
        }
        totalPatches += 1;
        if (totalPatches % patchesPerBatch === 0) {
          yield { phase: 'surface-patches', fieldId: field.id, completedFields: fieldIndex, completedPatches: totalPatches };
        }
      }
    }

    if (field.kind === 'pasture') {
      const spacing = 3.4;
      const columns = Math.floor((field.width - 10) / spacing), rows = Math.floor((field.depth - 10) / spacing);
      const startX = -((columns - 1) * spacing) / 2, startZ = -((rows - 1) * spacing) / 2;
      for (let plantRow = 0; plantRow < rows; plantRow += 1) {
        for (let plantColumn = 0; plantColumn < columns; plantColumn += 1) {
          const across = startX + plantColumn * spacing + (patchTint(field.id, plantColumn, plantRow + 113) - 0.5) * spacing * 0.8;
          const along = startZ + plantRow * spacing + (patchTint(field.id, plantColumn + 197, plantRow) - 0.5) * spacing * 0.8;
          const center = fieldPoint(field, across, along);
          if (chunkFor(center, bounds)) {
            const tint = patchTint(field.id, plantColumn + 317, plantRow + 41);
            pasturePlants.push(Object.freeze({
              center: Object.freeze(center),
              yaw: patchTint(field.id, plantColumn + 433, plantRow + 67) * Math.PI * 2,
              variant: Math.floor(tint * 8),
              scale: 0.48 + tint * 0.34,
            }));
          }
          totalPasturePlants += 1;
          if (totalPasturePlants % pasturePlantsPerBatch === 0) {
            yield { phase: 'pasture-plants', fieldId: field.id, completedFields: fieldIndex,
              completedPlants: totalPasturePlants };
          }
        }
      }
    }

    if (field.kind === 'crop') {
      const rowCount = Math.floor((field.width - 8) / rowSpacing);
      const rowsStart = -((rowCount - 1) * rowSpacing) / 2;
      const segmentCount = Math.ceil((field.depth - 8) / rowSegmentLength);
      const alongStart = -(segmentCount * rowSegmentLength) / 2;
      for (let row = 0; row < rowCount; row += 1) {
        const across = rowsStart + row * rowSpacing;
        for (let segment = 0; segment < segmentCount; segment += 1) {
          const alongA = alongStart + segment * rowSegmentLength;
          const alongB = Math.min(alongStart + (segment + 1) * rowSegmentLength, field.depth / 2 - 3);
          if (alongB <= alongA) continue;
          const midpoint = fieldPoint(field, across, (alongA + alongB) * 0.5);
          if (!chunkFor(midpoint, bounds)) continue;
          const profile = [[-rowWidth / 2, 0.025], [-rowWidth * 0.23, 0.085], [0, 0.16], [rowWidth * 0.23, 0.085], [rowWidth / 2, 0.025]];
          const color = rowColor(field.variant, row);
          const section = (along) => profile.map(([offset, lift]) => {
            const point = fieldPoint(field, across + offset, along);
            return [point[0], point[1], heightAt(...point) + lift];
          });
          const a = section(alongA), b = section(alongB);
          const sectionPoints = [...a, ...b];
          const intersectsChunk = Math.min(...sectionPoints.map(point => point[0])) <= bounds.maxX
            && Math.max(...sectionPoints.map(point => point[0])) >= bounds.minX
            && Math.min(...sectionPoints.map(point => point[1])) <= bounds.maxZ
            && Math.max(...sectionPoints.map(point => point[1])) >= bounds.minZ;
          if (!intersectsChunk) continue;
          for (let band = 0; band < profile.length - 1; band += 1) {
            const shade = band === 2 ? 1.1 : band === 1 ? 1.04 : 0.82;
            const bandColor = color.map(channel => Math.min(1, channel * shade));
            const clipped = clipPolygon([
              [a[band][0], a[band][1]], [b[band][0], b[band][1]],
              [b[band + 1][0], b[band + 1][1]], [a[band + 1][0], a[band + 1][1]],
            ], bounds);
            if (clipped.length < 3) continue;
            const start = profile[band], end = profile[band + 1];
            const vertices = clipped.map(([x, z]) => {
              const dx = x - centerX, dz = z - centerZ;
              const localAcross = field.rotation === 0
                ? dx
                : Math.cos(field.rotation) * dx + Math.sin(field.rotation) * dz;
              const acrossOffset = localAcross - across;
              const ratio = Math.max(0, Math.min(1, (acrossOffset - start[0]) / (end[0] - start[0])));
              const lift = start[1] + (end[1] - start[1]) * ratio;
              return [x, z, heightAt(x, z) + lift];
            });
            for (let index = 1; index < vertices.length - 1; index += 1) {
              appendTriangle(cropRows, vertices[0], vertices[index], vertices[index + 1], bandColor);
            }
          }
          cropSegmentCount += 1;
        }
        totalRows += 1;
        if (totalRows % rowsPerBatch === 0) yield { phase: 'crop-rows', completedRows: totalRows };
      }
    }

    if (!isFencedPasturePaddock(field)) {
      const sides = [
        { from: [-field.width / 2, -field.depth / 2], to: [field.width / 2, -field.depth / 2] },
        { from: [field.width / 2, -field.depth / 2], to: [field.width / 2, field.depth / 2] },
        { from: [field.width / 2, field.depth / 2], to: [-field.width / 2, field.depth / 2] },
        { from: [-field.width / 2, field.depth / 2], to: [-field.width / 2, -field.depth / 2] },
      ];
      for (let side = 0; side < sides.length; side += 1) {
        const edge = sides[side];
        const dx = edge.to[0] - edge.from[0], dz = edge.to[1] - edge.from[1];
        const length = Math.hypot(dx, dz);
        const count = Math.floor(length / hedgeSpacing);
        for (let index = 0; index < count; index += 1) {
          const ratio = (index + 0.5) / count;
          const across = edge.from[0] + dx * ratio, along = edge.from[1] + dz * ratio;
          const center = fieldPoint(field, across, along);
          if (!chunkFor(center, bounds)) continue;
          const worldFrom = fieldPoint(field, edge.from[0], edge.from[1]);
          const worldTo = fieldPoint(field, edge.to[0], edge.to[1]);
          const worldYaw = Math.atan2(worldTo[1] - worldFrom[1], worldTo[0] - worldFrom[0]);
          hedges.push(Object.freeze({ center: Object.freeze(center), yaw: worldYaw, side, variant: (field.variant + index + side) % 8 }));
        }
      }
    }
    yield { phase: 'field', completedFields: 1 };
  }

  return Object.freeze({
    surface: Object.freeze({ positions: new Float32Array(surface.positions), colors: new Float32Array(surface.colors), indices: new Uint32Array(surface.indices) }),
    cropRows: Object.freeze({ positions: new Float32Array(cropRows.positions), colors: new Float32Array(cropRows.colors), indices: new Uint32Array(cropRows.indices) }),
    hedges: Object.freeze(hedges),
    pasturePlants: Object.freeze(pasturePlants),
    fieldCount: fields.length,
    rowCount: totalRows,
    cropSegmentCount,
  });
}
