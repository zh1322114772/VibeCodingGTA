import test from 'node:test';
import assert from 'node:assert/strict';
import {populateSidewalk,stepSidewalk,sidewalkPose} from '../src/world/sidewalk-walks.mjs';
import {connectCrossing,stepCrossing} from '../src/world/crossing-walks.mjs';
import {pedestrianModels,walkerPool} from '../src/world/pedestrian-model.mjs';
import {MeshStandardMaterial} from 'three';

test('walker pools share geometry, size to the path and put shoes at ground level',()=>{
  const models=pedestrianModels(),material=new MeshStandardMaterial({vertexColors:true});
  const first=walkerPool(models,material,4,0),second=walkerPool(models,material,1,1);
  assert.equal(first.body.geometry,second.body.geometry);
  assert.notEqual(first.heads.geometry,second.heads.geometry);
  assert.equal(first.legs.instanceMatrix.count,8);
  assert.equal(second.body.instanceMatrix.count,1);
  for(const mesh of Object.values(first)){
    const {color,position}=mesh.geometry.attributes;
    assert.equal(color.count,position.count);
    assert.ok(position.array.every(Number.isFinite));
  }
  models.legs.computeBoundingBox();
  assert.ok(Math.abs(models.legs.boundingBox.min.y+.823)<.01);
});

const dt=1/60;
function street(){
  const w={x:0,z:0,span:20,dx:.8,dz:.6};
  populateSidewalk(w,Array.from({length:6},(_,i)=>({bin:2,phase:i,active:true})));
  return w;
}
test('rounded ends follow the tangent and keep both lanes on the sidewalk',()=>{
  const w=street();
  for(let s=0;s<w.length;s+=.01){
    const a=sidewalkPose(w,s),b=sidewalkPose(w,(s+.001)%w.length);
    assert.ok(Math.abs(a.x*.6-a.z*.8)<.431);
    assert.ok(Math.abs(a.x*.8+a.z*.6)<=10.001);
    assert.ok(Math.hypot(b.x-a.x+Math.sin(a.yawTarget)*.001,b.z-a.z+Math.cos(a.yawTarget)*.001)<.000002);
  }
});
test('a blocked loop queues without overlaps and every walker resumes after release',()=>{
  const w=street(),point=sidewalkPose(w,3);
  const obstacle={...point,radius:1,reason:'player'};
  for(let i=0;i<1800;i++){
    stepSidewalk(w,dt,[obstacle]);
    for(const [index,p] of w.people.entries()){
      assert.ok(Math.hypot(p.x-point.x,p.z-point.z)>=.999);
      for(const q of w.people.slice(index+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.68);
    }
  }
  assert.ok(w.people.some(p=>p.waitReason==='player'));
  assert.ok(w.people.some(p=>p.waitReason==='queue'));
  for(let i=0;i<600;i++)stepSidewalk(w,dt,null);
  assert.ok(w.people.every(p=>p.speed>1));
});
test('crossing detours use only connected walks and recheck the traffic gap at the curb',()=>{
  const w={x:0,z:0,dx:1,dz:0,span:10,along:-5,dir:1,wait:0,moving:false,trips:0};
  connectCrossing(w,(x,z)=>x>0 && z>=0 && z<5);
  assert.deepEqual(w.paths,[0,4.5]);
  while(w.trips===0)stepCrossing(w,dt,true);
  let max=0;
  for(let i=0;i<900;i++){
    stepCrossing(w,dt,false);
    max=Math.max(max,w.lateral);
    assert.equal(w.moving,false);
    assert.equal(w.along,5);
  }
  assert.equal(max,4.5);
  assert.equal(w.lateral,0);
  stepCrossing(w,dt,true);
  assert.ok(w.along<5);
});
