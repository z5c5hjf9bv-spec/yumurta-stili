// 3.5.1: continuous bird-to-farmer camera bridge, absolute time.
// Retain the approved shots outside the bridge. Smoothly blend two tracking
// trajectories, pull back and rise for the shared establishing view, then close in.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {farmerMotion} from './acting35.js';
import {emuState} from './emu35.js';
import {shotAt as originalShot} from './emuCamera35.js';
export const BRIDGE_START=1.5,BRIDGE_END=4.3;
const vec=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,u)=>a+(b-a)*u;
export function shotAt351(t){
 if(t<=BRIDGE_START||t>=BRIDGE_END)return originalShot(t);
 const m=farmerMotion(t),b=emuState(t,0);
 const a=smoother(t/2.65),f=smoother((t-2.65)/3.7);
 const w=smoother((t-BRIDGE_START)/(BRIDGE_END-BRIDGE_START)),rise=4*w*(1-w);
 const birdPos=vec(lerp(-.52,-.22,a),lerp(1.02,1.42,a),b.z-lerp(2.75,3.8,a));
 const farmerPos=vec(m.x-lerp(.95,1.6,f),1.56,m.z-lerp(2.8,2.4,f));
 const pos=birdPos.lerp(farmerPos,w).add(vec(-.30*rise,.68*rise,-3.0*rise));
 const look=vec(b.x+.26,1.05,b.z-.36).lerp(vec(m.x+.16,1.04,m.z),w);
 return {pos,look,fov:lerp(48,46,w)+17*rise,blur:0};
}
