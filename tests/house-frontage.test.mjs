import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { houseFrontage,frontWindows } from '../src/world/house-frontage.mjs';
import { porchIndex } from '../src/world/porch-steps.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';

test('downhill pads block under-house shortcuts while preserving the roof height',()=>{
  const house={id:'parcel-v2-slope',kit:'detached-house',rotation:0,x:0,z:0,y:12,
    depth:18,frontageSetback:38,mapFootprints:[{width:12,depth:18,x:0,z:0,h:5,rotation:0}]};
  const plan=porchIndex([house],(x,z)=>12-.3*z,()=>true);
  assert.ok(plan.byId.get(house.id).length>20);
  assert.ok(blocksWalking(house,0,8.9,.48,{y:9.4,height:1.8}));
  assert.ok(!blocksWalking(house,0,8.9,.48,{y:17.1,height:1.8}));
});

test('stairs match on-foot support across rotated cell boundaries and stop short of roads',()=>{
  const house={id:'parcel-v2-example',kit:'detached-house',rotation:Math.PI/2,
    x:-9,z:-16,y:2,depth:10,frontageSetback:18};
  const index=porchIndex([house],()=>0,()=>true);
  const parts=index.byId.get(house.id);
  assert.ok(parts.length>5);
  let height=2.24;
  for(const q of parts){
    const actual=index.height(house.x+q.z,house.z,0);
    assert.ok(Math.abs(actual-(house.y+q.y+q.h/2))<1e-6);
    assert.ok(height>actual&&height-actual<=.23);
    assert.equal(index.height(house.x+q.z,house.z+1,0),0);
    height=actual;
  }
  assert.ok(height<=.23);
  assert.equal(porchIndex([house],()=>0,()=>false).byId.get(house.id).length,0);
});

test('all house entrances join the shell and glazing rests on a real wall',()=>{
  const forms=new Set();
  for(const p of BUILDING_PARCELS){
    const layout=residentialHouseLayout(p);
    if(!layout)continue;
    forms.add(layout.form);
    const parts=houseFrontage(p,layout);
    const wall=parts.find(q=>q.kind==='wall');
    const shell=layout.form==='craftsman'?layout.wings[0]:layout.main;
    assert.ok(wall.z-wall.d/2<=shell.z+shell.depth/2);
    assert.ok(wall.z+wall.d/2>=p.depth/2);
    assert.equal(parts.filter(q=>q.kind==='garage').length,layout.form==='ranch'?1:0);
    for(const q of parts){
      assert.match(q.color,/^#[0-9a-f]{6}$/);
      assert.ok(q.w>0 && q.h>0 && q.d>0 && q.z+q.d/2<=p.depth/2+1.5);
      assert.ok(Math.abs(q.x)+q.w/2<=p.width/2);
    }
    for(let y=1.75;y+1.1<layout.main.height;y+=3.15){
      for(const window of frontWindows(layout,y,p.palette)){
        assert.ok([layout.main,...layout.wings].some(w=>w.height>y &&
          Math.abs(window.z-w.z-w.depth/2-.065)<1e-6 &&
          Math.abs(window.x-w.x)+window.width/2<=w.width/2));
      }
    }
  }
  assert.equal(forms.size,4);
});
