import assert from 'node:assert/strict';
import {motion,cameraState,armPoints,performance,FRONT,START} from '../src/continuity252.js';
assert.equal(motion(0).z,START);
assert.ok(motion(3.5).z>FRONT);
assert.ok(motion(8).z<FRONT-3);
assert.ok(Math.cos(cameraState(0).viewYaw)<-.8);
assert.ok(Math.cos(cameraState(7).viewYaw)<-.99);
assert.ok(Math.abs(Math.cos(cameraState(9).viewYaw))<.001);
assert.ok(Math.cos(cameraState(10).viewYaw)>.99);
const px=1.75/916;let forward=false,backward=false;
for(let f=0;f<1200;f++){
 const t=f/120,m=motion(t),n=motion(t+1/120),c=cameraState(t),d=cameraState(t+1/120);
 assert.ok(n.z<=m.z+1e-8&&Math.abs(n.z-m.z)<.03,'no actor teleport');
 assert.ok(c.pos.distanceTo(d.pos)<.055,'no camera jump');
 assert.ok(c.focus>1&&c.fov>=40&&c.fov<=52);
 if(Math.abs(c.pos.z-FRONT)<.30){assert.ok(Math.abs(c.pos.x)<.65&&c.pos.y<2.1);assert.ok(m.door>1.5);}
 if(m.z<FRONT&&c.pos.z>FRONT){
  const u=(FRONT-c.pos.z)/(c.look.z-c.pos.z);
  const x=c.pos.x+(c.look.x-c.pos.x)*u,y=c.pos.y+(c.look.y-c.pos.y)*u;
  assert.ok(Math.abs(x)<.75&&y<2.2,'clear sightline');
 }
 for(const s of [-1,1]){
  const a=armPoints(t,s,px,performance(t,c.viewYaw).bob);
  assert.ok(a.hand.distanceTo(a.shoulder)<.50);
  if(t>0.5&&t<2.7&&m.speed>.55){
   assert.ok(Math.abs(a.hand.x-a.shoulder.x)<.03,'no sideways swing');
   if(a.hand.z-a.shoulder.z<-.06)forward=true;
   if(a.hand.z-a.shoulder.z>.06)backward=true;
  }
 }
}
assert.ok(forward&&backward,'sagittal arm movement in both directions');
console.log('1200 continuity samples: facing, camera orbit, doorway, forward/back arm swing verified.');
