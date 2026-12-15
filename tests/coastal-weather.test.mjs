import assert from 'node:assert/strict';
import test from 'node:test';
import {coastalWeather,weatherFog} from '../src/world/coastal-weather.mjs';

test('morning fog, overcast skies and wet streets follow the clock and rain override',()=>{
  const base={near:210,far:320};
  assert.deepEqual(weatherFog(base,coastalWeather(12)),base);
  assert.ok(weatherFog(base,coastalWeather(7)).near<25);
  assert.equal(coastalWeather(19).rain,false);
  assert.equal(coastalWeather(19).clouds,1);
  assert.equal(coastalWeather(20).rain,true);
  assert.equal(coastalWeather(21,false).rain,false);
  assert.equal(coastalWeather(12,true).rain,true);
  assert.equal(coastalWeather(22).rain,false);
  assert.equal(coastalWeather(0).cover,0);
  for(let minute=0;minute<1440;minute++){
    const weather=coastalWeather(minute/60);
    const {near,far}=weatherFog(base,weather);
    assert.ok(near>0&&near<far&&far<=base.far);
    assert.ok(weather.sunScale>0&&weather.sunScale<=1);
    assert.deepEqual(weatherFog(base,weather,250),base);
  }
});
