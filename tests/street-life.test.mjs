import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {markets,marketCast,marketEvent,marketKey,roles,findClearing} from '../src/systems/street-life.mjs';
import {cleanActivityRecords,recordFinish,activitySummary} from '../src/systems/activity-records.mjs';
import {createMarkets} from '../src/world/market-scenes.mjs';
import {createWoodlandLife,grazePose} from '../src/world/woodland-life.mjs';
import {REGIONS} from '../src/world/manifest.mjs';
import {blocksWalking} from '../src/world/building-collision.mjs';
import {DialogueSystem} from '../src/systems/dialogue.js';

test('only nearby visible event actors change the interaction label',()=>{
  const p=person(),prompt={lastChild:{},style:{}};
  const npc={p,favour:true};
  const dialogue=new DialogueSystem({player:new THREE.Group(),prompt,npcs:[npc]});
  dialogue.update();
  assert.match(prompt.lastChild.textContent,/MARKET FAVOUR/);
  npc.favour=false;
  dialogue.update();
  assert.match(prompt.lastChild.textContent,/TALK/);
  p.group.visible=false;
  dialogue.update();
  assert.equal(dialogue.nearest,null);
  assert.equal(prompt.style.display,'none');
});

test('weather changes casual dialogue without advancing or obscuring a favour',()=>{
  const event=marketEvent(0);
  const lines=[{}, {rain:true}, {night:true}].map(state=>event.talk('vendor',state).line);
  assert.equal(new Set(lines).size,3);
  assert.equal(event.step,0);
  assert.match(event.talk('drummer',{rain:true}).line,/shakers/);
  assert.equal(event.step,1);
});

test('each region has a distinct cast and a first completion that survives a save',()=>{
  const records={},names=new Set();
  for(const [i,region] of REGIONS.entries()){
    const key=marketKey(region.id),quest=marketEvent(i);
    for(const {name} of marketCast(i))names.add(name);
    for(let step=0;step<3;step++){
      const other=roles.find(r=>r!==quest.target);
      assert.equal(quest.talk(other).reward,0);
      assert.equal(quest.step,step);
      const result=quest.talk(quest.target);
      assert.equal(result.reward,step===2?45:0);
    }
    assert.equal(quest.target,null);
    recordFinish(records,{kind:key});
    const restored=marketEvent(i,!!cleanActivityRecords(records)[key]);
    for(const role of roles)assert.equal(restored.talk(role).reward,0);
  }
  assert.equal(markets.length,14);
  assert.equal(names.size,70);
  assert.match(activitySummary(cleanActivityRecords(records)),/14\/14 market favours/);
});

function person(){
  return {group:new THREE.Group(),legs:[new THREE.Group(),new THREE.Group()],arms:[new THREE.Group(),new THREE.Group()]};
}
test('one cast moves between sites, preserves progress and deactivates indoors',()=>{
  const bounds=[],payouts=[];
  const life=createMarkets({scene:new THREE.Scene(),person,clear:()=>true,height:(x,z)=>x*.15,
    addBound:b=>bounds.push(b),records:{},pay:(...args)=>payouts.push(args),audio:{}});
  assert.equal(life.sites.length,14);
  assert.equal(new Set(life.sites.map(s=>s.key)).size,14);
  assert.equal(bounds.length,42);
  assert.ok(life.sites.every(s=>s.yaw===Math.PI/2));
  for(const b of bounds){
    assert.equal(blocksWalking(b,b.x,b.z,.48),true);
    assert.equal(blocksWalking(b,b.x+1,b.z,.48),false);
  }
  const visit=(site,inside=false)=>life.update(new THREE.Vector3(site.x,0,site.z),4,false,inside);
  const first=life.sites[0];
  visit(first);
  assert.equal(life.probe()[0].cast.length,5);
  life.talk(life.actors[0]);
  visit(life.sites[1]);
  assert.equal(life.probe()[0].cast.length,0);
  visit(first);
  assert.equal(first.event.target,'vendor');
  life.talk(life.actors[1]);
  life.talk(life.actors[0]);
  life.talk(life.actors[0]);
  assert.deepEqual(payouts,[[first.key,45]]);
  visit(first,true);
  assert.ok(life.actors.every(a=>!a.p.group.visible));
});

test('clearing search is bounded and never accepts a blocked position',()=>{
  assert.equal(findClearing({x:0,z:0},()=>false),null);
  const search=()=>findClearing({x:5,z:7},(x,z)=>x>26 && z>29,4);
  assert.deepEqual(search(),search());
  assert.ok(search().x>26);
});

test('woodland motion stays inside its clearing, responds to proximity and honours reduced motion',()=>{
  for(let i=0;i<600;i++)for(const side of [-1,1]){
    const {x,z}=grazePose(i/30,side);
    assert.ok(Math.hypot(x,z)+.6<3.45);
  }
  const scene=new THREE.Scene();
  const life=createWoodlandLife({scene,clear:()=>true,height:()=>0});
  const p=life.probe().glades[0];
  life.update(p,1/60,0,false,0,false,false);
  const snapshot=life.probe();
  assert.equal(snapshot.alert,1);
  life.update(p,1/60,1,true,1,true,false);
  assert.equal(life.probe().phase,snapshot.phase);
  assert.equal(scene.children[0].children.at(-1).visible,false);
  life.update(p,1/60,2,false,0,false,true);
  assert.equal(scene.children[0].visible,false);
});
