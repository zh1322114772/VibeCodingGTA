import { playerWorldMarkerMapRotation, rotatedFootprintCorners } from './map-geometry.mjs';
import { roadHalfWidth } from './road-surface.mjs';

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

export function createRegionalAtlasProjection(width, height, envelope, padding = { x: 48, y: 36 }) {
  if (![width, height, envelope?.minX, envelope?.maxX, envelope?.minZ, envelope?.maxZ,
    padding?.x, padding?.y].every(Number.isFinite)
      || width <= 0 || height <= 0 || envelope.maxX <= envelope.minX || envelope.maxZ <= envelope.minZ
      || padding.x < 0 || padding.y < 0 || width <= padding.x * 2 || height <= padding.y * 2) {
    throw new RangeError('Atlas projection needs a positive canvas, world envelope, and inner padding');
  }

  const spanX = envelope.maxX - envelope.minX;
  const spanZ = envelope.maxZ - envelope.minZ;
  const availableWidth = width - padding.x * 2;
  const availableHeight = height - padding.y * 2;
  const pixelsPerMeter = Math.min(availableWidth / spanX, availableHeight / spanZ);
  const mapWidth = spanX * pixelsPerMeter;
  const mapHeight = spanZ * pixelsPerMeter;
  const left = padding.x + (availableWidth - mapWidth) / 2;
  const top = padding.y + (availableHeight - mapHeight) / 2;
  const bounds = Object.freeze({ x: left, y: top, width: mapWidth, height: mapHeight });

  return Object.freeze({
    bounds,
    pixelsPerMeter,
    project(x, z) {
      if (![x, z].every(Number.isFinite)) throw new RangeError('Atlas coordinates must be finite');
      return [
        left + (x - envelope.minX) * pixelsPerMeter,
        top + (z - envelope.minZ) * pixelsPerMeter,
      ];
    },
    unproject(canvasX, canvasY) {
      if (![canvasX, canvasY].every(Number.isFinite)) {
        throw new RangeError('Atlas canvas coordinates must be finite');
      }
      return {
        x: envelope.minX + (canvasX - left) / pixelsPerMeter,
        z: envelope.minZ + (canvasY - top) / pixelsPerMeter,
      };
    },
  });
}

export function regionalAtlasRoadWidthPixels(edge, pixelsPerMeter, minimum = 0.75) {
  if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0
      || !Number.isFinite(minimum) || minimum <= 0) {
    throw new RangeError('Atlas road scale and minimum stroke must be positive and finite');
  }
  return Math.max(minimum, roadHalfWidth(edge) * 2 * pixelsPerMeter);
}

export function drawRegionalAtlas(ctx, {
  width, height, envelope, regions, roads, terrainImage, localToWorld,
  buildingBounds, scenicSpots, destinations, player, playerMarker = { mode: 'onFoot', yaw: 0, speed: 0 },
  car, plane, boat, mission, destinationRoute, destinationName,
}) {
  const projection = createRegionalAtlasProjection(width, height, envelope);
  const { bounds } = projection;
  const point = projection.project;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#397b83';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(terrainImage, bounds.x, bounds.y, bounds.width, bounds.height);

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
  ctx.fillStyle = '#f5f0dc'; ctx.font = 'bold 11px monospace'; ctx.fillText('N', width - 34, 23);
}

export function createAtlasTerrainCanvas(documentRef, envelope, isLand) {
  const canvas = documentRef.createElement('canvas');
  canvas.width = 100;
  canvas.height = 100;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  const stepX = (envelope.maxX - envelope.minX) / canvas.width;
  const stepZ = (envelope.maxZ - envelope.minZ) / canvas.height;
  const water = [57, 123, 131];
  const ground = [117, 135, 105];
  for (let row = 0; row < canvas.height; row += 1) {
    const z = envelope.minZ + (row + 0.5) * stepZ;
    for (let column = 0; column < canvas.width; column += 1) {
      const x = envelope.minX + (column + 0.5) * stepX;
      const color = isLand(x, z) ? ground : water;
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
