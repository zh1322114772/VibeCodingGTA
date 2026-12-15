import { frontageTargets, attachVisits, sidewalkStops } from './world/pedestrian-destinations.mjs';
import { pedestrianModels, walkerPool } from './world/pedestrian-model.mjs';
import { createMarkets } from './world/market-scenes.mjs';
import { createWoodlandLife } from './world/woodland-life.mjs';
import { createRoadPavingClipper } from './world/road-paving-clipper.mjs';
import { createRoadsideClearance, planPromenadePalms, palmCrownGeometry } from './world/promenade-palms.mjs';
import { urbanBloomGeometry, appendGardenBed, courtBorders, meadowPlants, gardenFlowerGeometry } from './world/urban-planting.mjs';
import { activitySummary, recordFinish } from './systems/activity-records.mjs';
import { authoredCourtyards, courtyardWorldCenters } from './world/authored-courtyards.mjs';
import { responsePlan } from './systems/response-plan.mjs';
import { linkedWalks, connectCrossing, planCrossingWalks, canEnterCrossing, stepCrossing } from './world/crossing-walks.mjs';
import { createTrafficNeighborhood, createSignalStopOffsets, trafficPace } from './world/traffic-pace.mjs';
import { sidewalkWalks, sidewalkPose, populateSidewalk, stepSidewalk } from './world/sidewalk-walks.mjs';
import { routes as regionalActivities } from './systems/regional-activities.mjs';
import { createCityAlert } from './systems/city-alert.mjs';
import * as THREE from 'three';
import asphaltTextureUrl from '../assets/textures/asphalt.png?url';
import artDecoFacadeTextureUrl from '../assets/textures/art-deco-facade.png?url';
import waterTextureUrl from '../assets/textures/water.png?url';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import { DialogueSystem } from './systems/dialogue.js';
import { PulseSystem } from './systems/pulse.js';
import { createJunctionClearance } from './world/road-markings.mjs';
import { createUrbanLaneMarkings } from './world/lane-markings.mjs';
import { facadeWindowGrid } from './world/facade-window-grid.mjs';
import { BRIDGE_MARKING_LIFT, LEGACY_BOARDWALK_SURFACES, splitBoardwalkQuad, REGIONAL_SIDEWALK_LIFT, ROAD_MARKING_LIFT, ROAD_SURFACE_LIFT, bridgeDeckHeightAtPoint, carTravelDirectionInWorldFromYaw, createBridgeDeckSurfaceSampler, createRoadCorridorIndex, isRoadCorridorClear, legacyBoardwalkSurfaceHeight, pointInRoadSurfaceQuad, regionalRoadMarkingHeight, regionalRoadSurfaceHeight, regionalWalkableSurfaceHeight, resolveCameraBelowBridgeDecks, roadHalfWidth, roadSurfaceOffsets } from './world/road-surface.mjs';
import { createBridgeSiteClearance } from './world/bridge-site-clearance.mjs';
import { bridgeSupportCollisionBound, layoutBridgeSupports } from './world/bridge-supports.mjs';
import { bridgeGuardrailCollisionBound, layoutBridgeGuardrails } from './world/bridge-guardrails.mjs';
import { generateSidewalkStreetlights, isClearOfStreetlightTrees } from './world/street-furniture.mjs';
import { generateUrbanStreetFurniture } from './world/urban-street-furniture.mjs';
import { generateSidewalkStreetTreeSites, isStreetTreeClearOfBuildings, createStreetTreeBuildingIndex, streetTreeHeight } from './world/street-trees.mjs';
import { createCrosswalksForPrefixes, crosswalkStripeOffsets } from './world/crosswalks.mjs';
import { createIntersectionAprons } from './world/intersection-aprons.mjs';
import { buildingCollisionVolumes, blocksWalking, blocksVehicle } from './world/building-collision.mjs';
import { AIRCRAFT_COLLISION_FOOTPRINT, aircraftOverlapsCollisionVolumes } from './world/aircraft-collision.mjs';
import { probeCollision } from './world/collision-probe.mjs';
import { createCollisionBoundsIndex } from './world/collision-bounds-index.mjs';
import { createUrbanFurnishingCollisionBoundsByChunk } from './world/urban-furnishing-collision.mjs';
import { queryCollisionOverlayBounds } from './world/collision-overlay-query.mjs';
import { createCollisionOverlayGeometry } from './world/collision-overlay-geometry.mjs';
import { residentialHouseLayout } from './world/residential-architecture.mjs';
import { regionalBuildingMapBound } from './world/building-map-bounds.mjs';
import { buildFacadePanelGeometryDataIncrementally, createBuildingFacadePanels } from './world/facade-panels.mjs';
import { buildStorefrontSignGeometryDataIncrementally, createStorefrontSign, createStorefrontSignAtlas } from './world/storefront-signs.mjs';
import { createNeonMileForecourt, createStorefrontPlanters } from './world/storefront-planters.mjs';
import { apartmentBalconyLevel, createCommercialBalconies } from './world/commercial-balconies.mjs';
import { shouldUseCommercialFacadeBay } from './world/commercial-facade-bays.mjs';
import { createUrbanRooftopCrown } from './world/urban-rooftop-crowns.mjs';
import { createUrbanRoofEquipment } from './world/urban-roof-equipment.mjs';
import { urbanRoofCapDimensions, urbanRoofCrownTiers } from './world/urban-roof-cap.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingShellGeometryData, urbanBuildingVariantForParcel } from './world/urban-building-massing.mjs';
import { facadeWindowGlazingPose, windowEmissiveIntensity } from './world/facade-window-glazing.mjs';
import { createFacadeVisibilityPass } from './world/facade-visibility.mjs';
import { groupFacadeDetailsByCell } from './world/facade-detail-cell-groups.mjs';
import { createUrbanFacadeTexture, urbanFacadeSurfaceStyle } from './world/urban-facade-surface.mjs';
import { DEFAULT_NEW_GAME_START, findSafeNewGameSpawn } from './world/new-game-start.mjs';
import { porchIndex } from './world/porch-steps.mjs';
import { frontWindows, houseFrontage } from './world/house-frontage.mjs';
import { districtEntrance, entranceFooting } from './world/district-entrances.mjs';
import { createUrbanFacadeRelief } from './world/urban-facade-relief.mjs';
import { cameraRelativeFootMovement, footYawFromDisplacement, resolveFootMovementStep } from './world/on-foot-controls.mjs';
import { pedestrianObstacleRefreshSeconds } from './world/ai-scheduling.mjs';
import { isWalkableWorldPoint } from './world/walkability.mjs';
import { buildRenderedTerrainHeightGrid, findLandSideBoundaryPoint, sampleClippedTriangulatedGridHeight } from './world/terrain-surface.mjs';
import { planLane, lanePose, chooseClearExit, supportsPassing } from './world/traffic-lanes.mjs';
import { createLocalTrafficGraph, createLocalTrafficState, createRegionalTrafficAssignments, advanceLocalTraffic, sampleLocalTrafficPose, selectRoadsBySourceIds, shouldYieldAtJunction } from './world/local-traffic.mjs';
import { createTrafficInstanceBatches } from './world/traffic-instance-batches.mjs';
import { planTrafficSignalSites } from './world/traffic-signal-sites.mjs';
import { selectVisibleTrafficSignals } from './world/traffic-signal-culling.mjs';
import { createTrafficSignalPlan, createRuralStopPlan, createRoundaboutYieldPlan, ruralStopSignPlacement, shouldStopForRuralControl, shouldStopForTrafficSignal, shouldYieldForRoundabout, trafficNodeKey, trafficSignalPhase } from './world/intersection-controls.mjs';
import { createSanAmaroRoundaboutMarkings, SAN_AMARO_ROUNDABOUT_CENTER, SAN_AMARO_ROUNDABOUT_ID, SAN_AMARO_ROUNDABOUT_ISLAND_POINTS, SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS, SAN_AMARO_ISLAND_LANDSCAPING } from './world/san-amaro-roundabout.mjs';
import { WESTBROOK_STREETS } from './world/westbrook-roads.mjs';
import { createEntryPathMask } from './world/entry-path-mask.mjs';
import { damagePlayerHealth, MAX_PLAYER_HEALTH, normalizePlayerHealth, playerImpactDamage, purchaseHealthKit } from './gameplay/player-health.mjs';
import { stepAircraftAltitude } from './systems/aircraft-flight.mjs';
import { RAIN_FRUSTUM_RADIUS, updateAnchoredFrustumSphere } from './gameplay/dynamic-frustum-bounds.mjs';
import { MissionSystem } from './systems/mission.js?v=ridge-trail-goal-2';
import { DEFAULT_SETTINGS, normalizeSettings, SETTINGS_KEY, SaveSystem } from './systems/save.mjs';
import { createAtlasTerrainCanvas, createRegionalAtlasProjection, drawRegionalAtlas, nearestRegionalAtlasDestination, REGIONAL_ATLAS_MAX_ZOOM, REGIONAL_ATLAS_MIN_ZOOM } from './world/atlas.mjs';
import { groundSurfaceVertexPositions } from './world/ground-surface-vertices.mjs';
import { urbanBlockFurnishingParts } from './world/urban-block-furnishing-parts.mjs';
import { portYardCollisionBounds, portYardSceneYaw } from './world/port-yard-details.mjs';
import { playerWorldMarkerMapRotation, rotatedFootprintCorners, worldYawToLegacy } from './world/map-geometry.mjs';
import { minimapRoadCullMarginMeters, minimapRoadWidthPixels, polylineIntersectsBounds, worldToMinimapCanvas } from './ui/map-geometry.mjs';
import { sampleMinimapLandMask } from './ui/minimap-terrain.mjs';
import { createMinimapBuildingIndex } from './ui/minimap-building-index.mjs';
import { LEGACY_WORLD_BOUNDS, REGIONS, ROAD_EDGES, WORLD_MANIFEST, isLegacyBay, isLegacyGroundWorldArea, isWorldLand, isWorldRoad, legacyToWorld, sampledLandAreaKm2, worldElevation, worldToLegacy } from './world/manifest.mjs';
import { coastalWeather, weatherFog } from './world/coastal-weather.mjs';
import { getRegionLabelAtLegacyPosition, streetRegionAt } from './world/region-label.mjs';
import { chunkAddress, WORLD_GRID } from './world/grid.mjs';
import { roadLengthMeters } from './world/roads.mjs';
import { BUILDING_PARCELS, getDevelopedAreaKm2, roofSilhouetteAllowance } from './world/buildings.mjs';
import { createBuildingFoundationSegments } from './world/building-foundations.mjs';
import { blendLegacyEdgeElevation } from './world/terrain-edge.mjs';
import { farmlandTerrainColor, forestFloorTerrainColor, mountainTerrainColor } from './world/terrain-appearance.mjs';
import { installFarmlandShader } from './world/farmland-shader.mjs';
import { createRoadJunctionPavementPatches } from './world/road-junction-pavement.mjs';
import { shouldRetainWorldChunk, worldChunkRetainedContentCount } from './world/world-chunk-content.mjs';
import { chooseIncrementalStreamingBudget, chooseStreamingRadii, chooseTerrainActivationConcurrency, limitTitleScreenChunkActivation } from './world/streaming-policy.mjs';
import { planWorldChunkActivation } from './world/world-chunk-activation.mjs';
import { classifyChunkLodWithHysteresis, distanceToExpandedChunkBounds } from './world/world-chunk-lod.mjs';
import { ChunkLodTransitionQueue } from './world/chunk-lod-transition-queue.mjs';
import { IncrementalBuildQueue } from './world/incremental-build-queue.mjs';
import { populateInstanceBatches } from './world/instanced-mesh-batches.mjs';
import { groupInstancesByChunk, spatialBinIndex, worldCellAddress } from './world/spatial-instance-batches.mjs';
import { createFixedStepClock, FIXED_SIMULATION_STEP_SECONDS } from './core/fixed-step-clock.mjs';
import { createRenderPoseBuffer } from './core/render-pose-buffer.mjs';
import { buildPortYardInstanceStage } from './world/port-yard-instance-build.mjs';
import { buildRegionalBuildingProxyStage } from './world/regional-building-proxy-stage.mjs';
import { createRegionalBuildingProxyFacades } from './world/regional-building-proxy-facades.mjs';
import { isRegionalBuildingProxyTargetCurrent } from './world/regional-building-proxy-lod.mjs';
import { buildRegionalRoadMeshStage, hasRegionalRoadMeshStageData, isRegionalRoadTileBuildCurrent } from './world/regional-road-mesh-stage.mjs';
import { chooseFogDistances, chooseRenderCameraFar, chooseRenderCameraNear } from './world/render-distance-policy.mjs';
import { buildTerrainChunkSurface } from './world/terrain-chunk-surface.mjs';
import { buildTerrainChunkGeometryData } from './world/terrain-chunk-geometry-data.mjs';
import { recordSlowBuildStepSample } from './world/slow-build-step-samples.mjs';
import { generateVertexNormals } from './world/resumableVertexNormals.mjs';
import { shouldDeferTreeLodPromotion } from './world/tree-lod-warmup.mjs';
import { retryMissingTreeLodBuilds } from './world/retry-missing-tree-lod-builds.mjs';
import { shouldScanChunkLod } from './world/chunk-lod-scan-cadence.mjs';
import { planRegionalBuildingLodInstances } from './world/regional-building-lod.mjs';
import { residentialYardPlanting, ruralParcelPlanting } from './world/neighborhood-landscape.mjs';
import { DESTINATIONS } from './world/destinations.mjs';
import { EXTRA_SCENIC_SPOTS } from './world/extra-scenic-spots.mjs';
import { getNextRouteInstruction, nearestRegionId, planDirectRoute, planRegionalRoute } from './world/routing.mjs';
import { LANDMARKS, LANDMARK_STYLES } from './world/landmarks.mjs';
import { createCinemaLandmarkGeometry } from './world/cinema-landmark-geometry.mjs';
import { clampInteriorPoint, interiorWorldPoint, isAtInteriorDoor, nearestInteriorEntrance, PUBLIC_INTERIORS } from './world/interiors.mjs';
import { FLOWER_ARCHETYPES, SHRUB_ARCHETYPES, TREES, TREE_ARCHETYPES } from './world/vegetation.mjs';
import { TREE_TRUNK, treeTrunkBound } from './world/tree-trunk.mjs';
import { treeStructuralRecipe, treeStructuralVariant } from './world/tree-structural-variants.mjs';
import { generateForestFloorLogs } from './world/forest-floor.mjs';
import { generateFlowerClustersAsync, generateGroundCoverAsync } from './world/ground-cover-generation.mjs';
import { buildPastureFenceSections, generateFarmFields, generateFarmOrchardTrees, groupFarmFieldsByChunk } from './world/farm-fields.mjs';
import { buildFarmFieldChunkData } from './world/farm-field-mesh-data.mjs';
import { forestUnderstoryScaleAt, groundCoverPlantAt, groundCoverPlantCount, packGroundCoverByChunk } from './world/ground-cover-payload.mjs';
import { worldRenderCellKey } from './world/render-cells.mjs';
import { VehicleAudioSystem } from './systems/vehicle-audio.js?v=pause-audio-v1';
import { resolveCameraObstruction, resolveCameraObstructionWithOrbit } from './systems/camera-collision.mjs';
import { easeCameraFollowDistance } from './systems/camera-follow-distance.mjs';
import { createFrameTimeSamples } from './systems/frame-time-samples.mjs';
import { getOnFootSpeed } from './gameplay/on-foot-movement.mjs';
import { findSafeVehiclePosition, roadsideRestartCondition } from './gameplay/vehicle-recovery.mjs';
import { getVehicleServicePrice, purchaseVehicleService } from './gameplay/vehicle-service.mjs';
import { resolveCollisionProbeActorY } from './world/collision-probe-height.mjs';
import { selectBridgeSurfaceLatch } from './world/bridge-surface-latch.mjs';
import { engineVehiclePerformance, getVehicleClass, nextVehicleClass, roadVehiclePerformance, roadSteeringAuthority, stepRoadVehicle, vehicleHalfExtents, VEHICLE_CLASSES } from './gameplay/vehicle-classes.mjs';
import { vehicleBodiesOverlap, vehicleMoveBlocked } from './gameplay/vehicle-contact.mjs';
import { ackermannSteeringAngles, sampleVehicleSurfacePose, vehicleHasSupportSurface } from './gameplay/vehicle-surface-pose.mjs';
import { resolveOnFootSurfacePose } from './gameplay/on-foot-surface-pose.mjs';
import { firstVehicleContact } from './gameplay/vehicle-sweep.mjs';
import { getVehicleBodyStyle } from './gameplay/vehicle-body-styles.mjs';
import { getVehicleMeshProfile, VEHICLE_MESH_PROFILES, VEHICLE_WHEEL_CENTER_Y_METERS, VEHICLE_WHEEL_RADIAL_SEGMENTS, VEHICLE_WHEEL_RADIUS_METERS } from './gameplay/vehicle-mesh-profiles.mjs';
import { vehicleWheelAngularVelocity } from './world/vehicle-wheel-motion.mjs';
import { findNearestStoppedTrafficVehicle, matchingParkedSource, transferStoppedTrafficVehicle } from './gameplay/vehicle-ownership.mjs';
import { createParkedVehicleRoadIndex, generateParkedVehicleSites } from './gameplay/parked-vehicle-sites.mjs';
import { createParkedVehicleRenderPools, includeParkedVehicleRenderInstanceBounds, resetParkedVehicleRenderBounds, updateParkedVehicleRenderInstance } from './gameplay/parked-vehicle-rendering.mjs';
import { blocksVehicleAgainstParkedVehicle, blocksWalkingAgainstParkedVehicle, parkedVehicleCollisionVolume } from './gameplay/parked-vehicle-collision.mjs';
import { retryMissingCourtyardBuilds } from './world/courtyard-build-retry.mjs';
import { createCommercialPublicSpacePlan } from './world/commercial-public-space.mjs';

function* setGeometryVertexNormalsIncrementally(geometry, phasePrefix) {
  const position = geometry.getAttribute('position');
  if (!position || position.itemSize !== 3) throw new TypeError('Generated geometry needs xyz positions');
  const steps = generateVertexNormals(position.array, geometry.index?.array ?? null);
  for (;;) {
    const step = steps.next();
    if (step.done) {
      const normal = new THREE.BufferAttribute(step.value, 3);
      normal.needsUpdate = true;
      geometry.setAttribute('normal', normal);
      return;
    }
    yield {
      phase: `${phasePrefix}-${step.value.phase}`,
      completed: step.value.completed,
      total: step.value.total,
    };
  }
}

const CHUNK_LOD_CONTENT_PADDING_METRES = 30;
const COMMERCIAL_COURTYARD_PLANS = BUILDING_PARCELS.map(parcel => createCommercialPublicSpacePlan(parcel, WORLD_MANIFEST.seed))
  .filter(Boolean)
  .map(plan => {
    const center = worldToLegacy(plan.center[0], plan.center[1]);
    return Object.freeze({
      ...plan,
      center: Object.freeze([center.x, center.z]),
      rotation: worldYawToLegacy(plan.rotation),
    });
  });
const REGIONAL_COURTYARD_PLANS = Object.freeze([
  ...authoredCourtyards,
  ...COMMERCIAL_COURTYARD_PLANS,
]);

    let inInterior=false,activeInterior=null,savedInteriorCamera=null;
    const vehicleAudio=new VehicleAudioSystem();window.__vehicleAudioState=()=>vehicleAudio.state;window.__environmentState=()=>({waterOffset:waterTexture.offset.toArray(),worldWaterOffset:worldWaterTexture.offset.toArray()});

    const mount = document.querySelector('#scene');
    const scene = new THREE.Scene(); const skyColor=new THREE.Color('#91c0cb');scene.background=skyColor;scene.fog=new THREE.Fog(skyColor,900,1780);const worldFrustumMeshes=[];
    const sky=new Sky();sky.scale.setScalar(14000);sky.material.uniforms.turbidity.value=8;sky.material.uniforms.rayleigh.value=2.4;sky.material.uniforms.mieCoefficient.value=.006;sky.material.uniforms.mieDirectionalG.value=.82;const cloudTint=new THREE.Color(),skyCover={value:0};
    sky.material.uniforms.skyCover=skyCover;
    sky.material.uniforms.cloudTint={value:cloudTint};
    sky.material.fragmentShader='uniform float skyCover; uniform vec3 cloudTint;\n'+sky.material.fragmentShader.replace(
      '#include <tonemapping_fragment>',`
        float elevationMix = smoothstep(0.,.65,direction.y);
        vec3 ceiling = cloudTint * (1.0 - .38 * elevationMix);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, ceiling, skyCover);
        #include <tonemapping_fragment>`);
    scene.add(sky);const skySunDirection=new THREE.Vector3();
    const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22; mount.appendChild(renderer.domElement);
    const QUALITY_PROFILES={low:{pixelRatio:.85,high:300,mid:760,far:2200,plants:800,shadows:false},medium:{pixelRatio:1.25,high:450,mid:1100,far:3000,plants:1050,shadows:true},high:{pixelRatio:1.75,high:600,mid:1450,far:3800,plants:1400,shadows:true}};let qualityMode='medium';
    function applyQuality(value){qualityMode=QUALITY_PROFILES[value]?value:'medium';const profile=QUALITY_PROFILES[qualityMode];renderer.setPixelRatio(Math.min(devicePixelRatio,profile.pixelRatio));renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=profile.shadows;updateTreeVisibility(avatar.group.position.x,avatar.group.position.z,true)}
    const nightSky=new THREE.Color('#14243c'),daySky=new THREE.Color('#91c0cb');
    const hemisphere=new THREE.HemisphereLight('#e6f7ff','#626450',2.05);scene.add(hemisphere);
    const sun = new THREE.DirectionalLight('#fff1d3', 3.0); sun.position.set(-65, 110, 42); sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;sun.shadow.camera.near=.5;sun.shadow.camera.far=280;sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun,sun.target);
    const mat = (color, rough=.82) => new THREE.MeshStandardMaterial({ color, roughness:rough });
    const worldInstanceChunking={chunkSize:WORLD_GRID.chunkSize,originX:WORLD_MANIFEST.envelope.minX,originZ:WORLD_MANIFEST.envelope.minZ,columns:WORLD_GRID.columns,rows:WORLD_GRID.rows},urbanFurnishingCellChunking={...worldInstanceChunking,cellsPerChunk:2};
    const worldInstanceBuckets=(entries,getPosition)=>groupInstancesByChunk(entries,{...worldInstanceChunking,getPosition});
    function registerWorldFrustumMesh(mesh,category,chunkId){mesh.name=`${category}:${chunkId}`;worldFrustumMeshes.push({mesh,category,chunkId});scene.add(mesh)}
    const box = new THREE.BoxGeometry(1,1,1); const sphere = new THREE.SphereGeometry(1,12,10); const cyl = new THREE.CylinderGeometry(.5,.5,1,10);const foliageGeo=new THREE.IcosahedronGeometry(1,1),foliageMats=['#3d6849','#497951','#55845a','#426f4c'].map(c=>mat(c));
    function block(parent, geo, material, pos, scale, cast=true) { const m=new THREE.Mesh(geo,material); m.position.set(...pos); m.scale.set(...scale); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m; }

    const textureLoader=new THREE.TextureLoader();
    function cityTexture(path,repeatX,repeatY){const t=textureLoader.load(path,loaded=>{loaded.colorSpace=THREE.SRGBColorSpace;loaded.needsUpdate=true;});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);return t;}
    const asphaltTexture=cityTexture(asphaltTextureUrl,22,1.4);
    const waterTexture=cityTexture(waterTextureUrl,14,5);
    const decoTexture=textureLoader.load(artDecoFacadeTextureUrl,loaded=>{loaded.colorSpace=THREE.SRGBColorSpace;loaded.needsUpdate=true;});decoTexture.wrapS=THREE.RepeatWrapping;decoTexture.wrapT=THREE.RepeatWrapping;
    const grassCanvas=document.createElement('canvas');grassCanvas.width=grassCanvas.height=256;const grassCtx=grassCanvas.getContext('2d');grassCtx.fillStyle='#748868';grassCtx.fillRect(0,0,256,256);for(let i=0;i<10000;i++){const x=(i*73)%256,y=(i*151)%256,shade=(i*29)%42,alpha=.12+(i%5)*.035;grassCtx.fillStyle=`rgba(${78+shade},${103+shade},${62+shade},${alpha})`;grassCtx.fillRect(x,y,1+(i%3),1+(i%2));}const grassTexture=new THREE.CanvasTexture(grassCanvas);grassTexture.colorSpace=THREE.SRGBColorSpace;grassTexture.wrapS=grassTexture.wrapT=THREE.RepeatWrapping;grassTexture.repeat.set(8,6);grassTexture.anisotropy=8;const grassMaterial=new THREE.MeshStandardMaterial({color:'#b7c2a0',map:grassTexture,roughness:1});

    // The regional terrain starts 12 cm above the city grass. Overlap it
    // at the three land edges to hide the exposed ocean at shallow angles.
    // Keep the original bay shoreline at local z = -260.
    const grassOverlap=3;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1620+2*grassOverlap,1290+grassOverlap),grassMaterial);
    ground.rotation.x=-Math.PI/2; ground.position.set(0,-.12,385+grassOverlap/2); ground.receiveShadow=true; scene.add(ground);
    const hardscapeCanvas=document.createElement('canvas');hardscapeCanvas.width=hardscapeCanvas.height=128;const hardscapeContext=hardscapeCanvas.getContext('2d');hardscapeContext.fillStyle='#b8b1a4';hardscapeContext.fillRect(0,0,128,128);for(let row=0;row<4;row++)for(let column=0;column<4;column++){const x=column*32+(row%2)*16,y=row*32;hardscapeContext.fillStyle=(row+column)%2?'#c0b9ac':'#b4ad9f';hardscapeContext.fillRect(x+1,y+1,30,30);hardscapeContext.strokeStyle='#928c81';hardscapeContext.lineWidth=2;hardscapeContext.strokeRect(x+1,y+1,30,30)}const hardscapeTexture=new THREE.CanvasTexture(hardscapeCanvas);hardscapeTexture.colorSpace=THREE.SRGBColorSpace;hardscapeTexture.wrapS=hardscapeTexture.wrapT=THREE.RepeatWrapping;hardscapeTexture.repeat.set(.2,.2);hardscapeTexture.anisotropy=4;
    const meadowTexture=grassTexture.clone();meadowTexture.repeat.set(.075,.075);meadowTexture.anisotropy=8;
    const blockSurfaceMaterials={
      building:new THREE.MeshStandardMaterial({color:'#a19580',map:hardscapeTexture,roughness:.94}),
      forecourt:new THREE.MeshStandardMaterial({color:'#a99375',map:hardscapeTexture,roughness:.94}),
      'ground-hardscape':new THREE.MeshStandardMaterial({color:'#c1b9a9',map:hardscapeTexture,roughness:.94}),
      'vacant-land':new THREE.MeshStandardMaterial({color:'#748166',roughness:1}),
      park:new THREE.MeshStandardMaterial({color:'#718565',roughness:1}),
      'landscape-meadow':new THREE.MeshStandardMaterial({color:'#c7d2b5',map:meadowTexture,roughness:1,side:THREE.DoubleSide}),
      civic:new THREE.MeshStandardMaterial({color:'#a99e8a',roughness:.96}),
      service:new THREE.MeshStandardMaterial({color:'#77746c',roughness:.98}),
      'pedestrian-path':new THREE.MeshStandardMaterial({color:'#c8b99f',map:hardscapeTexture,roughness:.94}),
    };
    const urbanBlockLayoutStartedAt=performance.now();let urbanBlockLayoutInstalledAtMs=0,urbanBlockLayoutInstallMs=0,urbanBlockLayoutInstallWorkMs=0,urbanBlockLayoutMaxSliceMs=0,urbanBlockLayoutYieldCount=0,urbanBlockLayoutWorkerMetrics=null,urbanBlockLayoutWorkerResponseMs=0;
    function planUrbanBlockLayoutInWorker(courtyardCenters){return new Promise((resolve,reject)=>{const worker=new Worker(new URL('./world/urban-block-layout.worker.mjs',import.meta.url),{type:'module'}),finish=(callback,value)=>{worker.terminate();callback(value)};worker.addEventListener('message',event=>event.data?.error?finish(reject,new Error(event.data.error)):finish(resolve,event.data),{once:true});worker.addEventListener('error',event=>finish(reject,event.error??new Error('Urban block planning worker failed')),{once:true});worker.postMessage({courtyardCenters,asset:typeof __CITY_LAYOUT__==='string'
        ? new URL(import.meta.env.BASE_URL+__CITY_LAYOUT__,document.baseURI).href:null})})}
    const urbanBlockLayoutPromise=planUrbanBlockLayoutInWorker(courtyardWorldCenters).then(layout=>{urbanBlockLayoutWorkerMetrics=layout.planningMetrics??null;urbanBlockLayoutWorkerResponseMs=performance.now()-urbanBlockLayoutStartedAt;return layout});
    let urbanBlockFaces=[],urbanBlockFurnishingPlan=[],urbanPublicSurfacePlans=[],portYardDetailPlan=[],urbanBlockLayoutReady=false;
    const urbanBlockSurfacePartsByUse=new Map(),groundAlignedSurfaceGeometry=[];
    const urbanFurnishingMaterials={stone:mat('#9c9586'),lightStone:mat('#c0b49d'),metal:mat('#505854'),bronze:mat('#8e7251'),mulch:mat('#71583f'),foliage:mat('#49754f'),foliageLight:mat('#6d8952'),flowerBase:mat('#557a4c'),flowerPink:mat('#d18d9a'),flowerGold:mat('#e0bd65'),flowerCream:mat('#eadfc2'),water:new THREE.MeshStandardMaterial({color:'#70afb0',roughness:.24,metalness:.16,transparent:true,opacity:.82}),lamp:new THREE.MeshStandardMaterial({color:'#e8d69b',emissive:'#b98f4a',emissiveIntensity:.34,roughness:.52})};
    // Only opaque surfaces with identical shader, roughness and shadow flags
    // can share instance colours. Keep emissive, water and tree materials separate.
    const tintedSurfaces=new Set(['stone','lightStone','metal','bronze','mulch','foliage','foliageLight']);
    urbanFurnishingMaterials.tinted=mat('#ffffff');
    const bloomMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});
    const urbanFurnishingGeometries={bloom:urbanBloomGeometry(THREE),box,cylinder:cyl,foliage:foliageGeo},urbanFurnishingBatches=new Map(),urbanFurnishingPartMatrix=new THREE.Matrix4(),urbanFurnishingPartRotation=new THREE.Quaternion(),urbanFurnishingRootRotation=new THREE.Quaternion(),urbanFurnishingRootScale=new THREE.Vector3(1,1,1),urbanFurnishingPartPosition=new THREE.Vector3(),urbanFurnishingPartScale=new THREE.Vector3(),urbanFurnishingRootPosition=new THREE.Vector3();
    async function installUrbanBlockLayout(layout){
      const installStartedAt=performance.now();let sliceStartedAt=performance.now(),installWorkMs=0,maxSliceMs=0,yieldCount=0;
      async function yieldWhenOverBudget(){const sliceMs=performance.now()-sliceStartedAt;if(sliceMs<6)return;installWorkMs+=sliceMs;maxSliceMs=Math.max(maxSliceMs,sliceMs);await new Promise(resolve=>requestAnimationFrame(resolve));yieldCount++;sliceStartedAt=performance.now()}
      urbanBlockFaces=layout.urbanBlockFaces;urbanBlockFurnishingPlan=layout.urbanBlockFurnishingPlan;urbanPublicSurfacePlans=layout.urbanPublicSurfacePlans;
      portYardDetailPlan=layout.portYardDetailPlan;
      for(const surfacePlan of urbanPublicSurfacePlans){
        for(const tile of surfacePlan.tiles){
          const worldCenter=tile.reduce((center,point)=>[center[0]+point[0]/tile.length,center[1]+point[1]/tile.length],[0,0]),address=chunkAddress(worldCenter[0],worldCenter[1]);if(!address)continue;
          const bucketKey=surfacePlan.use+':'+address.column+':'+address.row,bucket=urbanBlockSurfacePartsByUse.get(bucketKey)||{use:surfacePlan.use,positions:[],uvs:[],indices:[]},offset=bucket.positions.length/3;
          for(const [x,z] of tile){const local=worldToLegacy(x,z);bucket.positions.push(local.x,0,local.z);bucket.uvs.push(local.x,local.z)}
          bucket.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);urbanBlockSurfacePartsByUse.set(bucketKey,bucket);await yieldWhenOverBudget();
        }
        for(const tile of surfacePlan.pathQuads??[]){
          const worldCenter=tile.reduce((center,point)=>[center[0]+point[0]/tile.length,center[1]+point[1]/tile.length],[0,0]),address=chunkAddress(worldCenter[0],worldCenter[1]);if(!address)continue;
          const bucketKey='pedestrian-path:'+address.column+':'+address.row,bucket=urbanBlockSurfacePartsByUse.get(bucketKey)||{use:'pedestrian-path',positions:[],uvs:[],indices:[]},offset=bucket.positions.length/3;
          for(const [x,z] of tile){const local=worldToLegacy(x,z);bucket.positions.push(local.x,0,local.z);bucket.uvs.push(local.x,local.z)}
          bucket.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);urbanBlockSurfacePartsByUse.set(bucketKey,bucket);await yieldWhenOverBudget();
        }
        for(const quad of surfacePlan.landscapeQuads??[]){
          const worldCenter=quad.points.reduce((center,point)=>[center[0]+point[0]/quad.points.length,center[1]+point[1]/quad.points.length],[0,0]),address=chunkAddress(worldCenter[0],worldCenter[1]);if(!address)continue;
          const bucketKey='landscape-meadow:'+address.column+':'+address.row,bucket=urbanBlockSurfacePartsByUse.get(bucketKey)||{use:'landscape-meadow',positions:[],uvs:[],indices:[]},offset=bucket.positions.length/3;
          for(const [x,z] of quad.points){const local=worldToLegacy(x,z);bucket.positions.push(local.x,0,local.z);bucket.uvs.push(local.x,local.z)}
          bucket.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
          urbanBlockSurfacePartsByUse.set(bucketKey,bucket);await yieldWhenOverBudget();
        }
        await yieldWhenOverBudget();
      }
      for(const [key,bucket] of urbanBlockSurfacePartsByUse){
        const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(bucket.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(bucket.uvs,2));geometry.setIndex(bucket.indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
        const surface=new THREE.Mesh(geometry,blockSurfaceMaterials[bucket.use]);surface.receiveShadow=true;surface.userData={kind:'urban-block-surfaces',landUse:bucket.use,chunkKey:key};scene.add(surface);
        const surfaceLift=bucket.use==='pedestrian-path' ? .055 : .03;if(renderedTerrainGrid){const position=geometry.attributes.position;groundSurfaceVertexPositions(position.array,terrainHeight,surfaceLift);position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()}else groundAlignedSurfaceGeometry.push({geometry,lift:surfaceLift});await yieldWhenOverBudget();
      }
      for(const feature of urbanBlockFurnishingPlan){
        const local=worldToLegacy(feature.position.x,feature.position.z),address=chunkAddress(feature.position.x,feature.position.z),cellAddress=worldCellAddress(feature.position.x,feature.position.z,urbanFurnishingCellChunking);if(!address||!cellAddress)continue;
        urbanFurnishingRootPosition.set(local.x,terrainHeight(local.x,local.z),local.z);urbanFurnishingRootRotation.setFromEuler(new THREE.Euler(0,worldYawToLegacy(feature.rotation),0));
        const rootMatrix=new THREE.Matrix4().compose(urbanFurnishingRootPosition,urbanFurnishingRootRotation,urbanFurnishingRootScale);
        const parts=urbanBlockFurnishingParts(feature);
        for(const part of parts){
          const material=part.geometry==='bloom' ? 'bloom'
            : tintedSurfaces.has(part.material) ? 'tinted' : part.material;
          const key=`${cellAddress.key}:${part.geometry}:${material}`,bucket=urbanFurnishingBatches.get(key)||{column:cellAddress.column,row:cellAddress.row,cellColumn:cellAddress.cellColumn,cellRow:cellAddress.cellRow,cellSize:cellAddress.cellSize,geometry:part.geometry,material,matrices:[],featureKinds:new Set()};
          urbanFurnishingPartPosition.set(...part.position);urbanFurnishingPartScale.set(...part.scale);urbanFurnishingPartMatrix.compose(urbanFurnishingPartPosition,urbanFurnishingPartRotation,urbanFurnishingPartScale);
          if(material!==part.material)(bucket.colors??=[]).push(urbanFurnishingMaterials[part.material].color);
          bucket.matrices.push(rootMatrix.clone().multiply(urbanFurnishingPartMatrix));bucket.featureKinds.add(feature.kind);urbanFurnishingBatches.set(key,bucket);
        }
        const treePart=feature.kind==='tree'?parts[0]:null,width=treePart?Math.max(.32,treePart.scale[0]*.24):feature.width,depth=treePart?Math.max(.32,treePart.scale[2]*.24):feature.depth,bounds={id:feature.id,x:local.x,z:local.z,w:width,d:depth,width,depth,h:treePart?treePart.scale[1]*.72:feature.height,y:terrainHeight(local.x,local.z),rotation:worldYawToLegacy(feature.rotation)},addressKey=`${address.column}:${address.row}`,boundBucket=regionalPlantersByChunk.get(addressKey)||[];if(feature.blocksMovement!==false){boundBucket.push(bounds);regionalPlantersByChunk.set(addressKey,boundBucket);indexCollisionBound(bounds)}await yieldWhenOverBudget();
      }
      for(const [key,bucket] of urbanFurnishingBatches){
         const mesh=new THREE.InstancedMesh(urbanFurnishingGeometries[bucket.geometry],bucket.material==='bloom'?bloomMaterial:urbanFurnishingMaterials[bucket.material],bucket.matrices.length);
         for(let index=0;index<bucket.matrices.length;index++)mesh.setMatrixAt(index,bucket.matrices[index]);
         if(bucket.colors)bucket.colors.forEach((color,index)=>mesh.setColorAt(index,color));
         mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=bucket.material!=='bloom'&&bucket.material!=='flowerBase';mesh.receiveShadow=bucket.material!=='tree'&&mesh.castShadow;mesh.computeBoundingSphere();
        mesh.name=`urban-block-furnishing-${key}`;mesh.userData={kind:'urban-block-furnishing-batch',chunkKey:`${bucket.column}:${bucket.row}`,cellIndex:[bucket.cellColumn,bucket.cellRow],cellSize:bucket.cellSize,featureKinds:[...bucket.featureKinds].sort(),instanceCount:bucket.matrices.length};scene.add(mesh);await yieldWhenOverBudget();
      }
      for(const feature of portYardDetailPlan){
        const local=worldToLegacy(feature.position.x,feature.position.z),address=chunkAddress(feature.position.x,feature.position.z);if(!address)continue;
        const bounds=portYardCollisionBounds(feature,{x:local.x,z:local.z,y:terrainHeight(local.x,local.z)}),key=`${address.column}:${address.row}`,boundBucket=regionalPlantersByChunk.get(key)||[],detailBucket=portYardDetailsByChunk.get(key)||[];
        boundBucket.push(bounds);regionalPlantersByChunk.set(key,boundBucket);detailBucket.push(feature);portYardDetailsByChunk.set(key,detailBucket);indexCollisionBound(bounds);await yieldWhenOverBudget();
      }
      const finalSliceMs=performance.now()-sliceStartedAt;installWorkMs+=finalSliceMs;maxSliceMs=Math.max(maxSliceMs,finalSliceMs);urbanBlockLayoutInstallWorkMs=installWorkMs;urbanBlockLayoutMaxSliceMs=maxSliceMs;urbanBlockLayoutYieldCount=yieldCount;urbanBlockLayoutInstallMs=performance.now()-installStartedAt;urbanBlockLayoutInstalledAtMs=performance.now()-urbanBlockLayoutStartedAt;urbanBlockLayoutReady=true;
    }
    const urbanBlockLayoutInstallPromise=urbanBlockLayoutPromise.then(installUrbanBlockLayout).catch(error=>console.error('Urban block layout worker failed',error));
    const waterMaterial=new THREE.MeshStandardMaterial({color:'#9bd0ca',map:waterTexture,roughness:.34,metalness:.04});
    const ocean = block(scene,box,waterMaterial,[0,-.24,-560],[1320,.12,850],false);const worldWaterTexture=cityTexture(waterTextureUrl,280,280);const worldWaterMaterial=new THREE.MeshStandardMaterial({color:'#82b9b7',map:worldWaterTexture,roughness:.46,metalness:.03,side:THREE.DoubleSide});const regionalOcean=new THREE.Mesh(new THREE.PlaneGeometry(10000,10000),worldWaterMaterial);regionalOcean.rotation.x=-Math.PI/2;regionalOcean.position.set(-1000,-.24,1300);regionalOcean.receiveShadow=true;scene.add(regionalOcean);
    // City streets are authored in ROAD_EDGES and rendered with the regional network.
    // Coastal promenade and palm-lined street.
    block(scene,box,mat('#c3baa2'),[0,-.01,-34],[920,.13,21],false);
    const trunkMat=mat('#82613d'),leafMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88}),palmFruitMat=mat('#b87545'),palms=[];
    const palmLeafGeometry=palmCrownGeometry(THREE),palmFruitGeometry=new THREE.IcosahedronGeometry(.5,0);
    const roadsideClear=createRoadsideClearance(ROAD_EDGES);
    const palmBatches=[],palmRootMatrix=new THREE.Matrix4(),palmInstanceMatrix=new THREE.Matrix4();
    const palmTrunkLocal=new THREE.Matrix4().compose(new THREE.Vector3(0,2,0),new THREE.Quaternion(),new THREE.Vector3(.36,4,.36)),palmFruitLocal=new THREE.Matrix4().compose(new THREE.Vector3(0,4,0),new THREE.Quaternion(),new THREE.Vector3(.48,.28,.48));
    function updatePalmInstanceMatrices(index,palm,batch){palm.updateMatrix();palmRootMatrix.copy(palm.matrix);palmInstanceMatrix.multiplyMatrices(palmRootMatrix,palmTrunkLocal);batch.trunks.setMatrixAt(index,palmInstanceMatrix);batch.leaves.setMatrixAt(index,palmRootMatrix);palmInstanceMatrix.multiplyMatrices(palmRootMatrix,palmFruitLocal);batch.fruit.setMatrixAt(index,palmInstanceMatrix)}
    function palm(x,z,s=1){const world=legacyToWorld(x,z);if(!roadsideClear(world.x,world.z,.6))return;const g=new THREE.Object3D();g.position.set(x,terrainHeight(x,z),z);g.scale.setScalar(s);g.userData.windPhase=x*.113+z*.071;palms.push(g)}

    // Small seabird flocks circle the bay and the northern beach. Each bird is
    // built from a few low-poly parts so the silhouettes stay readable at distance.
    const seabirds=[];
    const gullBodyMat=new THREE.MeshStandardMaterial({color:'#e8e3d7',roughness:.84});
    const gullWingMat=new THREE.MeshStandardMaterial({color:'#b7c1c5',roughness:.9,side:THREE.DoubleSide});
    const gullBillMat=new THREE.MeshStandardMaterial({color:'#d99a55',roughness:.7});
    const gullWingShape=new THREE.Shape();gullWingShape.moveTo(0,0);gullWingShape.lineTo(1.45,.2);gullWingShape.lineTo(.4,-.18);gullWingShape.lineTo(0,0);
    for(let i=0;i<12;i++){
      const bird=new THREE.Group(),leftWing=new THREE.Mesh(new THREE.ShapeGeometry(gullWingShape),gullWingMat),rightWing=new THREE.Mesh(new THREE.ShapeGeometry(gullWingShape),gullWingMat);
      block(bird,sphere,gullBodyMat,[0,0,0],[.12,.105,.42]);
      leftWing.position.x=-.06;leftWing.scale.x=-1;rightWing.position.x=.06;bird.add(leftWing,rightWing);
      const bill=new THREE.Mesh(new THREE.ConeGeometry(.045,.22,5),gullBillMat);bill.rotation.x=-Math.PI/2;bill.position.set(0,-.015,-.28);bird.add(bill);
      bird.userData={leftWing,rightWing,phase:i*1.73,radius:28+(i%4)*13,baseY:24+(i%5)*5,centerX:(i%2?1:-1)*218,centerZ:-80-(i%3)*46};scene.add(bird);seabirds.push(bird);
    }
    const blimp=new THREE.Group(),blimpEnvelope=mat('#d8d1b8',.78),blimpFin=mat('#a58c69'),blimpCabin=mat('#342f2c',.42),blimpWindow=new THREE.MeshStandardMaterial({color:'#9a8055',emissive:'#ffd284',emissiveIntensity:.72,roughness:.36}),blimpBeaconMat=new THREE.MeshStandardMaterial({color:'#d85e55',emissive:'#d85e55',emissiveIntensity:1.2}),blimpPortMat=new THREE.MeshStandardMaterial({color:'#e2534b',emissive:'#e2534b',emissiveIntensity:1.4}),blimpStarboardMat=new THREE.MeshStandardMaterial({color:'#58d9ad',emissive:'#58d9ad',emissiveIntensity:1.1});
    block(blimp,sphere,blimpEnvelope,[0,0,0],[17,4.2,4.2],false);block(blimp,box,blimpFin,[-15.6,0,0],[3.2,1.1,5.8],false);block(blimp,box,blimpFin,[-15.5,0,0],[3.3,5.4,.8],false);
    block(blimp,box,blimpCabin,[0,-4.35,0],[8.2,1.45,3.2],false);for(let i=-3;i<=3;i+=1.5)block(blimp,box,blimpWindow,[i,-4.24,1.63],[.72,.48,.08],false);
    const blimpAd=signTexture('PALM ROYALE · LIVE TONIGHT','#f4d08a'),blimpBillboard=block(blimp,new THREE.PlaneGeometry(10,1.55),blimpAd,[0,-5.25,1.68],[1,1,1],false);block(blimp,new THREE.PlaneGeometry(10,1.55),blimpAd,[0,-5.25,-1.68],[1,1,1],false).rotation.y=Math.PI;
    const blimpBeacon=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6),blimpBeaconMat);blimpBeacon.position.set(0,4.15,0);blimp.add(blimpBeacon);for(const [x,material] of [[-15.8,blimpPortMat],[15.8,blimpStarboardMat]]){const nav=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),material);nav.position.set(x,.1,0);blimp.add(nav)}scene.add(blimp);blimp.userData={baseY:112,phase:.4};
    window.__blimpProbe=()=>({position:blimp.position.toArray(),yaw:+blimp.rotation.y.toFixed(3),beacon:+blimpBeaconMat.emissiveIntensity.toFixed(2),port:+blimpPortMat.emissiveIntensity.toFixed(2),starboard:+blimpStarboardMat.emissiveIntensity.toFixed(2),billboard:blimpBillboard.visible});
    window.__seabirdProbe=()=>seabirds.map(b=>b.position.toArray());
    window.__palmSwayProbe=()=>palms.slice(0,3).map(p=>p.rotation.toArray());
    // The coastal boardwalk stays a pedestrian space; drivable streets come from the shared graph.
    const [legacyBoardwalkSurface,legacyBoardwalkInsetSurface]=LEGACY_BOARDWALK_SURFACES;
    block(scene,box,mat('#d0b990'),[legacyBoardwalkSurface.centerX,legacyBoardwalkSurface.centerY,legacyBoardwalkSurface.centerZ],[legacyBoardwalkSurface.width,legacyBoardwalkSurface.height,legacyBoardwalkSurface.depth],false);
    block(scene,box,mat('#a68d69'),[legacyBoardwalkInsetSurface.centerX,legacyBoardwalkInsetSurface.centerY,legacyBoardwalkInsetSurface.centerZ],[legacyBoardwalkInsetSurface.width,legacyBoardwalkInsetSurface.height,legacyBoardwalkInsetSurface.depth],false);

    const roadSurfaces=[],wetPuddles=[],puddleMaterial=new THREE.MeshStandardMaterial({color:'#587579',roughness:.2,metalness:.1,transparent:true,opacity:.2,depthWrite:false});
    for(const [wx,wz] of [[890,1220],[720,1080],[1080,500],[1450,790],[1500,1430]]){const p=worldToLegacy(wx,wz),puddle=new THREE.Mesh(new THREE.CircleGeometry(1,20),puddleMaterial);puddle.rotation.x=-Math.PI/2;puddle.position.set(p.x,terrainHeight(p.x,p.z)+.075,p.z);puddle.scale.set(1.8,.58,1);puddle.visible=false;scene.add(puddle);wetPuddles.push(puddle)}
    const palmHeightsApproachLight=new THREE.PointLight('#ffe1a4',0,40,2);palmHeightsApproachLight.position.set(182,6.05,721.7);scene.add(palmHeightsApproachLight);
    const signals=[],signalPost=mat('#494c46'),signalHousing=mat('#343c39'),lampGlow=new THREE.MeshStandardMaterial({color:'#ffe6aa',emissive:'#f8c77d',emissiveIntensity:.45});
    function streetlamp(x,z,vertical=false,height=8.6){const top=height-.3;block(scene,cyl,signalPost,[x,height/2,z],[.18,height,.18],false);if(vertical){block(scene,box,signalPost,[x+.9,top,z],[1.8,.16,.16],false);block(scene,sphere,lampGlow,[x+1.7,top-.15,z],[.35,.2,.35],false)}else{block(scene,box,signalPost,[x,top,z+.9],[.16,.16,1.8],false);block(scene,sphere,lampGlow,[x,top-.15,z+1.7],[.35,.2,.35],false)}}
    for(const [x,z,offset] of [[0,0,0],[-170,360,4],[270,450,8],[210,50,2],[500,-130,10],[-280,220,6]]){block(scene,cyl,signalPost,[x+7,4.5,z-7],[.18,9,.18],false);block(scene,box,signalHousing,[x+7,8.5,z-7],[.72,1.9,.55],false);const bulbs=['#dd5948','#e9bb62','#80db92'].map((color,i)=>{const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.05});block(scene,sphere,material,[x+7,9.15-i*.62,z-6.7],[.25,.25,.18],false);return material});signals.push({bulbs,offset,x,z})}

    const palettes={default:['#d2bba0','#c3d0c7','#d7d0bd','#c0c4be','#d8bca7','#aebeb5','#dfd4c2','#b8c3c4'],artdeco:['#edb78e','#e8d09d','#79aeb0','#d99c87','#f0d5b3','#9ac3b8'],port:['#79837b','#b77e59','#84939a','#c3aa7c'],residential:['#d6c9ac','#b8c7bc','#d8ad8a','#c6cbb9']};
    const windows=['#86aeb2','#76999f','#9ab7b8','#7e9ea2'];
    const buildingBounds=[],windowMaterials=[],COLLISION_INDEX_CELL_METRES=64,collisionBoundsIndex=createCollisionBoundsIndex(WORLD_MANIFEST.envelope,COLLISION_INDEX_CELL_METRES);
    function indexCollisionBound(bound){collisionBoundsIndex.add(bound,legacyToWorld(bound.x,bound.z))}
    function addLegacyBuildingBounds(...bounds){for(const bound of bounds){buildingBounds.push(bound);indexCollisionBound(bound)}}
    const regionalWindowGlazingGeometry=new THREE.PlaneGeometry(1,1),regionalWindowGlazingMaterial=new THREE.MeshStandardMaterial({color:'#78949b',roughness:.28,metalness:.08,emissive:'#d18d4b',emissiveIntensity:0,side:THREE.DoubleSide});
    windowMaterials.push(regionalWindowGlazingMaterial);
    const FACADE_DETAIL_CELLS_PER_CHUNK=4;
    const updateFacadeVisibility=createFacadeVisibilityPass();
    // Three has updated camera and scene matrices before this callback.
    scene.onBeforeRender=(_renderer,_scene,viewCamera)=>{
      updateFacadeVisibility(viewCamera,activeTerrainChunks.values(),facadeDetailGeometry);
    };
    function facadeDetailCellKey(item,column,row){const origin=WORLD_MANIFEST.legacyOrigin,worldX=origin.worldX+item.x-origin.localX,localZ=item.z-origin.localZ,worldZ=origin.worldZ+(origin.reflectZ?-localZ:localZ),cellSize=WORLD_MANIFEST.chunkSize/FACADE_DETAIL_CELLS_PER_CHUNK,chunkMinX=WORLD_MANIFEST.envelope.minX+column*WORLD_MANIFEST.chunkSize,chunkMinZ=WORLD_MANIFEST.envelope.minZ+row*WORLD_MANIFEST.chunkSize,lastCell=FACADE_DETAIL_CELLS_PER_CHUNK-1,cellColumn=Math.max(0,Math.min(lastCell,Math.floor((worldX-chunkMinX)/cellSize))),cellRow=Math.max(0,Math.min(lastCell,Math.floor((worldZ-chunkMinZ)/cellSize)));return `${cellColumn}:${cellRow}`}
    function* appendRegionalWindowGlazing(group,facadeCells,column,row){
      const dummy=new THREE.Object3D();
      for(const [cellKey,facades] of facadeCells){
        const windows=facades.filter(item=>item.sy>=1.3&&item.sy<=1.7);if(!windows.length)continue;
        const mesh=new THREE.InstancedMesh(regionalWindowGlazingGeometry,regionalWindowGlazingMaterial,windows.length);
        mesh.name=`regional-window-glazing:${column}:${row}:${cellKey}`;mesh.castShadow=false;mesh.receiveShadow=false;
        for(let index=0;index<windows.length;index++){
          const pose=facadeWindowGlazingPose(windows[index]);
          dummy.position.set(...pose.position);dummy.rotation.set(0,pose.yaw,0);dummy.scale.set(...pose.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
          if((index&15)===15)yield {phase:'window-glazing',completed:index+1,total:windows.length};
        }
        mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'window-glazing-bounds',windows:windows.length,cellKey};group.add(mesh);
      }
    }
    const regionalBuildingBounds=BUILDING_PARCELS.map(parcel=>regionalBuildingMapBound(parcel,{
      worldToLegacy,worldYawToLegacy,terrainHeight,roofSilhouetteAllowance,
    }));
    const regionalPlanterBounds=BUILDING_PARCELS.flatMap(parcel=>{const center=worldToLegacy(...parcel.center),rotation=worldYawToLegacy(parcel.rotation),cos=Math.cos(rotation),sin=Math.sin(rotation);return createStorefrontPlanters(parcel).map(bed=>{const x=center.x+cos*bed.localX+sin*bed.localZ,z=center.z-sin*bed.localX+cos*bed.localZ,world=legacyToWorld(x,z),address=chunkAddress(world.x,world.z);return {id:parcel.id+'-planter-'+bed.role,kit:'commercial-planter',hub:parcel.hub,x,z,width:bed.width,depth:bed.depth,rotation,w:bed.width*Math.abs(cos)+bed.depth*Math.abs(sin),d:bed.width*Math.abs(sin)+bed.depth*Math.abs(cos),y:terrainHeight(x,z),h:bed.height+.7,chunk:address?address.column+':'+address.row:''}})});
    const regionalCourtyardBounds=REGIONAL_COURTYARD_PLANS.flatMap(park=>{const [centerX,centerZ]=park.center,cos=Math.cos(park.rotation),sin=Math.sin(park.rotation);return park.colliders.map(feature=>{const x=centerX+cos*feature.x+sin*feature.z,z=centerZ-sin*feature.x+cos*feature.z,yaw=park.rotation+(feature.yaw||0),c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),world=legacyToWorld(x,z),address=chunkAddress(world.x,world.z);return {id:park.id+'-'+feature.id,kit:'urban-courtyard-feature',hub:park.regionId,x,z,width:feature.width,depth:feature.depth,rotation:yaw,w:feature.width*c+feature.depth*s,d:feature.width*s+feature.depth*c,h:feature.height,y:terrainHeight(x,z),chunk:address?address.column+':'+address.row:''}})});
    regionalPlanterBounds.push(...regionalCourtyardBounds);
    const regionalLandmarkBounds=LANDMARKS.map(landmark=>{const p=worldToLegacy(...landmark.center);return {...landmark,x:p.x,z:p.z,w:landmark.width,d:landmark.depth,h:landmark.height,y:terrainHeight(p.x,p.z),hub:true,landmark:true}});regionalBuildingBounds.push(...regionalLandmarkBounds);const streetTreeBuildingIndex=createStreetTreeBuildingIndex(regionalBuildingBounds);
    const entryPathMask=createEntryPathMask(BUILDING_PARCELS),bridgeSiteClearance=createBridgeSiteClearance(ROAD_EDGES),farmFieldPlan=generateFarmFields(WORLD_MANIFEST.seed),farmFieldsByChunk=groupFarmFieldsByChunk(farmFieldPlan),farmOrchardTrees=generateFarmOrchardTrees(WORLD_MANIFEST.seed,farmFieldPlan,TREES),visibleTrees=[...TREES,...farmOrchardTrees].filter(tree=>!entryPathMask(tree.center[0],tree.center[1],Math.max(.36,tree.radius*.12))&&bridgeSiteClearance(tree.center[0],tree.center[1],tree.radius));let shrubPopulationReady=false,flowerPopulationReady=false;
    const treeCellSize=24,existingTreeGrid=new Map(),addTreeToGrid=tree=>{const cellX=Math.floor(tree.center[0]/treeCellSize),cellZ=Math.floor(tree.center[1]/treeCellSize),key=`${cellX}:${cellZ}`,cell=existingTreeGrid.get(key)||[];cell.push(tree);existingTreeGrid.set(key,cell)};
    for(const tree of visibleTrees)addTreeToGrid(tree);
    const streetlightTreeClearanceQuery={cellSize:treeCellSize,cellRange:Math.ceil(visibleTrees.reduce((max,tree)=>Number.isFinite(tree.radius)?Math.max(max,tree.radius*.8+1.5):max,0)/treeCellSize)};
    const streetTreeJunctionClearance=createJunctionClearance(ROAD_EDGES),streetTreeSites=generateSidewalkStreetTreeSites(ROAD_EDGES,{roadHalfWidth,isLand:isWorldLand,nearJunction:streetTreeJunctionClearance,isClear:(x,z,edge)=>{if(entryPathMask(x,z,2.8)||!roadsideClear(x,z,1.5))return false;const p=worldToLegacy(x,z);if(!isStreetTreeClearOfBuildings(p.x,p.z,regionalBuildingBounds,edge.from,streetTreeBuildingIndex))return false;const cellX=Math.floor(x/treeCellSize),cellZ=Math.floor(z/treeCellSize);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)for(const tree of existingTreeGrid.get(`${cellX+dx}:${cellZ+dz}`)||[])if(Math.hypot(x-tree.center[0],z-tree.center[1])<Math.max(7.5,tree.radius*.35))return false;return true}});
    const streetTreeSpeciesByRegion={downtown:['ornamental-palm','fan-palm','cypress','broadleaf-shade'],'neon-mile':['ornamental-palm','fan-palm','flowering-tree','broadleaf-shade'],'ocean-drive':['tall-palm','fan-palm','ornamental-palm','willow'],'port-azure':['tall-palm','cypress','broadleaf-shade','oak'],'palm-heights':['ornamental-palm','fan-palm','fan-palm','broadleaf-shade','flowering-tree'],'starfish-key':['fan-palm','tall-palm','fan-palm','willow'],'san-amaro-airfield':['cypress','broadleaf-shade','oak','flowering-tree'],westbrook:['broadleaf-shade','broadleaf-shade','oak','flowering-tree'],'redstone':['cypress','joshua-tree'],'west-cape':['tall-palm','cypress','oak','broadleaf-shade']},treeArchetypeById=new Map(TREE_ARCHETYPES.map(archetype=>[archetype.id,archetype])),regionalStreetTrees=streetTreeSites.map(site=>{const pattern=Math.abs(Math.floor(site.x*17+site.z*23+site.station*11)),speciesOptions=streetTreeSpeciesByRegion[site.regionId]||['broadleaf-shade','cypress'],species=speciesOptions[Math.floor(pattern/7)%speciesOptions.length],archetype=treeArchetypeById.get(species),variant=pattern%4,height=streetTreeHeight(archetype.height,site.regionId,variant),crownRatio={palm:.64,round:.56,conifer:.42,desert:.55}[archetype.shape],address=chunkAddress(site.x,site.z);return {id:`roadside-${site.id}`,streetTree:true,species,variant,shape:archetype.shape,color:archetype.color,center:Object.freeze([site.x,site.z]),height,radius:height*crownRatio*.52,rotation:(pattern%997)/997*Math.PI*2,elevation:worldElevation(site.x,site.z),chunk:address?`${address.column}:${address.row}`:''}}).filter(tree=>tree.chunk&&bridgeSiteClearance(tree.center[0],tree.center[1],tree.radius));
    const regionalParkTrees=REGIONAL_COURTYARD_PLANS.flatMap(park=>park.trees.map((tree,index)=>{const cosine=Math.cos(park.rotation),sine=Math.sin(park.rotation),sceneX=park.center[0]+cosine*tree.x+sine*tree.z,sceneZ=park.center[1]-sine*tree.x+cosine*tree.z,world=legacyToWorld(sceneX,sceneZ),archetype=treeArchetypeById.get(tree.species),height=streetTreeHeight(archetype.height,park.regionId,tree.variant),crownRatio={palm:.64,round:.56,conifer:.42,desert:.55}[archetype.shape],address=chunkAddress(world.x,world.z);return {id:`${park.id}-${tree.species}-${index}`,streetTree:false,parkTree:true,species:tree.species,variant:tree.variant,shape:archetype.shape,color:archetype.color,center:Object.freeze([world.x,world.z]),height,radius:height*crownRatio*.52,rotation:(index*7+tree.variant)*Math.PI/4,elevation:worldElevation(world.x,world.z),chunk:address?`${address.column}:${address.row}`:''}})).filter(tree=>tree.chunk&&bridgeSiteClearance(tree.center[0],tree.center[1],tree.radius));
    visibleTrees.push(...regionalStreetTrees,...regionalParkTrees);
    const regionalTreeBounds=visibleTrees.map(tree=>{const p=worldToLegacy(...tree.center);return treeTrunkBound(tree,p,terrainHeight(p.x,p.z))});const regionalTreeCollisionIndex=createCollisionBoundsIndex(WORLD_MANIFEST.envelope,COLLISION_INDEX_CELL_METRES);for(const tree of regionalTreeBounds)regionalTreeCollisionIndex.add(tree,legacyToWorld(tree.x,tree.z));
    const sanAmaroIslandCenter=worldToLegacy(...SAN_AMARO_ROUNDABOUT_CENTER),sanAmaroIslandBound={id:SAN_AMARO_ROUNDABOUT_ID+'-island',kind:'roundabout-island',x:sanAmaroIslandCenter.x,z:sanAmaroIslandCenter.z,w:SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS*2,d:SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS*2,h:.8,y:terrainHeight(sanAmaroIslandCenter.x,sanAmaroIslandCenter.z),radius:SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS};regionalTreeCollisionIndex.add(sanAmaroIslandBound,legacyToWorld(sanAmaroIslandCenter.x,sanAmaroIslandCenter.z));
    const treeSpeciesById=new Map(visibleTrees.map(tree=>[tree.id,tree.species]));
    const regionalBuildingsByChunk=new Map();
    for(const parcel of regionalBuildingBounds){if(parcel.landmark)continue;const world=legacyToWorld(parcel.x,parcel.z),address=chunkAddress(world.x,world.z);if(!address)continue;const key=`${address.column}:${address.row}`,bucket=regionalBuildingsByChunk.get(key)||[];bucket.push(parcel);regionalBuildingsByChunk.set(key,bucket);}
    const regionalLandmarksByChunk=new Map();for(const landmark of regionalLandmarkBounds){const bucket=regionalLandmarksByChunk.get(landmark.chunk)||[];bucket.push(landmark);regionalLandmarksByChunk.set(landmark.chunk,bucket)}
    const regionalCourtyardsByChunk=new Map();for(const park of REGIONAL_COURTYARD_PLANS){const anchor=park.renderAnchor||park.center,center=legacyToWorld(anchor[0],anchor[1]),address=chunkAddress(center.x,center.z);if(!address)continue;const key=`${address.column}:${address.row}`,bucket=regionalCourtyardsByChunk.get(key)||[];bucket.push(park);regionalCourtyardsByChunk.set(key,bucket)}
     const regionalPlantersByChunk=new Map();for(const planter of regionalPlanterBounds){const world=legacyToWorld(planter.x,planter.z),address=chunkAddress(world.x,world.z);if(!address)continue;const key=address.column+':'+address.row,bucket=regionalPlantersByChunk.get(key)||[];bucket.push(planter);regionalPlantersByChunk.set(key,bucket)}for(const [key,bounds] of createUrbanFurnishingCollisionBoundsByChunk(urbanBlockFurnishingPlan,{worldToLegacy,worldYawToLegacy,chunkAddress,terrainHeight})){const bucket=regionalPlantersByChunk.get(key)||[];bucket.push(...bounds);regionalPlantersByChunk.set(key,bucket)}
    for(const feature of portYardDetailPlan){const local=worldToLegacy(feature.position.x,feature.position.z),address=chunkAddress(feature.position.x,feature.position.z);if(!address)continue;const bounds=portYardCollisionBounds(feature,{x:local.x,z:local.z,y:terrainHeight(local.x,local.z)}),key=address.column+String.fromCharCode(58)+address.row,bucket=regionalPlantersByChunk.get(key)||[];bucket.push(bounds);regionalPlantersByChunk.set(key,bucket)}for(const bound of regionalBuildingBounds)indexCollisionBound(bound);for(const bucket of regionalPlantersByChunk.values())for(const bound of bucket)indexCollisionBound(bound);const nearbyBuildingBuffer=[];function nearbyBuildingBounds(x,z){const nearby=nearbyBuildingBuffer;nearby.length=0;if(inInterior)return nearby;const world=legacyToWorld(x,z);return collisionBoundsIndex.queryCellNeighborhood(world,1,nearby);}
    const nearbyTreeBuffer=[];function nearbyTreeBounds(x,z){const nearby=nearbyTreeBuffer;nearby.length=0;if(inInterior)return nearby;const world=legacyToWorld(x,z);return regionalTreeCollisionIndex.queryCellNeighborhood(world,1,nearby);}
    function legacyWalkableLand(x,z){const main=x>=-620&&x<=620&&z>=-260&&z<=860,island=((x-180)/244)**2+((z+645)/184)**2<=1,pier=z>=-278&&z<=-143&&x>=170&&x<=190,causeway=z>=-485&&z<=-270&&x>=165&&x<=195,wheelBranch=z>=-226&&z<=-184&&x>=174&&x<=226,boatDock=z>=-494&&z<=-445&&x>=191&&x<=201,bayPier=z>=-300&&z<=-256&&x>=-126&&x<=-114,foothillTrail=z>=860&&z<=944&&x>=-338&&x<=-262;return main||island||pier||causeway||wheelBranch||boatDock||bayPier||foothillTrail;}
    function walkableLand(x,z){const legacyLand=legacyWalkableLand(x,z);if(legacyLand)return true;const world=legacyToWorld(x,z);return isWalkableWorldPoint({x,z,worldX:world.x,worldZ:world.z,isWorldLand,isWorldRoad});}
    function ridgeHeight(x,z){const rise=THREE.MathUtils.smoothstep(z,850,930),fall=1-THREE.MathUtils.smoothstep(z,944,1005),cross=THREE.MathUtils.smoothstep(1-Math.abs(x+300)/120,0,1);return Math.max(0,16*rise*fall*cross)}
    var renderedTerrainGrid=null,renderedTerrainValues=null,renderedTerrainSampleOptions=null;
    function legacyEdgeElevation(x,z,elevation){return blendLegacyEdgeElevation(x,z,elevation,ridgeHeight(x,z))}function sampleRenderedTerrainHeight(worldX,worldZ){return sampleClippedTriangulatedGridHeight(renderedTerrainValues,renderedTerrainGrid,worldX,worldZ,renderedTerrainSampleOptions)}function terrainHeight(x,z){const world=legacyToWorld(x,z);if(isLegacyGroundWorldArea(world.x,world.z))return ridgeHeight(x,z);if(renderedTerrainGrid){const rendered=sampleRenderedTerrainHeight(world.x,world.z);if(rendered!==null)return rendered}return legacyEdgeElevation(x,z,worldElevation(x,z));}function cameraRigModeNow(){return inInterior?'interior':inPlane?'aircraft':inCar?'vehicle':inBoat?'boat':firstPerson?'on-foot-first-person':'on-foot-third-person'}function defaultCameraFollowDistance(mode=cameraRigModeNow()){return mode==='interior'?4.1:mode==='aircraft'?21:mode==='vehicle'?12:mode==='boat'?13:8.4}function resetCameraRigFollow(){cameraRigMode=cameraRigModeNow();cameraFollowDistance=defaultCameraFollowDistance(cameraRigMode)}function resolveTerrainCamera(anchor,desired,obstacles){const clipped=resolveCameraObstruction(anchor,desired,terrainHeight,obstacles);desired.set(clipped.x,clipped.y,clipped.z);resolveCameraBelowBridgeDecks(anchor,desired,bridgeRoads,legacyToWorld,terrainHeight,.45,(edge,x,z)=>bridgeDeckHeightAtPoint(edge,x,z,worldElevation,.1));return desired;}function resolveTerrainCameraOrbit(anchor,desired,obstacles){const clipped=resolveCameraObstructionWithOrbit(anchor,desired,terrainHeight,obstacles);desired.set(clipped.x,clipped.y,clipped.z);resolveCameraBelowBridgeDecks(anchor,desired,bridgeRoads,legacyToWorld,terrainHeight,.45,(edge,x,z)=>bridgeDeckHeightAtPoint(edge,x,z,worldElevation,.1));return desired;}
    const ridgeNX=48,ridgeNZ=60,ridgePositions=[],ridgeColors=[],ridgeIndices=[];
    for(let iz=0;iz<=ridgeNZ;iz++)for(let ix=0;ix<=ridgeNX;ix++){const x=-420+ix*5,z=820+iz*(200/ridgeNZ),y=ridgeHeight(x,z);ridgePositions.push(x,y,z);const variation=.82+.16*Math.sin(x*.11+z*.047)*Math.cos(z*.081-x*.023);ridgeColors.push(.38*variation,.46*variation,.39*variation)}
    for(let iz=0;iz<ridgeNZ;iz++)for(let ix=0;ix<ridgeNX;ix++){const a=iz*(ridgeNX+1)+ix,b=a+1,c=a+ridgeNX+1,d=c+1;ridgeIndices.push(a,c,b,b,c,d)}
    const ridgeGeometry=new THREE.BufferGeometry();ridgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(ridgePositions,3));ridgeGeometry.setAttribute('color',new THREE.Float32BufferAttribute(ridgeColors,3));ridgeGeometry.setIndex(ridgeIndices);ridgeGeometry.computeVertexNormals();const ridgeTerrain=new THREE.Mesh(ridgeGeometry,new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,side:THREE.DoubleSide}));ridgeTerrain.receiveShadow=true;scene.add(ridgeTerrain);
    const worldTerrainSurfaceOffset=0,worldTerrainNX=400,worldTerrainNZ=400,worldTerrainPositions=[],worldTerrainColors=[],worldTerrainLand=[],worldTerrainCore=[],worldTerrainInsideMask=new Uint8Array((worldTerrainNX+1)*(worldTerrainNZ+1));
    const worldTerrainColor=new THREE.Color(),legacyGroundEdgeColor=new THREE.Color('#536841');
    function terrainColor(x,z,height){
      const rough=1+.075*Math.sin(x*.006+z*.01)*Math.cos(z*.008-x*.005)+.025*Math.sin(x*.027-z*.019),westCoast=-4520+170*Math.sin(z*.0013)+95*Math.sin(z*.0031+1.4),eastBay=1680*Math.exp(-(((z-3400)/1250)**2)),eastCoast=4450+110*Math.sin(z*.0011+.6)-eastBay,coastDistance=x>=westCoast&&x<=eastCoast?Math.min(x-westCoast,eastCoast-x):Infinity;
      let color;
      if(height>300)color='#817c6e';else if(coastDistance<55)color='#c1aa7e';else if(coastDistance<165)color='#879179';else if(x<-2550&&z<-1200)color='#9d855e';else if(x<-1700&&z> -1100)color='#8a966d';else if(x>1050&&z< -1500)color='#58765b';else if(x<-600&&z>1850)color='#65816c';else color='#668267';
      if(x>=-4500&&x<=-1500&&z>=-1450&&z<=800){const fields=farmlandTerrainColor(x,z,color);worldTerrainColor.setRGB(fields[0],fields[1],fields[2])}
      else if(z< -1450&&x> -4300&&x<3000&&height>55){const span=55,gx=(worldElevation(x+span,z)-worldElevation(x-span,z))/(2*span),gz=(worldElevation(x,z+span)-worldElevation(x,z-span))/(2*span),slope=Math.hypot(gx,gz),mountainColor=mountainTerrainColor(x,z,height,slope,color),forestColor=forestFloorTerrainColor(x,z,height,slope,mountainColor);worldTerrainColor.setRGB(forestColor[0],forestColor[1],forestColor[2])}
      else worldTerrainColor.set(color);
      worldTerrainColor.multiplyScalar(rough);const local=worldToLegacy(x,z),outsideX=Math.max(-810-local.x,0,local.x-810),outsideZ=Math.max(-1000-local.z,0,local.z-1030),edgeDistance=Math.hypot(outsideX,outsideZ),legacyBlend=1-THREE.MathUtils.smoothstep(edgeDistance,0,240);return worldTerrainColor.lerp(legacyGroundEdgeColor,legacyBlend);
    }
    function inLegacyCore(x,z){return isLegacyGroundWorldArea(x,z);}
    const worldTerrainStepX=(WORLD_MANIFEST.envelope.maxX-WORLD_MANIFEST.envelope.minX)/worldTerrainNX,worldTerrainStepZ=(WORLD_MANIFEST.envelope.maxZ-WORLD_MANIFEST.envelope.minZ)/worldTerrainNZ;
    const worldTerrainHeightGrid=buildRenderedTerrainHeightGrid({
      minX:WORLD_MANIFEST.envelope.minX,minZ:WORLD_MANIFEST.envelope.minZ,
      maxX:WORLD_MANIFEST.envelope.maxX,maxZ:WORLD_MANIFEST.envelope.maxZ,
      cellsX:worldTerrainNX,cellsZ:worldTerrainNZ,
      includeVertex:(x,z)=>{const land=isWorldLand(x,z);worldTerrainLand.push(land);return land},
      heightAt:(x,z)=>{const local=worldToLegacy(x,z);return legacyEdgeElevation(local.x,local.z,worldElevation(x,z))-worldTerrainSurfaceOffset},
    });
    for(let iz=0;iz<=worldTerrainNZ;iz++)for(let ix=0;ix<=worldTerrainNX;ix++){
      const gridIndex=iz*(worldTerrainNX+1)+ix,wx=WORLD_MANIFEST.envelope.minX+ix*worldTerrainStepX,wz=WORLD_MANIFEST.envelope.minZ+iz*worldTerrainStepZ,local=worldToLegacy(wx,wz),core=inLegacyCore(wx,wz),height=worldTerrainHeightGrid.values[gridIndex],color=terrainColor(wx,wz,height+worldTerrainSurfaceOffset);
      worldTerrainPositions.push(local.x,height,local.z);worldTerrainColors.push(color.r,color.g,color.b);worldTerrainCore.push(core);worldTerrainInsideMask[gridIndex]=Number(worldTerrainLand[gridIndex]&&!core);
    }
    renderedTerrainGrid=worldTerrainHeightGrid.grid;renderedTerrainValues=worldTerrainHeightGrid.values;renderedTerrainSampleOptions={vertexInsideMask:worldTerrainInsideMask,isInside:(x,z)=>isWorldLand(x,z)&&!inLegacyCore(x,z),heightAtBoundary:(x,z)=>{const local=worldToLegacy(x,z);return legacyEdgeElevation(local.x,local.z,worldElevation(x,z))-worldTerrainSurfaceOffset}};for(const {geometry,lift} of groundAlignedSurfaceGeometry){const position=geometry.attributes.position;groundSurfaceVertexPositions(position.array,terrainHeight,lift);position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()}
    for(const bounds of [...regionalBuildingBounds,...regionalPlanterBounds,...regionalLandmarkBounds,...regionalTreeBounds])bounds.y=terrainHeight(bounds.x,bounds.z);
    const houseSteps=porchIndex(regionalBuildingBounds,terrainHeight,(x,z)=>{
      const point=legacyToWorld(x,z);
      return isWorldLand(point.x,point.z)&&!isWorldRoad(point.x,point.z,1.5);
    });
    function renderedTerrainHeight(localX,localZ){return terrainHeight(localX,localZ)}
    const bridgeSupportLayout=layoutBridgeSupports(ROAD_EDGES,{groundRoads:ROAD_EDGES.filter(edge=>!edge.bridge),isLand:isWorldLand,groundHeight:(x,z)=>{const local=worldToLegacy(x,z);return renderedTerrainHeight(local.x,local.z)},deckGroundHeight:worldElevation});
    for(const support of bridgeSupportLayout){indexCollisionBound(bridgeSupportCollisionBound(support,worldToLegacy))}
    const bridgeGuardrailLayout=layoutBridgeGuardrails(ROAD_EDGES.filter(edge=>edge.bridge),worldElevation),bridgeGuardrailBoundsById=new Map();
    for(const rail of bridgeGuardrailLayout){const bound=bridgeGuardrailCollisionBound(rail,worldToLegacy);bridgeGuardrailBoundsById.set(rail.id,bound);indexCollisionBound(bound)}
    if(bridgeGuardrailLayout.length){
      const guardrailGeometry=new THREE.BoxGeometry(1,1,1),guardrailMaterial=mat('#858d8a',{metalness:.58,roughness:.42});
      for(const [bucketKey,rails] of worldInstanceBuckets(bridgeGuardrailLayout,rail=>rail.center)){
        const guardrailMesh=new THREE.InstancedMesh(guardrailGeometry,guardrailMaterial,rails.length),guardrailDummy=new THREE.Object3D();
        for(let index=0;index<rails.length;index++){const rail=rails[index],bound=bridgeGuardrailBoundsById.get(rail.id);guardrailDummy.position.set(bound.x,rail.deckHeight+rail.height/2,bound.z);guardrailDummy.rotation.set(0,bound.rotation,0);guardrailDummy.scale.set(rail.width,rail.height,rail.depth);guardrailDummy.updateMatrix();guardrailMesh.setMatrixAt(index,guardrailDummy.matrix)}
        guardrailMesh.instanceMatrix.needsUpdate=true;guardrailMesh.computeBoundingSphere();guardrailMesh.castShadow=true;guardrailMesh.receiveShadow=true;registerWorldFrustumMesh(guardrailMesh,'bridge guardrails',bucketKey);
      }
    }
    if(bridgeSupportLayout.length){
      const supportGeometry=new THREE.BoxGeometry(1,1,1),supportMaterial=mat('#6d706d');
      for(const [bucketKey,supports] of worldInstanceBuckets(bridgeSupportLayout,support=>support)){
        const supportMesh=new THREE.InstancedMesh(supportGeometry,supportMaterial,supports.length),supportDummy=new THREE.Object3D();
        for(let index=0;index<supports.length;index++){const support=supports[index],local=worldToLegacy(support.x,support.z);supportDummy.position.set(local.x,support.y+support.h/2,local.z);supportDummy.rotation.set(0,-support.rotation,0);supportDummy.scale.set(support.width,support.h,support.depth);supportDummy.updateMatrix();supportMesh.setMatrixAt(index,supportDummy.matrix)}
        supportMesh.instanceMatrix.needsUpdate=true;supportMesh.computeBoundingSphere();supportMesh.castShadow=true;supportMesh.receiveShadow=true;registerWorldFrustumMesh(supportMesh,'bridge supports',bucketKey);
      }
    }
    const portYardDetailsByChunk=new Map();for(const item of portYardDetailPlan){const address=chunkAddress(item.position.x,item.position.z);if(!address)continue;const key=address.column+':'+address.row,bucket=portYardDetailsByChunk.get(key)||[];bucket.push(item);portYardDetailsByChunk.set(key,bucket)}
    const terrainCellsPerChunk=Math.round(WORLD_MANIFEST.chunkSize/worldTerrainStepX),activeTerrainChunks=new Map(),knownEmptyTerrainChunkKeys=new Set(),chunkLodTransitionQueue=new ChunkLodTransitionQueue(),regionalChunkBuildQueue=new IncrementalBuildQueue();let animationFrameId=0,lastMeasuredFrameWorkMs=Infinity,lastTerrainChunkPlanKey='',pendingTerrainChunkKeys=[],lastPlayerTerrainChunkKey=null,currentStreamingRadii=chooseStreamingRadii({quality:qualityMode}),lastChunkBuildMs=0,maxChunkBuildMs=0,lastChunkBuildsPerFrame=0,totalChunkBuilds=0,lastChunkLodScanAt=-Infinity,lastChunkLodScanKey=null,lastChunkLodTransitionsPerFrame=0,totalChunkLodTransitions=0,lastChunkLodTransitionMs=0,maxChunkLodTransitionMs=0,lastBuildingWorkMs=0,maxBuildingWorkMs=0,lastIncrementalBuildBatchMs=0,maxIncrementalBuildBatchMs=0,lastIncrementalBuildStepLimit=512,lastIncrementalBuildBudgetMs=4,lastIncrementalBuildItems=0,maxIncrementalBuildItems=0,lastStaleBuildCancellations=0,totalStaleBuildCancellations=0,lastBuildingFinalizeMs=0,maxBuildingFinalizeMs=0,maxBuildingFinalizeStepMs=0,lastBuildingCommitMs=0,maxBuildingCommitMs=0,totalBuildingParcelSteps=0,lastTreeLodBuildMs=0,maxTreeLodBuildMs=0,maxTreeLodBuildStepMs=0,totalTreeLodBuildSteps=0,lastStreetFurnitureBuildMs=0,maxStreetFurnitureBuildMs=0,maxStreetFurnitureBuildStepMs=0,totalStreetFurnitureBuildSteps=0;const MAX_TERRAIN_CHUNK_BUILDS_PER_FRAME=2,MAX_PENDING_TERRAIN_ACTIVATION_JOBS=4,TERRAIN_CHUNK_BUILD_BUDGET_MS=4,MAX_CHUNK_LOD_TRANSITIONS_PER_FRAME=1,MAX_INCREMENTAL_CHUNK_BUILD_STEPS_PER_FRAME=512;
    const pendingTerrainChunks=new Map();
    let lastTerrainActivationBuildMs=0,maxTerrainActivationStepMs=0,maxTerrainActivationStepPhase='none',maxTerrainActivationStepChunkKey=null,maxTerrainActivationStepDetail=null,totalTerrainActivationSteps=0,lastTerrainActivationsQueuedPerFrame=0;const slowTerrainActivationSteps=[];
    let lastRoadMeshBuildMs=0,maxRoadMeshBuildMs=0,maxRoadMeshBuildStepMs=0,totalRoadMeshBuildSteps=0;
    let lastGroundCoverBuildMs=0,maxGroundCoverBuildMs=0,maxGroundCoverBuildStepMs=0,totalGroundCoverBuildSteps=0,lastPortYardBuildMs=0,maxPortYardBuildMs=0,maxPortYardBuildStepMs=0,totalPortYardBuildSteps=0,lastCourtyardBuildMs=0,maxCourtyardBuildMs=0,maxCourtyardBuildStepMs=0,totalCourtyardBuildSteps=0;
    const portYardMaterials={container:new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.82}),crane:new THREE.MeshStandardMaterial({color:'#45534f',roughness:.72,metalness:.28}),canopy:new THREE.MeshStandardMaterial({color:'#8f8064',roughness:.86}),tank:new THREE.MeshStandardMaterial({color:'#64736f',roughness:.68,metalness:.22})};
    function makePortYardBoxAssembly(parts){const geometries=parts.map(([x,y,z,sx,sy,sz])=>{const geometry=new THREE.BoxGeometry(sx,sy,sz);geometry.translate(x,y,z);return geometry}),geometry=mergeGeometries(geometries,false);for(const part of geometries)part.dispose();geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}
    function makePortContainerGeometry(stackCount){const parts=[[0,0,0,1,1,1]];for(const x of [-.47,.47])for(const z of [-.47,.47])parts.push([x,0,z,.06,.98,.06]);for(let rib=0;rib<15;rib++){const x=-.46+rib*.065;for(const z of [-.506,.506])parts.push([x,0,z,.018,.94,.026])}for(const z of [-.506,.506]){parts.push([0,-.47,z,.99,.035,.026],[0,.47,z,.99,.035,.026]);for(let level=1;level<stackCount;level++)parts.push([0,-.5+level/stackCount,z,.99,.028,.026])}for(const x of [-.506,.506])for(let rib=0;rib<5;rib++)parts.push([x,0,-.38+rib*.19,.026,.92,.018]);return makePortYardBoxAssembly(parts)}
    const portContainerGeometries=new Map([1,2,3].map(stack=>[stack,makePortContainerGeometry(stack)]));
    const portCraneGeometry=makePortYardBoxAssembly([[-.43,-.05,-.4,.07,.9,.07],[.43,-.05,-.4,.07,.9,.07],[-.43,-.05,.4,.07,.9,.07],[.43,-.05,.4,.07,.9,.07],[0,.43,-.4,1,.1,.09],[0,.43,.4,1,.1,.09],[0,.43,0,.12,.1,.82],[0,.28,0,.32,.2,.25]]);
    const portCanopyGeometry=makePortYardBoxAssembly([[-.43,-.05,-.42,.07,.88,.07],[.43,-.05,-.42,.07,.88,.07],[-.43,-.05,.42,.07,.88,.07],[.43,-.05,.42,.07,.88,.07],[0,.42,0,1,.12,1],[0,-.43,0,.98,.05,.96]]);
    const portTankGeometry=new THREE.CylinderGeometry(.48,.5,1,16);
    const terrainDetailCanvas=document.createElement('canvas');terrainDetailCanvas.width=terrainDetailCanvas.height=256;const terrainDetailContext=terrainDetailCanvas.getContext('2d'),terrainDetailPixels=terrainDetailContext.createImageData(256,256);function terrainNoise(x,y,period){const fx=x/256*period,fy=y/256*period,ix=Math.floor(fx),iy=Math.floor(fy),sx=fx-ix,sy=fy-iy,ux=sx*sx*(3-2*sx),uy=sy*sy*(3-2*sy),hash=(a,b)=>{let n=Math.imul((a%period)+1,374761393)^Math.imul((b%period)+1,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};const top=THREE.MathUtils.lerp(hash(ix,iy),hash(ix+1,iy),ux),bottom=THREE.MathUtils.lerp(hash(ix,iy+1),hash(ix+1,iy+1),ux);return THREE.MathUtils.lerp(top,bottom,uy)-.5}for(let y=0;y<256;y++)for(let x=0;x<256;x++){const grain=terrainNoise(x,y,16)*24+terrainNoise(x,y,36)*16+terrainNoise(x,y,72)*10+terrainNoise(x,y,112)*6,value=Math.max(0,Math.min(255,190+grain)),offset=(y*256+x)*4;terrainDetailPixels.data[offset]=value;terrainDetailPixels.data[offset+1]=value;terrainDetailPixels.data[offset+2]=value;terrainDetailPixels.data[offset+3]=255}terrainDetailContext.putImageData(terrainDetailPixels,0,0);const terrainDetailTexture=new THREE.CanvasTexture(terrainDetailCanvas);terrainDetailTexture.colorSpace=THREE.SRGBColorSpace;terrainDetailTexture.wrapS=terrainDetailTexture.wrapT=THREE.RepeatWrapping;terrainDetailTexture.anisotropy=8;function makePavementTexture(kind){const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d'),image=context.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let value=(kind==='sidewalk'?224:220)+terrainNoise(x,y,5)*26+terrainNoise(x,y,19)*18+terrainNoise(x,y,53)*12;if(kind==='sidewalk'&&(x%128<2||y%128<2))value-=48;value=Math.max(0,Math.min(255,value));const i=(y*size+x)*4;image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255}context.putImageData(image,0,0);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;return texture}const regionalRoadTexture=makePavementTexture('asphalt'),sidewalkTexture=makePavementTexture('sidewalk');const worldTerrainMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:terrainDetailTexture,bumpMap:terrainDetailTexture,bumpScale:.035,vertexColors:true,roughness:1,side:THREE.DoubleSide});installFarmlandShader(worldTerrainMaterial);
    function makeRegionalPlasterTexture(){const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d'),image=context.createImageData(size,size),hash=(x,y,period)=>{x=(x%period+period)%period;y=(y%period+period)%period;let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295},noise=(x,y,cell)=>{const period=size/cell,fx=x/cell,fy=y/cell,ix=Math.floor(fx),iy=Math.floor(fy),sx=(fx-ix)**2*(3-2*(fx-ix)),sy=(fy-iy)**2*(3-2*(fy-iy)),a=THREE.MathUtils.lerp(hash(ix,iy,period),hash(ix+1,iy,period),sx),b=THREE.MathUtils.lerp(hash(ix,iy+1,period),hash(ix+1,iy+1,period),sx);return THREE.MathUtils.lerp(a,b,sy)-.5};for(let y=0;y<size;y++)for(let x=0;x<size;x++){const value=Math.max(0,Math.min(255,230+noise(x,y,32)*42+noise(x,y,8)*18+noise(x,y,2)*9)),pixel=(y*size+x)*4;image.data[pixel]=image.data[pixel+1]=image.data[pixel+2]=value;image.data[pixel+3]=255}context.putImageData(image,0,0);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;return texture}
function makeRegionalRoofTexture(){const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d');context.fillStyle='#665b51';context.fillRect(0,0,size,size);for(let row=0;row<16;row++){const y=row*16,offset=row%2?16:0;for(let column=-1;column<10;column++){const x=column*32+offset,shade=196+((row*7+column*13+100)%13)*3;context.fillStyle='rgb('+shade+','+shade+','+shade+')';context.fillRect(x+1,y+1,30,14);context.fillStyle='rgba(255,255,255,.16)';context.fillRect(x+2,y+1,28,1)}}const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);texture.anisotropy=4;return texture}
function makeRegionalSidingTexture(){const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d');context.fillStyle='#d7d2c6';context.fillRect(0,0,size,size);for(let row=0;row<16;row++){const y=row*16,base=220+((row*13)%9)-4;context.fillStyle='rgb('+base+','+(base-2)+','+(base-8)+')';context.fillRect(0,y,size,15);context.fillStyle='rgba(62,53,42,.28)';context.fillRect(0,y+15,size,1);context.fillStyle='rgba(255,255,255,.22)';context.fillRect(0,y,size,1);const offset=row%2?32:0;for(let x=offset;x<size;x+=64){context.fillStyle='rgba(59,49,39,.16)';context.fillRect(x,y+2,1,12);context.fillStyle='rgba(255,255,255,.16)';context.fillRect(x+1,y+2,1,12)}}for(let i=0;i<2500;i++){const x=(i*73)%size,y=(i*151)%size;context.fillStyle=i%2?'rgba(0,0,0,.025)':'rgba(255,255,255,.035)';context.fillRect(x,y,1,1)}const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(4,2);texture.anisotropy=8;return texture}function makeRegionalBrickTexture(){const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d');context.fillStyle='#b7a998';context.fillRect(0,0,size,size);for(let row=0;row<8;row++){const y=row*32,offset=row%2?32:0;for(let x=-64+offset;x<size;x+=64){const index=((row*11+x*3+1024)%9+9)%9,red=154+index*4,green=91+index*4,blue=70+index*3;context.fillStyle='rgb('+red+','+green+','+blue+')';context.fillRect(x+1,y+1,62,30);context.fillStyle='rgba(255,255,255,.18)';context.fillRect(x+2,y+2,60,2);context.fillStyle='rgba(45,34,26,.28)';context.fillRect(x+1,y+29,62,2);context.fillRect(x+61,y+1,2,30)}}const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(8,3);texture.anisotropy=8;return texture}
function makeStorefrontSignTexture(){const canvas=document.createElement('canvas'),context=canvas.getContext('2d');createStorefrontSignAtlas(context);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=8;return texture}const storefrontSignTexture=makeStorefrontSignTexture();const regionalPlasterTexture=makeRegionalPlasterTexture(),regionalSidingTexture=makeRegionalSidingTexture(),regionalBrickTexture=makeRegionalBrickTexture(),regionalRoofTexture=makeRegionalRoofTexture(),regionalBodyMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:regionalPlasterTexture,bumpMap:regionalPlasterTexture,bumpScale:.07,roughness:.94}),regionalArtDecoMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:decoTexture,bumpMap:decoTexture,bumpScale:.025,roughness:.84,side:THREE.DoubleSide}),regionalSidingMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:regionalSidingTexture,bumpMap:regionalSidingTexture,bumpScale:.04,roughness:.9}),regionalBrickMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:regionalBrickTexture,bumpMap:regionalBrickTexture,bumpScale:.035,roughness:.96}),regionalHouseMaterials=[regionalSidingMaterial,regionalBodyMaterial,regionalBrickMaterial],urbanFacadeMaterials=new Map(['office-tower','art-deco','midrise-commercial','apartment'].flatMap(kit=>[0,1,2,3].map(variant=>{const style=urbanFacadeSurfaceStyle(kit,variant),texture=createUrbanFacadeTexture(THREE,kit,variant);return[kit+':'+variant,new THREE.MeshStandardMaterial({color:'#ffffff',map:texture,bumpMap:texture,bumpScale:style.bumpScale,roughness:style.roughness,metalness:style.metalness})]}))),regionalRoofMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88}),regionalRoofSurfaceMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:regionalRoofTexture,bumpMap:regionalRoofTexture,bumpScale:.035,roughness:.94}),regionalFoundationMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.96,side:THREE.DoubleSide}),gardenSoilMaterial=new THREE.MeshStandardMaterial({color:'#5b4936',roughness:1}),entryPathMaterial=new THREE.MeshStandardMaterial({color:'#8f8a80',roughness:1,side:THREE.DoubleSide}),entryPaverJointMaterial=new THREE.MeshStandardMaterial({color:'#615f59',roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),forecourtStoneMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.94,side:THREE.DoubleSide});
const regionalStorefrontSignMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:storefrontSignTexture,roughness:.74,metalness:.03,side:THREE.DoubleSide}),regionalStorefrontBackingMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.68,metalness:.1}),regionalStorefrontPlanterMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88}),regionalCommercialBalconyMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.72,metalness:.08}),regionalCommercialBalconyGlassMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.24,metalness:.16,emissive:'#112326',emissiveIntensity:.11}),regionalFacadeBayMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.82,metalness:.04});
    const regionalBuildingColors={suburban:['#d6c9ac','#b8c7bc','#d8ad8a','#c6cbb9','#dfd4c2'],farm:['#bba16e','#d0bb8b','#98876b','#c8b77d','#ad996b'],desert:['#c3a179','#b99169','#d4bd93','#a58462','#d0aa79'],industrial:['#86918d','#a99d86','#788b91','#c0a878','#9c8676'],urban:['#d2c1a8','#a9c4c2','#c87f64','#b8b2a4','#d8d5c8'],artdeco:['#e0c89f','#d98769','#93b8b0','#d6b993','#b8aa99']};
    const regionalRoofColors={suburban:'#c9b99f',farm:'#786e5f',desert:'#8d7158',industrial:'#686e6a',urban:'#858a84',artdeco:'#8b7d70'};
    const coarseRegionalBuildingMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.92,metalness:0});
    function makeFacadeDetailGeometry(){const positions=[],normals=[],colors=[],indices=[],frame=new THREE.Color('#dfd0b6'),glass=new THREE.Color('#557982');function addPart(position,scale,color){const geometry=new THREE.BoxGeometry(1,1,1);geometry.computeVertexNormals();geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion(),new THREE.Vector3(...scale)));const offset=positions.length/3,p=geometry.attributes.position.array,n=geometry.attributes.normal.array;positions.push(...p);normals.push(...n);for(let i=0;i<p.length/3;i++)colors.push(color.r,color.g,color.b);for(const index of geometry.index.array)indices.push(offset+index);geometry.dispose()}for(const y of [-.455,.455])addPart([0,y,0],[1,.09,.1],frame);for(const x of [-.455,.455])addPart([x,0,0],[.09,.91,.1],frame);addPart([0,0,.015],[.78,.78,.055],glass);addPart([0,0,.055],[.045,.78,.05],frame);addPart([0,0,.055],[.78,.045,.05],frame);addPart([0,-.54,.005],[1.1,.075,.14],frame);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry}
    const gableShape=new THREE.Shape();gableShape.moveTo(-.5,0);gableShape.lineTo(.5,0);gableShape.lineTo(0,1);gableShape.closePath();const gableGeometry=new THREE.ExtrudeGeometry(gableShape,{depth:1,bevelEnabled:false});gableGeometry.translate(0,0,-.5);const regionalHipRoofGeometry=(()=>{const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,-.5,0,.5,-.1,1,.34,-.1,1,-.34,.5,0,-.5,.1,1,-.34,.1,1,.34,.5,0,.5],3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,.4,.84,.4,.16,1,0,.6,.16,.6,.84,1,1],2));geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,0,3,5,0,5,4,0,4,7,0,7,1,1,7,6,1,6,2]);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry})();const facadeDetailGeometry=makeFacadeDetailGeometry(),facadeDetailMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.66,metalness:.04,emissive:'#17262a',emissiveIntensity:.14});    const treesByChunk=new Map(),shrubsByChunk=new Map(),flowersByChunk=new Map(),forestLogsByChunk=new Map();
    for(const tree of visibleTrees){const list=treesByChunk.get(tree.chunk)||[];list.push(tree);treesByChunk.set(tree.chunk,list)}
    for(const log of generateForestFloorLogs()){const list=forestLogsByChunk.get(log.chunk)||[];list.push(log);forestLogsByChunk.set(log.chunk,list)}

    function makeTreeGeometry(archetype,variant=0){const structural=treeStructuralRecipe(archetype.id,variant);const positions=[],normals=[],colors=[],indices=[];const bark=new THREE.Color('#765b3d'),leaves=new THREE.Color(archetype.color);function add(geometry,position,scale,rotation,color){geometry.computeVertexNormals();const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale));geometry.applyMatrix4(matrix);const offset=positions.length/3,p=geometry.attributes.position.array,n=geometry.attributes.normal.array;positions.push(...p);normals.push(...n);for(let i=0;i<p.length/3;i++)colors.push(color.r,color.g,color.b);if(geometry.index)for(const i of geometry.index.array)indices.push(offset+i);else for(let i=0;i<p.length/3;i++)indices.push(offset+i);geometry.dispose()}function leaf(position,size,tint=1){add(new THREE.IcosahedronGeometry(size,2),position,[1,1,1],[0,0,0],leaves.clone().multiplyScalar(tint))}function limb(from,to,radius){const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],length=Math.hypot(dx,dy,dz),mid=[(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2],rotation=[Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz))];add(new THREE.CylinderGeometry(radius*.58,radius,length,5),mid,[1,1,1],rotation,bark.clone().multiplyScalar(.9))}add(new THREE.CylinderGeometry(TREE_TRUNK.top,TREE_TRUNK.base,TREE_TRUNK.height,9),[0,TREE_TRUNK.height/2,0],[1,1,1],[0,0,0],bark);if(archetype.id.includes('palm')){const frondCount=archetype.id==='fan-palm'?9:7,fanSpread=archetype.id==='fan-palm'?.9:.58;for(let i=0;i<frondCount;i++){const angle=i*Math.PI*2/frondCount,frond=new THREE.BoxGeometry(archetype.id==='fan-palm'?.13:.075,.025,archetype.id==='fan-palm'?.48:.56);add(frond,[Math.sin(angle)*.16,.82,Math.cos(angle)*.16],[1,1,1],[Math.cos(angle)*-fanSpread,angle,Math.sin(angle)*fanSpread],leaves.clone().multiplyScalar(.86+(i%3)*.1))}}else if(archetype.id==='joshua-tree'){for(const side of [-1,1]){add(new THREE.CylinderGeometry(.035,.075,.42,8),[side*.14,.68,0],[1,1,1],[0,0,side*1.1],bark);leaf([side*.28,.91,0],.16,.95)}leaf([0,.94,0],.18,1.08)}else if(['cypress','pine','fir'].includes(archetype.id)){const tiers=structural.tiers;for(let i=0;i<tiers.length;i++){const [y,r,h]=tiers[i];add(new THREE.ConeGeometry(r,h,10),[0,y,0],[1,1,1],[0,0,0],leaves.clone().multiplyScalar(.82+(i%3)*.1))}for(const branch of structural.branches)limb(branch.from,branch.to,branch.radius)}else if(archetype.id==='willow'){for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=Math.sin(a),z=Math.cos(a);add(new THREE.CylinderGeometry(.018,.05,.48,8),[x*.18,.57,z*.18],[1,1,1],[x*.5,0,-z*.5],bark);add(new THREE.CylinderGeometry(.012,.026,.38,8),[x*.38,.52,z*.38],[1,1,1],[x*.5,0,-z*.5],bark);leaf([x*.34,.48,z*.34],.17,.88);leaf([x*.31,.64,z*.31],.15,1.04);leaf([x*.48,.4,z*.48],.12,.9)}leaf([0,.83,0],.22,1.08)}else if(archetype.id==='orchard'){for(const [x,z] of [[0,0],[-.15,.08],[.15,-.05]])add(new THREE.CylinderGeometry(.018,.045,.32,8),[x,.63,z],[1,1,1],[x*2,0,-z*2],bark);leaf([0,.75,0],.27,1.08);leaf([-.17,.67,.06],.19,.92);leaf([.18,.67,-.05],.2,.98)}else{const wide=archetype.id==='oak'?.38:.31,top=archetype.id==='oak'?.84:.78,clumps=structural?.crowns??(archetype.id==='oak'?[[0,top,0,.28],[-.25,.69,.03,.23],[.25,.7,-.06,.24],[-.08,.9,.1,.2],[.11,.66,.22,.2]]:[[0,top,0,.3],[-wide*.62,.69,.04,.22],[wide*.6,.68,-.05,.23],[.08,.9,.02,.19]]);if(structural?.branchAngles)for(const angle of structural.branchAngles)limb([0,.15,0],[Math.sin(angle)*.35,.64,Math.cos(angle)*.35],.032);for(const [x,y,z,size] of clumps){if(Math.abs(x)>.1)add(new THREE.CylinderGeometry(.018,.045,.3,8),[x*.45,.61,z*.45],[1,1,1],[0,0,Math.sign(x)*.65],bark);leaf([x,y,z],size,.83+((Math.round((x+z+1)*10)%4)*.09))}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry}
    function makeTreeLowGeometry(archetype){const positions=[],colors=[],indices=[],bark=new THREE.Color('#765b3d'),leaves=new THREE.Color('#ffffff');function add(geometry,position,scale,rotation,color){geometry.computeVertexNormals();geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale)));const offset=positions.length/3,p=geometry.attributes.position.array;positions.push(...p);for(let i=0;i<p.length/3;i++)colors.push(color.r,color.g,color.b);if(geometry.index)for(const index of geometry.index.array)indices.push(offset+index);else for(let i=0;i<p.length/3;i++)indices.push(offset+i);geometry.dispose()}add(new THREE.CylinderGeometry(.06,.12,.72,4),[0,.36,0],[1,1,1],[0,0,0],bark);if(archetype.shape==='palm'){for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;add(new THREE.BoxGeometry(.075,.025,.48),[Math.sin(angle)*.14,.82,Math.cos(angle)*.14],[1,1,1],[-.52,angle,.18],leaves)}}else if(archetype.shape==='conifer'){for(const [y,r,h] of [[.47,.29,.52],[.7,.22,.43],[.9,.12,.28]])add(new THREE.ConeGeometry(r,h,5),[0,y,0],[1,1,1],[0,0,0],leaves)}else if(archetype.shape==='desert'){for(const side of [-1,1]){add(new THREE.CylinderGeometry(.025,.06,.38,4),[side*.14,.66,0],[1,1,1],[0,0,side*1],bark);add(new THREE.IcosahedronGeometry(.13,0),[side*.28,.83,0],[1,1,1],[0,0,0],leaves)}}else{add(new THREE.IcosahedronGeometry(.28,0),[0,.77,0],[1,1,1],[0,0,0],leaves);add(new THREE.IcosahedronGeometry(.19,0),[-.2,.68,.04],[1,1,1],[0,0,0],leaves);add(new THREE.IcosahedronGeometry(.19,0),[.2,.68,-.04],[1,1,1],[0,0,0],leaves)}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();const windWeights=new Float32Array(positions.length/3);for(let i=0;i<windWeights.length;i++)windWeights[i]=THREE.MathUtils.smoothstep(positions[i*3+1],.62,.96);geometry.setAttribute('windWeight',new THREE.BufferAttribute(windWeights,1));return geometry}
    function makeTreeBillboardGeometry(archetype){const positions=[],colors=[],indices=[],bark=new THREE.Color('#765b3d'),leaves=new THREE.Color('#ffffff');function add(geometry,position,scale,rotation,color){geometry.computeVertexNormals();geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale)));const offset=positions.length/3,p=geometry.attributes.position.array;positions.push(...p);for(let i=0;i<p.length/3;i++)colors.push(color.r,color.g,color.b);if(geometry.index)for(const index of geometry.index.array)indices.push(offset+index);else for(let i=0;i<p.length/3;i++)indices.push(offset+i);geometry.dispose()}const profiles={conifer:[[-.12,0],[.12,0],[.16,.24],[.27,.2],[.19,.43],[.35,.4],[.2,.66],[.38,.63],[0,1],[-.38,.63],[-.2,.66],[-.35,.4],[-.19,.43],[-.27,.2],[-.16,.24]],round:[[-.08,0],[.08,0],[.08,.42],[.18,.48],[.34,.47],[.43,.57],[.42,.75],[.3,.84],[.2,.93],[0,1],[-.2,.93],[-.3,.84],[-.42,.75],[-.43,.57],[-.34,.47],[-.18,.48]],palm:[[0,.62],[.1,.72],[.42,.87],[.18,.8],[.42,.75],[.12,.76],[0,.68],[-.12,.76],[-.42,.75],[-.18,.8],[-.42,.87],[-.1,.72]],desert:[[-.06,0],[.06,0],[.06,.58],[.16,.64],[.28,.64],[.28,.78],[.15,.78],[.06,.71],[-.06,.71],[-.15,.78],[-.28,.78],[-.28,.64],[-.16,.64],[-.06,.58]]},shape=new THREE.Shape();const points=profiles[archetype.shape];shape.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);shape.closePath();for(const yaw of [0,Math.PI/2])add(new THREE.ShapeGeometry(shape),[0,0,0],[1,1,1],[0,yaw,0],leaves);add(new THREE.BoxGeometry(.055,.45,.055),[0,.225,0],[1,1,1],[0,0,0],bark);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}    function attachTreeWind(geometry){const position=geometry.attributes.position,weights=new Float32Array(position.count);for(let i=0;i<position.count;i++)weights[i]=THREE.MathUtils.smoothstep(position.getY(i),.62,.96);geometry.setAttribute('windWeight',new THREE.BufferAttribute(weights,1))}    const treeGeometries=new Map(TREE_ARCHETYPES.flatMap(archetype=>Array.from({length:treeStructuralRecipe(archetype.id,3)?4:1},(_,variant)=>[archetype.id+String.fromCharCode(58)+variant,makeTreeGeometry(archetype,variant)]))),treeLowGeometries=new Map([...new Set(TREE_ARCHETYPES.map(archetype=>archetype.shape))].map(shape=>[shape,makeTreeLowGeometry(TREE_ARCHETYPES.find(archetype=>archetype.shape===shape))])),treeFarGeometries=new Map([...new Set(TREE_ARCHETYPES.map(archetype=>archetype.shape))].map(shape=>[shape,makeTreeBillboardGeometry(TREE_ARCHETYPES.find(archetype=>archetype.shape===shape))])),treeMaterial=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,color:'#ffffff',vertexColors:true,roughness:1});for(const geometry of [...treeGeometries.values(),...treeLowGeometries.values(),...treeFarGeometries.values()])attachTreeWind(geometry);treeMaterial.onBeforeCompile=shader=>{shader.uniforms.uWindTime={value:0};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\r\nattribute float windWeight;\r\nuniform float uWindTime;').replace('#include <begin_vertex>','#include <begin_vertex>\r\n#ifdef USE_INSTANCING\r\nvec4 windWorldPosition=modelMatrix*instanceMatrix*vec4(position,1.0);\r\nfloat windPhase=uWindTime*1.25+windWorldPosition.x*.021+windWorldPosition.z*.017;\r\nfloat localTreeWidth=max(length(instanceMatrix[0].xz),.05);\r\ntransformed.x+=sin(windPhase)*windWeight*.075/localTreeWidth;\r\n#endif');treeMaterial.userData.windShader=shader};treeMaterial.customProgramCacheKey=()=> 'regional-tree-wind-v1';for(const archetype of TREE_ARCHETYPES)urbanFurnishingGeometries['tree:'+archetype.id]=treeGeometries.get(archetype.id+String.fromCharCode(58)+'0');urbanFurnishingMaterials.tree=treeMaterial;function makeShrubGeometry(archetype='flowering-shrub',detail=0){const positions=[],indices=[];function add(geometry,position,scale,rotation=[0,0,0]){geometry.computeVertexNormals();geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale)));const offset=positions.length/3,vertices=geometry.attributes.position.array;positions.push(...vertices);if(geometry.index)for(const index of geometry.index.array)indices.push(offset+index);else for(let index=0;index<vertices.length/3;index++)indices.push(offset+index);geometry.dispose()}function leafBlade(angle,height,spread,width,lean=.12){const dx=Math.cos(angle),dz=Math.sin(angle),px=-dz*width/2,pz=dx*width/2,baseLeft=[px,0,pz],baseRight=[-px,0,-pz],mid=[dx*spread*.42+px*.42,height*.58,dz*spread*.42+pz*.42],midRight=[dx*spread*.42-px*.42,height*.58,dz*spread*.42-pz*.42],tip=[dx*spread,height,dz*spread],offset=positions.length/3;positions.push(...baseLeft,...baseRight,...midRight,...baseLeft,...midRight,...mid,...mid,...midRight,...tip);for(let i=0;i<9;i++)indices.push(offset+i)}if(archetype==='hedge'){for(const [x,y,z,r] of [[-.38,.3,0,.37],[0,.37,0,.43],[.38,.3,0,.37],[0,.28,.28,.32],[0,.27,-.28,.32]])add(new THREE.IcosahedronGeometry(r,detail),[x,y,z],[1.25,.72,.8],[0,x*.6,0])}else if(archetype==='flowering-shrub'){for(const [x,y,z,r] of [[0,.34,0,.34],[-.27,.48,.08,.25],[.26,.52,-.08,.26],[0,.78,0,.3],[-.08,.98,.04,.2]])add(new THREE.IcosahedronGeometry(r,detail),[x,y,z],[1,.9,.94],[0,x+z,0])}else if(archetype==='ornamental-grass'){for(let i=0;i<11;i++)leafBlade(i*Math.PI*2/11,.62+(i%4)*.1,.35+(i%3)*.09,.09,i%2?.16:-.12)}else if(archetype==='reeds'){for(let i=0;i<9;i++){const a=i*2.399,r=.1+(i%3)*.07,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.74+(i%4)*.13;add(new THREE.CylinderGeometry(.012,.024,h,4),[x,h/2,z],[1,1,1],[0,0,0]);leafBlade(a+.7,h*.86,.28,.065);leafBlade(a+2.4,h*.72,.22,.055)}}else if(archetype==='fern'){for(let i=0;i<9;i++){const a=i*Math.PI*2/9,h=.62+(i%3)*.09;leafBlade(a,h,.42,.13);for(const side of [-1,1])for(let n=1;n<=3;n++){const point=a+side*.48,radial=.11+n*.065;add(new THREE.IcosahedronGeometry(.075,0),[Math.cos(a)*radial+Math.cos(point)*.055,.14+n*.11,Math.sin(a)*radial+Math.sin(point)*.055],[1.8,.55,.8],[0,point,0])}}}else if(archetype==='cactus'){add(new THREE.CylinderGeometry(.14,.19,1.12,6),[0,.56,0],[1,1,1]);for(const side of [-1,1]){const x=side*.19;add(new THREE.CylinderGeometry(.075,.095,.48,5),[x,.52,0],[1,1,1]);add(new THREE.CylinderGeometry(.065,.08,.3,5),[x,.84,0],[1,1,1])}}else if(archetype==='succulent'){for(let i=0;i<9;i++){const a=i*Math.PI*2/9,r=.26,h=.28+(i%3)*.07;add(new THREE.IcosahedronGeometry(.24,0),[Math.cos(a)*r,.18+h*.25,Math.sin(a)*r],[.55,h*2,.85],[0,-a,Math.PI/3])}add(new THREE.IcosahedronGeometry(.18,0),[0,.33,0],[.8,1.05,.8])}else{for(let i=0;i<9;i++){const x=(i-4)*.12,z=Math.sin(i*1.7)*.19,y=.12+Math.abs(Math.sin(i*1.1))*.08;add(new THREE.IcosahedronGeometry(.16+(i%3)*.02,0),[x,y,z],[1.45,.48,.92],[0,i*.7,0])}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}function makeFlowerGeometry(){const positions=[],colors=[],indices=[];function triangle(a,b,c,color){const start=positions.length/3;positions.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(...color);indices.push(start,start+1,start+2)}for(const [x,z,h] of [[-.35,-.12,1.35],[.28,.13,1.05],[.04,-.3,.85]]){const green=[.25,.45,.16],cream=[1,1,1];triangle([x-.045,0,z],[x+.045,0,z],[x,h,z],green);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,b=(i+1)*Math.PI*2/5,tip=(a+b)/2;triangle([x,h,z],[x+Math.cos(a)*.16,h+.04,z+Math.sin(a)*.16],[x+Math.cos(tip)*.48,h+.09,z+Math.sin(tip)*.48],cream);triangle([x,h,z],[x+Math.cos(tip)*.48,h+.09,z+Math.sin(tip)*.48],[x+Math.cos(b)*.16,h+.04,z+Math.sin(b)*.16],cream)}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}const shrubArchetypeGeometries=new Map(SHRUB_ARCHETYPES.map(type=>[type,makeShrubGeometry(type)])),houseShrubGeometry=makeShrubGeometry('flowering-shrub',1),flowerGeometry=makeFlowerGeometry(),courtFlowerGeometry=gardenFlowerGeometry(THREE),treeWellGeometry=new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),treeWellRimGeometry=new THREE.TorusGeometry(1,.055,5,20).rotateX(-Math.PI/2),treeWellMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1}),treeWellRimMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9}),flowerMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:1}),plantMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:1}),shrubColors=['#52734c','#66814b','#788d54','#536c53','#73804a','#5d755c','#84915b','#49684d'].map(c=>new THREE.Color(c)),flowerColors=['#e5d49a','#d98176','#bd91c0','#e0b758','#e9a7ba','#f0e8d0','#d39c68','#8d9a66'].map(c=>new THREE.Color(c));
    // The layout worker can finish before terrain and plant geometry exist.
    // Start here so the instance roots always use the final ground sampler.
    const meadowCounts = {flowers:0,grass:0,batches:0};
    urbanBlockLayoutInstallPromise.then(async ()=>{
      const buckets = new Map(), plant = new THREE.Object3D();
      let start=performance.now();
      for (const plan of urbanPublicSurfacePlans) {
        for (const quad of plan.landscapeQuads ?? []) {
          for (const item of meadowPlants(quad)) {
            const address=chunkAddress(item.x,item.z);
            if (!address) continue;
            const point=worldToLegacy(item.x,item.z);
            const key=address.column+':'+address.row+':'+item.grass;
            if(!buckets.has(key)) buckets.set(key,[]);
            buckets.get(key).push({...item,...point});
          }
          if(performance.now()-start>4){
            await new Promise(resolve=>requestAnimationFrame(resolve));
            start=performance.now();
          }
        }
      }
      for(const [key,items] of buckets){
        const grass=items[0].grass;
        const mesh=new THREE.InstancedMesh(grass ? shrubArchetypeGeometries.get('ornamental-grass') : flowerGeometry,
          grass ? plantMaterial : flowerMaterial,items.length);
        mesh.name='meadow-'+key;
        for(let i=0;i<items.length;i++){
          const item=items[i];
          plant.position.set(item.x,terrainHeight(item.x,item.z)+.015,item.z);
          plant.rotation.y=item.angle;
          plant.scale.setScalar(item.scale);
          plant.updateMatrix();
          mesh.setMatrixAt(i,plant.matrix);
          mesh.setColorAt(i,(grass ? shrubColors : flowerColors)[item.variant]);
        }
        mesh.computeBoundingSphere();
        scene.add(mesh);
        meadowCounts[grass?'grass':'flowers']+=items.length;
        meadowCounts.batches++;
        if(performance.now()-start>4){
          await new Promise(resolve=>requestAnimationFrame(resolve));
          start=performance.now();
        }
      }
    }).catch(error=>console.error('Meadow planting failed',error));
    const fallenLogGeometry=new THREE.CylinderGeometry(.18,.24,1,7,1),fallenLogMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,emissive:'#281b10',emissiveIntensity:.22});
    const fallenLogColors=['#96714d','#aa8259','#815f42','#bb9566'].map(color=>new THREE.Color(color));
    function makeFarmFieldTexture(){const size=128,pixels=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let hash=Math.imul((x+0x4000)^Math.imul(y+0x4000,0x45d9f3b),0x119de1f3);hash=Math.imul(hash^(hash>>>16),0x45d9f3b);const grain=((hash^(hash>>>16))>>>0)/0x1_0000_0000;let broadHash=Math.imul((x>>3)+0x4000,0x45d9f3b)^Math.imul((y>>3)+0x4000,0x119de1f3);broadHash=Math.imul(broadHash^(broadHash>>>16),0x45d9f3b);const broad=((broadHash^(broadHash>>>16))>>>0)/0x1_0000_0000,variation=(grain-.5)*16+(broad-.5)*14,offset=(y*size+x)*4;pixels[offset]=THREE.MathUtils.clamp(246+variation,0,255);pixels[offset+1]=THREE.MathUtils.clamp(250+variation,0,255);pixels[offset+2]=THREE.MathUtils.clamp(238+variation,0,255);pixels[offset+3]=255}const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture}
    const farmFieldSurfaceMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,side:THREE.DoubleSide,map:makeFarmFieldTexture()});
    const farmCropRowMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,side:THREE.DoubleSide});
    function makeFarmFenceGeometry(){
      const pieces=[new THREE.BoxGeometry(4.2,.09,.085).translate(0,.34,0),
        new THREE.BoxGeometry(4.2,.09,.085).translate(0,.7,0),
        new THREE.BoxGeometry(.14,1,.14).translate(0,.5,0)];
      const geometry=mergeGeometries(pieces,false);for(const piece of pieces)piece.dispose();
      geometry.computeBoundingSphere();return geometry;
    }
    const farmFenceGeometry=makeFarmFenceGeometry(),farmFenceMaterial=new THREE.MeshStandardMaterial({color:'#98754e',roughness:.92});
    function createFarmFieldMesh(data,name,material){
      if(!data.indices.length)return null;
      const geometry=new THREE.BufferGeometry(),positions=data.positions,uvs=[];
      for(let index=0;index<positions.length;index+=3){const point=worldToLegacy(positions[index],positions[index+2]);positions[index]=point.x;positions[index+2]=point.z;uvs.push(point.x*.075,point.z*.075)}
      geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      geometry.setAttribute('color',new THREE.BufferAttribute(data.colors,3));
      geometry.setIndex(new THREE.BufferAttribute(data.indices,1));geometry.computeVertexNormals();geometry.computeBoundingSphere();
      const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;
      return {mesh,geometry};
    }
    function* addRegionalFarmFields(group,column,row){
      const chunkKey=column+':'+row,fields=farmFieldsByChunk.get(chunkKey)||[],chunkSize=WORLD_MANIFEST.chunkSize;
      group.userData.farmFieldCount=fields.length;group.userData.farmCropRows=0;group.userData.farmCropSegments=0;group.userData.farmHedgeCount=0;group.userData.farmPasturePlantCount=0;
      group.userData.farmFieldGeometries=[];group.userData.farmRowMeshes=[];group.userData.farmHedgeMeshes=[];group.userData.farmGrassMeshes=[];group.userData.farmFenceMeshes=[];
      if(!fields.length)return;
      const bounds={minX:WORLD_MANIFEST.envelope.minX+column*chunkSize,maxX:WORLD_MANIFEST.envelope.minX+(column+1)*chunkSize,minZ:WORLD_MANIFEST.envelope.minZ+row*chunkSize,maxZ:WORLD_MANIFEST.envelope.minZ+(row+1)*chunkSize};
      const data=yield* buildFarmFieldChunkData(fields,{bounds,heightAt:(x,z)=>{const point=worldToLegacy(x,z);return terrainHeight(point.x,point.z)},rowsPerBatch:1});
      const fenceSections=yield* buildPastureFenceSections(fields,{bounds,sectionsPerBatch:64});
      const surface=createFarmFieldMesh(data.surface,'farm-field-surfaces:'+chunkKey,farmFieldSurfaceMaterial);
      if(surface){group.add(surface.mesh);group.userData.farmFieldGeometries.push(surface.geometry)}
      const rows=createFarmFieldMesh(data.cropRows,'farm-crop-rows:'+chunkKey,farmCropRowMaterial);
      if(rows){group.add(rows.mesh);group.userData.farmRowMeshes.push(rows.mesh);group.userData.farmFieldGeometries.push(rows.geometry)}
      group.userData.farmCropRows=data.rowCount;group.userData.farmCropSegments=data.cropSegmentCount;group.userData.farmHedgeCount=data.hedges.length;group.userData.farmPasturePlantCount=data.pasturePlants.length;
      if(data.pasturePlants.length){
        const mesh=new THREE.InstancedMesh(shrubArchetypeGeometries.get('ornamental-grass'),plantMaterial,data.pasturePlants.length),dummy=new THREE.Object3D();
        mesh.name='farm-pasture-grass:'+chunkKey;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;
        for(let index=0;index<data.pasturePlants.length;index++){
          const plant=data.pasturePlants[index],point=worldToLegacy(...plant.center);
          dummy.position.set(point.x,terrainHeight(point.x,point.z)+.035,point.z);
          dummy.rotation.set(0,worldYawToLegacy(plant.yaw),0);dummy.scale.set(plant.scale,plant.scale,plant.scale);dummy.updateMatrix();
          mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,shrubColors[plant.variant]);
          if((index&63)===63)yield {phase:'pasture-grass',completed:index+1,total:data.pasturePlants.length};
        }
        mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
        group.add(mesh);group.userData.farmGrassMeshes.push(mesh);
      }
      if(data.hedges.length){
        const mesh=new THREE.InstancedMesh(shrubArchetypeGeometries.get('hedge'),plantMaterial,data.hedges.length),dummy=new THREE.Object3D();
        mesh.name='farm-hedgerows:'+chunkKey;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;
        for(let index=0;index<data.hedges.length;index++){
          const site=data.hedges[index],point=worldToLegacy(...site.center);
          dummy.position.set(point.x,terrainHeight(point.x,point.z)+.08,point.z);
          dummy.rotation.set(0,worldYawToLegacy(site.yaw),0);dummy.scale.set(4.15,1.85,1.55);dummy.updateMatrix();
          mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,shrubColors[site.variant]);
          if((index&63)===63)yield {phase:'farm-hedges',completed:index+1,total:data.hedges.length};
        }
        mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
        group.add(mesh);group.userData.farmHedgeMeshes.push(mesh);
      }
      if(fenceSections.length){
        const mesh=new THREE.InstancedMesh(farmFenceGeometry,farmFenceMaterial,fenceSections.length),dummy=new THREE.Object3D();
        mesh.name='farm-pasture-fences:'+chunkKey;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;
        for(let index=0;index<fenceSections.length;index++){
          const section=fenceSections[index],point=worldToLegacy(...section.center);
          dummy.position.set(point.x,terrainHeight(point.x,point.z),point.z);
          dummy.rotation.set(0,worldYawToLegacy(section.yaw),0);dummy.scale.set(section.length/4.2,1,1);dummy.updateMatrix();
          mesh.setMatrixAt(index,dummy.matrix);
          if((index&63)===63)yield {phase:'pasture-fence-instances',completed:index+1,total:fenceSections.length};
        }
        mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
        group.add(mesh);group.userData.farmFenceMeshes.push(mesh);
      }
    }
    function addRegionalForestLogs(group,column,row){
      const logs=forestLogsByChunk.get(column+':'+row)||[];
      group.userData.forestLogCount=logs.length;
      if(!logs.length)return;
      const mesh=new THREE.InstancedMesh(fallenLogGeometry,fallenLogMaterial,logs.length),dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3();
      mesh.name='forest-floor-logs:'+column+':'+row;mesh.castShadow=false;mesh.receiveShadow=true;
      for(let index=0;index<logs.length;index++){
        const log=logs[index],[worldX,worldZ]=log.center,dx=Math.cos(log.yaw)*log.length*.5,dz=Math.sin(log.yaw)*log.length*.5;
        const a=worldToLegacy(worldX-dx,worldZ-dz),b=worldToLegacy(worldX+dx,worldZ+dz),heightA=terrainHeight(a.x,a.z),heightB=terrainHeight(b.x,b.z);
        axis.set(b.x-a.x,heightB-heightA,b.z-a.z);const length=axis.length();axis.normalize();
        dummy.position.set((a.x+b.x)*.5,(heightA+heightB)*.5+log.radius*.9,(a.z+b.z)*.5);
        dummy.quaternion.setFromUnitVectors(up,axis);dummy.scale.set(log.radius/.24,length,log.radius/.24);dummy.updateMatrix();
        mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,fallenLogColors[log.barkTone]);
      }
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
    }
    function addRegionalTrees(group,column,row){
      const trees=treesByChunk.get(column+':'+row)||[];
      group.userData.treeMeshes=[];
      group.userData.treeLowMeshes=[];
      group.userData.treeFarMeshes=[];
      group.userData.treeWellMeshes=[];
      group.userData.treeWellCount=0;
      group.userData.treeCount=trees.length;
      group.userData.treeData=trees;
      if(!trees.length)return;
      group.userData.treeWellCount=trees.reduce((count,tree)=>count+(tree.streetTree?1:0),0);
      group.userData.treeBuiltLod=null;
      group.userData.treeBuildTargetLod=null;
      group.userData.setTreeLod=lod=>{
        const chunkKey=group.userData.chunkColumn+':'+group.userData.chunkRow,jobKey=chunkKey+':tree-lod';
        if(group.userData.treeBuiltLod===lod){regionalChunkBuildQueue.cancel(jobKey);group.userData.treeBuildTargetLod=null;return}
        if(group.userData.treeBuildTargetLod===lod)return;
        const staging=new THREE.Group();for(const name of ['treeMeshes','treeLowMeshes','treeFarMeshes','treeWellMeshes'])staging.userData[name]=[];
        const iterator=buildRegionalTreeLod(group,lod,staging);
        regionalChunkBuildQueue.enqueue({key:jobKey,chunkKey,kind:'tree-lod',group,targetLod:lod,staging,iterator,commit:commitRegionalTreeLodStage,dispose:()=>{disposeStagedTreeLod(staging);if(group.userData.treeBuildTargetLod===lod)group.userData.treeBuildTargetLod=null}});
        group.userData.treeBuildTargetLod=lod;
      };
    }
    function disposeStagedTreeLod(staging){for(const mesh of [...staging.children]){staging.remove(mesh);mesh.dispose?.()}for(const name of ['treeMeshes','treeLowMeshes','treeFarMeshes','treeWellMeshes'])staging.userData[name]=[]}
    function* buildRegionalTreeLod(group,lod,staging){
      if(lod==='skyline')return;
      const trees=group.userData.treeData||[],bySpeciesCell=new Map(),byShapeCell=new Map(),streetTreesByCell=new Map(),dummy=new THREE.Object3D();let streetIndex=0;
      for(let index=0;index<trees.length;index++){
        const tree=trees[index],cellKey=worldRenderCellKey(...tree.center);
        if(lod==='full'){
          const structuralVariant=treeStructuralVariant(tree.species,tree.variant),speciesKey=`${cellKey}:${tree.species}`+`:${structuralVariant}`,speciesBatch=bySpeciesCell.get(speciesKey)||{cellKey,species:tree.species,variant:structuralVariant,items:[]};speciesBatch.items.push(tree);bySpeciesCell.set(speciesKey,speciesBatch);
          if(tree.streetTree){const wellBatch=streetTreesByCell.get(cellKey)||[];wellBatch.push({tree,sourceIndex:streetIndex++});streetTreesByCell.set(cellKey,wellBatch)}
        }else if(lod==='simplified'||lod==='coarse'){
          const shapeKey=`${cellKey}:${tree.shape}`,shapeBatch=byShapeCell.get(shapeKey)||{cellKey,shape:tree.shape,items:[]};shapeBatch.items.push(tree);byShapeCell.set(shapeKey,shapeBatch);
        }
        if((index&31)===31)yield {phase:'grouping',completed:index+1,total:trees.length};
      }
      const fill=(mesh,entries,writeInstance)=>populateInstanceBatches(mesh,entries,(tree,index)=>writeInstance(tree,index,mesh),{batchSize:16});
      if(lod==='full'&&streetTreesByCell.size){
        for(const [cellKey,entries] of streetTreesByCell)for(const [wellIndex,geometry,material,scale,yOffset] of [[0,treeWellGeometry,treeWellMaterial,.58,.02],[1,treeWellRimGeometry,treeWellRimMaterial,.66,.026]]){
          const wells=new THREE.InstancedMesh(geometry,material,entries.length);wells.name=`tree-well-${cellKey}-${wellIndex}`;wells.castShadow=false;wells.receiveShadow=true;staging.add(wells);staging.userData.treeWellMeshes.push(wells);
          yield* fill(wells,entries,(entry,index)=>{const {tree,sourceIndex}=entry,p=worldToLegacy(...tree.center),tint=wellIndex===0?(sourceIndex%3===0?'#594634':sourceIndex%3===1?'#68513c':'#4f4334'):(sourceIndex%3===0?'#96907f':sourceIndex%3===1?'#a19a87':'#8d897c');dummy.position.set(p.x,terrainHeight(p.x,p.z)+yOffset,p.z);dummy.rotation.set(0,tree.rotation,0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();wells.setMatrixAt(index,dummy.matrix);wells.setColorAt(index,new THREE.Color(tint))});
        }
      }
      if(lod==='full'){
        for(const {cellKey,species,variant,items:list} of bySpeciesCell.values()){
          const high=new THREE.InstancedMesh(treeGeometries.get(species+String.fromCharCode(58)+variant),treeMaterial,list.length);high.name=`tree-high-${cellKey}-${species}-${variant}`;high.castShadow=true;high.receiveShadow=false;staging.add(high);staging.userData.treeMeshes.push(high);
          yield* fill(high,list,(tree,index)=>{const p=worldToLegacy(...tree.center);dummy.position.set(p.x,terrainHeight(p.x,p.z),p.z);dummy.rotation.set(0,tree.rotation,0);dummy.scale.set(tree.radius,tree.height,tree.radius);dummy.updateMatrix();high.setMatrixAt(index,dummy.matrix)});
        }
      }else if(lod==='simplified'||lod==='coarse'){
        for(const {cellKey,shape,items:list} of byShapeCell.values()){
          const geometry=lod==='simplified'?treeLowGeometries.get(shape):treeFarGeometries.get(shape),mesh=new THREE.InstancedMesh(geometry,treeMaterial,list.length);mesh.castShadow=mesh.receiveShadow=false;staging.add(mesh);
          mesh.name=`tree-${lod}-${cellKey}-${shape}`;
          if(lod==='simplified')staging.userData.treeLowMeshes.push(mesh);else staging.userData.treeFarMeshes.push(mesh);
          yield* fill(mesh,list,(tree,index)=>{const p=worldToLegacy(...tree.center);dummy.position.set(p.x,terrainHeight(p.x,p.z),p.z);dummy.rotation.set(0,tree.rotation,0);dummy.scale.set(tree.radius,tree.height,tree.radius);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,new THREE.Color(tree.color))});
        }
      }
    }
    function setTreeLodVisibility(group,lod){for(const mesh of group.userData.treeMeshes||[])mesh.visible=lod==='full';for(const mesh of group.userData.treeLowMeshes||[])mesh.visible=lod==='simplified';for(const mesh of group.userData.treeFarMeshes||[])mesh.visible=lod==='coarse';for(const mesh of group.userData.treeWellMeshes||[])mesh.visible=lod==='full'}
    function adoptRegionalTreeLodStage(group,staging,lod){
      for(const name of ['treeMeshes','treeLowMeshes','treeFarMeshes','treeWellMeshes']){for(const mesh of group.userData[name]||[]){group.remove(mesh);mesh.dispose?.()}group.userData[name]=staging.userData[name]||[];staging.userData[name]=[]}
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      group.userData.treeBuiltLod=lod;group.userData.treeBuildTargetLod=null;setTreeLodVisibility(group,lod);
      if(group.userData.initialTreeLodWarmupTarget===lod)group.userData.initialTreeLodWarmupTarget=null;
    }
    function commitRegionalTreeLodStage(job){
      const {group,staging,targetLod}=job;
      if(activeTerrainChunks.get(job.chunkKey)!==group||group.userData.visibilityLodLevel!==targetLod||group.userData.treeBuildTargetLod!==targetLod){disposeStagedTreeLod(staging);return}
      adoptRegionalTreeLodStage(group,staging,targetLod);
    }
    function* buildRegionalShrubMeshes(staging,shrubs){
      const byCell=new Map(),archetypeOrdinals=Array(SHRUB_ARCHETYPES.length).fill(0),dummy=new THREE.Object3D();
      const shrubCount=groundCoverPlantCount(shrubs);
      for(let index=0;index<shrubCount;index++){
        const plant=groundCoverPlantAt(shrubs,index),cellKey=worldRenderCellKey(...plant.center),key=`${cellKey}:${plant.archetypeIndex}`;
        let batch=byCell.get(key);if(!batch){batch={cellKey,archetypeIndex:plant.archetypeIndex,items:[]};byCell.set(key,batch)}
        batch.items.push({...plant,sourceIndex:archetypeOrdinals[plant.archetypeIndex]++});
        if((index&31)===31)yield {phase:'grouping',completed:index+1,total:shrubCount};
      }
      const shrubScales=[1.16,1,.76,.88,.84,.76,.68,.9];
      for(const {cellKey,archetypeIndex:variant,items} of byCell.values()){
        const mesh=new THREE.InstancedMesh(shrubArchetypeGeometries.get(SHRUB_ARCHETYPES[variant]),plantMaterial,items.length);
        mesh.name=`shrub-cell-${cellKey}-${variant}`;mesh.castShadow=mesh.receiveShadow=false;staging.add(mesh);staging.userData.shrubMeshes.push(mesh);
        yield* populateInstanceBatches(mesh,items,(plant,index)=>{
          const p=worldToLegacy(...plant.center),sourceIndex=plant.sourceIndex,hedgerowScale=variant===0?2:1,scale=shrubScales[variant]*hedgerowScale*(.88+(sourceIndex%4)*.06)*forestUnderstoryScaleAt(...plant.center,'shrub');
          dummy.position.set(p.x,terrainHeight(p.x,p.z),p.z);dummy.rotation.set(0,(plant.variant+sourceIndex%3)*Math.PI/5,0);
          dummy.scale.set(scale,scale,scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,shrubColors[plant.variant]);
        });
      }
    }
    function* buildRegionalFlowerMeshes(staging,flowers){
      const flowerCount=groundCoverPlantCount(flowers);
      if(!flowerCount)return;
      const byCell=new Map(),dummy=new THREE.Object3D();
      for(let index=0;index<flowerCount;index++){
        const plant=groundCoverPlantAt(flowers,index),cellKey=worldRenderCellKey(...plant.center),items=byCell.get(cellKey)||[];
        items.push({...plant,sourceIndex:index});byCell.set(cellKey,items);
        if((index&15)===15)yield {phase:'populate',completed:index+1,total:flowerCount};
      }
      for(const [cellKey,items] of byCell){
        const mesh=new THREE.InstancedMesh(flowerGeometry,flowerMaterial,items.length);
        mesh.name=`flower-cell-${cellKey}`;mesh.castShadow=mesh.receiveShadow=false;staging.add(mesh);staging.userData.flowerMeshes.push(mesh);
        for(let index=0;index<items.length;index++){
          const plant=items[index],p=worldToLegacy(...plant.center),scale=(.16+(plant.variant%4)*.035)*forestUnderstoryScaleAt(...plant.center,'flower');
          dummy.position.set(p.x,terrainHeight(p.x,p.z),p.z);dummy.rotation.set(0,plant.variant*Math.PI/4,0);dummy.scale.set(scale,scale*.75,scale);
          dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,flowerColors[plant.variant]);
          if((plant.sourceIndex&15)===15)yield {phase:'populate',completed:plant.sourceIndex+1,total:flowerCount};
        }
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      }
    }
    function disposeStagedPlantMeshes(staging,meshField){for(const mesh of [...staging.children]){staging.remove(mesh);mesh.dispose?.()}staging.userData[meshField]=[]}
    function queueRegionalPlantBuild(group,detailKind){
      const plural=detailKind==='shrub'?'shrubs':'flowers',ready=detailKind==='shrub'?shrubPopulationReady:flowerPopulationReady;
      const meshField=detailKind+'Meshes',appliedField=detailKind+'DataApplied',targetField=detailKind+'BuildTarget',countField=detailKind+'Count';
      if(!ready||!group.userData.fullDetailRequested||group.userData.lodLevel!=='full'||group.userData[appliedField]||group.userData[targetField]==='full')return;
      const chunkKey=group.userData.chunkColumn+':'+group.userData.chunkRow,items=(detailKind==='shrub'?shrubsByChunk:flowersByChunk).get(chunkKey)||[];
      const itemCount=groundCoverPlantCount(items);
      group.userData[countField]=itemCount;
      if(!itemCount){group.userData[appliedField]=true;return}
      const staging=new THREE.Group();staging.userData[meshField]=[];
      const iterator=detailKind==='shrub'?buildRegionalShrubMeshes(staging,items):buildRegionalFlowerMeshes(staging,items),jobKey=chunkKey+':'+plural;
      regionalChunkBuildQueue.enqueue({key:jobKey,chunkKey,kind:'ground-cover',detailKind,group,staging,iterator,commit:commitRegionalPlantStage,dispose:()=>{disposeStagedPlantMeshes(staging,meshField);if(group.userData[targetField]==='full')group.userData[targetField]=null}});
      group.userData[targetField]='full';
    }
    function disposeStagedPortYardMeshes(staging){for(const mesh of [...staging.children]){staging.remove(mesh);mesh.dispose?.()}staging.userData.portYardMeshes=[]}
    function queueRegionalPortYardBuild(group,chunkKey){
      if(!group.userData.fullDetailRequested||group.userData.lodLevel!=='full'||group.userData.portYardBuilt||group.userData.portYardBuildTarget==='full')return;
      const details=portYardDetailsByChunk.get(chunkKey)||[];
      group.userData.portYardDetailCount=details.length;group.userData.portYardStackCount=details.reduce((count,item)=>count+(item.kind==='containerStack'?1:0),0);
      if(!details.length){group.userData.portYardBuilt=true;return}
      const staging=new THREE.Group();staging.userData.portYardMeshes=[];
      const iterator=buildPortYardInstanceStage({details,staging,THREE,containerGeometries:portContainerGeometries,materials:portYardMaterials,craneGeometry:portCraneGeometry,canopyGeometry:portCanopyGeometry,tankGeometry:portTankGeometry,worldToLegacy,terrainHeight,sceneYaw:portYardSceneYaw});
      regionalChunkBuildQueue.enqueue({key:chunkKey+':port-yard',chunkKey,kind:'port-yard',group,staging,iterator,commit:commitRegionalPortYardStage,dispose:()=>{disposeStagedPortYardMeshes(staging);if(group.userData.portYardBuildTarget==='full')group.userData.portYardBuildTarget=null}});
      group.userData.portYardBuildTarget='full';
    }
    function commitRegionalPortYardStage(job){
      const {group,staging}=job;
      if(activeTerrainChunks.get(job.chunkKey)!==group||group.userData.lodLevel!=='full'||!group.userData.fullDetailRequested||group.userData.portYardBuildTarget!=='full'){
        disposeStagedPortYardMeshes(staging);if(group.userData.portYardBuildTarget==='full')group.userData.portYardBuildTarget=null;return;
      }
      for(const mesh of group.userData.portYardDetailMeshes||[]){group.remove(mesh);mesh.dispose?.()}
      group.userData.portYardDetailMeshes=staging.userData.portYardMeshes||[];staging.userData.portYardMeshes=[];
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      group.userData.portYardBuilt=true;group.userData.portYardBuildTarget=null;
    }
    function disposeStagedCourtyardStage(staging){
      for(const child of [...staging.children]){staging.remove(child);if(child.isInstancedMesh)child.dispose?.()}
      const owned=staging.userData.courtyardOwnedGeometries||new Set(staging.userData.courtyardGeometries||[]);
      for(const geometry of owned)geometry.dispose();
      owned.clear();staging.userData.courtyardGeometries=[];
    }
    function queueRegionalCourtyardBuild(group,chunkKey){
      if(!group.userData.fullDetailRequested||group.userData.lodLevel!=='full'||group.userData.courtyardBuilt||group.userData.courtyardBuildTarget==='full')return;
      const plans=regionalCourtyardsByChunk.get(chunkKey)||[];group.userData.urbanCourtyardCount=plans.length;
      if(!plans.length){group.userData.courtyardBuilt=true;return}
      const staging=new THREE.Group();staging.userData.courtyardGeometries=[];staging.userData.courtyardOwnedGeometries=new Set();
      const iterator=buildRegionalCourtyardStage(staging,...chunkKey.split(':').map(Number));
      regionalChunkBuildQueue.enqueue({key:chunkKey+':courtyard',chunkKey,kind:'courtyard',group,staging,iterator,commit:commitRegionalCourtyardStage,dispose:()=>{disposeStagedCourtyardStage(staging);if(group.userData.courtyardBuildTarget==='full')group.userData.courtyardBuildTarget=null}});
      group.userData.courtyardBuildTarget='full';
    }
    function commitRegionalCourtyardStage(job){
      const {group,staging}=job;
      if(activeTerrainChunks.get(job.chunkKey)!==group||group.userData.lodLevel!=='full'||!group.userData.fullDetailRequested||group.userData.courtyardBuildTarget!=='full'){
        disposeStagedCourtyardStage(staging);if(group.userData.courtyardBuildTarget==='full')group.userData.courtyardBuildTarget=null;return;
      }
      for(const mesh of group.userData.courtyardDetailMeshes||[])group.remove(mesh);
      for(const geometry of group.userData.courtyardGeometries||[])geometry.dispose();
      group.userData.courtyardDetailMeshes=[...staging.children];
      group.userData.courtyardGeometries=[...(staging.userData.courtyardOwnedGeometries||[])];
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      staging.userData.courtyardOwnedGeometries?.clear();staging.userData.courtyardGeometries=[];
      group.userData.courtyardBuilt=true;group.userData.courtyardBuildTarget=null;
    }
    function commitRegionalPlantStage(job){
      const {group,staging,detailKind}=job,meshField=detailKind+'Meshes',appliedField=detailKind+'DataApplied',targetField=detailKind+'BuildTarget';
      if(activeTerrainChunks.get(job.chunkKey)!==group||group.userData.lodLevel!=='full'||!group.userData.fullDetailRequested||group.userData[targetField]!=='full'){
        disposeStagedPlantMeshes(staging,meshField);if(group.userData[targetField]==='full')group.userData[targetField]=null;return;
      }
      for(const mesh of group.userData[meshField]||[]){group.remove(mesh);mesh.dispose?.()}
      group.userData[meshField]=staging.userData[meshField]||[];staging.userData[meshField]=[];
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      group.userData.plantMeshes=[...(group.userData.shrubMeshes||[]),...(group.userData.flowerMeshes||[])];
      group.userData[appliedField]=true;group.userData[targetField]=null;
    }
    function addRegionalPlants(group,column,row){
      group.userData.plantMeshes=[];group.userData.shrubMeshes=[];group.userData.flowerMeshes=[];
      group.userData.shrubDataApplied=false;group.userData.flowerDataApplied=false;
      group.userData.shrubBuildTarget=null;group.userData.flowerBuildTarget=null;
      group.userData.shrubCount=0;group.userData.flowerCount=0;
    }
    function buildFullDetailChunkMeshes(group){
      if(group.userData.fullDetailRequested)return;
      const column=group.userData.chunkColumn,row=group.userData.chunkRow;
      group.userData.urbanCourtyardCount=(regionalCourtyardsByChunk.get(column+':'+row)||[]).length;
      group.userData.courtyardGeometries=[];group.userData.courtyardDetailMeshes=[];group.userData.courtyardBuilt=false;group.userData.courtyardBuildTarget=null;
      group.userData.portYardDetailMeshes=[];group.userData.portYardBuilt=false;group.userData.portYardBuildTarget=null;
      addRegionalPlants(group,column,row);
      group.userData.streetFurnitureMeshes=[];group.userData.streetFurnitureBuilt=false;
      group.userData.fullDetailRequested=true;
    }
    function disposeFullDetailChunkMeshes(group){
      if(!group.userData.fullDetailRequested)return;
      const meshes=new Set([
        ...(group.userData.courtyardDetailMeshes||[]),
        ...(group.userData.portYardDetailMeshes||[]),
        ...(group.userData.plantMeshes||[]),
        ...(group.userData.streetFurnitureMeshes||[]),
      ]);
      for(const mesh of meshes){group.remove(mesh);if(mesh.isInstancedMesh)mesh.dispose?.()}
      for(const geometry of group.userData.courtyardGeometries||[])geometry.dispose();
      group.userData.courtyardGeometries=[];
      group.userData.courtyardDetailMeshes=[];
      group.userData.courtyardBuilt=false;group.userData.courtyardBuildTarget=null;
      group.userData.portYardDetailMeshes=[];
      group.userData.plantMeshes=[];
      group.userData.shrubMeshes=[];group.userData.shrubDataApplied=false;group.userData.shrubBuildTarget=null;
      group.userData.flowerMeshes=[];
      group.userData.flowerDataApplied=false;group.userData.flowerBuildTarget=null;
      group.userData.streetFurnitureMeshes=[];
      group.userData.streetFurnitureBuilt=false;group.userData.streetFurnitureBuildTarget=null;
      group.userData.portYardBuilt=false;group.userData.portYardBuildTarget=null;
      group.userData.fullDetailRequested=false;
    }
    function applyChunkLodVisibility(group,lod){
      const fullDetail=lod==='full';
      const chunkKey=group.userData.chunkColumn+':'+group.userData.chunkRow;
      if(fullDetail){buildFullDetailChunkMeshes(group);queueRegionalCourtyardBuild(group,chunkKey);queueRegionalPortYardBuild(group,chunkKey);queueRegionalPlantBuild(group,'shrub');queueRegionalPlantBuild(group,'flower');queueRegionalStreetFurnitureBuild(group,chunkKey)}else{regionalChunkBuildQueue.cancel(chunkKey+':courtyard');regionalChunkBuildQueue.cancel(chunkKey+':port-yard');regionalChunkBuildQueue.cancel(chunkKey+':shrubs');regionalChunkBuildQueue.cancel(chunkKey+':flowers');regionalChunkBuildQueue.cancel(chunkKey+':street-furniture');group.userData.courtyardBuildTarget=null;group.userData.portYardBuildTarget=null;group.userData.shrubBuildTarget=null;group.userData.flowerBuildTarget=null;group.userData.streetFurnitureBuildTarget=null;disposeFullDetailChunkMeshes(group)}
      group.userData.visibilityLodLevel=lod;group.userData.setTreeLod?.(lod);setRegionalBuildingLod(group,lod);
      for(const mesh of group.userData.courtyardDetailMeshes||[])mesh.visible=fullDetail;
      for(const mesh of group.userData.portYardDetailMeshes||[])mesh.visible=fullDetail;
      const treeLod=group.userData.treeBuildTargetLod?group.userData.treeBuiltLod:lod;
      setTreeLodVisibility(group,treeLod);
      for(const mesh of group.userData.plantMeshes||[])mesh.visible=fullDetail;
      for(const mesh of group.userData.streetFurnitureMeshes||[])mesh.visible=fullDetail;
       for(const mesh of group.userData.farmRowMeshes||[])mesh.visible=fullDetail;
       for(const mesh of group.userData.farmHedgeMeshes||[])mesh.visible=fullDetail;for(const mesh of group.userData.farmFenceMeshes||[])mesh.visible=fullDetail;
       for(const mesh of group.userData.farmGrassMeshes||[])mesh.visible=fullDetail;
    }
    let lastChunkLodTransitionFrameId=-1;
    function processChunkLodTransitions(localX,localZ){
      if(lastChunkLodTransitionFrameId===animationFrameId)return;
      lastChunkLodTransitionFrameId=animationFrameId;
      const world=legacyToWorld(localX,localZ),startedAt=performance.now();
      const jobs=chunkLodTransitionQueue.takeForFrame(animationFrameId,MAX_CHUNK_LOD_TRANSITIONS_PER_FRAME,job=>{
        const group=activeTerrainChunks.get(job.key);
        if(group!==job.group||group.userData.lodLevel!==job.targetLod||group.userData.visibilityLodLevel===job.targetLod)return false;
        const center=group.userData.worldCenter;if(!center)return false;
        const currentDistance=distanceToExpandedChunkBounds(world.x,world.z,center.x,center.z,WORLD_MANIFEST.chunkSize/2,CHUNK_LOD_CONTENT_PADDING_METRES);
        const currentDesired=classifyChunkLodWithHysteresis(currentDistance,group.userData.lodLevel);
        if(currentDesired!==job.targetLod){group.userData.lodLevel=currentDesired;return false}
        return true;
      });
      lastChunkLodTransitionsPerFrame=0;
      for(const job of jobs){
        applyChunkLodVisibility(job.group,job.targetLod);
        lastChunkLodTransitionsPerFrame+=1;totalChunkLodTransitions+=1;
      }
      lastChunkLodTransitionMs=performance.now()-startedAt;
      maxChunkLodTransitionMs=Math.max(maxChunkLodTransitionMs,lastChunkLodTransitionMs);
      processRegionalChunkBuilds();
    }
    function updateTreeVisibility(localX,localZ,force=false){
      const world=legacyToWorld(localX,localZ),center=chunkAddress(world.x,world.z),chunkKey=center?`${center.column}:${center.row}`:null,now=performance.now();
      if(shouldScanChunkLod({now,lastScanAt:lastChunkLodScanAt,chunkChanged:chunkKey!==lastChunkLodScanKey,force})){
        lastChunkLodScanAt=now;lastChunkLodScanKey=chunkKey;
        const jobs=[];
        for(const [key,group] of activeTerrainChunks){
        const center=group.userData.worldCenter;if(!center)continue;
        const distance=distanceToExpandedChunkBounds(world.x,world.z,center.x,center.z,WORLD_MANIFEST.chunkSize/2,CHUNK_LOD_CONTENT_PADDING_METRES);
        const currentLod=group.userData.visibilityLodLevel??group.userData.lodLevel;
        const lod=classifyChunkLodWithHysteresis(distance,group.userData.lodLevel);
        const warmupLod=group.userData.initialTreeLodWarmupTarget;
         if(warmupLod&&lod!=='full')group.userData.initialTreeLodWarmupTarget=null;
        group.userData.lodLevel=lod;
         const deferTreePromotion=shouldDeferTreeLodPromotion({desiredLod:lod,warmupLod,builtLod:group.userData.treeBuiltLod,buildTargetLod:group.userData.treeBuildTargetLod});
         if(currentLod!==lod&&!deferTreePromotion)jobs.push({key,group,currentLod,targetLod:lod,distanceSquared:distance*distance});
      }
        chunkLodTransitionQueue.sync(jobs);
      }
      processChunkLodTransitions(localX,localZ);
    }
    function disposeRegionalBuildingTier(group){
      const ownedGeometries=new Set();
      const sharedGeometries=new Set([box,cyl,regionalBuildingShellGeometry,gableGeometry,regionalHipRoofGeometry,facadeDetailGeometry,regionalWindowGlazingGeometry,houseShrubGeometry,flowerGeometry,courtFlowerGeometry,...urbanBuildingShellGeometries.values()]);
      for(const child of group.userData.buildingTierChildren||[]){
        group.remove(child);child.dispose?.();
        if(child.geometry&&!sharedGeometries.has(child.geometry))ownedGeometries.add(child.geometry);
      }
      for(const geometry of ownedGeometries)geometry.dispose();
      group.userData.buildingTierChildren=[];
      group.userData.regionalBuildingMeshes=[];
      group.userData.regionalRoofMeshes=[];
      group.userData.facadeDetailMeshes=[];
      group.userData.roofDetailMeshes=[];
      group.userData.artDecoFacadeGeometry=null;
      group.userData.storefrontSignGeometry=null;
      group.userData.entryPathGeometry=null;
      group.userData.entryPathDetailGeometry=null;
      group.userData.storefrontForecourtGeometry=null;
      group.userData.buildingGardenBedCount=0;
      group.userData.gardenBedCount=group.userData.courtyardGardenBedCount||0;
    }
    function prepareRegionalBuildings(group,column,row,lod){
      const parcels=regionalBuildingsByChunk.get(column+':'+row)||[];
      group.userData.regionalParcelCount=parcels.length;group.userData.regionalBuildingData=parcels;group.userData.chunkColumn=column;group.userData.chunkRow=row;
      group.userData.buildingTierChildren=[];group.userData.regionalBuildingMeshes=[];group.userData.regionalRoofMeshes=[];group.userData.facadeDetailMeshes=[];group.userData.buildingProxyBuildTarget=null;group.userData.buildingBuildTarget=null;
      group.userData.buildingLod=parcels.length?null:lod==='skyline'?'coarse':lod;
    }
    function* buildRegionalBuildingProxyTier(staging,source,lod){
      const descriptors=[];
      for(let index=0;index<source.length;index++){
        const parcel=source[index];descriptors.push({id:parcel.id,kit:parcel.kit,x:parcel.x,z:parcel.z,y:parcel.y,width:parcel.width,depth:parcel.depth,height:parcel.height,rotation:parcel.rotation,color:regionalBuildingColors[parcel.style]?.[parcel.palette]??'#ffffff',hub:parcel.hub});
        if((index&15)===15)yield {phase:'descriptors',completed:index+1,total:source.length};
      }
      if(source.length%16&&source.length)yield {phase:'descriptors',completed:source.length,total:source.length};
      const plans=planRegionalBuildingLodInstances(descriptors,lod);
      yield {phase:'plans',completed:plans.length,total:plans.length};
      yield* buildRegionalBuildingProxyStage({
        staging,source,plans,THREE,lod,roofGeometry:box,roofMaterial:regionalRoofSurfaceMaterial,
        facadeGeometry:facadeDetailGeometry,facadeMaterial:facadeDetailMaterial,
        facadeInstancesForParcel:lod==='simplified'||lod==='coarse'?parcel=>createRegionalBuildingProxyFacades(parcel,{coarse:lod==='coarse'}):undefined,
        geometryForPlan:plan=>lod==='simplified'?plan.geometryKey==='regional-shell'?regionalBuildingShellGeometry:urbanBuildingShellGeometries.get(plan.geometryKey)||regionalBuildingShellGeometry:box,
        materialForInstance:(instance,parcel,plan)=>lod==='simplified'?instance.kit==='detached-house'?regionalHouseMaterials[parcel.palette%regionalHouseMaterials.length]:plan.geometryKey==='regional-shell'?regionalBodyMaterial:urbanFacadeMaterials.get(plan.geometryKey)||regionalBodyMaterial:coarseRegionalBuildingMaterial,
        roofInstanceForParcel:parcel=>{
          const layout=residentialHouseLayout(parcel),body=layout?.main,mainWidth=body?.width??parcel.width,mainDepth=body?.depth??parcel.depth,mainX=body?.x??0,mainZ=body?.z??0,mainHeight=body?.height??parcel.height,steppedHouse=Boolean(layout),gabledParcel=parcel.kit==='detached-house'||parcel.kit==='rural',flatRoof=steppedHouse&&layout.roofStyle==='flat',variant=urbanBuildingVariantForParcel(parcel),roofMassing=urbanBuildingDimensionsAt(parcel.kit,.999,variant),urbanRoofCap=urbanRoofCapDimensions(parcel,{width:parcel.width*roofMassing.width,depth:parcel.depth*roofMassing.depth}),roofWidth=steppedHouse?mainWidth:gabledParcel?parcel.width-.2:(urbanRoofCap?.width??parcel.width*roofMassing.width+.5),roofDepth=gabledParcel?mainDepth-.2:(urbanRoofCap?.depth??parcel.depth*roofMassing.depth+.5),cosine=Math.cos(parcel.rotation),sine=Math.sin(parcel.rotation),x=parcel.x+cosine*mainX+sine*mainZ,z=parcel.z-sine*mainX+cosine*mainZ,palette=parcel.palette;
          return {position:[x,parcel.y+(steppedHouse?mainHeight:parcel.height)+(flatRoof?.18:gabledParcel?.03:(urbanRoofCap?.centerYOffset??.14)),z],yaw:parcel.rotation,scale:[roofWidth,flatRoof?.36:gabledParcel?.06:(urbanRoofCap?.thickness??.28),roofDepth],color:new THREE.Color(regionalRoofColors[parcel.style]).offsetHSL(0,.018*(palette-2),.035*(palette-2))};
        },
      });
    }
    function queueRegionalBuildingProxyBuild(group,lod){
      lod=lod==='skyline'?'coarse':lod;
      const source=group.userData.regionalBuildingData||[],chunkKey=group.userData.chunkColumn+':'+group.userData.chunkRow,jobKey=chunkKey+':building-proxy';
      if(!source.length){group.userData.buildingLod=lod;group.userData.buildingProxyBuildTarget=null;return}
      if(group.userData.buildingLod===lod){regionalChunkBuildQueue.cancel(jobKey);group.userData.buildingProxyBuildTarget=null;return}
      if(group.userData.buildingProxyBuildTarget===lod)return;
      regionalChunkBuildQueue.cancel(jobKey);
      const staging=new THREE.Group();staging.userData.buildingTierChildren=[];staging.userData.regionalBuildingMeshes=[];staging.userData.regionalRoofMeshes=[];
      const iterator=buildRegionalBuildingProxyTier(staging,source,lod);
      group.userData.buildingProxyBuildTarget=lod;
      regionalChunkBuildQueue.enqueue({key:jobKey,chunkKey,kind:'building-proxy',targetLod:lod,group,staging,iterator,commit:commitRegionalBuildingProxyStage,dispose:()=>{disposeRegionalBuildingTier(staging);if(group.userData.buildingProxyBuildTarget===lod)group.userData.buildingProxyBuildTarget=null}});
    }
    function commitRegionalBuildingProxyStage(job){
      const {group,staging,targetLod}=job;
      if(activeTerrainChunks.get(job.chunkKey)!==group||!isRegionalBuildingProxyTargetCurrent({desiredLod:group.userData.lodLevel,visibleLod:group.userData.visibilityLodLevel,targetLod,buildTargetLod:group.userData.buildingProxyBuildTarget})){disposeRegionalBuildingTier(staging);if(group.userData.buildingProxyBuildTarget===targetLod)group.userData.buildingProxyBuildTarget=null;return}
      disposeRegionalBuildingTier(group);
      for(const key of ['buildingTierChildren','regionalBuildingMeshes','regionalRoofMeshes','facadeDetailMeshes'])group.userData[key]=staging.userData[key]||[];
      for(const child of [...staging.children]){staging.remove(child);group.add(child)}
      staging.userData.buildingTierChildren=[];staging.userData.regionalBuildingMeshes=[];staging.userData.regionalRoofMeshes=[];staging.userData.facadeDetailMeshes=[];
      group.userData.buildingLod=targetLod;group.userData.buildingProxyBuildTarget=null;
    }
    function setRegionalBuildingLod(group,lod){
      const tier=lod==='full'?'full':lod==='simplified'?'simplified':'coarse',key=group.userData.chunkColumn+':'+group.userData.chunkRow;
      if(tier==='full'){
        regionalChunkBuildQueue.cancel(key+':building-proxy');group.userData.buildingProxyBuildTarget=null;
        if(group.userData.buildingLod==='full'||group.userData.buildingBuildTarget==='full')return;
        const staging=new THREE.Group();staging.userData.courtyardGardenBedCount=group.userData.courtyardGardenBedCount||0;
        const iterator=buildFullRegionalBuildings(staging,group.userData.chunkColumn,group.userData.chunkRow);
        group.userData.buildingBuildTarget='full';
        regionalChunkBuildQueue.enqueue({key,chunkKey:key,kind:'building',group,staging,iterator,commit:commitRegionalBuildingStage,dispose:()=>{staging.userData.buildingTierChildren=[...staging.children];disposeRegionalBuildingTier(staging);group.userData.buildingBuildTarget=null}},{priority:true});
        return;
      }
      regionalChunkBuildQueue.cancel(key);group.userData.buildingBuildTarget=null;
      queueRegionalBuildingProxyBuild(group,tier);
    }
    function transferRegionalBuildingStage(group,staging){
      const keys=['buildingTierChildren','regionalBuildingMeshes','regionalRoofMeshes','facadeDetailMeshes','roofDetailMeshes','artDecoFacadeGeometry','storefrontSignGeometry','entryPathGeometry','entryPathDetailGeometry','storefrontForecourtGeometry','buildingGardenBedCount','gardenBedCount','foundationFaceCount','storefrontSignCount'];
      for(const key of keys)if(Object.hasOwn(staging.userData,key))group.userData[key]=staging.userData[key];
      for(const child of [...staging.children]){staging.remove(child);group.add(child)}
      staging.userData.buildingTierChildren=[];group.userData.buildingLod='full';group.userData.buildingBuildTarget=null;
    }
    function commitRegionalBuildingStage(job){
      const {group,staging}=job;
      if(activeTerrainChunks.get(job.key)!==group||group.userData.lodLevel!=='full'){
        disposeRegionalBuildingTier(staging);group.userData.buildingBuildTarget=null;return;
      }
      disposeRegionalBuildingTier(group);transferRegionalBuildingStage(group,staging);
    }
    let lastRendererPrecommitWarmupMs=0,maxRendererPrecommitWarmupMs=0,totalRendererPrecommitWarmups=0,lastRendererPrecommitProgramDelta=0,totalRendererPrecommitProgramDelta=0,lastRendererPrecommitFailures=0;
    // Prepare staged materials before they become visible so first use does not compile during a drive.
    function prepareRendererProgramsBeforeChunkCommit(job){
      const stage=job.staging??(job.kind==='terrain-activation'?job.group:null);
      if(!stage?.children?.length)return null;
      return ()=>{
        const startedAt=performance.now(),programsBefore=renderer.info.programs?.length??0;
        return renderer.compileAsync(stage,camera,scene).then(()=>{
          job.rendererPrecommitWarmupMs=performance.now()-startedAt;
          job.rendererPrecommitProgramDelta=(renderer.info.programs?.length??0)-programsBefore;
          lastRendererPrecommitWarmupMs=job.rendererPrecommitWarmupMs;
          maxRendererPrecommitWarmupMs=Math.max(maxRendererPrecommitWarmupMs,lastRendererPrecommitWarmupMs);
          lastRendererPrecommitProgramDelta=job.rendererPrecommitProgramDelta;totalRendererPrecommitProgramDelta+=job.rendererPrecommitProgramDelta;
          totalRendererPrecommitWarmups++;
        });
      };
    }
    function processRegionalChunkBuilds(){
      // A stage can be cancelled when a streamed chunk is replaced during a
      // LOD transition. Requeue full-detail courtyards until they commit.
      retryMissingCourtyardBuilds(activeTerrainChunks.values(),group=>queueRegionalCourtyardBuild(group,`${group.userData.chunkColumn}:${group.userData.chunkRow}`));
      const playerChunkPending=Boolean(lastPlayerTerrainChunkKey&&!activeTerrainChunks.has(lastPlayerTerrainChunkKey)&&!knownEmptyTerrainChunkKeys.has(lastPlayerTerrainChunkKey)&&pendingTerrainChunks.has(lastPlayerTerrainChunkKey)),workBudget=chooseIncrementalStreamingBudget(lastMeasuredFrameWorkMs,{previousStreamingWorkMs:lastIncrementalBuildBatchMs,playerChunkPending}),startedAt=performance.now(),result=regionalChunkBuildQueue.processFrame(animationFrameId,workBudget.maxSteps,job=>{
        if(!job.prepareBeforeCommit)job.prepareBeforeCommit=prepareRendererProgramsBeforeChunkCommit(job);
        if(job.kind==='terrain-activation')return pendingTerrainChunks.get(job.chunkKey)===job.group;
        if(job.kind==='road-tiles')return isRegionalRoadTileBuildCurrent(job,{activeTerrainChunks,pendingTerrainChunks});
        if(activeTerrainChunks.get(job.chunkKey||job.key)!==job.group)return false;
        if(job.kind==='building-proxy')return isRegionalBuildingProxyTargetCurrent({desiredLod:job.group.userData.lodLevel,visibleLod:job.group.userData.visibilityLodLevel,targetLod:job.targetLod,buildTargetLod:job.group.userData.buildingProxyBuildTarget});
        if(job.kind==='tree-lod')return job.group.userData.visibilityLodLevel===job.targetLod&&job.group.userData.treeBuildTargetLod===job.targetLod;
        if(job.kind==='courtyard')return job.group.userData.lodLevel==='full'&&job.group.userData.fullDetailRequested&&job.group.userData.courtyardBuildTarget==='full';
        if(job.kind==='port-yard')return job.group.userData.lodLevel==='full'&&job.group.userData.fullDetailRequested&&job.group.userData.portYardBuildTarget==='full';
        if(job.kind==='ground-cover')return job.group.userData.lodLevel==='full'&&job.group.userData.fullDetailRequested&&(job.detailKind==='shrub'?shrubPopulationReady:flowerPopulationReady)&&job.group.userData[job.detailKind+'BuildTarget']==='full';
        if(job.kind==='street-furniture')return job.group.userData.lodLevel==='full'&&job.group.userData.fullDetailRequested&&job.group.userData.streetFurnitureBuildTarget==='full';
        return job.group.userData.lodLevel==='full'&&job.group.userData.buildingBuildTarget==='full';
      },{budgetMs:workBudget.budgetMs});
      if(result.errors?.length)throw result.errors[0];lastIncrementalBuildStepLimit=workBudget.maxSteps;lastIncrementalBuildBudgetMs=workBudget.budgetMs;
      let finalizeMs=0,commitMs=0,buildingBatchMs=0,roadMeshBuildMs=0,terrainActivationBuildMs=0,treeBuildMs=0,streetFurnitureBuildMs=0,groundCoverBuildMs=0,portYardBuildMs=0,courtyardBuildMs=0;
      for(const step of result.steps){
        const durationMs=step.durationMs;
        if(step.job.kind==='terrain-activation')recordSlowBuildStepSample(slowTerrainActivationSteps,{durationMs,phase:step.phase,chunkKey:step.job.chunkKey,value:step.value});
        if(step.job.kind==='terrain-activation'){const commitDurationMs=step.commitDurationMs||0,workMs=durationMs+commitDurationMs;totalTerrainActivationSteps++;terrainActivationBuildMs+=workMs;step.job.terrainBuildWorkMs=(step.job.terrainBuildWorkMs||0)+workMs;if(durationMs>maxTerrainActivationStepMs){maxTerrainActivationStepMs=durationMs;maxTerrainActivationStepPhase=step.phase||'unknown';maxTerrainActivationStepChunkKey=step.job.chunkKey||step.job.key;maxTerrainActivationStepDetail=step.value?.parcelId?{parcelId:step.value.parcelId,index:step.value.index,floor:step.value.floor,kit:step.value.kit,style:step.value.style,steppedHouse:step.value.steppedHouse}:null}if(commitDurationMs>maxTerrainActivationStepMs){maxTerrainActivationStepMs=commitDurationMs;maxTerrainActivationStepPhase='commit';maxTerrainActivationStepChunkKey=step.job.chunkKey||step.job.key;maxTerrainActivationStepDetail=null}}
        else if(step.job.kind==='road-tiles'){const commitDurationMs=step.commitDurationMs||0;totalRoadMeshBuildSteps++;roadMeshBuildMs+=durationMs+commitDurationMs;maxRoadMeshBuildStepMs=Math.max(maxRoadMeshBuildStepMs,durationMs,commitDurationMs)}
        else if(step.job.kind==='tree-lod'){totalTreeLodBuildSteps++;treeBuildMs+=durationMs;maxTreeLodBuildStepMs=Math.max(maxTreeLodBuildStepMs,durationMs)}
        else if(step.job.kind==='street-furniture'){totalStreetFurnitureBuildSteps++;streetFurnitureBuildMs+=durationMs;maxStreetFurnitureBuildStepMs=Math.max(maxStreetFurnitureBuildStepMs,durationMs)}
        else if(step.job.kind==='ground-cover'){totalGroundCoverBuildSteps++;groundCoverBuildMs+=durationMs;maxGroundCoverBuildStepMs=Math.max(maxGroundCoverBuildStepMs,durationMs)}
        else if(step.job.kind==='port-yard'){totalPortYardBuildSteps++;portYardBuildMs+=durationMs;maxPortYardBuildStepMs=Math.max(maxPortYardBuildStepMs,durationMs)}
        else if(step.job.kind==='courtyard'){totalCourtyardBuildSteps++;courtyardBuildMs+=durationMs;maxCourtyardBuildStepMs=Math.max(maxCourtyardBuildStepMs,durationMs)}
        else{buildingBatchMs+=durationMs;if(step.phase==='parcel')totalBuildingParcelSteps++;else if(step.phase==='finalize'){step.job.finalizeWorkMs=(step.job.finalizeWorkMs||0)+durationMs;maxBuildingFinalizeStepMs=Math.max(maxBuildingFinalizeStepMs,durationMs)}commitMs+=step.commitDurationMs||0}
      }
      for(const job of result.completed){if(job.kind==='building')finalizeMs=Math.max(finalizeMs,job.finalizeWorkMs||0);if(job.prepareError)lastRendererPrecommitFailures++}
      lastTreeLodBuildMs=treeBuildMs;maxTreeLodBuildMs=Math.max(maxTreeLodBuildMs,lastTreeLodBuildMs);
      lastStreetFurnitureBuildMs=streetFurnitureBuildMs;maxStreetFurnitureBuildMs=Math.max(maxStreetFurnitureBuildMs,lastStreetFurnitureBuildMs);
      lastGroundCoverBuildMs=groundCoverBuildMs;maxGroundCoverBuildMs=Math.max(maxGroundCoverBuildMs,lastGroundCoverBuildMs);
      lastPortYardBuildMs=portYardBuildMs;maxPortYardBuildMs=Math.max(maxPortYardBuildMs,lastPortYardBuildMs);
      lastCourtyardBuildMs=courtyardBuildMs;maxCourtyardBuildMs=Math.max(maxCourtyardBuildMs,lastCourtyardBuildMs);
      lastBuildingWorkMs=buildingBatchMs;maxBuildingWorkMs=Math.max(maxBuildingWorkMs,lastBuildingWorkMs);
      lastIncrementalBuildBatchMs=performance.now()-startedAt;maxIncrementalBuildBatchMs=Math.max(maxIncrementalBuildBatchMs,lastIncrementalBuildBatchMs);
      lastIncrementalBuildItems=result.examined;maxIncrementalBuildItems=Math.max(maxIncrementalBuildItems,lastIncrementalBuildItems);
      lastStaleBuildCancellations=result.cancelled;totalStaleBuildCancellations+=lastStaleBuildCancellations;
      lastBuildingFinalizeMs=finalizeMs;maxBuildingFinalizeMs=Math.max(maxBuildingFinalizeMs,finalizeMs);
      lastBuildingCommitMs=commitMs;maxBuildingCommitMs=Math.max(maxBuildingCommitMs,commitMs);
      lastRoadMeshBuildMs=roadMeshBuildMs;maxRoadMeshBuildMs=Math.max(maxRoadMeshBuildMs,lastRoadMeshBuildMs);
      lastTerrainActivationBuildMs=terrainActivationBuildMs;lastChunkBuildsPerFrame=0;
      for(const job of result.completed)if(job.kind==='terrain-activation'){lastChunkBuildsPerFrame+=1;lastChunkBuildMs=job.terrainBuildWorkMs||0;maxChunkBuildMs=Math.max(maxChunkBuildMs,lastChunkBuildMs)}
    }
    function makeRegionalBuildingShellGeometry(){const radius=.01,shape=new THREE.Shape();shape.moveTo(-.5+radius,-.5);shape.lineTo(.5-radius,-.5);shape.quadraticCurveTo(.5,-.5,.5,-.5+radius);shape.lineTo(.5,.5-radius);shape.quadraticCurveTo(.5,.5,.5-radius,.5);shape.lineTo(-.5+radius,.5);shape.quadraticCurveTo(-.5,.5,-.5,.5-radius);shape.lineTo(-.5,-.5+radius);shape.quadraticCurveTo(-.5,-.5,-.5+radius,-.5);const geometry=new THREE.ExtrudeGeometry(shape,{depth:.98,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:radius,bevelThickness:radius,curveSegments:2});geometry.translate(0,0,-.49);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}const regionalBuildingShellGeometry=makeRegionalBuildingShellGeometry();function makeUrbanBuildingShellGeometry(kit,variant=0){const data=urbanBuildingShellGeometryData(kit,variant);if(!data.positions.length)return regionalBuildingShellGeometry;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}const urbanBuildingShellGeometries=new Map(['office-tower','midrise-commercial','art-deco','apartment'].flatMap(kit=>[0,1,2,3].map(variant=>[kit+':'+variant,makeUrbanBuildingShellGeometry(kit,variant)])));function* buildFullRegionalBuildings(group,column,row){const parcels=regionalBuildingsByChunk.get(`${column}:${row}`);if(!parcels?.length){group.userData.regionalParcelCount=0;return}group.userData.regionalParcelCount=parcels.length;const houseBodyCounts=regionalHouseMaterials.map((_,variant)=>parcels.filter(parcel=>parcel.kit==='detached-house'&&parcel.palette%regionalHouseMaterials.length===variant).length),detachedHouseCount=parcels.filter(parcel=>parcel.kit==='detached-house').length,bodyCounts=parcels.reduce((counts,parcel)=>{if(parcel.kit!=='detached-house'){const key=parcel.kit+':'+urbanBuildingVariantForParcel(parcel);counts.set(key,(counts.get(key)??0)+1)}return counts},new Map()),bodiesByKit=new Map([...bodyCounts].filter(([,count])=>count>0).map(([key,count])=>[key,new THREE.InstancedMesh(urbanBuildingShellGeometries.get(key)??regionalBuildingShellGeometry,urbanFacadeMaterials.get(key)??regionalBodyMaterial,count)])),bodyIndices=new Map([...bodyCounts.keys()].map(key=>[key,0])),houseBodies=regionalHouseMaterials.map((material,variant)=>houseBodyCounts[variant]?new THREE.InstancedMesh(regionalBuildingShellGeometry,material,houseBodyCounts[variant]):null),roofs=new THREE.InstancedMesh(box,regionalRoofSurfaceMaterial,parcels.length),dummy=new THREE.Object3D(),facades=[],artDecoPanels=[],roofDetails=[],architecturalDetails=[],residentialWings=regionalHouseMaterials.map(()=>[]),gables=[],foundationPositions=[],foundationColors=[],foundationIndices=[],gardenBeds=[],gardenShrubs=[],gardenFlowers=[],hipRoofs=[],pathPositions=[],pathIndices=[],paverJointPositions=[],paverJointIndices=[],forecourtPositions=[],forecourtColors=[],forecourtIndices=[],storefrontSignPlacements=[],storefrontSignBackings=[],storefrontPlanterBoxes=[],commercialBalconyParts=[],commercialBalconyGlassParts=[],facadeBayParts=[];let houseBodyIndices=regionalHouseMaterials.map(()=>0);let facadeCells=new Map();for(const mesh of bodiesByKit.values()){mesh.castShadow=true;mesh.receiveShadow=true}roofs.castShadow=roofs.receiveShadow=true;for(const mesh of houseBodies)if(mesh){mesh.castShadow=true;mesh.receiveShadow=true}for(let i=0;i<parcels.length;i++){const parcel=parcels[i],ground=parcel.y,cos=Math.cos(parcel.rotation),sin=Math.sin(parcel.rotation),palette=parcel.palette,facadeTint=new THREE.Color(regionalBuildingColors[parcel.style][palette]).lerp(new THREE.Color('#ffffff'),.38),roofTint=new THREE.Color(regionalRoofColors[parcel.style]).offsetHSL(0,.018*(palette-2),.035*(palette-2)),parapet=parcel.roofVariant.endsWith('parapet');const bodyIsDetachedHouse=parcel.kit==='detached-house',massingVariant=urbanBuildingVariantForParcel(parcel),bodyKey=parcel.kit+':'+massingVariant,wallVariant=bodyIsDetachedHouse?parcel.palette%regionalHouseMaterials.length:0,bodyMesh=bodyIsDetachedHouse?houseBodies[wallVariant]:bodiesByKit.get(bodyKey),instanceIndex=bodyIsDetachedHouse?houseBodyIndices[wallVariant]++:(bodyIndices.get(bodyKey)??0);if(!bodyIsDetachedHouse)bodyIndices.set(bodyKey,instanceIndex+1);const steppedHouse=parcel.id.startsWith('parcel-v2-')&&parcel.kit==='detached-house',houseLayout=steppedHouse?residentialHouseLayout(parcel):null,main=houseLayout?.main,mainDepth=main?.depth??parcel.depth,mainWidth=main?.width??parcel.width,mainX=main?.x??0,mainOffset=main?.z??0,mainHeight=main?.height??parcel.height,mainPoint=facadePoint(mainX,mainOffset),roofMassing=urbanBuildingDimensionsAt(parcel.kit,.999,massingVariant),roofMassingWidth=parcel.width*roofMassing.width,roofMassingDepth=parcel.depth*roofMassing.depth,urbanRoofCap=urbanRoofCapDimensions(parcel,{width:roofMassingWidth,depth:roofMassingDepth});dummy.position.set(mainPoint.x,ground+mainHeight/2,mainPoint.z);dummy.rotation.set(0,parcel.rotation,0);dummy.scale.set(mainWidth,mainHeight,mainDepth);dummy.updateMatrix();bodyMesh.setMatrixAt(instanceIndex,dummy.matrix);bodyMesh.setColorAt(instanceIndex,new THREE.Color(regionalBuildingColors[parcel.style][palette]));const gabledParcel=parcel.kit==='detached-house'||parcel.kit==='rural';const flatRoof=steppedHouse&&houseLayout.roofStyle==='flat';dummy.position.y=ground+(steppedHouse?mainHeight:parcel.height)+(flatRoof?.18:gabledParcel?.03:(urbanRoofCap?.centerYOffset??.14));dummy.scale.set((steppedHouse?mainWidth:gabledParcel?parcel.width-.2:(urbanRoofCap?.width??roofMassingWidth+.5)),flatRoof?.36:gabledParcel?.06:(urbanRoofCap?.thickness??.28),(gabledParcel?mainDepth-.2:(urbanRoofCap?.depth??roofMassingDepth+.5)));dummy.updateMatrix();roofs.setMatrixAt(i,dummy.matrix);roofs.setColorAt(i,roofTint);const {columns,depthColumns,floors}=facadeWindowGrid(parcel);function facadePoint(localX,localZ){return {x:parcel.x+cos*localX+sin*localZ,z:parcel.z-sin*localX+cos*localZ}}for(const segment of createBuildingFoundationSegments(parcel,terrainHeight)){const start=foundationPositions.length/3,top=segment.padY+.18,color=new THREE.Color(parcel.hub==='palm-heights'?'#a2947c':'#8a857b');foundationPositions.push(segment.a.x,segment.a.groundY,segment.a.z,segment.a.x,top,segment.a.z,segment.b.x,top,segment.b.z,segment.b.x,segment.b.groundY,segment.b.z);for(let vertex=0;vertex<4;vertex++)foundationColors.push(color.r,color.g,color.b);foundationIndices.push(start,start+1,start+2,start,start+2,start+3)}const faceFrames=[{yaw:0,alongX:true,side:1},{yaw:Math.PI,alongX:true,side:-1},{yaw:Math.PI/2,alongX:false,side:1},{yaw:-Math.PI/2,alongX:false,side:-1}];const entrance=districtEntrance(parcel);
const usesArtDecoTexture=parcel.style==='artdeco'&&parcel.kit==='art-deco';if(usesArtDecoTexture){const panels=createBuildingFacadePanels(parcel);for(let panelIndex=0;panelIndex<panels.length;panelIndex++){artDecoPanels.push(panels[panelIndex]);if((panelIndex&7)===7)yield {phase:'parcel-art-deco-panels',index:i,parcelId:parcel.id,panelIndex}}if(panels.length&7)yield {phase:'parcel-art-deco-panels',index:i,parcelId:parcel.id,panelIndex:panels.length-1}}for(let faceIndex=0;faceIndex<((steppedHouse||usesArtDecoTexture)?0:faceFrames.length);faceIndex++){
const frame=faceFrames[faceIndex],normalX=Math.sin(frame.yaw),normalZ=Math.cos(frame.yaw);
for(let floor=0;floor<floors;floor++){const localY=1.75+floor*3.15;if(localY+1.1>parcel.height-.22)continue;const dimensions=urbanBuildingDimensionsAt(parcel.kit,localY/parcel.height,massingVariant),face={yaw:frame.yaw,alongX:frame.alongX,length:(frame.alongX?parcel.width*dimensions.width:parcel.depth*dimensions.depth),offset:frame.alongX?[0,frame.side*(parcel.depth*dimensions.depth/2+.065)]:[frame.side*(parcel.width*dimensions.width/2+.065),0]},count=face.alongX?columns:depthColumns,spacing=face.length/(count+1),windowWidth=Math.min(1.55,spacing*(.48+(palette%3)*.035));
let floorDetailCount=0;for(let window=0;window<count;window++){const along=(window-(count-1)/2)*spacing,localX=face.offset[0]+(face.alongX?along:0),localZ=face.offset[1]+(face.alongX?0:along),bay=shouldUseCommercialFacadeBay(parcel,faceIndex,floor,window),windowOffset=bay?.42:0,point=facadePoint(localX+normalX*windowOffset,localZ+normalZ*windowOffset);
if(entrance && faceIndex===0 && floor===0 && Math.abs(along)<entrance.span/2+windowWidth/2)continue;
if(bay){const center=facadePoint(localX+normalX*.19,localZ+normalZ*.19),cap=facadePoint(localX+normalX*.24,localZ+normalZ*.24),bayTint=facadeTint.clone().lerp(new THREE.Color('#efe2c9'),.12);facadeBayParts.push({x:center.x,y:ground+localY,z:center.z,yaw:parcel.rotation+face.yaw,sx:windowWidth+.35,sy:1.72,sz:.38,color:facadeTint});for(const y of [-.84,.84])facadeBayParts.push({x:cap.x,y:ground+localY+y,z:cap.z,yaw:parcel.rotation+face.yaw,sx:windowWidth+.52,sy:.12,sz:.52,color:bayTint})}
facades.push({x:point.x,y:ground+localY,z:point.z,yaw:parcel.rotation+face.yaw,sx:windowWidth,sy:bay?1.55:1.4,sz:.15,tint:facadeTint});floorDetailCount+=bay?4:1;if(floorDetailCount>=8){yield {phase:'parcel-facade-detail-batch',index:i,parcelId:parcel.id,floor,detailCount:floorDetailCount};floorDetailCount=0}}
yield {phase:'parcel-facade-floor',index:i,parcelId:parcel.id,floor}}
}if(steppedHouse){const addWindow=(x,z,y,yaw,width=1.45)=>{const p=facadePoint(x,z);facades.push({x:p.x,y:ground+y,z:p.z,yaw:parcel.rotation+yaw,sx:width,sy:1.5,sz:.15,tint:facadeTint})};for(let floor=0;floor<floors;floor++){const y=1.75+floor*3.15;if(y+1.1>mainHeight-.22)continue;for(const window of frontWindows(houseLayout,y,palette))addWindow(window.x,window.z,y,0,window.width);for(const side of [-1,1])addWindow(mainX+side*(mainWidth/2+.065),mainOffset,y,side*Math.PI/2,1.45);yield {phase:'parcel-house-floor',index:i,parcelId:parcel.id,floor}}}
    else if(!entrance){const door=facadePoint(0,parcel.depth/2+.08);facades.push({x:door.x,y:ground+1.1,z:door.z,yaw:parcel.rotation,sx:1.2,sy:2.15,sz:.16,tint:facadeTint});}if(parcel.id.startsWith('parcel-v2-')){const source=ROAD_EDGES.find(edge=>parcel.id.startsWith('parcel-v2-'+edge.id+'-')),roadCenter=facadePoint(0,parcel.frontageSetback),worldRoadCenter=legacyToWorld(roadCenter.x,roadCenter.z),roadBuffer=source?roadHalfWidth(source):0,neonMileFrontage=parcel.hub==='neon-mile',start=parcel.depth/2+(neonMileFrontage?.12:1.1),end=neonMileFrontage?parcel.frontageSetback-(roadBuffer+2.15):Math.min(17.45,parcel.frontageSetback-6),roadClearance=neonMileFrontage?roadBuffer+.5:5.5;if(source&&end>start&&(neonMileFrontage||!nearRoadJunction(source,worldRoadCenter.x,worldRoadCenter.z))){let clear=true;for(let d=start;d<=end;d+=2){const p=facadePoint(0,d),w=legacyToWorld(p.x,p.z),blocked=neonMileFrontage?!isRoadCorridorClear(ROAD_EDGES,w.x,w.z,.5):isWorldRoad(w.x,w.z,roadClearance);if(blocked){clear=false;break}}if(clear){const index=pathPositions.length/3;for(const [x,z] of [[-.7,start],[.7,start],[.7,end],[-.7,end]]){const p=facadePoint(x,z);pathPositions.push(p.x,terrainHeight(p.x,p.z)+.13,p.z)}pathIndices.push(index,index+1,index+2,index,index+2,index+3);let accessJointCount=0;for(let seam=start+1.15;seam<end-.08;seam+=1.15){const seamIndex=paverJointPositions.length/3;for(const [x,d] of [[-.7,seam],[.7,seam],[.7,seam+.045],[-.7,seam+.045]]){const p=facadePoint(x,d);paverJointPositions.push(p.x,terrainHeight(p.x,p.z)+.145,p.z)}paverJointIndices.push(seamIndex,seamIndex+1,seamIndex+2,seamIndex,seamIndex+2,seamIndex+3);if((++accessJointCount&7)===0)yield {phase:'parcel-access-joints',index:i,parcelId:parcel.id,itemCount:accessJointCount}}if(accessJointCount&7)yield {phase:'parcel-access-joints',index:i,parcelId:parcel.id,itemCount:accessJointCount};}}const forecourt=createNeonMileForecourt({...parcel,x:parcel.x,y:ground,z:parcel.z});if(forecourt){let forecourtDetailCount=0;const addForecourtRect=(positions,indices,x0,x1,z0,z1,lift,color=null)=>{if(x1-x0<.03||z1-z0<.03)return;const index=positions.length/3;for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){const p=facadePoint(x,z);positions.push(p.x,terrainHeight(p.x,p.z)+lift,p.z);if(color)forecourtColors.push(color.r,color.g,color.b)}indices.push(index,index+1,index+2,index,index+2,index+3);forecourtDetailCount++};const stoneTint=new THREE.Color(forecourt.color);for(const [left,right] of [[-forecourt.halfWidth,-forecourt.pathHalfWidth],[forecourt.pathHalfWidth,forecourt.halfWidth]]){addForecourtRect(forecourtPositions,forecourtIndices,left,right,forecourt.startZ,forecourt.endZ,.13,stoneTint);if(forecourtDetailCount>=8){yield {phase:'parcel-forecourt-tiles',index:i,parcelId:parcel.id,itemCount:forecourtDetailCount};forecourtDetailCount=0}for(let seam=forecourt.startZ+forecourt.tileDepth-forecourt.phaseZ;seam<forecourt.endZ-.035;seam+=forecourt.tileDepth){addForecourtRect(paverJointPositions,paverJointIndices,left,right,seam-.0225,seam+.0225,.145);if(forecourtDetailCount>=8){yield {phase:'parcel-forecourt-tiles',index:i,parcelId:parcel.id,itemCount:forecourtDetailCount};forecourtDetailCount=0}}let row=0;for(let rowStart=forecourt.startZ+forecourt.tileDepth-forecourt.phaseZ;rowStart<forecourt.endZ-.035;rowStart+=forecourt.tileDepth,row++){const rowEnd=Math.min(forecourt.endZ,rowStart+forecourt.tileDepth),stagger=forecourt.stagger&&row%2?forecourt.tileWidth*.5:0;for(let seam=left+forecourt.tileWidth-forecourt.phaseX+stagger;seam<right-.035;seam+=forecourt.tileWidth){addForecourtRect(paverJointPositions,paverJointIndices,seam-.0225,seam+.0225,rowStart,rowEnd,.145);if(forecourtDetailCount>=8){yield {phase:'parcel-forecourt-tiles',index:i,parcelId:parcel.id,itemCount:forecourtDetailCount};forecourtDetailCount=0}}}}if(forecourtDetailCount>0)yield {phase:'parcel-forecourt-tiles',index:i,parcelId:parcel.id,itemCount:forecourtDetailCount};}const addEntry=(lx,lz,y,sx,sy,sz,tint,localYaw=0)=>{const p=facadePoint(lx,lz);architecturalDetails.push({x:p.x,y:ground+y,z:p.z,yaw:parcel.rotation+localYaw,sx,sy,sz,tint:new THREE.Color(tint)})};const front=parcel.depth/2,storefrontSign=createStorefrontSign({...parcel,x:parcel.x,y:ground,z:parcel.z});if(storefrontSign){storefrontSignPlacements.push({parcel:{...parcel,x:parcel.x,y:ground,z:parcel.z},sign:storefrontSign});const backingPoint=facadePoint(0,front+.32);storefrontSignBackings.push({x:backingPoint.x,y:ground+storefrontSign.localY,z:backingPoint.z,yaw:parcel.rotation,width:storefrontSign.width,height:storefrontSign.height,depth:.22,color:new THREE.Color(storefrontSign.backingColor)})}for(const bed of createStorefrontPlanters({...parcel,x:parcel.x,y:ground,z:parcel.z})){const point=facadePoint(bed.localX,bed.localZ),base=terrainHeight(point.x,point.z);storefrontPlanterBoxes.push({x:point.x,y:base+bed.height/2,z:point.z,yaw:parcel.rotation,width:bed.width,height:bed.height,depth:bed.depth,color:new THREE.Color(bed.stoneColor)});gardenBeds.push({x:point.x,y:base+bed.height-.025,z:point.z,yaw:parcel.rotation,scale:[bed.width-.18,.06,bed.depth-.18]});for(let plantIndex=-1;plantIndex<=1;plantIndex++){const plantPoint=facadePoint(bed.localX+plantIndex*bed.width*.27,bed.localZ),plantY=terrainHeight(plantPoint.x,plantPoint.z);gardenShrubs.push({x:plantPoint.x,y:plantY+bed.height-.025,z:plantPoint.z,yaw:parcel.rotation+(plantIndex+1)*.47,scale:[.48,.42,.44],tint:new THREE.Color(bed.foliageColor)})}for(const flowerOffset of [-bed.width*.14,bed.width*.14]){const flowerPoint=facadePoint(bed.localX+flowerOffset,bed.localZ+bed.depth*.16),flowerY=terrainHeight(flowerPoint.x,flowerPoint.z);gardenFlowers.push({x:flowerPoint.x,y:flowerY+bed.height-.025,z:flowerPoint.z,yaw:parcel.rotation+flowerOffset,scale:[.3,.34,.3],tint:new THREE.Color(bed.bloomColor)})}yield {phase:'parcel-storefront-planter',index:i,parcelId:parcel.id};}for(const balcony of createCommercialBalconies(parcel)){
let balconyDetailCount=0;const addBalconyPart=(localX,localZ,y,sx,sy,sz,color)=>{const point=facadePoint(localX,localZ);commercialBalconyParts.push({x:point.x,y:ground+y,z:point.z,yaw:parcel.rotation,sx,sy,sz,color:new THREE.Color(color)});balconyDetailCount++},platformTop=balcony.localY+.06,railTop=platformTop+balcony.railHeight-.035,railBottom=platformTop+.12,railCenter=platformTop+balcony.railHeight/2,doorTop=platformTop+balcony.doorHeight,doorZ=balcony.frontFaceOffset+.14,paneWidth=(balcony.doorWidth-.16)/2,paneOffset=(paneWidth+.05)/2,frameColor='#d7d0bd';
addBalconyPart(balcony.localX,balcony.frontFaceOffset+balcony.depth/2,balcony.localY,balcony.width,.12,balcony.depth,balcony.deckColor);
addBalconyPart(balcony.localX,balcony.frontFaceOffset+balcony.depth-.04,railTop,balcony.width,.07,.07,balcony.railColor);
addBalconyPart(balcony.localX,balcony.frontFaceOffset+balcony.depth-.04,railBottom,balcony.width,.05,.07,balcony.railColor);
for(const side of [-1,1]){const railX=balcony.localX+side*balcony.width/2;addBalconyPart(railX,balcony.frontFaceOffset+balcony.depth/2,railTop,.07,.07,balcony.depth,balcony.railColor);addBalconyPart(railX,balcony.frontFaceOffset+balcony.depth/2,railBottom,.06,.05,balcony.depth,balcony.railColor);addBalconyPart(railX,balcony.frontFaceOffset+balcony.depth/2,railCenter,.06,balcony.railHeight,.06,balcony.railColor);if(balconyDetailCount>=8){yield {phase:'parcel-balcony-details',index:i,parcelId:parcel.id,itemCount:balconyDetailCount};balconyDetailCount=0}}
for(let bar=1;bar<=4;bar++){const railX=balcony.localX-balcony.width/2+balcony.width*bar/5;addBalconyPart(railX,balcony.frontFaceOffset+balcony.depth-.04,railCenter,.045,balcony.railHeight-.12,.045,balcony.railColor);if(balconyDetailCount>=8){yield {phase:'parcel-balcony-details',index:i,parcelId:parcel.id,itemCount:balconyDetailCount};balconyDetailCount=0}}
for(const side of [-1,1]){addBalconyPart(balcony.localX+side*balcony.doorWidth/2,doorZ,platformTop+balcony.doorHeight/2,.085,balcony.doorHeight+.08,.08,frameColor);const panePoint=facadePoint(balcony.localX+side*paneOffset,doorZ);commercialBalconyGlassParts.push({x:panePoint.x,y:ground+platformTop+balcony.doorHeight/2,z:panePoint.z,yaw:parcel.rotation,sx:paneWidth,sy:balcony.doorHeight-.16,sz:.035,color:new THREE.Color('#47686b')});balconyDetailCount++;if(balconyDetailCount>=8){yield {phase:'parcel-balcony-details',index:i,parcelId:parcel.id,itemCount:balconyDetailCount};balconyDetailCount=0}}
addBalconyPart(balcony.localX,doorZ,doorTop+.04,balcony.doorWidth+.08,.08,.08,frameColor);
addBalconyPart(balcony.localX,doorZ,platformTop+.04,balcony.doorWidth+.08,.08,.09,frameColor);
addBalconyPart(balcony.localX,doorZ,platformTop+balcony.doorHeight/2,.045,balcony.doorHeight-.08,.09,frameColor);if(balconyDetailCount>0)yield {phase:'parcel-balcony-details',index:i,parcelId:parcel.id,itemCount:balconyDetailCount}
}const padCorners=[[-parcel.width/2,-parcel.depth/2],[parcel.width/2,-parcel.depth/2],[parcel.width/2,parcel.depth/2],[-parcel.width/2,parcel.depth/2]].map(([x,z])=>facadePoint(x,z)).map(p=>terrainHeight(p.x,p.z));if(Math.max(...padCorners)-Math.min(...padCorners)<.24)addEntry(0,0,.12,parcel.width+.3,.24,parcel.depth+.3,'#a69c86');if(parcel.kit==='art-deco'||parcel.kit==='office-tower'){const rooftopCrown=urbanRoofCrownTiers(parcel,{width:roofMassingWidth,depth:roofMassingDepth});for(const tier of rooftopCrown)addEntry(0,0,parcel.height+tier.centerYOffset,tier.width,tier.height,tier.depth,tier.colorRole==='roof'?roofTint:facadeTint)}const facadeRelief=createUrbanFacadeRelief(parcel);for(let detailIndex=0;detailIndex<facadeRelief.length;detailIndex++){const detail=facadeRelief[detailIndex];addEntry(detail.localX,detail.localZ,detail.y,detail.sx,detail.sy,detail.sz,detail.color,detail.yaw);if((detailIndex&7)===7)yield {phase:'parcel-facade-relief',index:i,parcelId:parcel.id,detailIndex}}if(facadeRelief.length&7)yield {phase:'parcel-facade-relief',index:i,parcelId:parcel.id,detailIndex:facadeRelief.length-1};
if(entrance || steppedHouse){
  const parts=entrance?.parts??houseFrontage(parcel,houseLayout);
  if(steppedHouse)for(const step of houseSteps.byId.get(parcel.id)??[]){
    addEntry(step.x,step.z,step.y,step.w,step.h,step.d,'#b1a697');
    addEntry(step.x,step.z+step.d/2,step.y+step.h/2-.022,step.w+.02,.044,.05,'#746957');
  }
  const groundAt=(x,z)=>{
    const point=facadePoint(x,z);
    return terrainHeight(point.x,point.z)-ground;
  };
  for(const [index,part] of parts.entries()){
    const base=entranceFooting(part,groundAt);
    if(base)addEntry(base.x,base.z,base.y,base.w,base.h,base.d,base.color);
    addEntry(part.x,part.z,part.y,part.w,part.h,part.d,part.color);
    if((index&7)===7)yield {phase:'parcel-entrance',index:i,parcelId:parcel.id,detailIndex:index};
  }
}else{
  addEntry(0,front+.12,1.08,1.15,2.12,.12,palette%2?'#475b59':'#694d3d');addEntry(0,front+.7,.12,3.2,.24,1.4,'#b8b3a2');addEntry(0,front+.7,2.5,3.35,.18,1.5,palette%2?'#e2d8bd':'#c0aa8e');for(const side of [-1,1])addEntry(side*1.48,front+1.26,1.3,.16,2.3,.16,'#dfd7bf');
}
if(steppedHouse){const trimTint=palette%2?'#e8ddc7':'#a38c6d',front=parcel.depth/2;
for(const wing of houseLayout.wings){const wingPosition=facadePoint(wing.x,wing.z);residentialWings[wallVariant].push({x:wingPosition.x,y:ground+wing.height/2,z:wingPosition.z,yaw:parcel.rotation,sx:wing.width,sy:wing.height,sz:wing.depth,tint:new THREE.Color(regionalBuildingColors[parcel.style][palette])});if(houseLayout.roofStyle==='gable'){const wingRise=wing.width*.5*Math.tan(houseLayout.roofPitch);gables.push({x:wingPosition.x,y:ground+wing.height+.16,z:wingPosition.z,yaw:parcel.rotation,width:wing.width,rise:wingRise,depth:wing.depth,tint:new THREE.Color(regionalBuildingColors[parcel.style][palette]),materialIndex:wallVariant});for(const side of [-1,1])addRoofPiece(wing.x+side*wing.width*.25,wing.z,wing.height-parcel.height+.16+wing.width*.25*Math.tan(houseLayout.roofPitch),(wing.width*.5+.18)/Math.cos(houseLayout.roofPitch),.2,wing.depth+.35,roofTint,side<0?houseLayout.roofPitch:-houseLayout.roofPitch)}else if(houseLayout.roofStyle==='hip'){hipRoofs.push({x:wingPosition.x,y:ground+wing.height+.12,z:wingPosition.z,yaw:parcel.rotation,width:wing.width+.42,rise:wing.width*.5*Math.tan(houseLayout.roofPitch),depth:wing.depth+.42,tint:roofTint})}else{roofDetails.push({x:wingPosition.x,y:ground+wing.height+.18,z:wingPosition.z,yaw:parcel.rotation,sx:wing.width+.36,sy:.2,sz:wing.depth+.36,tint:roofTint});addEntry(wing.x,wing.z+wing.depth/2,wing.height+.48,wing.width+.32,.42,.24,'#a8a297');addEntry(wing.x,wing.z-wing.depth/2,wing.height+.48,wing.width+.32,.42,.24,'#a8a297');for(const side of [-1,1])addEntry(wing.x+side*wing.width/2,wing.z,wing.height+.48,.24,.42,wing.depth,'#a8a297')}
addEntry(wing.x,wing.z+wing.depth/2+.1,.32,wing.width-.3,.16,.14,trimTint);if(houseLayout.roofStyle==='gable')addEntry(wing.x,wing.z+wing.depth/2+.1,wing.height-.16,wing.width-.3,.16,.14,trimTint);for(const side of [-1,1])addEntry(wing.x+side*(wing.width/2-.14),wing.z+wing.depth/2+.1,wing.height*.48,.18,wing.height*.92,.16,trimTint);if(houseLayout.roofStyle==='gable'){const vent=facadePoint(wing.x,wing.z+wing.depth/2+.065);facades.push({x:vent.x,y:ground+wing.height+.43,z:vent.z,yaw:parcel.rotation,sx:Math.min(.82,wing.width*.24),sy:.56,sz:.15,tint:new THREE.Color(trimTint)})}if(houseLayout.form==='ranch'){const garageFront=wing.z+wing.depth/2+.08;addEntry(wing.x,garageFront,wing.height*.42,wing.width*.68,wing.height*.52,.12,'#555a59');for(let seam=-1;seam<=1;seam++)addEntry(wing.x+seam*wing.width*.13,garageFront+.08,wing.height*.42,.05,wing.height*.46,.08,'#b8b2a5')}yield {phase:'parcel-house-wing',index:i,parcelId:parcel.id,wingIndex:houseLayout.wings.indexOf(wing)}}

if(houseLayout.bayWindow){const bayX=(palette%2?1:-1)*parcel.width*.16;addEntry(bayX,front+.28,1.65,2.8,2.15,.56,regionalBuildingColors[parcel.style][palette]);addEntry(bayX,front+.58,1.72,2.25,1.35,.06,'#527178');addEntry(bayX,front+.62,1.72,.07,1.35,.04,'#e3d6bb');addEntry(bayX,front+.62,1.72,2.25,.07,.04,'#e3d6bb');addEntry(bayX,front+.32,2.77,3,.14,.7,'#ded2b8')}
const mailboxX=(palette%2?1:-1)*parcel.width*.42;
addEntry(mailboxX,front+3.1,.68,.13,1.25,.13,'#525c59');
addEntry(mailboxX,front+3.1,1.38,.58,.36,.38,'#a79572');
if(houseLayout.roofStyle==='flat'){const roofY=mainHeight+.46;addEntry(mainX,mainOffset+mainDepth/2-.12,roofY,mainWidth,.42,.24,'#a8a297');addEntry(mainX,mainOffset-mainDepth/2+.12,roofY,mainWidth,.42,.24,'#a8a297');for(const side of [-1,1])addEntry(mainX+side*(mainWidth/2-.12),mainOffset,roofY,.24,.42,mainDepth,'#a8a297')}
if(houseLayout.roofStyle==='gable'){const ridge=facadePoint(mainX,mainOffset);roofDetails.push({x:ridge.x,y:ground+mainHeight+.28+mainWidth*.5*Math.tan(houseLayout.roofPitch),z:ridge.z,yaw:parcel.rotation,sx:.24,sy:.16,sz:mainDepth+.55,tint:roofTint})}
const yardSites=residentialYardPlanting(parcel);for(let siteIndex=0;siteIndex<yardSites.length;siteIndex++){const site=yardSites[siteIndex];const p=facadePoint(site.localX,site.localZ),world=legacyToWorld(p.x,p.z);if(!roadsideClear(world.x,world.z,1.5)||nearbyTreeBounds(p.x,p.z).some(tree=>Math.hypot(p.x-tree.x,p.z-tree.z)<Math.max(tree.w,tree.d)*.5+.5)){if((siteIndex&7)===7)yield {phase:'parcel-yard-planting',index:i,parcelId:parcel.id,siteIndex};continue;}const item={x:p.x,y:terrainHeight(p.x,p.z),z:p.z,yaw:parcel.rotation+site.variant*.16,tint:(site.kind==='shrub'?shrubColors:flowerColors)[site.variant],scale:site.scale};(site.kind==='shrub'?gardenShrubs:gardenFlowers).push(item);if((siteIndex&7)===7)yield {phase:'parcel-yard-planting',index:i,parcelId:parcel.id,siteIndex}}}else if(parcel.kit==='rural'){const ruralSites=ruralParcelPlanting(parcel);for(let siteIndex=0;siteIndex<ruralSites.length;siteIndex++){const site=ruralSites[siteIndex],p=facadePoint(site.localX,site.localZ),world=legacyToWorld(p.x,p.z);if(!roadsideClear(world.x,world.z,1.5)||nearbyTreeBounds(p.x,p.z).some(tree=>Math.hypot(p.x-tree.x,p.z-tree.z)<Math.max(tree.w,tree.d)*.5+.5)){if(siteIndex%8===7)yield {phase:'parcel-rural-planting',index:i,parcelId:parcel.id,siteIndex};continue;}gardenShrubs.push({x:p.x,y:terrainHeight(p.x,p.z),z:p.z,yaw:parcel.rotation+site.variant*.16,tint:shrubColors[site.variant],scale:site.scale});if(siteIndex%8===7)yield {phase:'parcel-rural-planting',index:i,parcelId:parcel.id,siteIndex}}}else if(parcel.kit==='apartment'){
          for(let level=1;level<=Math.min(4,Math.floor((parcel.height-2)/3.2));level++){
            const {y,front:wall,center,deckWidth}=apartmentBalconyLevel(parcel,level);
            for(const side of [-1,1]){
              const bx=side*center;
              addEntry(bx,wall+.53,y,deckWidth,.16,1.14,'#c8c1af');
              addEntry(bx,wall+1.06,y+.72,deckWidth,.1,.09,'#e0d9c6');
              for(const rail of [-1,0,1])addEntry(bx+rail*deckWidth*.42,wall+1.06,y+.36,.08,.72,.09,'#e0d9c6');
              for(const edge of [-1,1])addEntry(bx+edge*(deckWidth/2-.045),wall+.53,y+.72,.09,.1,1.1,'#e0d9c6');
            }
            yield {phase:'parcel-apartment-level',index:i,parcelId:parcel.id,level};
          }
        }}
        function addRoofPiece(localX,localZ,localY,sx,sy,sz,tint,roll=0){const point=facadePoint(localX,localZ);roofDetails.push({x:point.x,y:ground+parcel.height+localY,z:point.z,yaw:parcel.rotation,roll,sx,sy,sz,tint})}const rooftopCrowns=createUrbanRooftopCrown(parcel);for(let tierIndex=0;tierIndex<rooftopCrowns.length;tierIndex++){const tier=rooftopCrowns[tierIndex],point=facadePoint(tier.localX,tier.localZ);architecturalDetails.push({x:point.x,y:ground+tier.baseY+tier.height/2,z:point.z,yaw:parcel.rotation,sx:tier.width,sy:tier.height,sz:tier.depth,tint:new THREE.Color(tier.color)});if((tierIndex&7)===7)yield {phase:'parcel-rooftop-crown',index:i,parcelId:parcel.id,tierIndex}}if(rooftopCrowns.length&7)yield {phase:'parcel-rooftop-crown',index:i,parcelId:parcel.id,tierIndex:rooftopCrowns.length-1};const roofEquipment=createUrbanRoofEquipment(parcel);for(let partIndex=0;partIndex<roofEquipment.length;partIndex++){const part=roofEquipment[partIndex],point=facadePoint(part.localX,part.localZ);roofDetails.push({x:point.x,y:ground+parcel.height+part.baseY+part.height/2,z:point.z,yaw:parcel.rotation,sx:part.width,sy:part.height,sz:part.depth,shape:part.shape,tint:new THREE.Color(part.color)});if((partIndex&7)===7)yield {phase:'parcel-roof-equipment',index:i,parcelId:parcel.id,partIndex}}if(roofEquipment.length&7)yield {phase:'parcel-roof-equipment',index:i,parcelId:parcel.id,partIndex:roofEquipment.length-1};const gabled=parcel.kit==='detached-house'||parcel.kit==='rural';if(gabled){const roofAngle=houseLayout?.roofPitch??[Math.PI/7,Math.PI/8,Math.PI/9][(parcel.palette+Math.floor(parcel.width))%3],roofHeight=houseLayout?.main.height??parcel.height,roofPosition=facadePoint(mainX,mainOffset),roofWidthBase=steppedHouse?mainWidth:parcel.width,roofRun=roofWidthBase*.25,roofPanelWidth=(roofWidthBase*.5+.25)/Math.cos(roofAngle),roofCenterY=.28+roofRun*Math.tan(roofAngle);if(!houseLayout||houseLayout.roofStyle==='gable'){gables.push({x:roofPosition.x,y:ground+roofHeight+.28,z:roofPosition.z,yaw:parcel.rotation,width:roofWidthBase,rise:roofWidthBase*.5*Math.tan(roofAngle),depth:mainDepth,tint:new THREE.Color(regionalBuildingColors[parcel.style][palette]),materialIndex:bodyIsDetachedHouse?wallVariant:1});addRoofPiece(mainX-roofRun,mainOffset,roofCenterY,roofPanelWidth,.24,mainDepth+.5,roofTint,roofAngle);addRoofPiece(mainX+roofRun,mainOffset,roofCenterY,roofPanelWidth,.24,mainDepth+.5,roofTint,-roofAngle);if((!houseLayout||houseLayout.form==='craftsman'||houseLayout.form==='courtyard')&&(parcel.palette+Math.floor(parcel.width))%3!==0){const chimneyX=mainX+(parcel.palette%2?1:-1)*roofWidthBase*.29,chimneyZ=mainOffset-.2,chimneyRoofY=.28+(roofWidthBase*.5-Math.abs(chimneyX-mainX))*Math.tan(roofAngle),chimneyPoint=facadePoint(chimneyX,chimneyZ),chimneyTint=palette%2?'#936e5a':'#7e6255';architecturalDetails.push({x:chimneyPoint.x,y:ground+roofHeight+chimneyRoofY+.62,z:chimneyPoint.z,yaw:parcel.rotation,sx:.64,sy:1.24,sz:.68,tint:new THREE.Color(chimneyTint)});architecturalDetails.push({x:chimneyPoint.x,y:ground+roofHeight+chimneyRoofY+1.27,z:chimneyPoint.z,yaw:parcel.rotation,sx:.8,sy:.12,sz:.82,tint:new THREE.Color('#69635e')})}}else if(houseLayout?.roofStyle==='hip'){const p=facadePoint(mainX,mainOffset);hipRoofs.push({x:p.x,y:ground+roofHeight+.12,z:p.z,yaw:parcel.rotation,width:roofWidthBase+.5,rise:roofWidthBase*.5*Math.tan(roofAngle),depth:mainDepth+.5,tint:roofTint})}}else if(parapet){const top=.46;for(const side of [-1,1]){addRoofPiece(0,side*(roofMassingDepth/2-.16),top,roofMassingWidth,.36,.32,roofTint);addRoofPiece(side*(roofMassingWidth/2-.16),0,top,.32,.36,roofMassingDepth,roofTint)}}else if(!gabled){addRoofPiece(-parcel.width*.2,-parcel.depth*.18,.64,2.2,.72,1.5,roofTint.clone().multiplyScalar(.66))}yield {phase:'parcel',index:i,parcelId:parcel.id,kit:parcel.kit,style:parcel.style,steppedHouse};}yield {phase:'finalize'};for(const [kit,mesh] of bodiesByKit){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.count=bodyIndices.get(kit)??0;mesh.computeBoundingSphere();yield {phase:'finalize-building-shell-bounds',kit}}roofs.instanceMatrix.needsUpdate=true;roofs.computeBoundingSphere();yield {phase:'finalize-roof-bounds'};group.add(...bodiesByKit.values(),roofs);for(let variant=0;variant<houseBodies.length;variant++){const mesh=houseBodies[variant];if(!mesh)continue;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.count=houseBodyIndices[variant];mesh.computeBoundingSphere();yield {phase:'finalize-residential-shell-bounds',variant};group.add(mesh)}const regionalBuildingMeshes=[...bodiesByKit.values(),...houseBodies.filter(Boolean)];
group.userData.regionalBuildingMeshes=regionalBuildingMeshes;
group.userData.regionalRoofMeshes=[roofs];yield {phase:'finalize'};if(foundationIndices.length){const foundationGeometry=new THREE.BufferGeometry();foundationGeometry.setAttribute('position',new THREE.Float32BufferAttribute(foundationPositions,3));foundationGeometry.setAttribute('color',new THREE.Float32BufferAttribute(foundationColors,3));foundationGeometry.setIndex(foundationIndices);yield* setGeometryVertexNormalsIncrementally(foundationGeometry,'finalize-foundation-normals');const foundations=new THREE.Mesh(foundationGeometry,regionalFoundationMaterial);foundations.receiveShadow=true;group.userData.foundationFaceCount=foundationIndices.length/6;group.add(foundations)}if(pathIndices.length){const pathGeometry=new THREE.BufferGeometry();pathGeometry.setAttribute('position',new THREE.Float32BufferAttribute(pathPositions,3));pathGeometry.setIndex(pathIndices);yield* setGeometryVertexNormalsIncrementally(pathGeometry,'finalize-entry-path-normals');const mesh=new THREE.Mesh(pathGeometry,entryPathMaterial);mesh.receiveShadow=true;group.userData.entryPathGeometry=pathGeometry;group.add(mesh)}if(forecourtIndices.length){const terraceGeometry=new THREE.BufferGeometry();terraceGeometry.setAttribute('position',new THREE.Float32BufferAttribute(forecourtPositions,3));terraceGeometry.setAttribute('color',new THREE.Float32BufferAttribute(forecourtColors,3));terraceGeometry.setIndex(forecourtIndices);yield* setGeometryVertexNormalsIncrementally(terraceGeometry,'finalize-forecourt-normals');const terrace=new THREE.Mesh(terraceGeometry,forecourtStoneMaterial);terrace.receiveShadow=true;group.userData.storefrontForecourtGeometry=terraceGeometry;group.add(terrace)}if(paverJointIndices.length){const jointGeometry=new THREE.BufferGeometry();jointGeometry.setAttribute('position',new THREE.Float32BufferAttribute(paverJointPositions,3));jointGeometry.setIndex(paverJointIndices);yield* setGeometryVertexNormalsIncrementally(jointGeometry,'finalize-paver-joint-normals');const joints=new THREE.Mesh(jointGeometry,entryPaverJointMaterial);joints.receiveShadow=false;group.userData.entryPathDetailGeometry=jointGeometry;group.add(joints)}yield {phase:'finalize'};if(hipRoofs.length){const mesh=new THREE.InstancedMesh(regionalHipRoofGeometry,regionalRoofSurfaceMaterial,hipRoofs.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<hipRoofs.length;i++){const item=hipRoofs[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.width,item.rise,item.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield {phase:'finalize'};if(gables.length)for(let variant=0;variant<regionalHouseMaterials.length;variant++){const items=gables.filter(item=>(item.materialIndex??1)===variant);if(!items.length)continue;const mesh=new THREE.InstancedMesh(gableGeometry,regionalHouseMaterials[variant],items.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<items.length;i++){const item=items[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.width,item.rise,item.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield {phase:'finalize'};if(facades.length){facadeCells=yield* groupFacadeDetailsByCell(facades,item=>facadeDetailCellKey(item,column,row));group.userData.facadeDetailMeshes=[];for(const [cellKey,items] of facadeCells){const mesh=new THREE.InstancedMesh(facadeDetailGeometry,facadeDetailMaterial,items.length);mesh.name=`regional-facade-details:${column}:${row}:${cellKey}`;mesh.castShadow=false;mesh.receiveShadow=true;for(let i=0;i<items.length;i++){const item=items[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.userData.facadeDetailMeshes.push(mesh);group.add(mesh)}}yield {phase:'finalize'};if(facadeBayParts.length){const mesh=new THREE.InstancedMesh(box,regionalFacadeBayMaterial,facadeBayParts.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<facadeBayParts.length;i++){const item=facadeBayParts[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.color);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield {phase:'finalize'};if(storefrontPlanterBoxes.length){const mesh=new THREE.InstancedMesh(box,regionalStorefrontPlanterMaterial,storefrontPlanterBoxes.length);mesh.castShadow=false;mesh.receiveShadow=true;for(let i=0;i<storefrontPlanterBoxes.length;i++){const item=storefrontPlanterBoxes[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.width,item.height,item.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.color);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield {phase:'finalize'};if(commercialBalconyParts.length){const mesh=new THREE.InstancedMesh(box,regionalCommercialBalconyMaterial,commercialBalconyParts.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<commercialBalconyParts.length;i++){const item=commercialBalconyParts[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.color);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}if(commercialBalconyGlassParts.length){const mesh=new THREE.InstancedMesh(box,regionalCommercialBalconyGlassMaterial,commercialBalconyGlassParts.length);mesh.castShadow=false;mesh.receiveShadow=true;for(let i=0;i<commercialBalconyGlassParts.length;i++){const item=commercialBalconyGlassParts[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.color);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield* appendRegionalWindowGlazing(group,facadeCells,column,row);group.userData.buildingGardenBedCount=gardenBeds.length;group.userData.gardenBedCount=group.userData.buildingGardenBedCount+(group.userData.courtyardGardenBedCount||0);
yield {phase:'finalize'};for(const [items,geometry,material,scale] of [[gardenBeds,box,gardenSoilMaterial,[2.8,.08,1.32]],[gardenShrubs,houseShrubGeometry,plantMaterial,[.52,.58,.52]],[gardenFlowers,flowerGeometry,flowerMaterial,[.24,.2,.24]]]){if(!items.length)continue;const mesh=new THREE.InstancedMesh(geometry,material,items.length);mesh.receiveShadow=true;for(let i=0;i<items.length;i++){const item=items[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(...(item.scale||scale));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(item.tint)mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.userData.facadeDetailMeshes.push(mesh);group.add(mesh)}
yield {phase:'finalize'};if(roofDetails.length){group.userData.roofDetailMeshes=[];for(const shape of ['box','cylinder']){const items=roofDetails.filter(item=>(item.shape||'box')===shape);if(!items.length)continue;const mesh=new THREE.InstancedMesh(shape==='cylinder'?cyl:box,regionalRoofSurfaceMaterial,items.length);mesh.castShadow=false;mesh.receiveShadow=true;for(let i=0;i<items.length;i++){const item=items[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,item.roll||0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.userData.roofDetailMeshes.push(mesh);group.add(mesh)}}for(let variant=0;variant<residentialWings.length;variant++){const items=residentialWings[variant];if(!items.length)continue;const mesh=new THREE.InstancedMesh(regionalBuildingShellGeometry,regionalHouseMaterials[variant],items.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<items.length;i++){const item=items[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.userData.facadeDetailMeshes=group.userData.facadeDetailMeshes||[];group.userData.facadeDetailMeshes.push(mesh);group.add(mesh)}yield {phase:'finalize'};if(architecturalDetails.length){const mesh=new THREE.InstancedMesh(box,regionalRoofMaterial,architecturalDetails.length);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<architecturalDetails.length;i++){const item=architecturalDetails[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.tint);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.userData.facadeDetailMeshes.push(mesh);group.add(mesh)}yield {phase:'finalize'};if(storefrontSignBackings.length){const mesh=new THREE.InstancedMesh(box,regionalStorefrontBackingMaterial,storefrontSignBackings.length);mesh.castShadow=mesh.receiveShadow=false;for(let i=0;i<storefrontSignBackings.length;i++){const item=storefrontSignBackings[i];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.set(item.width,item.height,item.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,item.color);yield {phase:'finalize'};}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();yield {phase:'finalize-instance-bounds',instances:mesh.count??mesh.instanceMatrix?.count??0,geometry:mesh.geometry?.type??'unknown'};group.add(mesh)}yield {phase:'finalize'};if(storefrontSignPlacements.length){const dataBuilder=buildStorefrontSignGeometryDataIncrementally(storefrontSignPlacements);let dataStep;do{dataStep=dataBuilder.next();if(!dataStep.done)yield {phase:'finalize-storefront-sign-data',signs:dataStep.value.completed,totalSigns:dataStep.value.total}}while(!dataStep.done);const data=dataStep.value;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));geometry.setIndex(data.indices);yield* setGeometryVertexNormalsIncrementally(geometry,'finalize-storefront-sign-normals');const mesh=new THREE.Mesh(geometry,regionalStorefrontSignMaterial);mesh.castShadow=false;mesh.receiveShadow=false;group.userData.storefrontSignGeometry=geometry;group.userData.storefrontSignCount=storefrontSignPlacements.length;group.add(mesh)}yield {phase:'finalize'};if(artDecoPanels.length){const dataBuilder=buildFacadePanelGeometryDataIncrementally(artDecoPanels);let dataStep;do{dataStep=dataBuilder.next();if(!dataStep.done)yield {phase:'finalize-facade-panel-data',panels:dataStep.value.completed,totalPanels:dataStep.value.total}}while(!dataStep.done);const data=dataStep.value;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));geometry.setIndex(data.indices);yield* setGeometryVertexNormalsIncrementally(geometry,'finalize-facade-panel-normals');const mesh=new THREE.Mesh(geometry,regionalArtDecoMaterial);mesh.castShadow=false;mesh.receiveShadow=true;group.userData.artDecoFacadeGeometry=geometry;group.add(mesh)}group.userData.buildingTierChildren=group.children.slice();group.userData.buildingLod='full'}
    const landmarkPalettes={'civic-tower':['#c6b79e','#e4d5b8'],'art-deco':['#d99c74','#f1d09a'],hangar:['#747e7a','#a7ada3'],marina:['#d9c9a5','#70a6a4'],lookout:['#7f8d75','#d3c5a2'],barn:['#98724c','#d1b581'],lighthouse:['#e6ded0','#d97758'],arena:['#b9b09f','#e2cc9e'],school:['#cfb99d','#a87057'],farmstand:['#d4c4a3','#8f5b43']};
    function makeLandmarkGeometry(style){const positions=[],normals=[],colors=[],indices=[],[bodyHex,accentHex]=landmarkPalettes[style],bodyColor=new THREE.Color(bodyHex),accentColor=new THREE.Color(accentHex);function add(geometry,position,scale,rotation,color){geometry.computeVertexNormals();geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale)));const offset=positions.length/3,p=geometry.attributes.position.array,n=geometry.attributes.normal.array;positions.push(...p);normals.push(...n);for(let i=0;i<p.length/3;i++)colors.push(color.r,color.g,color.b);if(geometry.index)for(const i of geometry.index.array)indices.push(offset+i);else for(let i=0;i<p.length/3;i++)indices.push(offset+i);geometry.dispose()}const block=(position,size,color=bodyColor)=>add(new THREE.BoxGeometry(1,1,1),position,size,[0,0,0],color);block([0,style==='farmstand'?.125:.25,0],[1,style==='farmstand'?.25:.5,1]);if(style==='farmstand'){const glass=new THREE.Color('#405d5a'),door=new THREE.Color('#704b38');block([0,.26,0],[1.04,.025,1.04],accentColor);block([0,.285,0],[.92,.025,.92],bodyColor);block([.506,.06,0],[.018,.12,.075],door);for(const z of [-.34,-.2,.2,.34])block([.505,.13,z],[.016,.075,.09],glass);block([.55,.155,0],[.1,.018,.46],accentColor);for(const z of [-.21,.21])block([.59,.075,z],[.012,.15,.015],bodyColor);block([.507,.225,0],[.016,.05,.32],accentColor)}else if(style==='school'){const windowColor=new THREE.Color('#527079'),doorColor=new THREE.Color('#334f54');block([0,.51,0],[1.02,.04,1.02],accentColor);block([0,.545,0],[.34,.03,1.01],bodyColor);for(const y of [.12,.27,.42])for(const x of [-.39,-.29,-.19,.19,.29,.39])for(const side of [-1,1])block([x,y,side*.502],[.065,.075,.012],windowColor);for(const y of [.12,.27,.42])for(const z of [-.36,-.18,0,.18,.36])for(const side of [-1,1])block([side*.502,y,z],[.012,.075,.065],windowColor);for(const side of [-1,1]){block([0,.075,side*.506],[.11,.15,.018],doorColor);block([0,.17,side*.525],[.2,.025,.065],accentColor);for(const x of [-.115,.115])block([x,.08,side*.54],[.014,.16,.014],accentColor)}}else if(style==='civic-tower'){block([0,.58,0],[.78,.22,.82],accentColor);block([0,.79,0],[.56,.2,.62]);block([0,.92,0],[.32,.12,.36],accentColor)}else if(style==='art-deco'){block([0,.58,0],[.82,.22,.82],accentColor);block([0,.78,0],[.56,.2,.62]);block([0,.91,0],[.28,.14,.34],accentColor);add(new THREE.ConeGeometry(.14,.2,4),[0,1.02,0],[1,1,1],[0,0,0],bodyColor)}else if(style==='hangar'){block([0,.57,0],[.92,.22,.9],accentColor);add(new THREE.CylinderGeometry(.48,.48,.12,8),[0,.72,0],[1,.8,1],[0,0,0],bodyColor);block([0,.83,0],[.24,.1,.26],accentColor)}else if(style==='marina'){block([0,.58,0],[.78,.18,.76],accentColor);block([0,.72,0],[.6,.12,.58]);for(const x of [-.33,.33])block([x,.43,0],[.08,.34,.08],accentColor)}else if(style==='lookout'){add(new THREE.CylinderGeometry(.24,.42,.56,6),[0,.51,0],[1,1,1],[0,0,0],bodyColor);block([0,.82,0],[.66,.12,.66],accentColor);add(new THREE.ConeGeometry(.4,.22,5),[0,.98,0],[1,1,1],[0,0,0],bodyColor)}else if(style==='barn'){block([0,.58,0],[.92,.24,.9],accentColor);block([-.23,.82,0],[.52,.28,.96],bodyColor);block([.23,.82,0],[.52,.28,.96],bodyColor);block([0,.98,0],[.12,.06,.9],accentColor)}else if(style==='lighthouse'){add(new THREE.CylinderGeometry(.24,.36,.55,8),[0,.52,0],[1,1,1],[0,0,0],bodyColor);block([0,.82,0],[.52,.12,.52],accentColor);add(new THREE.CylinderGeometry(.23,.23,.16,8),[0,.94,0],[1,1,1],[0,0,0],bodyColor);add(new THREE.ConeGeometry(.3,.16,8),[0,1.1,0],[1,1,1],[0,0,0],accentColor)}else if(style==='arena'){add(new THREE.CylinderGeometry(.48,.48,.3,10),[0,.62,0],[1,1,1],[0,0,0],bodyColor);add(new THREE.CylinderGeometry(.34,.34,.08,10),[0,.81,0],[1,1,1],[0,0,0],accentColor);block([0,.9,0],[.36,.1,.36],bodyColor)}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry}
    const landmarkGeometries=new Map([...LANDMARK_STYLES,'school','farmstand'].map(style=>[style,makeLandmarkGeometry(style)]));landmarkGeometries.set('cinema',createCinemaLandmarkGeometry(THREE,{skirt:.05}));const landmarkMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.88});
    const publicInteriorGroups=new Map(PUBLIC_INTERIORS.map((interior,index)=>{const group=new THREE.Group(),center=worldToLegacy(...interior.center),yaw=Math.atan2(interior.direction[1],interior.direction[0]),w=interior.width,d=interior.depth,h=interior.wallHeight,door=1.8,wall=new THREE.MeshStandardMaterial({color:['#ded4c1','#d4c3ab','#c6d0c8','#d8d1bf'][index%4],roughness:.92,side:THREE.DoubleSide}),floor=new THREE.MeshStandardMaterial({color:['#817260','#746858','#887d6b','#655f55'][index%4],roughness:1}),trim=new THREE.MeshStandardMaterial({color:['#8c674b','#9b7656','#7f8d86','#b79670'][index%4],roughness:.8}),glass=new THREE.MeshStandardMaterial({color:'#8bb3b6',emissive:'#345258',emissiveIntensity:.28,roughness:.25});group.position.set(center.x,interior.elevation,center.z);group.rotation.y=yaw;block(group,box,floor,[0,.04,0],[w,.18,d],false);block(group,box,wall,[0,h/2,-d/2],[w,h,.22],false);block(group,box,wall,[0,h/2,d/2],[w,h,.22],false);block(group,box,wall,[-w/2,h/2,0],[.22,h,d],false);const sideLength=(d-door)/2;block(group,box,wall,[w/2,h/2,-(door/2+sideLength/2)],[.22,h,sideLength],false);block(group,box,wall,[w/2,h/2,door/2+sideLength/2],[.22,h,sideLength],false);block(group,box,trim,[w/2,h-.35,0],[.3,.7,door],false);block(group,box,trim,[w/2,.75,-door/2],[.32,1.5,.16],false);block(group,box,trim,[w/2,.75,door/2],[.32,1.5,.16],false);block(group,box,glass,[-w/2+.15,2.7,0],[.08,1.4,2.2],false);block(group,box,trim,[w*.25,.62,-d*.2],[Math.min(4,w*.28),1.15,1.1],false);for(const z of [-d*.28,d*.28])block(group,box,trim,[-w*.22,.55,z],[1.5,.35,.5],false);block(group,box,new THREE.MeshStandardMaterial({color:'#514b42',roughness:.95,side:THREE.DoubleSide}),[0,h,0],[w,.12,d],false);const light=new THREE.PointLight('#ffe1b0',1.15,Math.max(w,d)*1.5,2);light.position.set(0,h-.35,0);group.add(light);group.visible=false;scene.add(group);return [interior.id,group]}));
    for(const [index,interior] of PUBLIC_INTERIORS.entries()){const group=publicInteriorGroups.get(interior.id),w=interior.width,d=interior.depth,h=interior.wallHeight,signCanvas=document.createElement('canvas');signCanvas.width=768;signCanvas.height=192;const signContext=signCanvas.getContext('2d');signContext.fillStyle=index%2?'#334843':'#38413a';signContext.fillRect(0,0,768,192);signContext.strokeStyle='#c9ad77';signContext.lineWidth=8;signContext.strokeRect(12,12,744,168);signContext.textAlign='center';signContext.fillStyle='#f3e8d0';signContext.font='700 42px monospace';signContext.fillText(interior.name.toUpperCase(),384,88);signContext.fillStyle='#d4c5a2';signContext.font='20px monospace';signContext.fillText(`${interior.regionId.toUpperCase()} · PUBLIC SPACE`,384,132);const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(w*.7,.78),new THREE.MeshStandardMaterial({map:signTexture,emissive:'#7b6b4f',emissiveMap:signTexture,emissiveIntensity:.24,roughness:.72}));sign.position.set(0,h-.82,d/2-.14);sign.rotation.y=Math.PI;group.add(sign);const rug=new THREE.Mesh(new THREE.PlaneGeometry(w*.5,d*.42),new THREE.MeshStandardMaterial({color:['#9c7657','#627b75','#af8d62','#646a55'][index%4],roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(-w*.04,.145,0);group.add(rug);const ceilingFixture=block(group,box,new THREE.MeshStandardMaterial({color:'#d9c89e',emissive:'#f5d7a0',emissiveIntensity:.72,roughness:.38}),[0,h-.15,0],[2.2,.12,1.05],false);const roomLight=new THREE.PointLight('#ffe4b4',8,Math.max(w,d)*2,1.7);roomLight.position.set(0,h-.5,0);group.add(roomLight);for(const side of [-1,1]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.24,.32,.52,8),new THREE.MeshStandardMaterial({color:'#9a7155',roughness:.88}));pot.position.set(-w*.36,.35,side*d*.31);group.add(pot);const leaves=new THREE.Mesh(new THREE.ConeGeometry(.5,1.45,7),new THREE.MeshStandardMaterial({color:index%2?'#617b58':'#6f8057',roughness:.94}));leaves.position.set(-w*.36,1.25,side*d*.31);group.add(leaves)} }    function addRegionalLandmarks(group,column,row){const landmarks=regionalLandmarksByChunk.get(`${column}:${row}`);group.userData.landmarkCount=landmarks?.length||0;if(!landmarks?.length)return;const byStyle=new Map();for(const landmark of landmarks){const style=landmark.name==='Sunset Cinema'?'cinema':landmark.name==='Westbrook School'?'school':landmark.name==='Golden Valley Farmstand'?'farmstand':landmark.style,bucket=byStyle.get(style)||[];bucket.push(landmark);byStyle.set(style,bucket)}const dummy=new THREE.Object3D();for(const [style,list] of byStyle){const mesh=new THREE.InstancedMesh(landmarkGeometries.get(style),landmarkMaterial,list.length);mesh.castShadow=false;mesh.receiveShadow=true;for(let i=0;i<list.length;i++){const landmark=list[i],p=worldToLegacy(...landmark.center);dummy.position.set(p.x,landmark.y,p.z);dummy.rotation.set(0,landmark.rotation||0,0);dummy.scale.set(landmark.width,landmark.height,landmark.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}}
    const regionalCourtyardSignTexture=(()=>{const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const context=canvas.getContext('2d');context.fillStyle='#173b3c';context.fillRect(0,0,canvas.width,canvas.height);context.strokeStyle='#c9a96b';context.lineWidth=8;context.strokeRect(12,12,canvas.width-24,canvas.height-24);context.fillStyle='#f0d6a0';context.textAlign='center';context.textBaseline='middle';context.font='600 52px Georgia, serif';context.fillText('LANTERN GARDEN',canvas.width/2,canvas.height/2);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture})();
    const regionalCourtyardMaterials={pavers:new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.9,side:THREE.DoubleSide}),joints:new THREE.MeshStandardMaterial({color:'#8b8172',roughness:1,side:THREE.DoubleSide}),stone:new THREE.MeshStandardMaterial({color:'#98886f',roughness:.92}),stoneTop:new THREE.MeshStandardMaterial({color:'#aa9979',roughness:.88}),soil:new THREE.MeshStandardMaterial({color:'#4f4635',roughness:1}),water:new THREE.MeshStandardMaterial({color:'#6dabb0',roughness:.22,metalness:.08}),bronze:new THREE.MeshStandardMaterial({color:'#35443f',roughness:.56,metalness:.42}),lampGlass:new THREE.MeshStandardMaterial({color:'#f3d390',emissive:'#d7a64e',emissiveIntensity:.45,roughness:.28}),sign:new THREE.MeshStandardMaterial({map:regionalCourtyardSignTexture,roughness:.72,metalness:.05})};
    const regionalCourtyardGeometry={lampPost:new THREE.CylinderGeometry(.075,.13,4.3,10),lampLantern:new THREE.BoxGeometry(.38,.46,.38),lampCap:new THREE.ConeGeometry(.3,.18,4),fountainWall:new THREE.CylinderGeometry(2.45,2.58,.52,40,1,true),fountainWater:new THREE.CylinderGeometry(1.92,1.92,.07,40),fountainRim:new THREE.TorusGeometry(2.35,.14,8,48),fountainPedestal:new THREE.CylinderGeometry(.42,.58,.86,12),fountainBowl:new THREE.CylinderGeometry(.78,.42,.28,16,1,true),fountainJet:new THREE.CylinderGeometry(.045,.09,.92,8),furnishingBin:new THREE.CylinderGeometry(.22,.26,.72,10),furnishingRack:new THREE.TorusGeometry(.36,.045,8,16,Math.PI),signBoard:new THREE.BoxGeometry(2.6,.72,.14),signPost:new THREE.BoxGeometry(.11,1.55,.11)};
    let lanternBorderPlants;
    function lanternBorders(park,scenePoint){
      if(lanternBorderPlants)return lanternBorderPlants;
      const roads=createRoadCorridorIndex(ROAD_EDGES);
      lanternBorderPlants=courtBorders(park,(x,z,radius)=>{
        const point=scenePoint(park,x,z), world=legacyToWorld(point.x,point.z);
        return isRoadCorridorClear(ROAD_EDGES,world.x,world.z,radius,roads)
          && !nearbyTreeBounds(point.x,point.z).some(tree=>blocksWalking(tree,point.x,point.z,radius))
          && !nearbyBuildingBounds(point.x,point.z).some(b=>blocksWalking(b,point.x,point.z,radius));
      });
      return lanternBorderPlants;
    }
    function* buildRegionalCourtyardStage(group,column,row){const plans=regionalCourtyardsByChunk.get(`${column}:${row}`);group.userData.urbanCourtyardCount=plans?.length||0;group.userData.courtyardGeometries=[];group.userData.courtyardOwnedGeometries??=new Set();if(!plans?.length)return;const courtyardShrubsByVariant=Array.from({length:SHRUB_ARCHETYPES.length},()=>[]),courtyardFlowersByVariant=Array.from({length:8},()=>[]),staticMeshes=[],staticInstancedMeshes=[];const dummy=new THREE.Object3D(),track=geometry=>{group.userData.courtyardOwnedGeometries.add(geometry);return geometry},scenePoint=(park,x,z)=>{const cosine=Math.cos(park.rotation),sine=Math.sin(park.rotation);return {x:park.center[0]+cosine*x+sine*z,z:park.center[1]-sine*x+cosine*z}},addMesh=(geometry,material,castShadow=false,receiveShadow=true)=>{const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;staticMeshes.push(mesh);return mesh},addStaticInstances=mesh=>{group.add(mesh);staticInstancedMeshes.push(mesh);return mesh};
      for(const park of plans){const paverPositions=[],paverColors=[],paverIndices=[],jointPositions=[],jointIndices=[];let paverVertex=0,jointVertex=0;
        const appendQuad=(target,indices,indexRef,quad,color)=>{for(const point of quad){target.push(point.x,point.y,point.z);if(color)color.forEach(channel=>paverColors.push(channel))}indices.push(indexRef,indexRef+1,indexRef+2,indexRef,indexRef+2,indexRef+3);return indexRef+4};
        for(let pathIndex=0;pathIndex<park.paths.length;pathIndex++){const path=park.paths[pathIndex],points=path.points,closed=path.role==='loop',segmentCount=closed?points.length:points.length-1,palette=path.role==='primary'?[.47,.42,.34]:path.role==='sidewalk'?[.42,.39,.33]:[.45,.41,.34];for(let segment=0;segment<segmentCount;segment++){const a=points[segment],b=points[(segment+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.001)continue;const steps=Math.max(1,Math.ceil(length/1.55)),normalX=-dz/length,normalZ=dx/length;for(let step=0;step<steps;step++){const t0=step/steps,t1=(step+1)/steps,center0=[a[0]+dx*t0,a[1]+dz*t0],center1=[a[0]+dx*t1,a[1]+dz*t1],half=path.width/2,quadLocal=[[center0[0]+normalX*half,center0[1]+normalZ*half],[center1[0]+normalX*half,center1[1]+normalZ*half],[center1[0]-normalX*half,center1[1]-normalZ*half],[center0[0]-normalX*half,center0[1]-normalZ*half]],quad=quadLocal.map(([x,z])=>{const point=scenePoint(park,x,z);return {...point,y:terrainHeight(point.x,point.z)+.075}}),shade=((segment+step+pathIndex)%5===0)?.045:0,color=palette.map(channel=>Math.min(1,channel+shade));paverVertex=appendQuad(paverPositions,paverIndices,paverVertex,quad,color);if(step>0){const lineX=a[0]+dx*t0,lineZ=a[1]+dz*t0,jointHalf=path.width*.47,thickness=.026,center=[lineX,lineZ],jointLocal=[[center[0]+normalX*jointHalf,center[1]+normalZ*jointHalf],[center[0]+normalX*(jointHalf-thickness),center[1]+normalZ*(jointHalf-thickness)],[center[0]-normalX*(jointHalf-thickness),center[1]-normalZ*(jointHalf-thickness)],[center[0]-normalX*jointHalf,center[1]-normalZ*jointHalf]],joint=jointLocal.map(([x,z])=>{const point=scenePoint(park,x,z);return {...point,y:terrainHeight(point.x,point.z)+.081}});jointVertex=appendQuad(jointPositions,jointIndices,jointVertex,joint,null)}if((step&15)===15)yield {pathStep:step,totalSteps:steps};}yield {segment,segmentCount};}}
        if(paverIndices.length){const geometry=track(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(paverPositions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(paverColors,3));geometry.setIndex(paverIndices);geometry.computeVertexNormals();addMesh(geometry,regionalCourtyardMaterials.pavers,false,true)}if(jointIndices.length){const geometry=track(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(jointPositions,3));geometry.setIndex(jointIndices);geometry.computeVertexNormals();addMesh(geometry,regionalCourtyardMaterials.joints,false,false)}
         const wallMesh=new THREE.InstancedMesh(box,regionalCourtyardMaterials.stone,park.boundarySegments.length);wallMesh.castShadow=wallMesh.receiveShadow=true;for(let index=0;index<park.boundarySegments.length;index++){const segment=park.boundarySegments[index],point=scenePoint(park,segment.x,segment.z);dummy.position.set(point.x,terrainHeight(point.x,point.z)+segment.height/2,point.z);dummy.rotation.set(0,park.rotation+segment.yaw,0);dummy.scale.set(segment.length,segment.height,segment.depth);dummy.updateMatrix();wallMesh.setMatrixAt(index,dummy.matrix);if((index&15)===15)yield {boundaryIndex:index,total:park.boundarySegments.length}}wallMesh.instanceMatrix.needsUpdate=true;wallMesh.computeBoundingSphere();addStaticInstances(wallMesh);
        const walls={positions:[],indices:[]},soil={positions:[],indices:[]};
        for(const bed of park.beds){
          const points=bed.outline.map(([x,z])=>scenePoint(park,bed.x+x,bed.z+z));
          appendGardenBed(walls,soil,scenePoint(park,bed.x,bed.z),points,bed.height,terrainHeight);
          yield {bed:bed.id,park:park.id};
        }
        for(const [data,material,cast] of [[walls,regionalCourtyardMaterials.stoneTop,true],[soil,regionalCourtyardMaterials.soil,false]]){
          if(!data.indices.length)continue;
          const geometry=track(new THREE.BufferGeometry());
          geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
          geometry.setIndex(data.indices);
          geometry.computeVertexNormals();
          addMesh(geometry,material,cast,true);
        }
        const shrubRotationIndices=Array(SHRUB_ARCHETYPES.length).fill(0),flowerRotationIndices=Array(8).fill(0);
        if(park.id==='neon-mile-approach-court'){
          for(const plant of lanternBorders(park,scenePoint)){
            const variant=plant.variant;
            const groups=plant.grass ? courtyardShrubsByVariant : courtyardFlowersByVariant;
            const next=plant.grass ? shrubRotationIndices : flowerRotationIndices;
            groups[variant].push({park,plant,rotationIndex:next[variant]++});
          }
          yield {park:park.id,borders:true};
        }
for(const bed of park.beds){
  for(const plant of bed.shrubs){const variant=plant.variant%SHRUB_ARCHETYPES.length;courtyardShrubsByVariant[variant].push({park,bed,plant,rotationIndex:shrubRotationIndices[variant]++})}
  for(const plant of bed.flowers){const variant=plant.variant%courtyardFlowersByVariant.length;courtyardFlowersByVariant[variant].push({park,bed,plant,rotationIndex:flowerRotationIndices[variant]++})}
 yield {gardenBed:true,park:park.id};}const plazaSurfaces=park.plazas??(park.plaza?[park.plaza]:[]);for(const plaza of plazaSurfaces){if(!(plaza.radius>0))continue;const plazaX=plaza.x??park.fountain?.x??0,plazaZ=plaza.z??park.fountain?.z??0,center=scenePoint(park,plazaX,plazaZ),plazaGeometry=track(new THREE.CircleGeometry(plaza.radius,48).rotateX(-Math.PI/2)),plazaMesh=new THREE.Mesh(plazaGeometry,regionalCourtyardMaterials.stoneTop);plazaMesh.position.set(center.x,terrainHeight(center.x,center.z)+.04,center.z);plazaMesh.receiveShadow=true;group.add(plazaMesh)}if(park.fountain){const addCylinder=(geometry,material,x,z,height,cast=true)=>{const point=scenePoint(park,x,z);dummy.position.set(point.x,terrainHeight(point.x,point.z)+height,point.z);dummy.rotation.set(0,park.rotation,0);dummy.scale.set(1,1,1);dummy.updateMatrix();const mesh=new THREE.InstancedMesh(geometry,material,1);mesh.castShadow=cast;mesh.receiveShadow=true;mesh.setMatrixAt(0,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();addStaticInstances(mesh);return mesh};addCylinder(regionalCourtyardGeometry.fountainWall,regionalCourtyardMaterials.stone,park.fountain.x,park.fountain.z,.36);addCylinder(regionalCourtyardGeometry.fountainWater,regionalCourtyardMaterials.water,park.fountain.x,park.fountain.z,.56,false);addCylinder(regionalCourtyardGeometry.fountainPedestal,regionalCourtyardMaterials.stoneTop,park.fountain.x,park.fountain.z,.84);addCylinder(regionalCourtyardGeometry.fountainBowl,regionalCourtyardMaterials.stoneTop,park.fountain.x,park.fountain.z,1.35);addCylinder(regionalCourtyardGeometry.fountainJet,regionalCourtyardMaterials.water,park.fountain.x,park.fountain.z,1.88,false);const rimPoint=scenePoint(park,park.fountain.x,park.fountain.z),rim=new THREE.Mesh(regionalCourtyardGeometry.fountainRim,regionalCourtyardMaterials.stoneTop);rim.position.set(rimPoint.x,terrainHeight(rimPoint.x,rimPoint.z)+.64,rimPoint.z);rim.rotation.x=Math.PI/2;rim.castShadow=true;group.add(rim)}
         for(const bench of park.benches){const point=scenePoint(park,bench.x,bench.z);for(const [geometry,material] of [[urbanBenchWoodGeometry,urbanBenchWoodMaterial],[urbanBenchFrameGeometry,urbanBenchFrameMaterial]]){const mesh=new THREE.InstancedMesh(geometry,material,1);dummy.position.set(point.x,terrainHeight(point.x,point.z),point.z);dummy.rotation.set(0,park.rotation+bench.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(0,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;addStaticInstances(mesh)}}
         for(const furnishing of park.furnishing?[park.furnishing]:[]){const point=scenePoint(park,furnishing.x,furnishing.z),isRack=furnishing.kind==='bike-rack',mesh=new THREE.InstancedMesh(isRack?regionalCourtyardGeometry.furnishingRack:regionalCourtyardGeometry.furnishingBin,regionalCourtyardMaterials.bronze,1);dummy.position.set(point.x,terrainHeight(point.x,point.z)+(isRack?.025:.36),point.z);dummy.rotation.set(0,park.rotation+(furnishing.yaw||0),0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(0,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;addStaticInstances(mesh)}for(const lamp of park.lamps){const point=scenePoint(park,lamp.x,lamp.z);const post=new THREE.InstancedMesh(regionalCourtyardGeometry.lampPost,regionalCourtyardMaterials.bronze,1);dummy.position.set(point.x,terrainHeight(point.x,point.z)+2.15,point.z);dummy.rotation.set(0,park.rotation,0);dummy.updateMatrix();post.setMatrixAt(0,dummy.matrix);post.instanceMatrix.needsUpdate=true;post.computeBoundingSphere();post.castShadow=post.receiveShadow=true;addStaticInstances(post);const lantern=new THREE.InstancedMesh(regionalCourtyardGeometry.lampLantern,regionalCourtyardMaterials.lampGlass,1);dummy.position.set(point.x,terrainHeight(point.x,point.z)+4.38,point.z);dummy.scale.set(1,1,1);dummy.updateMatrix();lantern.setMatrixAt(0,dummy.matrix);lantern.instanceMatrix.needsUpdate=true;lantern.computeBoundingSphere();addStaticInstances(lantern);const cap=new THREE.InstancedMesh(regionalCourtyardGeometry.lampCap,regionalCourtyardMaterials.bronze,1);dummy.position.set(point.x,terrainHeight(point.x,point.z)+4.69,point.z);dummy.rotation.set(0,park.rotation+Math.PI/4,0);dummy.updateMatrix();cap.setMatrixAt(0,dummy.matrix);cap.instanceMatrix.needsUpdate=true;cap.computeBoundingSphere();addStaticInstances(cap)}
        if(park.id==='neon-mile-lantern-garden'){const signPoint=scenePoint(park,20.5,4.3),sign=new THREE.Mesh(regionalCourtyardGeometry.signBoard,regionalCourtyardMaterials.sign);sign.position.set(signPoint.x,terrainHeight(signPoint.x,signPoint.z)+2.25,signPoint.z);sign.rotation.y=park.rotation+Math.PI/2;sign.castShadow=true;group.add(sign);const signPost=new THREE.Mesh(regionalCourtyardGeometry.signPost,regionalCourtyardMaterials.bronze);signPost.position.set(signPoint.x,terrainHeight(signPoint.x,signPoint.z)+.78,signPoint.z);group.add(signPost)}
        yield {park:park.id};
      }
      for(let variant=0;variant<courtyardShrubsByVariant.length;variant++){
        const plants=courtyardShrubsByVariant[variant];if(!plants.length)continue;
        const mesh=new THREE.InstancedMesh(shrubArchetypeGeometries.get(SHRUB_ARCHETYPES[variant]),plantMaterial,plants.length);
        mesh.castShadow=mesh.receiveShadow=false;group.add(mesh);
        yield* populateInstanceBatches(mesh,plants,(entry,index)=>{
          const {park,bed,plant,rotationIndex}=entry,point=scenePoint(park,plant.x,plant.z);
          dummy.position.set(point.x,terrainHeight(point.x,point.z)+(bed ? bed.height-.08 : -.015),point.z);
          dummy.rotation.set(0,park.rotation+(rotationIndex%7)*.31,0);
          dummy.scale.setScalar(plant.scale);dummy.updateMatrix();
          mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,shrubColors[plant.variant%shrubColors.length]);
        });
      }
      if(courtyardFlowersByVariant.some(items=>items.length)){
        const plants=courtyardFlowersByVariant.flat();
        const mesh=new THREE.InstancedMesh(courtFlowerGeometry,flowerMaterial,plants.length);mesh.castShadow=mesh.receiveShadow=false;
        group.add(mesh);
        yield* populateInstanceBatches(mesh,plants,(entry,index)=>{
          const {park,bed,plant,rotationIndex}=entry,point=scenePoint(park,plant.x,plant.z);
          dummy.position.set(point.x,terrainHeight(point.x,point.z)+(bed ? bed.height-.03 : -.01),point.z);
          dummy.rotation.set(0,(rotationIndex%5)*.7,0);
          const flowerScale=plant.scale*.22;dummy.scale.set(flowerScale,flowerScale,flowerScale);dummy.updateMatrix();
          mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,flowerColors[plant.variant%flowerColors.length]);
        });
      }

      const courtyardInstancesByGeometry=new Map();for(const mesh of staticInstancedMeshes){let materials=courtyardInstancesByGeometry.get(mesh.geometry);if(!materials){materials=new Map();courtyardInstancesByGeometry.set(mesh.geometry,materials)}let shadowGroups=materials.get(mesh.material);if(!shadowGroups){shadowGroups=new Map();materials.set(mesh.material,shadowGroups)}const shadowKey=`${mesh.castShadow}:${mesh.receiveShadow}`,batch=shadowGroups.get(shadowKey)||[];batch.push(mesh);shadowGroups.set(shadowKey,batch)}const sameAttributeLayout=(a,b)=>Boolean(a)===Boolean(b)&&(!a||(a.itemSize===b.itemSize&&a.normalized===b.normalized&&a.array.constructor===b.array.constructor&&a.usage===b.usage&&a.meshPerAttribute===b.meshPerAttribute)),compatibleCourtyardInstances=meshes=>{const reference=meshes[0];return meshes.every(mesh=>mesh.visible===reference.visible&&mesh.frustumCulled===reference.frustumCulled&&mesh.renderOrder===reference.renderOrder&&mesh.layers.mask===reference.layers.mask&&mesh.customDepthMaterial===reference.customDepthMaterial&&mesh.customDistanceMaterial===reference.customDistanceMaterial&&mesh.onBeforeRender===reference.onBeforeRender&&mesh.onAfterRender===reference.onAfterRender&&mesh.morphTexture===reference.morphTexture&&mesh.instanceMatrix.array.constructor===Float32Array&&mesh.instanceMatrix.itemSize===16&&!mesh.instanceMatrix.normalized&&(!mesh.instanceColor||(mesh.instanceColor.array.constructor===Float32Array&&mesh.instanceColor.itemSize===3&&!mesh.instanceColor.normalized))&&sameAttributeLayout(mesh.instanceMatrix,reference.instanceMatrix)&&sameAttributeLayout(mesh.instanceColor,reference.instanceColor))};for(const [geometry,materials] of courtyardInstancesByGeometry)for(const [material,shadowGroups] of materials)for(const meshes of shadowGroups.values()){if(meshes.length<2||!compatibleCourtyardInstances(meshes))continue;const reference=meshes[0],instanceCount=meshes.reduce((count,mesh)=>count+mesh.count,0),merged=new THREE.InstancedMesh(geometry,material,instanceCount),matrix=new THREE.Matrix4(),objectMatrix=new THREE.Matrix4(),color=new THREE.Color();merged.count=instanceCount;merged.castShadow=reference.castShadow;merged.receiveShadow=reference.receiveShadow;merged.visible=reference.visible;merged.frustumCulled=reference.frustumCulled;merged.renderOrder=reference.renderOrder;merged.layers.mask=reference.layers.mask;merged.instanceMatrix.setUsage(reference.instanceMatrix.usage);let targetIndex=0;for(const source of meshes){if(source.matrixAutoUpdate)source.updateMatrix();objectMatrix.copy(source.matrix);for(let index=0;index<source.count;index++){source.getMatrixAt(index,matrix);matrix.premultiply(objectMatrix);merged.setMatrixAt(targetIndex,matrix);if(source.instanceColor){color.fromArray(source.instanceColor.array,index*source.instanceColor.itemSize);merged.setColorAt(targetIndex,color)}targetIndex++;if((targetIndex&15)===0)yield {completed:targetIndex,total:instanceCount}}}merged.instanceMatrix.needsUpdate=true;if(merged.instanceColor){merged.instanceColor.setUsage(reference.instanceColor.usage);merged.instanceColor.needsUpdate=true}merged.computeBoundingSphere();for(const source of meshes){group.remove(source);source.dispose?.()}group.add(merged)}
      const meshesByMaterial=new Map();for(const mesh of staticMeshes){let batches=meshesByMaterial.get(mesh.material);if(!batches){batches=new Map();meshesByMaterial.set(mesh.material,batches)}const shadowKey=`${mesh.castShadow}:${mesh.receiveShadow}`,batch=batches.get(shadowKey)||[];mesh.updateMatrix();const geometry=mesh.geometry;geometry.applyMatrix4(mesh.matrix);for(const name of Object.keys(geometry.attributes))if(name!=='position'&&name!=='color')geometry.deleteAttribute(name);batch.push(geometry);batches.set(shadowKey,batch);yield {staticMesh:true}}const mergedCourtyardGeometries=[];for(const [material,batches] of meshesByMaterial)for(const [shadowKey,parts] of batches){const geometry=mergeGeometries(parts,false);for(const part of parts){part.dispose();group.userData.courtyardOwnedGeometries.delete(part)}if(!geometry)continue;group.userData.courtyardOwnedGeometries.add(geometry);geometry.computeVertexNormals();geometry.computeBoundingSphere();mergedCourtyardGeometries.push(geometry);const [castShadow,receiveShadow]=shadowKey.split(':').map(value=>value==='true'),mesh=new THREE.Mesh(geometry,material);mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;group.add(mesh);yield {mergedGeometry:true}}group.userData.courtyardGeometries=[...group.userData.courtyardOwnedGeometries]
    }
    function makeUrbanBenchGeometry(parts){const geometries=parts.map(([width,height,depth,x,y,z])=>{const geometry=new THREE.BoxGeometry(width,height,depth);geometry.translate(x,y,z);return geometry}),merged=mergeGeometries(geometries);for(const geometry of geometries)geometry.dispose();merged.computeVertexNormals();merged.computeBoundingSphere();return merged}
    const urbanBinBodyGeometry=new THREE.BoxGeometry(.58,.82,.48),urbanBinLidGeometry=new THREE.BoxGeometry(.66,.12,.54),urbanBinFootGeometry=new THREE.BoxGeometry(.62,.1,.5),urbanHydrantBodyGeometry=new THREE.CylinderGeometry(.18,.22,.68,10),urbanHydrantCapGeometry=new THREE.CylinderGeometry(.2,.17,.16,10),urbanHydrantOutletGeometry=new THREE.CylinderGeometry(.07,.1,.22,8),urbanBenchWoodGeometry=makeUrbanBenchGeometry([[1.55,.08,.12,0,.5,-.14],[1.55,.08,.12,0,.5,0],[1.55,.08,.12,0,.5,.14],[1.55,.09,.1,0,.71,-.22],[1.55,.09,.1,0,.87,-.22],[1.55,.09,.1,0,1.03,-.22]]),urbanBenchFrameGeometry=makeUrbanBenchGeometry([[.09,.44,.09,-.65,.22,-.16],[.09,.44,.09,.65,.22,-.16],[.09,.44,.09,-.65,.22,.16],[.09,.44,.09,.65,.22,.16],[1.48,.08,.07,0,.43,-.16],[1.48,.08,.07,0,.43,.16],[.07,.68,.07,-.64,.75,-.18],[.07,.68,.07,.64,.75,-.18]]),urbanBinMaterial=mat('#46514d',.72),urbanBinLidMaterial=mat('#303b37',.62),urbanBinFootMaterial=mat('#252d2b',.76),urbanHydrantMaterial=mat('#bd4436',.61),urbanHydrantCapMaterial=mat('#df654d',.54),urbanHydrantOutletMaterial=mat('#8c3029',.62),urbanBenchWoodMaterial=mat('#826746',.84),urbanBenchFrameMaterial=mat('#343b39',.6);
    function* buildRegionalStreetFurnitureStage(staging,column,row){
      const items=urbanStreetFurnitureByChunk.get(column+':'+row)||[],byType=new Map(),dummy=new THREE.Object3D();
      for(let index=0;index<items.length;index++){
        const item=items[index],bucket=byType.get(item.type)||[];bucket.push(item);byType.set(item.type,bucket);
        if((index&31)===31)yield {phase:'grouping',completed:index+1,total:items.length};
      }
      staging.userData.streetFurnitureMeshes=[];staging.userData.streetFurnitureCount=items.length;
      function* addInstances(geometry,material,entries,pose){
        if(!entries.length)return;
        const mesh=new THREE.InstancedMesh(geometry,material,entries.length);mesh.castShadow=true;mesh.receiveShadow=true;staging.add(mesh);staging.userData.streetFurnitureMeshes.push(mesh);
        yield* populateInstanceBatches(mesh,entries,(entry,index)=>{const item=entry.item||entry,transform=pose(entry,item),p=worldToLegacy(item.x,item.z);dummy.position.set(p.x+(transform.dx||0),renderedTerrainHeight(p.x,p.z)+(transform.dy||0),p.z+(transform.dz||0));dummy.rotation.set(transform.rx||0,transform.yaw??item.yaw,transform.rz||0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix)});
      }
      const bins=byType.get('trash-bin')||[],hydrants=byType.get('hydrant')||[],benches=byType.get('bench')||[],benchPose=(_entry,item)=>({yaw:item.yaw+(item.side<0?Math.PI:0)});
      yield* addInstances(urbanBinBodyGeometry,urbanBinMaterial,bins,(_entry,item)=>({dy:.51,yaw:item.yaw}));
      yield* addInstances(urbanBinFootGeometry,urbanBinFootMaterial,bins,(_entry,item)=>({dy:.1,yaw:item.yaw}));
      yield* addInstances(urbanBinLidGeometry,urbanBinLidMaterial,bins,(_entry,item)=>({dy:.94,yaw:item.yaw}));
      yield* addInstances(urbanHydrantBodyGeometry,urbanHydrantMaterial,hydrants,(_entry,item)=>({dy:.39,yaw:item.yaw}));
      yield* addInstances(urbanHydrantCapGeometry,urbanHydrantCapMaterial,hydrants,(_entry,item)=>({dy:.81,yaw:item.yaw}));
      const outlets=hydrants.flatMap(item=>[-1,1].map(side=>({item,side})));
      yield* addInstances(urbanHydrantOutletGeometry,urbanHydrantOutletMaterial,outlets,(entry,item)=>({dx:entry.side*.17*Math.cos(item.yaw),dy:.43,dz:-entry.side*.17*Math.sin(item.yaw),yaw:item.yaw,rz:Math.PI/2}));
      yield* addInstances(urbanBenchWoodGeometry,urbanBenchWoodMaterial,benches,benchPose);
      yield* addInstances(urbanBenchFrameGeometry,urbanBenchFrameMaterial,benches,benchPose);
    }
    function disposeStagedStreetFurniture(staging){for(const mesh of [...staging.children]){staging.remove(mesh);mesh.dispose?.()}staging.userData.streetFurnitureMeshes=[]}
    function queueRegionalStreetFurnitureBuild(group,chunkKey){
      if(group.userData.streetFurnitureBuilt||group.userData.streetFurnitureBuildTarget==='full')return;
      const staging=new THREE.Group();staging.userData.streetFurnitureMeshes=[];
      const iterator=buildRegionalStreetFurnitureStage(staging,group.userData.chunkColumn,group.userData.chunkRow),jobKey=chunkKey+':street-furniture';
      regionalChunkBuildQueue.enqueue({key:jobKey,chunkKey,kind:'street-furniture',targetLod:'full',group,staging,iterator,commit:commitRegionalStreetFurnitureStage,dispose:()=>{disposeStagedStreetFurniture(staging);if(group.userData.streetFurnitureBuildTarget==='full')group.userData.streetFurnitureBuildTarget=null}});
      group.userData.streetFurnitureBuildTarget='full';
    }
    function commitRegionalStreetFurnitureStage(job){
      const {group,staging}=job;
      if(activeTerrainChunks.get(job.chunkKey)!==group||group.userData.lodLevel!=='full'||!group.userData.fullDetailRequested||group.userData.streetFurnitureBuildTarget!=='full'){disposeStagedStreetFurniture(staging);return}
      for(const mesh of group.userData.streetFurnitureMeshes||[]){group.remove(mesh);mesh.dispose?.()}
      group.userData.streetFurnitureMeshes=staging.userData.streetFurnitureMeshes||[];staging.userData.streetFurnitureMeshes=[];
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      group.userData.streetFurnitureBuilt=true;group.userData.streetFurnitureBuildTarget=null;
    }
    const roadGeometryBatchesByChunk=new Array(WORLD_GRID.columns*WORLD_GRID.rows);
    function regionalRoadBatchForChunk(column,row){const batches=roadGeometryBatchesByChunk[row*WORLD_GRID.columns+column];return hasRegionalRoadMeshStageData(batches)?batches:null}
    function disposeStagedRegionalRoadMeshes(staging){for(const mesh of [...staging.children])staging.remove(mesh);for(const geometry of staging.userData.roadTileGeometries||[])geometry.dispose();staging.userData.roadTileGeometries=[]}
    function queueRegionalRoadMeshBuild(group,column,row,batches=regionalRoadBatchForChunk(column,row)){
      const chunkKey=column+':'+row;group.userData.roadTileGeometries=[];
      if(!batches){group.userData.roadTilesBuilt=true;group.userData.roadTileBuildTarget=null;return}
      const staging=new THREE.Group();staging.userData.roadTileGeometries=[];
      const iterator=buildRegionalRoadMeshStage({staging,batches,THREE,materials:{road:regionalRoadTileMaterial,sidewalk:regionalSidewalkTileMaterial,westbrookWalk:regionalSidewalkTileMaterial,marking:regionalMarkTileMaterial,yellowMarking:regionalYellowMarkTileMaterial,island:regionalIslandTileMaterial},column,row});
      regionalChunkBuildQueue.enqueue({key:chunkKey+':road-tiles',chunkKey,kind:'road-tiles',group,staging,iterator,commit:commitRegionalRoadMeshStage,dispose:()=>{disposeStagedRegionalRoadMeshes(staging);if(group.userData.roadTileBuildTarget==='queued')group.userData.roadTileBuildTarget=null}});
      group.userData.roadTileBuildTarget='queued';
    }
    function commitRegionalRoadMeshStage(job){
      const {group,staging}=job;
      if(!isRegionalRoadTileBuildCurrent(job,{activeTerrainChunks,pendingTerrainChunks})){disposeStagedRegionalRoadMeshes(staging);if(group.userData.roadTileBuildTarget==='queued')group.userData.roadTileBuildTarget=null;return}
      group.userData.roadTileGeometries=staging.userData.roadTileGeometries||[];staging.userData.roadTileGeometries=[];
      for(const mesh of [...staging.children]){staging.remove(mesh);group.add(mesh)}
      group.userData.roadTilesBuilt=true;group.userData.roadTileBuildTarget=null;
    }
    function* buildWorldTerrainChunk(column,row,localX,localZ,group){
      const surface=yield* buildTerrainChunkSurface({
        sourcePositions:worldTerrainPositions,sourceColors:worldTerrainColors,landMask:worldTerrainLand,coreMask:worldTerrainCore,
        gridWidth:worldTerrainNX+1,column,row,cellsPerChunk:terrainCellsPerChunk,stepX:worldTerrainStepX,stepZ:worldTerrainStepZ,
        minX:WORLD_MANIFEST.envelope.minX,minZ:WORLD_MANIFEST.envelope.minZ,rowsPerBatch:1,
        boundaryPoint:(a,b)=>{
          const boundary=findLandSideBoundaryPoint({x:a.worldX,z:a.worldZ,inside:a.inside},{x:b.worldX,z:b.worldZ,inside:b.inside},(worldX,worldZ)=>isWorldLand(worldX,worldZ)&&!inLegacyCore(worldX,worldZ));
          const {t,x:worldX,z:worldZ}=boundary,land=isWorldLand(worldX,worldZ),local=worldToLegacy(worldX,worldZ),y=(land?legacyEdgeElevation(local.x,local.z,worldElevation(worldX,worldZ)):0)-worldTerrainSurfaceOffset;
          return {x:local.x,y,z:local.z,color:a.color.map((value,index)=>value+(b.color[index]-value)*t),u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t};
        },
      });
      const {positions,colors,uvs,indices}=surface,geometryData=indices.length?yield* buildTerrainChunkGeometryData(surface):null,worldCenter={x:WORLD_MANIFEST.envelope.minX+(column+.5)*WORLD_MANIFEST.chunkSize,z:WORLD_MANIFEST.envelope.minZ+(row+.5)*WORLD_MANIFEST.chunkSize},playerPosition=inBoat?playerBoat.position:inCar?car.position:inPlane?plane.position:avatar.group.position,playerWorld=legacyToWorld(playerPosition.x,playerPosition.z),initialDistance=distanceToExpandedChunkBounds(playerWorld.x,playerWorld.z,worldCenter.x,worldCenter.z,WORLD_MANIFEST.chunkSize/2,CHUNK_LOD_CONTENT_PADDING_METRES),initialLod=classifyChunkLodWithHysteresis(initialDistance),initialVisibleLod=initialLod,address=chunkAddress(worldCenter.x,worldCenter.z);
      group.userData.chunkId=address.id;group.userData.worldCenter=worldCenter;group.userData.lodLevel=initialLod;group.userData.chunkColumn=column;group.userData.chunkRow=row;
      if(indices.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(geometryData.positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(geometryData.colors,3));geometry.setAttribute('uv',new THREE.BufferAttribute(geometryData.uvs,2));geometry.setAttribute('normal',new THREE.BufferAttribute(geometryData.normals,3));geometry.setIndex(new THREE.BufferAttribute(geometryData.indices,1));const terrain=new THREE.Mesh(geometry,worldTerrainMaterial);terrain.receiveShadow=true;group.userData.terrainGeometry=geometry;group.add(terrain)}
      prepareRegionalBuildings(group,column,row,initialVisibleLod);
      if(initialVisibleLod==='full'){
        const initialFullBuildingStage=new THREE.Group();initialFullBuildingStage.userData.courtyardGardenBedCount=0;group.userData.initialFullBuildingStage=initialFullBuildingStage;
        yield* buildFullRegionalBuildings(initialFullBuildingStage,column,row);
        transferRegionalBuildingStage(group,initialFullBuildingStage);group.userData.initialFullBuildingStage=null;
      }
      addRegionalLandmarks(group,column,row);
      const chunkKey=column+':'+row;addRuralStopSigns(group,chunkKey);const courtyardPlans=regionalCourtyardsByChunk.get(chunkKey)||[],portYardDetails=portYardDetailsByChunk.get(chunkKey)||[],shrubs=shrubsByChunk.get(chunkKey)||[],flowers=flowersByChunk.get(chunkKey)||[],streetFurniture=urbanStreetFurnitureByChunk.get(chunkKey)||[],trees=treesByChunk.get(chunkKey)||[];
      group.userData.urbanCourtyardCount=courtyardPlans.length;group.userData.courtyardGardenBedCount=courtyardPlans.reduce((count,park)=>count+park.beds.length,0);
      group.userData.gardenBedCount=(group.userData.buildingGardenBedCount||0)+group.userData.courtyardGardenBedCount;
      group.userData.portYardDetailCount=portYardDetails.length;group.userData.portYardStackCount=portYardDetails.filter(item=>item.kind==='containerStack').length;
      group.userData.shrubCount=groundCoverPlantCount(shrubs);group.userData.flowerCount=groundCoverPlantCount(flowers);group.userData.streetFurnitureCount=streetFurniture.length;
      group.userData.courtyardGeometries=[];group.userData.courtyardDetailMeshes=[];group.userData.portYardDetailMeshes=[];group.userData.plantMeshes=[];group.userData.streetFurnitureMeshes=[];group.userData.fullDetailRequested=false;group.userData.initialTreeLodWarmupTarget=initialLod==='full'&&trees.length?'simplified':null;
       addRegionalForestLogs(group,column,row);
       yield* addRegionalFarmFields(group,column,row);
      addRegionalTrees(group,column,row);
      const deferredDetailCount=courtyardPlans.length+portYardDetails.length+shrubs.length+flowers.length+streetFurniture.length+trees.length,roadBatch=regionalRoadBatchForChunk(column,row),retainedContentCount=worldChunkRetainedContentCount({renderedChildCount:group.children.length,deferredDetailCount,regionalParcelCount:group.userData.regionalParcelCount,hasRoadData:Boolean(roadBatch)});
      if(!shouldRetainWorldChunk(indices.length,retainedContentCount)){group.userData.terrainActivationRetained=false;return}
      queueRegionalRoadMeshBuild(group,column,row,roadBatch);if(initialVisibleLod!=='full')queueRegionalBuildingProxyBuild(group,initialVisibleLod);applyChunkLodVisibility(group,initialVisibleLod);group.userData.terrainActivationRetained=true;
    }
    function disposePendingWorldTerrainChunk(key,group){
      if(pendingTerrainChunks.get(key)===group)pendingTerrainChunks.delete(key);
      for(const suffix of [':tree-lod',':road-tiles',':building-proxy',':port-yard',':courtyard',':shrubs',':flowers',':street-furniture'])regionalChunkBuildQueue.cancel(key+suffix);
      if(group.userData.initialFullBuildingStage){const staging=group.userData.initialFullBuildingStage;staging.userData.buildingTierChildren=[...staging.children];disposeRegionalBuildingTier(staging);group.userData.initialFullBuildingStage=null}
      scene.remove(group);disposeRegionalBuildingTier(group);group.userData.terrainGeometry?.dispose();
       for(const geometry of group.userData.roadTileGeometries||[])geometry.dispose();for(const geometry of group.userData.courtyardGeometries||[])geometry.dispose();for(const geometry of group.userData.farmFieldGeometries||[])geometry.dispose();
      group.traverse(child=>{if(child.isInstancedMesh)child.dispose?.()});
    }
    function commitWorldTerrainChunkActivation(job){
      const {group,chunkKey}=job;
      if(pendingTerrainChunks.get(chunkKey)!==group){disposePendingWorldTerrainChunk(chunkKey,group);return}
      pendingTerrainChunks.delete(chunkKey);totalChunkBuilds+=1;
      if(!group.userData.terrainActivationRetained){knownEmptyTerrainChunkKeys.add(chunkKey);disposePendingWorldTerrainChunk(chunkKey,group);return}
      group.userData.terrainActivationRetained=false;scene.add(group);activeTerrainChunks.set(chunkKey,group);
      retryMissingTreeLodBuilds([group],(chunk,lod)=>chunk.userData.setTreeLod?.(lod));
    }
    function queueWorldTerrainChunkActivation(column,row,localX,localZ){
      const key=column+':'+row;if(activeTerrainChunks.has(key)||knownEmptyTerrainChunkKeys.has(key)||pendingTerrainChunks.has(key))return false;
      const group=new THREE.Group(),iterator=buildWorldTerrainChunk(column,row,localX,localZ,group);
      pendingTerrainChunks.set(key,group);
      regionalChunkBuildQueue.enqueue({key:key+':terrain-activation',chunkKey:key,kind:'terrain-activation',group,iterator,commit:commitWorldTerrainChunkActivation,dispose:()=>disposePendingWorldTerrainChunk(key,group)},{priority:true});
      return true;
    }
    function buildWorldTerrainChunkNow(column,row,localX,localZ){
      const key=column+':'+row;
      if(activeTerrainChunks.has(key))return activeTerrainChunks.get(key);
      if(knownEmptyTerrainChunkKeys.has(key))return null;
      if(pendingTerrainChunks.has(key))regionalChunkBuildQueue.cancel(key+':terrain-activation');
      const group=new THREE.Group(),iterator=buildWorldTerrainChunk(column,row,localX,localZ,group),job={key:key+':terrain-activation',chunkKey:key,kind:'terrain-activation',group},startedAt=performance.now();
      pendingTerrainChunks.set(key,group);
      try{let result;do{result=iterator.next()}while(!result.done)}catch(error){disposePendingWorldTerrainChunk(key,group);throw error}
      job.terrainBuildWorkMs=performance.now()-startedAt;commitWorldTerrainChunkActivation(job);
      lastChunkBuildMs=job.terrainBuildWorkMs;maxChunkBuildMs=Math.max(maxChunkBuildMs,lastChunkBuildMs);lastChunkBuildsPerFrame+=1;
      return activeTerrainChunks.get(key)||null;
    }
    function disposeWorldTerrainChunk(key,group){chunkLodTransitionQueue.cancel(key);regionalChunkBuildQueue.cancel(key);regionalChunkBuildQueue.cancel(key+':terrain-activation');regionalChunkBuildQueue.cancel(key+':tree-lod');regionalChunkBuildQueue.cancel(key+':road-tiles');regionalChunkBuildQueue.cancel(key+':building-proxy');regionalChunkBuildQueue.cancel(key+':port-yard');regionalChunkBuildQueue.cancel(key+':courtyard');regionalChunkBuildQueue.cancel(key+':shrubs');regionalChunkBuildQueue.cancel(key+':flowers');regionalChunkBuildQueue.cancel(key+':street-furniture');scene.remove(group);disposeRegionalBuildingTier(group);group.userData.terrainGeometry?.dispose();group.userData.artDecoFacadeGeometry?.dispose();group.userData.storefrontSignGeometry?.dispose();group.userData.entryPathGeometry?.dispose();group.userData.entryPathDetailGeometry?.dispose();for(const geometry of group.userData.roadTileGeometries||[])geometry.dispose();for(const geometry of group.userData.courtyardGeometries||[])geometry.dispose();for(const geometry of group.userData.farmFieldGeometries||[])geometry.dispose();group.traverse(child=>{if(child.isInstancedMesh)child.dispose?.()});activeTerrainChunks.delete(key)}
    function updateWorldTerrainChunks(localX,localZ){
      const world=legacyToWorld(localX,localZ),center=chunkAddress(world.x,world.z);if(!center)return;lastPlayerTerrainChunkKey=center.column+String.fromCharCode(58)+center.row;
      lastChunkBuildsPerFrame=0;lastTerrainActivationsQueuedPerFrame=0;
      const mode=inPlane?'flight':inCar||inBoat?'vehicle':'ground',speed=Math.abs(inPlane?planeSpeed:inBoat?boatSpeed:inCar?carSpeed:walkSpeed),altitude=inPlane?Math.max(0,plane.position.y):0;
      currentStreamingRadii=limitTitleScreenChunkActivation(chooseStreamingRadii({mode,quality:qualityMode,speed,altitude,previous:currentStreamingRadii}),{started});
      const vehicleHeading=inCar?car.rotation.y:inPlane?plane.rotation.y:playerBoat.rotation.y,vehicleTravelSign=(inCar||inBoat)&&Math.sign(inCar?carSpeed:boatSpeed)<0?-1:1,streamDirection=inCar||inPlane||inBoat?{x:-Math.sin(vehicleHeading)*vehicleTravelSign,z:Math.cos(vehicleHeading)*vehicleTravelSign}:{x:Math.sin(cameraYaw),z:-Math.cos(cameraYaw)},cameraViewSector=Math.round(Math.atan2(streamDirection.x,streamDirection.z)/(Math.PI/4)),viewPriorityDistance=Math.min(currentStreamingRadii.activeRadius,500+speed*14),planKey=`${center.column}:${center.row}:${mode}:${qualityMode}:${started?'started':'title'}:${currentStreamingRadii.activeRadius}:${currentStreamingRadii.retentionRadius}:${cameraViewSector}`;
      if(planKey!==lastTerrainChunkPlanKey){
        lastTerrainChunkPlanKey=planKey;
        const plan=planWorldChunkActivation({centerColumn:center.column,centerRow:center.row,gridColumns:WORLD_GRID.columns,gridRows:WORLD_GRID.rows,chunkSize:WORLD_MANIFEST.chunkSize,activeRadius:currentStreamingRadii.activeRadius,retentionRadius:currentStreamingRadii.retentionRadius,loadedKeys:[...activeTerrainChunks.keys(),...knownEmptyTerrainChunkKeys,...pendingTerrainChunks.keys()],viewDirection:streamDirection,viewPriorityDistance,viewHalfAngleRadians:Math.PI/4});
        pendingTerrainChunkKeys=plan.activateKeys;
        for(const key of plan.unloadKeys){const group=activeTerrainChunks.get(key);if(group)disposeWorldTerrainChunk(key,group);else if(pendingTerrainChunks.has(key))regionalChunkBuildQueue.cancel(key+':terrain-activation')}
      }
      const centerKey=`${center.column}:${center.row}`,activationLimit=chooseTerrainActivationConcurrency({playerChunkReady:activeTerrainChunks.has(centerKey)||knownEmptyTerrainChunkKeys.has(centerKey),maxConcurrent:MAX_PENDING_TERRAIN_ACTIVATION_JOBS});
      const frameStart=performance.now();let builds=0;
      while(pendingTerrainChunkKeys.length){
        // Finish the nearest queued chunk before spreading the same budget
        // across dozens of distant chunks; this makes the player's own road,
        // terrain and building frontage appear first without dropping work.
        if(pendingTerrainChunks.size>=activationLimit)break;
        if(builds>=MAX_TERRAIN_CHUNK_BUILDS_PER_FRAME)break;
        if(builds>0&&performance.now()-frameStart>=TERRAIN_CHUNK_BUILD_BUDGET_MS)break;
        const key=pendingTerrainChunkKeys.shift(),[column,row]=key.split(':').map(Number);if(activeTerrainChunks.has(key)||knownEmptyTerrainChunkKeys.has(key)||pendingTerrainChunks.has(key))continue;
        if(queueWorldTerrainChunkActivation(column,row,localX,localZ))builds+=1;
      }
      lastTerrainActivationsQueuedPerFrame=builds;updateTreeVisibility(localX,localZ);
    }
    const expandedWaterTexture=cityTexture(waterTextureUrl,180,180);const expandedWater=new THREE.Mesh(new THREE.PlaneGeometry(12000,12000),new THREE.MeshStandardMaterial({color:'#6da6a4',map:expandedWaterTexture,roughness:.42,metalness:.03,side:THREE.DoubleSide}));expandedWater.rotation.x=-Math.PI/2;expandedWater.position.set(-1000,-.48,1300);expandedWater.receiveShadow=false;scene.add(expandedWater);
    const STREETLIGHT_INDEX_CELL_METRES=128,regionalRoadPositions=[],regionalRoadIndices=[],regionalMarkPositions=[],regionalMarkIndices=[],regionalYellowMarkPositions=[],regionalYellowMarkIndices=[],regionalIslandPositions=[],regionalIslandIndices=[],regionalSidewalkPositions=[],regionalSidewalkIndices=[],westbrookWalkPositions=[],westbrookWalkIndices=[],regionalSidewalkSupportCellSize=32,regionalSidewalkSupportQuadsByCell=new Map(),streetlights=[],streetlightsByCell=new Map(),nearRoadJunction=createJunctionClearance(ROAD_EDGES);
    let clipSidewalk=createRoadPavingClipper(ROAD_EDGES);
    function appendSidewalk(positions,indices,a,b,c,d){
      // Clip in graph coordinates before building both the render batch
      // and the matching walking support. Keep original uncut vertices.
      const tile=[a,b,c,d].map(([x,,z])=>{
        const world=legacyToWorld(x,z);
        return [world.x,world.z];
      });
      for(const piece of clipSidewalk([tile])){
        if(piece===tile) appendRoadQuad(positions,indices,a,b,c,d);
        else appendRoadQuad(positions,indices,...piece.map(([wx,wz])=>{
          const {x,z}=worldToLegacy(wx,wz);
          return [x,renderedTerrainHeight(x,z)+REGIONAL_SIDEWALK_LIFT,z];
        }));
      }
    }
    const roadTileOrigin=WORLD_MANIFEST.legacyOrigin,roadTileMinX=WORLD_MANIFEST.envelope.minX,roadTileMinZ=WORLD_MANIFEST.envelope.minZ,roadTileMaxX=WORLD_MANIFEST.envelope.maxX,roadTileMaxZ=WORLD_MANIFEST.envelope.maxZ,roadTileSize=WORLD_GRID.chunkSize;let cachedRoadBatchIndex=-1,cachedRoadBatchBucket=null;const appendRoadQuad=(positions,indices,a,b,c,d)=>{const kind=positions===regionalRoadPositions?'road':positions===regionalSidewalkPositions?'sidewalk':positions===westbrookWalkPositions?'westbrookWalk':positions===regionalMarkPositions?'marking':positions===regionalYellowMarkPositions?'yellowMarking':positions===regionalIslandPositions?'island':null;if(!kind)return;const localX=(a[0]+b[0]+c[0]+d[0])*.25,localZ=(a[2]+b[2]+c[2]+d[2])*.25,worldX=roadTileOrigin.worldX+localX-roadTileOrigin.localX,worldZ=roadTileOrigin.worldZ+(roadTileOrigin.reflectZ?-(localZ-roadTileOrigin.localZ):localZ-roadTileOrigin.localZ);if(worldX<roadTileMinX||worldX>roadTileMaxX||worldZ<roadTileMinZ||worldZ>roadTileMaxZ)return;const column=Math.min(WORLD_GRID.columns-1,Math.floor((worldX-roadTileMinX)/roadTileSize)),row=Math.min(WORLD_GRID.rows-1,Math.floor((worldZ-roadTileMinZ)/roadTileSize)),bucketIndex=row*WORLD_GRID.columns+column;let bucket;if(bucketIndex===cachedRoadBatchIndex)bucket=cachedRoadBatchBucket;else{bucket=roadGeometryBatchesByChunk[bucketIndex];if(!bucket){bucket={};roadGeometryBatchesByChunk[bucketIndex]=bucket}cachedRoadBatchIndex=bucketIndex;cachedRoadBatchBucket=bucket}const positionKey=kind+'Positions',indexKey=kind+'Indices',tilePositions=bucket[positionKey]||(bucket[positionKey]=[]),tileIndices=bucket[indexKey]||(bucket[indexKey]=[]);if(kind==='sidewalk'||kind==='westbrookWalk'){const quad=[[a[0],a[2]],[b[0],b[2]],[c[0],c[2]],[d[0],d[2]]],minCellX=Math.floor(Math.min(...quad.map(point=>point[0]))/regionalSidewalkSupportCellSize),maxCellX=Math.floor(Math.max(...quad.map(point=>point[0]))/regionalSidewalkSupportCellSize),minCellZ=Math.floor(Math.min(...quad.map(point=>point[1]))/regionalSidewalkSupportCellSize),maxCellZ=Math.floor(Math.max(...quad.map(point=>point[1]))/regionalSidewalkSupportCellSize);for(let cellZ=minCellZ;cellZ<=maxCellZ;cellZ++)for(let cellX=minCellX;cellX<=maxCellX;cellX++){const key=cellX+':'+cellZ,quads=regionalSidewalkSupportQuadsByCell.get(key)||[];quads.push(quad);regionalSidewalkSupportQuadsByCell.set(key,quads)}}
      const quad=[a,b,c,d], marking=kind==='marking'||kind==='yellowMarking';
      const pieces=(kind==='road'||marking) && splitBoardwalkQuad(quad);
      for(const poly of pieces || [quad]){
        const start=tilePositions.length/3;
        for(const [x,y,z] of poly){
          const height=kind==='road'?regionalRoadSurfaceHeight(x,z,y-ROAD_SURFACE_LIFT)
            :marking?regionalRoadMarkingHeight(x,z,y-ROAD_MARKING_LIFT):y;
          tilePositions.push(x,height,z);
        }
        for(let i=2;i<poly.length;i++)tileIndices.push(start,start+i-1,start+i);
      }
    };const streetlightSites=generateSidewalkStreetlights(ROAD_EDGES,{roadHalfWidth,isLand:isWorldLand,nearJunction:nearRoadJunction,isClear:(x,z)=>{const p=worldToLegacy(x,z),blocked=nearbyBuildingBounds(p.x,p.z).some(q=>Math.abs(p.x-q.x)<q.w/2+1.5&&Math.abs(p.z-q.z)<q.d/2+1.5);return !blocked&&roadsideClear(x,z,.2)&&bridgeSiteClearance(x,z,.15)&&isClearOfStreetlightTrees(existingTreeGrid,x,z,streetlightTreeClearanceQuery)}});for(const site of streetlightSites){const p=worldToLegacy(site.x,site.z),light={x:p.x,z:p.z,y:terrainHeight(p.x,p.z),inX:-site.normalX*site.side,inZ:site.normalZ*site.side,angle:Math.atan2(-site.normalZ*site.side,-site.normalX*site.side),edgeId:site.edgeId};streetlights.push(light);const lightCellKey=Math.floor(p.x/STREETLIGHT_INDEX_CELL_METRES)+':'+Math.floor(p.z/STREETLIGHT_INDEX_CELL_METRES),lightCell=streetlightsByCell.get(lightCellKey)||[];lightCell.push(light);streetlightsByCell.set(lightCellKey,lightCell);const chunk=chunkAddress(site.x,site.z);if(chunk){const bound={id:'streetlight-'+site.id,x:p.x,z:p.z,w:.3,d:.3,h:5.5,y:light.y};regionalTreeCollisionIndex.add(bound,legacyToWorld(p.x,p.z))}}
    const urbanStreetFurniture=generateUrbanStreetFurniture(ROAD_EDGES,{roadHalfWidth,isLand:isWorldLand,nearJunction:nearRoadJunction,isClear:(x,z,type)=>{const p=worldToLegacy(x,z),clearance=type==='bench'?1.5:.55;if(nearbyBuildingBounds(p.x,p.z).some(building=>Math.abs(p.x-building.x)<building.w/2+clearance&&Math.abs(p.z-building.z)<building.d/2+clearance))return false;return !nearbyTreeBounds(p.x,p.z).some(tree=>Math.hypot(p.x-tree.x,p.z-tree.z)<Math.max(tree.w,tree.d)*.5+clearance)}}),urbanStreetFurnitureByChunk=new Map();for(const item of urbanStreetFurniture){const address=chunkAddress(item.x,item.z);if(!address)continue;const key=`${address.column}:${address.row}`,bucket=urbanStreetFurnitureByChunk.get(key)||[];bucket.push(item);urbanStreetFurnitureByChunk.set(key,bucket);}const bridgeRoads=ROAD_EDGES.filter(edge=>edge.bridge),groundRoads=ROAD_EDGES.filter(edge=>!edge.bridge),bridgeDeckSampler=createBridgeDeckSurfaceSampler(bridgeRoads,worldElevation,{directionAlignment:.25,groundRoads});let currentCarBridgeEdgeId=null,currentFootBridgeEdgeId=null,footTravelWorldX=0,footTravelWorldZ=0;
    const deckLimits=new Map(bridgeRoads.map(edge=>[edge.id,roadHalfWidth(edge)+2.8]));
    function carDeckAt(world,yaw,previousBridgeId=currentCarBridgeEdgeId){
      const direction=carTravelDirectionInWorldFromYaw(yaw);
      const sample=bridgeDeckSampler(world.x,world.z,direction,2.8,null);
      if(!previousBridgeId||sample?.edgeId===previousBridgeId)return sample;
      const limit=deckLimits.get(previousBridgeId);
      if(limit===undefined)return sample;
      const prior=bridgeDeckSampler.forEdge(previousBridgeId,world.x,world.z,direction,limit);
      if(!prior)return sample;
      const id=selectBridgeSurfaceLatch({
        sampledBridgeId:sample?.edgeId??null,previousBridgeId,
        distanceToPreviousBridgeM:prior.distance,retentionDistanceM:limit,
        sampledBridgeHeightM:sample?.y,previousBridgeHeightM:prior.y,
        sampledBridgeAlignment:sample?.alignment,previousBridgeAlignment:prior.alignment,
      });
      return id===previousBridgeId?prior:sample;
    }
    function vehicleSurfaceHeight(x,z,yaw,previous=currentCarBridgeEdgeId){
      return carDeckAt(legacyToWorld(x,z),yaw,previous)?.y??regionalRoadSurfaceHeight(x,z,terrainHeight(x,z));
    }
    function updateCarSurfacePose(dt){
      const world=legacyToWorld(car.position.x,car.position.z);
      currentCarBridgeEdgeId=carDeckAt(world,car.rotation.y)?.edgeId??null;
      function tireHeight(x,z){
        const point=legacyToWorld(x,z);
        const deck=currentCarBridgeEdgeId&&bridgeDeckSampler.forEdge(currentCarBridgeEdgeId,point.x,point.z,null,deckLimits.get(currentCarBridgeEdgeId));
        return deck?.y??regionalRoadSurfaceHeight(x,z,terrainHeight(x,z));
      }
      const pose=sampleVehicleSurfacePose({x:car.position.x,z:car.position.z,yaw:car.rotation.y,wheelbase:activeVehicleClass.wheelbase,track:2*activeVehicleClass.widthScale,sampleHeight:tireHeight});
      if(!pose)return;car.position.y=pose.y;car.rotation.x=THREE.MathUtils.damp(car.rotation.x,pose.pitch,10,dt);car.rotation.z=THREE.MathUtils.damp(car.rotation.z,pose.roll,10,dt);
    }function hasRegionalSidewalkSurfaceAt(localX,localZ){const cellX=Math.floor(localX/regionalSidewalkSupportCellSize),cellZ=Math.floor(localZ/regionalSidewalkSupportCellSize);for(const quad of regionalSidewalkSupportQuadsByCell.get(cellX+':'+cellZ)||[])if(pointInRoadSurfaceQuad(localX,localZ,quad))return true;return false}function onFootSurfacePoseAt(x,z){
      const world=legacyToWorld(x,z),travelLength=Math.hypot(footTravelWorldX,footTravelWorldZ),travelDirection=travelLength>1e-4?{x:footTravelWorldX/travelLength,z:footTravelWorldZ/travelLength}:null;
      const bridgeDeck=currentFootBridgeEdgeId||travelDirection?bridgeDeckSampler(world.x,world.z,travelDirection,.45,currentFootBridgeEdgeId):null;
      const terrainY=terrainHeight(x,z),walkableY=regionalWalkableSurfaceHeight(x,z,terrainY,{onRoad:isWorldRoad(world.x,world.z),onSidewalk:hasRegionalSidewalkSurfaceAt(x,z)});const support=resolveOnFootSurfacePose({terrainY:houseSteps.height(x,z,walkableY),bridgeDeck,currentBridgeEdgeId:currentFootBridgeEdgeId});
      currentFootBridgeEdgeId=support.bridgeEdgeId;
      return support;
    }for(const edge of ROAD_EDGES){const pts=[];for(let j=1;j<edge.points.length;j++){const a=edge.points[j-1],b=edge.points[j],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4));for(let k=0;k<steps;k++)pts.push([a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps])}pts.push(edge.points[edge.points.length-1]);const halfWidth=roadHalfWidth(edge),roadSamples=[],roadRows=[],lateralOffsets=roadSurfaceOffsets(halfWidth,3);for(let i=0;i<pts.length;i++){const [x,z]=pts[i],prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],length=Math.hypot(dx,dz)||1,nx=-dz/length,nz=dx/length;roadSamples.push({x,z,nx,nz})}for(const p of roadSamples){const worldY=edge.bridge?bridgeDeckHeightAtPoint(edge,p.x,p.z,worldElevation):worldElevation(p.x,p.z)+.24,row=[];for(const offset of lateralOffsets){const local=worldToLegacy(p.x+p.nx*offset,p.z+p.nz*offset);row.push([local.x,edge.bridge?worldY:renderedTerrainHeight(local.x,local.z)+ROAD_SURFACE_LIFT,local.z])}roadRows.push(row)}for(let i=1;i<roadSamples.length;i++){for(let j=1;j<roadRows[i].length;j++)appendRoadQuad(regionalRoadPositions,regionalRoadIndices,roadRows[i-1][j-1],roadRows[i-1][j],roadRows[i][j],roadRows[i][j-1]);const a=roadSamples[i-1],b=roadSamples[i];if(edge.sidewalk&&!edge.bridge){for(const side of [-1,1]){const sidewalkCorner=(p,offset)=>{const wx=p.x+p.nx*offset*side,wz=p.z+p.nz*offset*side;if(!isWorldLand(wx,wz))return null;const q=worldToLegacy(wx,wz);return[q.x,renderedTerrainHeight(q.x,q.z)+REGIONAL_SIDEWALK_LIFT,q.z]};const innerA=sidewalkCorner(a,halfWidth+.15),outerA=sidewalkCorner(a,halfWidth+2.15),outerB=sidewalkCorner(b,halfWidth+2.15),innerB=sidewalkCorner(b,halfWidth+.15);if(innerA&&outerA&&outerB&&innerB)appendSidewalk(regionalSidewalkPositions,regionalSidewalkIndices,innerA,outerA,outerB,innerB)}}if(edge.id.startsWith('local-westbrook-')){for(const side of [-1,1]){const walkPoint=(p,offset)=>{const q=worldToLegacy(p.x+p.nx*offset*side,p.z+p.nz*offset*side);return [q.x,renderedTerrainHeight(q.x,q.z)+REGIONAL_SIDEWALK_LIFT,q.z]};appendSidewalk(westbrookWalkPositions,westbrookWalkIndices,walkPoint(a,halfWidth+.15),walkPoint(a,halfWidth+2.15),walkPoint(b,halfWidth+2.15),walkPoint(b,halfWidth+.15))}}const dist=Math.hypot(b.x-a.x,b.z-a.z),count=i%4===1?1:0,dx=(b.x-a.x)/(dist||1),dz=(b.z-a.z)/(dist||1);for(let k=0;k<count;k+=2){const start=k*28+1,end=Math.min(dist,start+6);if(end>dist)continue;const cx=a.x+dx*(start+end)/2,cz=a.z+dz*(start+end)/2,nx=-dz*.13,nz=dx*.13,markingGround=worldToLegacy(cx,cz),wy=edge.bridge?bridgeDeckHeightAtPoint(edge,cx,cz,worldElevation)+BRIDGE_MARKING_LIFT:renderedTerrainHeight(markingGround.x,markingGround.z)+ROAD_MARKING_LIFT,p1=worldToLegacy(cx+dx*(end-start)/2+nx,cz+dz*(end-start)/2+nz),p2=worldToLegacy(cx-dx*(end-start)/2+nx,cz-dz*(end-start)/2+nz),p3=worldToLegacy(cx-dx*(end-start)/2-nx,cz-dz*(end-start)/2-nz),p4=worldToLegacy(cx+dx*(end-start)/2-nx,cz+dz*(end-start)/2-nz);if(edge.sidewalk||edge.id.startsWith('local-westbrook-')||nearRoadJunction(edge,cx,cz))continue;appendRoadQuad(regionalMarkPositions,regionalMarkIndices,[p1.x,wy,p1.z],[p2.x,wy,p2.z],[p3.x,wy,p3.z],[p4.x,wy,p4.z])}}}
    const roadJunctionPavementPatches=createRoadJunctionPavementPatches(ROAD_EDGES,{roadHalfWidth});for(const patch of roadJunctionPavementPatches){const center=worldToLegacy(...patch.center),lift=ROAD_SURFACE_LIFT+.006,centerVertex=[center.x,renderedTerrainHeight(center.x,center.z)+lift,center.z],corners=patch.corners.map(([x,z])=>{const p=worldToLegacy(x,z);return[p.x,renderedTerrainHeight(p.x,p.z)+lift,p.z]});for(let index=0;index<corners.length;index++){const a=corners[index],b=corners[(index+1)%corners.length];appendRoadQuad(regionalRoadPositions,regionalRoadIndices,centerVertex,a,b,b)}}
    const cityCornerAprons=createIntersectionAprons(ROAD_EDGES,{includeRoad:()=>true,includeCorner:(first,second)=>first.hasSidewalk||second.hasSidewalk,roadHalfWidth,sidewalkWidth:3.5,isLand:isWorldLand}),westbrookCornerAprons=createIntersectionAprons(ROAD_EDGES,{includeRoad:edge=>edge.id.startsWith('local-westbrook-'),roadHalfWidth,isLand:isWorldLand});
    for(const [aprons,positions,indices] of [[cityCornerAprons,regionalSidewalkPositions,regionalSidewalkIndices],[westbrookCornerAprons,westbrookWalkPositions,westbrookWalkIndices]])for(const apron of aprons){const quad=apron.corners.map(([x,z])=>{const p=worldToLegacy(x,z);return[p.x,renderedTerrainHeight(p.x,p.z)+REGIONAL_SIDEWALK_LIFT,p.z]});appendSidewalk(positions,indices,...quad)}
    clipSidewalk=null;
    const cornerCurbSegments=[...cityCornerAprons,...westbrookCornerAprons].flatMap(apron=>[[apron.corners[0],apron.corners[1]],[apron.corners[0],apron.corners[3]]]),cornerCurbMaterial=mat('#c9c1ae');
    for(const [chunkId,segments] of worldInstanceBuckets(cornerCurbSegments,([a,b])=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2}))){const cornerCurbs=new THREE.InstancedMesh(box,cornerCurbMaterial,segments.length),curbDummy=new THREE.Object3D();for(let index=0;index<segments.length;index++){const [a,b]=segments[index],pa=worldToLegacy(...a),pb=worldToLegacy(...b),cx=(pa.x+pb.x)/2,cz=(pa.z+pb.z)/2;curbDummy.position.set(cx,renderedTerrainHeight(cx,cz)+ROAD_SURFACE_LIFT+.06,cz);curbDummy.rotation.set(0,Math.atan2(-(pb.z-pa.z),pb.x-pa.x),0);curbDummy.scale.set(Math.hypot(pb.x-pa.x,pb.z-pa.z),.12,.15);curbDummy.updateMatrix();cornerCurbs.setMatrixAt(index,curbDummy.matrix)}cornerCurbs.instanceMatrix.needsUpdate=true;cornerCurbs.computeBoundingSphere();cornerCurbs.castShadow=cornerCurbs.receiveShadow=true;registerWorldFrustumMesh(cornerCurbs,'road corner curbs',chunkId)}
    // Keep the four pooled point-light shader slots stable; unused slots remain at zero intensity.
    const streetLampMaterial=new THREE.MeshStandardMaterial({color:'#ded7be',emissive:'#f1dca9',emissiveIntensity:.12,roughness:.7}),streetLightPool=Array.from({length:4},()=>{const light=new THREE.PointLight('#ffd79a',0,24,2);light.visible=true;scene.add(light);return light});let streetLightRefresh=-Infinity;
    if(streetlights.length){
      const poleGeometry=new THREE.CylinderGeometry(.075,.12,5.5,8),armGeometry=new THREE.BoxGeometry(1.1,.1,.1),lampGeometry=new THREE.BoxGeometry(.34,.12,.28),poleMaterial=mat('#77786d'),armMaterial=mat('#77786d');
      for(const [chunkId,lights] of worldInstanceBuckets(streetlights,light=>legacyToWorld(light.x,light.z))){
        const poleMesh=new THREE.InstancedMesh(poleGeometry,poleMaterial,lights.length),armMesh=new THREE.InstancedMesh(armGeometry,armMaterial,lights.length),lampMesh=new THREE.InstancedMesh(lampGeometry,streetLampMaterial,lights.length),dummy=new THREE.Object3D();
        for(let i=0;i<lights.length;i++){const light=lights[i];dummy.position.set(light.x,light.y+2.75,light.z);dummy.rotation.set(0,0,0);dummy.updateMatrix();poleMesh.setMatrixAt(i,dummy.matrix);dummy.position.set(light.x+light.inX*.55,light.y+5.45,light.z+light.inZ*.55);dummy.rotation.set(0,light.angle,0);dummy.updateMatrix();armMesh.setMatrixAt(i,dummy.matrix);dummy.position.set(light.x+light.inX*1.05,light.y+5.39,light.z+light.inZ*1.05);dummy.updateMatrix();lampMesh.setMatrixAt(i,dummy.matrix)}
        for(const [mesh,category] of [[poleMesh,'streetlight poles'],[armMesh,'streetlight arms'],[lampMesh,'streetlight lamps']]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();registerWorldFrustumMesh(mesh,category,chunkId)}
      }
    }
    function addPlanarUvs(geometry,positions,tileSize){const uvs=[];for(let i=0;i<positions.length;i+=3)uvs.push(positions[i]/tileSize,positions[i+2]/tileSize);geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))}const regionalRoadTileMaterial=new THREE.MeshStandardMaterial({color:'#3c4543',map:regionalRoadTexture,bumpMap:regionalRoadTexture,bumpScale:.025,roughness:.96,side:THREE.DoubleSide}),regionalSidewalkTileMaterial=new THREE.MeshStandardMaterial({color:'#b1aa98',map:sidewalkTexture,bumpMap:sidewalkTexture,bumpScale:.04,roughness:.96,side:THREE.DoubleSide}),regionalMarkTileMaterial=new THREE.MeshBasicMaterial({color:'#c9c4a8',side:THREE.DoubleSide}),regionalYellowMarkTileMaterial=new THREE.MeshBasicMaterial({color:'#e6c354',side:THREE.DoubleSide}),regionalIslandTileMaterial=new THREE.MeshStandardMaterial({color:'#718163',roughness:.95,side:THREE.DoubleSide});
      roadSurfaces.push(regionalRoadTileMaterial,regionalIslandTileMaterial);
    const crosswalksByRoadPrefix=createCrosswalksForPrefixes(ROAD_EDGES,['local-westbrook-','local-downtown-','local-neon-mile-','local-port-azure-']),westbrookCrosswalks=crosswalksByRoadPrefix.get('local-westbrook-'),cityCrosswalks=['downtown','neon-mile','port-azure'].flatMap(region=>crosswalksByRoadPrefix.get(`local-${region}-`));
    for(const crossing of [...westbrookCrosswalks,...cityCrosswalks]){const nx=-crossing.dz,nz=crossing.dx;const crossingRoad=ROAD_EDGES.find(edge=>edge.id===crossing.roadId);for(const across of crosswalkStripeOffsets(roadHalfWidth(crossingRoad))){const corner=(along,side)=>{const p=worldToLegacy(crossing.x+crossing.dx*along+nx*(across+side),crossing.z+crossing.dz*along+nz*(across+side));return [p.x,terrainHeight(p.x,p.z)+.125,p.z]};appendRoadQuad(regionalMarkPositions,regionalMarkIndices,corner(-1.35,-.27),corner(1.35,-.27),corner(1.35,.27),corner(-1.35,.27))}const stopBar=(direction)=>{const centerX=crossing.x+crossing.dx*direction*2.1,centerZ=crossing.z+crossing.dz*direction*2.1,point=(along,across)=>{const p=worldToLegacy(centerX+crossing.dx*along+nx*across,centerZ+crossing.dz*along+nz*across);return[p.x,terrainHeight(p.x,p.z)+.125,p.z]};appendRoadQuad(regionalMarkPositions,regionalMarkIndices,point(-.12,-roadHalfWidth(crossingRoad)),point(.12,-roadHalfWidth(crossingRoad)),point(.12,roadHalfWidth(crossingRoad)),point(-.12,roadHalfWidth(crossingRoad)))};stopBar(-1);stopBar(1)}
    for(const mark of createUrbanLaneMarkings(ROAD_EDGES,{roadHalfWidth,nearJunction:nearRoadJunction})){const target=mark.kind==='yellow'?[regionalYellowMarkPositions,regionalYellowMarkIndices]:[regionalMarkPositions,regionalMarkIndices],points=mark.points.map(([x,z])=>{const p=worldToLegacy(x,z);return[p.x,renderedTerrainHeight(p.x,p.z)+ROAD_MARKING_LIFT,p.z]});appendRoadQuad(target[0],target[1],points[0],points[1],points[2],points[3])}
    {
      const center=worldToLegacy(...SAN_AMARO_ROUNDABOUT_CENTER),islandHeight=renderedTerrainHeight(center.x,center.z)+ROAD_SURFACE_LIFT+.3;
      const islandCenter=[center.x,islandHeight,center.z];
      const islandOutline=SAN_AMARO_ROUNDABOUT_ISLAND_POINTS;
      for(let index=0;index<islandOutline.length;index++){
        const first=worldToLegacy(...islandOutline[index]),second=worldToLegacy(...islandOutline[(index+1)%islandOutline.length]);
        appendRoadQuad(regionalIslandPositions,regionalIslandIndices,islandCenter,[first.x,islandHeight,first.z],[second.x,islandHeight,second.z],[second.x,islandHeight,second.z]);
      }
      {
        const memorial=new THREE.Group();memorial.position.set(center.x,islandHeight,center.z);scene.add(memorial);
        const granite=mat('#77796f',.76),graniteLight=mat('#aaa38f',.68),bronze=mat('#80603a',.32),bronzeEdge=mat('#c39b59',.3),soil=mat('#594a37',1),shrubMaterials=['#435d3e','#536d43','#63784b'].map(color=>mat(color,1)),flowerMaterials=['#d8bd74','#bb7c72','#e1d7b7'].map(color=>mat(color,.86));
        block(memorial,new THREE.CylinderGeometry(5.72,6, .48,24,1),granite,[0,.24,0],[1,1,1]);
        block(memorial,new THREE.CylinderGeometry(4.48,4.72,.32,20,1),graniteLight,[0,.63,0],[1,1,1]);
        block(memorial,new THREE.CylinderGeometry(3.66,3.88,.28,16,1),granite,[0,.93,0],[1,1,1]);
        const brassRing=block(memorial,new THREE.TorusGeometry(5.43,.105,8,64),bronzeEdge,[0,.49,0],[1,1,1],false);brassRing.rotation.x=Math.PI/2;
        const innerRing=block(memorial,new THREE.TorusGeometry(3.52,.07,8,48),bronzeEdge,[0,1.09,0],[1,1,1],false);innerRing.rotation.x=Math.PI/2;
        block(memorial,new THREE.CylinderGeometry(1.12,1.38,.64,12,1),bronze,[0,1.36,0],[1,1,1]);
        block(memorial,new THREE.CylinderGeometry(.78,1,.16,12,1),bronzeEdge,[0,1.76,0],[1,1,1]);
        block(memorial,new THREE.CylinderGeometry(.48,.64,2.6,10,1),bronze,[0,3.12,0],[1,1,1]);
        block(memorial,new THREE.CylinderGeometry(.88,.88,.14,12,1),bronzeEdge,[0,4.47,0],[1,1,1]);
        // A detailed bronze monoplane on the memorial column: fuselage, swept
        // wings, tail planes, cockpit, engine cowling and a three blade prop.
        block(memorial,box,bronze,[0,5.03,0],[.48,.38,5.05]);
        block(memorial,box,bronzeEdge,[0,5.04,0],[6.65,.16,1.02]);
        block(memorial,box,bronze,[0,5.08,-1.88],[1.92,.13,.66]);
        block(memorial,box,bronze,[0,5.24,-1.96],[.22,.72,.78]);
        const cockpit=block(memorial,new THREE.SphereGeometry(1,16,10),mat('#50636a',.22),[0,5.3,-.44],[.27,.18,.53],false);
        block(memorial,new THREE.CylinderGeometry(.32,.41,.54,12),bronzeEdge,[0,5.04,2.49],[1,1,1]).rotation.x=Math.PI/2;
        for(let blade=0;blade<3;blade++){const prop=block(memorial,box,bronzeEdge,[0,5.04,2.84],[.12,.82,.12],false);prop.rotation.z=blade*Math.PI/3}
        cockpit.renderOrder=2;

        const layout=SAN_AMARO_ISLAND_LANDSCAPING,bedGeometry=new THREE.BoxGeometry(1,1,1),shrubGeometry=new THREE.IcosahedronGeometry(1,2),flowerGeometry=new THREE.IcosahedronGeometry(1,1),dummy=new THREE.Object3D();
        const beds=layout.filter(feature=>feature.kind==='bed'),shrubs=layout.filter(feature=>feature.kind==='shrub'),flowers=layout.filter(feature=>feature.kind==='flowers');
        const bedMesh=new THREE.InstancedMesh(bedGeometry,graniteLight,beds.length),soilMesh=new THREE.InstancedMesh(bedGeometry,soil,beds.length);
        for(let i=0;i<beds.length;i++){const feature=beds[i],point=worldToLegacy(SAN_AMARO_ROUNDABOUT_CENTER[0]+feature.x,SAN_AMARO_ROUNDABOUT_CENTER[1]+feature.z),yaw=-Math.atan2(point.z-center.z,point.x-center.x);dummy.position.set(point.x,islandHeight+.2,point.z);dummy.rotation.set(0,yaw,0);dummy.scale.set(feature.width,.34,feature.depth);dummy.updateMatrix();bedMesh.setMatrixAt(i,dummy.matrix);dummy.position.y=islandHeight+.39;dummy.scale.set(feature.width-.22,.08,feature.depth-.22);dummy.updateMatrix();soilMesh.setMatrixAt(i,dummy.matrix)}
        for(const [mesh,label] of [[bedMesh,'memorial stone beds'],[soilMesh,'memorial planting soil']]){mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;registerWorldFrustumMesh(mesh,label,chunkAddress(...SAN_AMARO_ROUNDABOUT_CENTER)?.column+':'+chunkAddress(...SAN_AMARO_ROUNDABOUT_CENTER)?.row)}
        const shrubMesh=new THREE.InstancedMesh(shrubGeometry,shrubMaterials[0],shrubs.length),shrubHighlight=new THREE.InstancedMesh(shrubGeometry,shrubMaterials[2],shrubs.length),flowerMeshes=flowerMaterials.map(material=>new THREE.InstancedMesh(flowerGeometry,material,flowers.length));
        for(let i=0;i<shrubs.length;i++){const feature=shrubs[i],point=worldToLegacy(SAN_AMARO_ROUNDABOUT_CENTER[0]+feature.x,SAN_AMARO_ROUNDABOUT_CENTER[1]+feature.z),size=.39+(i%3)*.035;dummy.position.set(point.x,islandHeight+.54,point.z);dummy.rotation.set(0,i*.73,0);dummy.scale.set(size,.43+(i%2)*.07,size);dummy.updateMatrix();shrubMesh.setMatrixAt(i,dummy.matrix);dummy.position.x+=.17;dummy.position.z-=.1;dummy.position.y=islandHeight+.7;dummy.scale.set(size*.68,.34,size*.72);dummy.updateMatrix();shrubHighlight.setMatrixAt(i,dummy.matrix)}
        for(let i=0;i<flowers.length;i++){const feature=flowers[i],point=worldToLegacy(SAN_AMARO_ROUNDABOUT_CENTER[0]+feature.x,SAN_AMARO_ROUNDABOUT_CENTER[1]+feature.z);for(let colorIndex=0;colorIndex<flowerMeshes.length;colorIndex++){const mesh=flowerMeshes[colorIndex];dummy.position.set(point.x+(colorIndex-1)*.13,islandHeight+.54+colorIndex*.035,point.z+(colorIndex%2?-.08:.08));dummy.rotation.set(colorIndex*.2,colorIndex,0);dummy.scale.set(.16,.16,.16);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}}
        for(const [mesh,label] of [[shrubMesh,'memorial shrubs'],[shrubHighlight,'memorial shrub highlights'],...flowerMeshes.map((mesh,index)=>[mesh,`memorial flowers ${index}`])]){mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;registerWorldFrustumMesh(mesh,label,chunkAddress(...SAN_AMARO_ROUNDABOUT_CENTER)?.column+':'+chunkAddress(...SAN_AMARO_ROUNDABOUT_CENTER)?.row)}
      }
      for(const marking of createSanAmaroRoundaboutMarkings(ROAD_EDGES)){
        const [a,b]=marking.line,{x:dx,z:dz}=marking.outward,halfLine=.14;
        const corners=[
          [a[0]-dx*halfLine,a[1]-dz*halfLine],[b[0]-dx*halfLine,b[1]-dz*halfLine],
          [b[0]+dx*halfLine,b[1]+dz*halfLine],[a[0]+dx*halfLine,a[1]+dz*halfLine],
        ].map(([x,z])=>{const p=worldToLegacy(x,z);return[p.x,renderedTerrainHeight(p.x,p.z)+ROAD_MARKING_LIFT,p.z]});
        appendRoadQuad(regionalMarkPositions,regionalMarkIndices,...corners);
        for(const triangle of marking.triangles){
          const points=triangle.map(([x,z])=>{const p=worldToLegacy(x,z);return[p.x,renderedTerrainHeight(p.x,p.z)+ROAD_MARKING_LIFT,p.z]});
          appendRoadQuad(regionalMarkPositions,regionalMarkIndices,points[0],points[1],points[2],points[2]);
        }
      }
    }
    function planeLandingSafe(x,z){const margin=18,clearOfBuildings=nearbyBuildingBounds(x,z).every(b=>Math.abs(x-b.x)>=b.w/2+5||Math.abs(z-b.z)>=b.d/2+5)&&nearbyTreeBounds(x,z).every(b=>Math.abs(x-b.x)>=b.w/2+5||Math.abs(z-b.z)>=b.d/2+5);return clearOfBuildings&&terrainHeight(x,z)<1&&walkableLand(x,z)&&[-1,0,1].every(dx=>[-1,0,1].every(dz=>(dx===0&&dz===0)||walkableLand(x+dx*margin,z+dz*margin)&&terrainHeight(x+dx*margin,z+dz*margin)<1));}
    function boatInWater(x,z){if(x>=-660&&x<=660&&z>=-985&&z<=-135)return !legacyWalkableLand(x,z);const world=legacyToWorld(x,z);return !isWorldLand(world.x,world.z);}
    function signTexture(label,color){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#202929';x.fillRect(0,0,512,128);x.strokeStyle=color;x.lineWidth=7;x.strokeRect(8,8,496,112);x.fillStyle=color;x.font='bold 52px monospace';const maxWidth=470,labelWidth=x.measureText(label).width;if(labelWidth>maxWidth)x.font=`bold ${52*maxWidth/labelWidth}px monospace`;x.textAlign='center';x.textBaseline='middle';x.fillText(label,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});}
    const neonSigns=[signTexture('HOTEL AZURE','#ffb872'),signTexture('NEON MILE','#ff68b5'),signTexture('PALM CLUB','#80fff0'),signTexture('SUNSET MOTEL','#ffd37c')];
    function building(x,z,w,d,h,idx,zone='default'){
      const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);addLegacyBuildingBounds({x,z,w,d,h});const palette=palettes[zone]||palettes.default,bodyMat=mat(palette[idx%palette.length]),winMat=mat(windows[idx%windows.length],.34);winMat.emissive=new THREE.Color('#e5a859');windowMaterials.push(winMat);block(g,box,bodyMat,[0,h/2,0],[w,h,d]);block(g,box,mat(zone==='artdeco'?'#f7dfbb':'#eee4d0'),[0,h+.14,0],[w+.45,.28,d+.45]);
      if(h>14){block(g,box,mat(zone==='port'?'#706e62':'#b5b3a3'),[0,h+.52,0],[w*.36,.5,d*.48]);if(idx%3===0)block(g,box,mat('#d7ba8b'),[w*.31,h+.1,0],[.35,.2,d*.94]);}
      if(zone==='downtown'||zone==='port'){const units=zone==='port'?3:1+idx%2;for(let k=0;k<units;k++){const ux=(k-(units-1)/2)*Math.min(5,w*.22),uz=(idx%2?1:-1)*d*.18;block(g,box,mat(zone==='port'?'#7e7c70':'#8e9087'),[ux,h+.92,uz],[Math.min(3.2,w*.14),.84,Math.min(2.8,d*.18)]);block(g,cyl,mat('#666a63'),[ux,h+1.43,uz],[.54,.14,.54]);}if(h>38&&idx%3!==1){block(g,cyl,mat('#656a65'),[-w*.28,h+1.9,0],[.09,2.2,.09]);block(g,box,mat('#656a65'),[-w*.28,h+2.66,0],[1.7,.07,.07]);}}
      if(zone==='residential'&&idx%2===0){block(g,cyl,mat('#8b8070'),[w*.24,h+.85,-d*.2],[1.5,1.7,1.5]);block(g,cyl,mat('#6e6d62'),[w*.24,h+1.74,-d*.2],[1.62,.16,1.62]);}
      const floors=Math.max(2,Math.floor(h/3.6)),frontCount=Math.max(2,Math.floor(w/2.8)),sideCount=Math.max(1,Math.floor(d/4)),windowCount=(floors-1)*((zone==='artdeco'?0:frontCount*2)+sideCount*2);const windowsMesh=new THREE.InstancedMesh(box,winMat,windowCount);windowsMesh.receiveShadow=false;windowsMesh.castShadow=false;const dummy=new THREE.Object3D();let wi=0;
      for(let f=1;f<floors;f++){if(zone!=='artdeco')for(const side of [-1,1])for(let k=0;k<frontCount;k++){dummy.position.set(-w/2+(k+.5)*w/frontCount,f*3.45,side*(d/2+.02));dummy.scale.set(Math.min(1.18,w/frontCount*.68),1.55,.035);dummy.rotation.set(0,0,0);dummy.updateMatrix();windowsMesh.setMatrixAt(wi++,dummy.matrix)}for(const side of [-1,1])for(let k=0;k<sideCount;k++){dummy.position.set(side*(w/2+.02),f*3.45,-d/2+(k+.5)*d/sideCount);dummy.scale.set(.035,1.55,Math.min(1.35,d/sideCount*.62));dummy.rotation.set(0,0,0);dummy.updateMatrix();windowsMesh.setMatrixAt(wi++,dummy.matrix)}}g.add(windowsMesh);
      if(zone==='artdeco'){const facade=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:decoTexture,color:palette[idx%palette.length],roughness:.8}));facade.position.set(0,h/2,d/2+.045);g.add(facade);}
      if(zone==='residential'){block(g,new THREE.ConeGeometry(1,1,4),mat('#8c6652'),[0,h+2,0],[w*.72,4,d*.72],false).rotation.y=Math.PI/4;block(g,box,mat('#705747'),[0,1.2,d/2+.24],[1.2,2,.35],false);}
      if(zone==='port'){for(let q=-1;q<=1;q+=2)block(g,box,mat('#938b77'),[q*w*.25,h+.9,0],[2,1.8,2],false)}
      if(zone==='artdeco'){for(const y of [h*.45,h*.82])block(g,box,mat('#f7ddae'),[0,y,d/2+.035],[w,.28,.09],false);}
      if(h<19){for(let s=-1;s<=1;s++)block(g,box,mat(s===0?'#df765c':'#e8e0cf'),[s*w*.24,2.7,d/2+.48],[w*.19,.23,.95],false)}
      if(zone==='artdeco'&&idx%3===0){const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*.82,12),1.35),neonSigns[idx%neonSigns.length]);sign.position.set(0,Math.min(h-2,5),d/2+.08);g.add(sign)}
    }
    // North airport district with a marked runway, hangar, windsock and a climbable mountain horizon.
    const lane=mat('#eee4c2',.7),runwayMat=new THREE.MeshStandardMaterial({color:'#343b39',emissive:'#9db8a8',emissiveIntensity:.12,roughness:.86});
    block(scene,box,runwayMat,[510,-.015,742],[34,.18,190],false);
    for(let z=674;z<=810;z+=16)block(scene,box,lane,[510,.085,z],[.45,.03,7],false);for(const x of [493.8,526.2])block(scene,box,lane,[x,.085,742],[.16,.03,160],false);
    for(const z of [662,822])for(let i=0;i<8;i++)block(scene,box,mat('#e5e0ca'),[496.5+i*3.9,.09,z],[1.1,.03,2.8],false);
    const runwayLightMat=new THREE.MeshStandardMaterial({color:'#dce9dd',emissive:'#9be8d1',emissiveIntensity:.12,roughness:.5}),runwayFloodlights=[];for(let z=660;z<=820;z+=20)for(const x of [493,527])block(scene,cyl,runwayLightMat,[x,.17,z],[.13,.32,.13],false);for(let z=622;z<=650;z+=7)block(scene,cyl,runwayLightMat,[510,.14,z],[.11,.26,.11],false);for(const z of [682,742,802])for(const x of [488,532]){block(scene,cyl,mat('#566058'),[x,4.5,z],[.3,9,.3],false);const armX=x<510?x+3.4:x-3.4;block(scene,box,mat('#566058'),[armX,8.85,z],[7,.24,.32],false);block(scene,sphere,new THREE.MeshStandardMaterial({color:'#e5f4df',emissive:'#b8eccc',emissiveIntensity:.12}),[armX,8.65,z],[.48,.26,.48],false);const lamp=new THREE.PointLight('#c9f5e3',0,54,2);lamp.position.set(armX,8.2,z);scene.add(lamp);runwayFloodlights.push(lamp)}
    block(scene,box,mat('#b8aa8c'),[460,7,672],[34,14,25],false);block(scene,box,mat('#665d50'),[460,14.2,672],[36,.8,27],false);
    for(const x of [448,472])block(scene,box,mat('#877862'),[x,4,659],[.7,8,.7],false);
    block(scene,box,mat('#d8e4dc'),[450,4,659],[.3,1.1,.3],false);block(scene,cyl,mat('#ac5947'),[438,5,666],[.18,2.2,.18],false);
    const windsock=block(scene,box,mat('#e98266'),[439.5,5.55,666],[2.8,.22,.34],false);windsock.rotation.y=-.2;
    for(let i=0;i<8;i++){const x=-360+i*120;const peak=new THREE.Mesh(new THREE.ConeGeometry(54+(i%3)*15,105+(i%4)*24,7),mat(i%2?'#68766d':'#7c8273'));peak.position.set(x,38,955+(i%3)*28);peak.rotation.z=(i%2?1:-1)*.12;scene.add(peak);const snow=new THREE.Mesh(new THREE.ConeGeometry(18,30,7),mat('#b6b9a6'));snow.position.set(x,95+(i%4)*10,950+(i%3)*28);snow.rotation.z=peak.rotation.z;scene.add(snow);}
    // Layer low, walkable foothills in front of the distant ridge and mark a short trailhead.
    const foothillMats=['#65766b','#728171','#68796e','#7a8271'].map(c=>mat(c));
    for(let i=0;i<14;i++){if(i%7===1)continue;const x=-510+(i%7)*170,z=850+Math.floor(i/7)*54,r=27+(i%4)*7;const hill=block(scene,new THREE.DodecahedronGeometry(r,1),foothillMats[i%foothillMats.length],[x,r*.2+ridgeHeight(x,z),z],[1.55,.38,1.18],false);hill.rotation.y=i*.37;hill.rotation.z=(i%2?1:-1)*.07;}
    const trailMat=mat('#8a806b');for(let i=0;i<5;i++){const x=-300+(i%2?2:-1),z=842+i*21;const trail=block(scene,box,trailMat,[x,ridgeHeight(x,z)+.035,z],[8,.07,23],false);trail.rotation.y=(i%2?.035:-.035);}
    const trailSign=signTexture('NORTH TRAIL','#d3d8c5');for(const x of [-304,-296])block(scene,box,mat('#655841'),[x,1.45,835],[.3,2.9,.3],false);const trailBoard=block(scene,new THREE.PlaneGeometry(8,2.2),trailSign,[-300,2.45,835],[1,1,1],false);trailBoard.rotation.y=Math.PI;
    const mountainRoadPoints=[[-300,605],[-300,690],[-310,730],[-324,765],[-333,800],[-333,900]],mountainRoadMat=new THREE.MeshStandardMaterial({color:'#5c5b53',map:asphaltTexture,roughness:.96}),mountainRoadMark=mat('#d4cfb9');
    for(let p=0;p<mountainRoadPoints.length-1;p++){const [ax,az]=mountainRoadPoints[p],[bx,bz]=mountainRoadPoints[p+1],dx=bx-ax,dz=bz-az,dist=Math.hypot(dx,dz),steps=Math.ceil(dist/8);for(let k=0;k<steps;k++){const u0=k/steps,u1=(k+1)/steps,x0=ax+dx*u0,z0=az+dz*u0,x1=ax+dx*u1,z1=az+dz*u1,y0=ridgeHeight(x0,z0),y1=ridgeHeight(x1,z1),midX=(x0+x1)/2,midZ=(z0+z1)/2,midY=(y0+y1)/2+.15,length=Math.hypot(x1-x0,y1-y0,z1-z0),direction=new THREE.Vector3(x1-x0,y1-y0,z1-z0).normalize(),road=block(scene,box,mountainRoadMat,[midX,midY,midZ],[7,.18,length],false);road.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction);if(k%2===0){const stripe=block(scene,box,mountainRoadMark,[midX,midY+.105,midZ],[.14,.035,Math.min(2.2,length*.6)],false);stripe.quaternion.copy(road.quaternion)}}}
    block(scene,box,mountainRoadMat,[-322,ridgeHeight(-322,890)+.14,890],[17,.18,20],false);
    window.__mountainRoadProbe=()=>mountainRoadPoints.map(([x,z])=>({x,z,height:ridgeHeight(x,z),walkable:walkableLand(x,z)}));
    const rangeRoadSign=signTexture('NORTH RANGE','#d3d8c5');for(const x of [-294,-290])block(scene,box,mat('#655841'),[x,2.1,623],[.26,4.2,.26],false);const rangeRoadBoard=block(scene,new THREE.PlaneGeometry(6.4,1.8),rangeRoadSign,[-292,3.25,623],[1,1,1],false),rangeRoadBack=block(scene,new THREE.PlaneGeometry(6.4,1.8),rangeRoadSign,[-292,3.25,623.025],[1,1,1],false);rangeRoadBoard.rotation.y=Math.PI;rangeRoadBack.rotation.y=0;
    const lookoutDeckY=ridgeHeight(-300,928),lookoutDeck=new THREE.Group();lookoutDeck.position.y=lookoutDeckY;scene.add(lookoutDeck);
    const lookoutWood=[mat('#665847'),mat('#74634e'),mat('#5b5145')],lookoutRail=mat('#554c40');block(lookoutDeck,box,mat('#514b40'),[-300,-.045,928],[24,.09,16],false);for(let i=0;i<12;i++)block(lookoutDeck,box,lookoutWood[i%lookoutWood.length],[-311+i*2,.012,928],[1.82,.035,15.6],false);
    for(const x of [-311,-289]){for(const z of [922,928,934])block(lookoutDeck,box,lookoutRail,[x,.68,z],[.18,1.36,.18],false);for(const y of [.72,1.2])block(lookoutDeck,box,lookoutRail,[x,y,928],[.14,.12,12.1],false)}for(const x of [-310,-305,-300,-295,-290])block(lookoutDeck,box,lookoutRail,[x,.68,936],[.16,1.36,.16],false);for(const y of [.72,1.2])block(lookoutDeck,box,lookoutRail,[-300,y,936],[22,.12,.14],false);addLegacyBuildingBounds({x:-311,z:928,w:.5,d:12.4,h:1.36,y:lookoutDeckY},{x:-289,z:928,w:.5,d:12.4,h:1.36,y:lookoutDeckY},{x:-300,z:936,w:22.5,d:.5,h:1.36,y:lookoutDeckY});
    for(const x of [-295.5,-292.5])block(lookoutDeck,box,lookoutWood[1],[x,.47,929],[.18,.94,.18],false);block(lookoutDeck,box,lookoutWood[0],[-294,.98,929],[3.4,.18,.68],false);block(lookoutDeck,box,lookoutWood[1],[-294,1.45,929.28],[3.4,.92,.16],false);
    const lookoutSign=signTexture('RIDGE LOOKOUT · CITY VIEW','#f0d39b');for(const x of [-309.2,-303.8])block(lookoutDeck,box,lookoutRail,[x,1.25,933],[.18,2.5,.18],false);const lookoutBoard=block(lookoutDeck,new THREE.PlaneGeometry(5.4,1.6),lookoutSign,[-306.5,2,933],[1,1,1],false);lookoutBoard.rotation.y=Math.PI;block(lookoutDeck,new THREE.PlaneGeometry(5.4,1.6),lookoutSign,[-306.5,2,933.015],[1,1,1],false);addLegacyBuildingBounds({x:-306.5,z:933,w:5.8,d:.3,h:2.8,y:lookoutDeckY},{x:-294,z:929,w:3.8,d:1.1,h:1.6,y:lookoutDeckY});
    const lookoutLamps=[];for(const x of [-309,-291]){block(lookoutDeck,cyl,lookoutRail,[x,1.25,923],[.14,2.5,.14],false);block(lookoutDeck,sphere,new THREE.MeshStandardMaterial({color:'#e7bb78',emissive:'#d4954f',emissiveIntensity:.5}),[x,2.6,923],[.28,.34,.28],false);const lamp=new THREE.PointLight('#ffc777',.28,18,2);lamp.position.set(x,lookoutDeckY+2.55,923);scene.add(lamp);lookoutLamps.push(lamp)}
    const lookoutOpticsPosition=new THREE.Vector3(-306,lookoutDeckY,925.5),lookoutOptics=new THREE.Group();lookoutOptics.position.copy(lookoutOpticsPosition);scene.add(lookoutOptics);
    const opticsBronze=mat('#92734c'),opticsDark=mat('#252a29');block(lookoutOptics,cyl,opticsBronze,[0,.82,0],[.13,1.64,.13],false);block(lookoutOptics,box,opticsDark,[0,1.56,0],[.62,.16,.52],false);block(lookoutOptics,box,opticsBronze,[0,1.69,-.12],[.86,.2,.66],false);
    for(const x of [-.23,.23]){const tube=block(lookoutOptics,cyl,opticsBronze,[x,1.92,-.25],[.2,.7,.2],false);tube.rotation.x=Math.PI/2;const lens=block(lookoutOptics,cyl,opticsDark,[x,1.92,-.58],[.16,.06,.16],false);lens.rotation.x=Math.PI/2;const eyepiece=block(lookoutOptics,cyl,opticsDark,[x,1.92,.1],[.14,.1,.14],false);eyepiece.rotation.x=Math.PI/2}
    addLegacyBuildingBounds({x:-306,z:925.5,w:1.1,d:1.1,h:2.2,y:lookoutDeckY});
    for(let i=0;i<18;i++){const x=-430+(i*71)%850,z=838+(i*37)%74,r=1.4+(i%4)*.8;const rock=block(scene,new THREE.DodecahedronGeometry(r,0),mat(i%2?'#62665d':'#77766a'),[x,r*.7+ridgeHeight(x,z),z],[1.1,.8,1.25],false);rock.rotation.y=i*.61;}
    // A working harbor: stacked freight, dock bollards and two gantry cranes.
    const cargoColors=['#b95745','#d39b50','#4b797b','#d5d0b8'];
    for(let i=0;i<14;i++){const x=-480+(i%3)*18,z=330+Math.floor(i/3)*28;const m=block(scene,box,mat(cargoColors[i%4]),[x,.8+Math.floor(i/8)*1.6,z],[16,1.6,12]);m.castShadow=false;for(let k=-1;k<=1;k++)block(scene,box,mat('#e4c39a'),[x+k*5,1.6+Math.floor(i/8)*1.6,z-6.06],[.2,1.2,.04],false)}
    const portCranes=[];function crane(x,z,phase){const gantry=new THREE.Group(),yellow=mat('#d69a4d'),dark=mat('#454a46');gantry.position.set(x,0,z);scene.add(gantry);block(gantry,box,yellow,[0,17,0],[2,34,2],false);block(gantry,box,yellow,[14,31,0],[30,2,2],false);block(gantry,box,yellow,[27,16,0],[2,30,2],false);block(gantry,box,yellow,[4,28,0],[9,1.4,1.5],false);block(gantry,box,dark,[27,2,0],[7,2,4],false);const trolley=new THREE.Group();trolley.position.set(14,30,0);gantry.add(trolley);block(trolley,box,dark,[0,-.1,0],[4,.7,3],false);const cable=block(trolley,box,dark,[0,-3.9,0],[.12,5.8,.12],false),load=new THREE.Group();load.position.y=-8;trolley.add(load);const cargo=block(load,box,mat('#be7145'),[0,0,0],[5,2.6,4],false);for(const side of [-1,1])for(const zoff of [-1.35,1.35])block(load,box,mat('#e0ae70'),[side*2.52,0,zoff],[.08,2.1,.1],false);portCranes.push({trolley,cable,load,phase});}crane(-478,285,.4);crane(-478,500,2.1);
    window.__portCraneProbe=()=>portCranes.map(c=>({x:+c.trolley.position.x.toFixed(2),loadY:+c.load.position.y.toFixed(2)}));
    // Beach umbrellas, planters and benches on the promenade.
    const umbrellaMats=[mat('#e8eee4'),mat('#e3a66e'),mat('#4b7c70')];
    for(let i=0;i<10;i++){const x=-90+i*20;block(scene,cyl,mat('#e8dfce'),[x,.72,-34],[.13,1.4,.13],false);const top=block(scene,new THREE.ConeGeometry(1.65,.45,12),umbrellaMats[i%3],[x,1.52,-34],[1,1,1],false);top.rotation.y=i*.6;block(scene,box,mat('#776e5f'),[x, .26,-30.8],[3,.42,.52],false);}
    for(let i=0;i<9;i++){const x=-400+i*100;block(scene,cyl,mat('#efe1ca'),[x,.92,-130],[.14,1.8,.14],false);const canopy=block(scene,new THREE.ConeGeometry(3,.6,12),umbrellaMats[i%3],[x,1.9,-130],[1,1,1],false);canopy.rotation.y=i*.31;for(const side of [-1,1])block(scene,box,mat('#88785f'),[x+side*2.8,.35,-125.8],[3,.5,.8],false)}
    // A timber boarding spur extends the causeway for small harbor craft.
    const fishingPierMat=mat('#765b43');block(scene,box,fishingPierMat,[195.5,.19,-469],[9,.32,48],false);block(scene,box,fishingPierMat,[191.9,.2,-453],[8,.3,3.2],false);for(const z of [-489,-477,-465,-453])for(const x of [191.2,199.8])block(scene,cyl,fishingPierMat,[x,-.34,z],[.45,1,.45],false);for(const side of [-1,1]){block(scene,box,mat('#9a7958'),[195.5+side*3.65,.8,-469],[.22,.22,43],false);for(let z=-489;z<=-449;z+=10)block(scene,cyl,fishingPierMat,[195.5+side*3.65,.48,z],[.22,.8,.22],false)}
    // The public beach has a lifeguard post, a volleyball court and an accessible pier.
    block(scene,box,mat('#f3e3c8'),[-115,3,-134],[8,5,7],false);block(scene,box,mat('#e36c55'),[-115,5.7,-134],[9,.5,8],false);block(scene,box,mat('#6a5240'),[-115,1,-134],[11,.45,10],false);for(let i=0;i<5;i++)block(scene,box,mat('#80634b'),[-120+i*2.3,.55+i*.52,-139-i*.4],[.55,.35,1.8],false);
    for(const x of [52,88])block(scene,cyl,mat('#efe2c6'),[x,2,-132],[.13,4,.13],false);block(scene,box,mat('#f4eee1'),[70,2.4,-132],[36,.06,.1],false);
    const pierWood=mat('#8c6b4f');block(scene,box,pierWood,[180,.25,-209],[13,.5,132],false);for(let z=-270;z<=-150;z+=15)for(const x of [174,186])block(scene,cyl,pierWood,[x,-.9,z],[.55,2,.55],false);for(let z=-260;z<-145;z+=15)block(scene,box,mat('#d8bb8e'),[180,.58,z],[.25,.1,.25],false);
    const pierSeamMaterial=mat('#72533e'),pierRailMaterial=mat('#765a40'),pierSeams=new THREE.InstancedMesh(box,pierSeamMaterial,22),pierPosts=new THREE.InstancedMesh(box,pierRailMaterial,22),pierDummy=new THREE.Object3D();pierSeams.castShadow=pierSeams.receiveShadow=false;pierPosts.castShadow=pierPosts.receiveShadow=false;let pierSeamIndex=0,pierPostIndex=0;for(let z=-268;z<=-150;z+=5.6){pierDummy.position.set(180,.512,z);pierDummy.scale.set(12.8,.025,.055);pierDummy.updateMatrix();pierSeams.setMatrixAt(pierSeamIndex++,pierDummy.matrix)}for(let z=-265;z<=-145;z+=12){for(const x of [173.65,186.35]){pierDummy.position.set(x,1.15,z);pierDummy.scale.set(.22,1.4,.22);pierDummy.updateMatrix();pierPosts.setMatrixAt(pierPostIndex++,pierDummy.matrix)}}scene.add(pierSeams,pierPosts);for(const x of [173.65,186.35]){block(scene,box,pierRailMaterial,[x,1.82,-209],[.24,.22,122],false);addLegacyBuildingBounds({x,z:-209,w:.5,d:122,h:2.1})}
    // A second resort island is connected to the pier by a lit causeway over the bay.
    block(scene,box,pierWood,[180,.18,-378],[18,.65,206],false);block(scene,box,new THREE.MeshStandardMaterial({color:'#b8b7ae',map:asphaltTexture,roughness:.9}),[180,.53,-378],[8,.08,205],false);
    for(const x of [171,189]){block(scene,box,pierWood,[x,1.05,-378],[.28,1.25,206],false);for(let z=-470;z<=-286;z+=18)block(scene,cyl,pierWood,[x,-.75,z],[.42,2,.42],false)}
    for(const z of [-300,-350,-400,-450]){streetlamp(165,z,true);streetlamp(195,z,false)}
    const keyBeach=new THREE.Mesh(new THREE.CircleGeometry(1,48),mat('#d5c295'));keyBeach.rotation.x=-Math.PI/2;keyBeach.position.set(180,-.11,-645);keyBeach.scale.set(244,184,1);scene.add(keyBeach);
    const keyLand=new THREE.Mesh(new THREE.CircleGeometry(1,48),grassMaterial);keyLand.rotation.x=-Math.PI/2;keyLand.position.set(180,-.07,-645);keyLand.scale.set(220,158,1);scene.add(keyLand);
    const promenadePalms=planPromenadePalms((x,z)=>{
      const world=legacyToWorld(x,z);
      return roadsideClear(world.x,world.z,1.5) && !entryPathMask(world.x,world.z,1.5)
        && isStreetTreeClearOfBuildings(x,z,regionalBuildingBounds,'downtown',streetTreeBuildingIndex);
    });
    for(const site of promenadePalms)palm(site.x,site.z,site.scale);
    for(let i=0;i<18;i++){const a=i*Math.PI*2/18;palm(180+Math.cos(a)*200,-645+Math.sin(a)*132,.85+(i%3)*.06)}
    for(const [x,z,s] of [[54,-635,.72],[78,-680,.78],[295,-570,.7],[315,-625,.82],[346,-683,.72],[65,-735,.68],[335,-740,.7]])palm(x,z,s);
    block(scene,box,mat('#c4b18c'),[180,-.005,-575],[5,.11,122],false);block(scene,box,mat('#c4b18c'),[180,-.005,-685],[130,.11,5],false);for(const z of [-550,-585,-620,-650,-680,-715])streetlamp(160,z,true);
    building(180,-650,55,42,18,24,'artdeco');for(const [x,z,i] of [[105,-590,0],[250,-610,1],[130,-705,2],[260,-690,3]])building(x,z,22,20,9,25+i,'residential');
    block(scene,box,mat('#9b5d49'),[180,.02,-645],[84,.13,54],false);block(scene,box,mat('#4b9d9a'),[180,.11,-645],[20,.1,8],false);for(const x of [146,214])block(scene,box,mat('#ebe3cd'),[x,.18,-621],[5,.35,1.4],false);
    block(scene,box,mat('#f0e5cb'),[320,2.4,-674],[10,4.8,7]);block(scene,box,mat('#c8614f'),[320,5,-674],[11,.5,8],false);block(scene,box,mat('#f5ead0'),[320,3.1,-670.42],[6.4,1.35,.12],false);block(scene,box,mat('#477b78'),[318,2.2,-670.3],[1.1,1.8,.18],false);block(scene,box,mat('#e6d8bd'),[322,2.2,-670.3],[1.1,1.8,.18],false);
    for(const [x,z,color] of [[286,-650,'#e7eee4'],[354,-650,'#d68c69'],[284,-700,'#548c7c'],[354,-700,'#eee2c8']]){block(scene,cyl,mat('#eee5d3'),[x,.8,z],[.12,1.6,.12],false);block(scene,new THREE.ConeGeometry(2,.55,12),mat(color),[x,1.58,z],[1,1,1],false).rotation.y=x*.03;block(scene,box,mat('#816d56'),[x,.25,z+4],[3,.45,.65],false)}
    for(const [x,z,s] of [[297,-661,1.12],[345,-664,1.18],[290,-715,.92],[363,-710,1.05]])palm(x,z,s);
    for(const [chunkId,bucket] of worldInstanceBuckets(palms,palm=>legacyToWorld(palm.position.x,palm.position.z))){
      const batch={chunkId,trunks:new THREE.InstancedMesh(cyl,trunkMat,bucket.length),leaves:new THREE.InstancedMesh(palmLeafGeometry,leafMat,bucket.length),fruit:new THREE.InstancedMesh(palmFruitGeometry,palmFruitMat,bucket.length),palms:bucket};
      for(let index=0;index<bucket.length;index++)updatePalmInstanceMatrices(index,bucket[index],batch);
      for(const [mesh,category] of [[batch.trunks,'palm trunks'],[batch.leaves,'palm leaves'],[batch.fruit,'palm fruit']]){mesh.castShadow=true;mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=.2;registerWorldFrustumMesh(mesh,category,chunkId)}
      palmBatches.push(batch);
    }
    for(let i=0;i<7;i++){block(scene,box,mat(i%2?'#efe5ce':'#e3ab78'),[100+i*24,.35,-735],[8,.7,5],false);block(scene,box,mat('#f4eee1'),[100+i*24,.82,-735],[8,.18,5],false)}
    block(scene,box,pierWood,[380,.2,-644],[48,.4,8],false);for(let z=-654;z<=-634;z+=10)block(scene,cyl,pierWood,[398,.0,z],[.45,1.2,.45],false);
    const boats=[];const keyBoat=new THREE.Group();keyBoat.position.set(420,-.05,-660);scene.add(keyBoat);boats.push({g:keyBoat,baseY:-.05,phase:3.2});block(keyBoat,box,mat('#e9e2cd'),[0,.45,0],[5,.7,11],false);block(keyBoat,box,mat('#527d80'),[0,1.05,.4],[3.2,.7,4.2],false);block(keyBoat,box,mat('#e7eee5'),[0,1.65,.15],[3.4,.12,3.3],false);block(keyBoat,cyl,mat('#725a43'),[0,2.5,-1.5],[.1,2,.1],false);
    const bayFerry=new THREE.Group(),ferryHull=mat('#314b52',.48),ferryDeck=mat('#e3d9c4',.62),ferryCabin=mat('#f0e7d6',.54),ferryGlass=new THREE.MeshStandardMaterial({color:'#5b8587',emissive:'#416b6a',emissiveIntensity:.42,roughness:.22,metalness:.1}),ferryLightMat=new THREE.MeshStandardMaterial({color:'#f5c878',emissive:'#f5c878',emissiveIntensity:1});
    block(bayFerry,box,ferryHull,[0,.48,0],[7,.85,15],false);block(bayFerry,box,ferryDeck,[0,.94,0],[6.5,.12,13.5],false);block(bayFerry,box,ferryCabin,[0,2.05,-.35],[4.8,2.1,5.4]);
    for(const side of [-1,1])for(const z of [-2.2,-.75,.7,2.15])block(bayFerry,box,ferryGlass,[side*2.42,2.14,z],[.045,.92,.95],false);
    block(bayFerry,box,ferryCabin,[0,3.44,-2.42],[3.45,.86,2.25]);block(bayFerry,cyl,mat('#263337',.48),[0,4.2,-3],[.52,1.05,.52],false);
    const ferryName=signTexture('BAY LINE · PORT AZURE','#e8cb8b');block(bayFerry,new THREE.PlaneGeometry(4.2,.92),ferryName,[0,3.22,2.38],[1,1,1],false);block(bayFerry,new THREE.PlaneGeometry(4.2,.92),ferryName,[0,3.22,-2.38],[1,1,1],false).rotation.y=Math.PI;
    const ferryPortLight=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),new THREE.MeshBasicMaterial({color:'#ed5e55'})),ferryStarboardLight=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),new THREE.MeshBasicMaterial({color:'#70d7aa'})),ferryBeacon=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),ferryLightMat);ferryPortLight.position.set(-3.55,1.25,6.7);ferryStarboardLight.position.set(3.55,1.25,6.7);ferryBeacon.position.set(0,4.82,-3);bayFerry.add(ferryPortLight,ferryStarboardLight,ferryBeacon);scene.add(bayFerry);
    const ferryRoute=new THREE.CatmullRomCurve3([[-120,-300],[-120,-390],[-70,-425],[40,-425],[150,-395],[150,-320],[0,-292]].map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal');
    const ferryWakePositions=new Float32Array(36),ferryWakeGeometry=new THREE.BufferGeometry();ferryWakeGeometry.setAttribute('position',new THREE.BufferAttribute(ferryWakePositions,3));const ferryWakeMesh=new THREE.Mesh(ferryWakeGeometry,new THREE.MeshBasicMaterial({color:'#c5dfd8',transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide}));ferryWakeMesh.frustumCulled=true;ferryWakeMesh.renderOrder=2;scene.add(ferryWakeMesh);
    const bayPierGroup=new THREE.Group(),bayPierWood=mat('#75614a',.94),bayPierMetal=mat('#3d4a47',.62);bayPierGroup.position.set(-120,0,-278);scene.add(bayPierGroup);block(bayPierGroup,box,bayPierWood,[0,.08,0],[11,.22,44],false);for(let z=-21;z<=21;z+=2.2)block(bayPierGroup,box,mat(z%2?'#826a4e':'#6a5946'),[0,.205,z],[10.6,.045,.1],false);for(const x of [-4.8,4.8])for(const z of [-19,-12,12,19])block(bayPierGroup,cyl,bayPierWood,[x,.87,z],[.42,1.3,.42],false);for(const z of [-17,17])for(const x of [-4,4]){block(bayPierGroup,cyl,bayPierMetal,[x,2.15,z],[.13,4.3,.13],false);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshStandardMaterial({color:'#ffc974',emissive:'#ffc974',emissiveIntensity:.8}));lamp.position.set(x,4.25,z);bayPierGroup.add(lamp)}
    const bayPierSign=signTexture('PORT AZURE · BAY LINE','#f2d48f'),bayPierBoard=block(bayPierGroup,new THREE.PlaneGeometry(6.8,1.7),bayPierSign,[0,3.3,20.8],[1,1,1],false),bayPierBack=block(bayPierGroup,new THREE.PlaneGeometry(6.8,1.7),bayPierSign,[0,3.3,-20.8],[1,1,1],false);bayPierBoard.rotation.y=Math.PI;bayPierBack.rotation.y=0;for(const x of [-3.6,3.6])block(bayPierGroup,box,bayPierMetal,[x,1.7,20.5],[.16,3.4,.16],false);block(bayPierGroup,box,bayPierWood,[0,.48,15],[3.8,.14,1.1],false);block(bayPierGroup,box,bayPierWood,[0,.48,-15],[3.8,.14,1.1],false);
    window.__ferryProbe=()=>({position:bayFerry.position.toArray(),yaw:+bayFerry.rotation.y.toFixed(3),water:boatInWater(bayFerry.position.x,bayFerry.position.z),wake:[0,1,2,6,7,8].map(i=>Array.from(ferryWakePositions.slice(i*3,i*3+3))),route:ferryRoute.getPoints(16).map(p=>({x:+p.x.toFixed(1),z:+p.z.toFixed(1),water:boatInWater(p.x,p.z)}))});
    const playerBoat=new THREE.Group();playerBoat.position.set(195.5,-.08,-442);playerBoat.rotation.y=Math.PI;scene.add(playerBoat);boats.push({g:playerBoat,baseY:-.08,phase:1.1});
    const boatHullMat=mat('#c86d50',.38),boatDeckMat=mat('#eee1c8',.68),boatTrim=mat('#f4eee0',.48),boatGlass=new THREE.MeshStandardMaterial({color:'#477b82',metalness:.3,roughness:.25,transparent:true,opacity:.82});
    const hullShape=new THREE.Shape();hullShape.moveTo(-1.27,-3);hullShape.lineTo(1.27,-3);hullShape.lineTo(1.4,1.25);hullShape.quadraticCurveTo(1.35,2.35,.62,3.42);hullShape.quadraticCurveTo(0,3.83,-.62,3.42);hullShape.quadraticCurveTo(-1.35,2.35,-1.4,1.25);hullShape.closePath();
    const hullGeometry=new THREE.ExtrudeGeometry(hullShape,{depth:.62,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.07,bevelThickness:.07});hullGeometry.rotateX(-Math.PI/2);hullGeometry.translate(0,-.09,0);playerBoat.add(new THREE.Mesh(hullGeometry,boatHullMat));
    block(playerBoat,box,boatDeckMat,[0,.68,.05],[2.36,.13,5.65],false);block(playerBoat,box,boatTrim,[0,.76,-2.82],[.72,.1,.46],false);
    const cabin=block(playerBoat,box,mat('#e9ddc5',.55),[0,1.27,.05],[1.72,.94,1.78]);
    for(const side of [-1,1]){block(playerBoat,box,boatGlass,[side*.872,1.32,.08],[.035,.48,1.28],false);block(playerBoat,box,boatTrim,[side*.9,1.3,.08],[.055,.57,1.39],false);block(playerBoat,sphere,mat(side<0?'#ff7666':'#f1d37c'),[side*1.19,.78,-2.72],[.16,.15,.16],false);block(playerBoat,box,boatTrim,[side*1.03,1.02,.35],[.075,.42,.075],false);block(playerBoat,box,boatTrim,[side*1.03,1.02,2.45],[.075,.42,.075],false);block(playerBoat,box,boatTrim,[side*1.03,1.22,1.4],[.075,.075,2.2],false);block(playerBoat,box,mat('#d7c7aa'),[side*.54,.84,1.63],[.68,.17,.65],false)}
    block(playerBoat,box,boatGlass,[0,1.39,-.865],[1.48,.48,.035],false);block(playerBoat,box,boatTrim,[0,1.69,-.86],[1.63,.075,.08],false);block(playerBoat,box,boatTrim,[0,1.13,-.84],[1.63,.07,.08],false);block(playerBoat,box,mat('#f3ead4',.5),[0,1.81,.02],[1.9,.16,2.02]);
    block(playerBoat,box,mat('#b4b4a3',.48),[0,.91,1.02],[.55,.23,.36],false);block(playerBoat,cyl,mat('#342f2d',.45),[0,1.18,.88],[.055,.055,.055],false).rotation.x=Math.PI/2;block(playerBoat,box,mat('#57483b'),[0,.37,3.2],[1.05,.57,.38],false);block(playerBoat,box,mat('#393b38'),[0,.36,3.44],[.45,.38,.2],false);block(playerBoat,cyl,mat('#827d70',.45),[0,.13,3.55],[.07,.07,.32],false).rotation.x=Math.PI/2;
    const boatPropeller=new THREE.Group();boatPropeller.position.set(0,.15,3.68);playerBoat.add(boatPropeller);block(boatPropeller,cyl,mat('#70766f',.45),[0,0,0],[.08,.08,.16],false).rotation.x=Math.PI/2;for(let i=0;i<3;i++){const blade=block(boatPropeller,box,mat('#858a81',.42),[0,.3,0],[.11,.52,.07],false);blade.rotation.z=i*Math.PI*2/3;}
    const wakeMaterial=new THREE.MeshBasicMaterial({color:'#c7e8da',transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide});const boatWake=[0,1].map(()=>{const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18),3));const mesh=new THREE.Mesh(geometry,wakeMaterial);mesh.frustumCulled=true;mesh.visible=false;scene.add(mesh);return mesh;});
    function updateBoatWake(t){const speed=Math.abs(boatSpeed),scale=THREE.MathUtils.clamp(speed/15,.12,1),yaw=playerBoat.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw),sideX=Math.cos(yaw),sideZ=-Math.sin(yaw),aftX=-fx,aftZ=-fz;wakeMaterial.opacity=.1+Math.min(speed/18,1)*.24;for(let i=0;i<boatWake.length;i++){const mesh=boatWake[i];mesh.visible=speed>1.8;if(!mesh.visible)continue;const side=i===0?-1:1,point=(distance,width)=>[playerBoat.position.x+aftX*distance*scale+sideX*side*width*scale,-.164+.008*Math.sin(t*5+i),playerBoat.position.z+aftZ*distance*scale+sideZ*side*width*scale],points=[point(2.5,.16),point(5,2.1),point(12,4.3),point(12,3.8),point(5,1.7),point(2.5,.34)],position=mesh.geometry.attributes.position;for(let j=0;j<6;j++)position.setXYZ(j,...points[j]);position.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();}}
    const lighthouseX=385,lighthouseZ=-620,lighthouseMaterial=mat('#e4d8bd'),lighthouseTrim=mat('#bd6652'),lighthouseLight=new THREE.MeshStandardMaterial({color:'#fff2ba',emissive:'#ffcf66',emissiveIntensity:.15});block(scene,cyl,lighthouseMaterial,[lighthouseX,6.5,lighthouseZ],[1.1,13,1.1],false);for(const y of [2.5,6.5,10.5])block(scene,cyl,lighthouseTrim,[lighthouseX,y,lighthouseZ],[1.14,.85,1.14],false);block(scene,cyl,lighthouseTrim,[lighthouseX,13.25,lighthouseZ],[1.45,.55,1.45],false);block(scene,new THREE.TorusGeometry(1.38,.055,6,24),mat('#e8d5ae'),[lighthouseX,13.72,lighthouseZ],[1,1,1],false).rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i*Math.PI/6;block(scene,box,mat('#e8d5ae'),[lighthouseX+Math.cos(a)*1.37,14.06,lighthouseZ+Math.sin(a)*1.37],[.055,.68,.055],false)}block(scene,box,mat('#21383a'),[lighthouseX,14.55,lighthouseZ],[1.9,1.8,1.9],false);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])block(scene,box,lighthouseLight,[lighthouseX+dx,14.55,lighthouseZ+dz],[.08,1,.08],false);block(scene,new THREE.ConeGeometry(1.25,1.3,8),lighthouseTrim,[lighthouseX,16.1,lighthouseZ],[1,1,1],false);for(const [dx,dz] of [[1.06,0],[-1.06,0],[0,1.06],[0,-1.06]])block(scene,box,mat('#fff0b5'),[lighthouseX+dx,6.5,lighthouseZ+dz],[.06,.68,.14],false);const lighthouseBeacon=new THREE.Group();lighthouseBeacon.position.set(lighthouseX,14.55,lighthouseZ);scene.add(lighthouseBeacon);const beamMaterial=new THREE.MeshBasicMaterial({color:'#fff1a9',transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide});for(const side of [-1,1]){const beam=new THREE.Mesh(new THREE.ConeGeometry(.58,14,12),beamMaterial);beam.position.x=side*7;beam.rotation.z=side*Math.PI/2;lighthouseBeacon.add(beam)}block(lighthouseBeacon,box,lighthouseLight,[0,0,0],[14,.1,.2],false);addLegacyBuildingBounds({x:lighthouseX,z:lighthouseZ,w:1.1,d:1.1,h:13,y:0,kit:'landmark',kind:'lighthouse',radius:.55});
    // A lit observation wheel at the end of the pier gives the coast a skyline landmark.
    block(scene,box,pierWood,[190,.25,-205],[24,.5,8],false);block(scene,box,pierWood,[200,.25,-205],[48,.5,38],false);const wheel=new THREE.Group();wheel.position.set(200,20,-205);scene.add(wheel);const wheelRim=new THREE.Mesh(new THREE.TorusGeometry(19,.75,8,36),mat('#d8a96f'));wheel.add(wheelRim);const wheelCabins=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,spoke=block(wheel,box,mat('#d8a96f'),[Math.cos(a)*9.5,Math.sin(a)*9.5,0],[19,.35,.35],false);spoke.rotation.z=a;const cabin=block(wheel,box,mat(i%2?'#e2766c':'#58a7a4'),[Math.cos(a)*19,Math.sin(a)*19,0],[3,2.6,2.5],false);wheelCabins.push(cabin)}for(const x of [-10,10]){const leg=block(scene,box,mat('#c08f60'),[200+x,10,-205],[.9,20,1],false);leg.rotation.z=x<0?-.38:.38}
    const gulls=[],gullMaterial=mat('#e6e2d7',.88);for(let i=0;i<7;i++){const g=new THREE.Group(),x=152+i*10,y=4.2+(i%3)*.6,z=-220+(i%2)*6;g.position.set(x,y,z);scene.add(g);block(g,box,gullMaterial,[0,0,.04],[.34,.12,.18],false);const wings=[];for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.x=side*.1;g.add(pivot);block(pivot,box,gullMaterial,[side*.58,0,0],[1.15,.09,.22],false);wings.push({pivot,side})}gulls.push({g,wings,x,y,z,phase:i*1.23})}
    function boat(x,z,color){const g=new THREE.Group();g.position.set(x,-.1,z);scene.add(g);boats.push({g,baseY:-.1,phase:x*.01+z*.01});block(g,box,mat(color),[0,.25,0],[12,1.2,4],false);block(g,box,mat('#e8dfcf'),[0,1.25,0],[4,1.2,2.7],false);block(g,box,mat('#273b3d'),[0,1.3,-1.4],[2.4,.65,.05],false);block(g,box,mat('#e9e4d8'),[0,2.1,0],[.15,1.1,.15],false)}boat(-330,-285,'#d98b67');boat(0,-380,'#547f80');boat(330,-300,'#d2c08f');

    // Player and pedestrians use simple, readable low-poly silhouettes.
    const personTorsoGeometry=new THREE.CylinderGeometry(.25,.19,.53,16),personHipGeometry=new THREE.CylinderGeometry(.19,.17,.18,14),personLegGeometry=new THREE.CylinderGeometry(.105,.075,.76,12),personSleeveGeometry=new THREE.CylinderGeometry(.086,.07,.32,12),personForearmGeometry=new THREE.CylinderGeometry(.07,.055,.2,12),personNeckGeometry=new THREE.CylinderGeometry(.075,.08,.12,12),personHairGeometry=new THREE.SphereGeometry(1,16,12,0,Math.PI*2,0,Math.PI*.55),personMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.88}),personGeometryCache=new Map();
    function makePersonGeometry(shirt,pants,skin){
      const key=[shirt,pants,skin].join('|');if(personGeometryCache.has(key))return personGeometryCache.get(key);
      function combine(parts){const geometries=parts.map(([source,pos,scale,color])=>{const geo=source.index?source.toNonIndexed():source.clone();geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos),new THREE.Quaternion(),new THREE.Vector3(...scale)));const tint=new THREE.Color(color),colors=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<colors.length;i+=3){colors[i]=tint.r;colors[i+1]=tint.g;colors[i+2]=tint.b}geo.setAttribute('color',new THREE.BufferAttribute(colors,3));return geo}),merged=mergeGeometries(geometries);for(const geometry of geometries)geometry.dispose();return merged}
      const body=combine([[personTorsoGeometry,[0,1.18,0],[1,1,.68],shirt],[personHipGeometry,[0,.9,0],[1,1,.78],pants],[personNeckGeometry,[0,1.49,0],[1,1,1],skin],[sphere,[0,1.67,0],[.145,.185,.14],skin],[personHairGeometry,[0,1.68,-.008],[.151,.185,.146],'#49382e'],...[-1,1].map(side=>[sphere,[side*.057,1.69,.133],[.014,.017,.009],'#282c2b'])]),leg=combine([[personLegGeometry,[0,-.38,0],[1,1,.9],pants],[sphere,[0,-.805,.045],[.105,.065,.17],'#272b2b']]),arm=combine([[personSleeveGeometry,[0,-.16,0],[1,1,.95],shirt],[personForearmGeometry,[0,-.42,0],[1,1,.95],skin],[sphere,[0,-.55,0],[.06,.075,.055],skin]]);
      const result={body,leg,arm};personGeometryCache.set(key,result);return result
    }
    function person(shirt='#d6bc99',pants='#333e3c',skin='#c98763') {
      const g=new THREE.Group(),geometry=makePersonGeometry(shirt,pants,skin),legs=[],arms=[];
      block(g,geometry.body,personMaterial,[0,0,0],[1,1,1]);
      for(const side of [-1,1]){
        const leg=new THREE.Group();leg.position.set(side*.105,.87,0);g.add(leg);block(leg,geometry.leg,personMaterial,[0,0,0],[1,1,1]);legs.push(leg);
        const arm=new THREE.Group();arm.position.set(side*.28,1.4,0);g.add(arm);block(arm,geometry.arm,personMaterial,[0,0,0],[1,1,1]);arms.push(arm);
      }
      return {group:g,legs,arms};
    }
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const shadowCtx=shadowCanvas.getContext('2d'),shadowGrad=shadowCtx.createRadialGradient(64,64,8,64,64,62);shadowGrad.addColorStop(0,'rgba(16,22,20,.3)');shadowGrad.addColorStop(.55,'rgba(16,22,20,.14)');shadowGrad.addColorStop(1,'rgba(16,22,20,0)');shadowCtx.fillStyle=shadowGrad;shadowCtx.fillRect(0,0,128,128);const shadowTex=new THREE.CanvasTexture(shadowCanvas),shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
    function groundShadow(w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadowMat);m.rotation.x=-Math.PI/2;m.position.y=.068;scene.add(m);return m}
    const avatar=person('#d9d2bb','#344149','#bd8060');avatar.group.position.set(DEFAULT_NEW_GAME_START.player.x,terrainHeight(DEFAULT_NEW_GAME_START.player.x,DEFAULT_NEW_GAME_START.player.z),DEFAULT_NEW_GAME_START.player.z);scene.add(avatar.group);const avatarShadow=groundShadow(2.4,3.2);
    const car=new THREE.Group();scene.add(car);car.position.set(DEFAULT_NEW_GAME_START.vehicle.x,terrainHeight(DEFAULT_NEW_GAME_START.vehicle.x,DEFAULT_NEW_GAME_START.vehicle.z),DEFAULT_NEW_GAME_START.vehicle.z);car.rotation.y=DEFAULT_NEW_GAME_START.vehicle.yaw;car.rotation.order='YXZ';const carBodyRoot=new THREE.Group();car.add(carBodyRoot);const carShadow=groundShadow(3.8,5.5);const damageSmoke=[];for(let i=0;i<5;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.32,7,5),new THREE.MeshBasicMaterial({color:'#515a58',transparent:true,opacity:.2,depthWrite:false}));puff.position.set((i%2-.5)*.24,1.2+i*.16,2.35+i*.2);puff.visible=false;carBodyRoot.add(puff);damageSmoke.push(puff)}
    const plane=new THREE.Group();scene.add(plane);plane.position.set(510,0,742);plane.rotation.y=0;let lastPlaneLand={x:510,z:742,yaw:0};const planeShadow=groundShadow(8,12),planeDamageSmoke=[];for(let i=0;i<5;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.38,7,5),new THREE.MeshBasicMaterial({color:'#666b68',transparent:true,opacity:.18,depthWrite:false}));puff.position.set((i%2-.5)*.28,1.18+i*.14,2.5+i*.18);puff.visible=false;plane.add(puff);planeDamageSmoke.push(puff)}
    const planeBody=mat('#e8e1c9',.52),planeAccent=mat('#c94f48',.48),propMat=mat('#5d6560',.42),planeGlass=new THREE.MeshStandardMaterial({color:'#5d8584',roughness:.2,metalness:.12,transparent:true,opacity:.62,side:THREE.DoubleSide});
    block(plane,new THREE.CylinderGeometry(.42,.58,5.1,10),planeBody,[0,1.15,0],[1,1,1],true).rotation.x=Math.PI/2;
    block(plane,box,planeBody,[0,1.35,0],[8.4,.18,1.5]);block(plane,box,planeAccent,[0,1.47,.08],[2.4,.08,1.18],false);
    block(plane,box,mat('#303b39'),[0,1.28,-.47],[.42,.17,.58],false);const pilotHead=new THREE.Mesh(sphere,mat('#bd8060'));pilotHead.position.set(0,1.55,-.56);pilotHead.scale.set(.2,.23,.2);plane.add(pilotHead);block(plane,sphere,mat('#473b32'),[0,1.68,-.57],[.21,.1,.22],false);const cockpitDome=new THREE.Mesh(new THREE.SphereGeometry(1,14,10,0,Math.PI*2,0,Math.PI/2),planeGlass);cockpitDome.position.set(0,1.38,-.5);cockpitDome.scale.set(.68,.82,1.05);plane.add(cockpitDome);block(plane,box,planeAccent,[0,1.39,-.5],[1.28,.07,1.83],false);block(plane,box,planeBody,[0,2.04,-.51],[.075,.09,1.62],false);
    block(plane,box,planeBody,[0,1.45,2.05],[2.1,.14,.62]);block(plane,box,planeBody,[0,1.8,2.24],[.17,.85,.55]);
    block(plane,box,planeAccent,[0,1.19,-2.48],[.16,.12,.48]);block(plane,box,planeBody,[0,2.08,-2.28],[.16,1.35,.6]);
    const planeProp=new THREE.Group();planeProp.position.set(0,1.15,-2.78);plane.add(planeProp);block(planeProp,box,propMat,[0,0,0],[.12,1.8,.08],false);block(planeProp,box,propMat,[0,0,0],[.12,1.8,.08],false).rotation.z=Math.PI/2;
    const planeTire=mat('#242828');for(const x of [-1.6,1.6])block(plane,cyl,planeTire,[x,.36,.2],[.18,.55,.55],false).rotation.z=Math.PI/2;
    const paint=mat('#d6774f',.34), glass=new THREE.MeshStandardMaterial({color:'#23383a',roughness:.25,metalness:.12,transparent:true,opacity:.9,side:THREE.DoubleSide}), tire=mat('#242828',.78);
    const headLamp=new THREE.MeshStandardMaterial({color:'#fff1bd',emissive:'#ffe3a0',emissiveIntensity:.1}),tailLamp=new THREE.MeshStandardMaterial({color:'#b64d3b',emissive:'#e74e37',emissiveIntensity:.1}),brakeLamp=new THREE.MeshStandardMaterial({color:'#ff564d',emissive:'#ff2d22',emissiveIntensity:.12});
    function vehicleProfileGeometry(points,width){const shape=new THREE.Shape();for(let i=0;i<points.length;i++){const [z,y]=points[i],x=-z;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)}const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.028,curveSegments:4});geometry.rotateY(Math.PI/2);geometry.translate(-width/2,0,0);geometry.computeBoundingSphere();return geometry}
    function vehicleWindowGeometry(points,width,side){const shape=new THREE.Shape();for(let i=0;i<points.length;i++){const [z,y]=points[i],x=side>0?-z:z;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)}const geometry=new THREE.ShapeGeometry(shape);geometry.rotateY(side>0?Math.PI/2:-Math.PI/2);geometry.translate(side*(width/2+.014),0,0);return geometry}
    function vehicleWindscreenGeometry(points){const geometry=new THREE.BufferGeometry(),a=new THREE.Vector3(...points[0]),b=new THREE.Vector3(...points[1]),c=new THREE.Vector3(...points[2]),normal=b.sub(a).cross(c.sub(a)).normalize(),meanZ=points.reduce((sum,point)=>sum+point[2],0)/points.length;if(normal.z*meanZ<0)normal.negate();const positions=new Float32Array(points.flatMap(point=>new THREE.Vector3(...point).addScaledVector(normal,.035).toArray())),uvs=new Float32Array([0,0,1,0,1,1,0,1]);geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry}
    const chrome=mat('#b9b8aa',.38),rubberTrim=mat('#333837',.65),carWheels=[],carWheelPivots=[],carFrontWheels=[],carFrontWheelPivots=[],carBrakeLamps=[],classBodyGroups={};
    for(const vehicleClass of VEHICLE_CLASSES){
      const style=getVehicleBodyStyle(vehicleClass.id),profile=getVehicleMeshProfile(vehicleClass.id),group=new THREE.Group();carBodyRoot.add(group);
      const body=new THREE.Mesh(vehicleProfileGeometry(profile.body,style.body[0]),paint),cabin=new THREE.Mesh(vehicleProfileGeometry(profile.cabin,style.cabin[0]),paint);body.castShadow=body.receiveShadow=cabin.castShadow=cabin.receiveShadow=true;group.add(body,cabin);
      for(const side of [-1,1])for(const pane of profile.sideWindows){
        const windowMesh=new THREE.Mesh(vehicleWindowGeometry(pane,style.cabin[0],side),glass);windowMesh.castShadow=false;windowMesh.receiveShadow=true;group.add(windowMesh);
        const points=pane.map(([z,y])=>new THREE.Vector3(side>0?-z:z,y,0)),frameGeometry=new THREE.BufferGeometry().setFromPoints(points);frameGeometry.rotateY(side>0?Math.PI/2:-Math.PI/2);frameGeometry.translate(side*(style.cabin[0]/2+.02),0,0);group.add(new THREE.LineLoop(frameGeometry,new THREE.LineBasicMaterial({color:'#202c2d',transparent:true,opacity:.8})));
      }
      for(const points of profile.windscreens){const windshield=new THREE.Mesh(vehicleWindscreenGeometry(points),glass);windshield.castShadow=false;windshield.receiveShadow=true;group.add(windshield)}
      for(const part of style.extras)block(group,box,part.material==='chrome'?chrome:paint,part.position,part.size);
      for(const side of [-1,1]){block(group,box,chrome,[side*(style.cabin[0]/2+.095),1.12,-.82],[.16,.1,.2],false);block(group,box,chrome,[side*(style.body[0]/2+.025),.96,.3],[.035,.045,.2],false)}
      classBodyGroups[vehicleClass.id]=group;
    }
    block(carBodyRoot,box,chrome,[0,.48,-2.09],[1.88,.13,.09],false);block(carBodyRoot,box,chrome,[0,.48,2.09],[1.88,.13,.09],false);
    const roundWheelGeometry=new THREE.CylinderGeometry(.5,.5,1,VEHICLE_WHEEL_RADIAL_SEGMENTS),wheelHubGeometry=new THREE.CylinderGeometry(.5,.5,1,32),wheelRimGeometry=new THREE.TorusGeometry(.245,.018,8,32),wheelHubMaterial=mat('#9da49d',.4);for(const x of [-1,1])for(const z of [-1.3,1.3]){const pivot=new THREE.Group();pivot.position.set(x,VEHICLE_WHEEL_CENTER_Y_METERS,z);car.add(pivot);carWheelPivots.push(pivot);const wheel=new THREE.Group();pivot.add(wheel);const rubber=block(wheel,roundWheelGeometry,tire,[0,0,0],[VEHICLE_WHEEL_RADIUS_METERS*2,.32,VEHICLE_WHEEL_RADIUS_METERS*2]);rubber.rotation.z=Math.PI/2;for(const side of [-1,1]){const hub=block(wheel,wheelHubGeometry,wheelHubMaterial,[side*.17,0,0],[.34,.035,.34]);hub.rotation.z=Math.PI/2;const rim=new THREE.Mesh(wheelRimGeometry,chrome);rim.position.x=side*.185;rim.rotation.y=Math.PI/2;wheel.add(rim)}carWheels.push(wheel);if(z<0){carFrontWheels.push(wheel);carFrontWheelPivots.push({pivot,side:x<0?'left':'right'})}}
    const carBeams=[];for(const x of [-.68,.68]){block(carBodyRoot,box,headLamp,[x,.85,-2.07],[.38,.22,.05],false);block(carBodyRoot,box,tailLamp,[x,.85,2.07],[.38,.2,.05],false);const brake=block(carBodyRoot,box,brakeLamp,[x*.78,.87,2.075],[.22,.16,.055],false);carBrakeLamps.push(brake);const beam=new THREE.SpotLight('#ffe7b0',0,55,.4,.75,2);beam.position.set(x,.86,-2.08);beam.target.position.set(x,.15,-22);carBodyRoot.add(beam,beam.target);carBeams.push(beam);}window.__headlightState=()=>carBeams.map(beam=>({intensity:beam.intensity,position:beam.getWorldPosition(new THREE.Vector3()).toArray(),target:beam.target.getWorldPosition(new THREE.Vector3()).toArray()}));window.__carVisualState=()=>({wheelSpin:carWheels.map(wheel=>wheel.rotation.x),frontSteer:carFrontWheelPivots.map(({pivot})=>pivot.rotation.y),wheelScales:carWheels.map(wheel=>wheel.getWorldScale(new THREE.Vector3()).toArray()),wheelPositions:carWheelPivots.map(pivot=>pivot.getWorldPosition(new THREE.Vector3()).toArray()),bodyScale:carBodyRoot.scale.toArray(),brakeLight:brakeLamp.emissiveIntensity,brakeLamps:carBrakeLamps.length,wheelRadialSegments:roundWheelGeometry.parameters.radialSegments,wheelRadius:VEHICLE_WHEEL_RADIUS_METERS,wheelCenterY:VEHICLE_WHEEL_CENTER_Y_METERS});
    let activeVehicleClass=getVehicleClass('sedan');function setFrontWheelSteering(steer){const angles=ackermannSteeringAngles(steer,activeVehicleClass.wheelbase,2*activeVehicleClass.widthScale,.48);for(const {pivot,side} of carFrontWheelPivots)pivot.rotation.y=angles[side]}function applyVehicleClass(vehicleClass){activeVehicleClass=typeof vehicleClass==='string'?getVehicleClass(vehicleClass):vehicleClass;paint.color.set(activeVehicleClass.paint);carBodyRoot.scale.set(activeVehicleClass.widthScale,activeVehicleClass.heightScale,activeVehicleClass.lengthScale);carShadow.scale.set(activeVehicleClass.widthScale,activeVehicleClass.lengthScale,1);for(const pivot of carWheelPivots){const side=Math.sign(pivot.position.x),front=pivot.position.z<0;pivot.position.set(side*activeVehicleClass.widthScale,VEHICLE_WHEEL_CENTER_Y_METERS*activeVehicleClass.heightScale,(front?-1:1)*activeVehicleClass.wheelbase/2)}for(const wheel of carWheels)wheel.scale.setScalar(activeVehicleClass.heightScale);for(const[id,group]of Object.entries(classBodyGroups))group.visible=id===activeVehicleClass.id;vehicleAudio.configureCar(activeVehicleClass.audio)}applyVehicleClass('sedan');window.__vehicleClassProbe=()=>({id:activeVehicleClass.id,label:activeVehicleClass.label,position:{x:car.position.x,z:car.position.z},yaw:car.rotation.y,exitPoint:carExitPosition(),widthScale:activeVehicleClass.widthScale,heightScale:activeVehicleClass.heightScale,lengthScale:activeVehicleClass.lengthScale,bodyStyle:getVehicleBodyStyle(activeVehicleClass.id),wheelbase:activeVehicleClass.wheelbase,topSpeed:activeVehicleClass.topSpeed,acceleration:activeVehicleClass.acceleration,massKg:activeVehicleClass.massKg,visibleDetails:Object.entries(classBodyGroups).filter(([,group])=>group.visible).map(([id])=>id),audio:{...activeVehicleClass.audio}});
    const npcs=[]; const shirts=['#e5ac71','#8baca3','#d38f7b','#b8b7d1','#cecebd','#7d9cbb','#e3d1a8','#a8bd81'];
    function clearPedestrianPoint(x,z,clearance=.35){return walkableLand(x,z)&&!nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,clearance,{y:terrainHeight(x,z),height:1.8}))}
    const npcNames=['Lola Reyes','Manny Cruz','Rosa Marín','Eddie Vega','Carmen Sol','Nico Flores','Valentina Ruiz','Tomás Rivera','Mia Santos','Rafi Torres','Elena Costa','Jules Navarro','Mateo Álvarez','Sofía Morales','Daniel Ortega','Lucía Herrera','Gabriel Castillo','Isabel Fuentes','Diego Rojas','Ana Beltrán','Rafael Domínguez','Camila Pérez','Marco Vidal','Paula Estrada','Javier Mendoza','Teresa León','Bruno Salazar','Carla Jiménez','Emilio Duarte','Natalia Campos','Luis Mendoza','Andrea Molina','Sergio Dávila','Elena Paredes','Raúl Acosta','Beatriz Soto','Felipe Navarro','Victoria Ríos','Esteban Cruz','Pilar Cortés','Joaquín Flores','Marta Ibáñez','Orlando Reyes','Eva Marín','Ricardo Solís','Diana Cordero','Nicolás Farías','Mónica Cabrera','Andrés Ponce','Clara Benítez','Santiago Mora','Laura Escobar','Tomás Medina','Inés Valdés'],airportNames=['Harper Mills','Luis Vega','Asha Cole','Mark Bell'];
    const npcTalk=[['The boardwalk is best just before sunset.','Try the little café by the palms.'],['I have lived here since the old ferry days.','The city keeps growing north.'],['They say the pier wheel lights up at midnight.','I still come here every evening.'],['Watch the cross streets. Drivers get impatient.','The downtown fountain is a nice quiet spot.'],['The cranes never stop moving, even after dark.','My shift ends when the last container is sealed.'],['Pilots say the coast looks like a ribbon from up there.','Keep the runway clear when the beacon is on.'],['The motel pool stays open late.','The causeway lamps make the ride home easy.'],['They play live music near the marina on Fridays.','Ask for the ginger-lime soda.']];
    const extraTalk=[['I heard the ferry horn before sunrise.','The old pier still handles short hops.'],['Take Palm Avenue north if you need the airfield.','The coast road moves quicker after dusk.'],['The art-deco theater was painted coral last spring.','Its sign flickers when rain rolls in.'],['The fountain runs clear after the early shift.','The benches by the palms stay shaded.'],['I rent a room above the marina café.','Watch the tide along the east walk.'],['The streetcar stopped years ago.','You can still see its rails by the courthouse.'],['The hotel rooftop catches the last light.','Beach umbrellas come down at sunset.'],['Someone painted a blue fish under the bridge.','Ferry crews say it brings good luck.'],['There is a produce stall at the morning market.','The guava soda sells out first.'],['Keep the bay on your left to find Ocean Drive.','The city grid can be confusing after dark.'],['I saw gulls circling by Pier Lights.','The wheel operator keeps the cabins level.'],['Keep clear of the container cranes.','Their arms swing wider than they look.'],['The airfield hires extra hands for holiday runs.','The ridge glows pink at dawn.'],['My cousin runs the hotel pool kiosk.','The lime soda is better with ginger.']];
    const keyTalk=[['The motel pool stays open late.','The causeway lamps make the ride home easy.'],['The water is calm before sunrise.','Those cabins rent by the week.'],['Walk the far beach if you want some quiet.','The pier is closer than it looks.'],['The lighthouse beacon sweeps the eastern shore at night.','You can follow its light back to the causeway.'],['The tide is out by the eastern huts.','I can see the wheel from here at night.'],['Pilots say the coast looks like a ribbon from up there.','The airport is a quick flight north.'],['Try the side dock before the tour boats arrive.','The beach huts fill up every holiday.'],['There is music at the motel on Fridays.','The causeway is the easiest walk into town.'],['The lifeguard kiosk is almost always open.','The southern cove stays warm after sunset.'],['The ocean looks brighter from the northern pier.','The downtown fountain is a long walk away.']];
    const airportTalk=[['Runway twelve is clear. The wind is coming off the bay.','Keep the nose level until you clear the palms.'],['The climb-out gives you the whole coast.','The lighthouse is our night reference.'],['The fuel truck comes around at five.','Crosswinds pick up just after sunset.'],['I ferry parts between the airport and the port.','The mountain line turns pink at dawn.']],neighborhoodTalk={
      neon:[extraTalk[2],extraTalk[5],extraTalk[7],npcTalk[2]],
      downtown:[npcTalk[3],extraTalk[3],extraTalk[5],extraTalk[8],extraTalk[9],extraTalk[1]],
      port:[npcTalk[4],extraTalk[11],extraTalk[0],extraTalk[7]],
      heights:[['The palms keep this porch cool in the late afternoon.','Most homes on this block have been here for generations.'],['The bay road stays quiet after the last ferry.','The lookout is uphill past the pale roofs.'],['The morning market is a short walk from here.','I can see the lighthouse on a clear night.']],
      marina:[extraTalk[0],extraTalk[4],extraTalk[7],npcTalk[1]]
    };function districtTalk(x,z,index){const district=x< -215&&z>250?'port':x>210&&z>460?'heights':z<360&&x<0?'neon':z<330?'downtown':'marina',lines=neighborhoodTalk[district];return lines[index%lines.length]}
    for(let i=0;i<58;i++){let p=person(shirts[i%shirts.length],i%2?'#475353':'#3e4648');if(i<16)p.group.position.set((i<8?-1:1)*(29+(i%8)*2),0,(i%3===0?-21:21));else if(i<44){const route=i-16,z=[110,130,210,230,310,330,410,430,510,530][route%10];p.group.position.set(-350+(route*83)%700,0,z)}else if(i<54){const route=i-44,beachWalk=[[105,-600],[142,-642],[179,-684],[216,-600],[253,-642],[140,-684],[309,-680],[331,-680],[309,-700],[331,-700]][route];p.group.position.set(beachWalk[0],0,beachWalk[1])}else{const airportWalk=[[482,690],[490,705],[465,700],[495,720]][i-54];p.group.position.set(airportWalk[0],0,airportWalk[1])}if(!clearPedestrianPoint(p.group.position.x,p.group.position.z)){for(let radius=2;radius<=20;radius+=2){const offsets=[[0,-radius],[radius,0],[0,radius],[-radius,0],[radius*.7,-radius*.7],[radius*.7,radius*.7],[-radius*.7,radius*.7],[-radius*.7,-radius*.7]],safe=offsets.map(([dx,dz])=>({x:p.group.position.x+dx,z:p.group.position.z+dz})).find(q=>clearPedestrianPoint(q.x,q.z));if(safe){p.group.position.set(safe.x,0,safe.z);break}}}p.group.rotation.y=i%2?Math.PI:0;scene.add(p.group);const lines=i>=54?airportTalk[i-54]:i>=44?keyTalk[(i-44)%keyTalk.length]:districtTalk(p.group.position.x,p.group.position.z,i);npcs.push({p,name:i>=54?airportNames[i-54]:npcNames[i%npcNames.length],lines,origin:p.group.position.clone(),phase:i*.71,speed:.48+(i%5)*.08,dir:i%2?1:-1,stunnedUntil:0});}
    // Autonomous traffic follows the avenue, with unique colors and speeds.
    const dockGuide=person('#f1cf8a','#42504a','#ba8060');dockGuide.group.position.set(188,0,-438);dockGuide.group.rotation.y=Math.PI;scene.add(dockGuide.group);npcs.push({p:dockGuide,name:'Rafael Torres',lines:['The east channel stays clear if you keep outside the island reef.','Bring the boat around the palms and check the green buoy.'],origin:dockGuide.group.position.clone(),phase:5.2,speed:.42,dir:1,stunnedUntil:0});
    const ferryAgent=person('#dec28f','#355866','#b57c61');ferryAgent.group.position.set(-120,0,-264);ferryAgent.group.rotation.y=Math.PI;scene.add(ferryAgent.group);npcs.push({p:ferryAgent,name:'Noah Bennett',lines:['The Bay Line loops past Port Azure and the island channel.','Last boat comes through after the streetlights switch on.'],origin:ferryAgent.group.position.clone(),phase:9.1,speed:.28,dir:1,stunnedUntil:0});
    window.__ferryPierProbe=()=>({agent:{name:'Noah Bennett',position:ferryAgent.group.position.toArray(),walkable:walkableLand(ferryAgent.group.position.x,ferryAgent.group.position.z)},deck:{walkable:walkableLand(-120,-278),approach:walkableLand(-120,-256),waterEdge:boatInWater(-120,-300)},discovery:scenicSpots.find(s=>s.name==='Port Azure Bay Line')?.found===true,distance:Math.hypot(avatar.group.position.x+120,avatar.group.position.z+278)});
    const traffic=[]; const trafficColors=['#557b7a','#d5c98d','#788aa1','#ba6753','#e6e0d0'];
    function trafficBox(w,h,d,x,y,z){const geometry=new THREE.BoxGeometry(w,h,d).toNonIndexed();geometry.translate(x,y,z);return geometry}
    function combineTraffic(parts){const merged=mergeGeometries(parts);for(const part of parts)part.dispose();return merged}
    const trafficProfile=VEHICLE_MESH_PROFILES.sedan,trafficBodyGeometry=vehicleProfileGeometry(trafficProfile.body,1.85),trafficCabinGeometry=vehicleProfileGeometry(trafficProfile.cabin,1.55),trafficTrimMaterial=mat('#303b3a',.55),trafficTrimGeometry=combineTraffic([trafficBox(1.7,.1,.1,0,.46,-1.87),trafficBox(1.7,.1,.1,0,.46,1.87),...[-1,1].flatMap(side=>[trafficBox(.18,.1,.27,side*.99,1.04,-.72),trafficBox(.035,.49,.08,side*.78,1.13,0)])]),trafficFrontLightsGeometry=combineTraffic([-1,1].map(side=>trafficBox(.32,.16,.035,side*.58,.58,-1.855))),trafficRearLightsGeometry=combineTraffic([-1,1].map(side=>trafficBox(.32,.16,.035,side*.58,.58,1.855)));
    const trafficHeadlights=[],trafficWheelGeometry=new THREE.CylinderGeometry(.31,.31,.22,VEHICLE_WHEEL_RADIAL_SEGMENTS),trafficHubGeometry=new THREE.CylinderGeometry(.14,.14,.025,32),trafficHubMaterial=mat('#b9c0bc',.45);
    function trafficCar(x,z,dir,i,axis='x',register=true){const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=axis==='x'?(dir>0?-Math.PI/2:Math.PI/2):(dir>0?Math.PI:0);const shapes=[[1,1,1],[1.12,.92,.88],[.9,1.3,1.25],[1.08,1.06,1.18]];g.scale.set(...shapes[i%shapes.length]);const col=mat(trafficColors[i%trafficColors.length],.42);block(g,trafficBodyGeometry,col,[0,0,0],[1,1,1]);block(g,trafficCabinGeometry,glass,[0,0,0],[1,1,1],false);block(g,trafficTrimGeometry,trafficTrimMaterial,[0,0,0],[1,1,1],false);const lights=new THREE.MeshStandardMaterial({color:'#fff0bc',emissive:'#ffe09a',emissiveIntensity:.08}),brakes=new THREE.MeshStandardMaterial({color:'#b64d3b',emissive:'#e84e38',emissiveIntensity:.08});trafficHeadlights.push(lights);block(g,trafficFrontLightsGeometry,lights,[0,0,0],[1,1,1],false);block(g,trafficRearLightsGeometry,brakes,[0,0,0],[1,1,1],false);const wheels=[];for(const xx of [-1,1])for(const zz of [-1.15,1.15]){const wheel=block(g,trafficWheelGeometry,tire,[xx*.95,.31,zz],[1,1,1]);wheel.rotation.z=Math.PI/2;wheels.push(wheel);const hub=block(g,trafficHubGeometry,trafficHubMaterial,[xx*1.075,.31,zz],[1,1,1],false);hub.rotation.z=Math.PI/2;}const speed=5+i%4*1.2;const vehicle={id:(register?'npc-traffic-':'road-traffic-')+i,classId:VEHICLE_CLASSES[i%VEHICLE_CLASSES.length].id,g,dir,speed,currentSpeed:speed,axis,brakes,wheels,stopped:false,braking:false};if(register)traffic.push(vehicle);return vehicle;}
    const westbrookArterialIds=['ring-westbrook-golden-valley','west-cape-westbrook','westbrook-downtown-arterial','downtown-port-truck-route'],westbrookTrafficGraph=createLocalTrafficGraph([...WESTBROOK_STREETS,...selectRoadsBySourceIds(ROAD_EDGES,westbrookArterialIds)]),westbrookLocalSegments=westbrookTrafficGraph.segments.filter(segment=>segment.roadId.startsWith('local-westbrook-')),westbrookTraffic=Array.from({length:24},(_,i)=>{const local=i<20,segment=local?westbrookLocalSegments[Math.floor(i*westbrookLocalSegments.length/20)]:westbrookTrafficGraph.segments.find(segment=>(segment.sourceRoadId??segment.roadId)===westbrookArterialIds[i-20]&&segment.length>40),state=createLocalTrafficState(segment,.3+(i%2)*.35,i),vehicle=trafficCar(0,0,1,i,'x',false);state.localOnly=local;vehicle.route=state;vehicle.trafficRegion='westbrook';vehicle.speed=30+(i%4)*8;vehicle.currentSpeed=Math.min(vehicle.speed,segment.speedLimitKph*.72/3.6);return vehicle});
    const cityTrafficRegions=['downtown','neon-mile','port-azure'],urbanSignalRegions=[...cityTrafficRegions,'westbrook'],citySignalRoads=ROAD_EDGES.filter(edge=>urbanSignalRegions.includes(edge.from)),citySignalPlan=createTrafficSignalPlan(ROAD_EDGES,{regionIds:urbanSignalRegions}),citySignalControls=new Map(citySignalPlan.map(control=>[control.key,control])),cityTrafficGraph=createLocalTrafficGraph(citySignalRoads),cityTrafficByRegion=new Map(cityTrafficRegions.map(region=>[region,cityTrafficGraph.segments.filter(segment=>segment.roadId.startsWith('local-'+region+'-')&&segment.length>30)])),cityTrafficPerRegion=27,cityTrafficAssignments=createRegionalTrafficAssignments(cityTrafficByRegion,cityTrafficPerRegion,24),cityTraffic=cityTrafficAssignments.map(({segment,fraction,id,regionId})=>{const state=createLocalTrafficState(segment,fraction,id),vehicle=trafficCar(0,0,1,id,'x',false);state.localOnly=true;vehicle.route=state;vehicle.trafficRegion=regionId;vehicle.speed=20+(id%4)*3;vehicle.currentSpeed=Math.min(vehicle.speed,segment.speedLimitKph*.72/3.6);return vehicle}),roadTraffic=[...westbrookTraffic,...cityTraffic];
    // Seed a faster and a slower driver on each of four long arterial stretches.
    const arterialSpans=cityTrafficGraph.segments.filter(s=>supportsPassing(s)&&s.length>400)
      .sort((a,b)=>b.length-a.length).slice(0,4);
    for(const segment of arterialSpans){
      for(const slow of [false,true]){
        const id=roadTraffic.length,vehicle=trafficCar(0,0,1,id,'x',false);
        vehicle.route=createLocalTrafficState(segment,.3+(slow?65/segment.length:0),id);
        vehicle.trafficRegion='arterial';
        vehicle.speed=vehicle.currentSpeed=segment.speedLimitKph*(slow ? .13 : .2);
        roadTraffic.push(vehicle);
      }
    }
    const stopSignRegions=['golden-valley','redstone','silver-lake','pinewood','northern-range','west-cape','palm-heights','san-amaro-airfield','starfish-key'];
    const roundaboutYieldPlan=createRoundaboutYieldPlan(ROAD_EDGES),roundaboutYieldControls=new Map(roundaboutYieldPlan.map(control=>[control.key,control]));
    const ruralStopRoads=ROAD_EDGES.filter(edge=>stopSignRegions.includes(edge.from)||stopSignRegions.includes(edge.to));
    const ruralStopPlan=createRuralStopPlan(ruralStopRoads,{regionIds:stopSignRegions});
    const ruralStopControls=new Map(ruralStopPlan.map(control=>[control.key,control]));
    const ruralStopSignsByChunk=new Map();
    for(const control of ruralStopPlan)for(const approach of control.approaches){
      const node=worldToLegacy(control.x,control.z);
      const neighbor=worldToLegacy(control.x+approach.outward.x,control.z+approach.outward.z);
      const placement=ruralStopSignPlacement(node,{...approach,outward:{x:neighbor.x-node.x,z:neighbor.z-node.z}});
      const world=legacyToWorld(placement.x,placement.z);
      const address=chunkAddress(world.x,world.z);
      if(!address)continue;
      const key=`${address.column}:${address.row}`,bucket=ruralStopSignsByChunk.get(key)||[];
      bucket.push({x:placement.x,z:placement.z,y:terrainHeight(placement.x,placement.z),yaw:placement.yaw});
      ruralStopSignsByChunk.set(key,bucket);
    }
    const signalPoleGeometry=new THREE.CylinderGeometry(.075,.105,1,8),signalHeadGeometry=new THREE.BoxGeometry(.44,1.04,.52),signalLensGeometry=new THREE.SphereGeometry(.12,10,8),urbanSignalPoleMesh=new THREE.InstancedMesh(signalPoleGeometry,signalPost,citySignalPlan.reduce((sum,control)=>sum+control.approaches.length,0)),urbanSignalHeadMesh=new THREE.InstancedMesh(signalHeadGeometry,signalHousing,urbanSignalPoleMesh.count),signalLensColors=['#ff4b3e','#ffd05a','#55ed8a'].map(color=>new THREE.Color(color)),signalLensOffColors=['#281714','#28200e','#14251a'].map(color=>new THREE.Color(color)),signalLensMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),urbanSignalLensMeshes=signalLensColors.map(()=>new THREE.InstancedMesh(signalLensGeometry,signalLensMaterial,urbanSignalPoleMesh.count)),citySignalLights=[],signalDummy=new THREE.Object3D();
    urbanSignalPoleMesh.name='urban-traffic-signal-poles';urbanSignalHeadMesh.name='urban-traffic-signal-heads';
    let signalIndex=0;
    for(const site of planTrafficSignalSites(citySignalPlan,ROAD_EDGES)){
      const {control,approach}=site, {x,z}=worldToLegacy(site.x,site.z);
      const outward={x:approach.outward.x,z:WORLD_MANIFEST.legacyOrigin.reflectZ ? -approach.outward.z : approach.outward.z};
      const y=terrainHeight(x,z),yaw=Math.atan2(outward.x,outward.z);
      citySignalLights.push({control,outward,phaseDirection:approach.outward,x,y,z,yaw,index:signalIndex,renderIndex:-1,state:null});signalIndex++;
    }
    for(const [index,mesh] of [urbanSignalPoleMesh,urbanSignalHeadMesh,...urbanSignalLensMeshes].entries())registerWorldFrustumMesh(mesh,index===0?'traffic signal poles':index===1?'traffic signal heads':'traffic signal lenses','signals:dynamic');
    const ruralStopSignCanvas=document.createElement('canvas');ruralStopSignCanvas.width=256;ruralStopSignCanvas.height=256;const ruralStopSignContext=ruralStopSignCanvas.getContext('2d');ruralStopSignContext.clearRect(0,0,256,256);const drawStopOctagon=(radius,color)=>{ruralStopSignContext.beginPath();for(let i=0;i<8;i++){const angle=Math.PI/8+i*Math.PI/4,x=128+Math.cos(angle)*radius,y=128+Math.sin(angle)*radius;if(i===0)ruralStopSignContext.moveTo(x,y);else ruralStopSignContext.lineTo(x,y)}ruralStopSignContext.closePath();ruralStopSignContext.fillStyle=color;ruralStopSignContext.fill()};drawStopOctagon(120,'#fffdf4');drawStopOctagon(108,'#b52227');ruralStopSignContext.fillStyle='#fffdf4';ruralStopSignContext.font='700 48px Arial,sans-serif';ruralStopSignContext.textAlign='center';ruralStopSignContext.textBaseline='middle';ruralStopSignContext.fillText('STOP',128,130);const ruralStopSignTexture=new THREE.CanvasTexture(ruralStopSignCanvas);ruralStopSignTexture.colorSpace=THREE.SRGBColorSpace;const ruralStopPoleGeometry=new THREE.CylinderGeometry(.035,.055,1,8),ruralStopBoardGeometry=new THREE.PlaneGeometry(1,1),ruralStopPoleMaterial=mat('#515650',.72),ruralStopBoardMaterial=new THREE.MeshBasicMaterial({map:ruralStopSignTexture,transparent:true,side:THREE.DoubleSide,toneMapped:false});
    function addRuralStopSigns(group,chunkKey){const sites=ruralStopSignsByChunk.get(chunkKey)||[];if(!sites.length)return;const poles=new THREE.InstancedMesh(ruralStopPoleGeometry,ruralStopPoleMaterial,sites.length),boards=new THREE.InstancedMesh(ruralStopBoardGeometry,ruralStopBoardMaterial,sites.length),dummy=new THREE.Object3D();poles.name='rural-stop-sign-poles';boards.name='rural-stop-sign-boards';for(let i=0;i<sites.length;i++){const site=sites[i];dummy.position.set(site.x,site.y+1.1,site.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,2.2,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);dummy.position.set(site.x,site.y+2.25,site.z);dummy.rotation.set(0,site.yaw,0);dummy.scale.set(.92,.92,1);dummy.updateMatrix();boards.setMatrixAt(i,dummy.matrix)}for(const mesh of [poles,boards]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}group.userData.ruralStopSignMeshes=[...(group.userData.ruralStopSignMeshes||[]),poles,boards];group.userData.ruralStopSignCount=sites.length}
    function updateCityTrafficSignalLights(time){let dirty=false;for(const light of citySignalLights){const state=trafficSignalPhase(light.control,light.phaseDirection,time);if(state===light.state)continue;light.state=state;if(light.renderIndex<0)continue;const active=state==='red'?0:state==='yellow'?1:state==='green'?2:-1;for(let lens=0;lens<3;lens++){urbanSignalLensMeshes[lens].setColorAt(light.renderIndex,lens===active?signalLensColors[lens]:signalLensOffColors[lens]);dirty=true}}if(dirty)for(const mesh of urbanSignalLensMeshes)mesh.instanceColor.needsUpdate=true}
    const citySignalFrustum=new THREE.Frustum(),citySignalProjection=new THREE.Matrix4(),citySignalBounds=new THREE.Sphere(new THREE.Vector3(),4);
    function refreshVisibleCityTrafficSignals(){camera.updateMatrixWorld(true);citySignalFrustum.setFromProjectionMatrix(citySignalProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const visibleLights=selectVisibleTrafficSignals(citySignalLights,light=>{citySignalBounds.center.set(light.x,light.y+3.2,light.z);return citySignalFrustum.intersectsSphere(citySignalBounds)});for(const light of citySignalLights)light.renderIndex=-1;let visibleIndex=0;for(const light of visibleLights){light.renderIndex=visibleIndex;signalDummy.position.set(light.x,light.y+3.2,light.z);signalDummy.rotation.set(0,light.yaw,0);signalDummy.scale.set(1,6.4,1);signalDummy.updateMatrix();urbanSignalPoleMesh.setMatrixAt(visibleIndex,signalDummy.matrix);signalDummy.position.set(light.x,light.y+6.55,light.z);signalDummy.scale.set(1,1,1);signalDummy.updateMatrix();urbanSignalHeadMesh.setMatrixAt(visibleIndex,signalDummy.matrix);const active=light.state==='red'?0:light.state==='yellow'?1:light.state==='green'?2:-1;for(let lens=0;lens<3;lens++){const lensY=light.y+6.83-lens*.28;signalDummy.position.set(light.x+light.outward.x*.29,lensY,light.z+light.outward.z*.29);signalDummy.updateMatrix();urbanSignalLensMeshes[lens].setMatrixAt(visibleIndex,signalDummy.matrix);urbanSignalLensMeshes[lens].setColorAt(visibleIndex,lens===active?signalLensColors[lens]:signalLensOffColors[lens])}visibleIndex++}for(const mesh of [urbanSignalPoleMesh,urbanSignalHeadMesh,...urbanSignalLensMeshes]){mesh.count=visibleIndex;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}for(const mesh of urbanSignalLensMeshes)mesh.instanceColor.needsUpdate=true;return visibleIndex}
    refreshVisibleCityTrafficSignals();
    const movingTrafficVehicles=[...traffic,...westbrookTraffic,...cityTraffic];
    const priorPlayerPose={x:0,y:0,z:0,yaw:0};
    const trafficContactPlayer={x:0,z:0,y:0,yaw:0,halfWidth:1,halfLength:1,height:1},trafficContactOther={x:0,z:0,y:0,yaw:0,halfWidth:1,halfLength:1,height:1};
    function playerContactBody(x,z,y,yaw,vehicle){
      const body=trafficContactPlayer;
      body.x=x;body.z=z;body.y=y;body.yaw=yaw;
      body.halfWidth=1.025*vehicle.widthScale;body.halfLength=2.05*vehicle.lengthScale;body.height=2.2*vehicle.heightScale;
      return body;
    }
    function trafficContactBody(g){
      const body=trafficContactOther;
      body.x=g.position.x;body.z=g.position.z;body.y=g.position.y;body.yaw=g.rotation.y;
      body.halfWidth=1.06*g.scale.x;body.halfLength=2.05*g.scale.z;body.height=1.55*g.scale.y;
      return body;
    }
    function overlapsMovingTraffic(x,z,y,yaw,vehicle,previousYaw){
      const body=playerContactBody(x,z,y,yaw,vehicle);
      priorPlayerPose.x=car.position.x;priorPlayerPose.y=car.position.y;priorPlayerPose.z=car.position.z;priorPlayerPose.yaw=previousYaw;
      for(const {g} of movingTrafficVehicles){
        if(!g.parent||Math.abs(x-g.position.x)>12||Math.abs(z-g.position.z)>12)continue;
        if(vehicleMoveBlocked(priorPlayerPose,body,trafficContactBody(g),.06))return true;
      }
      return false;
    }
    // Junction steering can swing the side of a moving car into the player
    // even when its forward obstacle check is clear. Commit pose and route
    // together so a blocked vehicle keeps its turn and can resume in place.
    function advanceRoadVehicle(vehicle,dt){
      const g=vehicle.g, p=g.position;
      const close=inCar && Math.abs(p.x-car.position.x)<12 && Math.abs(p.z-car.position.z)<12;
      const prior=close ? {x:p.x,y:p.y,z:p.z,yaw:g.rotation.y,onDeck:vehicle.onDeck,route:{...vehicle.route}} : null;
      advanceLocalTraffic(vehicle.route,vehicle.currentSpeed*dt);
      positionWestbrookTraffic(vehicle);
      if(!prior)return;
      const player=playerContactBody(car.position.x,car.position.z,car.position.y,car.rotation.y,activeVehicleClass);
      if(!vehicleMoveBlocked(prior,trafficContactBody(g),player,.06))return;
      Object.assign(vehicle.route,prior.route);
      vehicle.route.incoming=prior.route.incoming;
      p.set(prior.x,prior.y,prior.z);
      g.rotation.y=prior.yaw;
      vehicle.onDeck=prior.onDeck;
      vehicle.currentSpeed=0;
      vehicle.waitReason='player';
      vehicle.braking=true;
    }
    function positionWestbrookTraffic(vehicle){
      const lane=vehicle.route.lane && lanePose(vehicle.route);
      const p=sampleLocalTrafficPose(vehicle.route,lane?.offset), local=worldToLegacy(p.x,p.z);
      const edge=vehicle.route.segment;
      const deck=edge.bridge ? bridgeDeckSampler.forEdge(edge.roadId,p.x,p.z,null,deckLimits.get(edge.roadId)) : null;
      vehicle.onDeck=Boolean(deck);
      vehicle.g.position.set(local.x,deck?.y ?? regionalRoadSurfaceHeight(local.x,local.z,terrainHeight(local.x,local.z)),local.z);
      vehicle.g.rotation.y=Math.atan2(-p.dx,p.dz)-(lane?.angle??0);
    }
    for(const segment of westbrookTrafficGraph.segments)segment.inWestbrook=[segment.a,segment.b].every(p=>p.x>=-2800&&p.x<=-400&&p.z>=-200&&p.z<=2200);for(const vehicle of roadTraffic)positionWestbrookTraffic(vehicle);
    const patrols=Array.from({length:4},(_,index)=>{
      const unit=trafficCar(0,0,1,200+index,'x',false);
      unit.trafficRegion='patrol';
      unit.speed=18;
      unit.patrolId=200+index;
      scene.remove(unit.g);
      return unit;
    });
    const trafficCapacity=[...movingTrafficVehicles,...patrols];
    for(const vehicle of trafficCapacity){const parts=vehicle.g.children;vehicle.trafficParts={body:parts[0],cabin:parts[1],trim:parts[2],headlights:parts[3],brakes:parts[4],wheels:vehicle.wheels,hubs:vehicle.wheels.map((_,index)=>parts[6+index*2])}}
    const trafficHeadlightInstanceMaterial=new THREE.MeshStandardMaterial({color:'#fff0bc',emissive:'#ffe09a',emissiveIntensity:.08}),trafficBrakeOffMaterial=new THREE.MeshStandardMaterial({color:'#b64d3b',emissive:'#e84e38',emissiveIntensity:.08}),trafficBrakeOnMaterial=trafficBrakeOffMaterial.clone();trafficBrakeOnMaterial.emissiveIntensity=1.8;
    const trafficInstanceBatches=createTrafficInstanceBatches({THREE,scene,camera,vehicles:trafficCapacity,registerWorldFrustumMesh,materials:{body:mat('#fff',.42),cabin:glass,trim:trafficTrimMaterial,headlights:trafficHeadlightInstanceMaterial,brakeOff:trafficBrakeOffMaterial,brakeOn:trafficBrakeOnMaterial,wheels:tire,hubs:trafficHubMaterial}});trafficHeadlights.length=0;trafficHeadlights.push(trafficHeadlightInstanceMaterial);window.__trafficBatchStats=trafficInstanceBatches.update(movingTrafficVehicles);
    window.__trafficState=()=>[...traffic,...roadTraffic].map(v=>({id:v.id??null,classId:v.classId??null,proxy:v.proxyIndex!==undefined,owner:v.owner??'npc',x:+v.g.position.x.toFixed(2),z:+v.g.position.z.toFixed(2),axis:v.axis,dir:v.dir,roadClass:v.route?.segment?.roadClass??null,speedLimitKph:v.route?.segment?.speedLimitKph??null,stopped:v.stopped,braking:v.braking,stoppingAtSignal:Boolean(v.stoppingAtSignal),signalNodeKey:v.route?.to?trafficNodeKey(v.route.to):null,speed:+v.currentSpeed.toFixed(2),brakeLight:+v.brakes.emissiveIntensity.toFixed(1)}));
    const scenicSpots=[{name:'Ocean Drive',x:0,z:-136,color:'#5ef1dc'},{name:'Pier Lights',x:180,z:-255,color:'#ffb868'},{name:'Starfish Key',x:310,z:-700,color:'#70f0cd'},{name:'Starfish Light',x:385,z:-620,color:'#ffe28b'},{name:'East Channel Buoy',x:430,z:-620,color:'#6fe7d5'},{name:'Neon Mile',x:-150,z:270,color:'#ff68b5'},{name:'Downtown Vista',x:150,z:170,color:'#ffd37c'},{name:'Port Azure',x:-350,z:470,color:'#ff8d68'},{name:'Palm Heights',x:286,z:620,color:'#a7ef67'},{name:'San Amaro Airfield',x:510,z:742,color:'#b7e7d4'},{name:'Northern Range',x:-300,z:820,color:'#d3d8c5'},{name:'Ridge Lookout',x:-306,z:925.5,color:'#e2dcc4'},{name:'Port Azure Bay Line',x:-120,z:-278,color:'#f2d48f'},...EXTRA_SCENIC_SPOTS];
    const scenicStorageKey='neon-coast-scenic-v1',interiorStorageKey='vibecodinggta-interior-visits-v1',savedDiscoveries=new Set(),visitedPublicInteriors=new Set();try{const stored=JSON.parse(localStorage.getItem(scenicStorageKey)||'[]');if(Array.isArray(stored))for(const name of stored)if(scenicSpots.some(s=>s.name===name))savedDiscoveries.add(name)}catch{}try{const stored=JSON.parse(localStorage.getItem(interiorStorageKey)||'[]');if(Array.isArray(stored))for(const id of stored)if(PUBLIC_INTERIORS.some(interior=>interior.id===id))visitedPublicInteriors.add(id)}catch{}const saveSystem=new SaveSystem(),saveLoadResult=saveSystem.load({worldId:WORLD_MANIFEST.id,worldSeed:WORLD_MANIFEST.seed,bounds:LEGACY_WORLD_BOUNDS}),loadedSave=saveLoadResult.save,saveLoadIssue=saveLoadResult.issue;if(loadedSave?.vehicle?.owner==='npc-traffic'&&loadedSave.vehicle.sourceId){const restoredNpcIndex=traffic.findIndex(vehicle=>vehicle.id===loadedSave.vehicle.sourceId);if(restoredNpcIndex>=0){scene.remove(traffic[restoredNpcIndex].g);traffic.splice(restoredNpcIndex,1)}}let externalSettings=null;try{const storedSettings=localStorage.getItem(SETTINGS_KEY);if(storedSettings)externalSettings=normalizeSettings(JSON.parse(storedSettings))}catch{}const currentSettings={...DEFAULT_SETTINGS,...loadedSave?.settings,...externalSettings},motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(currentSettings.reduceMotionAuto)currentSettings.reduceMotion=Boolean(motionPreference?.matches);vehicleAudio.setVolume(currentSettings.vehicleVolume/100);applyQuality(currentSettings.quality);if(loadedSave){for(const name of loadedSave.discoveries)if(scenicSpots.some(spot=>spot.name===name))savedDiscoveries.add(name);for(const id of loadedSave.visitedInteriors)if(PUBLIC_INTERIORS.some(interior=>interior.id===id))visitedPublicInteriors.add(id)}document.querySelector('#spot-count').textContent=`CITY SPOTS ${savedDiscoveries.size} / ${scenicSpots.length}`;window.__discoverySaveProbe=()=>[...savedDiscoveries].sort();const newGameButton=document.querySelector('#new-game');newGameButton.hidden=!loadedSave&&!saveLoadIssue;
    const movementActionCodes={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'};let movementKeyMap=new Map(),movementPhysicalCodes=new Set();const readableKey=code=>code.startsWith('Key')?code.slice(3):({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[code]||code);function refreshMovementBindings(){movementKeyMap=new Map(Object.entries(currentSettings.controls).map(([action,code])=>[code,movementActionCodes[action]]));movementPhysicalCodes=new Set([...Object.values(DEFAULT_SETTINGS.controls),...Object.values(currentSettings.controls)]);for(const element of document.querySelectorAll('[data-control-action]')){const action=element.dataset.controlAction,code=currentSettings.controls[action];if(!code)continue;if(element.matches('button'))element.dataset.code=code;else element.textContent=readableKey(code)}const status=document.querySelector('#control-binding-status');if(status)status.textContent=Object.entries(currentSettings.controls).map(([action,code])=>`${action[0].toUpperCase()+action.slice(1)}: ${readableKey(code)}`).join(' · ')}refreshMovementBindings();
    const streetcarShelter=new THREE.Group();streetcarShelter.position.set(-150,0,270);scene.add(streetcarShelter);const stopMetal=mat('#45504d',.5),stopWood=mat('#775647',.72),stopGlass=mat('#729394',.36),stopSign=signTexture('NEON MILE','#ff68b5');block(streetcarShelter,box,stopMetal,[0,2.65,0],[5,.16,2.1]);for(const x of [-2.3,2.3])for(const z of [-.85,.85])block(streetcarShelter,box,stopMetal,[x,1.35,z],[.12,2.6,.12]);block(streetcarShelter,box,stopGlass,[0,1.5,.78],[4.3,1.65,.045],false);block(streetcarShelter,box,stopWood,[0,.57,.15],[2.7,.14,.5]);for(const x of [-1.1,1.1])block(streetcarShelter,box,stopMetal,[x,.28,.15],[.1,.55,.1]);block(streetcarShelter,box,stopSign,[0,2.05,-1.09],[2.25,.62,.08],false);block(streetcarShelter,box,stopMetal,[-.67,.06,0],[.09,.12,11],false);block(streetcarShelter,box,stopMetal,[.67,.06,0],[.09,.12,11],false);for(let z=-5.2;z<=5.2;z+=1.3)block(streetcarShelter,box,stopWood,[0,.06,z],[1.65,.1,.16],false);
    const rainDrops=Array.from({length:280},()=>({x:(Math.random()-.5)*54,y:Math.random()*36,z:(Math.random()-.5)*48,fall:19+Math.random()*9}));const rainPositions=new Float32Array(rainDrops.length*6);const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));rainGeometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),RAIN_FRUSTUM_RADIUS);const rainLines=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:'#c1dce4',transparent:true,opacity:.42,depthWrite:false}));rainLines.frustumCulled=true;rainLines.visible=false;scene.add(rainLines);
    for(const s of scenicSpots){const g=new THREE.Group();g.position.set(s.x,0,s.z);scene.add(g);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.11,8,20),new THREE.MeshBasicMaterial({color:s.color}));ring.rotation.x=Math.PI/2;ring.scale.setScalar(2.4);ring.position.y=.45;g.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.055,.08,7,8),new THREE.MeshBasicMaterial({color:s.color,transparent:true,opacity:.48,depthWrite:false}));beam.position.y=4;g.add(beam);if(s.name==='Starfish Light'||s.name==='Ridge Lookout')beam.visible=false;s.group=g;s.ring=ring;s.beam=beam;s.found=savedDiscoveries.has(s.name);g.visible=!s.found;}

    const keys={};let planeInputLock=false,inCar=false,inPlane=false,inBoat=false,planeSpeed=0,boatSpeed=0,started=false,heading=0,cameraYaw=DEFAULT_NEW_GAME_START.cameraYaw,cameraPitch=.19,firstPerson=false,lookoutViewing=false,lookoutViewReturn=null,mouseDown=false,walkSpeed=0,carSpeed=0,jumpVelocity=0,jumpQueued=false,landingPoseUntil=0,lastSaveAt=0,lastSaveWarningAt=0,lastBoatWater={x:195.5,z:-442,yaw:Math.PI},toastTimer,collisionToastAt=0,rainy=false,rainyOverride=null,hourOverride=null,paused=false;let cameraRigMode='on-foot-third-person',cameraFollowDistance=8.4;const clock=new THREE.Clock();
    const prompt=document.querySelector('#prompt'),speedEl=document.querySelector('#speed'),toast=document.querySelector('#toast'),start=document.querySelector('#start'),touchButtons=Object.fromEntries([...document.querySelectorAll('#touch-controls button')].map(button=>[button.dataset.code,button]));if(loadedSave)start.querySelector('.start-button').textContent='Continue city';let touchMode='';
    let activeParkedVehicleId=loadedSave?.vehicle?.owner==='parked-fleet'?loadedSave.vehicle.sourceId:null,activeVehicleOwner=loadedSave?.vehicle?.owner??(loadedSave?.vehicle?'saved-player-vehicle':'starter'),activeNpcVehicleId=loadedSave?.vehicle?.owner==='npc-traffic'?loadedSave.vehicle.sourceId:null;
const parkedVehicleRoadIndex=createParkedVehicleRoadIndex(ROAD_EDGES);
const parkedVehicleSites=generateParkedVehicleSites({regions:REGIONS,roads:ROAD_EDGES,worldToLocal:worldToLegacy,isLand:(x,z)=>{const local=worldToLegacy(x,z);return walkableLand(local.x,local.z)},isRoad:isWorldRoad,roadIndex:parkedVehicleRoadIndex,isBlocked:(x,z)=>Math.hypot(x-car.position.x,z-car.position.z)<12||Math.hypot(x-plane.position.x,z-plane.position.z)<10||Math.hypot(x-playerBoat.position.x,z-playerBoat.position.z)<9||nearbyBuildingBounds(x,z).some(b=>Math.abs(x-b.x)<b.w/2+3&&Math.abs(z-b.z)<b.d/2+3)||nearbyTreeBounds(x,z).some(b=>Math.abs(x-b.x)<b.w/2+3&&Math.abs(z-b.z)<b.d/2+3)||traffic.some(v=>Math.hypot(x-v.g.position.x,z-v.g.position.z)<6)});
if(activeParkedVehicleId&&!matchingParkedSource(loadedSave.vehicle,parkedVehicleSites)){activeParkedVehicleId=null;activeVehicleOwner='saved-player-vehicle'}
const parkedBodyMaterial=mat('#ffffff',.55),parkedCabinMaterial=mat('#ffffff',.6),parkedVehicleRenderPools=createParkedVehicleRenderPools(parkedVehicleSites,{bodyMaterial:parkedBodyMaterial,cabinMaterial:parkedCabinMaterial}),parkedGlassMesh=new THREE.InstancedMesh(box,glass,parkedVehicleSites.length),parkedSideGlassMesh=new THREE.InstancedMesh(box,glass,parkedVehicleSites.length*2),parkedExtraMesh=new THREE.InstancedMesh(box,mat('#ffffff',.55),parkedVehicleSites.length*4),parkedWheelMesh=new THREE.InstancedMesh(roundWheelGeometry.clone().rotateZ(Math.PI/2),rubberTrim,parkedVehicleSites.length*4),parkedDummy=new THREE.Object3D();
for(const pool of parkedVehicleRenderPools.byClass.values())for(const mesh of [pool.bodyMesh,pool.cabinMesh])scene.add(mesh);
for(const mesh of [parkedGlassMesh,parkedSideGlassMesh,parkedExtraMesh,parkedWheelMesh]){mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh)}
function setParkedInstance(mesh,index,x,y,z,yaw,sx,sy,sz,color,includeBounds=false){parkedDummy.position.set(x,y,z);parkedDummy.rotation.set(0,yaw,0);parkedDummy.scale.set(sx,sy,sz);parkedDummy.updateMatrix();mesh.setMatrixAt(index,parkedDummy.matrix);if(color&&mesh.setColorAt)mesh.setColorAt(index,new THREE.Color(color));if(includeBounds)includeParkedVehicleRenderInstanceBounds(mesh,parkedDummy.matrix)}
let lastParkedFleetUpdate=-1;function updateParkedFleet(x,z,t){if(t-lastParkedFleetUpdate<.35)return;lastParkedFleetUpdate=t;const parkedPools=[...parkedVehicleRenderPools.byClass.values()],parkedAccessoryMeshes=[parkedGlassMesh,parkedSideGlassMesh,parkedExtraMesh,parkedWheelMesh];for(const pool of parkedPools){pool.visibleCount=0;resetParkedVehicleRenderBounds(pool.bodyMesh);resetParkedVehicleRenderBounds(pool.cabinMesh)}for(const mesh of parkedAccessoryMeshes)resetParkedVehicleRenderBounds(mesh);let visibleParkedCount=0;const hide=(mesh,index)=>setParkedInstance(mesh,index,0,-1000,0,0,0,0,0);for(let i=0;i<parkedVehicleSites.length;i++){const site=parkedVehicleSites[i],profile=getVehicleClass(site.classId),visible=site.id!==activeParkedVehicleId&&Math.hypot(site.x-x,site.z-z)<240,pool=parkedVehicleRenderPools.byClass.get(site.classId);if(!visible){updateParkedVehicleRenderInstance(pool,site,0,false);hide(parkedGlassMesh,i);for(let side=0;side<2;side++)hide(parkedSideGlassMesh,i*2+side);for(let part=0;part<4;part++)hide(parkedExtraMesh,i*4+part);for(let w=0;w<4;w++)hide(parkedWheelMesh,i*4+w);continue}visibleParkedCount+=1;const ground=terrainHeight(site.x,site.z),style=getVehicleBodyStyle(site.classId),h=profile.heightScale,w=profile.widthScale,l=profile.lengthScale,cos=Math.cos(site.yaw),sin=Math.sin(site.yaw),worldPoint=(lx,lz)=>({x:site.x+cos*lx+sin*lz,z:site.z-sin*lx+cos*lz}),glassPoint=worldPoint(0,(style.cabinZ-style.cabin[2]/2-.035)*l);updateParkedVehicleRenderInstance(pool,site,ground,true);setParkedInstance(parkedGlassMesh,i,glassPoint.x,ground+style.glassY*h,glassPoint.z,site.yaw,style.cabin[0]*.82*w,style.glass[1]*.72*h,.06*l,undefined,true);for(let sideIndex=0;sideIndex<2;sideIndex++){const side=sideIndex===0?-1:1,sidePoint=worldPoint(side*(Math.max(style.cabin[0],style.body[0])/2+.04)*w,style.cabinZ*l);setParkedInstance(parkedSideGlassMesh,i*2+sideIndex,sidePoint.x,ground+style.glassY*h,sidePoint.z,site.yaw,.075*w,style.glass[1]*.82*h,style.glass[2]*.68*l,undefined,true)}for(let part=0;part<4;part++){const extra=style.extras[part];if(extra){const point=worldPoint(extra.position[0]*w,extra.position[2]*l);setParkedInstance(parkedExtraMesh,i*4+part,point.x,ground+extra.position[1]*h,point.z,site.yaw,extra.size[0]*w,extra.size[1]*h,extra.size[2]*l,profile.paint,true)}else hide(parkedExtraMesh,i*4+part)}for(let side=-1;side<=1;side+=2)for(let end=-1;end<=1;end+=2){const wheel=worldPoint(side*.94*w,end*1.18*l);setParkedInstance(parkedWheelMesh,i*4+(side>0?2:0)+(end>0?1:0),wheel.x,ground+.34*h,wheel.z,site.yaw,.25*w,.62*h,.62*h,undefined,true)}}for(const pool of parkedVehicleRenderPools.byClass.values())for(const mesh of [pool.bodyMesh,pool.cabinMesh]){mesh.count=pool.visibleCount?pool.capacity:0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}for(const mesh of parkedAccessoryMeshes){mesh.count=visibleParkedCount?mesh.instanceMatrix.count:0;mesh.instanceMatrix.needsUpdate=true}if(parkedExtraMesh.instanceColor)parkedExtraMesh.instanceColor.needsUpdate=true}
window.__parkedVehicleProbe=()=>({total:parkedVehicleSites.length,regions:[...new Set(parkedVehicleSites.map(site=>site.regionId))].length,visible:parkedVehicleSites.filter(site=>site.id!==activeParkedVehicleId&&Math.hypot(site.x-avatar.group.position.x,site.z-avatar.group.position.z)<240).length,nearest:parkedVehicleSites.map(site=>({...site,distance:Math.hypot(site.x-avatar.group.position.x,site.z-avatar.group.position.z),collider:parkedVehicleCollisionVolume(site,.06,terrainHeight(site.x,site.z))})).sort((a,b)=>a.distance-b.distance).slice(0,5)});let playerHealth=normalizePlayerHealth(loadedSave?.health);const playerHealthElement=document.querySelector('#health-value');function setPlayerHealth(value){playerHealth=normalizePlayerHealth(value);playerHealthElement.textContent=playerHealth+'%';playerHealthElement.style.color=playerHealth<35?'#ff766f':'var(--mint)'}setPlayerHealth(playerHealth);let lastPlayerDamageAt=-10;const vehicleHealth={car:100,plane:100,boat:100};if(loadedSave?.vehicle){const saved=loadedSave.vehicle,profile=getVehicleClass(saved.classId),clear=walkableLand(saved.x,saved.z)&&!nearbyBuildingBounds(saved.x,saved.z).some(b=>blocksVehicle(b,saved.x,saved.z,profile,saved.yaw,.2,{y:terrainHeight(saved.x,saved.z),height:2.2*profile.heightScale}))&&!nearbyTreeBounds(saved.x,saved.z).some(b=>blocksVehicle(b,saved.x,saved.z,profile,saved.yaw,.2,{y:terrainHeight(saved.x,saved.z),height:2.2*profile.heightScale}))&&!parkedVehicleSites.some(site=>site.id!==activeParkedVehicleId&&blocksVehicleAgainstParkedVehicle(site,saved.x,saved.z,profile,saved.yaw,.2,{y:terrainHeight(saved.x,saved.z),height:2.2*profile.heightScale},terrainHeight(site.x,site.z)));if(clear){applyVehicleClass(profile);car.position.set(saved.x,terrainHeight(saved.x,saved.z),saved.z);car.rotation.y=saved.yaw;vehicleHealth.car=saved.condition}}if(loadedSave?.transports?.plane){const saved=loadedSave.transports.plane;if(planeLandingSafe(saved.x,saved.z)){plane.position.set(saved.x,0,saved.z);plane.rotation.y=saved.yaw;vehicleHealth.plane=saved.condition;lastPlaneLand={x:saved.x,z:saved.z,yaw:saved.yaw}}}if(loadedSave?.transports?.boat){const saved=loadedSave.transports.boat;if(boatInWater(saved.x,saved.z)){playerBoat.position.set(saved.x,-.08,saved.z);playerBoat.rotation.y=saved.yaw;vehicleHealth.boat=saved.condition;lastBoatWater={x:saved.x,z:saved.z,yaw:saved.yaw}}}let lastDamageAt=-10;const condition=document.createElement('div');condition.id='vehicle-condition';condition.innerHTML='<span>VEHICLE CONDITION</span><b>100%</b><i><em></em></i>';document.body.appendChild(condition);Object.assign(condition.style,{position:'fixed',zIndex:'3',right:'34px',bottom:'130px',width:'160px',display:'none',font:"9px 'DM Mono',monospace",letterSpacing:'.12em',color:'#e8eee8',pointerEvents:'none'});condition.querySelector('b').style.cssText='float:right;color:var(--mint);font-weight:400';condition.querySelector('i').style.cssText='display:block;margin-top:7px;height:3px;background:#ffffff44';condition.querySelector('em').style.cssText='display:block;width:100%;height:100%;background:var(--mint);transition:width .18s,background .18s';
    function damageVehicle(type,amount,now){if(now-lastDamageAt<1.35)return;lastDamageAt=now;vehicleHealth[type]=Math.max(0,vehicleHealth[type]-amount);if(type==='plane'){planeInputLock=true;keys.KeyW=false;keys.ArrowUp=false}say(`${type.toUpperCase()} DAMAGE · ${vehicleHealth[type]}% CONDITION`)}
    function updateVehicleCondition(){const type=inCar?'car':inPlane?'plane':inBoat?'boat':'';condition.style.display=type?'block':'none';if(type){const health=vehicleHealth[type];condition.querySelector('b').textContent=`${health}%`;condition.querySelector('em').style.width=`${health}%`;condition.querySelector('em').style.background=health<35?'#ff766f':'var(--mint)'}const braking=inCar&&(keys.Space||keys.KeyS||keys.ArrowDown);brakeLamp.emissiveIntensity=braking?2.8:.12}
    const stalledNotice={car:false,plane:false,boat:false};function applyEngineFailure(){const type=inCar?'car':inPlane?'plane':inBoat?'boat':'';if(!type)return;if(vehicleHealth[type]>0){stalledNotice[type]=false;return}keys.KeyW=false;keys.ArrowUp=false;if(!stalledNotice[type]){say('ENGINE STALLED · EXIT AND SERVICE');stalledNotice[type]=true}}
    window.__vehicleDamageProbe=()=>({condition:{...vehicleHealth},roadPerformance:roadVehiclePerformance(vehicleHealth.car),planePerformance:engineVehiclePerformance(vehicleHealth.plane,'plane'),boatPerformance:engineVehiclePerformance(vehicleHealth.boat,'boat'),visibleSmoke:damageSmoke.filter(p=>p.visible).length,visiblePlaneSmoke:planeDamageSmoke.filter(p=>p.visible).length});
    const serviceButton=document.createElement('button');serviceButton.type='button';serviceButton.textContent='SERVICE';serviceButton.setAttribute('aria-label','Repair nearby vehicle');serviceButton.style.cssText='display:none;pointer-events:auto';document.querySelector('.touch-actions').appendChild(serviceButton);serviceButton.addEventListener('pointerdown',e=>{e.preventDefault();if(nearbyInteriorEntrance()?.service==='first-aid'&&playerHealth<MAX_PLAYER_HEALTH)buyHealthKitAtMarket();else serviceNearbyVehicle()});
    function nearbyServiceCandidate(){if(inCar||inPlane||inBoat)return null;const x=avatar.group.position.x,z=avatar.group.position.z;return [['car',car],['plane',plane],['boat',playerBoat]].map(([type,obj])=>({type,d:Math.hypot(x-obj.position.x,z-obj.position.z)})).sort((a,b)=>a.d-b.d)[0]}
    function serviceNearbyVehicle(){const candidate=nearbyServiceCandidate();if(!candidate||candidate.d>11)return false;const purchase=purchaseVehicleService(cashBalance,vehicleHealth[candidate.type]);if(!purchase.ok){say(purchase.reason==='funds'?`SERVICE NEEDS $${purchase.price}`:'Vehicle already serviced');return false}vehicleHealth[candidate.type]=100;cashBalance=purchase.cash;cashBalanceElement.textContent=cashBalance.toLocaleString('en-US');say(`${candidate.type.toUpperCase()} SERVICED · $${purchase.price}`);saveProgress();return true}
    function buyHealthKitAtMarket(){const shop=nearbyInteriorEntrance();if(shop?.service!=='first-aid'){say('First-aid kits are sold at Farmstand Market');return false}const purchase=purchaseHealthKit(cashBalance,playerHealth);if(!purchase.ok){say(purchase.reason==='funds'?`HEALTH KIT NEEDS $${purchase.price}`:'Health is already full');return false}setPlayerHealth(purchase.health);cashBalance=purchase.cash;cashBalanceElement.textContent=cashBalance.toLocaleString('en-US');say(`FIRST AID · HEALTH RESTORED · $${purchase.price}`);saveProgress();return true}
    addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&started)serviceNearbyVehicle()});
    function updateTouchControls(){const mode=inPlane?'plane':inCar?'car':inBoat?'boat':'foot';document.querySelector('#horn-hint').style.display=mode==='car'?'flex':'none';document.querySelector('#run-hint').style.display=mode==='foot'?'flex':'none';document.querySelector('#sprint-hint').style.display=mode==='foot'?'flex':'none';if(mode===touchMode)return;touchMode=mode;const foot=mode==='foot';for(const code of ['ShiftLeft','ControlLeft','KeyF','KeyQ','KeyR','KeyV'])touchButtons[code].style.display=foot?'':'none';touchButtons.KeyX.style.display=mode==='plane'?'':'none';touchButtons.KeyH.style.display=mode==='car'?'':'none';touchButtons.Space.textContent=mode==='plane'?'LIFT':foot?'JUMP':'BRAKE'}
    function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),1500)}
    let cashBalance=loadedSave?.cash??0;const cashBalanceElement=document.querySelector('#cash-balance');cashBalanceElement.textContent=cashBalance.toLocaleString('en-US');
    const records = loadedSave?.records ?? {};
    let lastSafeSave = loadedSave;
    function creditActivity(reward){
      const result = recordFinish(records,reward);
      cashBalance=Math.min(99_999_999,cashBalance+reward.amount);
      cashBalanceElement.textContent=cashBalance.toLocaleString('en-US');
      say(result+' · $'+reward.amount);
      // Keep the last safe spawn and vehicles for completions in the air or at sea.
      if (!saveProgress() && lastSafeSave) {
        const saved = saveSystem.write({...lastSafeSave, records, cash:cashBalance, health:playerHealth,
          mission:mission.serialize(),settings:currentSettings});
        if (saved.ok) lastSafeSave=saved.save;
        else say('Activity finished · progress could not be saved');
      }
    }
    const mission=new MissionSystem({element:document.querySelector('#objective'),state:document.querySelector('#objective-state'),title:document.querySelector('#objective-title'),detail:document.querySelector('#objective-detail'),distance:document.querySelector('#objective-distance'),onToast:say,onComplete:creditActivity});
    const missionMarker=new THREE.Group();missionMarker.visible=false;scene.add(missionMarker);const missionRing=new THREE.Mesh(new THREE.TorusGeometry(2.2,.14,8,24),new THREE.MeshStandardMaterial({color:'#c8ff70',emissive:'#91ca38',emissiveIntensity:.8,roughness:.42}));missionRing.rotation.x=Math.PI/2;missionRing.position.y=.35;missionMarker.add(missionRing);const missionBeam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.16,12,8),new THREE.MeshBasicMaterial({color:'#c8ff70',transparent:true,opacity:.42,depthWrite:false}));missionBeam.position.y=6;missionMarker.add(missionBeam);window.__missionMarkerProbe=()=>({visible:missionMarker.visible,position:missionMarker.position.toArray()});
    function clearGathering(x,z,radius,tolerance){
      const w=legacyToWorld(x,z);
      if(!roadsideClear(w.x,w.z,radius+1.4)||!walkableLand(x,z))return false;
      if(nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,radius)))return false;
      if(nearbyTreeBounds(x,z).some(b=>blocksWalking(b,x,z,radius)))return false;
      if(parkedVehicleSites.some(p=>Math.hypot(x-p.x,z-p.z)<radius+3))return false;
      const y=terrainHeight(x,z);
      for(let i=0;i<12;i++){
        const px=x+radius*Math.cos(i*Math.PI/6),pz=z+radius*Math.sin(i*Math.PI/6);
        if(!walkableLand(px,pz)||Math.abs(terrainHeight(px,pz)-y)>tolerance)return false;
      }
      return true;
    }
    const streetLife=createMarkets({scene,person,clear:clearGathering,height:terrainHeight,addBound:indexCollisionBound,
      records,audio:vehicleAudio,pay:(kind,amount)=>creditActivity({kind,amount})});
    const woodland=createWoodlandLife({scene,clear:clearGathering,height:terrainHeight});
    const pathObstacles=new Map();
    const fixtures=urbanStreetFurniture.map(item=>({...worldToLegacy(item.x,item.z),
      id:item.id,bench:item.type==='bench',radius:item.type==='bench'?1.35:.66}));
    for(const site of [...citySignalLights,...parkedVehicleSites,...fixtures]){
      const key=Math.floor(site.x/16)+':'+Math.floor(site.z/16);
      if(!pathObstacles.has(key))pathObstacles.set(key,[]);
      pathObstacles.get(key).push({x:site.x,z:site.z,radius:site.radius??(site.control ? .56:2.8)});
    }
    function clearPathPoint(x,z){
      for(let i=Math.floor((x-3)/16);i<=Math.floor((x+3)/16);i++){
        for(let j=Math.floor((z-3)/16);j<=Math.floor((z+3)/16);j++){
          const sites=pathObstacles.get(i+':'+j);
          if(sites?.some(s=>(s.x-x)**2+(s.z-z)**2<s.radius**2))return false;
        }
      }
      return true;
    }
    const clearWalk = (x,z) => clearPathPoint(x,z)&&clearPedestrianPoint(x,z)
      && !nearbyTreeBounds(x,z).some(b=>blocksWalking(b,x,z,.35));
    const signalOffset = createSignalStopOffsets([...westbrookCrosswalks,...cityCrosswalks]);
    const targets=frontageTargets(regionalBuildingBounds).concat(fixtures.filter(f=>f.bench));
    const sidewalks = sidewalkWalks(nearRoadJunction,clearWalk,hasRegionalSidewalkSurfaceAt,targets);
    const crossings = [...crosswalksByRoadPrefix.values()].flatMap(sites =>
      planCrossingWalks(sites, ROAD_EDGES, worldToLegacy, roadHalfWidth, clearWalk));
    const safe=(x,z)=>hasRegionalSidewalkSurfaceAt(x,z)&&clearWalk(x,z);
    const accessible=(a,b)=>{
      const steps=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z));
      for(let i=1;i<steps;i++){
        const world=legacyToWorld(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps);
        if(!roadsideClear(world.x,world.z,.05))return false;
      }
      return true;
    };
    for(const w of crossings){
      w.safe=safe;
      connectCrossing(w,safe);
      attachVisits(w,targets,safe,accessible);
    }
    for(const sites of crosswalksByRoadPrefix.values()){
      const candidates=planCrossingWalks(sites,ROAD_EDGES,worldToLegacy,roadHalfWidth,clearWalk,Infinity,8);
      crossings.push(...linkedWalks(candidates,crossings,targets,safe,accessible));
    }
    const walks = [...sidewalks, ...crossings], neighborhood = createTrafficNeighborhood();
    const sidewalkCount = sidewalks.length ? 120 : 0;
    const backgroundPedestrians = Array.from({length:sidewalkCount + crossings.length}, (_,i)=>({
      bin:i < sidewalkCount ? i % sidewalks.length : sidewalks.length + i - sidewalkCount,
      slot:i < sidewalkCount ? Math.floor(i / sidewalks.length) : 0, phase:i*.67, active:true,
    }));
    sidewalks.forEach((walk,bin)=>populateSidewalk(walk,backgroundPedestrians.filter(p=>p.bin===bin)));
    for(const w of sidewalks){
      w.stops=sidewalkStops(w,targets,sidewalkPose,accessible);
      if(w.stops.length)for(const p of w.people)p.stopIndex=p.slot%w.stops.length;
    }
    const pedestrianBlockers=[];
    const visitorBlocker={x:0,z:0,radius:1.04,reason:'player'};
    const parkedBlocker={x:0,z:0,radius:2.8,reason:'car'};
    const locals=npcs.map(n=>({person:n.p.group.position,x:0,z:0,radius:.82,reason:'local'}));
    const backgroundWalkerDummy=new THREE.Object3D(),walkerModels=pedestrianModels();
    const walkerMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
    const walkerShirtPalette=['#769d7b','#bd785d','#73899a','#d7a659','#a377ae','#637f74','#b67d67','#7c8d9c','#8fc3b7','#d68371','#576eba'].map(color=>new THREE.Color(color));
    const walkerSkinPalette=['#c58a67','#9b624c','#deb18a','#744d3f','#d39470'].map(color=>new THREE.Color(color));
    const backgroundWalkerPools=walks.map((walk,bin)=>{
      const pool=walkerPool(walkerModels,walkerMaterial,walk.crossing?1:walk.people.length,bin);
      const center=new THREE.Vector3(walk.x,terrainHeight(walk.x,walk.z)+1,walk.z);
      for(const [mesh,part] of [[pool.body,'body'],[pool.heads,'heads'],[pool.arms,'arms'],[pool.legs,'legs']]){mesh.castShadow=mesh.receiveShadow=false;mesh.boundingSphere=new THREE.Sphere(center,walk.span/2+(walk.links?120:walk.crossing?60:10));registerWorldFrustumMesh(mesh,`background walkers ${part}`,`sidewalk:${bin}`)}
      return pool;
    }),walkerPants=['#343b3c','#41526a','#735842'].map(color=>new THREE.Color(color));
    const dialogue=new DialogueSystem({npcs:[...npcs,...streetLife.actors],player:avatar.group,prompt:document.querySelector('#npc-prompt'),panel:document.querySelector('#npc-dialogue'),title:document.querySelector('#npc-name'),text:document.querySelector('#npc-line'),onToast:say,onInteract:npc=>npc.market?streetLife.talk(npc):mission.onTalk(npc)});
    const pulse=new PulseSystem({scene,player:avatar.group,npcs,ammoLabel:document.querySelector('#ammo-count'),onToast:say,isBlocked:point=>nearbyBuildingBounds(point.x,point.z).some(b=>Math.abs(point.x-b.x)<b.w/2&&Math.abs(point.z-b.z)<b.d/2)});
    const cityAlert = createCityAlert();
    const alertLabel = document.querySelector('#city-alert');
    const beacon = new THREE.MeshBasicMaterial({color:0x55ddff});
    function canSeePlayer(origin, target, range){
      const dx=target.x-origin.x,dz=target.z-origin.z,length=Math.hypot(dx,dz);
      if(length>range || Math.abs(target.y-origin.y)>6)return false;
      for(let i=1;i<length;i++){
        const x=origin.x+dx*i/length,z=origin.z+dz*i/length;
        if(nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,.05)))return false;
      }
      return true;
    }
    function firePulse(){
      if(!started||paused||mapOpen||settingsScreenOpen||inBoat||inCar||inPlane||inInterior||dialogue.isOpen||!pulse.fire())return;
      const point=avatar.group.position;
      const witnesses=npcs.filter(n=>elapsed>=n.stunnedUntil&&canSeePlayer(n.p.group.position,point,32));
      for(const n of witnesses){
        const dx=n.p.group.position.x-point.x,dz=n.p.group.position.z-point.z;
        const distance=Math.max(.01,Math.hypot(dx,dz));
        n.honkAwayX=dx/distance;n.honkAwayZ=dz/distance;
        n.honkedUntil=elapsed+.85;n.honkLean=dx<0?-1:1;
      }
      if(witnesses.length||roadTraffic.some(v=>v.g.parent&&canSeePlayer(v.g.position,point,35)))
        cityAlert.report({...legacyToWorld(point.x,point.z),bridgeEdgeId:currentFootBridgeEdgeId});
    }
    let alertStep=0, patrolGraph, plan;
    const patrolFrustum=new THREE.Frustum(), patrolMatrix=new THREE.Matrix4();
    function updateCityAlert(dt){
      if(!cityAlert.level&&!patrols.some(v=>v.g.parent))return;
      alertStep+=dt;
      if(alertStep<.2)return;
      const player=inBoat?playerBoat.position:inPlane?plane.position:inCar?car.position:avatar.group.position;
      const world=legacyToWorld(player.x,player.z);
      const units=patrols.filter(v=>v.g.parent&&v.responding);
      const seen=!inInterior&&units.some(v=>canSeePlayer(v.g.position,player,65));
      const bridgeEdgeId = inCar ? currentCarBridgeEdgeId : inPlane || inBoat ? null : currentFootBridgeEdgeId;
      cityAlert.tick(alertStep,seen?{...world,bridgeEdgeId}:null);
      alertStep=0;
      const target=cityAlert.target;
      const distance=v=>Math.hypot(v.g.position.x-player.x,v.g.position.z-player.z);
      patrolFrustum.setFromProjectionMatrix(patrolMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const hidden=v=>distance(v)>42&&!patrolFrustum.intersectsSphere(new THREE.Sphere(v.g.position,4));
      const cap=Math.min(cityAlert.level,patrols.length);
      if(!target)plan=null;
      else if(!plan||plan.target.bridgeEdgeId!==target.bridgeEdgeId||Math.hypot(plan.target.x-target.x,plan.target.z-target.z)>12){
        patrolGraph??=createLocalTrafficGraph(ROAD_EDGES);
        plan=responsePlan(patrolGraph.segments,target);
      }
      if(units.length<cap){
        const unit=patrols.find(v=>!v.g.parent);
        if(unit)for(const site of plan.sites){
          unit.route={...site.route,id:unit.patrolId};
          positionWestbrookTraffic(unit);
          const {x,z}=unit.g.position;
          if(!hidden(unit)||(unit.route.segment.bridge
              ? !unit.onDeck
              : !walkableLand(x,z))||movingTrafficVehicles.some(v=>Math.hypot(v.g.position.x-x,v.g.position.z-z)<10)
            ||nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,2.4))
            ||nearbyTreeBounds(x,z).some(b=>blocksWalking(b,x,z,2.4))
            ||parkedVehicleBlocks(x,z,2.4))continue;
          unit.currentSpeed=6;
          unit.stopped=false;
          scene.add(unit.g);
          movingTrafficVehicles.push(unit);
          roadTraffic.push(unit);
          units.push(unit);
          break;
        }
      }
      const active=new Set(units.slice(0,cap));
      for(const v of patrols){
        if(!v.g.parent)continue;
        v.responding=active.has(v);
        if(!v.responding&&hidden(v)){
          scene.remove(v.g);
          roadTraffic.splice(roadTraffic.indexOf(v),1);
          movingTrafficVehicles.splice(movingTrafficVehicles.indexOf(v),1);
          continue;
        }
        if(v.responding&&!v.beacon){
          v.beacon=new THREE.Mesh(new THREE.BoxGeometry(.96,.16,.24),beacon);
          v.beacon.position.y=1.55;v.g.add(v.beacon);
        }
        if(v.beacon)v.beacon.visible=v.responding;
        v.route.responsePlan=v.responding?plan:null;
      }
      alertLabel.hidden=!cityAlert.level;
      alertLabel.textContent='★'.repeat(cityAlert.level)+' '+cityAlert.phase.toUpperCase()
        +(cityAlert.secondsToDecay ? ' · '+cityAlert.secondsToDecay+' s' : '');
    }
    function rechargePulse(){pulse.recharge()}
    function startlePedestriansFromHorn(){let count=0;for(const n of npcs){const dx=n.p.group.position.x-car.position.x,dz=n.p.group.position.z-car.position.z;if(Math.hypot(dx,dz)>21)continue;const distance=Math.max(.001,Math.hypot(dx,dz));n.honkAwayX=dx/distance;n.honkAwayZ=dz/distance;n.honkedUntil=elapsed+.85;n.honkLean=dx<0?-1:1;count++}window.__lastHornReaction=count}
    window.__hornReactionState=()=>npcs.filter(n=>n.honkedUntil>elapsed).map(n=>n.name);
    window.__hornReactionPose=()=>npcs.filter(n=>n.honkedUntil>elapsed).map(n=>({name:n.name,lean:+n.p.group.rotation.z.toFixed(3),step:+(n.honkStep||0).toFixed(3),leftArm:+n.p.arms[0].rotation.z.toFixed(3),rightArm:+n.p.arms[1].rotation.z.toFixed(3)}));
    addEventListener('keydown',e=>{if(e.code!=='KeyH'||e.repeat||!started)return;if(inCar){startlePedestriansFromHorn();return}if(!inPlane&&!inBoat&&!inInterior)buyHealthKitAtMarket()});
    function showDrivingHud(){
      avatar.group.visible=false;
      prompt.style.display='none';
      speedEl.classList.add('show');
      document.querySelector('#mode').textContent='DRIVING';
      document.querySelector('#move-label').textContent='DRIVE';
      document.querySelector('#run-hint').style.display='none';
      document.querySelector('#brake-hint').style.display='flex';
      document.querySelector('#brake-hint').innerHTML='<span class="key">SPACE</span><span>BRAKE</span>';
    }
    function nearCar(){return Math.hypot(avatar.group.position.x-car.position.x,avatar.group.position.z-car.position.z)<4.4}
    function nearestParkedVehicle(x=avatar.group.position.x,z=avatar.group.position.z){let nearest=null,distance=4.8;for(const site of parkedVehicleSites){if(site.id===activeParkedVehicleId)continue;const d=Math.hypot(x-site.x,z-site.z);if(d<distance){distance=d;nearest=site}}return nearest}function nearestStoppedNpcVehicle(x=avatar.group.position.x,z=avatar.group.position.z){return findNearestStoppedTrafficVehicle(movingTrafficVehicles.filter(v=>!v.patrolId),x,z,4.8)}function transferTrafficVehicle(vehicle){const pool=roadTraffic.includes(vehicle)?roadTraffic:traffic;if(!transferStoppedTrafficVehicle(vehicle,pool))return false;const index=movingTrafficVehicles.indexOf(vehicle);if(index>=0)movingTrafficVehicles.splice(index,1);return true}window.__vehicleOwnershipProbe=()=>({owner:activeVehicleOwner,npcId:activeNpcVehicleId,stoppedNpcCount:movingTrafficVehicles.filter(v=>!v.proxyIndex&&v.stopped&&v.currentSpeed<.06).length,movingTrafficCount:movingTrafficVehicles.filter(v=>v.owner!=='player').length});
    function parkedVehicleBlocks(x,z,pad=.48){return parkedVehicleSites.some(site=>{if(inCar&&site.id===activeParkedVehicleId)return false;return blocksWalkingAgainstParkedVehicle(site,x,z,pad,{y:terrainHeight(x,z),height:1.8},terrainHeight(site.x,site.z))})}
    addEventListener('keydown',event=>{if(event.code!=='KeyC'||event.repeat||!started||inCar||inPlane||inBoat||!nearCar())return;const next=nextVehicleClass(activeVehicleClass.id);applyVehicleClass(next);say(`${next.label.toUpperCase()} READY · E TO DRIVE`)});
    function carExitPosition(){const side=1.03*activeVehicleClass.widthScale+1.5,yaw=car.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw),clear=(x,z)=>{if(!walkableLand(x,z)||nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,.55,{y:terrainHeight(x,z),height:1.8}))||nearbyTreeBounds(x,z).some(b=>Math.abs(x-b.x)<b.w/2+.55&&Math.abs(z-b.z)<b.d/2+.55)||parkedVehicleBlocks(x,z,.55))return false;const dx=x-car.position.x,dz=z-car.position.z,localX=cos*dx-sin*dz,localZ=sin*dx+cos*dz;return Math.abs(localX)>1.03*activeVehicleClass.widthScale+.48||Math.abs(localZ)>2.05*activeVehicleClass.lengthScale+.48};const cameraSide=Math.sign((camera.position.x-car.position.x)*cos-(camera.position.z-car.position.z)*sin)||1;for(const direction of [cameraSide,-cameraSide]){const x=car.position.x+cos*side*direction,z=car.position.z-sin*side*direction;if(clear(x,z))return{x,z}}return null}
    function nearPlane(){return Math.hypot(avatar.group.position.x-plane.position.x,avatar.group.position.z-plane.position.z)<6.5}
    const lakeLanding=worldToLegacy(-2052,-2000);
    const lakeLaunch=worldToLegacy(-2048,-2000);
    function nearbyLaunch(){
      const p=avatar.group.position;
      if(Math.hypot(p.x-lakeLanding.x,p.z-lakeLanding.z)<=5)return lakeLaunch;
      if(Math.hypot(p.x-188,p.z+438)<6)return {x:195.5,z:-442};
      return null;
    }
    function nearBoat(){return Boolean(nearbyLaunch())||Math.hypot(avatar.group.position.x-playerBoat.position.x,avatar.group.position.z-playerBoat.position.z)<6.2}
    function nearbyInteriorEntrance(){if(inInterior||inCar||inPlane||inBoat)return null;const world=legacyToWorld(avatar.group.position.x,avatar.group.position.z);return nearestInteriorEntrance(PUBLIC_INTERIORS,world.x,world.z,6)?.interior||null}
    function enterPublicInterior(interior){activeInterior=interior;inInterior=true;savedInteriorCamera={yaw:cameraYaw,pitch:cameraPitch};cameraYaw=Math.atan2(interior.direction[0],-interior.direction[1]);const point=interiorWorldPoint(interior,0,0),local=worldToLegacy(point.x,point.z);avatar.group.position.set(local.x,interior.elevation,local.z);avatar.group.rotation.y=Math.atan2(interior.direction[1],interior.direction[0])+Math.PI;avatarShadow.visible=false;jumpVelocity=0;jumpQueued=false;walkSpeed=0;for(const key in keys)keys[key]=false;publicInteriorGroups.get(interior.id).visible=true;for(const group of activeTerrainChunks.values())group.visible=false;visitedPublicInteriors.add(interior.id);try{localStorage.setItem(interiorStorageKey,JSON.stringify([...visitedPublicInteriors]))}catch{}document.querySelector('#mode').textContent='PUBLIC INTERIOR';say(`Entered ${interior.name}`)}
    function leavePublicInterior(){if(!activeInterior)return false;const interior=activeInterior,point={x:interior.entrance[0]+interior.direction[0]*2.5,z:interior.entrance[1]+interior.direction[1]*2.5},local=worldToLegacy(point.x,point.z);publicInteriorGroups.get(interior.id).visible=false;for(const group of activeTerrainChunks.values())group.visible=true;inInterior=false;activeInterior=null;if(savedInteriorCamera){cameraYaw=savedInteriorCamera.yaw;cameraPitch=savedInteriorCamera.pitch;savedInteriorCamera=null}avatar.group.position.set(local.x,terrainHeight(local.x,local.z),local.z);avatar.group.rotation.y=Math.atan2(interior.direction[1],interior.direction[0]);avatarShadow.visible=true;for(const key in keys)keys[key]=false;walkSpeed=0;prompt.style.display='none';document.querySelector('#mode').textContent='ON FOOT';say(`Exited to ${interior.landmarkName}`);return true}
    function boatExitPoint(){const x=playerBoat.position.x,z=playerBoat.position.z,offsets=[[0,-4],[-4,0],[4,0],[0,4],[3,3],[-3,3],[3,-3],[-3,-3]];return offsets.map(([dx,dz])=>({x:x+dx,z:z+dz})).find(p=>walkableLand(p.x,p.z)&&p.x>LEGACY_WORLD_BOUNDS.minX+1&&p.x<LEGACY_WORLD_BOUNDS.maxX-1&&p.z>LEGACY_WORLD_BOUNDS.minZ+1&&p.z<LEGACY_WORLD_BOUNDS.maxZ-1&&!nearbyBuildingBounds(p.x,p.z).some(b=>Math.abs(p.x-b.x)<b.w/2+.48&&Math.abs(p.z-b.z)<b.d/2+.48)&&!nearbyTreeBounds(p.x,p.z).some(b=>Math.abs(p.x-b.x)<b.w/2+.48&&Math.abs(p.z-b.z)<b.d/2+.48))}
    addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&started){e.preventDefault();e.stopImmediatePropagation();recoverSafely()}},true);
    function findSafeFootPoint(originX,originZ){const clear=(x,z)=>walkableLand(x,z)&&[-1,0,1].every(dx=>[-1,0,1].every(dz=>(dx===0&&dz===0)||walkableLand(x+dx*8,z+dz*8)))&&nearbyBuildingBounds(x,z).every(b=>Math.abs(x-b.x)>=b.w/2+.65||Math.abs(z-b.z)>=b.d/2+.65)&&nearbyTreeBounds(x,z).every(b=>Math.abs(x-b.x)>=b.w/2+.65||Math.abs(z-b.z)>=b.d/2+.65);for(let radius=2;radius<=80;radius+=2){const samples=Math.max(8,Math.ceil(radius*Math.PI/2));for(let sample=0;sample<samples;sample++){const angle=sample/samples*Math.PI*2,x=originX+Math.cos(angle)*radius,z=originZ+Math.sin(angle)*radius;if(clear(x,z))return {x,z}}}return clear(4,120)?{x:4,z:120}:null}
    function nearestRoadHeading(x,z,preferredYaw){const world=legacyToWorld(x,z);let nearest=null;const headingDifference=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));for(const edge of ROAD_EDGES){for(let index=1;index<edge.points.length;index++){const [ax,az]=edge.points[index-1],[bx,bz]=edge.points[index],dx=bx-ax,dz=bz-az,lengthSquared=dx*dx+dz*dz;if(lengthSquared<1e-6)continue;const t=THREE.MathUtils.clamp(((world.x-ax)*dx+(world.z-az)*dz)/lengthSquared,0,1),distance=Math.hypot(world.x-(ax+dx*t),world.z-(az+dz*t));if(distance>6)continue;const localA=worldToLegacy(ax,az),localB=worldToLegacy(bx,bz),baseYaw=Math.atan2(-(localB.x-localA.x),-(localB.z-localA.z)),forwardYaw=headingDifference(baseYaw,preferredYaw)<=headingDifference(baseYaw+Math.PI,preferredYaw)?baseYaw:baseYaw+Math.PI;if(!nearest||distance<nearest.distance-.05||(Math.abs(distance-nearest.distance)<=.05&&headingDifference(forwardYaw,preferredYaw)<headingDifference(nearest.yaw,preferredYaw)))nearest={distance,yaw:forwardYaw}}}return nearest?.yaw??preferredYaw}
    function findSafeCarPoint(originX,originZ){return findSafeVehiclePosition(originX,originZ,{isWalkable:walkableLand,isOnRoad:(x,z)=>{const point=legacyToWorld(x,z);return isWorldRoad(point.x,point.z,2.25)},buildings:nearbyBuildingBounds(originX,originZ),trees:nearbyTreeBounds(originX,originZ),traffic:movingTrafficVehicles.filter(vehicle=>vehicle.owner!=='player').map(vehicle=>({x:vehicle.g.position.x,z:vehicle.g.position.z})),minDistanceMeters:6})}
    function recoverSafely(){if(!started||paused||mapOpen||dialogue.isOpen||inInterior)return false;releaseInputs();resetCameraRigFollow();if(inPlane){plane.position.set(lastPlaneLand.x,0,lastPlaneLand.z);plane.rotation.y=lastPlaneLand.yaw;plane.rotation.z=0;planeSpeed=0;say('Aircraft recovered to the last safe landing');return true}if(inBoat){if(!boatInWater(lastBoatWater.x,lastBoatWater.z)){say('No safe water position recorded');return false}playerBoat.position.set(lastBoatWater.x,0,lastBoatWater.z);boatSpeed=0;playerBoat.rotation.y=lastBoatWater.yaw??playerBoat.rotation.y;say('Boat recovered to the last safe water');return true}const source=inCar?car.position:avatar.group.position,safe=inCar?findSafeCarPoint(source.x,source.z):findSafeFootPoint(source.x,source.z);if(!safe){say(inCar?'No safe road position nearby':'No safe recovery point nearby');return false}if(inCar){car.position.set(safe.x,terrainHeight(safe.x,safe.z),safe.z);car.rotation.y=nearestRoadHeading(safe.x,safe.z,car.rotation.y);carSpeed=0;const restart=roadsideRestartCondition(vehicleHealth.car);if(restart!=null&&restart>vehicleHealth.car){vehicleHealth.car=restart;stalledNotice.car=false;updateVehicleCondition();say(`TOW RECOVERY · ENGINE RESTARTED AT ${restart}% · SERVICE ADVISED`);saveProgress();return true}}else avatar.group.position.set(safe.x,terrainHeight(safe.x,safe.z),safe.z);say(inCar?'Vehicle recovered to a clear road':'Recovered to safe ground');return true}
    addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat)return;if(inBoat){const exit=boatExitPoint();if(!exit){say('Return to a dock or shore to leave the boat');e.stopImmediatePropagation();return}inBoat=false;avatar.group.visible=true;avatar.group.position.set(exit.x,0,exit.z);avatar.group.rotation.y=playerBoat.rotation.y;boatSpeed=0;prompt.style.display='none';speedEl.classList.remove('show');document.querySelector('#ammo').style.display='flex';document.querySelector('#mode').textContent='ON FOOT';document.querySelector('#move-label').textContent='MOVE';document.querySelector('#run-hint').style.display='flex';document.querySelector('#brake-hint').style.display='none';document.querySelector('#descend-hint').style.display='none';say('Back on the shore');saveProgress();e.stopImmediatePropagation();return}if(!inCar&&!inPlane&&nearBoat()){
      const launch=nearbyLaunch();
      if(launch&&boatInWater(launch.x,launch.z)){
        playerBoat.position.set(launch.x,-.08,launch.z);
        lastBoatWater={...launch,yaw:playerBoat.rotation.y};
      }
      inBoat=true;avatar.group.visible=false;boatSpeed=0;prompt.style.display='none';speedEl.classList.add('show');document.querySelector('#ammo').style.display='none';document.querySelector('#mode').textContent='BOATING';document.querySelector('#move-label').textContent='THROTTLE';document.querySelector('#run-hint').style.display='none';document.querySelector('#brake-hint').style.display='flex';document.querySelector('#brake-hint').innerHTML='<span class="key">S</span><span>REVERSE</span>';say('Motorboat ready · W to throttle');e.stopImmediatePropagation();}},true);
    function enter(){if(inInterior){const local=legacyToWorld(avatar.group.position.x,avatar.group.position.z);if(isAtInteriorDoor(activeInterior,local.x,local.z)){leavePublicInterior()}else{say('Walk to the entrance to leave this interior')}return}const interior=nearbyInteriorEntrance();if(interior){enterPublicInterior(interior);return}if(inPlane){if(plane.position.y>2.2){say('Land before leaving the aircraft');return}inPlane=false;avatar.group.visible=true;avatar.group.position.set(plane.position.x+4,0,plane.position.z);avatar.group.rotation.y=plane.rotation.y;planeSpeed=0;prompt.style.display='none';speedEl.classList.remove('show');document.querySelector('#ammo').style.display='flex';document.querySelector('#altitude').classList.remove('show');document.querySelector('#heading').classList.remove('show');document.querySelector('#mode').textContent='ON FOOT';document.querySelector('#move-label').textContent='MOVE';document.querySelector('#run-hint').style.display='flex';document.querySelector('#brake-hint').style.display='none';document.querySelector('#brake-hint').innerHTML='<span class="key">SPACE</span><span>BRAKE</span>';document.querySelector('#descend-hint').style.display='none';say('Aircraft parked');saveProgress();return;}if(inCar){const exit=carExitPosition();if(!exit){say('No safe room beside vehicle');return}inCar=false;avatar.group.visible=true;avatar.group.position.set(exit.x,terrainHeight(exit.x,exit.z),exit.z);avatar.group.rotation.y=car.rotation.y;carSpeed=0;prompt.style.display='none';speedEl.classList.remove('show');document.querySelector('#mode').textContent='ON FOOT';document.querySelector('#move-label').textContent='MOVE';document.querySelector('#run-hint').style.display='flex';document.querySelector('#brake-hint').style.display='none';document.querySelector('#descend-hint').style.display='none';say('Back on the street');saveProgress();return;}if(nearPlane()){inPlane=true;avatar.group.visible=false;planeSpeed=0;prompt.style.display='none';speedEl.classList.add('show');document.querySelector('#ammo').style.display='none';document.querySelector('#altitude').classList.add('show');document.querySelector('#heading').classList.add('show');document.querySelector('#mode').textContent='AIRCRAFT';document.querySelector('#move-label').textContent='THROTTLE';document.querySelector('#run-hint').style.display='none';document.querySelector('#brake-hint').style.display='flex';document.querySelector('#brake-hint').innerHTML='<span class="key">SPACE</span><span>LIFT / BRAKE</span>';document.querySelector('#descend-hint').style.display='flex';say('Prop plane ready · W to taxi, SPACE to lift');return;}const stoppedNpc=nearestStoppedNpcVehicle(),parked=nearestParkedVehicle();if(stoppedNpc){if(!transferTrafficVehicle(stoppedNpc)){say('Vehicle is no longer stopped');return}activeVehicleOwner='npc-traffic';activeNpcVehicleId=stoppedNpc.id;activeParkedVehicleId=null;scene.remove(stoppedNpc.g);car.position.set(stoppedNpc.g.position.x,terrainHeight(stoppedNpc.g.position.x,stoppedNpc.g.position.z),stoppedNpc.g.position.z);car.rotation.y=stoppedNpc.g.rotation.y;applyVehicleClass(stoppedNpc.classId)}else if(parked){activeVehicleOwner='parked-fleet';activeNpcVehicleId=null;activeParkedVehicleId=parked.id;car.position.set(parked.x,terrainHeight(parked.x,parked.z),parked.z);car.rotation.y=parked.yaw;applyVehicleClass(parked.classId)}if(stoppedNpc||parked||nearCar()){if(!stoppedNpc&&!parked&&activeVehicleOwner==='starter')activeVehicleOwner='player-starter';inCar=true;carSpeed=0;showDrivingHud();say(activeVehicleClass.label+' acquired');}else{say('Get closer to a car or aircraft');}}
    const worldMap=document.querySelector('#world-map'),worldCanvas=document.querySelector('#world-map-canvas'),worldCtx=worldCanvas.getContext('2d');let mapOpen=false,selectedDestination=null,selectedRoute=null,mapZoom=REGIONAL_ATLAS_MIN_ZOOM,mapPanX=0,mapPanZ=0,mapDrag=null,suppressMapClick=false;
    worldCanvas.style.touchAction='none';const mapHint=document.querySelector('.map-hint'),defaultMapHint=mapHint.textContent;
    let worldMapProjection=createRegionalAtlasProjection(worldCanvas.width,worldCanvas.height,WORLD_MANIFEST.envelope,undefined,{zoom:mapZoom,panX:mapPanX,panZ:mapPanZ});
    function updateWorldMapProjection(){worldMapProjection=createRegionalAtlasProjection(worldCanvas.width,worldCanvas.height,WORLD_MANIFEST.envelope,undefined,{zoom:mapZoom,panX:mapPanX,panZ:mapPanZ});mapPanX=worldMapProjection.panX;mapPanZ=worldMapProjection.panZ;return worldMapProjection}
    function toggleMap(open=!mapOpen){mapOpen=open;worldMap.classList.toggle('open',mapOpen);if(mapOpen){mapHint.textContent=defaultMapHint;releaseInputs();drawWorldMap()}}
    const pauseMenu=document.querySelector('#pause-menu'),pauseActions=document.querySelector('#pause-actions'),settingsPanel=document.querySelector('#game-settings'),volumeInput=document.querySelector('#vehicle-volume'),volumeValue=document.querySelector('#vehicle-volume-value'),sensitivityInput=document.querySelector('#camera-sensitivity'),sensitivityValue=document.querySelector('#camera-sensitivity-value'),qualityInput=document.querySelector('#quality-preset'),reduceMotionInput=document.querySelector('#reduce-motion'),controlActionInput=document.querySelector('#control-action'),bindControlButton=document.querySelector('#bind-control'),controlBindingStatus=document.querySelector('#control-binding-status');let settingsScreenOpen=false,settingsFromStart=false,bindingAction=null;
    function showSettings(fromStart=false){settingsScreenOpen=true;settingsFromStart=fromStart;pauseActions.hidden=true;settingsPanel.hidden=false;pauseMenu.setAttribute('aria-labelledby','settings-title');pauseMenu.classList.add('open');pauseMenu.setAttribute('aria-hidden','false');volumeInput.value=String(currentSettings.vehicleVolume);volumeValue.textContent=`${currentSettings.vehicleVolume}%`;sensitivityInput.value=String(currentSettings.cameraSensitivity);sensitivityValue.textContent=`${currentSettings.cameraSensitivity}%`;qualityInput.value=currentSettings.quality;reduceMotionInput.checked=currentSettings.reduceMotion;refreshMovementBindings();volumeInput.focus()}
    function closeSettings(){settingsScreenOpen=false;settingsPanel.hidden=true;pauseActions.hidden=false;pauseMenu.setAttribute('aria-labelledby','pause-title');bindingAction=null;if(settingsFromStart){pauseMenu.classList.remove('open');pauseMenu.setAttribute('aria-hidden','true')}settingsFromStart=false}
    document.querySelector('#pause-settings').addEventListener('click',()=>showSettings(false));document.querySelector('#start-settings').addEventListener('click',event=>{event.stopPropagation();showSettings(true)});document.querySelector('#settings-back').addEventListener('click',closeSettings);
    const motionPreferenceHint=document.createElement('small');motionPreferenceHint.id='motion-preference-status';motionPreferenceHint.setAttribute('aria-live','polite');motionPreferenceHint.textContent=currentSettings.reduceMotionAuto?'Following device preference':'Using saved setting';reduceMotionInput.closest('.setting-row').insertAdjacentElement('afterend',motionPreferenceHint);
    function persistSettings(){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(currentSettings));if(started)saveProgress()}catch{say('Settings could not be saved')}}
    volumeInput.addEventListener('input',()=>{currentSettings.vehicleVolume=Number(volumeInput.value);volumeValue.textContent=`${currentSettings.vehicleVolume}%`;vehicleAudio.setVolume(currentSettings.vehicleVolume/100);persistSettings()});
    sensitivityInput.addEventListener('input',()=>{currentSettings.cameraSensitivity=Number(sensitivityInput.value);sensitivityValue.textContent=`${currentSettings.cameraSensitivity}%`;persistSettings()});
    qualityInput.addEventListener('change',()=>{currentSettings.quality=qualityInput.value;applyQuality(currentSettings.quality);persistSettings()});
    reduceMotionInput.addEventListener('change',()=>{currentSettings.reduceMotion=reduceMotionInput.checked;currentSettings.reduceMotionAuto=false;motionPreferenceHint.textContent='Using saved setting';persistSettings()});motionPreference?.addEventListener?.('change',event=>{if(!currentSettings.reduceMotionAuto)return;currentSettings.reduceMotion=event.matches;reduceMotionInput.checked=event.matches;persistSettings()});
    bindControlButton.addEventListener('click',()=>{bindingAction=controlActionInput.value;controlBindingStatus.textContent=`Press a key for ${bindingAction}. Esc cancels.`;bindControlButton.textContent='Waiting for key…'});
    function bindMovementKey(action,code){const candidate=normalizeSettings({...currentSettings,controls:{...currentSettings.controls,[action]:code}});if(candidate.controls[action]!==code){controlBindingStatus.textContent='That key is reserved or already used. Choose another.';return false}currentSettings.controls=candidate.controls;refreshMovementBindings();persistSettings();controlBindingStatus.textContent=`${action[0].toUpperCase()+action.slice(1)} is now ${readableKey(code)}.`;bindControlButton.textContent='Bind selected key';return true}
    addEventListener('keydown',event=>{if(settingsScreenOpen){if(bindingAction){if(event.code==='Escape'){bindingAction=null;controlBindingStatus.textContent='Binding canceled.';bindControlButton.textContent='Bind selected key'}else bindMovementKey(bindingAction,event.code);event.preventDefault();event.stopImmediatePropagation();return}if(event.code==='Escape'&&!event.repeat)closeSettings();event.stopImmediatePropagation();return}if(movementPhysicalCodes.has(event.code)){const logicalCode=movementKeyMap.get(event.code);if(logicalCode&&started&&!paused&&!(planeInputLock&&inPlane&&logicalCode==='KeyW'))keys[logicalCode]=true;event.preventDefault();event.stopImmediatePropagation()}},true);
    addEventListener('keyup',event=>{if(movementPhysicalCodes.has(event.code)){const logicalCode=movementKeyMap.get(event.code);if(logicalCode)keys[logicalCode]=false;if(logicalCode==='KeyW'||event.code==='KeyW'||event.code==='ArrowUp')planeInputLock=false;event.stopImmediatePropagation()}},true);
    function saveProgress(){const lakeCheckpoint=inBoat&&mission.started&&mission.kind==='lake'&&!mission.completed;
      if(!started||inInterior||inPlane||(inBoat&&!lakeCheckpoint))return false;
      const exit=inCar?carExitPosition():null,player=lakeCheckpoint?lakeLanding:inCar?exit:avatar.group.position;if(!player)return false;const floor=terrainHeight(player.x,player.z);if(!walkableLand(player.x,player.z)||(!inCar&&player.y>floor+.08)||inCar&&!walkableLand(car.position.x,car.position.z))return false;const vehicle={x:car.position.x,z:car.position.z,yaw:car.rotation.y,classId:activeVehicleClass.id,condition:vehicleHealth.car,owner:activeVehicleOwner,sourceId:activeNpcVehicleId??activeParkedVehicleId,sourceSite:activeParkedVehicleId?(()=>{const site=parkedVehicleSites.find(s=>s.id===activeParkedVehicleId);return site?{x:site.x,z:site.z}:null})():null},planeState=plane.position.y<2.2&&planeLandingSafe(plane.position.x,plane.position.z)?{x:plane.position.x,z:plane.position.z,yaw:plane.rotation.y,condition:vehicleHealth.plane}:loadedSave?.transports?.plane??null,boatState=boatInWater(playerBoat.position.x,playerBoat.position.z)?{x:playerBoat.position.x,z:playerBoat.position.z,yaw:playerBoat.rotation.y,condition:vehicleHealth.boat}:loadedSave?.transports?.boat??null,transports={plane:planeState,boat:boatState};const result=saveSystem.write({worldId:WORLD_MANIFEST.id,worldSeed:WORLD_MANIFEST.seed,player:{x:player.x,z:player.z},vehicle,transports,records,cash:cashBalance,health:playerHealth,discoveries:[...savedDiscoveries],visitedInteriors:[...visitedPublicInteriors],mission:mission.serialize(),settings:currentSettings});if(result.ok)lastSafeSave=result.save;if(!result.ok&&elapsed-lastSaveWarningAt>10){say(result.issue==='quota'?'Progress storage is full':'Progress could not be saved');lastSaveWarningAt=elapsed}return result.ok}
    function releaseInputs(){for(const key in keys)keys[key]=false;planeInputLock=false;mouseDown=false;jumpQueued=false;walkSpeed=0;renderer.domElement._lookTouchId=undefined;renderer.domElement._tx=undefined;renderer.domElement._ty=undefined;for(const button of document.querySelectorAll('#touch-controls button.held'))button.dispatchEvent(new PointerEvent('pointercancel'))}
    const choice=document.querySelector('#route-choice');
    const routeStart=document.querySelector('#route-start');
    const retryStop=document.querySelector('#route-retry');
    const cancelRoute=document.querySelector('#route-cancel');
    for(const [kind,route] of regionalActivities)choice.add(new Option(route.title,kind));
    function refreshBoard(){
      const busy=mission.started&&!mission.completed;
      const route=regionalActivities.get(choice.value);
      for (const option of choice.options) {
        const wins = records[option.value]?.wins ?? 0;
        option.textContent = regionalActivities.get(option.value).title + (wins ? ' · ✓ '+wins : '');
      }
      document.querySelector('#route-records').textContent=activitySummary(records);
      choice.hidden=routeStart.hidden=busy;
      cancelRoute.hidden=!busy;
      retryStop.hidden=!busy||!regionalActivities.has(mission.kind);
      document.querySelector('#route-summary').textContent=busy
        ? mission.title.textContent+' · '+mission.detail.textContent
        : route.stops[0].name+' · '+route.stops.length+' stops · $'+route.reward+' · Replayable';
    }
    let photoRequested=false, pendingPrint=false, hidePrint;
    const fieldPrint=document.createElement('canvas');
    fieldPrint.width=480;
    fieldPrint.height=270;
    fieldPrint.hidden=true;
    fieldPrint.id='field-print';
    fieldPrint.setAttribute('aria-label','Latest Pinewood field photograph');
    document.body.appendChild(fieldPrint);
    mission.onPhoto=()=>{pendingPrint=true};
    function developPhoto(){
      pendingPrint=false;
      fieldPrint.getContext('2d').drawImage(renderer.domElement,0,0,480,270);
      fieldPrint.hidden=false;
      clearTimeout(hidePrint);
      hidePrint=setTimeout(()=>{fieldPrint.hidden=true},3500);
    }
    window.addEventListener('keydown',event=>{
      if(event.code==='KeyP'&&!event.repeat&&started&&!paused&&!mapOpen&&!dialogue.isOpen&&mission.kind==='photo')photoRequested=true;
    });
    mission.onCheckpoint=saveProgress;
    let routeOnWater=false, activityWaypoint=null;
    mission.onTarget=stop=>{
      routeOnWater=inBoat;
      if(stop?.mode==='boat'&&!inBoat)stop=regionalActivities.get('lake').stops[0];
      if(stop){
        selectedDestination=activityWaypoint={...stop.target,id:'activity-'+mission.kind+'-'+mission.stage};
      }else {
        if(selectedDestination===activityWaypoint)selectedDestination=null;
        activityWaypoint=null;
      }
      selectedRoute=null;
    };
    choice.onchange=refreshBoard;
    function finishBoardAction(){
      saveProgress();
      setPaused(false);
    }
    routeStart.onclick=()=>{if(mission.startRoute(choice.value))finishBoardAction()};
    retryStop.onclick=()=>{if(mission.retry())finishBoardAction()};
    cancelRoute.onclick=()=>{if(mission.cancel())finishBoardAction()};
    function setPaused(value){if(value)refreshBoard();if(value&&(!started||mapOpen||dialogue.isOpen))return false;if(value)saveProgress();paused=Boolean(value);pauseMenu.classList.toggle('open',paused);pauseMenu.setAttribute('aria-hidden',String(!paused));if(paused)vehicleAudio.pause();else vehicleAudio.resume();if(paused){releaseInputs();pauseMenu.querySelector('button').focus()}else renderer.domElement.focus();return true}
    document.querySelector('#pause-resume').addEventListener('click',()=>setPaused(false));
    function atlasCanvasPoint(event){const rect=worldCanvas.getBoundingClientRect();return {x:(event.clientX-rect.left)/rect.width*worldCanvas.width,y:(event.clientY-rect.top)/rect.height*worldCanvas.height}}
    worldCanvas.addEventListener('wheel',event=>{if(!mapOpen)return;event.preventDefault();const pointer=atlasCanvasPoint(event),anchor=worldMapProjection.unproject(pointer.x,pointer.y);mapZoom=Math.max(REGIONAL_ATLAS_MIN_ZOOM,Math.min(REGIONAL_ATLAS_MAX_ZOOM,mapZoom*Math.exp(-event.deltaY*.001)));updateWorldMapProjection();const projected=worldMapProjection.project(anchor.x,anchor.z),metersPerPixel=1/worldMapProjection.pixelsPerMeter;mapPanX+=(projected[0]-pointer.x)*metersPerPixel;mapPanZ+=(projected[1]-pointer.y)*metersPerPixel;updateWorldMapProjection();drawWorldMap()},{passive:false});
    worldCanvas.addEventListener('pointerdown',event=>{if(!mapOpen||event.button!==0)return;const point=atlasCanvasPoint(event);mapDrag={pointerId:event.pointerId,startX:point.x,startY:point.y,panX:mapPanX,panZ:mapPanZ,moved:false};worldCanvas.setPointerCapture(event.pointerId);event.preventDefault()});
    worldCanvas.addEventListener('pointermove',event=>{if(!mapOpen||!mapDrag||mapDrag.pointerId!==event.pointerId)return;const point=atlasCanvasPoint(event),dx=point.x-mapDrag.startX,dy=point.y-mapDrag.startY;if(Math.hypot(dx,dy)>3)mapDrag.moved=true;if(!mapDrag.moved)return;const metersPerPixel=1/worldMapProjection.pixelsPerMeter;mapPanX=mapDrag.panX-dx*metersPerPixel;mapPanZ=mapDrag.panZ-dy*metersPerPixel;updateWorldMapProjection();drawWorldMap()});
    function endAtlasDrag(event){if(!mapDrag||mapDrag.pointerId!==event.pointerId)return;if(mapDrag.moved){suppressMapClick=true;setTimeout(()=>{suppressMapClick=false},0)}if(worldCanvas.hasPointerCapture(event.pointerId))worldCanvas.releasePointerCapture(event.pointerId);mapDrag=null}
    worldCanvas.addEventListener('pointerup',endAtlasDrag);worldCanvas.addEventListener('pointercancel',endAtlasDrag);
    worldCanvas.addEventListener('click',event=>{
      if(!mapOpen||suppressMapClick)return;
      const {x,y}=atlasCanvasPoint(event), projection=worldMapProjection;
      const bounds=projection.bounds;
      if(x<bounds.x||x>bounds.x+bounds.width||y<bounds.y||y>bounds.y+bounds.height)return;
      const point=projection.unproject(x,y), world=WORLD_MANIFEST.envelope;
      if(point.x<world.minX||point.x>world.maxX||point.z<world.minZ||point.z>world.maxZ)return;
      const radius=10/projection.pixelsPerMeter;
      const named=nearestRegionalAtlasDestination(projection,x,y,DESTINATIONS,Math.min(95,radius));
      if(selectedDestination && selectedDestination!==activityWaypoint &&
          Math.hypot(point.x-selectedDestination.center[0],point.z-selectedDestination.center[1])<=radius){
        selectedDestination=activityWaypoint;
      }else if(named){
        selectedDestination=named;
      }else{
        const local=worldToLegacy(point.x,point.z);
        if(!inBoat&&!inPlane&&!walkableLand(local.x,local.z)){
          mapHint.textContent='SELECT LAND OR A ROAD FOR GROUND TRAVEL';
          return;
        }
        selectedDestination={id:'custom-pin',name:'Dropped pin',center:[point.x,point.z],regionId:streetRegionAt(point)?.id??nearestRegionId(point,REGIONS)};
      }
      mapHint.textContent=defaultMapHint;
      selectedRoute=null;
      drawWorldMap();
    });
    addEventListener('keydown',e=>{if(paused){if(pauseMenu.contains(e.target)&&e.code!=='Escape'){e.stopImmediatePropagation();return}if(e.code==='Escape'&&!e.repeat)setPaused(false);e.preventDefault();e.stopImmediatePropagation();return}if(planeInputLock&&inPlane&&(e.code==='KeyW'||e.code==='ArrowUp'))return;keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlLeft','ControlRight'].includes(e.code))e.preventDefault();if(e.code==='KeyE'&&!e.repeat&&started)enter();if(e.code==='KeyM'&&!e.repeat&&started)toggleMap();if(e.code==='KeyF'&&!e.repeat&&started&&!inCar&&!inPlane&&!inBoat&&!inInterior){if(!dialogue.isOpen)for(const code of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight'])keys[code]=false;dialogue.interact()}if(e.code==='KeyQ'&&!e.repeat&&started)firePulse();if(e.code==='KeyR'&&!e.repeat&&started)rechargePulse();if(e.code==='KeyH'&&!e.repeat&&started&&inCar)vehicleAudio.honk();if(e.code==='Escape'&&mapOpen)toggleMap(false);else if(e.code==='Escape'&&dialogue.isOpen)dialogue.close();else if(e.code==='Escape'&&!e.repeat&&started)setPaused(true)});addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyW'||e.code==='ArrowUp')planeInputLock=false});addEventListener('blur',releaseInputs);addEventListener('pagehide',saveProgress);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseInputs()});
    renderer.domElement.addEventListener('mousedown',()=>{mouseDown=true});addEventListener('mouseup',()=>mouseDown=false);addEventListener('mousemove',e=>{if(mouseDown&&started&&!paused){const sensitivity=currentSettings.cameraSensitivity/100;cameraYaw-=e.movementX*.003*sensitivity;cameraPitch=THREE.MathUtils.clamp(cameraPitch+e.movementY*.0015*sensitivity,-.05,.62)}});
    renderer.domElement.addEventListener('touchstart',e=>{const touch=e.changedTouches[0];if(touch){renderer.domElement._lookTouchId=touch.identifier;renderer.domElement._tx=touch.clientX;renderer.domElement._ty=touch.clientY}},{passive:true});renderer.domElement.addEventListener('touchmove',e=>{const touch=[...e.changedTouches].find(t=>t.identifier===renderer.domElement._lookTouchId);if(touch&&renderer.domElement._tx!==undefined&&!paused){const sensitivity=currentSettings.cameraSensitivity/100;cameraYaw-=(touch.clientX-renderer.domElement._tx)*.006*sensitivity;cameraPitch=THREE.MathUtils.clamp(cameraPitch+(touch.clientY-renderer.domElement._ty)*.003*sensitivity,-.05,.62);renderer.domElement._tx=touch.clientX;renderer.domElement._ty=touch.clientY}},{passive:true});renderer.domElement.addEventListener('touchend',e=>{if([...e.changedTouches].some(t=>t.identifier===renderer.domElement._lookTouchId)){renderer.domElement._lookTouchId=undefined;renderer.domElement._tx=undefined;renderer.domElement._ty=undefined}},{passive:true});renderer.domElement.addEventListener('touchcancel',e=>{if([...e.changedTouches].some(t=>t.identifier===renderer.domElement._lookTouchId)){renderer.domElement._lookTouchId=undefined;renderer.domElement._tx=undefined;renderer.domElement._ty=undefined}},{passive:true});
    start.addEventListener('click',async()=>{if(loadedSave){if(!urbanBlockLayoutReady)await urbanBlockLayoutInstallPromise;const origin=loadedSave.player,clear=(x,z)=>clearPedestrianPoint(x,z,1.35)&&!nearbyTreeBounds(x,z).some(tree=>Math.abs(x-tree.x)<tree.w/2+1.35&&Math.abs(z-tree.z)<tree.d/2+1.35)&&!parkedVehicleBlocks(x,z,1.35);const safe=findSafeNewGameSpawn(origin,clear);if(safe){avatar.group.position.set(safe.x,terrainHeight(safe.x,safe.z),safe.z);say(safe===origin?'Saved progress restored':'Saved location obstructed · moved to a safe nearby spot')}else say('Saved location unavailable · starting in the city');mission.restore(loadedSave.mission)}else if(saveLoadIssue)say(saveLoadIssue==='malformed'?'Save data is unreadable; starting in the city':saveLoadIssue==='unavailable'?'Progress storage is unavailable; starting in the city':'Saved progress is incompatible; starting in the city');started=true;document.body.classList.add('playing');start.classList.add('hidden');renderer.domElement.focus();if(!loadedSave&&!saveLoadIssue)say('Welcome to San Amaro');saveProgress();});
    newGameButton.addEventListener('click',event=>{event.stopPropagation();if(!window.confirm('Start a new city? This clears saved progress and discoveries.'))return;const cleared=saveSystem.clear();if(!cleared.ok){say('Saved progress could not be cleared');return}try{localStorage.removeItem(scenicStorageKey);localStorage.removeItem(interiorStorageKey)}catch{say('Old discoveries could not be cleared')}location.reload()});
    start.addEventListener('click',()=>vehicleAudio.unlock());
    const forward=new THREE.Vector3(),camTarget=new THREE.Vector3(),camPos=new THREE.Vector3();
    const mapCanvas=document.querySelector('#minimap'),mapCtx=mapCanvas.getContext('2d'),mapHeading=document.querySelector('#map-heading'),mapGuidance=document.querySelector('#map-guidance');let lastMapGuidance='';
    const minimapBuildingIndex=createMinimapBuildingIndex([...buildingBounds,...regionalBuildingBounds],{localToWorld:legacyToWorld}),minimapBuildingCandidates=[];
    const regionalMinimapRoads=ROAD_EDGES.map(edge=>({bridge:Boolean(edge.bridge),roadClass:edge.roadClass,pavedWidthM:edge.pavedWidthM,points:edge.points.map(([x,z])=>({x,z}))}));
    function navigationPlayer(){return inBoat?playerBoat.position:inCar?car.position:inPlane?plane.position:avatar.group.position}
    function refreshNavigationRoute(player){
      if(!selectedDestination){selectedRoute=null;return}
      const origin=legacyToWorld(player.x,player.z);
      const sameTarget=selectedRoute?.destinationCenter?.[0]===selectedDestination.center[0]
        &&selectedRoute?.destinationCenter?.[1]===selectedDestination.center[1];
      const deck=inCar?currentCarBridgeEdgeId:currentFootBridgeEdgeId;
      const preferredOriginRoadId=deck ?? (sameTarget&&selectedRoute.originAccessMeters>selectedRoute.originAccessToleranceMeters
        ?selectedRoute.originRoadId:null);
      selectedRoute=inPlane||inBoat?planDirectRoute(origin,selectedDestination)
        :planRegionalRoute(origin,selectedDestination,undefined,undefined,{
          preferredOriginRoadId, originSnapHysteresisMeters:deck ? deckLimits.get(deck) : 3,
        });
    }
    function updateMapGuidance(){const instruction=getNextRouteInstruction(selectedRoute,inCar?car.rotation.y:null);let text='';if(instruction){if(instruction.type==='join-road'){const action=instruction.turnType?`JOIN ${instruction.turnType.toUpperCase()}`:'JOIN ROAD';text=instruction.distanceMeters<15?`${action} NOW`:`${action} · ${Math.round(instruction.distanceMeters)} M`;if(instruction.nextTurnType)text+=` · THEN ${instruction.nextTurnType.toUpperCase()}`}else if(instruction.type==='align')text=`TURN ${instruction.turnType.toUpperCase()} NOW`;else if(instruction.type==='left'||instruction.type==='right')text=instruction.distanceMeters<20?`TURN ${instruction.type.toUpperCase()} NOW`:`NEXT ${instruction.type.toUpperCase()} · ${instruction.distanceMeters} M`;else if(instruction.type==='direct')text=`${inPlane?'FLY':'BOAT'} DIRECT · ${(instruction.distanceMeters/1000).toFixed(1)} KM`;else if(instruction.type==='arrive')text=`ARRIVED · ${selectedDestination?.name??'DESTINATION'}`;else text=`FOLLOW ROAD · ${(instruction.distanceMeters/1000).toFixed(1)} KM`}if(text!==lastMapGuidance){mapGuidance.textContent=text;mapGuidance.title=text;lastMapGuidance=text}mapGuidance.classList.toggle('active',Boolean(text))}
    function mapPoint(x,z,cx,cz){return worldToMinimapCanvas(x,z,cx,cz)}
    function currentPlayerMarker(){return {mode:inCar?'car':inPlane?'plane':inBoat?'boat':'onFoot',yaw:inCar?car.rotation.y:inPlane?plane.rotation.y:inBoat?playerBoat.rotation.y:avatar.group.rotation.y,speed:inCar?carSpeed:inPlane?planeSpeed:inBoat?boatSpeed:walkSpeed}}
    const minimapRoadHalfExtent=157/1.12;
    const MINIMAP_LAND_SIZE=184,MINIMAP_LAND_DISPLAY_SIZE=346,MINIMAP_LAND_CELL_METERS=8;
    const minimapLandCanvas=document.createElement('canvas');minimapLandCanvas.width=minimapLandCanvas.height=MINIMAP_LAND_SIZE;
    const minimapLandContext=minimapLandCanvas.getContext('2d');let minimapLandCenter=null;
    function drawMinimapLand(target){
      const centerX=(Math.floor(target.x/MINIMAP_LAND_CELL_METERS)+.5)*MINIMAP_LAND_CELL_METERS,centerZ=(Math.floor(target.z/MINIMAP_LAND_CELL_METERS)+.5)*MINIMAP_LAND_CELL_METERS;
      if(!minimapLandCenter||minimapLandCenter.x!==centerX||minimapLandCenter.z!==centerZ){
        const pixels=sampleMinimapLandMask({centerX,centerZ,size:MINIMAP_LAND_SIZE,displayWidth:MINIMAP_LAND_DISPLAY_SIZE,pixelsPerMeter:1.12,localToWorld:(x,z)=>({x,z}),isLand:isWorldLand});
        const image=minimapLandContext.createImageData(MINIMAP_LAND_SIZE,MINIMAP_LAND_SIZE);image.data.set(pixels);minimapLandContext.putImageData(image,0,0);minimapLandCenter={x:centerX,z:centerZ};
      }
      const offsetX=158-MINIMAP_LAND_DISPLAY_SIZE/2+(centerX-target.x)*1.12,offsetY=158-MINIMAP_LAND_DISPLAY_SIZE/2+(centerZ-target.z)*1.12;
      mapCtx.drawImage(minimapLandCanvas,offsetX,offsetY,MINIMAP_LAND_DISPLAY_SIZE,MINIMAP_LAND_DISPLAY_SIZE);
    }
    function drawMap(target){const localTarget=target;target=legacyToWorld(localTarget.x,localTarget.z);const c=mapCtx;c.clearRect(0,0,316,316);c.save();c.beginPath();c.arc(158,158,157,0,Math.PI*2);c.clip();c.fillStyle='#263b38';c.fillRect(0,0,316,316);
      const navPlayer=navigationPlayer();refreshNavigationRoute(navPlayer);updateMapGuidance();
      // Terrain and the shared road graph use source-world coordinates, like the atlas.
      let p;drawMinimapLand(target);

      c.lineCap='round';c.lineJoin='round';for(const road of regionalMinimapRoads){if(!polylineIntersectsBounds(road.points,{minX:target.x-minimapRoadHalfExtent,maxX:target.x+minimapRoadHalfExtent,minZ:target.z-minimapRoadHalfExtent,maxZ:target.z+minimapRoadHalfExtent},minimapRoadCullMarginMeters(road,1.12)))continue;c.beginPath();road.points.forEach((point,index)=>{p=mapPoint(point.x,point.z,target.x,target.z);if(index===0)c.moveTo(...p);else c.lineTo(...p)});c.strokeStyle=road.bridge?'#d1bd91':road.roadClass==='highway'?'#29312e':['arterial','main-street','boulevard'].includes(road.roadClass)?'#414943':road.roadClass==='collector'?'#505750':road.roadClass==='causeway'?'#b49d71':'#646d66';c.lineWidth=minimapRoadWidthPixels(road,1.12);c.stroke();if(road.bridge){c.strokeStyle='#f0dfb7';c.lineWidth=1;c.setLineDash([5,6]);c.stroke();c.setLineDash([])}}
      c.fillStyle='rgba(237,227,199,.78)';
      for(const b of minimapBuildingIndex.query(target.x,target.z,minimapRoadHalfExtent,minimapBuildingCandidates)){
        for(const footprint of b.mapFootprints||[b]){
          const localX=footprint.x??b.x,localZ=footprint.z??b.z,world=legacyToWorld(localX,localZ);p=mapPoint(world.x,world.z,target.x,target.z);
          if(Number.isFinite(footprint.width)&&Number.isFinite(footprint.depth)){
            const corners=rotatedFootprintCorners(localX,localZ,footprint.width,footprint.depth,footprint.rotation??b.rotation??0);
            c.fillStyle=b.landmark?'#dfc57f':'rgba(237,227,199,.78)';c.beginPath();corners.forEach((corner,index)=>{const worldCorner=legacyToWorld(corner.x,corner.z),point=mapPoint(worldCorner.x,worldCorner.z,target.x,target.z);if(index===0)c.moveTo(...point);else c.lineTo(...point)});c.closePath();c.fill();
          }else{
            const w=b.w*1.12,d=b.d*1.12;if(p[0]+w/2<0||p[0]-w/2>316||p[1]+d/2<0||p[1]-d/2>316)continue;
            c.fillStyle=b.landmark?'#dfc57f':'rgba(237,227,199,.78)';c.fillRect(p[0]-w/2,p[1]-d/2,w,d);
          }
        }
      }
      for(const site of streetLife.sites){
        if(!site.event.target || Math.abs(site.x-target.x)>140 || Math.abs(site.z-target.z)>140)continue;
        const world=legacyToWorld(site.x,site.z);
        p=mapPoint(world.x,world.z,target.x,target.z);
        c.fillStyle='#ffcb48';c.beginPath();c.arc(p[0],p[1],9,0,Math.PI*2);c.fill();
        c.fillStyle='#302415';c.font='bold 15px monospace';c.fillText('!',p[0]-4,p[1]+5);
      }
      for(const n of npcs){const world=legacyToWorld(n.p.group.position.x,n.p.group.position.z);p=mapPoint(world.x,world.z,target.x,target.z);c.fillStyle='#d4a676';c.beginPath();c.arc(p[0],p[1],2.4,0,7);c.fill()}
      let world=legacyToWorld(car.position.x,car.position.z);p=mapPoint(world.x,world.z,target.x,target.z);if(Math.abs(p[0]-158)<153&&Math.abs(p[1]-158)<153){c.fillStyle='#f08b5f';c.beginPath();c.arc(p[0],p[1],5,0,7);c.fill();c.strokeStyle='#241f1c';c.lineWidth=1.5;c.stroke()}
      world=legacyToWorld(plane.position.x,plane.position.z);p=mapPoint(world.x,world.z,target.x,target.z);if(Math.abs(p[0]-158)<153&&Math.abs(p[1]-158)<153){c.fillStyle='#f0cf6e';c.beginPath();c.arc(p[0],p[1],4,0,7);c.fill()}
      for(const s of scenicSpots){if(s.found)continue;world=legacyToWorld(s.x,s.z);p=mapPoint(world.x,world.z,target.x,target.z);const objective=s.name===mission.objectiveName&&mission.started&&!mission.completed,landmark=s.name==='Starfish Light';c.fillStyle=objective?'#c8ff70':landmark?'#fff0b5':'#ff6eb7';c.beginPath();c.arc(p[0],p[1],objective||landmark?5:3.1,0,7);c.fill();if(objective||landmark){c.strokeStyle='#fff';c.lineWidth=1;c.stroke()}}
      if(selectedRoute?.points?.length){c.beginPath();selectedRoute.points.forEach(([x,z],index)=>{p=mapPoint(x,z,target.x,target.z);if(index===0)c.moveTo(...p);else c.lineTo(...p)});c.strokeStyle='rgba(12,24,22,.92)';c.lineWidth=8;c.stroke();c.strokeStyle='#c8ff70';c.lineWidth=4;c.stroke()}
      const marker=currentPlayerMarker();c.translate(158,158);c.rotate(playerWorldMarkerMapRotation(marker));c.fillStyle='#c8ff70';c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill();c.restore();mapHeading.textContent=selectedDestination&&selectedRoute?`GPS ${ (selectedRoute.distanceMeters/1000).toFixed(1) } KM`:`${Math.round(localTarget.x)}, ${Math.round(localTarget.z)}`;mapHeading.title=selectedDestination?.name??'Player coordinates';
    }
    function drawLegacyWorldMap(){const c=worldCtx;c.clearRect(0,0,1100,1000);const point=(x,z)=>[48+(x+700)/1400*1004,36+(z+800)/1680*920];c.fillStyle='#397b83';c.fillRect(0,0,1100,1000);let a=point(-650,-158),b=point(650,850);c.fillStyle='#75856b';c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);a=point(180,-645);c.fillStyle='#d5c295';c.beginPath();c.ellipse(a[0],a[1],244/1400*1004,184/1680*920,0,0,Math.PI*2);c.fill();
      for(const edge of ROAD_EDGES){c.beginPath();edge.points.forEach(([x,z],index)=>{const p=worldToLegacy(x,z),q=point(p.x,p.z);if(index===0)c.moveTo(q[0],q[1]);else c.lineTo(q[0],q[1])});c.strokeStyle=edge.roadClass==='highway'?'#252b28':['arterial','main-street','boulevard'].includes(edge.roadClass)?'#343c38':edge.roadClass==='collector'?'#555e57':['rural','mountain','scenic','causeway'].includes(edge.roadClass)?'#9b8e70':'#535a58';c.lineWidth=edge.roadClass==='highway'?13:['arterial','main-street','boulevard'].includes(edge.roadClass)?10:edge.roadClass==='collector'?7:edge.roadClass==='industrial'?6:4.6;c.lineCap='round';c.lineJoin='round';c.stroke()}
      c.fillStyle='#e5e0ca';a=point(509.7,660);b=point(510.3,824);c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
      for(const q of [...buildingBounds,...regionalBuildingBounds]){if(q.x+q.w/2< -700||q.x-q.w/2>700||q.z+q.d/2< -800||q.z-q.d/2>880)continue;a=point(q.x-q.w/2,q.z-q.d/2);b=point(q.x+q.w/2,q.z+q.d/2);c.fillStyle=q.landmark?'#d5bd79':'#454d48';c.fillRect(a[0],a[1],Math.max(1,b[0]-a[0]),Math.max(1,b[1]-a[1]))}
      const compactMap=innerWidth<520;c.font=`bold ${compactMap?28:14}px monospace`;c.fillStyle='#f0dfbf';const mapLabels=compactMap?[['STARFISH KEY',180,-645],['DOWNTOWN',0,0],['NEON MILE',1000,-700],['PORT AZURE',-1000,-2000],['PALM HEIGHTS',300,620],['AIRFIELD',1400,2200]]:[['OCEAN DRIVE',-440,-115],['PIER LIGHTS',190,-230],['STARFISH KEY',180,-645],['STARFISH LIGHT',385,-620],['DOWNTOWN',0,0],['NEON MILE',1000,-700],['PORT AZURE',-1000,-2000],['PALM HEIGHTS',300,620],['AIRFIELD',1400,2200]];for(const [label,x,z] of mapLabels){a=point(x,z);c.fillText(label,a[0]+8,a[1]-8)}
      for(const s of scenicSpots){if(s.found)continue;a=point(s.x,s.z);const objective=s.name===mission.objectiveName&&mission.started&&!mission.completed,landmark=s.name==='Starfish Light';c.fillStyle=objective?'#c8ff70':landmark?'#fff0b5':'#ff6eb7';c.beginPath();c.arc(a[0],a[1],objective||landmark?9:6,0,7);c.fill();if(objective||landmark){c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke()}}
      for(const destination of DESTINATIONS){const p=worldToLegacy(...destination.center);a=point(p.x,p.z);c.fillStyle='#75e2db';c.beginPath();c.arc(a[0],a[1],4,0,7);c.fill()}const target=navigationPlayer();a=point(target.x,target.z);c.fillStyle='#c8ff70';c.beginPath();c.arc(a[0],a[1],8,0,7);c.fill();c.strokeStyle='#14201d';c.lineWidth=2;c.stroke();
    }
    function createWorldMapTerrainCanvas(){const width=400,height=400,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d'),placeholder=createAtlasTerrainCanvas(document,WORLD_MANIFEST.envelope,isWorldLand,{resolution:100});context.drawImage(placeholder,0,0,width,height);if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'){setTimeout(()=>{const detailed=createAtlasTerrainCanvas(document,WORLD_MANIFEST.envelope,isWorldLand,{elevationAt:worldElevation,regions:REGIONS,resolution:width});context.clearRect(0,0,width,height);context.drawImage(detailed,0,0,width,height)},0);return canvas}const worker=new Worker(new URL('./world/atlas-terrain-worker.mjs',import.meta.url),{type:'module'});worker.addEventListener('message',event=>{if(event.data?.bitmap){context.clearRect(0,0,width,height);context.drawImage(event.data.bitmap,0,0,width,height);event.data.bitmap.close()}worker.terminate()},{once:true});worker.addEventListener('error',()=>worker.terminate(),{once:true});worker.postMessage({resolution:width});return canvas}
    const worldMapTerrainCanvas=createWorldMapTerrainCanvas();
    function drawWorldMap(){const player=navigationPlayer();refreshNavigationRoute(player);updateWorldMapProjection();return drawRegionalAtlas(worldCtx,{width:worldCanvas.width,height:worldCanvas.height,envelope:WORLD_MANIFEST.envelope,regions:REGIONS,roads:ROAD_EDGES,terrainImage:worldMapTerrainCanvas,localToWorld:legacyToWorld,buildingBounds:buildingBounds.concat(regionalBuildingBounds),scenicSpots,markets:streetLife.sites,destinations:DESTINATIONS,player,playerMarker:currentPlayerMarker(),car:car.position,plane:plane.position,boat:playerBoat.position,mission:mission.started&&!mission.completed?mission.destination:null,destinationRoute:selectedRoute,destinationName:selectedDestination?.name??null,view:{zoom:mapZoom,panX:mapPanX,panZ:mapPanZ}})}
    window.__gameState=()=>({started,inCar,inPlane,inBoat,boat:{x:playerBoat.position.x,z:playerBoat.position.z,speed:boatSpeed,yaw:+playerBoat.rotation.y.toFixed(3)},plane:{x:plane.position.x,y:plane.position.y,z:plane.position.z,speed:planeSpeed,yaw:+plane.rotation.y.toFixed(3)},player:{x:avatar.group.position.x,z:avatar.group.position.z,yaw:avatar.group.rotation.y,visible:avatar.group.visible},car:{x:car.position.x,z:car.position.z,speed:carSpeed,yaw:+car.rotation.y.toFixed(3)},mission:{started:mission.started,completed:mission.completed},ammo:pulse.ammo,projectiles:pulse.bolts.length,nearby:npcs.map(n=>({name:n.name,x:+n.p.group.position.x.toFixed(1),z:+n.p.group.position.z.toFixed(1),distance:+Math.hypot(n.p.group.position.x-avatar.group.position.x,n.p.group.position.z-avatar.group.position.z).toFixed(1)})).sort((a,b)=>a.distance-b.distance).slice(0,3),stunned:npcs.filter(n=>n.stunnedUntil>elapsed).length,npcs:npcs.length,uniqueNpcNames:new Set(npcs.map(n=>n.name)).size,npcBuildingOverlaps:npcs.filter(n=>buildingBounds.some(b=>Math.abs(n.p.group.position.x-b.x)<b.w/2+.35&&Math.abs(n.p.group.position.z-b.z)<b.d/2+.35)).length,npcBuildingOverlapDetails:npcs.filter(n=>buildingBounds.some(b=>Math.abs(n.p.group.position.x-b.x)<b.w/2+.35&&Math.abs(n.p.group.position.z-b.z)<b.d/2+.35)).map(n=>({name:n.name,x:+n.p.group.position.x.toFixed(1),z:+n.p.group.position.z.toFixed(1),originX:n.origin.x,originZ:n.origin.z})),traffic:movingTrafficVehicles.filter(vehicle=>vehicle.owner!=='player').length,buildings:buildingBounds.length+regionalBuildingBounds.length,spots:scenicSpots.filter(s=>s.found).length});
    addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat)return;if(!inPlane)return;if(plane.position.y>2.2){return}const ox=plane.position.x,oz=plane.position.z,yaw=plane.rotation.y,sideX=Math.cos(yaw)*5.25,sideZ=-Math.sin(yaw)*5.25,forwardX=Math.sin(yaw)*5.25,forwardZ=Math.cos(yaw)*5.25,offsets=[[sideX,sideZ],[-sideX,-sideZ],[forwardX,forwardZ],[-forwardX,-forwardZ],[5.25,0],[-5.25,0],[0,5.25],[0,-5.25]],clear=(x,z)=>walkableLand(x,z)&&x>LEGACY_WORLD_BOUNDS.minX+1&&x<LEGACY_WORLD_BOUNDS.maxX-1&&z>LEGACY_WORLD_BOUNDS.minZ+1&&z<LEGACY_WORLD_BOUNDS.maxZ-1&&!nearbyBuildingBounds(x,z).some(b=>blocksWalking(b,x,z,.48,{y:terrainHeight(x,z),height:1.8}))&&!nearbyTreeBounds(x,z).some(b=>blocksWalking(b,x,z,.48,{y:terrainHeight(x,z),height:1.8})),exit=offsets.map(([dx,dz])=>({x:ox+dx,z:oz+dz})).find(p=>clear(p.x,p.z));if(!exit){e.stopImmediatePropagation();say('Move the aircraft to clear ground before exiting');return}plane.position.x=exit.x-4;plane.position.z=exit.z;setTimeout(()=>{plane.position.x=ox;plane.position.z=oz},0);},true);
    addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&started&&!inCar&&!inPlane&&!inBoat&&!dialogue.isOpen)jumpQueued=true});
    addEventListener('keydown',e=>{if(e.code!=='KeyV'||e.repeat||!started||inCar||inPlane||inBoat||dialogue.isOpen)return;if(lookoutViewing){lookoutViewing=false;firstPerson=lookoutViewReturn.firstPerson;cameraYaw=lookoutViewReturn.cameraYaw;cameraPitch=lookoutViewReturn.cameraPitch;camera.fov=lookoutViewReturn.fov;camera.updateProjectionMatrix();lookoutViewReturn=null;say('Binoculars lowered · back to the trail');prompt.style.display='none';return}if(Math.hypot(avatar.group.position.x-lookoutOpticsPosition.x,avatar.group.position.z-lookoutOpticsPosition.z)<5.5){lookoutViewReturn={firstPerson,cameraYaw,cameraPitch,fov:camera.fov};lookoutViewing=true;firstPerson=true;cameraYaw=Math.PI;cameraPitch=.13;camera.fov=23;camera.updateProjectionMatrix();prompt.innerHTML='<b>CAM</b>&nbsp; &nbsp; V TO LOWER BINOCULARS';prompt.style.display='block';say('Ridge panorama · binoculars up')}else{firstPerson=!firstPerson;say(firstPerson?'First-person view':'Third-person view')}});
    document.addEventListener('keydown',e=>{if(!started||!mapOpen||e.code==='KeyM'||e.code==='Escape')return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Space','KeyE','KeyF','KeyQ','KeyR','KeyV'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation()}},true);
    addEventListener('mousemove',()=>{if(mapOpen)mouseDown=false},true);
    window.__jumpHeight=()=>avatar.group.position.y;window.__jumpShadowScale=()=>avatarShadow.scale.x;window.__lookoutViewerState=()=>({viewing:lookoutViewing,firstPerson,fov:camera.fov,position:lookoutOpticsPosition.toArray()});window.__ridgeHeightProbe=(x,z)=>({height:ridgeHeight(x,z),walkable:walkableLand(x,z)});window.__terrainVehicleProbe=(x,z)=>({terrain:ridgeHeight(x,z),car:car.position.toArray(),plane:plane.position.toArray(),planeLandingSafe:planeLandingSafe(x,z)});
    window.__airportLightState=()=>runwayFloodlights.map(l=>({intensity:+l.intensity.toFixed(2),position:l.position.toArray()}));window.__streetlampState=()=>({intensity:+palmHeightsApproachLight.intensity.toFixed(2),position:palmHeightsApproachLight.position.toArray()});
    let lastRunwayLightingLevel=null,lastWindowEmissiveLevel=null,lastRoadWeatherState=null;
    let nextEnvironmentMix=0;
    function update(dt,t,frameTail=false){
      if(lookoutViewing){for(const code of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight'])keys[code]=false;walkSpeed=0;}
      if(planeInputLock&&inPlane){keys.KeyW=false;keys.ArrowUp=false;}
      if(!currentSettings.reduceMotion)for(const bird of seabirds){const b=bird.userData,a=t*.045+b.phase;bird.position.set(b.centerX+Math.cos(a)*b.radius,b.baseY+Math.sin(t*.13+b.phase)*2.1,b.centerZ+Math.sin(a)*b.radius);bird.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a));const flap=Math.sin(t*6.2+b.phase)*.38; b.leftWing.rotation.z=flap;b.rightWing.rotation.z=-flap;}
      const blimpPhase=t*.008+blimp.userData.phase;blimp.position.set(-24+295*Math.cos(blimpPhase),blimp.userData.baseY+Math.sin(t*.17)*1.15,185+88*Math.sin(blimpPhase));blimp.rotation.y=blimpPhase+Math.PI/2;blimpBeaconMat.emissiveIntensity=.35+(Math.sin(t*2.7)*.5+.5)*2.2;blimpPortMat.emissiveIntensity=.55+(Math.sin(t*2.7)*.5+.5)*1.4;blimpStarboardMat.emissiveIntensity=.8+(Math.sin(t*2.7+1.3)*.5+.5)*.75;
      for(const batch of palmBatches){for(let index=0;index<batch.palms.length;index++){const palm=batch.palms[index],phase=palm.userData.windPhase;palm.rotation.z=Math.sin(t*.52+phase)*.014;palm.rotation.x=Math.cos(t*.41+phase)*.008;updatePalmInstanceMatrices(index,palm,batch)}batch.trunks.instanceMatrix.needsUpdate=true;batch.leaves.instanceMatrix.needsUpdate=true;batch.fruit.instanceMatrix.needsUpdate=true}
      applyEngineFailure();
      const priorCarX=car.position.x,priorCarZ=car.position.z;
      if(inCar&&!(keys.KeyW||keys.ArrowUp||keys.KeyS||keys.ArrowDown)&&Math.abs(carSpeed)<.25)carSpeed=0;if(inBoat&&!(keys.KeyW||keys.ArrowUp||keys.KeyS||keys.ArrowDown)&&Math.abs(boatSpeed)<.25)boatSpeed=0;const hourNow=((16*60+42+Math.floor(t*2))%1440)/60,nightLevel=1-Math.max(.055,Math.sin((hourNow-6)/12*Math.PI));if(lastRunwayLightingLevel===null||Math.abs(nightLevel-lastRunwayLightingLevel)>=.02){lastRunwayLightingLevel=nightLevel;for(const lamp of runwayFloodlights)lamp.intensity=nightLevel*28;palmHeightsApproachLight.intensity=nightLevel*120;runwayMat.emissiveIntensity=.02+nightLevel*.16}
      if(inBoat){if(!boatInWater(playerBoat.position.x,playerBoat.position.z)){const sign=Math.sign(boatSpeed)||1,impact=Math.abs(boatSpeed)>5;if(impact)damageVehicle('boat',12,t);else say('Shallow water · turn back');const safeX=lastBoatWater.x+Math.sin(playerBoat.rotation.y)*sign*4,safeZ=lastBoatWater.z+Math.cos(playerBoat.rotation.y)*sign*4;if(boatInWater(safeX,safeZ))lastBoatWater={x:safeX,z:safeZ,yaw:playerBoat.rotation.y};playerBoat.position.set(lastBoatWater.x,playerBoat.position.y,lastBoatWater.z);boatSpeed=0;if(keys.KeyW||keys.ArrowUp){keys.KeyW=false;keys.ArrowUp=false}}else lastBoatWater={x:playerBoat.position.x,z:playerBoat.position.z,yaw:playerBoat.rotation.y}}
      const footFloor=inInterior?activeInterior.elevation:onFootSurfacePoseAt(avatar.group.position.x,avatar.group.position.z).y;if(jumpQueued){if(!inCar&&!inPlane&&!inBoat&&avatar.group.position.y<=footFloor+.001)jumpVelocity=5.4;jumpQueued=false}
      if(!inCar&&!inPlane&&!inBoat&&(jumpVelocity>0||avatar.group.position.y>footFloor)){avatar.group.position.y+=jumpVelocity*dt;jumpVelocity-=15.5*dt;if(avatar.group.position.y<=footFloor){avatar.group.position.y=footFloor;if(jumpVelocity<0)landingPoseUntil=t+.18;jumpVelocity=0}}if(!inCar&&!inPlane&&!inBoat&&avatar.group.position.y<footFloor){avatar.group.position.y=footFloor;if(jumpVelocity<0)landingPoseUntil=t+.18;jumpVelocity=0}
      avatarShadow.scale.setScalar(1-Math.min(.36,Math.max(0,avatar.group.position.y-footFloor)*.22));
      const target=inBoat?playerBoat.position:inCar?car.position:inPlane?plane.position:avatar.group.position;if(frameTail){updateWorldTerrainChunks(target.x,target.z);updateParkedFleet(target.x,target.z,t)}
      if(!inInterior)mission.update(inBoat?playerBoat.position:inPlane?plane.position:inCar?car.position:avatar.group.position,{inBoat,inPlane,inCar,now:t,photo:photoRequested});
      if(mission.started&&!mission.completed&&mission.kind==='lake'&&routeOnWater!==inBoat)
        mission.onTarget(regionalActivities.get('lake').stops[mission.stage]);
      photoRequested=false;
      missionMarker.visible=mission.started&&!mission.completed;if(missionMarker.visible){missionMarker.position.set(mission.destination.x,terrainHeight(mission.destination.x,mission.destination.z)+.15,mission.destination.z);if(!currentSettings.reduceMotion){missionRing.rotation.z=t*.45;missionRing.scale.setScalar(1+Math.sin(t*2.2)*.08)}}
      const gameMinutes=hourOverride===null?(16*60+42+Math.floor(t*2))%1440:Math.floor(hourOverride*60),gameHour=Math.floor(gameMinutes/60),hour=gameMinutes/60;if(frameTail)document.querySelector('#clock').textContent=`${String((gameHour+11)%12+1).padStart(2,'0')}:${String(gameMinutes%60).padStart(2,'0')} ${gameHour>=12?'PM':'AM'}`;
      const atmosphere=coastalWeather(hour,rainyOverride);
      rainy=atmosphere.rain;
      rainLines.visible=rainy&&!inInterior&&!currentSettings.reduceMotion;if(rainLines.visible){for(let i=0;i<rainDrops.length;i++){const drop=rainDrops[i];drop.y-=drop.fall*dt;if(drop.y<-.5){drop.y=22+Math.random()*16;drop.x=(Math.random()-.5)*54;drop.z=(Math.random()-.5)*48}const j=i*6,x=target.x+drop.x,y=target.y+drop.y,z=target.z+drop.z;rainPositions[j]=x;rainPositions[j+1]=y;rainPositions[j+2]=z;rainPositions[j+3]=x+.07;rainPositions[j+4]=y-.62;rainPositions[j+5]=z+.035}rainGeometry.attributes.position.needsUpdate=true;updateAnchoredFrustumSphere(rainGeometry.boundingSphere,target,RAIN_FRUSTUM_RADIUS);}
      if(frameTail){if(inCar||inPlane||inBoat||inInterior)dialogue.prompt.style.display='none';else dialogue.update();if(lookoutViewing){prompt.innerHTML='<b>CAM</b>&nbsp; &nbsp; V TO LOWER BINOCULARS';prompt.style.display='block'}else if(!inCar&&!inPlane&&!inBoat&&!dialogue.isOpen&&Math.hypot(avatar.group.position.x-lookoutOpticsPosition.x,avatar.group.position.z-lookoutOpticsPosition.z)<5.5){prompt.innerHTML='<b>CAM</b>&nbsp; &nbsp; CITY VIEW · BINOCULARS';prompt.style.display='block'}}
      const district=inInterior?activeInterior.name.toUpperCase():getRegionLabelAtLegacyPosition(target.x,target.z);if(frameTail)document.querySelector('#district').textContent=district;
      const daylight=Math.max(.055,Math.sin((hour-6)/12*Math.PI)),night=1-daylight,headlightDarkness=THREE.MathUtils.smoothstep(night,.72,.98);skyColor.lerpColors(nightSky,daySky,daylight);skyCover.value=atmosphere.cover;
      cloudTint.setRGB(.055+.43*daylight,.075+.47*daylight,.105+.48*daylight);
      skyColor.lerp(cloudTint,atmosphere.cover);
      scene.fog.color.copy(skyColor);const elevation=Math.sin((hour-6)/12*Math.PI)*Math.PI/2;const sunTheta=Math.PI/2-elevation,sunPhi=(hour/24)*Math.PI*2;skySunDirection.setFromSphericalCoords(1,sunTheta,sunPhi);sky.material.uniforms.sunPosition.value.copy(skySunDirection).multiplyScalar(1000);hemisphere.intensity=.8+1.5*daylight;sun.intensity=(.42+2.45*daylight)*atmosphere.sunScale;sun.position.copy(target).addScaledVector(skySunDirection,100);sun.target.position.copy(target);sun.color.setRGB(1,.64+.36*daylight,.5+.5*daylight);renderer.toneMappingExposure=1.04+.22*daylight;const renderMode=inPlane?'flight':'ground',fogDistances=chooseFogDistances({mode:renderMode,daylight,activeRadius:currentStreamingRadii.activeRadius,altitude:inPlane?plane.position.y:0});const visibility=weatherFog(fogDistances,atmosphere,inPlane?plane.position.y:0);
      scene.fog.near=visibility.near;scene.fog.far=visibility.far;const selectedCameraFar=chooseRenderCameraFar({mode:renderMode,fogFar:fogDistances.far,activeRadius:currentStreamingRadii.activeRadius,altitude:inPlane?plane.position.y:0});const selectedCameraNear=chooseRenderCameraNear({mode:renderMode,altitude:inPlane?plane.position.y:0});
      if(camera.near!==selectedCameraNear||Math.abs(camera.far-selectedCameraFar)>=1){
        camera.near=selectedCameraNear;
        camera.far=selectedCameraFar;
        camera.updateProjectionMatrix();
      }
      lampGlow.emissiveIntensity=.35+2.1*night;headLamp.emissiveIntensity=.08+night*2;for(const beam of carBeams)beam.intensity=headlightDarkness*260;tailLamp.emissiveIntensity=.08+night*.95;for(const material of trafficHeadlights)material.emissiveIntensity=.08+night*1.8;if(lastWindowEmissiveLevel===null||Math.abs(windowEmissiveIntensity(night)-lastWindowEmissiveLevel)>=.015){lastWindowEmissiveLevel=windowEmissiveIntensity(night);for(const material of windowMaterials)material.emissiveIntensity=lastWindowEmissiveLevel}runwayLightMat.emissiveIntensity=.12+night*1.7;lighthouseLight.emissiveIntensity=.15+night*1.65;

      if(started&&t>=nextEnvironmentMix){
        nextEnvironmentMix=t+.08;
        const point=legacyToWorld(target.x,target.z);
        vehicleAudio.environment({rain:rainy,inside:inInterior,water:inBoat,
          paved:isWorldRoad(point.x,point.z),driving:inCar,airborne:inPlane||(!inCar&&!inBoat&&Math.abs(jumpVelocity)>.1),
          speed:Math.abs(inCar?carSpeed:inBoat?boatSpeed:walkSpeed)});
      }
      if(lastRoadWeatherState!==rainy){lastRoadWeatherState=rainy;for(const material of roadSurfaces){material.roughness=rainy?0.24:0.92;material.metalness=rainy?0.08:0}for(const puddle of wetPuddles)puddle.visible=rainy}if(frameTail)document.querySelector('#weather-state').textContent=atmosphere.label??(daylight<.16?'CLEAR NIGHT · 23°C':daylight<.55?'GOLDEN HOUR · 24°C':'SUNNY · 24°C');
      streetLampMaterial.emissiveIntensity=.12+night*1.8;if(t-streetLightRefresh>.5){streetLightRefresh=t;const lightColumn=Math.floor(target.x/STREETLIGHT_INDEX_CELL_METRES),lightRow=Math.floor(target.z/STREETLIGHT_INDEX_CELL_METRES),nearby=[];for(let row=lightRow-1;row<=lightRow+1;row++)for(let column=lightColumn-1;column<=lightColumn+1;column++)for(const light of streetlightsByCell.get(column+':'+row)||[]){const d2=(light.x-target.x)**2+(light.z-target.z)**2;if(d2<65**2)nearby.push({light,d2})}nearby.sort((a,b)=>a.d2-b.d2);for(let i=0;i<streetLightPool.length;i++){const point=streetLightPool[i],entry=nearby[i];point.userData.available=Boolean(entry);point.userData.edgeId=entry?.light.edgeId??null;if(entry){const light=entry.light;point.position.set(light.x+light.inX*1.05,light.y+5.15,light.z+light.inZ*1.05)}}}for(const point of streetLightPool){const illuminated=Boolean(point.userData.available)&&!inInterior&&headlightDarkness>.01;point.visible=true;point.intensity=illuminated?headlightDarkness*75:0;}
    for(const signal of signals){const phase=(t+signal.offset)%16,active=phase<7.5?2:phase<9.5?1:0;for(let i=0;i<3;i++)signal.bulbs[i].emissiveIntensity=i===active?.85+night*1.8:.045;}updateCityTrafficSignalLights(t);
      if(inBoat){const throttle=keys.KeyW||keys.ArrowUp,reverse=keys.KeyS||keys.ArrowDown;const boatPerformance=engineVehiclePerformance(vehicleHealth.boat,'boat');boatSpeed+=(throttle?7*boatPerformance.acceleration:reverse?-9*boatPerformance.acceleration:0)*dt;if(!throttle&&!reverse)boatSpeed*=Math.pow(.82,dt);if(keys.Space)boatSpeed*=Math.pow(.025,dt);boatSpeed=THREE.MathUtils.clamp(boatSpeed,-4,18*boatPerformance.topSpeed);const steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);playerBoat.rotation.y+=steer*dt*(.22+Math.min(Math.abs(boatSpeed),18)*.018)*(boatSpeed<0?-1:1);const nextBoatX=THREE.MathUtils.clamp(playerBoat.position.x-Math.sin(playerBoat.rotation.y)*boatSpeed*dt,LEGACY_WORLD_BOUNDS.minX,LEGACY_WORLD_BOUNDS.maxX),nextBoatZ=THREE.MathUtils.clamp(playerBoat.position.z-Math.cos(playerBoat.rotation.y)*boatSpeed*dt,LEGACY_WORLD_BOUNDS.minZ,LEGACY_WORLD_BOUNDS.maxZ);if(boatInWater(nextBoatX,nextBoatZ)){playerBoat.position.x=nextBoatX;playerBoat.position.z=nextBoatZ}else{if(Math.abs(boatSpeed)>2)damageVehicle('boat',18,t);boatSpeed=0;if(t-collisionToastAt>2){say('SHORELINE IMPACT · TURN BACK');collisionToastAt=t}}document.querySelector('#speed strong').textContent=String(Math.round(Math.abs(boatSpeed)*3.6)).padStart(3,'0')}else if(!inCar&&!inPlane){forward.set(0,0,-1).applyQuaternion(camera.quaternion);footTravelWorldX=0;footTravelWorldZ=0;const footCameraYaw=Math.atan2(forward.x,forward.z);const {x,z}=cameraRelativeFootMovement(footCameraYaw,{forward:keys.KeyW||keys.ArrowUp,back:keys.KeyS||keys.ArrowDown,left:keys.KeyA||keys.ArrowLeft,right:keys.KeyD||keys.ArrowRight});const len=Math.hypot(x,z);const moving=len>0&&!dialogue.isOpen,sprinting=keys.ControlLeft||keys.ControlRight,running=keys.ShiftLeft||keys.ShiftRight||sprinting,targetFootSpeed=getOnFootSpeed({hasInput:moving,running,sprinting});walkSpeed=THREE.MathUtils.damp(walkSpeed,targetFootSpeed,moving?16:12,dt);if(len&&!dialogue.isOpen){const originX=avatar.group.position.x,originZ=avatar.group.position.z;const nx=avatar.group.position.x+x/len*walkSpeed*dt,nz=avatar.group.position.z+z/len*walkSpeed*dt;if(inInterior){const worldPoint=legacyToWorld(nx,nz),clamped=clampInteriorPoint(activeInterior,worldPoint.x,worldPoint.z,.55),localPoint=worldToLegacy(clamped.x,clamped.z);avatar.group.position.x=localPoint.x;avatar.group.position.z=localPoint.z;}else{const blocked=(px,pz)=>houseSteps.height(px,pz,footFloor)>Math.max(avatar.group.position.y,footFloor)+.3||nearbyBuildingBounds(px,pz).some(b=>blocksWalking(b,px,pz,.48,{y:footFloor+Math.max(0,avatar.group.position.y-footFloor),height:1.8}))||nearbyTreeBounds(px,pz).some(b=>blocksWalking(b,px,pz,.48,{y:footFloor+Math.max(0,avatar.group.position.y-footFloor),height:1.8}))||parkedVehicleBlocks(px,pz,.48)||!walkableLand(px,pz);const notifyWater=(px,pz)=>{if(!walkableLand(px,pz)&&t-collisionToastAt>2){say('Water ahead - board a boat or turn back');collisionToastAt=t}};const step=resolveFootMovementStep(avatar.group.position,{x:nx-originX,z:nz-originZ},blocked,notifyWater);avatar.group.position.x=step.x;avatar.group.position.z=step.z}avatar.group.position.x=THREE.MathUtils.clamp(avatar.group.position.x,LEGACY_WORLD_BOUNDS.minX,LEGACY_WORLD_BOUNDS.maxX);avatar.group.position.z=THREE.MathUtils.clamp(avatar.group.position.z,LEGACY_WORLD_BOUNDS.minZ,LEGACY_WORLD_BOUNDS.maxZ);const actualX=avatar.group.position.x-originX,actualZ=avatar.group.position.z-originZ;footTravelWorldX=actualX;footTravelWorldZ=-actualZ;if(Math.hypot(actualX,actualZ)<=1e-8)walkSpeed=0;avatar.group.rotation.y=footYawFromDisplacement(actualX,actualZ,avatar.group.rotation.y);}avatar.group.position.x=THREE.MathUtils.clamp(avatar.group.position.x,LEGACY_WORLD_BOUNDS.minX,LEGACY_WORLD_BOUNDS.maxX);avatar.group.position.z=THREE.MathUtils.clamp(avatar.group.position.z,LEGACY_WORLD_BOUNDS.minZ,LEGACY_WORLD_BOUNDS.maxZ);const stride=Math.sin(t*(walkSpeed>5.2?14:walkSpeed>2.8?11:8))*Math.min(1,walkSpeed/4.5),airborne=avatar.group.position.y>footFloor+.04,jumpPose=airborne?(jumpVelocity<0?1:.55):t<landingPoseUntil?-.2:0;avatar.legs[0].rotation.x=stride*.65+jumpPose*.38;avatar.legs[1].rotation.x=-stride*.65+jumpPose*.38;avatar.arms[0].rotation.x=-stride*.45-jumpPose*.38;avatar.arms[1].rotation.x=stride*.45-jumpPose*.38;
        const walkFloor=inInterior?activeInterior.elevation:terrainHeight(avatar.group.position.x,avatar.group.position.z);if(avatar.group.position.y<walkFloor){avatar.group.position.y=walkFloor;if(jumpVelocity<0)jumpVelocity=0}const interiorDoor=Boolean(inInterior&&isAtInteriorDoor(activeInterior,legacyToWorld(avatar.group.position.x,avatar.group.position.z).x,legacyToWorld(avatar.group.position.x,avatar.group.position.z).z));const interiorEntry=nearbyInteriorEntrance();if(inInterior){prompt.innerHTML=interiorDoor?'<b>E</b>&nbsp; &nbsp; EXIT TO STREET':'';prompt.style.display=interiorDoor?'block':'none';}else if(interiorEntry){prompt.innerHTML=`<b>E</b>&nbsp; &nbsp; ENTER ${interiorEntry.name.toUpperCase()}`;prompt.style.display='block';}else{const stoppedNpc=nearestStoppedNpcVehicle(),parked=nearestParkedVehicle(),vehicleLabel=stoppedNpc?getVehicleClass(stoppedNpc.classId).label.toUpperCase():parked?getVehicleClass(parked.classId).label.toUpperCase():nearCar()?activeVehicleClass.label.toUpperCase():'VEHICLE',vehicleCue=stoppedNpc?'STOPPED NPC VEHICLE':parked?'PARKED VEHICLE':nearCar()?'C&nbsp; CHANGE CLASS':'';prompt.innerHTML=nearBoat()?'<b>E</b>&nbsp; &nbsp; BOARD MOTORBOAT':nearPlane()?'<b>E</b>&nbsp; &nbsp; FLY PROP PLANE':'<b>E</b>&nbsp; &nbsp; '+(stoppedNpc?'TAKE OVER ':'GET IN ')+vehicleLabel+'<br><small>'+vehicleCue+'</small>';prompt.style.display=nearBoat()||nearCar()||nearPlane()||parked||stoppedNpc?'block':'none';}
      }else if(inCar){const accelerating=keys.KeyW||keys.ArrowUp,reverse=keys.KeyS||keys.ArrowDown,steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);const driving=stepRoadVehicle(carSpeed,{accelerating,reverse,braking:keys.Space,steer},dt,activeVehicleClass,vehicleHealth.car);const previousYaw=car.rotation.y;carSpeed=driving.speed;car.rotation.y+=driving.yawDelta;const wheelAngularVelocity=vehicleWheelAngularVelocity(carSpeed,VEHICLE_WHEEL_RADIUS_METERS*activeVehicleClass.heightScale);for(const wheel of carWheels)wheel.rotation.x+=wheelAngularVelocity*dt;setFrontWheelSteering(steer*driving.wheelSteeringScale);tailLamp.emissiveIntensity=keys.Space||reverse?2.2+night: .08+night*.95;const nx=car.position.x-Math.sin(car.rotation.y)*carSpeed*dt,nz=car.position.z-Math.cos(car.rotation.y)*carSpeed*dt;const surfaceAt=(px,pz)=>{const world=legacyToWorld(px,pz),bridgeDeck=carDeckAt(world,car.rotation.y);return {bridgeDeck,y:bridgeDeck?.y??regionalRoadSurfaceHeight(px,pz,terrainHeight(px,pz))}},blocked=(px,pz,y)=>{const actor={y,height:2.2*activeVehicleClass.heightScale};return nearbyBuildingBounds(px,pz).some(b=>blocksVehicle(b,px,pz,activeVehicleClass,car.rotation.y,.2,actor))||nearbyTreeBounds(px,pz).some(b=>blocksVehicle(b,px,pz,activeVehicleClass,car.rotation.y,.2,actor))};
        const contact = firstVehicleContact(car.position, {x:nx, z:nz}, (px, pz) => {
          const surface = surfaceAt(px, pz);
          const actor = {y:surface.y, height:2.2*activeVehicleClass.heightScale};
          if (blocked(px, pz, surface.y)) return 'static';
          if (overlapsMovingTraffic(px, pz, surface.y, car.rotation.y, activeVehicleClass,previousYaw)
              || parkedVehicleSites.some(site => site.id !== activeParkedVehicleId
                && blocksVehicleAgainstParkedVehicle(site, px, pz, activeVehicleClass,
                  car.rotation.y, .2, actor, terrainHeight(site.x, site.z)))) return 'traffic';
          if (!vehicleHasSupportSurface({walkableLand:walkableLand(px,pz), bridgeDeck:surface.bridgeDeck})) return 'unsupported';
          return null;
        });
        if (!contact) {
          car.position.x=THREE.MathUtils.clamp(nx,LEGACY_WORLD_BOUNDS.minX,LEGACY_WORLD_BOUNDS.maxX);car.position.z=THREE.MathUtils.clamp(nz,LEGACY_WORLD_BOUNDS.minZ,LEGACY_WORLD_BOUNDS.maxZ)
        } else {
          car.rotation.y=previousYaw;
          if (contact !== 'unsupported') {
            if (Math.abs(carSpeed) > 2.5) damageVehicle('car', 14, t);
            const impactDamage = playerImpactDamage(carSpeed);
            if (impactDamage > 0 && t - lastPlayerDamageAt > 1.35) {
              lastPlayerDamageAt = t;
              setPlayerHealth(damagePlayerHealth(playerHealth, impactDamage));
              say(`PLAYER INJURED · ${playerHealth}% HEALTH`);
            }
          }
          carSpeed = 0;
          if (contact !== 'static' && t - collisionToastAt > 2) {
            say(contact === 'traffic' ? 'Traffic impact' : 'Follow the road or causeway');
            collisionToastAt = t;
          }
        }
        target.copy(car.position);document.querySelector('#speed strong').textContent=String(Math.round(Math.abs(carSpeed)*3.6)).padStart(3,'0');
      }else{const throttle=keys.KeyW||keys.ArrowUp,braking=keys.KeyS||keys.ArrowDown;const planePerformance=engineVehiclePerformance(vehicleHealth.plane,'plane');planeSpeed+=(throttle?12*planePerformance.acceleration:braking?-18:0)*dt;if(!throttle&&!braking)planeSpeed*=Math.pow(.92,dt);if(keys.Space)planeSpeed*=Math.pow(.9,dt);planeSpeed=THREE.MathUtils.clamp(planeSpeed,0,58*planePerformance.topSpeed);const steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);plane.rotation.y+=steer*dt*(.22+planeSpeed*.009);plane.rotation.z=THREE.MathUtils.damp(plane.rotation.z,steer*.14,3,dt);const priorPlaneX=plane.position.x,priorPlaneZ=plane.position.z,attemptedPlaneX=plane.position.x-Math.sin(plane.rotation.y)*planeSpeed*dt,attemptedPlaneZ=plane.position.z-Math.cos(plane.rotation.y)*planeSpeed*dt,planeAtEdge=attemptedPlaneX<LEGACY_WORLD_BOUNDS.minX||attemptedPlaneX>LEGACY_WORLD_BOUNDS.maxX||attemptedPlaneZ<LEGACY_WORLD_BOUNDS.minZ||attemptedPlaneZ>LEGACY_WORLD_BOUNDS.maxZ;plane.position.x=attemptedPlaneX;plane.position.z=attemptedPlaneZ;plane.position.y=stepAircraftAltitude(plane.position.y,dt,{lifting:keys.Space,descending:keys.KeyX,throttle,braking,speed:planeSpeed});plane.position.x=THREE.MathUtils.clamp(plane.position.x,LEGACY_WORLD_BOUNDS.minX,LEGACY_WORLD_BOUNDS.maxX);plane.position.z=THREE.MathUtils.clamp(plane.position.z,LEGACY_WORLD_BOUNDS.minZ,LEGACY_WORLD_BOUNDS.maxZ);const aircraftCollisionPose={...AIRCRAFT_COLLISION_FOOTPRINT,x:plane.position.x,z:plane.position.z,y:plane.position.y,yaw:plane.rotation.y},impactBuilding=nearbyBuildingBounds(plane.position.x,plane.position.z).find(building=>aircraftOverlapsCollisionVolumes(aircraftCollisionPose,buildingCollisionVolumes(building))),impactTree=impactBuilding?null:nearbyTreeBounds(plane.position.x,plane.position.z).find(tree=>aircraftOverlapsCollisionVolumes(aircraftCollisionPose,[{x:tree.x,z:tree.z,y:tree.y,h:tree.crownHeight??tree.h,shape:'circle',radius:Math.min(tree.w,tree.d)/2}])),impact=impactBuilding||impactTree;if(impact){if(planeSpeed>8)damageVehicle('plane',18,t);plane.position.x=priorPlaneX;plane.position.z=priorPlaneZ;planeSpeed=0;if(t-collisionToastAt>2){say('AIRCRAFT IMPACT · CLIMB OR BANK AWAY');collisionToastAt=t}}else if(plane.position.y<2){if(planeLandingSafe(plane.position.x,plane.position.z)){lastPlaneLand={x:plane.position.x,z:plane.position.z,yaw:plane.rotation.y}}else{damageVehicle('plane',25,t);plane.position.set(lastPlaneLand.x,0,lastPlaneLand.z);plane.rotation.y=lastPlaneLand.yaw;plane.rotation.z=0;planeSpeed=0;keys.KeyW=false;keys.ArrowUp=false;say('WATER IMPACT · RECOVERED TO LAST SAFE LAND');collisionToastAt=t}}else if(planeAtEdge){planeSpeed=16;if(throttle){keys.KeyW=false;keys.ArrowUp=false}if(t-collisionToastAt>2){say('FLIGHT BOUNDARY · TURN AROUND');collisionToastAt=t}}target.copy(plane.position);document.querySelector('#speed strong').textContent=String(Math.round(planeSpeed*3.6)).padStart(3,'0');document.querySelector('#altitude-count').textContent=String(Math.round(plane.position.y)).padStart(3,'0');document.querySelector('#heading-count').textContent=String(Math.round(THREE.MathUtils.euclideanModulo(180+THREE.MathUtils.radToDeg(plane.rotation.y),360))).padStart(3,'0');}
      if(inCar){const yieldingPedestrian=crossings.some(w=>{
        if(!w.moving)return false;
        const x=w.x+w.dx*w.along,z=w.z+w.dz*w.along;
        const after=Math.hypot(x-car.position.x,z-car.position.z);
        return after<3.2&&after<Math.hypot(x-priorCarX,z-priorCarZ);
      })||npcs.some(n=>{const before=Math.hypot(n.p.group.position.x-priorCarX,n.p.group.position.z-priorCarZ),after=Math.hypot(n.p.group.position.x-car.position.x,n.p.group.position.z-car.position.z);return after<2.7&&after<before});if(yieldingPedestrian){car.position.x=priorCarX;car.position.z=priorCarZ;carSpeed=0;if(t-collisionToastAt>2){say('Pedestrian crossing · yield');collisionToastAt=t}}}
      updateVehicleCondition();const smokeActive=inCar&&vehicleHealth.car<55&&Math.abs(carSpeed)>3;damageSmoke.forEach((p,i)=>{const phase=(t*1.25+i*.73)%2;p.visible=smokeActive;p.position.y=1.15+phase*1.2;p.position.z=2.25+phase*.5;p.scale.setScalar(.45+phase*.48);p.material.opacity=.2*(1-phase/2)});const planeSmokeActive=inPlane&&vehicleHealth.plane<55&&planeSpeed>3;planeDamageSmoke.forEach((p,i)=>{const phase=(t*1.15+i*.67)%2;p.visible=planeSmokeActive;p.position.y=1.15+phase*1.25;p.position.z=2.45+phase*.55;p.scale.setScalar(.42+phase*.52);p.material.opacity=.18*(1-phase/2)});const closeCar=Math.hypot(avatar.group.position.x-car.position.x,avatar.group.position.z-car.position.z),serviceTarget=nearbyServiceCandidate(),servicePrice=serviceTarget?getVehicleServicePrice(vehicleHealth[serviceTarget.type]):null;const healthShopOpen=!inCar&&!inPlane&&!inBoat&&!inInterior&&nearbyInteriorEntrance()?.service==='first-aid'&&playerHealth<MAX_PLAYER_HEALTH;serviceButton.style.display=healthShopOpen||serviceTarget&&serviceTarget.d<11&&servicePrice>0?'block':'none';if(healthShopOpen){serviceButton.textContent='FIRST AID · $60';serviceButton.setAttribute('aria-label','Buy first-aid health kit')}else if(servicePrice>0){serviceButton.textContent=`SERVICE · ${servicePrice}`;serviceButton.setAttribute('aria-label','Repair nearby vehicle')}if(!inCar&&!inPlane&&!inBoat&&closeCar<11&&vehicleHealth.car<100&&prompt.style.display!=='none')prompt.innerHTML=`<b>E</b>&nbsp; &nbsp; GET IN ${activeVehicleClass.label.toUpperCase()}<br><small>C&nbsp; CHANGE CLASS · G&nbsp; SERVICE</small>`;if(!inCar&&!inPlane&&!inBoat&&!inInterior&&!dialogue.isOpen&&nearbyInteriorEntrance()?.service==='first-aid'&&playerHealth<MAX_PLAYER_HEALTH){prompt.innerHTML='<b>H</b>&nbsp; &nbsp; FIRST AID · $60';prompt.style.display='block'}
      for(const n of npcs){const q=n.p.group;if(t>=n.stunnedUntil){const wanderX=n.origin.x+Math.sin(t*n.speed+n.phase)*2.7,wanderZ=n.origin.z+Math.cos(t*n.speed+n.phase)*.55,interval=pedestrianObstacleRefreshSeconds(Math.hypot(q.position.x-target.x,q.position.z-target.z));if(!Number.isFinite(n.nextObstacleCheckAt)||t>=n.nextObstacleCheckAt){n.wanderBlocked=nearbyBuildingBounds(wanderX,wanderZ).some(b=>Math.abs(wanderX-b.x)<b.w/2+.35&&Math.abs(wanderZ-b.z)<b.d/2+.35)||!walkableLand(wanderX,wanderZ);const stagger=n.collisionCheckStaggered?0:((n.phase%1)+1)%1*interval;n.nextObstacleCheckAt=t+interval+stagger;n.collisionCheckStaggered=true}q.position.x=n.wanderBlocked?n.origin.x:wanderX;q.position.z=n.wanderBlocked?n.origin.z:wanderZ;q.position.y=terrainHeight(q.position.x,q.position.z);q.rotation.x=0;q.rotation.y=Math.cos(t*n.speed+n.phase)>0?Math.PI/2:-Math.PI/2;n.p.legs[0].rotation.x=Math.sin(t*n.speed*5+n.phase)*.3;n.p.legs[1].rotation.x=-n.p.legs[0].rotation.x;n.p.arms[0].rotation.x=Math.sin(t*n.speed*5+n.phase+Math.PI)*.25;n.p.arms[1].rotation.x=-n.p.arms[0].rotation.x;}else{n.p.legs[0].rotation.x=0;n.p.legs[1].rotation.x=0;}}
      for(const n of npcs){const remaining=(n.honkedUntil||0)-t,startled=remaining>0&&t>=n.stunnedUntil,pulse=startled?Math.sin((.85-remaining)/.85*Math.PI):0,q=n.p.group,step=pulse*.65,nextX=q.position.x+(n.honkAwayX||0)*step,nextZ=q.position.z+(n.honkAwayZ||0)*step;n.honkStep=startled&&clearPedestrianPoint(nextX,nextZ)?step:0;if(n.honkStep){q.position.x=nextX;q.position.z=nextZ}q.rotation.z=n.honkLean*pulse*.12;n.p.arms[0].rotation.z=-pulse*.6;n.p.arms[1].rotation.z=pulse*.6}
      for(let bin=0;bin<backgroundWalkerPools.length;bin++){
        const pool=backgroundWalkerPools[bin],body=backgroundWalkerDummy,walk=walks[bin];
        const slots = walk.crossing ? 1 : Math.ceil((sidewalkCount-bin)/sidewalks.length);
        const distant=Math.hypot(target.x-walk.x,target.z-walk.z)>400;
        if(!walk.crossing||walk.visit){
          pedestrianBlockers.length=0;
          if(!distant){
            if(!inCar&&!inBoat&&!inPlane&&!inInterior){
              visitorBlocker.x=avatar.group.position.x;
              visitorBlocker.z=avatar.group.position.z;
              pedestrianBlockers.push(visitorBlocker);
            }
            parkedBlocker.x=car.position.x;
            parkedBlocker.z=car.position.z;
            pedestrianBlockers.push(parkedBlocker);
            for(const local of locals){
              if(Math.abs(local.person.x-walk.x)>62 || Math.abs(local.person.z-walk.z)>62)continue;
              local.x=local.person.x;
              local.z=local.person.z;
              pedestrianBlockers.push(local);
            }
          }
        }
        if (walk.crossing) {
          const gap = walk.visit || walk.curbDir || walk.moving || walk.wait > dt || (
            (!inCar || canEnterCrossing(walk,car.position,car.rotation.y,carSpeed))
            && roadTraffic.every(v=>canEnterCrossing(walk,v.g.position,v.g.rotation.y,v.currentSpeed))
            && traffic.every(v=>canEnterCrossing(walk,v.g.position,v.g.rotation.y,v.currentSpeed)));
          stepCrossing(walk,dt,gap,pedestrianBlockers);
        }else{
          stepSidewalk(walk,dt,distant?null:pedestrianBlockers);
        }
        let count=0;
        for(let slot=0;slot<slots;slot++){
          const i = walk.crossing ? sidewalkCount+bin-sidewalks.length : bin+slot*sidewalks.length;
          const walker=backgroundPedestrians[i];
          if(distant&&!walk.crossing)walker.active=night<.7||walker.slot%3!==0;
          if(!walker.active)continue;
          let x=walker.x,z=walker.z,heading=walker.yawTarget,stride=walk.crossing?0:walker.speed/walker.cruise;
          if(walk.crossing){
            x=walk.x+walk.dx*walk.along-walk.dz*walk.lateral;
            z=walk.z+walk.dz*walk.along+walk.dx*walk.lateral;
            const side=walk.curbDir*Math.sign(walk.paths[walk.along>0?1:0]);
            heading=side?Math.atan2(walk.dz*side,-walk.dx*side):Math.atan2(-walk.dx*walk.dir,-walk.dz*walk.dir);
            stride=walk.moving || (side && !walk.wait)?1:0;
            if(walk.visit){
              x=walk.visit.x;z=walk.visit.z;
              heading=walk.visit.yaw;
              stride=walk.visit.walking?1:0;
            }
            walker.gait=(walker.gait??walker.phase)+dt*5*stride;
            walker.x=x;walker.z=z;
          }
          const terrain=terrainHeight(x,z);
          const ground=walk.crossing&&walk.moving&&!hasRegionalSidewalkSurfaceAt(x,z)
            ?regionalRoadSurfaceHeight(x,z,terrain):terrain+REGIONAL_SIDEWALK_LIFT;
          const yBob=ground+Math.sin(walker.gait)*.025*stride;
          walker.yaw ??= heading;
          const turn=heading-walker.yaw;
          walker.yaw+=THREE.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*6,dt*6);
          const yaw=walker.yaw,shirt=walkerShirtPalette[i%walkerShirtPalette.length];
          body.position.set(x,.96+yBob,z);body.rotation.set(0,yaw,0);body.scale.set(1,1,1);body.updateMatrix();pool.body.setMatrixAt(count,body.matrix);pool.body.setColorAt(count,shirt);
          body.position.set(x,1.57+yBob,z);body.scale.set(1,1,1);body.updateMatrix();pool.heads.setMatrixAt(count,body.matrix);pool.heads.setColorAt(count,walkerSkinPalette[i%walkerSkinPalette.length]);
          for(let side=0;side<2;side++){
            const sign=side?-1:1,swing=Math.sin(walker.gait)*.39*stride*sign;
            const rx=Math.cos(yaw)*sign,rz=-Math.sin(yaw)*sign;
            body.position.set(x+rx*.266,1.325+yBob,z+rz*.266);
            body.rotation.set(swing,yaw,0,'YXZ');
            body.updateMatrix();
            pool.arms.setMatrixAt(count*2+side,body.matrix);
            pool.arms.setColorAt(count*2+side,walkerSkinPalette[i%walkerSkinPalette.length]);
            body.position.set(x+rx*.105,.823+yBob,z+rz*.105);
            body.rotation.set(-swing,yaw,0,'YXZ');
            body.updateMatrix();
            pool.legs.setMatrixAt(count*2+side,body.matrix);
            pool.legs.setColorAt(count*2+side,walkerPants[i%walkerPants.length]);
          }
          count++;
        }
        pool.body.count=pool.heads.count=count;pool.arms.count=pool.legs.count=count*2;
        for(const mesh of [pool.body,pool.heads,pool.arms,pool.legs]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
      }
      if(dialogue.active){const q=dialogue.active.p.group;q.rotation.y=Math.atan2(avatar.group.position.x-q.position.x,avatar.group.position.z-q.position.z);}
      streetLife.update(target,t,currentSettings.reduceMotion,inInterior,rainy,night>.7,dialogue.active);
      woodland.update(target,dt,t,currentSettings.reduceMotion,night,rainy,inInterior);
      pulse.update(dt,t);updateCityAlert(dt);
      wheel.rotation.z=t*.05;for(const cabin of wheelCabins)cabin.rotation.z=-wheel.rotation.z;if(!currentSettings.reduceMotion)for(const bird of gulls){const flap=t*5+bird.phase,orbit=t*.13+bird.phase,radius=18+(bird.phase%3)*3;bird.g.position.set(182+Math.cos(orbit)*radius,6.5+Math.sin(flap)*.65+Math.sin(orbit*2)*.8,-220+Math.sin(orbit)*radius*.62);bird.g.rotation.y=Math.atan2(Math.cos(orbit),-Math.sin(orbit)*.62);for(const wing of bird.wings)wing.pivot.rotation.z=wing.side*Math.sin(flap)*.42}for(const s of scenicSpots){if(!currentSettings.reduceMotion){s.ring.rotation.y+=dt*.6;s.beam.position.y=4+Math.sin(t*2+s.x*.03)*.45}const d=Math.hypot(target.x-s.x,target.z-s.z);if(!s.found&&d<11){s.found=true;s.group.visible=false;document.querySelector('#spot-count').textContent=`CITY SPOTS ${scenicSpots.filter(q=>q.found).length} / ${scenicSpots.length}`;say(`Viewpoint discovered · ${s.name}`)}}
      const newlyFound=scenicSpots.filter(s=>s.found&&!savedDiscoveries.has(s.name));if(newlyFound.length){for(const s of newlyFound)savedDiscoveries.add(s.name);try{localStorage.setItem(scenicStorageKey,JSON.stringify([...savedDiscoveries]))}catch{}}
      boatPropeller.rotation.z+=Math.abs(boatSpeed)>.18?boatSpeed*dt*2.6:0;if(inPlane)planeProp.rotation.z+=(.4+Math.min(planeSpeed/18,3))*dt*20;updateBoatWake(t);if(!currentSettings.reduceMotion){waterTexture.offset.x=(t*.003)%1;waterTexture.offset.y=(t*.006)%1;worldWaterTexture.offset.x=(t*.003)%1;worldWaterTexture.offset.y=(t*.006)%1;}
      const ferryPoint=ferryRoute.getPointAt((t*.006)%1),ferryTangent=ferryRoute.getTangentAt((t*.006)%1);bayFerry.position.set(ferryPoint.x,.08+Math.sin(t*1.35)*.08,ferryPoint.z);bayFerry.rotation.y=Math.atan2(-ferryTangent.x,-ferryTangent.z);ferryLightMat.emissiveIntensity=currentSettings.reduceMotion ? .85 : .45+(Math.sin(t*1.8)*.5+.5)*.8;
      {const yaw=bayFerry.rotation.y,aftX=Math.sin(yaw),aftZ=Math.cos(yaw),sideX=Math.cos(yaw),sideZ=-Math.sin(yaw),point=(distance,side,width)=>[bayFerry.position.x+aftX*distance+sideX*side*width,-.16,bayFerry.position.z+aftZ*distance+sideZ*side*width],verts=[point(4,-1,.18),point(24,-1,5.3),point(24,-1,3.9),point(4,-1,.18),point(24,-1,3.9),point(4,-1,.42),point(4,1,.18),point(24,1,3.9),point(24,1,5.3),point(4,1,.18),point(4,1,.42),point(24,1,3.9)];for(let i=0;i<12;i++)ferryWakePositions.set(verts[i],i*3);ferryWakeGeometry.attributes.position.needsUpdate=true;ferryWakeGeometry.computeVertexNormals();ferryWakeGeometry.computeBoundingSphere();}
      for(const crane of portCranes){const loadY=-8+(Math.sin(t*.33+crane.phase)*.5+.5)*3.2,cableLength=-1.75-loadY;crane.trolley.position.x=14+Math.sin(t*.11+crane.phase)*8;crane.load.position.y=loadY;crane.cable.scale.y=cableLength/5.8;crane.cable.position.y=(-.45+loadY+1.3)/2;}
      for(const b of boats){b.g.position.y=b.baseY+Math.sin(t*1.5+b.phase)*.12;if(b.g!==playerBoat)b.g.rotation.y=Math.sin(t*.23+b.phase)*.025}windsock.rotation.z=Math.sin(t*1.7)*.11;lighthouseBeacon.rotation.y=t*.45;
      neighborhood.rebuild(roadTraffic,npcs);
      for (const vehicle of roadTraffic) {
        const route = vehicle.route, key = trafficNodeKey(route.to);
        const light = citySignalControls.get(key);
        const offset = light ? signalOffset(route) : 7;
        const beforeLine = route.segment.length-route.distance >= offset-.5;
        const red = light && beforeLine && shouldStopForTrafficSignal(light,route,t,{
          stopDistance:offset+Math.max(12,vehicle.currentSpeed**2/12+1),
          yellowCommitDistance:offset+vehicle.currentSpeed**2/16,
        });
        vehicle.signalStopOffset = red ? offset : 7;
        vehicle.stoppingAtSignal = red
          || shouldStopForRuralControl(ruralStopControls.get(key),route,t,vehicle)
          || (roundaboutYieldControls.has(key) && shouldYieldForRoundabout(roundaboutYieldControls.get(key),route,neighborhood.query(vehicle.g.position).peers));
      }
      const trafficPlayer = inPlane || inBoat || inInterior ? null : inCar ? {
        x:car.position.x,y:car.position.y,z:car.position.z,
        vx:-Math.sin(car.rotation.y)*carSpeed,vz:-Math.cos(car.rotation.y)*carSpeed,
        speed:Math.abs(carSpeed),halfWidth:1.025*activeVehicleClass.widthScale+.35,
      } : avatar.group.position;
      for (const vehicle of roadTraffic) {
        const {peers,routes,walkers} = neighborhood.query(vehicle.g.position);
        vehicle.blockedExit=chooseClearExit(vehicle.route,peers);
        vehicle.yieldingAtJunction = shouldYieldAtJunction(vehicle.route,routes);
        planLane(vehicle,peers,trafficPlayer,walkers);
        vehicle.nextSpeed = trafficPace(vehicle,peers,crossings,trafficPlayer,walkers,dt);
      }
      for (const vehicle of roadTraffic) {
        vehicle.currentSpeed=vehicle.nextSpeed;
        advanceRoadVehicle(vehicle,dt);
        vehicle.stopped=vehicle.currentSpeed<.06;
        vehicle.brakes.emissiveIntensity=vehicle.braking?1.8:.08;
        for(const wheel of vehicle.wheels)wheel.rotateY(vehicle.currentSpeed*dt/.31);
      }
      for(const v of traffic){v.stopped=false;v.braking=false;const next= v.axis==="z"?signals.filter(s=>Math.abs(s.x-v.g.position.x)<6.5&&(v.dir>0?s.z>v.g.position.z:s.z<v.g.position.z)).sort((a,b)=>Math.abs(a.z-v.g.position.z)-Math.abs(b.z-v.g.position.z))[0]:null,stopZ=next?next.z-v.dir*10:0,distance=next?(stopZ-v.g.position.z)*v.dir:Infinity,redApproach=Boolean(next&&(t+next.offset)%16>=9.5&&distance>=0&&distance<8),nextX=v.g.position.x+(v.axis==="x"?v.dir*v.currentSpeed*dt:0),nextZ=v.g.position.z+(v.axis==="z"?v.dir*v.currentSpeed*dt:0),playerInStreet=!inCar&&!inPlane&&!inBoat&&Math.hypot(nextX-avatar.group.position.x,nextZ-avatar.group.position.z)<2.6,pedestrianInStreet=npcs.some(n=>Math.hypot(nextX-n.p.group.position.x,nextZ-n.p.group.position.z)<2.6),followingVehicle=traffic.some(other=>{if(other===v||other.axis!==v.axis||other.dir!==v.dir)return false;const sameLane=v.axis==="x"?Math.abs(other.g.position.z-v.g.position.z)<1.5:Math.abs(other.g.position.x-v.g.position.x)<1.5,gap=v.axis==="x"?(other.g.position.x-v.g.position.x)*v.dir:(other.g.position.z-v.g.position.z)*v.dir;return sameLane&&gap>0&&gap<9}),yielding=playerInStreet||pedestrianInStreet||followingVehicle;if(yielding||redApproach){v.currentSpeed=Math.max(0,v.currentSpeed-(yielding?12:3.6)*dt);v.braking=true}else v.currentSpeed=Math.min(v.speed,v.currentSpeed+4*dt);if(v.currentSpeed<.06&&(yielding||redApproach))v.stopped=true;if(v.axis==="x"){v.g.position.x+=v.dir*v.currentSpeed*dt;if(v.g.position.x>540)v.g.position.x=-540;if(v.g.position.x< -540)v.g.position.x=540}else{const step=v.dir*v.currentSpeed*dt;if(redApproach&&distance>=0&&step*v.dir>distance)v.g.position.z=stopZ;else v.g.position.z+=step;if(v.g.position.z>620)v.g.position.z=120;if(v.g.position.z<120)v.g.position.z=620}v.brakes.emissiveIntensity=v.braking?1.8:.08;if(v.wheels)for(const wheel of v.wheels)wheel.rotateY(v.currentSpeed*dt/.31)}

      if(inCar){const vx=-Math.sin(car.rotation.y)*carSpeed,vz=-Math.cos(car.rotation.y)*carSpeed,atEdge=(car.position.x>=LEGACY_WORLD_BOUNDS.maxX-.01&&vx>.02)||(car.position.x<=LEGACY_WORLD_BOUNDS.minX+.01&&vx<-.02)||(car.position.z>=LEGACY_WORLD_BOUNDS.maxZ-.01&&vz>.02)||(car.position.z<=LEGACY_WORLD_BOUNDS.minZ+.01&&vz<-.02);if(atEdge){carSpeed=0;keys.KeyW=false;keys.ArrowUp=false;keys.KeyS=false;keys.ArrowDown=false;if(t-collisionToastAt>2){say('End of the road · turn around');collisionToastAt=t}}}
      if(inPlane){const vx=-Math.sin(plane.rotation.y)*planeSpeed,vz=-Math.cos(plane.rotation.y)*planeSpeed,atEdge=(plane.position.x>=LEGACY_WORLD_BOUNDS.maxX-.01&&vx>.02)||(plane.position.x<=LEGACY_WORLD_BOUNDS.minX+.01&&vx<-.02)||(plane.position.z>=LEGACY_WORLD_BOUNDS.maxZ-.01&&vz>.02)||(plane.position.z<=LEGACY_WORLD_BOUNDS.minZ+.01&&vz<-.02);if(atEdge){planeSpeed=16;keys.KeyW=false;keys.ArrowUp=false;keys.KeyS=false;keys.ArrowDown=false;if(t-collisionToastAt>2){say('Flight boundary · turn around');collisionToastAt=t}}}
      if(inBoat){const vx=-Math.sin(playerBoat.rotation.y)*boatSpeed,vz=-Math.cos(playerBoat.rotation.y)*boatSpeed,atEdge=(playerBoat.position.x>=LEGACY_WORLD_BOUNDS.maxX-.01&&vx>.02)||(playerBoat.position.x<=LEGACY_WORLD_BOUNDS.minX+.01&&vx<-.02)||(playerBoat.position.z>=LEGACY_WORLD_BOUNDS.maxZ-.01&&vz>.02)||(playerBoat.position.z<=LEGACY_WORLD_BOUNDS.minZ+.01&&vz<-.02);if(atEdge){boatSpeed=0;keys.KeyW=false;keys.ArrowUp=false;keys.KeyS=false;keys.ArrowDown=false;if(t-collisionToastAt>2){say('Outer bay · turn around');collisionToastAt=t}}}
      if(inCar){updateCarSurfacePose(dt);target.copy(car.position)}else setFrontWheelSteering(0);if(inPlane&&terrainHeight(plane.position.x,plane.position.z)>1&&plane.position.y<terrainHeight(plane.position.x,plane.position.z)+2){damageVehicle('plane',25,t);plane.position.set(lastPlaneLand.x,0,lastPlaneLand.z);plane.rotation.y=lastPlaneLand.yaw;plane.rotation.z=0;planeSpeed=0;keys.KeyW=false;keys.ArrowUp=false;say('RIDGE IMPACT · RECOVERED TO SAFE LAND')}avatarShadow.position.set(avatar.group.position.x,footFloor+.068,avatar.group.position.z);avatarShadow.visible=avatar.group.visible;carShadow.position.set(car.position.x,car.position.y+.07,car.position.z);carShadow.rotation.y=car.rotation.y;planeShadow.position.set(plane.position.x,terrainHeight(plane.position.x,plane.position.z)+.07,plane.position.z);planeShadow.scale.setScalar(Math.max(.25,1-plane.position.y/130));
      forward.set(Math.sin(cameraYaw),0,Math.cos(cameraYaw));const activeCameraRigMode=cameraRigModeNow(),cameraRigChanged=activeCameraRigMode!==cameraRigMode;if(cameraRigChanged){cameraRigMode=activeCameraRigMode;cameraFollowDistance=defaultCameraFollowDistance(activeCameraRigMode)}if(firstPerson&&!inCar&&!inPlane&&!inBoat){avatar.group.visible=false;avatarShadow.visible=false;camPos.set(target.x,target.y+1.58,target.z);if(cameraRigChanged)camera.position.copy(camPos);else camera.position.lerp(camPos,1-Math.exp(-8*dt));camTarget.set(target.x+forward.x*12,target.y+1.58-(cameraPitch-.19)*8,target.z+forward.z*12)}else{if(!inCar&&!inPlane&&!inBoat){avatar.group.visible=true;avatarShadow.visible=true}const dist=inInterior?4.1:inPlane?21:inCar?12:inBoat?13:8.4,height=inInterior?2.4:inPlane?8.5:inCar?4.7:inBoat?5.5:3.6;camTarget.set(target.x,target.y+1.25,target.z);camPos.set(target.x-forward.x*dist,target.y+height+cameraPitch*6,target.z-forward.z*dist);if(!inInterior){const cameraObstacles=nearbyBuildingBounds(camTarget.x,camTarget.z);if(!inCar&&!inPlane&&!inBoat&&!firstPerson){const fullDistance=8.4,fullCandidate=new THREE.Vector3(target.x-forward.x*fullDistance,target.y+3.6+cameraPitch*6,target.z-forward.z*fullDistance),safeCandidate=resolveTerrainCameraOrbit(camTarget,fullCandidate.clone(),cameraObstacles),fullLength=camTarget.distanceTo(fullCandidate),safeLength=camTarget.distanceTo(safeCandidate),targetDistance=fullDistance*THREE.MathUtils.clamp(safeLength/(fullLength||1),0,1);cameraFollowDistance=easeCameraFollowDistance(cameraFollowDistance,targetDistance,dt);camPos.set(target.x-forward.x*cameraFollowDistance,target.y+3.6+cameraPitch*6,target.z-forward.z*cameraFollowDistance)}if(!inCar&&!inPlane&&!inBoat&&!firstPerson)resolveTerrainCameraOrbit(camTarget,camPos,cameraObstacles);else resolveTerrainCamera(camTarget,camPos,cameraObstacles);camera.position.lerp(camPos,1-Math.exp(-5*dt));resolveTerrainCamera(camTarget,camera.position,cameraObstacles)}else camera.position.lerp(camPos,1-Math.exp(-5*dt))}camera.lookAt(camTarget);if(frameTail){drawMap(target);if(mapOpen)drawWorldMap()}
    }
    let collisionDebugOverlayMesh=null;
    let collisionDebugOverlayMaterial=null;
    function setCollisionOverlay(visible=true,options={}){
      if(!visible){
        if(collisionDebugOverlayMesh){scene.remove(collisionDebugOverlayMesh);collisionDebugOverlayMesh.geometry.dispose();collisionDebugOverlayMesh=null}
        return {visible:false,colliderCount:0,segmentCount:0};
      }
      const player=inCar?car.position:inPlane?plane.position:inBoat?playerBoat.position:avatar.group.position;
      const x=options.x??player.x,z=options.z??player.z,radius=options.radius??40;
      if(![x,z,radius].every(Number.isFinite)||radius<0||radius>128)throw new RangeError('Collision overlay needs finite position and a radius from 0 to 128 m');
      const {candidates,bounds}=queryCollisionOverlayBounds(collisionBoundsIndex,{
        ...legacyToWorld(x,z),localX:x,localZ:z,radius,
      });
      const data=createCollisionOverlayGeometry(bounds);
      if(collisionDebugOverlayMesh){scene.remove(collisionDebugOverlayMesh);collisionDebugOverlayMesh.geometry.dispose();collisionDebugOverlayMesh=null}
      if(data.positions.length){
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.BufferAttribute(data.positions,3));
        geometry.computeBoundingSphere();
        const material=collisionDebugOverlayMaterial??(collisionDebugOverlayMaterial=new THREE.LineBasicMaterial({color:'#ff3c64',transparent:true,opacity:.96,depthTest:false}));
        collisionDebugOverlayMesh=new THREE.LineSegments(geometry,material);
        collisionDebugOverlayMesh.name='collision-debug-overlay';collisionDebugOverlayMesh.frustumCulled=false;collisionDebugOverlayMesh.renderOrder=10000;scene.add(collisionDebugOverlayMesh);
      }
      return {visible:true,center:{x,z},radius,queriedBounds:candidates.length,colliderCount:data.colliderIds.length,
        colliderIds:data.colliderIds,segmentCount:data.segmentCount,invalidCount:data.invalidCount,truncatedCount:data.truncatedCount};
    }
    if(location.hostname==='localhost'||location.hostname==='127.0.0.1'||new URLSearchParams(location.search).has('debug'))window.__VIBE_DEBUG__={vehicleInputProbe(){return {started,inCar,paused,settingsScreenOpen,planeInputLock,controls:{...currentSettings.controls},keys:{forward:Boolean(keys.KeyW),back:Boolean(keys.KeyS),left:Boolean(keys.KeyA),right:Boolean(keys.KeyD)},carCondition:vehicleHealth.car,bridgeEdgeId:currentCarBridgeEdgeId,frontSteering:carFrontWheelPivots.map(({pivot,side})=>({side,angle:+pivot.rotation.y.toFixed(3)})),speed:carSpeed,position:{x:car.position.x,y:car.position.y,z:car.position.z,pitch:car.rotation.x,roll:car.rotation.z,yaw:car.rotation.y}}},setVehiclePose({x,z,yaw=car.rotation.y,speed=0,bridgeEdgeId=null}={}){if(!started||![x,z,yaw,speed].every(Number.isFinite))return false;for(const key in keys)keys[key]=false;jumpQueued=false;jumpVelocity=0;walkSpeed=0;inCar=true;inPlane=false;inBoat=false;inInterior=false;planeInputLock=false;carSpeed=speed;showDrivingHud();cameraYaw=yaw;currentCarBridgeEdgeId=typeof bridgeEdgeId==='string'?bridgeEdgeId:null;car.position.set(x,terrainHeight(x,z)+ROAD_SURFACE_LIFT,z);car.rotation.set(0,yaw,0);updateCarSurfacePose(1/60);updateTreeVisibility(x,z,true);return true},footInputProbe(){const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),forward=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);return {cameraYaw,cameraRight:{x:right.x,z:right.z},cameraForward:{x:forward.x,z:forward.z},position:{x:avatar.group.position.x,z:avatar.group.position.z,yaw:avatar.group.rotation.y},bridgeEdgeId:currentFootBridgeEdgeId,inCar,inPlane,inBoat,started}},setCameraYaw(value){if(Number.isFinite(value))cameraYaw=value},streetLifeProbe(){return {markets:streetLife.probe(),wildlife:woodland.probe()}},pedestrianProbe(){
      return walks.map((w,bin)=>({road:w.roadId,region:w.region,x:w.x,z:w.z,span:w.span,
        transfers:w.transfers,leg:w.leg,linkedRoads:w.legs?.map(l=>l.roadId),detours:w.detours,transfer:w.visit?.route.transfer,
        arrivals:w.arrivals,destination:w.visit?.route.id,returning:w.visit?.dir===-1,stops:w.stops,
        visits:w.visits?.map(end=>end.map(v=>({id:v.id,length:v.length,points:v.points}))),
        paths:w.paths,lateral:w.lateral,trips:w.trips,moving:w.moving,wait:w.wait,
        people:backgroundPedestrians.filter(p=>p.bin===bin&&p.active).map(p=>({
          x:p.x,z:p.z,speed:p.speed,yaw:p.yaw,reason:p.waitReason,station:p.station,
          destination:w.stops?.[p.stopIndex]?.id,arrivals:p.arrivals,
          sidewalk:hasRegionalSidewalkSurfaceAt(p.x,p.z)
        }))}));
    },trafficFlowProbe(){
      return {crossings:crossings.map(({roadId,x,z,moving,trips,along,wait})=>({roadId,x,z,moving,trips,along,wait})),
        vehicles:roadTraffic.map(v=>({id:v.route.id,road:v.route.segment.roadId,x:v.g.position.x,y:v.g.position.y,
          z:v.g.position.z,yaw:v.g.rotation.y,speed:v.currentSpeed,reason:v.waitReason,
          lane:lanePose(v.route).offset,passes:v.route.passes??0,diversions:v.route.diversions??0}))};
    },trafficSignalProbe(){return {junctions:citySignalPlan.length,roadPavementPatches:roadJunctionPavementPatches.length,approaches:citySignalLights.length,ruralStopJunctions:ruralStopPlan.length,ruralStopApproaches:ruralStopPlan.reduce((sum,control)=>sum+control.approaches.length,0),states:citySignalLights.reduce((counts,light)=>{counts[light.state]=(counts[light.state]||0)+1;return counts},{})}},collisionProbe(x,z,mode='onFoot'){
      const vehicleProfile=mode==='car'?activeVehicleClass:null,yaw=mode==='car'?car.rotation.y:null,halfExtents=vehicleProfile?{x:1.025*vehicleProfile.widthScale,z:2.05*vehicleProfile.lengthScale}:null;
      const y=vehicleProfile?resolveCollisionProbeActorY({x,z,carPosition:car.position,carYaw:yaw,bridgeEdgeId:currentCarBridgeEdgeId,vehicleSurfaceHeightAt:vehicleSurfaceHeight,terrainHeightAt:terrainHeight}):terrainHeight(x,z);
      const actor={y,height:mode==='car'?2.2*vehicleProfile.heightScale:1.8};
      const buildings=[...nearbyBuildingBounds(x,z)].map((item,index)=>{
        const bridgeSupport=!item.id&&Number.isFinite(item.width)&&Number.isFinite(item.depth);
        const source=item.landmark?'landmark':item.kit==='commercial-planter'||item.kit==='urban-courtyard-feature'?'planter/courtyard':item.kit==='port-yard-detail'?'port-yard-detail':item.id?.startsWith('parcel-')?'regional-parcel':bridgeSupport?'bridge-support':'legacy-building';
        return {...item,id:item.id??'legacy-building-'+index,source};
      });
      const trees=[...nearbyTreeBounds(x,z)].map((item,index)=>({...item,id:item.id??'tree-'+index,source:item.id?.startsWith('streetlight-')?'streetlight':treeSpeciesById.get(item.id)??'tree'}));
      const result=probeCollision({x,z,mode,walkable:walkableLand(x,z),buildings,trees,actor,vehicle:vehicleProfile,yaw:yaw??0,walkingRadius:.48});
      const parkedBlockers=parkedVehicleSites.flatMap(site=>{
        if(site.id===activeParkedVehicleId)return [];
        const groundY=terrainHeight(site.x,site.z),hit=mode==='onFoot'
          ?blocksWalkingAgainstParkedVehicle(site,x,z,.48,actor,groundY)
          :blocksVehicleAgainstParkedVehicle(site,x,z,vehicleProfile,yaw,.2,actor,groundY);
        if(!hit)return [];
        const collider=parkedVehicleCollisionVolume(site,.06,groundY);
        return [{kind:'parked-vehicle',id:site.id,source:site.classId,center:{x:collider.x,z:collider.z},dimensions:{width:collider.width,depth:collider.depth,height:collider.h},rotation:collider.rotation,site:{id:site.id,classId:site.classId,x:site.x,z:site.z,yaw:site.yaw,regionId:site.regionId},collider:{x:collider.x,z:collider.z,y:collider.y,width:collider.width,depth:collider.depth,height:collider.h,rotation:collider.rotation},matchedComponentVolumes:[]}];
      });
      return {...result,blocked:result.blocked||parkedBlockers.length>0,blockers:[...result.blockers,...parkedBlockers],position:{x,z,y},mode,actor,vehicle:vehicleProfile?{classId:vehicleProfile.id,label:vehicleProfile.label,widthScale:vehicleProfile.widthScale,lengthScale:vehicleProfile.lengthScale,yaw,halfExtents:{x:halfExtents.x,z:halfExtents.z}}:null};
    },vehicleContactProbe(x=car.position.x,z=car.position.z,yaw=car.rotation.y){
      const vehicle=activeVehicleClass;
      if(![x,z,yaw].every(Number.isFinite))return {error:'x, z and yaw must be finite numbers'};
      const world=legacyToWorld(x,z),bridgeDeck=carDeckAt(world,yaw),y=bridgeDeck?.y??regionalRoadSurfaceHeight(x,z,terrainHeight(x,z)),actor={y,height:2.2*vehicle.heightScale},tested={x,y,z,yaw,bridgeEdgeId:currentCarBridgeEdgeId,vehicle:{classId:vehicle.id,label:vehicle.label,widthScale:vehicle.widthScale,lengthScale:vehicle.lengthScale,heightScale:vehicle.heightScale,halfWidth:1.025*vehicle.widthScale,halfLength:2.05*vehicle.lengthScale,height:actor.height}};
      const hits=[];
      const addBoundHit=(bound,category)=>{if(!blocksVehicle(bound,x,z,vehicle,yaw,.2,actor))return;hits.push({category,id:bound.id??`${category}@${bound.x.toFixed(2)},${bound.z.toFixed(2)}`,source:bound.source??null,center:{x:bound.x,z:bound.z},dimensions:{width:bound.w??bound.width,depth:bound.d??bound.depth,height:bound.h},y:bound.y??null})};
      for(const bound of nearbyBuildingBounds(x,z)){const support=!bound.id&&Number.isFinite(bound.width)&&Number.isFinite(bound.depth);addBoundHit(bound,support?'bridge-support':'building')}
      for(const bound of nearbyTreeBounds(x,z))addBoundHit(bound,bound.id?.startsWith('streetlight-')?'streetlight':'tree');
      for(const movingVehicle of movingTrafficVehicles){const g=movingVehicle.g;if(!g.parent||Math.hypot(g.position.x-x,g.position.z-z)>12)continue;const playerBody={x,z,y,yaw,halfWidth:1.025*vehicle.widthScale,halfLength:2.05*vehicle.lengthScale,height:actor.height},otherBody={x:g.position.x,z:g.position.z,y:g.position.y,yaw:g.rotation.y,halfWidth:1.06*g.scale.x,halfLength:2.05*g.scale.z,height:1.55*g.scale.y};if(vehicleBodiesOverlap(playerBody,otherBody,.06))hits.push({category:'moving-traffic',id:movingVehicle.id??movingVehicle.route?.id??null,center:{x:g.position.x,y:g.position.y,z:g.position.z},yaw:g.rotation.y,dimensions:{halfWidth:otherBody.halfWidth,halfLength:otherBody.halfLength,height:otherBody.height},speed:movingVehicle.currentSpeed??null})}
      for(const site of parkedVehicleSites){if(site.id===activeParkedVehicleId||Math.hypot(site.x-x,site.z-z)>12)continue;const groundY=terrainHeight(site.x,site.z);if(!blocksVehicleAgainstParkedVehicle(site,x,z,vehicle,yaw,.2,actor,groundY))continue;const collider=parkedVehicleCollisionVolume(site,.06,groundY);hits.push({category:'parked-car',id:site.id,source:site.classId,center:{x:collider.x,y:collider.y,z:collider.z},yaw:collider.rotation,dimensions:{width:collider.width,depth:collider.depth,height:collider.h}})}
      const hasSupport=vehicleHasSupportSurface({walkableLand:walkableLand(x,z),bridgeDeck});if(!hasSupport)hits.push({category:'unsupported-surface',id:null,center:{x,z},surface:{walkableLand:walkableLand(x,z),bridgeDeck:Boolean(bridgeDeck)}});
      return {position:{x,y,z},tested,blocked:hits.length>0,hits,counts:hits.reduce((counts,hit)=>{counts[hit.category]=(counts[hit.category]??0)+1;return counts},{})};
    },alertProbe(){return {level:cityAlert.level,phase:cityAlert.phase,units:roadTraffic.filter(v=>v.responding).length,positions:patrols.filter(v=>v.g.parent).map(v=>[v.g.position.x,v.g.position.z])}},snapshot(){const player=inBoat?playerBoat.position:inCar?car.position:inPlane?plane.position:avatar.group.position,mode=inInterior?'interior':inBoat?'boat':inCar?'car':inPlane?'plane':'onFoot',heading=mode==='boat'?playerBoat.rotation.y:mode==='car'?car.rotation.y:mode==='plane'?plane.rotation.y:avatar.group.rotation.y,speed=mode==='boat'?boatSpeed:mode==='car'?carSpeed:mode==='plane'?planeSpeed:walkSpeed,direction=mode==='onFoot'?-1:1;return {playerHealth,interior:{inside:inInterior,id:activeInterior?.id??null,name:activeInterior?.name??null,visited:[...visitedPublicInteriors].sort(),visitedCount:visitedPublicInteriors.size,total:PUBLIC_INTERIORS.length},publicInteriors:PUBLIC_INTERIORS.map(({id,name,landmarkName,center,entrance})=>({id,name,landmarkName,center,entrance})),world:{seed:WORLD_MANIFEST.seed,coordinateSystem:'legacy local meters translated to a 10 km world envelope; Z is reflected to preserve the original city layout',manifest:{id:WORLD_MANIFEST.id,version:WORLD_MANIFEST.version,envelope:WORLD_MANIFEST.envelope,chunkSize:WORLD_MANIFEST.chunkSize,regionCount:REGIONS.length,treeCount:TREES.length+regionalStreetTrees.length+regionalParkTrees.length,parkTreeCount:regionalParkTrees.length,streetTreeCount:regionalStreetTrees.length,treeArchetypeCount:TREE_ARCHETYPES.length,shrubArchetypeCount:SHRUB_ARCHETYPES.length,flowerArchetypeCount:FLOWER_ARCHETYPES.length,shrubCount:shrubPopulationReady?60000:0,flowerClusterCount:flowerPopulationReady?180000:0,roadEdgeCount:ROAD_EDGES.length,roadLengthKm:+(roadLengthMeters(ROAD_EDGES)/1000).toFixed(1),sampledLandKm2:sampledLandAreaKm2(100),developedArea:getDevelopedAreaKm2()},streaming:{enabled:true,activeChunkCount:activeTerrainChunks.size,activeRegionalParcels:Array.from(activeTerrainChunks.values(),group=>group.userData.regionalParcelCount||0).reduce((a,b)=>a+b,0),activeStreetFurniture:Array.from(activeTerrainChunks.values(),group=>group.userData.streetFurnitureCount||0).reduce((a,b)=>a+b,0),activeGardenBeds:Array.from(activeTerrainChunks.values(),group=>group.userData.gardenBedCount||0).reduce((a,b)=>a+b,0),activeCourtyards:Array.from(activeTerrainChunks.values(),group=>group.userData.urbanCourtyardCount||0).reduce((a,b)=>a+b,0),activeTrees:Array.from(activeTerrainChunks.values(),group=>group.userData.treeCount||0).reduce((a,b)=>a+b,0),activeShrubs:Array.from(activeTerrainChunks.values(),group=>group.userData.shrubCount||0).reduce((a,b)=>a+b,0),activeFlowerClusters:Array.from(activeTerrainChunks.values(),group=>group.userData.flowerCount||0).reduce((a,b)=>a+b,0),activeChunkIds:Array.from(activeTerrainChunks.values(),mesh=>mesh.userData.chunkId)},movementClampByMode:{onFoot:LEGACY_WORLD_BOUNDS,car:LEGACY_WORLD_BOUNDS,plane:LEGACY_WORLD_BOUNDS,boat:LEGACY_WORLD_BOUNDS}},player:{position:{x:player.x,y:player.y,z:player.z},mode,velocity:{x:-direction*Math.sin(heading)*speed,y:0,z:-direction*Math.cos(heading)*speed}},camera:{position:camera.position.toArray(),yaw:cameraYaw,pitch:cameraPitch,firstPerson,rigMode:cameraRigMode,followDistance:cameraFollowDistance},mission:{started:mission.started,completed:mission.completed,kind:mission.started?mission.kind:null,objective:mission.started?mission.objectiveName:null},navigation:{destination:selectedDestination?.name??null,routeKm:selectedRoute?+(selectedRoute.distanceMeters/1000).toFixed(1):null,routeEdges:selectedRoute?.edgeIds.length??0},weather:{rainy,cover:skyCover.value,fogNear:scene.fog.near,fogFar:scene.fog.far,sun:sun.intensity,rainVisible:rainLines.visible,wet:lastRoadWeatherState},settings:{...currentSettings,pixelRatio:renderer.getPixelRatio(),shadows:renderer.shadowMap.enabled},entities:{westbrookTraffic:westbrookTraffic.length,westbrookTrafficRoutes:westbrookTraffic.map(v=>({id:v.route.id,x:v.g.position.x,z:v.g.position.z,yaw:v.g.rotation.y,speed:v.currentSpeed,yieldingAtJunction:Boolean(v.yieldingAtJunction),distanceToNode:v.route.segment.length-v.route.distance,from:[v.route.from.x,v.route.from.z],to:[v.route.to.x,v.route.to.z]})),nearestWestbrookTraffic:westbrookTraffic.map(v=>({x:v.g.position.x,z:v.g.position.z,speed:v.currentSpeed,distance:Math.hypot(v.g.position.x-player.x,v.g.position.z-player.z)})).sort((a,b)=>a.distance-b.distance)[0]??null,westbrookCrosswalks:westbrookCrosswalks.length,nearestWestbrookCrosswalk:westbrookCrosswalks.map(c=>{const p=worldToLegacy(c.x,c.z);return {x:p.x,z:p.z,distance:Math.hypot(p.x-player.x,p.z-player.z)}}).sort((a,b)=>a.distance-b.distance)[0]??null,streetlights:streetlights.length,activeStreetlights:streetLightPool.filter(light=>light.visible).length,nearestStreetlight:streetlights.map(light=>({x:light.x,z:light.z,distance:Math.hypot(light.x-player.x,light.z-player.z)})).sort((a,b)=>a.distance-b.distance)[0]??null,westbrookStreetlights:streetlights.filter(light=>light.edgeId.startsWith('local-westbrook-')).length,activeWestbrookLights:streetLightPool.filter(light=>light.visible&&light.userData.edgeId?.startsWith('local-westbrook-')).length,nearestWestbrookStreetlight:streetlights.filter(light=>light.edgeId.startsWith('local-westbrook-')).map(light=>({x:light.x,z:light.z,distance:Math.hypot(light.x-player.x,light.z-player.z)})).sort((a,b)=>a.distance-b.distance)[0]??null,buildings:buildingBounds.length+regionalBuildingBounds.length,npcs:npcs.length+backgroundPedestrians.length,traffic:traffic.length+roadTraffic.length,scenicSpots:scenicSpots.length,urbanBlockFurnishings:urbanBlockFurnishingPlan.length,planting:{...meadowCounts,lantern:lanternBorderPlants?.length??0},trees:TREES.length+regionalStreetTrees.length,streetTrees:regionalStreetTrees.length,shrubs:shrubPopulationReady?60000:0,flowerClusters:flowerPopulationReady?180000:0,destinations:DESTINATIONS.length,discoveries:scenicSpots.filter(s=>s.found).length},render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},vegetation:{windActive:Boolean(treeMaterial.userData.windShader),windSeconds:treeMaterial.userData.windShader?.uniforms.uWindTime.value??0,highDetailChunks:Array.from(activeTerrainChunks.values()).filter(group=>group.userData.treeMeshes?.some(mesh=>mesh.visible)).length,midDetailChunks:Array.from(activeTerrainChunks.values()).filter(group=>group.userData.treeLowMeshes?.some(mesh=>mesh.visible)).length,farImpostorChunks:Array.from(activeTerrainChunks.values()).filter(group=>group.userData.treeFarMeshes?.some(mesh=>mesh.visible)).length},decorativeMotion:{waterOffset:[waterTexture.offset.x,worldWaterTexture.offset.x],scenicRingRotation:scenicSpots[0].ring.rotation.y,scenicBeamY:scenicSpots[0].beam.position.y,rainVisible:rainLines.visible,missionRingScale:missionRing.scale.x},mapOpen,paused};},prepareTrafficMixedJunction(){const node=[...westbrookTrafficGraph.nodes.values()].filter(n=>n.edges.filter(e=>e.length>30&&e.roadId.startsWith('local-westbrook-')).length>=2&&n.edges.filter(e=>e.length>30&&westbrookArterialIds.includes(e.sourceRoadId??e.roadId)).length>=2)[1];if(!node)return null;const edges=[node.edges.find(e=>e.length>30&&e.roadId.startsWith('local-westbrook-')),node.edges.find(e=>e.length>30&&westbrookArterialIds.includes(e.sourceRoadId??e.roadId))];for(let i=0;i<2;i++){const v=westbrookTraffic[i],edge=edges[i];v.route.segment=edge;v.route.to=node;v.route.from=edge.a===node?edge.b:edge.a;v.route.distance=edge.length-13;v.route.turns=i===0?1:0;v.route.incoming=null;v.route.localOnly=i===0;v.currentSpeed=6;positionWestbrookTraffic(v)}return {node:[node.x,node.z],roads:edges.map(edge=>edge.roadId)};},prepareTrafficJunction(){const node=[...westbrookTrafficGraph.nodes.values()].find(n=>n.edges.filter(e=>e.roadId.startsWith('local-westbrook-')&&e.length>30).length>=3);if(!node)return null;const edges=node.edges.filter(e=>e.roadId.startsWith('local-westbrook-')&&e.length>30);for(let i=0;i<2;i++){const v=westbrookTraffic[i],edge=edges[i];v.route.segment=edge;v.route.to=node;v.route.from=edge.a===node?edge.b:edge.a;v.route.distance=edge.length-13;v.route.turns=0;v.route.incoming=null;v.currentSpeed=6;positionWestbrookTraffic(v)}return {node:[node.x,node.z],cars:[westbrookTraffic[0].id,westbrookTraffic[1].id]};},look(yaw,pitch){if(Number.isFinite(yaw))cameraYaw=yaw;if(Number.isFinite(pitch))cameraPitch=THREE.MathUtils.clamp(pitch,-.05,.62);},setRainy(value){rainyOverride=typeof value==='boolean'?value:null;},setHour(value){hourOverride=Number.isFinite(value)?((value%24)+24)%24:null;},teleport(x,z,allowUnsafe=false,bridgeEdgeId=null){if(inCar||inPlane||inBoat||inInterior||!Number.isFinite(x)||!Number.isFinite(z)||(!allowUnsafe&&!walkableLand(x,z)))return false;for(const k in keys)keys[k]=false;jumpQueued=false;jumpVelocity=0;walkSpeed=0;currentFootBridgeEdgeId=typeof bridgeEdgeId==='string'?bridgeEdgeId:null;footTravelWorldX=0;footTravelWorldZ=0;const footSurface=onFootSurfacePoseAt(x,z);avatar.group.position.set(x,footSurface.y,z);updateTreeVisibility(x,z,true);resetCameraRigFollow();const y=avatar.group.position.y,forwardX=Math.sin(cameraYaw),forwardZ=Math.cos(cameraYaw);if(firstPerson){camera.position.set(x,y+1.58,z);camera.lookAt(x+forwardX*12,y+1.58-(cameraPitch-.19)*8,z+forwardZ*12)}else{const anchor=new THREE.Vector3(x,y+1.25,z),desired=new THREE.Vector3(x-forwardX*8.4,y+3.6+cameraPitch*6,z-forwardZ*8.4);resolveTerrainCamera(anchor,desired,nearbyBuildingBounds(x,z));camera.position.copy(desired);camera.lookAt(anchor)}return true;}};
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.marketCommonsAudit=()=>{const park=REGIONAL_COURTYARD_PLANS.find(item=>item.id==='downtown-market-commons');if(!park)return {present:false};const world=legacyToWorld(park.center[0],park.center[1]),address=chunkAddress(world.x,world.z),chunkKey=address?`${address.column}:${address.row}`:null;return {present:true,center:park.center,worldCenter:world,chunkKey,active:Boolean(chunkKey&&activeTerrainChunks.has(chunkKey)),treeCount:park.trees.length,acceptedTrees:regionalParkTrees.filter(tree=>tree.id.startsWith(park.id+'-')).length,pathCount:park.paths.length,bedCount:park.beds.length,colliderCount:park.colliders.length,plansInChunk:(regionalCourtyardsByChunk.get(chunkKey)||[]).map(item=>item.id)}};
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.urbanFurnishingProbe=()=>{const byKind={},faces=new Map(urbanBlockFaces.map(face=>[face.id,face]));let occupiedFaceFeatureCount=0;for(const feature of urbanBlockFurnishingPlan){byKind[feature.kind]=(byKind[feature.kind]??0)+1;if(faces.get(feature.id.split(':furnishing:')[0])?.parcelCount>0)occupiedFaceFeatureCount++}return {ready:urbanBlockLayoutReady,workerResponseMs:+urbanBlockLayoutWorkerResponseMs.toFixed(1),workerPlanning:urbanBlockLayoutWorkerMetrics,installedAtMs:+urbanBlockLayoutInstalledAtMs.toFixed(1),installMs:+urbanBlockLayoutInstallMs.toFixed(1),installWorkMs:+urbanBlockLayoutInstallWorkMs.toFixed(1),maxInstallSliceMs:+urbanBlockLayoutMaxSliceMs.toFixed(1),installYieldCount:urbanBlockLayoutYieldCount,plannedFeatures:urbanBlockFurnishingPlan.length,occupiedFaceFeatures:occupiedFaceFeatureCount,batches:urbanFurnishingBatches.size,instances:[...urbanFurnishingBatches.values()].reduce((sum,batch)=>sum+batch.matrices.length,0),byKind}};
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.a13GroundcoverAudit=(x=avatar.group.position.x,z=avatar.group.position.z,radius=150)=>{
      const distanceToSegment=(point,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],lengthSquared=dx*dx+dz*dz,t=lengthSquared?THREE.MathUtils.clamp(((point.x-a[0])*dx+(point.z-a[1])*dz)/lengthSquared,0,1):0;return Math.hypot(point.x-a[0]-dx*t,point.z-a[1]-dz*t)};
      const worldCenter=legacyToWorld(x,z);
      return urbanBlockFurnishingPlan.filter(feature=>feature.kind==='flowerCluster'
        &&Math.hypot(feature.position.x-worldCenter.x,feature.position.z-worldCenter.z)<=radius).map(feature=>{
        let nearestRoad={id:null,distance:Infinity,width:null};
        let minimumRoadCorridorClearanceM=Infinity;
        const footprintRadius=Math.hypot(feature.width/2,feature.depth/2);
        for(const edge of ROAD_EDGES)for(let index=1;index<(edge.points?.length??0);index+=1){
          const segmentA=edge.points[index-1],segmentB=edge.points[index];
          const distance=distanceToSegment(feature.position,segmentA,segmentB);
          if(distance<nearestRoad.distance)nearestRoad={id:edge.id,distance,width:edge.pavedWidthM??null};
          const sidewalkWidth=edge.sidewalk?(edge.sidewalkWidthM??2.5):0;
          minimumRoadCorridorClearanceM=Math.min(minimumRoadCorridorClearanceM,
            distance-(edge.pavedWidthM??0)/2-sidewalkWidth-footprintRadius);
        }
        const legacy=worldToLegacy(feature.position.x,feature.position.z);
        return {id:feature.id,groupId:feature.groupId??null,x:legacy.x,z:legacy.z,
          world:{x:feature.position.x,z:feature.position.z},
          nearestRoad:{id:nearestRoad.id,distance:+nearestRoad.distance.toFixed(2),pavedWidthM:nearestRoad.width,
            corridorClearanceM:+(nearestRoad.distance-(nearestRoad.width??0)/2-(ROAD_EDGES.find(edge=>edge.id===nearestRoad.id)?.sidewalk?2.5:0)).toFixed(2)},
          minimumRoadCorridorClearanceM:+minimumRoadCorridorClearanceM.toFixed(2)};
      });
    };
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.setCollisionOverlay=(visible=true,options={})=>setCollisionOverlay(visible,options);
    if(window.__VIBE_DEBUG__)window.__collisionProbe=(x,z,mode='onFoot')=>window.__VIBE_DEBUG__.collisionProbe(x,z,mode);
    if(window.__VIBE_DEBUG__)window.__vehicleContactProbe=(x,z,yaw)=>window.__VIBE_DEBUG__.vehicleContactProbe(x,z,yaw);
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.streamingStats=()=>{const lodCounts={full:0,simplified:0,coarse:0,skyline:0},buildingLodCounts={full:0,simplified:0,coarse:0,unknown:0};let buildingTierMeshCount=0;for(const group of activeTerrainChunks.values()){const level=group.userData.lodLevel;if(Object.hasOwn(lodCounts,level))lodCounts[level]+=1;const buildingLod=group.userData.buildingLod;if(Object.hasOwn(buildingLodCounts,buildingLod))buildingLodCounts[buildingLod]+=1;else buildingLodCounts.unknown+=1;buildingTierMeshCount+=(group.userData.buildingTierChildren||[]).length}return {activeChunkCount:activeTerrainChunks.size,knownEmptyChunkCount:knownEmptyTerrainChunkKeys.size,pendingChunkCount:pendingTerrainChunkKeys.length,pendingLodTransitionCount:chunkLodTransitionQueue.size,lodCounts,buildingLodCounts,buildingTierMeshCount,activeRadiusMeters:currentStreamingRadii.activeRadius,retentionRadiusMeters:currentStreamingRadii.retentionRadius,lastChunkBuildMs:+lastChunkBuildMs.toFixed(2),maxChunkBuildMs:+maxChunkBuildMs.toFixed(2),lastChunkBuildsPerFrame,totalChunkBuilds,lastChunkLodTransitionMs:+lastChunkLodTransitionMs.toFixed(2),maxChunkLodTransitionMs:+maxChunkLodTransitionMs.toFixed(2),lastChunkLodTransitionsPerFrame,totalChunkLodTransitions,pendingIncrementalBuildCount:regionalChunkBuildQueue.size,incrementalCompletionLatency:regionalChunkBuildQueue.completionLatency,lastTreeLodBuildMs:+lastTreeLodBuildMs.toFixed(2),maxTreeLodBuildMs:+maxTreeLodBuildMs.toFixed(2),maxTreeLodBuildStepMs:+maxTreeLodBuildStepMs.toFixed(2),totalTreeLodBuildSteps,lastStreetFurnitureBuildMs:+lastStreetFurnitureBuildMs.toFixed(2),maxStreetFurnitureBuildMs:+maxStreetFurnitureBuildMs.toFixed(2),maxStreetFurnitureBuildStepMs:+maxStreetFurnitureBuildStepMs.toFixed(2),totalStreetFurnitureBuildSteps,maxIncrementalBuildStepsPerFrame:MAX_INCREMENTAL_CHUNK_BUILD_STEPS_PER_FRAME,lastIncrementalBuildStepLimit,lastIncrementalBuildBudgetMs,lastBuildingWorkMs:+lastBuildingWorkMs.toFixed(2),maxBuildingWorkMs:+maxBuildingWorkMs.toFixed(2),lastIncrementalBuildBatchMs:+lastIncrementalBuildBatchMs.toFixed(2),maxIncrementalBuildBatchMs:+maxIncrementalBuildBatchMs.toFixed(2),lastIncrementalBuildItems,maxIncrementalBuildItems,lastStaleBuildCancellations,totalStaleBuildCancellations,lastBuildingFinalizeMs:+lastBuildingFinalizeMs.toFixed(2),maxBuildingFinalizeMs:+maxBuildingFinalizeMs.toFixed(2),maxBuildingFinalizeStepMs:+maxBuildingFinalizeStepMs.toFixed(2),lastBuildingCommitMs:+lastBuildingCommitMs.toFixed(2),maxBuildingCommitMs:+maxBuildingCommitMs.toFixed(2),totalBuildingParcelSteps}};
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.buildStreamingBatch=(limit=8)=>{
      const target=inBoat?playerBoat.position:inCar?car.position:inPlane?plane.position:avatar.group.position,before=totalChunkBuilds,maxChunks=Math.max(1,Math.min(64,Math.floor(Number.isFinite(limit)?limit:8)));
      updateWorldTerrainChunks(target.x,target.z);
      const buildKeys=[...pendingTerrainChunks.keys(),...pendingTerrainChunkKeys.splice(0)],seen=new Set();let processed=0;
      for(let index=0;index<buildKeys.length;index++){
        const key=buildKeys[index];if(seen.has(key))continue;seen.add(key);
        if(activeTerrainChunks.has(key)||knownEmptyTerrainChunkKeys.has(key))continue;
        if(processed>=maxChunks){if(!pendingTerrainChunks.has(key))pendingTerrainChunkKeys.push(key);continue}
        const [column,row]=key.split(':').map(Number);buildWorldTerrainChunkNow(column,row,target.x,target.z);processed+=1;
      }
      updateTreeVisibility(target.x,target.z);
      return {builtThisCall:totalChunkBuilds-before,pendingChunkCount:pendingTerrainChunkKeys.length+pendingTerrainChunks.size,activeChunkCount:activeTerrainChunks.size,knownEmptyChunkCount:knownEmptyTerrainChunkKeys.size,maxChunkBuildMs:+maxChunkBuildMs.toFixed(2)};
    };
    if(window.__VIBE_DEBUG__){const previousStreamingStats=window.__VIBE_DEBUG__.streamingStats;window.__VIBE_DEBUG__.streamingStats=()=>({...previousStreamingStats(),lastRoadMeshBuildMs:+lastRoadMeshBuildMs.toFixed(2),maxRoadMeshBuildMs:+maxRoadMeshBuildMs.toFixed(2),maxRoadMeshBuildStepMs:+maxRoadMeshBuildStepMs.toFixed(2),totalRoadMeshBuildSteps,lastGroundCoverBuildMs:+lastGroundCoverBuildMs.toFixed(2),maxGroundCoverBuildMs:+maxGroundCoverBuildMs.toFixed(2),maxGroundCoverBuildStepMs:+maxGroundCoverBuildStepMs.toFixed(2),totalGroundCoverBuildSteps,lastPortYardBuildMs:+lastPortYardBuildMs.toFixed(2),maxPortYardBuildMs:+maxPortYardBuildMs.toFixed(2),maxPortYardBuildStepMs:+maxPortYardBuildStepMs.toFixed(2),totalPortYardBuildSteps,lastCourtyardBuildMs:+lastCourtyardBuildMs.toFixed(2),maxCourtyardBuildMs:+maxCourtyardBuildMs.toFixed(2),maxCourtyardBuildStepMs:+maxCourtyardBuildStepMs.toFixed(2),totalCourtyardBuildSteps})}
    if(window.__VIBE_DEBUG__){const previousStreamingStats=window.__VIBE_DEBUG__.streamingStats;window.__VIBE_DEBUG__.streamingStats=()=>({...previousStreamingStats(),pendingChunkCount:pendingTerrainChunkKeys.length+pendingTerrainChunks.size,pendingTerrainActivationCount:pendingTerrainChunks.size,nextTerrainActivationKeys:[...pendingTerrainChunks.keys(),...pendingTerrainChunkKeys].slice(0,16),cameraViewSector:Math.round(cameraYaw/(Math.PI/4)),lastTerrainActivationsQueuedPerFrame,lastTerrainActivationBuildMs:+lastTerrainActivationBuildMs.toFixed(2),maxTerrainActivationStepMs:+maxTerrainActivationStepMs.toFixed(2),maxTerrainActivationStepPhase,maxTerrainActivationStepChunkKey,maxTerrainActivationStepDetail,totalTerrainActivationSteps,cameraNear:+camera.near.toFixed(3),cameraFar:+camera.far.toFixed(1),fogNear:+scene.fog.near.toFixed(1),fogFar:+scene.fog.far.toFixed(1)})}
    if(window.__VIBE_DEBUG__){const previousStreamingStats=window.__VIBE_DEBUG__.streamingStats;window.__VIBE_DEBUG__.streamingStats=()=>({...previousStreamingStats(),slowTerrainActivationSteps:slowTerrainActivationSteps.map(sample=>({...sample,yieldedDetail:sample.yieldedDetail?{...sample.yieldedDetail}:null}))});window.__VIBE_DEBUG__.resetTerrainActivationSamples=()=>{slowTerrainActivationSteps.length=0;return true}}
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.roadChunkAudit=()=>[...activeTerrainChunks.values()].map(group=>{const column=group.userData.chunkColumn,row=group.userData.chunkRow,batch=regionalRoadBatchForChunk(column,row);return {chunk:`${column}:${row}`,hasRoadBatch:Boolean(batch),roadBatchKinds:Object.fromEntries(['road','sidewalk','westbrookWalk','marking','yellowMarking'].map(kind=>[kind,{quads:Math.floor((batch?.[kind+'Positions']?.length??0)/12),indices:batch?.[kind+'Indices']?.length??0}])),roadTilesBuilt:Boolean(group.userData.roadTilesBuilt),roadTileBuildTarget:group.userData.roadTileBuildTarget??null,roadTileGeometryCount:group.userData.roadTileGeometries?.length??0,roadMeshNames:group.children.filter(child=>child.isMesh&&child.name.startsWith('regional-road')).map(child=>child.name)}});
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.courtyardChunkAudit=()=>[...activeTerrainChunks.values()].map(group=>{const column=group.userData.chunkColumn,row=group.userData.chunkRow,key=`${column}:${row}`,plans=regionalCourtyardsByChunk.get(key)||[];return {chunk:key,chunkId:group.userData.chunkId,planIds:plans.map(park=>park.id),urbanCourtyardCount:group.userData.urbanCourtyardCount??0,lodLevel:group.userData.lodLevel??null,fullDetailRequested:Boolean(group.userData.fullDetailRequested),courtyardBuilt:Boolean(group.userData.courtyardBuilt),courtyardBuildTarget:group.userData.courtyardBuildTarget??null,courtyardMeshCount:group.userData.courtyardDetailMeshes?.length??0,courtyardGeometryCount:group.userData.courtyardGeometries?.length??0}});
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.spatialInstanceStats=()=>({palms:{instances:palms.length,batches:palmBatches.map(batch=>({chunkId:batch.chunkId,instances:batch.palms.length}))},backgroundPedestrians:{instances:backgroundPedestrians.length,bins:backgroundWalkerPools.length,activeBins:backgroundWalkerPools.filter(pool=>pool.body.count>0).length,instancesPerBin:backgroundWalkerPools.map(pool=>pool.body.count)}});
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.renderFrustumAudit=()=>{
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      const projection=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(projection),fields={regionalBuildingMeshes:'building shells',regionalRoofMeshes:'building roofs',facadeDetailMeshes:'proxy facades',treeMeshes:'full trees',treeLowMeshes:'mid trees',treeFarMeshes:'far trees',treeWellMeshes:'tree wells',shrubMeshes:'shrubs',flowerMeshes:'flowers',plantMeshes:'plants',streetFurnitureMeshes:'street furniture',portYardMeshes:'port yards',portYardDetailMeshes:'port details',courtyardDetailMeshes:'courtyard details',roofDetailMeshes:'roof details'},totals=new Map(),chunks=[];
      let meshCount=0,visibleTriangleEstimate=0,culledTriangleEstimate=0,uncullableMeshCount=0,invalidBoundsCount=0;
      for(const group of activeTerrainChunks.values()){
        const categoryByMesh=new Map();for(const [field,label]of Object.entries(fields))for(const mesh of group.userData[field]||[])categoryByMesh.set(mesh,label);
        const chunk={id:group.userData.chunkId||`${group.userData.chunkColumn}:${group.userData.chunkRow}`,triangles:0,visibleTriangles:0,culledTriangles:0};
        group.traverse(object=>{
          if(!object.isMesh||!object.geometry?.attributes?.position||object.isInstancedMesh&&object.count===0)return;
          for(let parent=object;parent&&parent!==scene;parent=parent.parent)if(!parent.visible)return;
          const geometry=object.geometry,base=(geometry.index?.count??geometry.attributes.position.count)/3,count=object.isInstancedMesh?object.count:1,triangles=base*count;let bounds=object.isInstancedMesh?object.boundingSphere:geometry.boundingSphere;
          if(!bounds){if(object.isInstancedMesh)object.computeBoundingSphere();else geometry.computeBoundingSphere();bounds=object.isInstancedMesh?object.boundingSphere:geometry.boundingSphere}
          const validBounds=Boolean(bounds&&Number.isFinite(bounds.radius)&&bounds.radius>=0&&Number.isFinite(bounds.center?.x)&&Number.isFinite(bounds.center?.y)&&Number.isFinite(bounds.center?.z));
          if(!validBounds)invalidBoundsCount++;
          let inFrustum=true;
          if(object.frustumCulled&&validBounds){inFrustum=frustum.intersectsSphere(bounds.clone().applyMatrix4(object.matrixWorld));if(!inFrustum)culledTriangleEstimate+=triangles}
          else if(!object.frustumCulled)uncullableMeshCount++;
          meshCount++;chunk.triangles+=triangles;if(inFrustum){visibleTriangleEstimate+=triangles;chunk.visibleTriangles+=triangles}else chunk.culledTriangles+=triangles;
          const sourceLabel=categoryByMesh.get(object),label=sourceLabel==='proxy facades'&&group.userData.buildingLod==='full'?'full facade details':sourceLabel||'unclassified',row=totals.get(label)||{category:label,meshes:0,instances:0,visibleTriangles:0,culledTriangles:0};row.meshes++;row.instances+=object.isInstancedMesh?count:0;if(inFrustum)row.visibleTriangles+=triangles;else row.culledTriangles+=triangles;totals.set(label,row);
        });
        chunks.push(chunk);
      }
      const worldChunkRows=new Map();let worldBatchVisibleCount=0,worldBatchCulledCount=0,worldBatchSkippedCount=0,worldBatchHiddenCount=0,worldBatchEmptyCount=0,worldBatchMissingGeometryCount=0;
      for(const {mesh,category,chunkId} of worldFrustumMeshes){
        if(!mesh?.isMesh||!mesh.geometry?.attributes?.position){worldBatchSkippedCount++;worldBatchMissingGeometryCount++;continue}
        if(mesh.isInstancedMesh&&mesh.count===0){worldBatchSkippedCount++;worldBatchEmptyCount++;continue}
        let visible=true;for(let parent=mesh;parent&&parent!==scene;parent=parent.parent)if(!parent.visible){visible=false;break}if(!visible){worldBatchSkippedCount++;worldBatchHiddenCount++;continue}
        const geometry=mesh.geometry,instances=mesh.isInstancedMesh?mesh.count:0,triangles=((geometry.index?.count??geometry.attributes.position.count)/3)*(mesh.isInstancedMesh?mesh.count:1);let bounds=mesh.isInstancedMesh?mesh.boundingSphere:geometry.boundingSphere;
        if(!bounds){if(mesh.isInstancedMesh)mesh.computeBoundingSphere();else geometry.computeBoundingSphere();bounds=mesh.isInstancedMesh?mesh.boundingSphere:geometry.boundingSphere}
        const validBounds=Boolean(bounds&&Number.isFinite(bounds.radius)&&bounds.radius>=0&&Number.isFinite(bounds.center?.x)&&Number.isFinite(bounds.center?.y)&&Number.isFinite(bounds.center?.z));
        if(!validBounds)invalidBoundsCount++;
        let inFrustum=true;
        if(mesh.frustumCulled&&validBounds){inFrustum=frustum.intersectsSphere(bounds.clone().applyMatrix4(mesh.matrixWorld));if(!inFrustum)culledTriangleEstimate+=triangles}
        else if(!mesh.frustumCulled)uncullableMeshCount++;
        meshCount++;
        if(inFrustum){visibleTriangleEstimate+=triangles;worldBatchVisibleCount++}else worldBatchCulledCount++;
        const row=totals.get(category)||{category,meshes:0,instances:0,visibleTriangles:0,culledTriangles:0};row.meshes++;row.instances+=instances;if(inFrustum)row.visibleTriangles+=triangles;else row.culledTriangles+=triangles;totals.set(category,row);
        let chunk=worldChunkRows.get(chunkId);if(!chunk){chunk={id:`world:${chunkId}`,triangles:0,visibleTriangles:0,culledTriangles:0,meshes:0};worldChunkRows.set(chunkId,chunk)}
        chunk.meshes++;chunk.triangles+=triangles;if(inFrustum)chunk.visibleTriangles+=triangles;else chunk.culledTriangles+=triangles;
      }
      chunks.push(...worldChunkRows.values());
      const registeredWorldMeshes=new Set(worldFrustumMeshes.map(entry=>entry.mesh)),activeChunkRoots=new Set(activeTerrainChunks.values()),unregisteredWideInstancedMeshes=[];
      scene.traverse(object=>{
        if(!object.isInstancedMesh||registeredWorldMeshes.has(object)||object.count===0)return;
        let insideActiveChunk=false;for(let parent=object.parent;parent&&parent!==scene;parent=parent.parent)if(activeChunkRoots.has(parent)){insideActiveChunk=true;break}if(insideActiveChunk)return;
        if(!object.boundingSphere)object.computeBoundingSphere();const sphere=object.boundingSphere,radius=sphere?.radius;
        if(Number.isFinite(radius)&&radius>=125){
          const worldSphere=sphere.clone().applyMatrix4(object.matrixWorld),geometry=object.geometry;
          const parentPath=[];for(let parent=object.parent;parent&&parent!==scene;parent=parent.parent)parentPath.unshift(parent.name||parent.type);
          const materials=Array.isArray(object.material)?object.material:[object.material];
          unregisteredWideInstancedMeshes.push({
            name:object.name||object.type,
            parentPath,
            instances:object.count,
            radius:+radius.toFixed(1),
            worldBounds:{center:[+worldSphere.center.x.toFixed(1),+worldSphere.center.y.toFixed(1),+worldSphere.center.z.toFixed(1)],radius:+worldSphere.radius.toFixed(1)},
            geometry:{type:geometry?.type??null,vertices:geometry?.attributes?.position?.count??0,triangles:Math.round((geometry?.index?.count??geometry?.attributes?.position?.count??0)/3)},
            materialNames:materials.map(material=>material?.name||material?.type||'unknown'),
            frustumCulled:object.frustumCulled,
            userDataKeys:Object.keys(object.userData??{}),
          });
        }
      });
      return {renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles},activeChunkCount:activeTerrainChunks.size,worldBatchRegisteredCount:worldFrustumMeshes.length,worldBatchCount:worldBatchVisibleCount+worldBatchCulledCount,worldBatchVisibleCount,worldBatchCulledCount,worldBatchSkippedCount,worldBatchHiddenCount,worldBatchEmptyCount,worldBatchMissingGeometryCount,worldBatchCulledTriangles:Math.round([...worldChunkRows.values()].reduce((sum,row)=>sum+row.culledTriangles,0)),unregisteredWideInstancedMeshes:unregisteredWideInstancedMeshes.sort((a,b)=>b.radius-a.radius).slice(0,20),meshCount,visibleTriangleEstimate,culledTriangleEstimate,uncullableMeshCount,invalidBoundsCount,categories:[...totals.values()].sort((a,b)=>b.visibleTriangles-a.visibleTriangles).map(row=>({...row,visibleTriangles:Math.round(row.visibleTriangles),culledTriangles:Math.round(row.culledTriangles)})),heaviestChunks:chunks.sort((a,b)=>b.visibleTriangles-a.visibleTriangles).slice(0,12).map(row=>({...row,triangles:Math.round(row.triangles),visibleTriangles:Math.round(row.visibleTriangles),culledTriangles:Math.round(row.culledTriangles)}))};
    };
    if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.renderObjectStats=()=>{
  const rows=[];
  for(const root of scene.children){
    if(!root.visible)continue;
    let meshes=0,instances=0,triangles=0;
    root.traverse(object=>{
      if(!object.isMesh||!object.geometry?.attributes?.position)return;
      for(let parent=object;parent&&parent!==scene;parent=parent.parent)if(!parent.visible)return;
      const geometry=object.geometry,base=(geometry.index?.count??geometry.attributes.position.count)/3;
      const count=object.isInstancedMesh?object.count:1;
      meshes++;
      if(object.isInstancedMesh)instances+=object.count;
      triangles+=base*count;
    });
    if(meshes)rows.push({name:root.name||root.type,type:root.type,meshes,instances,triangles:Math.round(triangles),chunk:Boolean(root.userData?.worldCenter)});
  }
  return rows.sort((a,b)=>b.meshes-a.meshes).slice(0,40);
};if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.geometryAudit=()=>{const issues=[];scene.traverse(object=>{if(!object.isMesh)return;const geometry=object.geometry;if(!geometry){issues.push({name:object.name||object.type,issue:'missing geometry'});return}for(const [name,attribute]of Object.entries(geometry.attributes||{})){const array=attribute?.isInterleavedBufferAttribute?attribute.data?.array:attribute?.array;if(!array||typeof array.byteLength!=='number')issues.push({name:object.name||object.type,attribute:name,issue:'missing typed array'})}if(geometry.index&&(!geometry.index.array||typeof geometry.index.array.byteLength!=='number'))issues.push({name:object.name||object.type,attribute:'index',issue:'missing typed array'});if(object.isInstancedMesh&&(!object.instanceMatrix?.array||typeof object.instanceMatrix.array.byteLength!=='number'))issues.push({name:object.name||object.type,attribute:'instanceMatrix',issue:'missing typed array'})});return {count:issues.length,issues:issues.slice(0,80)}};if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.roadMeshAudit=()=>{const rows=[];scene.traverse(object=>{if(!object.isMesh||!object.name.startsWith('regional-'))return;const position=object.geometry?.attributes?.position?.array,match=/^regional-[^-]+-(\d+):(\d+)$/.exec(object.name);if(!position||!match)return;let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<position.length;i+=3){minX=Math.min(minX,position[i]);maxX=Math.max(maxX,position[i]);minZ=Math.min(minZ,position[i+2]);maxZ=Math.max(maxZ,position[i+2])}const column=Number(match[1]),row=Number(match[2]),worldMinX=WORLD_MANIFEST.legacyOrigin.worldX+minX-WORLD_MANIFEST.legacyOrigin.localX,worldMaxX=WORLD_MANIFEST.legacyOrigin.worldX+maxX-WORLD_MANIFEST.legacyOrigin.localX,worldMinZ=WORLD_MANIFEST.legacyOrigin.worldZ-(maxZ-WORLD_MANIFEST.legacyOrigin.localZ),worldMaxZ=WORLD_MANIFEST.legacyOrigin.worldZ-(minZ-WORLD_MANIFEST.legacyOrigin.localZ),tileMinX=WORLD_GRID.minX+column*WORLD_GRID.chunkSize,tileMaxX=tileMinX+WORLD_GRID.chunkSize,tileMinZ=WORLD_GRID.minZ+row*WORLD_GRID.chunkSize,tileMaxZ=tileMinZ+WORLD_GRID.chunkSize,excess=Math.max(tileMinX-worldMinX,worldMaxX-tileMaxX,tileMinZ-worldMinZ,worldMaxZ-tileMaxZ);rows.push({name:object.name,vertices:position.length/3,worldBounds:[+worldMinX.toFixed(1),+worldMinZ.toFixed(1),+worldMaxX.toFixed(1),+worldMaxZ.toFixed(1)],tileExcess:+excess.toFixed(1)})});return {meshCount:rows.length,oversized:rows.filter(item=>item.tileExcess>30).slice(0,40),largest:rows.sort((a,b)=>b.vertices-a.vertices).slice(0,12)}};let firstFrameRendered=false,firstFrameAtMs=0,lastUpdateMs=0,maxUpdateMs=0,lastSignalCullMs=0,maxSignalCullMs=0,lastTrafficBatchMs=0,maxTrafficBatchMs=0,lastSceneRenderMs=0,maxSceneRenderMs=0,lastRenderMs=0,lastFrameMs=0,maxFrameMs=0,lastCityTrafficSignalCullAt=-Infinity,frameTimingWindowStart=performance.now(),slowFrameSamples=[],lastRafTimestampMs=null;const frameTimeSamples=createFrameTimeSamples(),frameSampleMetadata=new Map();
function captureFrameSampleEnvironment(){
  const nav=typeof navigator==='undefined'?{}:navigator,canvas=renderer.domElement,viewport={cssWidth:window.innerWidth,cssHeight:window.innerHeight,devicePixelRatio:window.devicePixelRatio||1,drawingBufferWidth:canvas?.width??null,drawingBufferHeight:canvas?.height??null};
  let gpu={status:'unavailable',contextLost:null,vendor:null,renderer:null,unmaskedVendor:null,unmaskedRenderer:null,classification:'unknown'};
  try{
    const gl=renderer.getContext();
    if(gl&&typeof gl.getParameter==='function'){
      const contextLost=typeof gl.isContextLost==='function'?gl.isContextLost():false;
      if(contextLost)gpu={...gpu,status:'context-lost',contextLost:true};
      else{
        const readString=parameter=>{try{const value=gl.getParameter(parameter);return typeof value==='string'&&value.length?value:null}catch{return null}};
        const vendor=readString(gl.VENDOR),rendererString=readString(gl.RENDERER);
        let extension=null;try{extension=gl.getExtension?.('WEBGL_debug_renderer_info')??null}catch{}
        const unmaskedVendor=extension?readString(extension.UNMASKED_VENDOR_WEBGL):null,unmaskedRenderer=extension?readString(extension.UNMASKED_RENDERER_WEBGL):null;
        const description=`${unmaskedRenderer??''} ${rendererString??''}`.toLowerCase();
        const classification=/swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render driver|\bwarp\b/.test(description)?'software':'unknown';
        gpu={status:vendor||rendererString||unmaskedVendor||unmaskedRenderer?'available':'unavailable',contextLost:false,vendor,renderer:rendererString,unmaskedVendor,unmaskedRenderer,classification};
      }
    }
  }catch{}
  return {navigator:{userAgent:nav.userAgent??null,platform:nav.platform??null,hardwareConcurrency:Number.isFinite(nav.hardwareConcurrency)?nav.hardwareConcurrency:null,deviceMemoryGb:Number.isFinite(nav.deviceMemory)?nav.deviceMemory:null},gpu,quality:qualityMode,pixelRatio:renderer.getPixelRatio(),viewport,renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??null,shadowsEnabled:renderer.shadowMap.enabled},streaming:{activeChunks:activeTerrainChunks.size,pendingChunks:pendingTerrainChunkKeys.length+pendingTerrainChunks.size,incrementalQueueDepth:regionalChunkBuildQueue.size}}
}
function frameSampleWithEnvironment(sample){return sample?{...sample,environment:frameSampleMetadata.get(sample.name)??captureFrameSampleEnvironment()}:null}
function frameSampleSnapshot(){const snapshot=frameTimeSamples.snapshot();return {...snapshot,environment:captureFrameSampleEnvironment(),windows:Object.fromEntries(Object.entries(snapshot.windows).map(([name,sample])=>[name,frameSampleWithEnvironment(sample)]))}}
if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.frameTimings=()=>({updateMs:+lastUpdateMs.toFixed(2),maxUpdateMs:+maxUpdateMs.toFixed(2),signalCullMs:+lastSignalCullMs.toFixed(2),maxSignalCullMs:+maxSignalCullMs.toFixed(2),trafficBatchMs:+lastTrafficBatchMs.toFixed(2),maxTrafficBatchMs:+maxTrafficBatchMs.toFixed(2),sceneRenderMs:+lastSceneRenderMs.toFixed(2),maxSceneRenderMs:+maxSceneRenderMs.toFixed(2),renderMs:+lastRenderMs.toFixed(2),frameWorkMs:+lastFrameMs.toFixed(2),maxFrameWorkMs:+maxFrameMs.toFixed(2),sampleDurationMs:+(performance.now()-frameTimingWindowStart).toFixed(1),slowFrameSamples:slowFrameSamples.slice()});
if(window.__VIBE_DEBUG__){window.__VIBE_DEBUG__.startFrameSample=name=>{const started=frameTimeSamples.start(name);if(started)frameSampleMetadata.set(name.trim(),captureFrameSampleEnvironment());return started};window.__VIBE_DEBUG__.endFrameSample=()=>frameSampleWithEnvironment(frameTimeSamples.end());window.__VIBE_DEBUG__.resetFrameSamples=name=>{const reset=frameTimeSamples.reset(name);if(reset){if(name===undefined)frameSampleMetadata.clear();else{const normalized=name.trim();if(frameTimeSamples.snapshot(normalized)?.active)frameSampleMetadata.set(normalized,captureFrameSampleEnvironment());else frameSampleMetadata.delete(normalized)}}return reset};window.__VIBE_DEBUG__.frameSampleSnapshot=frameSampleSnapshot}
if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.rendererPrecommitStats=()=>({lastMs:+lastRendererPrecommitWarmupMs.toFixed(2),maxMs:+maxRendererPrecommitWarmupMs.toFixed(2),total:totalRendererPrecommitWarmups,lastProgramDelta:lastRendererPrecommitProgramDelta,totalProgramDelta:totalRendererPrecommitProgramDelta,failures:lastRendererPrecommitFailures});
let initialRendererWarmupMs=0,initialRendererWarmupProgramCount=0,initialRendererWarmupFailures=0;
if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.rendererStartupWarmupStats=()=>({warmupMs:+initialRendererWarmupMs.toFixed(2),programCount:initialRendererWarmupProgramCount,failures:initialRendererWarmupFailures});
const fixedStepClock=createFixedStepClock();let elapsed=0;
if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.fixedStepStats=()=>({...fixedStepClock.state,stepSeconds:FIXED_SIMULATION_STEP_SECONDS});if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.resetFrameTimingProbe=()=>{lastUpdateMs=maxUpdateMs=lastSignalCullMs=maxSignalCullMs=lastTrafficBatchMs=maxTrafficBatchMs=lastSceneRenderMs=maxSceneRenderMs=lastRenderMs=lastFrameMs=maxFrameMs=0;slowFrameSamples.length=0;frameTimingWindowStart=performance.now();return true;}
function animate(rafTimestampMs){
  animationFrameId+=1;requestAnimationFrame(animate);
  const frameStart=performance.now();let rafIntervalMs=null;if(Number.isFinite(rafTimestampMs)){if(Number.isFinite(lastRafTimestampMs))rafIntervalMs=Math.max(0,rafTimestampMs-lastRafTimestampMs);lastRafTimestampMs=rafTimestampMs}else lastRafTimestampMs=frameStart;const frameDelta=clock.getDelta();
  if(!paused){
    const framePlan=fixedStepClock.advance(frameDelta);elapsed=framePlan.simulationTimeSeconds;
    if(treeMaterial.userData.windShader)treeMaterial.userData.windShader.uniforms.uWindTime.value=currentSettings.reduceMotion?0:elapsed;
    const updateStart=performance.now();
    for(let stepIndex=0;stepIndex<framePlan.steps;stepIndex++){
      const stepTime=elapsed-(framePlan.steps-stepIndex-1)*FIXED_SIMULATION_STEP_SECONDS;
      update(FIXED_SIMULATION_STEP_SECONDS,stepTime,stepIndex===framePlan.steps-1);
    }
    lastUpdateMs=performance.now()-updateStart;maxUpdateMs=Math.max(maxUpdateMs,lastUpdateMs);
    updateTouchControls();vehicleAudio.update({inCar,inPlane,inBoat,carSpeed,planeSpeed,boatSpeed});
    if(elapsed-lastSaveAt>=12){saveProgress();lastSaveAt=elapsed}
  }else fixedStepClock.resetAccumulator();
  const signalCullStart=performance.now();
  if(signalCullStart-lastCityTrafficSignalCullAt>=150){refreshVisibleCityTrafficSignals();lastCityTrafficSignalCullAt=signalCullStart}
  lastSignalCullMs=performance.now()-signalCullStart;maxSignalCullMs=Math.max(maxSignalCullMs,lastSignalCullMs);
  const renderStart=performance.now(),trafficBatchStart=renderStart;
  window.__trafficBatchStats=trafficInstanceBatches.update(movingTrafficVehicles);
  lastTrafficBatchMs=performance.now()-trafficBatchStart;maxTrafficBatchMs=Math.max(maxTrafficBatchMs,lastTrafficBatchMs);
  const sceneRenderStart=performance.now(),programCountBeforeRender=window.__VIBE_DEBUG__?(renderer.info.programs?.length??0):0;renderer.render(scene,camera);if(pendingPrint)developPhoto();
  const programCountAfterRender=window.__VIBE_DEBUG__?(renderer.info.programs?.length??0):0;
  lastSceneRenderMs=performance.now()-sceneRenderStart;maxSceneRenderMs=Math.max(maxSceneRenderMs,lastSceneRenderMs);
  if(!firstFrameRendered){firstFrameRendered=true;firstFrameAtMs=performance.now()}
  lastRenderMs=performance.now()-renderStart;lastFrameMs=performance.now()-frameStart;
  maxFrameMs=Math.max(maxFrameMs,lastFrameMs);lastMeasuredFrameWorkMs=lastFrameMs;if(rafIntervalMs!==null)frameTimeSamples.record({rafIntervalMs,cpuWorkMs:lastFrameMs});if(lastFrameMs>=50){slowFrameSamples.push({atMs:+(performance.now()-frameTimingWindowStart).toFixed(1),frameWorkMs:+lastFrameMs.toFixed(2),updateMs:+lastUpdateMs.toFixed(2),signalCullMs:+lastSignalCullMs.toFixed(2),trafficBatchMs:+lastTrafficBatchMs.toFixed(2),sceneRenderMs:+lastSceneRenderMs.toFixed(2),programsBeforeRender:programCountBeforeRender,programsAfterRender:programCountAfterRender,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,activeChunks:activeTerrainChunks.size,pendingChunks:pendingTerrainChunkKeys.length+pendingTerrainChunks.size,incrementalQueueDepth:regionalChunkBuildQueue.size,lastIncrementalBatchMs:+lastIncrementalBuildBatchMs.toFixed(2),lastIncrementalItems:lastIncrementalBuildItems,chunkBuildsThisFrame:lastChunkBuildsPerFrame,lodTransitionsThisFrame:lastChunkLodTransitionsPerFrame});if(slowFrameSamples.length>100)slowFrameSamples.shift()}
}
const initialRendererWarmupStartedAt=performance.now(),initialRendererProgramsBefore=renderer.info.programs?.length??0;
function startAnimationAfterInitialRendererWarmup(){
  initialRendererWarmupMs=performance.now()-initialRendererWarmupStartedAt;
  initialRendererWarmupProgramCount=(renderer.info.programs?.length??0)-initialRendererProgramsBefore;
  animate();
}
try{
  renderer.compileAsync(scene,camera).then(startAnimationAfterInitialRendererWarmup,()=>{initialRendererWarmupFailures+=1;startAnimationAfterInitialRendererWarmup()});
}catch{
  initialRendererWarmupFailures+=1;startAnimationAfterInitialRendererWarmup();
}
    if(window.__VIBE_DEBUG__){window.__VIBE_DEBUG__.farmDetailAudit=()=>({plannedFields:farmFieldPlan.length,plannedOrchardTrees:farmOrchardTrees.length,activeChunks:Array.from(activeTerrainChunks.values(),group=>({chunk:group.userData.chunkColumn+':'+group.userData.chunkRow,fields:group.userData.farmFieldCount||0,cropRows:group.userData.farmCropRows||0,cropSegments:group.userData.farmCropSegments||0,hedges:group.userData.farmHedgeCount||0,pasturePlants:group.userData.farmPasturePlantCount||0,rowMeshes:(group.userData.farmRowMeshes||[]).map(mesh=>({visible:mesh.visible,triangles:mesh.geometry.index?.count/3||0})),hedgeMeshes:(group.userData.farmHedgeMeshes||[]).map(mesh=>({visible:mesh.visible,instances:mesh.count})),grassMeshes:(group.userData.farmGrassMeshes||[]).map(mesh=>({visible:mesh.visible,instances:mesh.count})),fenceMeshes:(group.userData.farmFenceMeshes||[]).map(mesh=>({visible:mesh.visible,instances:mesh.count}))})).filter(chunk=>chunk.fields>0)});window.__VIBE_DEBUG__.readiness=()=>({firstFrameRendered,firstFrameAtMs,urbanBlockLayoutReady,urbanBlockLayoutWorkerResponseMs:+urbanBlockLayoutWorkerResponseMs.toFixed(1),urbanBlockLayoutWorkerPlanning:urbanBlockLayoutWorkerMetrics,urbanBlockLayoutInstalledAtMs:+urbanBlockLayoutInstalledAtMs.toFixed(1),urbanBlockLayoutInstallMs:+urbanBlockLayoutInstallMs.toFixed(1),urbanBlockLayoutInstallWorkMs:+urbanBlockLayoutInstallWorkMs.toFixed(1),urbanBlockLayoutMaxSliceMs:+urbanBlockLayoutMaxSliceMs.toFixed(1),urbanBlockLayoutYieldCount,flowerClustersReady:flowerPopulationReady,activeChunkCount:activeTerrainChunks.size})}
    async function installGroundCoverStage(kind,byChunk,{count,filteredCount,generationMs}={}){
      const isShrub=kind==='shrubs',target=isShrub?shrubsByChunk:flowersByChunk;
      target.clear();
      for(const [chunk,entries] of Object.entries(byChunk||{}))target.set(chunk,entries);
      if(isShrub)shrubPopulationReady=true;else flowerPopulationReady=true;
      if(window.__VIBE_DEBUG__){
        window.__VIBE_DEBUG__[isShrub?'shrubGenerationMs':'flowerGenerationMs']=generationMs;
        window.__VIBE_DEBUG__.groundCoverWorkerStatus={...(window.__VIBE_DEBUG__.groundCoverWorkerStatus||{}),[kind]:'ready',[kind+'Count']:count,[kind+'Filtered']:filteredCount};
      }
      let updated=0;
      for(const group of activeTerrainChunks.values()){
        queueRegionalPlantBuild(group,isShrub?'shrub':'flower');
        if(++updated%2===0)await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    }
    async function generateGroundCoverFallback(){
      try{
        if(!shrubPopulationReady){
          const startedAt=performance.now(),entries=await generateGroundCoverAsync(WORLD_MANIFEST.seed^0x51a7,60000,'shrub',10,5,{attemptsPerSlice:1024}),packed=packGroundCoverByChunk(entries,entryPathMask,.8);
          await installGroundCoverStage('shrubs',Object.fromEntries(packed.buckets),{count:packed.count,filteredCount:packed.filteredCount,generationMs:+(performance.now()-startedAt).toFixed(1)});
        }
        if(!flowerPopulationReady){
          const startedAt=performance.now(),entries=await generateFlowerClustersAsync({attemptsPerSlice:1024}),packed=packGroundCoverByChunk(entries,entryPathMask,.5);
          await installGroundCoverStage('flowers',Object.fromEntries(packed.buckets),{count:packed.count,filteredCount:packed.filteredCount,generationMs:+(performance.now()-startedAt).toFixed(1)});
        }
        if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.groundCoverWorkerStatus={...(window.__VIBE_DEBUG__.groundCoverWorkerStatus||{}),state:'main-thread-fallback'};
      }catch(error){console.error('Deferred ground-cover generation failed',error)}
    }
    function startGroundCoverWorker(){
      if(typeof Worker==='undefined'){void generateGroundCoverFallback();return}
      let worker,complete=false;
      const fallback=error=>{
        if(complete)return;
        complete=true;worker?.terminate();
        console.error('Ground-cover worker failed; using cooperative fallback',error);
        if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.groundCoverWorkerStatus={state:'main-thread-fallback'};
        void generateGroundCoverFallback();
      };
      try{
        worker=new Worker(new URL('./world/ground-cover-worker.mjs',import.meta.url),{type:'module'});
        if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.groundCoverWorkerStatus={state:'running'};
        worker.onmessage=event=>{
          const message=event.data||{};
          if(message.type==='ground-cover-error'){fallback(new Error(message.message||'worker generation failed'));return}
          if(message.type==='shrubs-ready')void installGroundCoverStage('shrubs',message.byChunk,message);
          else if(message.type==='flowers-ready')void installGroundCoverStage('flowers',message.byChunk,message);
          else if(message.type==='ground-cover-done'){
            complete=true;worker.terminate();
            if(window.__VIBE_DEBUG__)window.__VIBE_DEBUG__.groundCoverWorkerStatus={...(window.__VIBE_DEBUG__.groundCoverWorkerStatus||{}),state:'complete'};
          }
        };
        worker.onerror=event=>fallback(event.message||new Error('worker script failed'));
        worker.postMessage({type:'generate-ground-cover',seed:WORLD_MANIFEST.seed});
      }catch(error){fallback(error)}
    }
    requestAnimationFrame(()=>setTimeout(startGroundCoverWorker,0));
    addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
