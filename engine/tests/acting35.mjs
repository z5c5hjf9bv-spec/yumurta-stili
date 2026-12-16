import assert from 'node:assert/strict';
import {farmerMotion,farmerArm,farmerLeg,ACTOR_X,START_Z} from '../src/acting35.js';
import {emuState,emuFoot} from '../src/emu35.js';
import {shotAt} from '../../stories/emu-savasi-35-test/story.js';
const px=1.75/916,near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b}));
let prev=null,lastFeet=new Map(),maxShift=0;
for(let i=0;i<=1200;i++){
 const t=i/120,m=farmerMotion(t);
 maxShift=Math.max(maxShift,Math.abs(m.x-ACTOR_X));
 assert.ok(m.speed>=0&&m.speed<1.6);
 const cam=shotAt(t);
 assert.ok(cam.pos.toArray().every(Number.isFinite)&&cam.pos.y>1&&cam.pos.distanceTo(cam.look)>1);
 for(const side of [-1,1]){
  const a=farmerArm(t,m,side,px),l=farmerLeg(m,side,px);
  near(a.shoulder.distanceTo(a.elbow),120*px);
  near(a.hand.distanceTo(a.elbow),112*px);
  near(l.hip.distanceTo(l.knee),.425);near(l.foot.distanceTo(l.knee),.425);
  assert.ok(l.foot.y>=.054-1e-8);
  const old=lastFeet.get(side);
  if(old&&old.planted&&l.planted&&old.foot.distanceTo(l.foot)<.2)near(old.foot.distanceTo(l.foot),0);
  lastFeet.set(side,l);
 }
 if(prev)assert.ok(m.distance>=prev.distance&&m.distance-prev.distance<.02);
 prev=m;
 for(let b=0;b<9;b++){
  const e=emuState(t,b);
  for(const s of [-1,1]){
   const f=emuFoot(t,b,s);assert.ok(f.y>=.065-1e-8&&Math.abs(f.z-e.z)<.5);
   const p=emuFoot(Math.max(0,t-1/120),b,s);
   if(p.planted&&f.planted&&Math.abs(p.z-f.z)<.2)near(p.z,f.z);
  }
 }
}
assert.ok(maxShift>.02);near(farmerMotion(10).distance,2.49);
assert.ok(farmerMotion(6.85).shock>.5);
console.log('3.5: 1201 samples, fixed limb lengths, planted feet, weight transfer, emu gait and camera checks passed.');
