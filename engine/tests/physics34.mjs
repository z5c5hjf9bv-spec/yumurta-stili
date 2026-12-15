import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DT,FLOOR,STAND,RELEASE,GRAB,gripCenter,armTarget,aimArm,bakeSpheres,workshopPhysics} from '../src/physics34.js';
import {armPoints,performance,motion,cameraState} from '../src/continuity252.js';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b}));
const sim=workshopPhysics(),again=workshopPhysics();
assert.ok(sim.baked.contacts>0,'balls should collide');
assert.ok(sim.baked.groundHits>0,'balls should hit floor');
const initial=sim.sample(RELEASE),end=sim.sample(12);
assert.ok(end[1].p.x>initial[1].p.x+.05,'second ball should move');
assert.ok(end[0].q.angleTo(new THREE.Quaternion())>.05,'rolling quaternion must change');
for(let i=0;i<sim.baked.frames.length;i++){
 const [a,b]=sim.baked.frames[i];
 assert.ok(a.p.y>=FLOOR+.11-1e-6&&b.p.y>=FLOOR+.1-1e-6);
 assert.ok(a.p.distanceTo(b.p)>=.21-1e-6);
 near(a.q.length(),1);near(b.q.length(),1);
 assert.deepEqual(a.p.toArray(),again.baked.frames[i][0].p.toArray());
 assert.ok(a.p.toArray().every(Number.isFinite));
}
const stand=bakeSpheres([{p:[.44,1.35,-6.91],radius:.11}],{duration:2,boxes:[STAND]});
assert.ok(stand.boxHits>0);near(stand.sample(2)[0].p.y,.89,.006);
const momentum=bakeSpheres([{p:[0,1,0],v:[1,0,0],radius:.1,mass:2,restitution:1},{p:[.23,1,0],radius:.1,mass:1,restitution:1}],{duration:.1,floor:-20});
const impact=momentum.sample(.1);near(2*impact[0].v.x+impact[1].v.x,2);near(impact[0].v.x,1/3);near(impact[1].v.x,4/3);
const px=1.75/916;
for(let i=0;i<=Math.ceil((RELEASE-GRAB)/DT);i++){
 const t=Math.min(RELEASE,GRAB+i*DT),p=performance(t,cameraState(t).viewYaw);
 const base=armPoints(t,1,px,p.bob);
 const a=aimArm(base.shoulder,armTarget(t,base.hand),120*px,112*px);
 near(a.elbow.distanceTo(a.shoulder),120*px);near(a.elbow.distanceTo(a.hand),112*px);
 assert.ok(a.hand.distanceTo(gripCenter(t).add(new THREE.Vector3(-.10,0,0)))<.025,'held ball too far from grip');
}
assert.ok(sim.sample(RELEASE-.000001)[0].p.distanceTo(sim.sample(RELEASE)[0].p)<.00001);
console.log('3.4 physics: deterministic fixed steps, floor and stand contacts, mass-dependent impulse, rolling, grip and release continuity verified.');
