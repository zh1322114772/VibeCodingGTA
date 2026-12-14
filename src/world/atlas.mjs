import { playerWorldMarkerMapRotation, rotatedFootprintCorners } from './map-geometry.mjs';
import { roadHalfWidth } from './road-surface.mjs';
import { forestFloorTerrainColor, farmlandTerrainColor, mountainTerrainColor } from './terrain-appearance.mjs';
import { forestStandAt } from './forest-biomes.mjs';

const colorForRegion = biome => ({
  urban: '#879079', 'art-deco': '#b49a79', coast: '#bea984', harbor: '#908d7a',
  suburban: '#738b6f', island: '#7d9771', airfield: '#9d9b88', farmland: '#98a06d',
  desert: '#ab8d62', mountain: '#777a72', forest: '#55785a', lake: '#5f8d90',
}[biome] || '#71846e');

const ROAD_CLASS_STYLES = Object.freeze({
  highway: Object.freeze({ color: '#252b28' }),
  ramp: Object.freeze({ color: '#555a50' }),
  arterial: Object.freeze({ color: '#343c38' }),
  'main-street': Object.freeze({ color: '#424a45' }),
  boulevard: Object.freeze({ color: '#424a45' }),
  industrial: Object.freeze({ color: '#625b4b' }),
  collector: Object.freeze({ color: '#555e57' }),
  street: Object.freeze({ color: '#69736b' }),
  local: Object.freeze({ color: '#69736b' }),
  rural: Object.freeze({ color: '#9b8e70' }),
  mountain: Object.freeze({ color: '#878b83' }),
  scenic: Object.freeze({ color: '#b09a72' }),
  causeway: Object.freeze({ color: '#c8b084' }),
});

const ROAD_CLASS_MINIMUM_PIXELS = Object.freeze({
  highway: 3.2, ramp: 1.7, arterial: 2.35, 'main-street': 2, boulevard: 2,
  industrial: 1.8, collector: 1.55, street: 1.15, local: 1.05, rural: 1.2,
  mountain: 1.2, scenic: 1.25, causeway: 1.8,
});
export const REGIONAL_ATLAS_MIN_ZOOM = 1;
export const REGIONAL_ATLAS_MAX_ZOOM = 6;
const ATLAS_URBAN_RADII = Object.freeze({
  urban: Object.freeze([850, 680]), 'art-deco': Object.freeze([680, 600]), harbor: Object.freeze([720, 500]),
  suburban: Object.freeze([700, 570]), airfield: Object.freeze([480, 360]),
});

export function createRegionalAtlasProjection(width, height, envelope, padding = { x: 48, y: 36 }, view = {}) {
  const zoom = view.zoom ?? REGIONAL_ATLAS_MIN_ZOOM;
  const requestedPanX = view.panX ?? 0, requestedPanZ = view.panZ ?? 0;
  if (![width, height, envelope?.minX, envelope?.maxX, envelope?.minZ, envelope?.maxZ,
    padding?.x, padding?.y, zoom, requestedPanX, requestedPanZ].every(Number.isFinite)
      || width <= 0 || height <= 0 || envelope.maxX <= envelope.minX || envelope.maxZ <= envelope.minZ
      || padding.x < 0 || padding.y < 0 || width <= padding.x * 2 || height <= padding.y * 2
      || zoom < REGIONAL_ATLAS_MIN_ZOOM || zoom > REGIONAL_ATLAS_MAX_ZOOM) {
    throw new RangeError('Atlas projection needs a positive canvas, world envelope, and inner padding');
  }

  const spanX = envelope.maxX - envelope.minX;
  const spanZ = envelope.maxZ - envelope.minZ;
  const availableWidth = width - padding.x * 2;
  const availableHeight = height - padding.y * 2;
  const basePixelsPerMeter = Math.min(availableWidth / spanX, availableHeight / spanZ);
  const mapWidth = spanX * basePixelsPerMeter;
  const mapHeight = spanZ * basePixelsPerMeter;
  const left = padding.x + (availableWidth - mapWidth) / 2;
  const top = padding.y + (availableHeight - mapHeight) / 2;
  const bounds = Object.freeze({ x: left, y: top, width: mapWidth, height: mapHeight });
  const pixelsPerMeter = basePixelsPerMeter * zoom;
  const centerX = (envelope.minX + envelope.maxX) / 2;
  const centerZ = (envelope.minZ + envelope.maxZ) / 2;
  const viewSpanX = bounds.width / pixelsPerMeter;
  const viewSpanZ = bounds.height / pixelsPerMeter;
  const maxPanX = Math.max(0, (spanX - viewSpanX) / 2);
  const maxPanZ = Math.max(0, (spanZ - viewSpanZ) / 2);
  const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, requestedPanX));
  const clampedPanZ = Math.max(-maxPanZ, Math.min(maxPanZ, requestedPanZ));
  const panX = Object.is(clampedPanX, -0) ? 0 : clampedPanX;
  const panZ = Object.is(clampedPanZ, -0) ? 0 : clampedPanZ;
  const viewCenterX = centerX + panX;
  const viewCenterZ = centerZ + panZ;
  const canvasCenterX = bounds.x + bounds.width / 2;
  const canvasCenterY = bounds.y + bounds.height / 2;

  return Object.freeze({
    bounds,
    zoom,
    panX,
    panZ,
    pixelsPerMeter,
    project(x, z) {
      if (![x, z].every(Number.isFinite)) throw new RangeError('Atlas coordinates must be finite');
      return [
        canvasCenterX + (x - viewCenterX) * pixelsPerMeter,
        canvasCenterY + (z - viewCenterZ) * pixelsPerMeter,
      ];
    },
    unproject(canvasX, canvasY) {
      if (![canvasX, canvasY].every(Number.isFinite)) {
        throw new RangeError('Atlas canvas coordinates must be finite');
      }
      return {
        x: viewCenterX + (canvasX - canvasCenterX) / pixelsPerMeter,
        z: viewCenterZ + (canvasY - canvasCenterY) / pixelsPerMeter,
      };
    },
  });
}

