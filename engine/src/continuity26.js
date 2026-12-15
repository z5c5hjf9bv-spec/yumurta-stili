// Absolute-time doorway sequence. A single physical coordinate space, no set swap.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {blinkAt} from './toon.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b,d)=>d*smoother((t-a)/(b-a));
const velocity=(t,a,b,d)=>{const u=clamp((t-a)/(b-a));return d*30*u*u*(1-u)*(1-u)/(b-a);};
export const FRONT=-3,START=1,STRIDE=.83,DOOR_WIDTH=2;
export function motion(t){
 const distance=ramp(t,.1,3.5,4*STRIDE)+ramp(t,4.4,8.0,5*STRIDE);
 const speed=velocity(t,.1,3.5,4*STRIDE)+velocity(t,4.4,8.0,5*STRIDE);
 return {distance,speed,x:0,y:.023,z:START-distance,door:smoother((t-3.2)/1.2)*Math.PI*.52};
}
const keys=[
 {t:0,x:1.55,y:2.05,z:4.7,aim:1.06,fov:49},
 {t:1.7,x:1.05,y:1.62,z:3.4,aim:1.0,fov:46},
 {t:3.2,x:0,y:1.42,z:2.25,aim:1.08,fov:49},
 {t:4.4,x:0,y:1.42,z:1.92,aim:1.12,fov:51},
 {t:6.4,x:0,y:1.38,z:1.55,aim:1.10,fov:49},
 {t:8.0,x:0,y:1.44,z:1.9,aim:1.13,fov:45},
 {t:10,x:-1.45,y:1.63,z:1.3,aim:1.48,fov:40}
];
export function cameraState(t){
 const m=motion(t);let i=0;while(i+1<keys.length-1&&t>=keys[i+1].t)i++;
 const a=keys[i],b=keys[i+1],u=smoother((t-a.t)/(b.t-a.t)),val=k=>lerp(a[k],b[k],u);
 const pos=new THREE.Vector3(val('x'),m.y+val('y'),m.z+val('z'));
 const look=new THREE.Vector3(m.x,m.y+val('aim'),m.z);
 return {pos,look,fov:val('fov'),focus:pos.distanceTo(look),blur:0};
}
export function cameraApply(cam,t){
 const v=cameraState(t);cam.position.copy(v.pos);cam.up.set(0,1,0);cam.lookAt(v.look);cam.fov=v.fov;cam.updateProjectionMatrix();return v;
}
export function performance(t){
 const m=motion(t),phase=m.distance/STRIDE*Math.PI*2,move=clamp(m.speed/.55),swing=Math.sin(phase)*move;
 const reach=smoother((t-3.0)/.4)*(1-smoother((t-4.1)/.4)),react=smoother((t-8.2)/.4);
 return {noLegs:true,expr:react>.3?'surprised':'smile',bob:-Math.abs(Math.cos(phase))*move*7+Math.sin(t*2.7)*(1-move)*2,
 tilt:Math.sin(phase)*move*2-react*4,lean:0,look:.15+react*.30,blink:blinkAt(t,3,[3.55,8.8]),brow:react,
 armL:[18+swing*38,20+move*20],armR:[18-swing*38+reach*95+react*42,20+move*20+reach*22],lit:-1,rim:{color:'#ffe5ac',a:.16}};
}
