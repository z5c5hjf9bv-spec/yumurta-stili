import assert from 'node:assert/strict';
import {hairline341,scalpPoint341,hairPaths341} from '../src/hair341.js';
import {cameraState,motion} from '../src/continuity252.js';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b}));
const {PI}=Math,w=278,h=250,v={egg:-.11,nT:1.75,nB:2.3,r:1};
near(hairline341(0,0),-.9);near(hairline341(0,PI),.42);
near(hairline341(PI/2,0),-.24);
for(let i=0;i<=720;i++){
 const yaw=-PI+i*PI/360,asym=Math.sin(yaw)*.08;
 const a=hairPaths341(yaw,w,h,asym,v),b=hairPaths341(yaw+2*PI,w,h,asym,v);
 assert.equal(a.line.length,65);assert.equal(a.outline.length,193);
 for(let j=0;j<a.outline.length;j++){
  const p=a.outline[j],q=b.outline[j];
  assert.ok(p.every(Number.isFinite));near(p[0],q[0]);near(p[1],q[1]);
  assert.ok(Math.abs(p[0])<w*.6&&Math.abs(p[1])<=h*.5+1e-8);
 }
 const mirror=hairPaths341(-yaw,w,h,-asym,v);
 for(let j=0;j<65;j++){near(a.line[j][0],-mirror.line[64-j][0]);near(a.line[j][1],mirror.line[64-j][1]);}
 near(a.outline[0][0],0);near(a.outline[0][1],-h/2);
 near(a.outline.at(-1)[0],0);near(a.outline.at(-1)[1],-h/2);
}
let prev=null;
for(let i=0;i<=1200;i++){
 const t=i/120,m=motion(t),cam=cameraState(t).pos;
 const yaw=Math.atan2(cam.x-m.x,m.z-cam.z),line=hairPaths341(yaw,w,h,Math.sin(yaw)*.08,v).line;
 if(prev)for(let j=0;j<line.length;j++)assert.ok(Math.hypot(line[j][0]-prev[j][0],line[j][1]-prev[j][1])<3,'hairline jump');
 prev=line;
}
console.log('Hair341: fixed scalp, front/back profile, 360 degree wrap, mirrored views and 1201 camera samples verified.');
