// 3.4 bounded, deterministic sphere physics for offline segmented rendering.
// Units: metres, seconds, kilograms. Bake at 240 Hz, interpolate absolute time.
// Supports sphere/floor, sphere/AABB, and sphere/sphere contacts. No general
// convex rigid bodies or constraint joints yet.
import * as THREE from 'three';
import {smoother} from './camera.js';
export const DT=1/240,GRAVITY=9.81,RELEASE=10.10,GRAB=8.75,FLOOR=.025;
export const START_BALL=new THREE.Vector3(.44,.89,-6.91);
export const STAND={min:[.29,.025,-7.06],max:[.59,.78,-6.76]};
const V=a=>new THREE.Vector3(...a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function gripCenter(t){
 if(t<=GRAB)return START_BALL.clone();
 const u=smoother((t-GRAB)/.80);
 const p=START_BALL.clone().lerp(new THREE.Vector3(.19,1.10,-7.18),u);
 const push=clamp((t-(RELEASE-.20))/.20,0,1);
 p.x+=.10*push*push;
 return p;
}
export function armTarget(t,defaultHand){
 const w=smoother((t-8.15)/.60)*(1-smoother((t-RELEASE)/.32));
 return defaultHand.clone().lerp(gripCenter(Math.min(t,RELEASE)).add(new THREE.Vector3(-.10,0,0)),w);
}
export function aimArm(shoulder,hand,upper,lower){
 const dir=hand.clone().sub(shoulder),distance=clamp(dir.length(),Math.abs(upper-lower)+.0001,upper+lower-.0001);
 if(dir.lengthSq()<1e-10)dir.set(0,-1,0);else dir.normalize();
 const end=shoulder.clone().addScaledVector(dir,distance);
 const a=(upper*upper-lower*lower+distance*distance)/(2*distance);
 const bend=new THREE.Vector3(0,-1,0).addScaledVector(dir,dir.y);
 if(bend.lengthSq()<1e-9)bend.set(0,0,1).addScaledVector(dir,-dir.z);
 bend.normalize();
 const elbow=shoulder.clone().addScaledVector(dir,a).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-a*a)));
 return {shoulder,elbow,hand:end};
}
function body({p,v=[0,0,0],radius=.11,mass=.25,restitution=.32}){
 return {p:V(p),v:V(v),r:radius,im:1/mass,e:restitution,q:new THREE.Quaternion(),ground:false};
}
function staticContact(b,n,depth){
 b.p.addScaledVector(n,depth);
 const vn=b.v.dot(n);
 if(vn<0)b.v.addScaledVector(n,-(1+(Math.abs(vn)<.15?0:b.e))*vn);
 if(n.y>.9)b.ground=true;
}
function boxContact(b,box){
 const q=b.p.clone().clamp(box.min,box.max),d=b.p.clone().sub(q),len=d.length();
 if(len>=b.r)return false;
 if(len>1e-8){staticContact(b,d.multiplyScalar(1/len),b.r-len);return true;}
 const f=[b.p.x-box.min.x,box.max.x-b.p.x,b.p.y-box.min.y,box.max.y-b.p.y,b.p.z-box.min.z,box.max.z-b.p.z];
 let k=0;for(let i=1;i<6;i++)if(f[i]<f[k])k=i;
 const n=new THREE.Vector3().setComponent(Math.floor(k/2),k%2?1:-1);
 staticContact(b,n,b.r+f[k]);return true;
}
function pairContact(a,b){
 const d=b.p.clone().sub(a.p),len=d.length(),rr=a.r+b.r;
 if(len>=rr)return false;
 const n=len>1e-8?d.multiplyScalar(1/len):new THREE.Vector3(1,0,0),den=a.im+b.im;
 const push=(rr-len)/den;
 a.p.addScaledVector(n,-push*a.im);b.p.addScaledVector(n,push*b.im);
 const closing=b.v.clone().sub(a.v).dot(n);
 if(closing<0){
  const j=-(1+Math.min(a.e,b.e))*closing/den;
  a.v.addScaledVector(n,-j*a.im);b.v.addScaledVector(n,j*b.im);
 }
 return true;
}
export function bakeSpheres(spec,{duration=2.5,floor=FLOOR,boxes=[]}={}){
 const b=spec.map(body),obstacles=boxes.map(x=>({min:V(x.min),max:V(x.max)})),frames=[];
 let contacts=0,groundHits=0,boxHits=0;
 const save=()=>frames.push(b.map(o=>({p:o.p.clone(),q:o.q.clone(),v:o.v.clone()})));
 save();
 for(let i=0;i<Math.ceil(duration/DT);i++){
  for(const o of b){o.ground=false;o.v.y-=GRAVITY*DT;o.p.addScaledVector(o.v,DT);}
  for(let k=0;k<4;k++){
   for(const o of b){
    if(o.p.y<floor+o.r){staticContact(o,new THREE.Vector3(0,1,0),floor+o.r-o.p.y);groundHits++;}
    for(const box of obstacles)if(boxContact(o,box))boxHits++;
   }
   for(let j=0;j<b.length;j++)for(let l=j+1;l<b.length;l++)if(pairContact(b[j],b[l]))contacts++;
  }
  for(const o of b)if(o.ground){
   const f=Math.exp(-1.35*DT);o.v.x*=f;o.v.z*=f;
   const speed=Math.hypot(o.v.x,o.v.z);
   if(speed>.015){const axis=new THREE.Vector3(o.v.z,0,-o.v.x).normalize();o.q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,speed*DT/o.r));}
   else{o.v.x=o.v.z=0;}
  }
  save();
 }
 return {frames,contacts,groundHits,boxHits,sample(t){
  const f=clamp(t/DT,0,frames.length-1),i=Math.floor(f),j=Math.min(i+1,frames.length-1),u=f-i;
  return frames[i].map((o,k)=>({p:o.p.clone().lerp(frames[j][k].p,u),q:o.q.clone().slerp(frames[j][k].q,u),v:o.v.clone().lerp(frames[j][k].v,u)}));
 }};
}
export function workshopPhysics(){
 const second=[.92,FLOOR+.10,-7.18];
 const baked=bakeSpheres([
  {p:gripCenter(RELEASE).toArray(),v:[1,0,0],radius:.11,mass:.32,restitution:.34},
  {p:second,radius:.10,mass:.18,restitution:.30}
 ],{duration:2.5,boxes:[STAND]});
 return {baked,sample(t){
  if(t<RELEASE)return [{p:gripCenter(t),q:new THREE.Quaternion()},{p:V(second),q:new THREE.Quaternion()}];
  return baked.sample(t-RELEASE);
 }};
}