/** Resolve a canvas click to the nearest named atlas waypoint in world space. */
export function nearestRegionalAtlasDestination(projection, canvasX, canvasY, destinations, maxDistanceMeters = 95) {
  if (!projection?.bounds || typeof projection.unproject !== 'function'
      || ![canvasX, canvasY, maxDistanceMeters].every(Number.isFinite) || maxDistanceMeters < 0
      || !Array.isArray(destinations)) return null;
  const { bounds } = projection;
  if (canvasX < bounds.x || canvasX > bounds.x + bounds.width
      || canvasY < bounds.y || canvasY > bounds.y + bounds.height) return null;
  const world = projection.unproject(canvasX, canvasY);
  let nearest = null, nearestDistance = Infinity;
  for (const destination of destinations) {
    if (!Number.isFinite(destination?.center?.[0]) || !Number.isFinite(destination?.center?.[1])) continue;
    const distance = Math.hypot(destination.center[0] - world.x, destination.center[1] - world.z);
    if (distance < nearestDistance) { nearest = destination; nearestDistance = distance; }
  }
  return nearest && nearestDistance <= maxDistanceMeters ? nearest : null;
}

export function regionalAtlasRoadWidthPixels(edge, pixelsPerMeter, minimum) {
  const minimumPixels = minimum ?? ROAD_CLASS_MINIMUM_PIXELS[edge?.roadClass] ?? 0.75;
  if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0
      || !Number.isFinite(minimumPixels) || minimumPixels <= 0) {
    throw new RangeError('Atlas road scale and minimum stroke must be positive and finite');
  }
  return Math.max(minimumPixels, roadHalfWidth(edge) * 2 * pixelsPerMeter);
}

