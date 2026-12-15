// Event-driven camera effects in absolute story time. No random numbers or frame history.
import * as THREE from 'three';
import {smoother} from './camera.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pulse=(d,attack,hold,release)=>smoother(d/attack)*(1-smoother((d-attack-hold)/release));
export function cameraEffects(t,base,events=[],{handheld=0}={}){
 const pos=base.pos.clone(),look=base.look.clone();
 const forward=look.clone().sub(pos).normalize(),right=forward.clone().cross(new THREE.Vector3(0,1,0)).normalize();
 const up=right.clone().cross(forward).normalize();
 let x=0,y=0,roll=base.roll||0,zoom=0,focusPull=0,blur=base.blur||0;
 // Tiny continuous drift; caller controls a smooth gate to keep door crossings stable.
 x+=handheld*.009*Math.sin(t*5.1);y+=handheld*.006*Math.sin(t*4.3+.5);
 roll+=handheld*.14*Math.sin(t*3.2);
 for(const e of events){
  const d=t-e.at,amp=clamp(e.strength??1,0,1.5);
  if(d<0)continue;
  if(e.type==='surprise'){
   const duration=.36;
   if(d<duration){
    const u=d/duration,env=smoother(d/.055)*(1-smoother((d-.07)/.29));
    x+=.053*amp*env*Math.sin(d*2*Math.PI*10);
    y+=.033*amp*env*Math.sin(d*2*Math.PI*8+.8);
    roll+=1.55*amp*env*Math.sin(d*2*Math.PI*8.5);
    if(u>.08&&u<.72)blur=Math.max(blur,2);
   }
   const p=pulse(d,.20,.26,.40);
   zoom+=5.5*amp*p;focusPull+=amp*p;
  }else if(e.type==='push'){
   const p=pulse(d,.24,.18,.45);
   zoom+=3*amp*p;focusPull+=.35*amp*p;
  }
 }
 pos.addScaledVector(right,x).addScaledVector(up,y);
 // Offset the aim only partially so that shake is visible instead of always
 // recentering the actor; keep the base path intact.
 look.addScaledVector(right,x*.26).addScaledVector(up,y*.26);
 look.y+=Math.min(.16,focusPull*.12);
 const fov=clamp(base.fov-zoom,32,65);
 return {...base,pos,look,fov,roll:clamp(roll,-3,3),focus:pos.distanceTo(look),focusPull:clamp(focusPull,0,1),blur};
}
export function applyEffects(cam,v){
 cam.position.copy(v.pos);cam.up.set(0,1,0);cam.lookAt(v.look);
 cam.rotateZ(v.roll*Math.PI/180);cam.fov=v.fov;cam.updateProjectionMatrix();return v;
}
