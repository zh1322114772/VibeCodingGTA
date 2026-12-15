import { advanceLocalTraffic, sampleLocalTrafficPose, shouldYieldAtJunction } from './local-traffic.mjs';
import { shouldStopForTrafficSignal } from './intersection-controls.mjs';
import { chooseClearExit, planLane } from './traffic-lanes.mjs';

const CELL = 48;

export function checkSignal(car,light,signalOffset,time){
  const route=car.route,offset=light?signalOffset(route):7;
  const stop=Boolean(light && route.segment.length-route.distance>=offset-.5 &&
    shouldStopForTrafficSignal(light,route,time,{
      stopDistance:offset+Math.max(12,car.currentSpeed**2/12+1),
      yellowCommitDistance:offset+car.currentSpeed**2/16,
    }));
  car.signalStopOffset=stop?offset:7;
  return stop;
}

export function planTrafficSpeed(car,{peers,routes,walkers},crossings,player,dt){
  car.blockedExit=chooseClearExit(car.route,peers);
  car.yieldingAtJunction=shouldYieldAtJunction(car.route,routes);
  planLane(car,peers,player,walkers);
  return trafficPace(car,peers,crossings,player,walkers,dt);
}

// The current heading alone cannot predict an oncoming car turning across
// the player's lane. Preview the deterministic exit without consuming turns
// or advancing stateful response plans. Route Z is reflected in local space.
function turnConflict(car, player, dx, dz) {
  const route=car.route, remaining=route.segment.length-route.distance;
  if (remaining>18 || route.responsePlan || !route.to?.edges || route.to.edges.length<3) return false;
  const future={...route}, here=sampleLocalTrafficPose(route);
  for(let step=1;step<=4;step++) {
    advanceLocalTraffic(future,step===1 ? remaining+2 : 2);
    const pose=sampleLocalTrafficPose(future);
    const x=pose.x-here.x-dx, z=here.z-pose.z-dz;
    const time=(x*player.vx+z*player.vz)/(player.speed**2);
    if (time<=0 || time>2 || Math.abs(x*player.vz-z*player.vx)>player.speed*(player.halfWidth+1.3)) continue;
    const arrival=(remaining+step*2)/Math.max(car.currentSpeed,Math.min(8,car.speed));
    if (arrival>=time-.65 && arrival<=time+1.25) return true;
  }
  return false;
}
const key = (x, z) => x * 65536 + z;

// Reuse buckets and query buffers across fixed steps. All cars decide before any advance.
export function createTrafficNeighborhood() {
  const cells = new Map(), pool = [], peers = [], routes = [];
  const walkers = [], result = { peers, routes, walkers };
  function add(item, { x, z }) {
    const id = key(Math.floor(x / CELL), Math.floor(z / CELL));
    if (!cells.has(id)) cells.set(id, pool.pop() ?? []);
    cells.get(id).push(item);
  }
  return {
    rebuild(vehicles, pedestrians = []) {
      for (const bucket of cells.values()) {
        bucket.length = 0;
        pool.push(bucket);
      }
      cells.clear();
      for (const car of vehicles) add(car,car.g.position);
      for (const npc of pedestrians) add(npc,npc.p.group.position);
    },
    query({ x, z }) {
      peers.length = routes.length = walkers.length = 0;
      const col = Math.floor(x / CELL), row = Math.floor(z / CELL);
      for (let i = col - 1; i <= col + 1; i++) for (let j = row - 1; j <= row + 1; j++) {
        const bucket = cells.get(key(i, j));
        if (!bucket) continue;
        for (const car of bucket) {
          if (car.p) { walkers.push(car); continue; }
          peers.push(car);
          if (!car.stoppingAtSignal) routes.push(car.route);
        }
      }
      return result;
    },
  };
}

