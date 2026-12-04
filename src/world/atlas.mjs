import { rotatedFootprintCorners } from './map-geometry.mjs';

const colorForRegion = biome => ({
  urban: '#879079', 'art-deco': '#b49a79', coast: '#bea984', harbor: '#908d7a',
  suburban: '#738b6f', island: '#7d9771', airfield: '#9d9b88', farmland: '#98a06d',
  desert: '#ab8d62', mountain: '#777a72', forest: '#55785a', lake: '#5f8d90',
}[biome] || '#71846e');

const ROAD_CLASS_STYLES = Object.freeze({
  highway: Object.freeze({ color: '#252b28', width: 6.4 }),
  ramp: Object.freeze({ color: '#555a50', width: 3.2 }),
  arterial: Object.freeze({ color: '#343c38', width: 5.5 }),
  'main-street': Object.freeze({ color: '#424a45', width: 5.1 }),
  boulevard: Object.freeze({ color: '#424a45', width: 5.1 }),
  industrial: Object.freeze({ color: '#625b4b', width: 4.2 }),
  collector: Object.freeze({ color: '#555e57', width: 3.8 }),
  street: Object.freeze({ color: '#69736b', width: 2.8 }),
  local: Object.freeze({ color: '#69736b', width: 2.8 }),
  rural: Object.freeze({ color: '#9b8e70', width: 2.7 }),
  mountain: Object.freeze({ color: '#878b83', width: 2.7 }),
  scenic: Object.freeze({ color: '#b09a72', width: 2.9 }),
  causeway: Object.freeze({ color: '#c8b084', width: 3.4 }),
});

export function drawRegionalAtlas(ctx, {
  width, height, envelope, regions, roads, terrainImage, localToWorld,
  buildingBounds, scenicSpots, destinations, player, car, plane, boat, mission, destinationRoute, destinationName,
}) {
  const padX = 48;
  const padY = 36;
  const mapWidth = width - padX * 2;
  const mapHeight = height - padY * 2;
  const point = (x, z) => [
    padX + (x - envelope.minX) / (envelope.maxX - envelope.minX) * mapWidth,
    padY + (envelope.maxZ - z) / (envelope.maxZ - envelope.minZ) * mapHeight,
  ];

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#397b83';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(terrainImage, padX, padY, mapWidth, mapHeight);

  ctx.save();
  ctx.strokeStyle = 'rgba(225,232,213,.13)';
  ctx.fillStyle = 'rgba(232,239,223,.6)';
  ctx.font = '10px monospace';
  ctx.lineWidth = 1;
  for (let km = -4; km <= 4; km += 1) {
    const x = point(km * 1000, 0)[0];
    const z = point(0, km * 1000)[1];
    ctx.beginPath(); ctx.moveTo(x, padY); ctx.lineTo(x, height - padY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padX, z); ctx.lineTo(width - padX, z); ctx.stroke();
    if (km !== 0) {
      ctx.fillText(`${km > 0 ? '+' : ''}${km} km`, x + 3, height - padY + 15);
      ctx.fillText(`${km > 0 ? '+' : ''}${km} km`, 5, z - 3);
    }
  }
  ctx.restore();

  if (destinationRoute?.points?.length && destinationName) {
    const label = `WAYPOINT / ${destinationName} / ${(destinationRoute.distanceMeters / 1000).toFixed(1)} KM`;
    ctx.font = 'bold 11px monospace';
    const labelWidth = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(16,36,33,.88)';
    ctx.fillRect(padX + 8, padY + 8, labelWidth + 18, 24);
    ctx.fillStyle = '#c8ff70';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, padX + 17, padY + 20);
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
    ctx.lineWidth = edge.bridge ? 5 : style?.width ?? 3.2;
    ctx.stroke();
    if (edge.bridge) {
      ctx.strokeStyle = '#f0dfb7';
      ctx.lineWidth = 1;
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
        const bw = Math.max(1.4, building.w / 10_000 * mapWidth);
        const bh = Math.max(1.4, building.d / 10_000 * mapHeight);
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
  ctx.strokeStyle = '#f5f0dc'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p[0], p[1] - 12); ctx.lineTo(p[0], p[1] - 30); ctx.stroke();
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
    const z = envelope.maxZ - (row + 0.5) * stepZ;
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
