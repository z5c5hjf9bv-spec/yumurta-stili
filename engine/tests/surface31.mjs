import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MATERIALS,sampler31,maps31,surface31,scaleBoxUV,scaleSurfaceUV} from '../src/surface31.js';
import {connectedHouse29} from '../src/house29.js';
for(const kind of Object.keys(MATERIALS)){
 const sample=sampler31(kind,31);
 for(const [u,v] of [[.125,.375],[.42,.73],[.98,.02],[0,0]]){
  const a=sample(u,v),b=sample(u+1,v+1);
  for(const k of Object.keys(a))assert.ok(Math.abs(a[k]-b[k])<1e-8,kind+' periodic '+k);
  assert.ok(a.height>=0&&a.height<=1&&a.roughness>=.28&&a.roughness<=1);
 }
 const maps=maps31(kind,{seed:7,size:64}),again=maps31(kind,{seed:7,size:64});
 for(const k of ['albedo','normal','rough']){assert.equal(maps[k].length,64*64*4);assert.deepEqual(maps[k],again[k]);}
 let variation=0;
 for(let i=0;i<maps.normal.length;i+=4){
  const length=Math.hypot(maps.normal[i]/255*2-1,maps.normal[i+1]/255*2-1,maps.normal[i+2]/255*2-1);
  assert.ok(Math.abs(length-1)<.015);
  if(maps.normal[i]!==128||maps.normal[i+1]!==128)variation++;
 }
 assert.ok(variation>0);
 const m=surface31(kind,{size:64});
 assert.equal(m.map.colorSpace,THREE.SRGBColorSpace);assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace);
 assert.equal(m.roughnessMap.colorSpace,THREE.NoColorSpace);assert.ok(m.map.generateMipmaps);
}
const materials=Object.fromEntries(Object.keys(MATERIALS).map(k=>[k,surface31(k,{size:32})]));
const scene=new THREE.Scene();
connectedHouse29(scene,{wood:materials.wood,stone:materials.stone,metal:materials.metal,finishes:materials});
const n=scaleSurfaceUV(scene);assert.ok(n>30);assert.equal(scaleSurfaceUV(scene),0);
const b=new THREE.Mesh(new THREE.BoxGeometry(8,1,2),materials.stone);
const positions=Array.from(b.geometry.attributes.position.array);assert.ok(scaleBoxUV(b));
assert.deepEqual(Array.from(b.geometry.attributes.position.array),positions);
assert.ok(Math.max(...b.geometry.attributes.uv.array)>=8/MATERIALS.stone.tile-1e-6);
assert.ok(materials.metal.metalness>.5&&materials.wood.metalness===0);
console.log('Nine deterministic PBR surface families: periodic sampling, valid normals, mipmaps, physical UV scale and house integration verified.');
