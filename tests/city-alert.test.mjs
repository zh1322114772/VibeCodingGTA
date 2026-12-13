import { responsePlan } from '../src/systems/response-plan.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCityAlert } from '../src/systems/city-alert.mjs';
import { createLocalTrafficGraph, createLocalTrafficState, advanceLocalTraffic } from '../src/world/local-traffic.mjs';

test('responders search the last sighting and release after safe time', () => {
  const alert = createCityAlert();
  const point = { x: 1, z: 2 };
  alert.tick(1, point);
  assert.equal(alert.level, 0);
  for (let i = 0; i < 7; i++) alert.report(point);
  assert.equal(alert.level, 5);
  assert.equal(alert.phase, 'investigate');
  alert.tick(1, point);
  assert.equal(alert.phase, 'pursuit');
  point.x = 99;
  alert.tick(14, null);
  assert.equal(alert.phase, 'search');
  assert.equal(alert.target.x, 1);
  alert.tick(1, point);
  alert.tick(15, null);
  assert.equal(alert.level, 4);
  alert.tick(60, null);
  assert.equal(alert.phase, 'clear');
  assert.equal(alert.target, null);
});

test('a responder chooses the legal branch toward the sighting', () => {
  const graph = createLocalTrafficGraph([
    { id: 'through', points: [[-40,0],[0,0],[40,0]] },
    { id: 'branch', points: [[0,0],[0,40]] },
  ]);
  const route = createLocalTrafficState(graph.segments[0], 1, 0);
  route.responsePlan = responsePlan(graph.segments, { x: 0, z: 45 });
  advanceLocalTraffic(route, 1);
  assert.equal(route.segment.roadId, 'branch');
  assert.equal(route.distance, 1);
});


test('a dispatched unit follows the connected detour instead of a closer dead end',()=>{
  const {segments}=createLocalTrafficGraph([
    {id:'start',points:[[-100,0],[0,0]]},
    {id:'dead',points:[[0,0],[20,0]]},
    {id:'detour',points:[[0,0],[0,30],[50,30],[50,0]]},
  ]);
  const route=createLocalTrafficState(segments[0],.95,0);
  route.responsePlan=responsePlan(segments,{x:50,z:0});
  advanceLocalTraffic(route,6);
  assert.equal(route.segment.roadId,'detour');
  advanceLocalTraffic(route,108);
  assert.equal(route.to.x,50);
  assert.equal(route.to.z,0);
});

test('patrol sites respect one-way circulation and remote incidents produce no sites',()=>{
  const {segments}=createLocalTrafficGraph([
    {id:'ring',roundaboutId:'ring',roundaboutDirection:1,points:[[0,0],[200,0],[200,200],[0,200],[0,0]]},
    {id:'entry',points:[[0,-200],[0,0]]},
  ]);
  const plan=responsePlan(segments,{x:40,z:0});
  assert.ok(plan.sites.some(site=>site.route.segment.roadId==='entry'));
  for(const {route,range} of plan.sites){
    assert.equal(route.from,route.segment.a);
    route.responsePlan=plan;
    advanceLocalTraffic(route,range);
    assert.equal(route.segment,segments[0]);
    assert.equal(route.distance,40);
  }
  assert.equal(responsePlan(segments,{x:900,z:900}).sites.length,0);
});

test('dispatch distinguishes the overpass from its underpass and joins at landings',()=>{
  const {segments}=createLocalTrafficGraph([
    {id:'deck',bridge:true,points:[[-100,0],[100,0]]},
    {id:'approach',points:[[-300,0],[-100,0]]},
    {id:'street',points:[[0,-200],[0,200]]},
  ]);
  const ground=responsePlan(segments,{x:0,z:0});
  assert.ok(ground.sites.length);
  assert.ok(ground.sites.every(s=>s.route.segment.roadId==='street'));
  const upper=responsePlan(segments,{x:0,z:0,bridgeEdgeId:'deck'});
  assert.ok(upper.sites.every(s=>s.route.segment.roadId!=='street'));
  const site=upper.sites.find(s=>s.route.segment.roadId==='approach');
  site.route.responsePlan=upper;
  advanceLocalTraffic(site.route,site.range);
  assert.equal(site.route.segment.roadId,'deck');
  assert.equal(site.route.distance,100);
});

test('search countdown disappears on reacquisition and resets per star',()=>{
  const alert=createCityAlert(), point={x:0,z:0};
  alert.report(point); alert.report(point);
  alert.tick(6,null);
  assert.equal(alert.secondsToDecay,9);
  alert.tick(1,point);
  assert.equal(alert.secondsToDecay,null);
  alert.tick(16,null);
  assert.equal(alert.secondsToDecay,14);
  alert.tick(14,null);
  assert.equal(alert.secondsToDecay,null);
});
