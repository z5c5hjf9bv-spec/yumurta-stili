// Absolute-time doorway animation, facing and camera orbit, independent of render order.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {blinkAt,PLUM} from './toon.js';
import {footAt} from './acting24.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b,d)=>d*smoother((t-a)/(b-a));
const velocity=(t,a,b,d)=>{const u=clamp((t-a)/(b-a));return d*30*u*u*(1-u)*(1-u)/(b-a);};
export const FRONT=-3,START=.65,STRIDE=.83,DOOR_WIDTH=2;
export function motion(t){
 const distance=ramp(t,.1,3.5,4*STRIDE)+ramp(t,4.4,8.0,5*STRIDE);
 const speed=velocity(t,.1,3.5,4*STRIDE)+velocity(t,4.4,8.0,5*STRIDE);
 return {distance,speed,x:0,y:.031,z:START-distance,door:smoother((t-3.45)/.95)*Math.PI*.52};
}
const keys=[
 {t:0,x:1.55,y:2.05,z:4.7,aim:1.06,fov:49},
 {t:1.7,x:1.05,y:1.62,z:3.4,aim:1.0,fov:46},
 {t:3.2,x:0,y:1.42,z:2.35,aim:1.08,fov:49},
 {t:4.4,x:0,y:1.42,z:2.05,aim:1.12,fov:51},
 {t:6.4,x:0,y:1.38,z:1.8,aim:1.10,fov:49},
 {t:8.0,x:0,y:1.44,z:2.2,aim:1.13,fov:45}
];
export function cameraState(t){
 const m=motion(t);let i=0;while(i+1<keys.length-1&&t>=keys[i+1].t)i++;
 const a=keys[i],b=keys[i+1],u=smoother((t-a.t)/(b.t-a.t)),val=k=>lerp(a[k],b[k],u);
 let x=val('x'),z=val('z'),y=val('y'),aim=val('aim'),fov=val('fov');
 if(t>=8){
  // Physically orbit from behind to the front of the same stationary character.
  const e=smoother((t-8)/2),angle=-Math.PI*e,r=lerp(2.2,1.9,e);
  x=Math.sin(angle)*r;z=Math.cos(angle)*r;y=lerp(1.44,1.60,e);aim=lerp(1.13,1.44,e);fov=lerp(45,40,e);
 }
 const pos=new THREE.Vector3(x,m.y+y,m.z+z),look=new THREE.Vector3(m.x,m.y+aim,m.z);
 // Local forward is always -Z. Zero means the viewer is in front; PI is rear.
 const viewYaw=Math.atan2(x,-z);
 return {pos,look,fov,focus:pos.distanceTo(look),viewYaw,blur:0};
}
export function cameraApply(cam,t){
 const v=cameraState(t);cam.position.copy(v.pos);cam.up.set(0,1,0);cam.lookAt(v.look);cam.fov=v.fov;cam.updateProjectionMatrix();return v;
}
export function performance(t,viewYaw){
 const m=motion(t),phase=m.distance/STRIDE*Math.PI*2,move=clamp(m.speed/.55),react=smoother((t-8.5)/.4);
 return {noLegs:true,noArmL:true,noArmR:true,viewYaw,expr:react>.3?'surprised':'smile',
 bob:-Math.abs(Math.cos(phase))*move*7+Math.sin(t*2.7)*(1-move)*2,
 tilt:Math.sin(phase)*move*2-react*4,lean:0,look:.15+react*.30,blink:blinkAt(t,3,[3.55,8.8]),brow:react,lit:-1,rim:{color:'#ffe5ac',a:.16}};
}
// Motion in the sagittal plane, opposite the forward foot, with a fixed shoulder width.
export function armPoints(t,s,px,bob=0){
 const m=motion(t),left=footAt(m.distance,s,m.speed),move=clamp(m.speed/.55);
 const swing=clamp(.5+(left.forward-m.distance)/.7)*2-1;
 const theta=-swing*move*.63,bend=.12+move*.12;
 const shoulder=new THREE.Vector3(s*65*px,m.y+(1000-356-bob)*px,m.z);
 let elbow=shoulder.clone().add(new THREE.Vector3(s*.018,-Math.cos(theta)*120*px,-Math.sin(theta)*120*px));
 let hand=elbow.clone().add(new THREE.Vector3(s*.008,-Math.cos(theta+bend)*112*px,-Math.sin(theta+bend)*112*px));
 if(s===1){
  const reach=smoother((t-3.12)/.33)*(1-smoother((t-3.55)/.35));
  const knob=new THREE.Vector3(-.98+Math.cos(m.door)*1.32+Math.sin(m.door)*.10,1.10,FRONT-Math.sin(m.door)*1.32+Math.cos(m.door)*.10);
  const delta=knob.clone().sub(shoulder);if(delta.length()>.425)delta.setLength(.425);
  const target=shoulder.clone().add(delta);hand.lerp(target,reach);
  const axis=hand.clone().sub(shoulder),length=axis.length(),mid=shoulder.clone().lerp(hand,.5);
  const down=new THREE.Vector3(0,-1,0);down.addScaledVector(axis,-down.dot(axis)/Math.max(axis.lengthSq(),1e-8)).normalize();
  elbow.lerp(mid.addScaledVector(down,Math.sqrt(Math.max(0,(116*px)**2-(length/2)**2))),reach);
 }
 return {shoulder,elbow,hand};
}
export class SwingArms{
 constructor(scene,actor){
  this.actor=actor;this.scene=scene;this.mat=new THREE.MeshBasicMaterial({color:PLUM});
  this.shadowMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  this.boneGeo=new THREE.CylinderGeometry(6.5*actor.px,6.5*actor.px,1,10);
  this.handGeo=new THREE.SphereGeometry(17*actor.px,14,10);
  this.jointGeo=new THREE.SphereGeometry(6.5*actor.px,10,8);
  this.parts=new Map();
  for(const s of [-1,1])this.parts.set(s,{upper:this.part(this.boneGeo),lower:this.part(this.boneGeo),elbow:this.part(this.jointGeo),hand:this.part(this.handGeo)});
 }
 part(geo){
  const mesh=new THREE.Mesh(geo,this.mat);mesh.layers.set(1);
  const caster=new THREE.Mesh(geo,this.shadowMat);caster.castShadow=true;
  (this.scene.userData.shadowOnly||=[]).push(caster);this.scene.add(mesh,caster);return [mesh,caster];
 }
 set(pair,p,q,s){for(const o of pair){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}}
 bone(pair,a,b){const d=b.clone().sub(a);this.set(pair,a.clone().lerp(b,.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),new THREE.Vector3(1,d.length(),1));}
 update(t,pose,override=null){for(const s of [-1,1]){const p=this.parts.get(s),base=armPoints(t,s,this.actor.px,pose.bob||0),v=override?override(s,base):base;this.bone(p.upper,v.shoulder,v.elbow);this.bone(p.lower,v.elbow,v.hand);for(const [part,pos] of [[p.elbow,v.elbow],[p.hand,v.hand]])this.set(part,pos,new THREE.Quaternion(),new THREE.Vector3(1,1,1));}}
}
