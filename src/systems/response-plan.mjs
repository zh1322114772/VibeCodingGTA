import { legalTrafficExits, createLocalTrafficState } from '../world/local-traffic.mjs';

// Search backwards from the reported position. A directed arrival matters
// because the same junction has different legal exits on the ring and its arms.
export function responsePlan(segments, target, maxDistance = 650) {
  const arrivals = new Map(), queue = [];
  const get = (edge, to) => arrivals.get(to)?.get(edge);
  function offer(edge, to, cost, next) {
    if (cost > maxDistance || (get(edge,to)?.cost ?? Infinity) <= cost) return;
    if (!arrivals.has(to)) arrivals.set(to,new Map());
    const entry = {edge,to,cost,next};
    arrivals.get(to).set(edge,entry);
    queue.push(entry);
  }
  let nearest = Infinity, goal, station;
  for (const edge of segments) {
    // A report under an overpass belongs to the surface street, even if
    // the deck centerline is closer in plan view.
    if (target.bridgeEdgeId ? edge.roadId !== target.bridgeEdgeId : edge.bridge) continue;
    const {a,b,length} = edge;
    const dx=(b.x-a.x)/length, dz=(b.z-a.z)/length;
    const along=Math.max(0,Math.min(length,(target.x-a.x)*dx+(target.z-a.z)*dz));
    const gap=Math.hypot(target.x-a.x-along*dx,target.z-a.z-along*dz);
    if (gap < nearest) { nearest=gap; goal=edge; station=along; }
  }
  const sites=[];
  function approach(edge, from, cost) {
    if (edge.roundaboutId && (edge.roundaboutDirection>0 ? edge.a : edge.b)!==from) return;
    const to=edge.a===from?edge.b:edge.a;
    for (const range of [70,90,115,140]) {
      const distance=cost-range;
      if (distance<5 || distance>edge.length-5) continue;
      const route=createLocalTrafficState(edge,0,0);
      Object.assign(route,{from,to,distance});
      sites.push({route,range});
    }
    for (const incoming of from.edges) {
      if (incoming.roundaboutId && (incoming.roundaboutDirection>0?incoming.b:incoming.a)!==from) continue;
      if (legalTrafficExits(incoming,from).includes(edge)) offer(incoming,from,cost,edge);
    }
  }
  if (goal && nearest<150) {
    approach(goal,goal.a,station);
    approach(goal,goal.b,goal.length-station);
    while (queue.length) {
      queue.sort((a,b)=>b.cost-a.cost);
      const entry=queue.pop(), {edge,to,cost}=entry;
      if (entry!==get(edge,to)) continue;
      approach(edge,edge.a===to?edge.b:edge.a,cost+edge.length);
    }
  }
  sites.sort((a,b)=>a.range-b.range);
  return {target,sites,next:(edge,to)=>get(edge,to)?.next};
}
