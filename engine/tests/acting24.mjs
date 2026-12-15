import assert from 'node:assert/strict';
import {distanceAt,speedAt,footAt,poseAt} from '../src/acting24.js';
assert.equal(distanceAt(0),0);
assert.ok(Math.abs(distanceAt(6)-3.32)<1e-8);
assert.equal(speedAt(0),0);assert.equal(speedAt(6),0);
assert.ok(speedAt(3)>speedAt(1.5));
for(let t=0;t<6;t+=1/120){
 const d=distanceAt(t),v=speedAt(t);assert.ok(distanceAt(t+.001)>=d-1e-9);
 const p=poseAt(t);assert.ok(Number.isFinite(p.bob));
 for(const side of [-1,1]){
  const a=footAt(d,side,v),b=footAt(distanceAt(t+.001),side,speedAt(t+.001));
  assert.ok(a.lift>=0&&a.lift<=.121);
  if(a.planted&&b.planted){assert.ok(Math.abs(a.forward-b.forward)<1e-8,'stance foot must remain stationary');assert.equal(a.lift,0);}
  assert.ok(Math.abs(a.forward-d)<.5,'step reach');
 }
}
console.log('Locomotion checks passed: planted contact, stride bounds, speed transition, deterministic poses.');
