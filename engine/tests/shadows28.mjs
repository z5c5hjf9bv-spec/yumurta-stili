import assert from 'node:assert/strict';
import * as THREE from 'three';
import {configureSunShadow,addInteriorShadowLight,footContactAt,FootContactShadows,SHADOW_PROFILE} from '../src/shadows28.js';
import {motion,START} from '../src/continuity252.js';
import {footAt} from '../src/acting24.js';
const scene=new THREE.Scene(),sun=new THREE.DirectionalLight('#fff0ce',2);
sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);
const dir=sun.target.position.clone().sub(sun.position).normalize(),actual=configureSunShadow(sun);
assert.ok(dir.distanceTo(actual)<1e-10);
assert.ok(dir.distanceTo(sun.target.position.clone().sub(sun.position).normalize())<1e-10);
assert.equal(sun.shadow.mapSize.x,3072);
assert.ok(SHADOW_PROFILE.mapSize/(SHADOW_PROFILE.halfWidth*2)>2048/24);
const lamp=new THREE.PointLight('#ffd29b',18,7,2);lamp.position.set(0,3.25,-6);scene.add(lamp);
const spot=addInteriorShadowLight(scene);assert.ok(spot.castShadow);
assert.ok(Math.abs(lamp.intensity+spot.intensity-18)<1e-9);
assert.equal(spot.shadow.mapSize.x,1024);
const contacts=new FootContactShadows(scene);let airborne=false,planted=false;
for(let i=0;i<1200;i++){
 const t=i/120,m=motion(t);contacts.update(m,START);
 for(const {side,mesh} of contacts.feet){
  const f=footAt(m.distance,side,m.speed),p=footContactAt(m.distance,side,m.speed,{x:m.x,z:START});
  assert.ok(Math.abs(p.z-(START-f.forward-.033))<1e-9);
  assert.ok(p.opacity>0&&p.opacity<=.42&&p.scale>=1);
  assert.ok(mesh.position.distanceTo(new THREE.Vector3(p.x,p.y,p.z))<1e-9);
  assert.equal(mesh.layers.mask,2);
  if(f.lift>.03){airborne=true;assert.ok(p.opacity<.21);}
  if(f.planted){planted=true;assert.equal(p.opacity,.42);}
 }
}
assert.ok(airborne&&planted);
console.log('1200 shadow samples: light direction, shadow resolution, indoor light energy split, foot contact and lift verified.');
