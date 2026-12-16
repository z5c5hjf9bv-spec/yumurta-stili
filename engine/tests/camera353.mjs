import assert from 'node:assert/strict';
import {CameraDirector352,inspectCamera352} from '../src/cameraDirector352.js';
import {blendTracks353} from '../src/cameraTrack353.js';
import {createEmuDirector353} from '../src/emuCamera353.js';
const shot=(start,id,x,set='world',extra={})=>({start,id,set,sample:t=>({pos:[x,1.5,-4],look:[x,1.2,0],fov:48}),...extra});
const a=shot(0,'a',-1),b=shot(3,'b',1);
assert.throws(()=>new CameraDirector352([a,{...b,mode:'cut',reason:'test'}],{duration:7,noSameSetCuts:true}),/cut forbidden/);
assert.throws(()=>new CameraDirector352([a,{...b,set:'other'}],{duration:7,singleTake:true}),/cut forbidden/);
assert.equal(new CameraDirector352([a,{...b,set:'other'}],{duration:7,noSameSetCuts:true}).cuts.length,1);
const blend=blendTracks353(a.sample,b.sample,1,3);
assert.deepEqual(blend(1),a.sample(1));assert.deepEqual(blend(3),b.sample(3));
assert.ok(Math.abs(blend(2).pos[0])<1e-10);
const d=createEmuDirector353(),r=d.assertValid();
assert.equal(d.cuts.length,0);assert.equal(d.bridges.length,1);
assert.ok(r.samples>=1201);assert.ok(r.maxSpeed<6.5&&r.maxTurn<40&&r.maxZoom<45);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const t of [1.53,2.65,4.33,4.9,6.35,6.45,6.7,7.6,8.05,9.75]){
 const a=d.at(t-1e-5),b=d.at(t+1e-5);
 assert.ok(dist(a.pos,b.pos)<.001);assert.ok(dist(a.look,b.look)<.001);assert.ok(Math.abs(a.fov-b.fov)<.001);
}
for(let i=1;i<300;i++){
 const a=d.at((i-1)/30),b=d.at(i/30);
 assert.ok(dist(a.pos,b.pos)<6.5/30+1e-5);
 assert.ok(Math.abs(a.fov-b.fov)<45/30+1e-5);
}
console.log('3.5.3: zero cuts, 1201 samples, former cut points continuous, 300-frame displacement check, subject framing and collision preflight passed',JSON.stringify({samples:r.samples,maxSpeed:r.maxSpeed,maxTurn:r.maxTurn,maxZoom:r.maxZoom,cuts:d.cuts.length}));
