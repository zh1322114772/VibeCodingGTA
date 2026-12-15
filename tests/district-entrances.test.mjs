import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { districtEntrance, entranceFooting } from '../src/world/district-entrances.mjs';
import { createStorefrontSign } from '../src/world/storefront-signs.mjs';

test('raised thresholds reach the downhill edge without raising the door',()=>{
  const part={kind:'threshold',x:0,z:11,w:4,d:2};
  const base=entranceFooting(part,(x,z)=>.25*x+(11-z)*.125);
  assert.equal(base.y+base.h/2,0);
  assert.equal(base.y-base.h/2,-.625);
  assert.equal(entranceFooting(part,()=>0),null);
  assert.equal(entranceFooting({...part,kind:'display'},()=>-1),null);
});

test('district entrances stay in the existing frontage and retain clear sign faces',()=>{
  const families=new Set();
  for(const p of BUILDING_PARCELS){
    const e=districtEntrance(p);
    if(!['midrise-commercial','art-deco','industrial'].includes(p.kit)){
      assert.equal(e,null);
      continue;
    }
    assert.deepEqual(e,districtEntrance({...p}));
    families.add(e.family);
    assert.equal(e.parts.filter(q=>q.kind==='door').length,2);
    assert.ok(e.parts.length<=36);
    const sign=createStorefrontSign({...p,x:0,z:0});
    for(const q of e.parts){
      assert.ok([q.w,q.h,q.d].every(n=>Number.isFinite(n)&&n>0));
      assert.match(q.color,/^#[0-9a-f]{6}$/i);
      assert.ok(Math.abs(q.x)+q.w/2<=p.width/2);
      assert.ok(q.z+q.d/2<=p.depth/2+1.45);
      assert.ok(q.y-q.h/2>=0 && q.y+q.h/2<=p.height);
      if(sign && Math.abs(q.x)<(q.w+sign.width)/2 && Math.abs(q.y-sign.localY)<(q.h+sign.height)/2)
        assert.ok(q.z+q.d/2<p.depth/2+.48);
    }
  }
  assert.deepEqual([...families].sort(),['arcade','freight','hangar','marquee','pergola','striped','wharf']);
});