export function drawRegionalAtlas(ctx, {
  width, height, envelope, regions, roads, terrainImage, localToWorld,
  buildingBounds, scenicSpots, markets = [], destinations, player, playerMarker = { mode: 'onFoot', yaw: 0, speed: 0 },
  car, plane, boat, mission, destinationRoute, destinationName, view,
}) {
  const projection = createRegionalAtlasProjection(width, height, envelope, undefined, view);
  const { bounds } = projection;
  const point = projection.project;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#397b83';
  ctx.fillRect(0, 0, width, height);
  if (projection.zoom > REGIONAL_ATLAS_MIN_ZOOM) {
    ctx.save();
    ctx.beginPath(); ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height); ctx.clip();
    const terrainTopLeft = projection.project(envelope.minX, envelope.minZ);
    ctx.drawImage(terrainImage, terrainTopLeft[0], terrainTopLeft[1],
      (envelope.maxX - envelope.minX) * projection.pixelsPerMeter,
      (envelope.maxZ - envelope.minZ) * projection.pixelsPerMeter);
  } else {
    ctx.drawImage(terrainImage, bounds.x, bounds.y, bounds.width, bounds.height);
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(225,232,213,.13)';
  ctx.fillStyle = 'rgba(232,239,223,.6)';
  ctx.font = '10px monospace';
  ctx.lineWidth = 1;
  for (let km = -4; km <= 4; km += 1) {
    const x = point(km * 1000, 0)[0];
    const z = point(0, km * 1000)[1];
    ctx.beginPath(); ctx.moveTo(x, bounds.y); ctx.lineTo(x, bounds.y + bounds.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bounds.x, z); ctx.lineTo(bounds.x + bounds.width, z); ctx.stroke();
    if (km !== 0) {
      ctx.fillText(`${km > 0 ? '+' : ''}${km} km`, x + 3, bounds.y + bounds.height + 15);
      ctx.fillText(`${km > 0 ? '+' : ''}${km} km`, bounds.x - 43, z - 3);
    }
  }
  ctx.restore();

  if (destinationRoute?.points?.length && destinationName) {
    const label = `WAYPOINT / ${destinationName} / ${(destinationRoute.distanceMeters / 1000).toFixed(1)} KM`;
    ctx.font = 'bold 11px monospace';
    const labelWidth = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(16,36,33,.88)';
    ctx.fillRect(bounds.x + 8, bounds.y + 8, labelWidth + 18, 24);
    ctx.fillStyle = '#c8ff70';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bounds.x + 17, bounds.y + 20);
  }

  for (const edge of roads) {
    ctx.beginPath();
    edge.points.forEach(([x, z], index) => {
      const p = point(x, z);
      if (index === 0) ctx.moveTo(...p); else ctx.lineTo(...p);
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const style = ROAD_CLASS_STYLES[edge.roadClass];
    ctx.strokeStyle = edge.bridge ? '#d1bd91' : style?.color ?? '#444d49';
    ctx.lineWidth = regionalAtlasRoadWidthPixels(edge, projection.pixelsPerMeter);
    ctx.stroke();
    if (edge.bridge) {
      ctx.strokeStyle = '#f0dfb7';
      ctx.lineWidth = Math.max(0.5, ctx.lineWidth * 0.22);
      ctx.setLineDash([6, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (destinationRoute?.points?.length) {
    ctx.beginPath();
    destinationRoute.points.forEach(([x, z], index) => {
      const p = point(x, z);
      if (index === 0) ctx.moveTo(...p); else ctx.lineTo(...p);
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(16,36,33,.8)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#c8ff70';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(240,229,200,.78)';
  ctx.beginPath();
  for (const building of buildingBounds) {
    for (const footprint of building.mapFootprints ?? [building]) {
      const x = footprint.x ?? building.x, z = footprint.z ?? building.z;
      if (Number.isFinite(footprint.width) && Number.isFinite(footprint.depth)) {
        const corners = rotatedFootprintCorners(x, z, footprint.width, footprint.depth,
          footprint.rotation ?? building.rotation ?? 0);
        corners.forEach((corner, index) => {
          const w = localToWorld(corner.x, corner.z), p = point(w.x, w.z);
          if (index === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        });
        ctx.closePath();
      } else {
        const w = localToWorld(x, z);
        const p = point(w.x, w.z);
        const bw = Math.max(1, building.w * projection.pixelsPerMeter);
        const bh = Math.max(1, building.d * projection.pixelsPerMeter);
        ctx.rect(p[0] - bw / 2, p[1] - bh / 2, bw, bh);
      }
    }
  }
  ctx.fill();

  ctx.font = 'bold 12px monospace';
  ctx.textBaseline = 'middle';
  for (const region of regions) {
    const [x, z] = region.entry;
    const p = point(x, z);
    ctx.fillStyle = colorForRegion(region.biome);
    ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8e2ce'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f1e8d2';
    ctx.fillText(region.name.toUpperCase(), p[0] + 9, p[1] - 7);
  }

  for (const spot of scenicSpots) {
    if (spot.found) continue;
    const w = localToWorld(spot.x, spot.z);
    const p = point(w.x, w.z);
    ctx.fillStyle = spot.name === 'Starfish Light' ? '#fff0b5' : '#ff6eb7';
    ctx.beginPath(); ctx.arc(p[0], p[1], spot.name === 'Starfish Light' ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = '#75e6dc';
  ctx.beginPath();
  for (const destination of destinations) {
    const p = point(...destination.center);
    ctx.moveTo(p[0] + 2.1, p[1]);
    ctx.arc(p[0], p[1], 2.1, 0, Math.PI * 2);
  }
  ctx.fill();

  if (projection.zoom > REGIONAL_ATLAS_MIN_ZOOM) {
    ctx.save();
    ctx.font='bold 12px monospace';
    for(const site of markets) {
      if(!site.event.target)continue;
      const world=localToWorld(site.x,site.z);
      const [x,z]=point(world.x,world.z);
      if(x<bounds.x+8 || x>bounds.x+bounds.width-8 || z<bounds.y+8 || z>bounds.y+bounds.height-8)continue;
      ctx.fillStyle='#ffcb48';
      ctx.beginPath();ctx.arc(x,z,7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#302415';ctx.fillText('!',x-3.5,z);
    }
    ctx.restore();
  }

  if (destinationRoute?.points?.length) {
    const [x, z] = destinationRoute.points[destinationRoute.points.length - 1];
    const p = point(x, z);
    ctx.fillStyle = '#c8ff70';
    ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#102421'; ctx.lineWidth = 2; ctx.stroke();
  }

  if (mission) {
    const w = localToWorld(mission.x, mission.z);
    const p = point(w.x, w.z);
    ctx.strokeStyle = '#c8ff70'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p[0], p[1], 10, 0, Math.PI * 2); ctx.stroke();
  }

  for (const [vehicle, color, radius] of [[car, '#f08b5f', 5], [plane, '#f0cf6e', 5], [boat, '#6fddd0', 4]]) {
    const w = localToWorld(vehicle.x, vehicle.z);
    const p = point(w.x, w.z);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], radius, 0, Math.PI * 2); ctx.fill();
  }
  const w = localToWorld(player.x, player.z);
  const p = point(w.x, w.z);
  ctx.fillStyle = '#c8ff70'; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#102421'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(playerWorldMarkerMapRotation(playerMarker));
  ctx.fillStyle = '#f5f0dc'; ctx.strokeStyle = '#102421'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(6, 5); ctx.lineTo(0, 1); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (projection.zoom > REGIONAL_ATLAS_MIN_ZOOM) ctx.restore();
  ctx.fillStyle = '#f5f0dc'; ctx.font = 'bold 11px monospace'; ctx.fillText('N', width - 34, 23);
}

const ATLAS_TERRAIN_RESOLUTION = 400;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smoothstep = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, amount) => a.map((channel, index) => channel + (b[index] - channel) * amount);
const hexToLinearRgb = hex => [1, 3, 5].map(offset => {
  const srgb = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
});
const linearToSrgbByte = value => Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055));

function urbanAtlasBlend(x, z, regions) {
  let blend = 0;
  for (const region of regions) {
    const [centerX, centerZ] = region.center ?? [];
    if (!Number.isFinite(centerX) || !Number.isFinite(centerZ)) continue;
    const radii = ATLAS_URBAN_RADII[region.biome];
    if (!radii?.[0]) continue;
    const radius = Math.hypot((x - centerX) / radii[0], (z - centerZ) / radii[1]);
    blend = Math.max(blend, (1 - smoothstep(0.68, 1.08, radius)) * 0.2);
  }
  return blend;
}

export function createAtlasTerrainCanvas(documentRef, envelope, isLand, {
  elevationAt = () => 0,
  regions = [],
  resolution = ATLAS_TERRAIN_RESOLUTION,
} = {}) {
  if (!documentRef || typeof documentRef.createElement !== 'function'
      || typeof isLand !== 'function' || typeof elevationAt !== 'function'
      || !Number.isSafeInteger(resolution) || resolution < 100) {
    throw new TypeError('Atlas terrain needs a document, land and elevation samplers, and a useful resolution');
  }
  const canvas = documentRef.createElement('canvas');
  canvas.width = resolution;
  canvas.height = resolution;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  const stepX = (envelope.maxX - envelope.minX) / canvas.width;
  const stepZ = (envelope.maxZ - envelope.minZ) / canvas.height;
  const water = [57, 123, 131];
  const shallows = [76, 138, 147];
  const landMask = new Uint8Array(canvas.width * canvas.height);
  const elevationSamples = new Float32Array(canvas.width * canvas.height);
  for (let row = 0; row < canvas.height; row += 1) {
    const z = envelope.minZ + (row + 0.5) * stepZ;
    for (let column = 0; column < canvas.width; column += 1) {
      const x = envelope.minX + (column + 0.5) * stepX;
      const pixelIndex = row * canvas.width + column;
      landMask[pixelIndex] = Number(Boolean(isLand(x, z)));
      const height = elevationAt(x, z);
      elevationSamples[pixelIndex] = Number.isFinite(height) ? height : 0;
    }
  }

  const baseHex = '#758769';
  const desertColor = hexToLinearRgb('#a98c62');
  const urbanColor = hexToLinearRgb('#817d6b');
  const coastalColor = hexToLinearRgb('#9a9b80');
  for (let row = 0; row < canvas.height; row += 1) {
    const z = envelope.minZ + (row + 0.5) * stepZ;
    for (let column = 0; column < canvas.width; column += 1) {
      const x = envelope.minX + (column + 0.5) * stepX;
      const pixelIndex = row * canvas.width + column;
      let color;
      if (!landMask[pixelIndex]) {
        const nearLand = (column > 0 && landMask[pixelIndex - 1])
          || (column + 1 < canvas.width && landMask[pixelIndex + 1])
          || (row > 0 && landMask[pixelIndex - canvas.width])
          || (row + 1 < canvas.height && landMask[pixelIndex + canvas.width]);
        const lake = ((x + 1400) / 370) ** 2 + ((z + 2000) / 235) ** 2 < 1;
        color = lake ? [39, 102, 114] : nearLand ? shallows : water;
      } else {
        const elevation = elevationSamples[pixelIndex];
        const leftHeight = elevationSamples[row * canvas.width + Math.max(0, column - 1)];
        const rightHeight = elevationSamples[row * canvas.width + Math.min(canvas.width - 1, column + 1)];
        const northHeight = elevationSamples[Math.max(0, row - 1) * canvas.width + column];
        const southHeight = elevationSamples[Math.min(canvas.height - 1, row + 1) * canvas.width + column];
        const slopeX = (rightHeight - leftHeight) / (stepX * (column === 0 || column === canvas.width - 1 ? 1 : 2));
        const slopeZ = (southHeight - northHeight) / (stepZ * (row === 0 || row === canvas.height - 1 ? 1 : 2));
        const slope = Math.hypot(slopeX, slopeZ);
        let linear = mountainTerrainColor(x, z, elevation, slope, baseHex);
        const farmland = farmlandTerrainColor(x, z, baseHex);
        const farmlandRadius = Math.hypot((x + 3000) / 1450, (z + 400) / 1120);
        const fieldBlend = (1 - smoothstep(0.72, 1.08, farmlandRadius)) * 0.9;
        linear = mix(linear, farmland, fieldBlend);
        linear = forestFloorTerrainColor(x, z, elevation, slope, linear);

        const desertRadius = Math.hypot((x + 3400) / 1500, (z + 2600) / 1120);
        linear = mix(linear, desertColor, (1 - smoothstep(0.58, 1.04, desertRadius)) * 0.76);
        linear = mix(linear, urbanColor, urbanAtlasBlend(x, z, regions));
        const coastRadius = Math.hypot(x / 3600, (z - 2400) / 1900);
        linear = mix(linear, coastalColor, (1 - smoothstep(0.72, 1.08, coastRadius)) * 0.24);

        const shade = clamp(0.94 - slopeX * 0.13 - slopeZ * 0.1, 0.68, 1.12);
        linear = linear.map(channel => clamp(channel * shade));
        const contourDistance = Math.abs(elevation - Math.round(elevation / 80) * 80);
        if (elevation > 90 && contourDistance < 4.5) linear = mix(linear, hexToLinearRgb('#343b35'), 0.16);
        color = linear.map(linearToSrgbByte);
      }
      const offset = (row * canvas.width + column) * 4;
      image.data[offset] = color[0];
      image.data[offset + 1] = color[1];
      image.data[offset + 2] = color[2];
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
