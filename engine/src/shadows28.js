// 2.8 shadow quality layer. Opt-in, with a fixed sun frustum for stable segmented renders.
import * as THREE from 'three';
import {footAt} from './acting24.js';
export const SHADOW_PROFILE=Object.freeze({
 mapSize:3072,halfWidth:11,halfHeight:10,near:.5,far:48,bias:-.00008,normalBias:.009,radius:4.2
});
export function configureSunShadow(sun){
 const p=SHADOW_PROFILE;
 // Translate along the existing light ray; the original lighting direction is preserved.
 const direction=sun.position.clone().sub(sun.target.position).normalize();
 sun.target.position.set(0,1,-3.2);
 sun.position.copy(sun.target.position).addScaledVector(direction,26);
 sun.shadow.mapSize.set(p.mapSize,p.mapSize);
 Object.assign(sun.shadow.camera,{left:-p.halfWidth,right:p.halfWidth,top:p.halfHeight,bottom:-p.halfHeight,near:p.near,far:p.far});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=p.bias;sun.shadow.normalBias=p.normalBias;sun.shadow.radius=p.radius;
 return direction.negate();
}
export function addInteriorShadowLight(scene){
 // Preserve a soft ambient component of the original warm lamp, add a downward shadow-casting lobe.
 const lamp=scene.children.find(o=>o.isPointLight&&Math.abs(o.position.y-3.25)<.01&&Math.abs(o.position.z+6)<.01);
 if(!lamp)throw new Error('Expected workshop lamp not found');
 const original=lamp.intensity;
 lamp.intensity=original*.60;
 const spot=new THREE.SpotLight(lamp.color,original*.40,7,Math.PI*.28,.6,2);
 spot.position.copy(lamp.position);spot.target.position.set(0,.025,-7.2);
 spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);
 spot.shadow.camera.near=.15;spot.shadow.camera.far=7;
 spot.shadow.bias=-.00015;spot.shadow.normalBias=.006;spot.shadow.radius=3;
 scene.add(spot,spot.target);return spot;
}
// The shoe contact patch follows the actual planted foot, not the camera-facing card.
export function footContactAt(distance,side,speed,{x=0,z=.65,floor=.025}={}){
 const f=footAt(distance,side,speed);
 return {x:x+side*.082,y:floor+.003,z:z-f.forward-.033,
 opacity:.42*Math.exp(-f.lift*24),scale:1+f.lift*3,lift:f.lift};
}
function contactTexture(){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2));
  const a=Math.max(0,Math.exp(-4.4*r*r)-Math.exp(-4.4))/(1-Math.exp(-4.4));
  const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*a);
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
 t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
 return t;
}
export class FootContactShadows{
 constructor(scene){
  const tex=contactTexture(),geo=new THREE.PlaneGeometry(.24,.38);
  geo.rotateX(-Math.PI/2);
  this.feet=[-1,1].map(side=>{
   const mat=new THREE.MeshBasicMaterial({color:'#201b24',map:tex,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   const mesh=new THREE.Mesh(geo,mat);mesh.layers.set(1);mesh.renderOrder=-2;scene.add(mesh);return {side,mesh};
  });
 }
 update(m,start){
  for(const {side,mesh} of this.feet){
   const f=footContactAt(m.distance,side,m.speed,{x:m.x,z:start});
   mesh.position.set(f.x,f.y,f.z);mesh.scale.set(f.scale,1,f.scale);mesh.material.opacity=f.opacity;
  }
 }
}
