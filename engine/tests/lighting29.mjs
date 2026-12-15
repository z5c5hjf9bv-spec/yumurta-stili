import assert from 'node:assert/strict';
import * as THREE from 'three';
import {windowWall,addDeskLamp,lightingAt,LAMP} from '../src/lighting29.js';
import {connectedHouse29} from '../src/house29.js';
import {configureSunShadow} from '../src/shadows28.js';
import {motion,cameraState} from '../src/continuity252.js';
const wood=new THREE.MeshStandardMaterial({color:'#775533'}),wall=new THREE.MeshStandardMaterial({color:'#ddc9a7'});
const scene=new THREE.Scene();
windowWall(scene,{width:5,height:4,center:0,bottom:1.35,openingWidth:1.6,openingHeight:1.4,z:0,wall,wood});
scene.updateMatrixWorld(true);
const ray=(x,y)=>new THREE.Raycaster(new THREE.Vector3(x,y,2),new THREE.Vector3(0,0,-1),0,4).intersectObjects(scene.children,true);
assert.equal(ray(.35,1.65).length,0,'pane opening must pass light');
assert.ok(ray(0,1.65).length>0,'muntin blocks light');
assert.ok(ray(1.5,1.65).length>0,'wall blocks light');
const testScene=new THREE.Scene(),lamp=addDeskLamp(testScene,wood,wall);
assert.ok(lamp.spot.castShadow&&lamp.spot.intensity>0&&lamp.bulb.material.emissiveIntensity>0);
assert.ok(lamp.spot.position.distanceTo(lamp.origin)<.12);
const house=new THREE.Scene();const door=connectedHouse29(house,{wood,stone:wall,metal:wood});assert.ok(door.isGroup);
house.updateMatrixWorld(true);
// Sunlight from the existing key direction can pass through a front pane.
const sun=new THREE.DirectionalLight('#fff0ce',2.3);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);
const d=configureSunShadow(sun);
const pane=new THREE.Vector3(-3.02,1.71,-3);
const r=new THREE.Raycaster(pane.clone().addScaledVector(d,-.45),d,0,.9);
assert.equal(r.intersectObjects(house.children,true).length,0,'front pane passes angled sunlight');
let prior;
for(let i=0;i<1200;i++){
 const t=i/120,m=motion(t),cam=cameraState(t).pos,v=lightingAt(m,cam);
 assert.deepEqual(v,lightingAt(m,cam));
 assert.ok(v.exposure>=1&&v.exposure<=1.16000001&&v.tint.every(n=>n>0&&n<=1));
 if(prior)assert.ok(Math.abs(v.exposure-prior.exposure)<.02,'smooth exposure');
 prior=v;
}
assert.equal(lightingAt(motion(0),cameraState(0).pos).indoor,0);
assert.equal(lightingAt(motion(9),cameraState(9).pos).indoor,1);
console.log('Real aperture ray tests, shadow-casting lamp, 1200 deterministic lighting samples passed.');
