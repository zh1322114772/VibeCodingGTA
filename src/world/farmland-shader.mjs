/** Add scale-aware crop rows and pasture variation to existing terrain shading. */
export function installFarmlandShader(material) {
  if (!material || material.isMeshStandardMaterial !== true) {
    throw new TypeError('Farmland shading needs a standard material');
  }

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFarmWorldXZ;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFarmWorldXZ = uv * 180.0;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vFarmWorldXZ;
float farmHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 farmPoint = vFarmWorldXZ;
// Terrain UVs and region centers are both expressed in translated world metres.
float farmRadius = length((farmPoint - vec2(-3000.0, -400.0)) / vec2(1520.0, 1160.0));
float farmMask = 1.0 - smoothstep(0.78, 1.04, farmRadius);
vec2 farmWarp = 15.0 * vec2(
  sin(farmPoint.y * 0.0023 + sin(farmPoint.y * 0.006) * 0.42),
  sin(farmPoint.x * 0.0021 + sin(farmPoint.x * 0.006) * 0.38)
);
vec2 farmTile = (farmPoint + farmWarp + vec2(3000.0, 400.0)) / vec2(180.0, 140.0);
vec2 farmCell = floor(farmTile);
vec2 farmLocal = fract(farmTile);
float farmSeed = farmHash(farmCell);
float pastureSeed = farmHash(farmCell + vec2(19.7, 7.1));
vec3 cropColor = mix(vec3(0.08, 0.12, 0.045), vec3(0.16, 0.14, 0.06), farmSeed);
vec3 pastureColor = mix(vec3(0.07, 0.12, 0.045), vec3(0.14, 0.18, 0.07), pastureSeed);
float rowAngle = (farmSeed - 0.5) * 0.7;
vec2 fieldLocalMeters = (farmLocal - 0.5) * vec2(180.0, 140.0);
float rowDistance = abs(fract(dot(fieldLocalMeters, vec2(cos(rowAngle), sin(rowAngle))) * 0.36) - 0.5);
float cropRows = 1.0 - (1.0 - smoothstep(0.045, 0.17, rowDistance)) * 0.17;
float fieldEdge = min(min(farmLocal.x, 1.0 - farmLocal.x), min(farmLocal.y, 1.0 - farmLocal.y));
float hedgerow = 1.0 - smoothstep(0.008, 0.025, fieldEdge);
vec3 fieldColor = mix(pastureColor, cropColor * cropRows, step(0.3, pastureSeed));
fieldColor = mix(fieldColor, vec3(0.03, 0.05, 0.02), hedgerow * 0.58);
diffuseColor.rgb = mix(diffuseColor.rgb, fieldColor, farmMask * 0.9);`);
  };
  material.customProgramCacheKey = () => 'neon-coast-farmland-rows-v1';
  material.needsUpdate = true;
  return material;
}
