// Stylized 3D emu, built from reusable geometry. Absolute-time grounded gait.
import * as THREE from 'three';
import {mesh,material} from './world2.js';
const TAU=Math.PI*2;
const ease=u=>u*u*(3-2*u);
const R=.70;
export function emuState(t,i=0){
 const x=1.55+(i%3)*1.48+Math.floor(i/3)*.65,z=1.1-Math.floor(i/3)*2.1-(i%3)*.76;
 const speed=.52+(i%4)*.11,d=t*speed,phase=d/R*TAU+i*.63;
 return {x,z:z-d,d,speed,phase,scale:.91+(i%4)*.055};
}
export function emuFoot(t,i,side){
 const m=emuState(t,i),offset=side<0?0:.5;
 const cycle=m.d/R+offset,k=Math.floor(cycle),u=cycle-k,stance=.65;
 const contact=(k-offset+stance*.5)*R;
 const swing=Math.max(0,(u-stance)/(1-stance));
 const along=contact+R*ease(swing);
 return {x:m.x+side*.155*m.scale,y:.065+Math.sin(Math.PI*swing)*.13*m.scale,z:m.z+m.d-along,planted:u<=stance};
}
export class Emu35{
 constructor(scene,i){
  this.i=i;this.group=new THREE.Group();scene.add(this.group);
  const brown=material('#776758',.96),dark=material('#50463e',.94),feather=material('#94816b',.98),neckMat=material('#777c82',.87),headMat=material('#474d51',.85),beak=material('#514c42',.82),legMat=material('#756d5e',.83);
  const sphere=(parent,mat,s,x=0,y=0,z=0)=>{const a=mesh(parent,new THREE.SphereGeometry(1,20,14),mat,x,y,z);a.scale.set(...s);return a;};
  this.body=new THREE.Group();this.group.add(this.body);
  sphere(this.body,brown,[.34,.40,.56]);
  for(let k=0;k<8;k++){const a=k*2.39996;const f=sphere(this.body,k%3?feather:dark,[.12,.18,.38],Math.sin(a)*.23,Math.cos(a)*.24,.15);f.rotation.x=-.24;f.rotation.z=Math.sin(a)*.34;}
  sphere(this.body,dark,[.22,.19,.28],0,.04,.45);
  this.neck=new THREE.Group();this.body.add(this.neck);this.neck.position.set(0,.19,-.37);
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.25,-.10),new THREE.Vector3(0,.53,-.075),new THREE.Vector3(0,.78,-.16)]);
  mesh(this.neck,new THREE.TubeGeometry(curve,20,.088,12,false),neckMat);
  const skull=new THREE.Group();skull.position.set(0,.80,-.17);this.neck.add(skull);
  sphere(skull,headMat,[.125,.135,.17]);sphere(skull,beak,[.075,.046,.15],0,-.025,-.18);
  for(const s of [-1,1]){sphere(skull,material('#b58d50',.45),[.023,.028,.028],s*.111,.028,-.066);sphere(skull,material('#17171a',.28),[.014,.016,.016],s*.129,.028,-.068);}
  this.legs=[];
  for(const s of [-1,1]){
   const upper=mesh(scene,new THREE.CylinderGeometry(.047,.064,1,10),legMat),lower=mesh(scene,new THREE.CylinderGeometry(.029,.039,1,10),legMat);
   const joint=sphere(scene,legMat,[.043,.043,.043]),foot=new THREE.Group();scene.add(foot);
   for(const k of [-1,0,1]){const toe=sphere(foot,legMat,[.021,.020,.10],k*.038,0,-.06);toe.rotation.y=k*-.34;}
   this.legs.push({s,upper,lower,joint,foot});
  }
 }
 update(t){
  const m=emuState(t,this.i),sc=m.scale,bodyY=(.99+.025*Math.cos(m.phase*2))*sc;
  this.group.position.set(m.x,0,m.z);this.group.scale.setScalar(sc);this.body.position.y=bodyY/sc;
  this.body.rotation.x=.035*Math.sin(m.phase);this.body.rotation.z=.035*Math.cos(m.phase);
  this.neck.rotation.x=.10*Math.sin(m.phase-.6)+.06*Math.sin(t*1.6+this.i);
  const bone=(o,a,b)=>{const d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.set(sc,d.length(),sc);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());};
  for(const {s,upper,lower,joint,foot} of this.legs){
   const f=emuFoot(t,this.i,s),ankle=new THREE.Vector3(f.x,f.y+.045,f.z);
   const hip=new THREE.Vector3(m.x+s*.14*sc,bodyY-.19*sc,m.z);
   const delta=ankle.clone().sub(hip),d=delta.length(),axis=delta.clone().normalize(),bend=new THREE.Vector3(0,0,1).addScaledVector(axis,-axis.z).normalize(),L=.43*sc;
   const knee=hip.clone().lerp(ankle,.5).addScaledVector(bend,Math.sqrt(Math.max(0,L*L-d*d/4)));
   bone(upper,hip,knee);bone(lower,knee,ankle);joint.position.copy(knee);foot.position.set(f.x,f.y-.025,f.z);foot.scale.setScalar(sc);
  }
 }
}
