// Frame-independent locomotion. A planted foot stays at a fixed world point during stance.
// Body remains a hand-drawn Toon card; legs are actual jointed 3D geometry.
import * as THREE from 'three';
import {PLUM,blinkAt} from './toon.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const smoothIntegral=x=>x*x*x*(1-.5*x);
const rampIntegral=(t,a,b,v0,v1)=>{
 const x=clamp((t-a)/(b-a)),dt=b-a;
 return dt*(v0*x+(v1-v0)*smoothIntegral(x));
};
const segments=[[.25,.85,0,.78],[.85,2.1,.78,.78],[2.1,2.6,.78,1.65],[2.6,4.0,1.65,1.65],[4.0,4.85,1.65,0]];
function rawDistance(t){return segments.reduce((s,[a,b,v0,v1])=>s+rampIntegral(t,a,b,v0,v1),0);}
const stride=.83,goal=4*stride,scale=goal/rawDistance(6);
export function distanceAt(t){return rawDistance(t)*scale;}
export function speedAt(t){
 for(const [a,b,v0,v1] of segments)if(t>=a&&t<b)return (v0+(v1-v0)*ease((t-a)/(b-a)))*scale;
 return 0;
}
export function footAt(distance,side,speed=0){
 const stance=.60,offset=side<0?0:.5;
 const cycle=distance/stride+offset,k=Math.floor(cycle+1e-8),phase=clamp(cycle-k);
 const contact=(k-offset+stance*.5)*stride;
 if(phase<=stance)return {forward:contact,lift:0,planted:true};
 const u=(phase-stance)/(1-stance),s=ease(u);
 return {forward:contact+stride*s,lift:Math.sin(Math.PI*u)**1.5*(.075+.045*clamp(speed/1.5)),planted:false};
}
export function poseAt(t){
 const speed=speedAt(t),distance=distanceAt(t),phase=distance/stride*2*Math.PI;
 const move=clamp(speed/.55),run=clamp((speed-.65)/.85),swing=Math.sin(phase)*move;
 const react=ease((t-4.85)/.22)*(1-ease((t-5.35)/.48));
 const wave=ease((t-5.25)/.28);
 return {noLegs:true,expr:react>.32?'surprised':t>5.4?'grin':'smile',
 bob:-Math.abs(Math.cos(phase))*move*(4+run*7)+Math.sin(t*2.7)*(1-move)*2.5+react*12,
 tilt:Math.sin(phase)*move*2-react*6+wave*4,lean:0,
 look:.18+react*.42,lookY:react*-.25,blink:blinkAt(t,3,[4.96,5.48]),
 brow:react*1.6,armL:[18+swing*(34+run*27)+react*70,20+run*35+react*36],
 armR:[18-swing*(34+run*27)+react*70+wave*(125+Math.sin(t*18)*15),20+run*35+react*36+wave*18],
 sweat:react*.6,lit:-1,rim:{color:'#ffe5ac',a:.16}};
}
export class PlantedLegs {
 constructor(scene,actor){
  this.actor=actor;this.scene=scene;this.mat=new THREE.MeshBasicMaterial({color:PLUM});
  this.shadowMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  this.boneGeo=new THREE.CylinderGeometry(.0135,.015,1,10);
  this.jointGeo=new THREE.SphereGeometry(.0145,10,8);
  this.shoeGeo=new THREE.SphereGeometry(1,14,10);
  this.parts=new Map();
  for(const s of [-1,1])this.parts.set(s,{upper:this.part(this.boneGeo),lower:this.part(this.boneGeo),knee:this.part(this.jointGeo),shoe:this.part(this.shoeGeo)});
 }
 part(geometry){
  const visible=new THREE.Mesh(geometry,this.mat);visible.layers.set(1);
  const caster=new THREE.Mesh(geometry,this.shadowMat);caster.castShadow=true;caster.userData.shadowOnly=true;
  (this.scene.userData.shadowOnly ||= []).push(caster);this.scene.add(visible,caster);return {visible,caster};
 }
 transform(part,pos,scale,quaternion){
  for(const o of [part.visible,part.caster]){o.position.copy(pos);o.scale.copy(scale);o.quaternion.copy(quaternion);}
 }
 bone(part,a,b){const d=b.clone().sub(a);this.transform(part,a.clone().lerp(b,.5),new THREE.Vector3(1,d.length(),1),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));}
 update(t,{x=.05,z=.2,y=.023,pose=poseAt(t)}={}){
  const distance=distanceAt(t),speed=speedAt(t);
  for(const s of [-1,1]){
   const f=footAt(distance,s,speed),p=this.parts.get(s),hip=this.actor.toWorld(s*36,628+(pose.bob||0)*.5);
   const foot=new THREE.Vector3(x+s*.082,y+.028+f.lift,z-f.forward);
   const delta=foot.clone().sub(hip),d=delta.length(),axis=delta.clone().normalize(),bend=new THREE.Vector3(0,0,-1);
   bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<.0001)bend.set(s,0,0);bend.normalize();
   const knee=hip.clone().lerp(foot,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.39*.39-d*d*.25)));
   this.bone(p.upper,hip,knee);this.bone(p.lower,knee,foot);
   this.transform(p.knee,knee,new THREE.Vector3(1,1,1),new THREE.Quaternion());
   this.transform(p.shoe,foot.clone().add(new THREE.Vector3(0,-.002,-.033)),new THREE.Vector3(.047,.026,.087),new THREE.Quaternion());
  }
 }
}
