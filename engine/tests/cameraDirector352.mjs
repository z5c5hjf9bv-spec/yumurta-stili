import assert from 'node:assert/strict';
import {CameraDirector352,inspectCamera352} from '../src/cameraDirector352.js';
import {createEmuDirector352} from '../src/emuCamera352.js';
const shot=(start,id,pos,look,set='world',extra={})=>({start,id,set,sample:()=>({pos,look,fov:48}),...extra});
const a=shot(0,'first',[-2,1.5,-4],[-1,1.2,0]),b=shot(3,'second',[2,1.5,-4],[1,1.2,0]);
const common=new CameraDirector352([a,b],{duration:7});
assert.equal(common.bridges.length,1);assert.equal(common.cuts.length,0);assert.ok(common.assertValid().ok);
const box={min:[-.35,0,-4.55],max:[.35,2.1,-3.45]};
const blocked=new CameraDirector352([a,b],{duration:7,boxes:{world:[box]}});
assert.ok(blocked.assertValid().ok);
const straight=inspectCamera352(t=>({pos:[-2+4*t,1.5,-4],look:[0,1.2,0],fov:48,set:'world'}),0,1,{boxes:{world:[box]},maxSpeed:20,maxTurn:180});
assert.equal(straight.ok,false);assert.ok(straight.issues.some(x=>x.message.includes('solid')));
const cut=new CameraDirector352([a,shot(3,'other',[50,1.5,-4],[51,1.2,0],'new-set')],{duration:7});
assert.equal(cut.bridges.length,0);assert.equal(cut.cuts.length,1);assert.ok(cut.assertValid().ok);
assert.throws(()=>new CameraDirector352([a,{...b,mode:'cut'}],{duration:7}),/needs a reason/);
assert.throws(()=>new CameraDirector352([a,{...b,set:'new-set',mode:'glide'}],{duration:7}),/disconnected/);
const jump=inspectCamera352(t=>({pos:t<1?[-2,1.5,-4]:[2,1.5,-4],look:[0,1.2,0],fov:48,set:'world'}),0,2);
assert.equal(jump.ok,false);assert.ok(jump.issues.some(x=>x.message.includes('too fast')));
assert.throws(()=>new CameraDirector352([a,b],{duration:7,maxSpeed:.1}),/cannot bridge/);
const emu=createEmuDirector352();const report=emu.assertValid();
assert.equal(emu.bridges.length,1);assert.equal(emu.cuts.length,2);
assert.ok(report.samples>=1200&&report.maxSpeed<6.5&&report.maxTurn<40);
for(const t of [0,1.53,2.65,2.93,4.33,6.35,8.05,9.99]){
 const s=emu.at(t);emu.at(9.9);emu.at(.1);assert.deepEqual(emu.at(t),s);
}
console.log('3.5.2: shared bridge, obstacle detour, declared set cut, jump rejection, impossible-route rejection, framing, Emu preflight and order independence passed.',JSON.stringify({samples:report.samples,maxSpeed:report.maxSpeed,maxTurn:report.maxTurn,maxZoom:report.maxZoom,bridges:emu.bridges,cuts:emu.cuts}));
