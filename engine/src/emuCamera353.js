// 3.5.3: a single unbroken ten-second take; no declared or hidden cuts.
import {smoother} from './camera.js';
import {farmerMotion} from './acting35.js';
import {emuState} from './emu35.js';
import {CameraDirector352} from './cameraDirector352.js';
import {blendTracks353} from './cameraTrack353.js';
const mix=(a,b,u)=>a+(b-a)*u;
const bird=t=>{const b=emuState(t,0),u=smoother(t/2.65);return {pos:[mix(-.52,-.22,u),mix(1.02,1.42,u),b.z-mix(2.75,3.8,u)],look:[b.x+.26,1.05,b.z-.36],fov:48,blur:0}};
const follow=t=>{const m=farmerMotion(t),u=smoother((t-2.65)/3.7),v=smoother((t-4.9)/1.8);return {pos:[m.x-mix(mix(.95,1.6,u),.75,v),mix(1.56,1.68,v),m.z-mix(mix(2.8,2.4,u),1.70,v)],look:[m.x+mix(.16,.08,v),mix(1.04,1.39,v),m.z],fov:mix(46,43,v),blur:0}};
const farmerPoints=t=>{const m=farmerMotion(t);return [[m.x,1.05,m.z]]};
const birdPoints=t=>{const b=emuState(t,0);return [[b.x,1.05,b.z]]};
const dolly=t=>{const m=farmerMotion(t),b=emuState(t,0);return {pos:[.1,2.65,b.z-4.2],look:[m.x+.08,1.20,m.z],fov:65,blur:0}};
const track=blendTracks353(follow,dolly,6.45,9.75);
const pan=t=>{const m=farmerMotion(t),b=emuState(t,0);return {...track(t),look:[.55*m.x+.45*b.x,1.1,.42*m.z+.58*b.z]}};
const continuous=blendTracks353(track,pan,7.6,10);
export function createEmuDirector353(aspect=9/16){
 return new CameraDirector352([
 {start:0,id:'emu',sample:bird,subjects:birdPoints},
 {start:2.65,id:'farmer-and-reveal',sample:continuous,subjects:farmerPoints}
 ],{duration:10,aspect,singleTake:true,noSameSetCuts:true,
 required:t=>t<1.53?birdPoints(t):t>4.33&&t<9?farmerPoints(t):t>=9.6?[...farmerPoints(t),...birdPoints(t)]:[],
 boxes:{world:[{min:[-2.88,0,-12.3],max:[-2.72,.98,5.08]},{min:[-9.6,0,-10.65],max:[-4.8,3.4,-7]}]}});
}
