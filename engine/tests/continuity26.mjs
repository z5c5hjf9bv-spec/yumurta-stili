import assert from 'node:assert/strict';
import {motion,cameraState,FRONT,START} from '../src/continuity26.js';
assert.equal(motion(0).z,START);
assert.ok(motion(3.5).z>FRONT);
assert.ok(motion(8).z<FRONT-3);
for(let f=0;f<1200;f++){
 const t=f/120,m=motion(t),n=motion(t+1/120),c=cameraState(t),d=cameraState(t+1/120);
 assert.ok(n.z<=m.z+1e-8&&Math.abs(n.z-m.z)<.03,'no actor teleport');
 assert.ok(c.pos.distanceTo(d.pos)<.055,'no camera jump');
 assert.ok(c.focus>1&&c.fov>=40&&c.fov<=52);
 // Camera and sightline must fit through doorway when they cross the front wall.
 if(Math.abs(c.pos.z-FRONT)<.30){assert.ok(Math.abs(c.pos.x)<.65&&c.pos.y<2.1);assert.ok(m.door>1.5);}
 if(m.z<FRONT&&c.pos.z>FRONT){
  const u=(FRONT-c.pos.z)/(c.look.z-c.pos.z);
  const x=c.pos.x+(c.look.x-c.pos.x)*u,y=c.pos.y+(c.look.y-c.pos.y)*u;
  assert.ok(Math.abs(x)<.75&&y<2.2,'clear sightline');
 }
}
console.log('1200 continuity samples: actor position, camera velocity, door timing, sightline verified.');