export function trafficPace(car, peers, crossings, player, walkers, dt) {
  const p = car.g.position, route=car.route;
  const yaw = route.lane ? Math.atan2(route.from.x-route.to.x,route.to.z-route.from.z) : car.g.rotation.y;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const cruise = Math.min(car.speed, car.route.segment.speedLimitKph * .2);
  let limit = cruise, reason = null;
  function constrain(gap, type, leadSpeed = 0) {
    const free = Math.max(0, gap);
    const safe = Math.min(Math.sqrt(12 * free + leadSpeed ** 2), free * 1.25 + leadSpeed);
    if (safe < limit) { limit = safe; reason = type; }
  }
  if(car.mergeLimit!=null)constrain(car.mergeLimit,'merge');
  if(car.blockedExit)constrain(route.segment.length-route.distance-7,'congestion');
  if (car.stoppingAtSignal || car.yieldingAtJunction) {
    const offset=car.stoppingAtSignal ? (car.signalStopOffset ?? 7) : 11;
    constrain(car.route.segment.length - car.route.distance - Math.min(offset,car.route.segment.length), car.stoppingAtSignal ? 'control' : 'junction');
  }
  for (const other of peers) {
    if (other === car) continue;
    const q = other.g.position, dx = q.x - p.x, dz = q.z - p.z;
    const ahead = dx * fx + dz * fz;
    if (ahead <= 0 || ahead > CELL || Math.abs(dx * fz - dz * fx) >= 2.2 || Math.abs(q.y - p.y) > 3) continue;
    const direction = Math.cos(other.g.rotation.y - yaw);
    if (direction < .55) continue;
    constrain(ahead - 6.2, 'queue', other.currentSpeed * direction);
  }
  for (const w of crossings) {
    if (!w.moving || Math.abs(fx * w.dx + fz * w.dz) > .4) continue;
    const dx = w.x - p.x, dz = w.z - p.z, ahead = dx * fx + dz * fz;
    if (ahead > 0 && Math.abs(dx * fz - dz * fx) < w.span / 2) constrain(ahead - 4.8, 'crosswalk');
  }
  function obstacle(q, width, clearance, type) {
    const dx = q.x - p.x, dz = q.z - p.z, ahead = dx * fx + dz * fz;
    if (ahead > 0 && ahead < CELL && Math.abs(dx * fz - dz * fx) < width && Math.abs(q.y - p.y) < 3)
      constrain(ahead - clearance, type);
  }
  if (player) {
    obstacle(player, 2.4, 6, 'player');
    // Project an approaching driver's path onto this lane. Brake before
    // entering their swept width if both cars would reach it together.
    // Keep ordinary following and the final contact guard independent.
    const dx=player.x-p.x, dz=player.z-p.z;
    if (player.speed>1 && Math.abs(player.y-p.y)<3 && Math.abs(dx)<CELL && Math.abs(dz)<CELL) {
      if (turnConflict(car,player,dx,dz)) constrain(car.route.segment.length-car.route.distance-4,'player-turn');
      const lateral=dx*fz-dz*fx, across=player.vx*fz-player.vz*fx;
      if (lateral*across<0 && Math.abs(across)>.4*player.speed) {
        const time=-lateral/across;
        const parallel=player.vx*fx+player.vz*fz;
        const station=dx*fx+dz*fz+parallel*time;
        const clearance=2.5+(player.halfWidth*player.speed+1.2*Math.abs(parallel))/Math.abs(across);
        if (time<1.8 && station>0 && station<car.currentSpeed*time+clearance+2
            && station>car.currentSpeed*time-clearance) {
          constrain(station-clearance,'player-crossing');
        }
      }
    }
  }
  for (const npc of walkers) obstacle(npc.p.group.position, 1.6, 4, 'pedestrian');
  car.waitReason = reason;
  car.braking = limit < car.currentSpeed - .01 || limit < .1;
  return Math.max(car.currentSpeed - 12 * dt, Math.min(limit, car.currentSpeed + 3 * dt));
}

// Crosswalks are painted 14 m from a node. Stop the front bumper before
// the bar 2.1 m farther out. Cars already beyond it clear the junction.
export function createSignalStopOffsets(sites) {
  const byRoad = new Map(), offsets = new WeakMap();
  for (const site of sites) {
    if (!byRoad.has(site.roadId)) byRoad.set(site.roadId, []);
    byRoad.get(site.roadId).push(site);
  }
  return ({segment, to, from}) => {
    let endpoint = offsets.get(segment);
    if (!endpoint) { endpoint = new WeakMap(); offsets.set(segment,endpoint); }
    if (!endpoint.has(to)) {
      const dx=(from.x-to.x)/segment.length, dz=(from.z-to.z)/segment.length;
      const marked = byRoad.get(segment.roadId)?.some(site=>{
        const x=site.x-to.x, z=site.z-to.z;
        return Math.abs(x*dx+z*dz-14)<1 && Math.abs(x*dz-z*dx)<2;
      });
      const unmarked=to.edges?.length>=3 ? Math.min(11,segment.length*.5) : 7;
      endpoint.set(to,marked && segment.length >= 19 ? 18.8 : unmarked);
    }
    return endpoint.get(to);
  };
}
