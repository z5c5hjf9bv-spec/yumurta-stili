// Shared scene camera plan, importable by Node regression tests and browser renderer.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {farmerMotion} from './acting35.js';
import {emuState} from './emu35.js';
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,u)=>a+(b-a)*u;
export function shotAt(t){
 const m=farmerMotion(t),b=emuState(t,0);
 if(t<2.65){
  const u=smoother(t/2.65);
  return {pos:vec(lerp(-.52,-.22,u),lerp(1.02,1.42,u),b.z-lerp(2.75,3.8,u)),look:vec(b.x+.26,1.05,b.z-.36),fov:48,blur:0};
 }
 if(t<6.35){
  const u=smoother((t-2.65)/3.7);
  return {pos:vec(m.x-lerp(.95,1.6,u),1.56,m.z-lerp(2.8,2.4,u)),look:vec(m.x+.16,1.04,m.z),fov:46,blur:0};
 }
 if(t<8.05){
  const u=smoother((t-6.35)/1.7);
  return {pos:vec(m.x-lerp(.95,.75,u),1.56,m.z-lerp(1.8,1.55,u)),look:vec(m.x+.08,1.39,m.z),fov:43,blur:0};
 }
 const u=smoother((t-8.05)/1.95);
 return {pos:vec(-2.2-u*.2,2.25+u*.90,-6.2-u*.6),look:vec(1.05,1.10,-1.7-u*.75),fov:50,blur:0};
}
