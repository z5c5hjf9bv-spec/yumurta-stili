import assert from 'node:assert/strict';
import * as THREE from 'three';
import {bevelBox,softenFurniture,addModelDetails} from '../src/models32.js';
import {scaleSurfaceUV,scaleBoxUV} from '../src/surface31.js';
import {connectedHouse29} from '../src/house29.js';
import {motion,cameraState,FRONT} from '../src/continuity252.js';
const g=bevelBox(2,.8,1,.05),p=g.attributes.position,n=g.attributes.normal;
assert.equal(p.count,150);
assert.ok(g.boundingBox.min.distanceTo(new THREE.Vector3(-1,-.4,-.5))<1e-6);
assert.ok(g.boundingBox.max.distanceTo(new THREE.Vector3(1,.4,.5))<1e-6);
let curved=0;
for(let i=0;i<n.count;i++){
 const v=new THREE.Vector3().fromBufferAttribute(n,i);
 assert.ok(Math.abs(v.length()-1)<1e-6);
 if([v.x,v.y,v.z].filter(a=>Math.abs(a)>.1).length>1)curved++;
}
assert.ok(curved>0);
const mat=(kind,tile)=>{const m=new THREE.MeshStandardMaterial({color:'#937154'});m.userData.surface31={kind,tile};return m;};
const wood=mat('wood',1.6),stone=mat('stone',1.6),metal=mat('metal',.6);
const testMesh=new THREE.Mesh(g,wood);assert.ok(scaleBoxUV(testMesh));
assert.equal(scaleBoxUV(testMesh),false);
assert.ok(Array.from(g.attributes.uv.array).every(Number.isFinite));
const scene=new THREE.Scene(),door=connectedHouse29(scene,{wood,stone,metal});
const details=addModelDetails(scene,door,{wood,stone,metal});
assert.equal(details.tiles.count,672);assert.ok(details.tiles.isInstancedMesh&&details.tiles.castShadow);
assert.ok(softenFurniture(scene)>10);assert.equal(softenFurniture(scene),0);
assert.ok(scaleSurfaceUV(scene)>30);
scene.updateMatrixWorld(true);
const boxes=[];
details.interior.traverse(o=>{if(o.isMesh){const b=new THREE.Box3().setFromObject(o);boxes.push(b);assert.ok(b.min.z<FRONT-1);}});
assert.equal(boxes.length,34);
for(let i=0;i<=300;i++){
 const t=i/30,m=motion(t),cam=cameraState(t).pos;
 const actor=new THREE.Vector3(m.x,m.y+.8,m.z);
 for(const b of boxes){
  assert.ok(b.distanceToPoint(actor)>.38,'actor route intersects new prop');
  assert.ok(b.distanceToPoint(cam)>.16,'camera intersects new prop');
 }
}
console.log('3.2 models: rounded normals, dimensions, UVs, 672 instanced tiles and 301 actor/camera clearance samples verified.');
