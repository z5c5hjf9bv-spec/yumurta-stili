// Emu comparison consumes the same general director as any future story.
// These are shot descriptions, not a bespoke hand-coded transition.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {farmerMotion} from './acting35.js';
import {emuState} from './emu35.js';
import {CameraDirector352} from './cameraDirector352.js';
import {shotAt} from './emuCamera35.js';
const mix=(a,b,u)=>a+(b-a)*u;
const bird=t=>{const b=emuState(t,0),u=smoother(t/2.65);return {pos:[mix(-.52,-.22,u),mix(1.02,1.42,u),b.z-mix(2.75,3.8,u)],look:[b.x+.26,1.05,b.z-.36],fov:48,blur:0}};
const follow=t=>{const m=farmerMotion(t),u=smoother((t-2.65)/3.7);return {pos:[m.x-mix(.95,1.6,u),1.56,m.z-mix(2.8,2.4,u)],look:[m.x+.16,1.04,m.z],fov:46,blur:0}};
const legacy=t=>{const s=shotAt(t);return {...s,pos:s.pos.toArray(),look:s.look.toArray()}};
export function createEmuDirector352(aspect=9/16){
 return new CameraDirector352([
 {start:0,id:'emu',sample:bird,subjects:t=>{const b=emuState(t,0);return [[b.x,1.05,b.z]]}},
 {start:2.65,id:'farmer',sample:follow,subjects:t=>{const m=farmerMotion(t);return [[m.x,1.05,m.z]]}},
 {start:6.35,id:'reaction',mode:'cut',reason:'reaction insert',sample:legacy},
 {start:8.05,id:'wide',mode:'cut',reason:'wide reveal',sample:legacy}
 ],{duration:10,aspect,boxes:{world:[
 {min:[-2.88,0,-12.3],max:[-2.72,.98,5.08]},
 {min:[-9.6,0,-10.65],max:[-4.8,3.4,-7.0]}
 ]}});
}
export function cameraState352(director,t){const s=director.at(t);return {...s,pos:new THREE.Vector3(...s.pos),look:new THREE.Vector3(...s.look)};}
