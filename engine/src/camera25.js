// Absolute-time camera rig for deterministic distributed rendering.
import * as THREE from 'three';
import {smoother} from './camera.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const V=a=>new THREE.Vector3(...a);
const mix=(a,b,t)=>a+(b-a)*t;
const UP=new THREE.Vector3(0,1,0);
export function obstacle(min,max){return new THREE.Box3(V(min),V(max));}
// Clip the target-to-camera ray against padded solid bounds.
export function avoid(target,desired,boxes,{margin=.12,minY=.35}={}){
 const pos=desired.clone();pos.y=Math.max(minY,pos.y);
 const delta=pos.clone().sub(target),dist=delta.length();
 if(dist<.0001)return pos;
 const ray=new THREE.Ray(target,delta.clone().normalize()),hit=new THREE.Vector3();let safe=dist;
 for(const original of boxes){
  const b=original.clone().expandByScalar(margin);
  if(b.containsPoint(target))continue;
  const h=ray.intersectBox(b,hit);
  if(h){const d=h.distanceTo(target);if(d<safe)safe=Math.max(0,d-.07);}
 }
 return target.clone().addScaledVector(ray.direction,safe);
}
export class CinemaRig{
 constructor(shots,{floor=.35,obstacles={}}={}){this.shots=shots;this.floor=floor;this.obstacles=obstacles;}
 at(t,target){
  const shot=this.shots.find(s=>t>=s.start&&t<s.end)||this.shots[this.shots.length-1];
  const u=clamp((t-shot.start)/(shot.end-shot.start)),e=smoother(u),a=shot.from,b=shot.to;
  const angle=mix(a.angle,b.angle,e)*Math.PI/180,r=mix(a.radius,b.radius,e),h=mix(a.height,b.height,e);
  const look=target.clone().add(new THREE.Vector3(mix(a.x??0,b.x??0,e),mix(a.aim??0,b.aim??0,e),mix(a.z??0,b.z??0,e)));
  const desired=target.clone().add(new THREE.Vector3(Math.sin(angle)*r,h,Math.cos(angle)*r));
  const pos=avoid(look,desired,this.obstacles[shot.set]||[],{minY:this.floor,margin:.16});
  // Focus plane tracks the actor; position and focal length are continuous within a shot.
  const fov=mix(a.fov,b.fov,e),roll=mix(a.roll??0,b.roll??0,e);
  const focus=pos.distanceTo(look),cut=Math.min(t-shot.start,shot.end-t)<1/30;
  const pace=30*u*u*(1-u)*(1-u)/(shot.end-shot.start);
  return {pos,look,fov,roll,focus,shot:shot.id,set:shot.set,blur:!cut&&pace*(Math.abs(b.angle-a.angle)/90+Math.abs(b.radius-a.radius)/3)>.65?2:0};
 }
 apply(cam,t,target){
  const v=this.at(t,target);cam.position.copy(v.pos);cam.up.copy(UP);cam.lookAt(v.look);
  cam.rotateZ(v.roll*Math.PI/180);cam.fov=v.fov;cam.updateProjectionMatrix();return v;
 }
}
