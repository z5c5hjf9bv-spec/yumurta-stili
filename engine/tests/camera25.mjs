import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CinemaRig,obstacle,avoid} from '../src/camera25.js';
const target=new THREE.Vector3(0,1,0),wall=obstacle([-.5,0,2],[.5,2,2.4]),desired=new THREE.Vector3(0,1,4);
const pos=avoid(target,desired,[wall]);assert.ok(pos.z<1.88&&pos.z>1);
const rig=new CinemaRig([{id:'a',set:'one',start:0,end:2,from:{angle:0,radius:3,height:1,fov:50,aim:1},to:{angle:45,radius:2,height:1.4,fov:40,aim:1}},{id:'b',set:'two',start:2,end:4,from:{angle:-15,radius:3,height:1,fov:45,aim:1},to:{angle:15,radius:2,height:1.4,fov:40,aim:1}}]);
const origin=new THREE.Vector3(0,0,0);
const before=rig.at(1,origin);rig.at(3,origin);const again=rig.at(1,origin);
assert.ok(before.pos.distanceTo(again.pos)<1e-10);
const shifted=rig.at(1,new THREE.Vector3(1,0,0));
assert.ok(Math.abs(shifted.pos.x-before.pos.x-1)<1e-8);
assert.equal(rig.at(2,origin).blur,0);assert.equal(rig.at(2,origin).set,'two');
for(let t=0;t<4;t+=1/120){const v=rig.at(t,origin);assert.ok(v.focus>0&&Number.isFinite(v.focus));assert.ok(v.fov>=40&&v.fov<=50);}
console.log('Camera checks: obstacle clearance, frame determinism, target tracking, cut shutter, focus.');
