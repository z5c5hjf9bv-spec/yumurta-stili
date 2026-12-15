// 3.0 low-key lighting: a low indirect-light floor and physically motivated
// light visibility for the 2D actor. The world still uses real shadow maps.
import * as THREE from 'three';
import {smoother} from './camera.js';

export const LOW_KEY=Object.freeze({ambient:.12,environment:.075,fill:.025,sun:2.3,shadowDepth:.48});
const clamp=x=>Math.max(0,Math.min(1,x));
export function toneAt(actor,cam,sunVisibility,lampVisibility){
 const indoor=smoother((-actor.z-3.05)/1.2);
 const sun=clamp(sunVisibility),warm=clamp(lampVisibility);
 // Linear-space tint: outdoor shade retains some sky fill; unlit interiors
 // are much darker. Direct sun and warm light restore brightness locally.
 const base=.23-.14*indoor;
 const lit=base+(1-base)*sun;
 const tint=[Math.min(1,lit+.68*warm),Math.min(1,lit+.42*warm),Math.min(1,lit+.17*warm)];
 const adapted=smoother((-cam.z-3.05)/1.6);
 return {tint,indoor,exposure:1+.045*adapted,shadowDepth:.25+.23*adapted};
}
export function shadowVisibility(sceneObjects,sunDirection,spot){
 const casters=[];
 for(const root of sceneObjects)root.traverse(o=>{if(o.isMesh&&o.castShadow)casters.push(o);});
 const ray=new THREE.Raycaster(),toSun=sunDirection.clone().negate().normalize();
 const lampPos=spot.position.clone(),lampAxis=spot.target.position.clone().sub(lampPos).normalize();
 const inner=Math.cos(spot.angle*(1-spot.penumbra)),outer=Math.cos(spot.angle);
 const visible=(p,d,far)=>{
  ray.set(p,d);ray.near=.025;ray.far=far;
  return ray.intersectObjects(casters,false).length===0?1:0;
 };
 return actor=>{
  let sun=0,lamp=0,n=0;
  // Nine deterministic body samples prevent one small frame/muntin shadow
  // from instantly darkening the whole billboard.
  for(const x of [-.14,0,.14])for(const y of [.72,1.15,1.56]){
   const p=new THREE.Vector3(actor.x+x,actor.y+y,actor.z);
   sun+=visible(p,toSun,30);
   const fromLamp=p.clone().sub(lampPos),dist=fromLamp.length();
   if(dist>.08&&dist<spot.distance){
    const cone=smoother((fromLamp.clone().normalize().dot(lampAxis)-outer)/Math.max(inner-outer,1e-6));
    if(cone>0)lamp+=cone*Math.min(1,1.9/(dist*dist))*visible(p,fromLamp.negate().normalize(),dist-.06);
   }
   n++;
  }
  return {sun:sun/n,lamp:lamp/n};
 };
}
