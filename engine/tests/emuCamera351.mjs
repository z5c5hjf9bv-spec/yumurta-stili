import assert from 'node:assert/strict';
import * as THREE from 'three';
import {shotAt351,BRIDGE_START,BRIDGE_END} from '../src/emuCamera351.js';
import {shotAt} from '../src/emuCamera35.js';
import {farmerMotion} from '../src/acting35.js';
import {emuState} from '../src/emu35.js';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b}));
const dir=s=>s.look.clone().sub(s.pos).normalize();
for(let i=0;i<=1200;i++){
 const t=i/120,s=shotAt351(t);
 if(t<=BRIDGE_START||t>=BRIDGE_END){
  const old=shotAt(t);near(s.pos.distanceTo(old.pos),0);near(s.look.distanceTo(old.look),0);near(s.fov,old.fov);
 }
}
for(const t of [BRIDGE_START,2.65,BRIDGE_END]){
 const a=shotAt351(t-1e-5),b=shotAt351(t+1e-5);
 assert.ok(a.pos.distanceTo(b.pos)<.001);assert.ok(a.look.distanceTo(b.look)<.001);
 assert.ok(Math.abs(a.fov-b.fov)<.001);
 const c=shotAt351(t),l=c.pos.clone().sub(a.pos).multiplyScalar(1e5),r=b.pos.clone().sub(c.pos).multiplyScalar(1e5);
 assert.ok(l.distanceTo(r)<.01,'camera velocity discontinuity');
}
let prev=null,maxSpeed=0,maxTurn=0;
for(let i=0;i<=336;i++){
 const t=BRIDGE_START+i/120,s=shotAt351(t);
 assert.ok(s.pos.x>-2.65&&s.pos.x<0&&s.pos.y>1&&s.fov>=46&&s.fov<=65);
 assert.ok(s.pos.distanceTo(s.look)>1.5);
 if(prev){
  maxSpeed=Math.max(maxSpeed,s.pos.distanceTo(prev.pos)*120);
  maxTurn=Math.max(maxTurn,dir(s).angleTo(dir(prev))*120*180/Math.PI);
 }
 prev=s;
}
assert.ok(maxSpeed<6&&maxTurn<25,'camera bridge speed or rotation excessive');
const t=2.9,s=shotAt351(t),cam=new THREE.PerspectiveCamera(s.fov,9/16,.1,400);
cam.position.copy(s.pos);cam.lookAt(s.look);cam.updateMatrixWorld(true);
const m=farmerMotion(t),b=emuState(t,0);
for(const p of [new THREE.Vector3(m.x,1.05,m.z),new THREE.Vector3(b.x,1.05,b.z)]){
 const uv=p.project(cam);assert.ok(Math.abs(uv.x)<.85&&Math.abs(uv.y)<.8&&Math.abs(uv.z)<1,'both subjects must be framed in bridge');
}
console.log('3.5.1: original shots retained; continuous camera bridge, matching endpoint velocity, subject framing; max speed',maxSpeed.toFixed(2),'m/s; max rotation',maxTurn.toFixed(2),'deg/s.');
