// 3.5.4 production gate. New story IDs always use engine-owned camera.
// Frozen compatibility list records pre-3.5.4 stories, never a wildcard.
import * as THREE from 'three';
import {CameraDirector352} from './cameraDirector352.js';
const LEGACY=new Set(["emu-savasi-35-test","emu-savasi-351-camera","emu-savasi-352-director","emu-savasi-353-single-take","graphics-lab-v2","graphics-lab-v21","graphics-lab-v22","graphics-lab-v23","graphics-lab-v24","graphics-lab-v25","graphics-lab-v251","graphics-lab-v252","graphics-lab-v27","graphics-lab-v28-shadows","graphics-lab-v29-lighting","graphics-lab-v30-lowkey","graphics-lab-v31-surfaces","graphics-lab-v32-models","graphics-lab-v33-clarity","graphics-lab-v34-physics","graphics-lab-v341-hair","is-odasi","robotun-ilk-gunu","saskin-soyguncu","yanlis-teslimat-test"]);
const registered=new WeakSet();
const LIMITS=Object.freeze({maxSpeed:6.5,maxTurn:40,maxZoom:45});
const EPS=1e-7;
export function isManagedCamera354(name,policy){
 return !LEGACY.has(name)||policy==='director354';
}
function sameCuts(actual,declared){
 return actual.length===declared.length&&actual.every((c,i)=>{
  const d=declared[i];
  return d&&Number.isFinite(d.time)&&Math.abs(c.time-d.time)<EPS&&c.from===d.from&&c.to===d.to&&c.reason===d.reason&&c.from!==c.to&&typeof d.reason==='string'&&d.reason.trim().length>0;
 });
}
function applyPose(cam,s){
 cam.position.set(...s.pos);cam.up.set(0,1,0);cam.lookAt(...s.look);
 cam.rotateZ((s.roll??0)*Math.PI/180);cam.fov=s.fov;
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
}
function assertShotDescriptions(shots,boxes){
 for(const shot of shots){
  const set=shot.set??'world';
  if(typeof shot.subjects!=='function')throw Error('Camera354: each shot requires subjects(t) world points');
  if(!Object.prototype.hasOwnProperty.call(boxes,set)||!Array.isArray(boxes[set]))throw Error('Camera354: declare obstacle bounds for set '+set+' (empty array if unobstructed)');
  for(const box of boxes[set]){
   if(!Array.isArray(box.min)||!Array.isArray(box.max)||box.min.length!==3||box.max.length!==3||!box.min.every(Number.isFinite)||!box.max.every(Number.isFinite)||box.min.some((v,i)=>v>box.max[i]))throw Error('Camera354: invalid obstacle bounds');
  }
 }
}
export function registerCamera354(ctx,shots,options={}){
 const {duration,boxes,approvedCuts=[],...rest}=options;
 if(!Array.isArray(approvedCuts)||!boxes||typeof boxes!=='object')throw Error('Camera354: explicit boxes and approvedCuts array required');
 if(ctx.cameraDirector)throw Error('Camera354: director already registered');
 assertShotDescriptions(shots,boxes);
 for(const key of Object.keys(LIMITS)){
  const value=rest[key]??LIMITS[key];
  if(!Number.isFinite(value)||value<=0||value>LIMITS[key])throw Error('Camera354: '+key+' exceeds production limit');
 }
 const director=new CameraDirector352(shots.map(s=>({...s,requireFrame:true})),{
  ...rest,...Object.fromEntries(Object.keys(LIMITS).map(k=>[k,rest[k]??LIMITS[k]])),
  boxes,duration,aspect:ctx.W/ctx.H,framing:Math.min(.92,rest.framing??.92),
  hz:120,noSameSetCuts:true,singleTake:approvedCuts.length===0
 });
 if(!sameCuts(director.cuts,approvedCuts))throw Error('Camera354: cuts must match explicitly approved disconnected-set transitions');
 registered.add(director);ctx.cameraDirector=director;return director;
}
function assertFrameSubjects(d,t){
 const s=d.at(t),shot=d.shots.find(x=>x.id===s.shot);
 const points=shot?.subjects(t);
 if(!Array.isArray(points)||!points.length||points.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)))throw Error('Camera354: invalid or empty subject points at '+t);
 return s;
}
export function prepareCamera354(name,story,ctx){
 if(!isManagedCamera354(name,story.CAMERA_POLICY))return null;
 const d=ctx.cameraDirector;
 if(!(d instanceof CameraDirector352)||!registered.has(d))throw Error('Camera354: new stories must register the shared camera using registerCamera354; legacy bypass forbidden');
 if(Math.abs(d.opt.duration-story.DUR)>EPS||Math.abs(d.opt.aspect-ctx.W/ctx.H)>EPS)throw Error('Camera354: timeline/raster mismatch');
 const approved=story.CAMERA_CUTS??[];
 if(!Array.isArray(approved)||!sameCuts(d.cuts,approved)||!d.opt.noSameSetCuts||(!approved.length&&!d.opt.singleTake))throw Error('Camera354: unapproved camera cut');
 const report=d.assertValid();
 // Validate orientation including roll, not merely the look direction.
 const probe=new THREE.PerspectiveCamera(50,ctx.W/ctx.H,.1,400);
 let prev=null,prevT=0,maxRotation=0;
 const count=Math.ceil(story.DUR*120);
 for(let i=0;i<=count;i++){
  const t=i*story.DUR/count,s=assertFrameSubjects(d,t);applyPose(probe,s);
  if(prev&&!approved.some(c=>c.time>prevT&&c.time<=t)){
   const turn=probe.quaternion.angleTo(prev)*180/Math.PI/(t-prevT);
   maxRotation=Math.max(maxRotation,turn);
   if(turn>LIMITS.maxTurn+1e-4)throw Error('Camera354: full orientation jump at '+t);
  }
  prev=probe.quaternion.clone();prevT=t;
 }
 const cuts=approved.map(c=>Object.freeze({...c}));
 const audit=Object.freeze({policy:'director354',samples:report.samples,maxSpeed:report.maxSpeed,maxTurn:report.maxTurn,maxRotation,maxZoom:report.maxZoom,bridges:d.bridges.length,cuts:Object.freeze(cuts)});
 const cam=ctx.cam;
 return {
  audit,
  crossesCut(t,fps){return cuts.some(c=>Math.abs(c.time-t)<=.25/fps)},
  frame(t,draw){
   t=Math.max(0,Math.min(story.DUR,t));
   const s=d.at(t);applyPose(cam,s);ctx.cameraFrame=s;
   const before={p:cam.position.clone(),q:cam.quaternion.clone(),projection:cam.projectionMatrix.elements.slice(),world:cam.matrixWorld.elements.slice(),fov:cam.fov,near:cam.near,far:cam.far,zoom:cam.zoom,aspect:cam.aspect};
   const result=draw(t)||{};cam.updateMatrixWorld(true);
   const scalars=['fov','near','far','zoom','aspect'];
   const bad=cam.position.distanceTo(before.p)>EPS||cam.quaternion.angleTo(before.q)>EPS||
    scalars.some(k=>!Number.isFinite(cam[k])||Math.abs(cam[k]-before[k])>EPS)||
    cam.projectionMatrix.elements.some((v,i)=>!Number.isFinite(v)||Math.abs(v-before.projection[i])>EPS)||
    cam.matrixWorld.elements.some((v,i)=>!Number.isFinite(v)||Math.abs(v-before.world[i])>EPS);
   if(bad)throw Error('Camera354: story.frame attempted to override the validated camera at '+t);
   return {...result,focus:result.focus??s.focus,blur:result.blur??s.blur??0};
  }
 };
}
