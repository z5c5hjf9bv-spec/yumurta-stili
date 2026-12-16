// 3.5: deterministic weight transfer, planted feet, fixed-length limbs and gesture envelopes.
import * as THREE from 'three';
import {smoother} from './camera.js';
import {footAt,PlantedLegs} from './acting24.js';
import {SwingArms} from './continuity252.js';
import {aimArm} from './physics34.js';
import {blinkAt} from './toon.js';
export const START_Z=3.0,ACTOR_X=-1.05,STRIDE=.83;
const clamp=x=>Math.max(0,Math.min(1,x));
export function farmerMotion(t){
 const u=clamp((t-2.65)/3.45);
 // Evaluate the final half in complementary form to avoid overshoot at rest.
 const progress=u<=.5?smoother(u):1-smoother(1-u);
 const distance=3*STRIDE*progress;
 const speed=3*STRIDE*30*u*u*(1-u)*(1-u)/3.45;
 const moving=clamp(speed/.48),phase=distance/STRIDE*2*Math.PI;
 // Centre of mass shifts toward the stance leg; breathing remains during idle.
 const shift=.033*Math.cos(phase)*moving;
 const attention=smoother((t-5.65)/.55);
 const shock=smoother((t-6.65)/.14)*(1-smoother((t-6.9)/.65));
 const settle=smoother((t-7.5)/.65);
 return {x:ACTOR_X+shift,z:START_Z-distance,y:.026,distance,speed,moving,phase,attention,shock,settle,
  bob:3.0*Math.sin(2.1*t)*(1-moving)+moving*(7-9*Math.cos(phase*2))+shock*10,
  tilt:2.1*Math.sin(phase-.45)*moving-5*attention+9*shock-3*settle};
}
export function farmerPose(t,m,viewYaw){
 return {noLegs:true,noArmL:true,noArmR:true,hair341:true,viewYaw,
  bob:m.bob,tilt:m.tilt,lean:0,expr:m.shock>.30?'surprised':m.attention>.5?'worried':'neutral',
  brow:m.attention*.65+m.shock*1.35,look:.15+m.attention*.45,lookY:.13*m.attention,
  blink:blinkAt(t,7,[6.68]),lit:-1,rim:{color:'#ffe5ac',a:.16}};
}
export function farmerArm(t,m,s,px){
 const shoulder=new THREE.Vector3(m.x+s*65*px,m.y+(1000-356-m.bob)*px,m.z);
 const f=footAt(m.distance,s,m.speed);
 const swing=clamp(.5+(f.forward-m.distance)/.7)*2-1;
 const theta=-swing*m.moving*.55,bend=.20+m.moving*.12;
 const hand=shoulder.clone().add(new THREE.Vector3(s*.024,-120*px*Math.cos(theta)-112*px*Math.cos(theta+bend),-120*px*Math.sin(theta)-112*px*Math.sin(theta+bend)));
 const w=s===1?m.attention*(1-m.settle*.40):m.shock*.70;
 hand.lerp(shoulder.clone().add(new THREE.Vector3(s*.27,.10+m.shock*.10,-.27)),w);
 return aimArm(shoulder,hand,120*px,112*px);
}
export function farmerLeg(m,s,px){
 const f=footAt(m.distance,s,m.speed);
 const hip=new THREE.Vector3(m.x+s*36*px,m.y+(1000-628-m.bob*.5)*px,m.z);
 const foot=new THREE.Vector3(ACTOR_X+s*.082,m.y+.028+f.lift,START_Z-f.forward);
 const d=foot.clone().sub(hip),length=d.length(),axis=d.clone().normalize();
 const bend=new THREE.Vector3(0,0,-1).addScaledVector(axis,axis.z).normalize();
 // Slightly longer legs than max hip-to-ankle reach; avoid stretching.
 const L=.425;
 const knee=hip.clone().lerp(foot,.5).addScaledVector(bend,Math.sqrt(Math.max(0,L*L-length*length/4)));
 const pitch=f.planted?0:Math.sin(m.phase+s*Math.PI/2)*.24;
 return {hip,knee,foot,pitch,planted:f.planted};
}
export class NaturalLegs35 extends PlantedLegs{
 updateMotion(m){
  for(const s of [-1,1]){
   const p=this.parts.get(s),{hip,knee,foot,pitch}=farmerLeg(m,s,this.actor.px);
   this.bone(p.upper,hip,knee);this.bone(p.lower,knee,foot);
   this.transform(p.knee,knee,new THREE.Vector3(1,1,1),new THREE.Quaternion());
   this.transform(p.shoe,foot.clone().add(new THREE.Vector3(0,-.002,-.033)),new THREE.Vector3(.047,.026,.087),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pitch));
  }
 }
}
export class NaturalArms35 extends SwingArms{
 updateMotion(t,m,pose){this.update(t,pose,s=>farmerArm(t,m,s,this.actor.px));}
}
