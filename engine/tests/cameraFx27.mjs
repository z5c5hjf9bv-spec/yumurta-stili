import assert from 'node:assert/strict';
import {cameraState} from '../src/continuity252.js';
import {cameraEffects} from '../src/cameraFx27.js';
const events=[{type:'surprise',at:9.1,strength:1}];
const state=t=>cameraEffects(t,cameraState(t),events);
const vec=v=>[...v.pos.toArray(),...v.look.toArray(),v.fov,v.roll,v.focus,v.focusPull,v.blur];
let maxShake=0,minFovDelta=0,blurCount=0;
for(let i=0;i<1200;i++){
 const t=i/120,b=cameraState(t),v=state(t);
 assert.ok(vec(v).every(Number.isFinite));
 assert.ok(v.pos.distanceTo(b.pos)<.08,'bounded shake');
 assert.ok(Math.abs(v.roll)<=3);
 assert.ok(v.focus>1&&v.fov>=32&&v.fov<=65);
 assert.deepEqual(vec(v),vec(state(t)),'deterministic at same time');
 if(t<=9.1){assert.ok(v.pos.distanceTo(b.pos)<1e-10,'no position change before event');assert.equal(v.fov,b.fov);}
 if(t>9.46){assert.ok(v.pos.distanceTo(b.pos)<1e-8,'shake ends');assert.equal(v.blur,0);}
 maxShake=Math.max(maxShake,v.pos.distanceTo(b.pos));minFovDelta=Math.min(minFovDelta,v.fov-b.fov);
 if(v.blur)blurCount++;
}
assert.ok(maxShake>.02&&minFovDelta< -4&&blurCount>0);
for(const t of [9.9,9.12,0,9.25,4,9.1])assert.deepEqual(vec(state(t)),vec(state(t)));
const end=cameraEffects(10.5,cameraState(10),events);
assert.equal(end.focusPull,0);assert.equal(end.blur,0);
console.log('1200 samples verified: bounded shake, lens pulse, recovery and deterministic time sampling.');
