// Seeded low-poly foliage, batched by type. No external assets or paid APIs.
import * as THREE from 'three';
import {rng} from './paint.js';
import {beam,material} from './world2.js';

export function grove(parent,trees,{seed=4}={}){
 const R=rng(seed),bark=material('#736049'),leaf=material('#ffffff',.98);
 const crownGeo=new THREE.IcosahedronGeometry(1,1);
 const pos=crownGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const a=1+.09*Math.sin(x*13+y*8+z*6);
  pos.setXYZ(i,x*a,y*a,z*a);
 }crownGeo.computeVertexNormals();
 const clusters=[],tmp=new THREE.Object3D(),col=new THREE.Color();
 for(const [x,z,height=4.2] of trees){
  const k=height/4.2,top=[x+.14*k,height*.83,z-.12*k];
  beam(parent,[x,0,z],[x+.06*k,height*.52,z],.18*k,bark,.105*k);
  beam(parent,[x+.06*k,height*.52,z],top,.105*k,bark,.045*k);
  for(let b=0;b<8;b++){
   const angle=b*2.39996+R()*.4,rad=(.72+R()*.78)*k;
   const yy=height*(.57+R()*.31),xx=x+Math.cos(angle)*rad,zz=z+Math.sin(angle)*rad;
   const end=[xx,yy,zz];beam(parent,[x+.04*k,height*(.30+R()*.18),z],end,.062*k,bark,.018*k);
   for(let j=0;j<9;j++){
    const a=R()*Math.PI*2,r=R()*.68*k;
    clusters.push([xx+Math.cos(a)*r,yy+(R()-.35)*.75*k,zz+Math.sin(a)*r,(.30+R()*.28)*k,(.26+R()*.30)*k,(.30+R()*.32)*k]);
   }
  }
  clusters.push([x, height*.94,z,.65*k,.54*k,.65*k]);
 }
 const leaves=new THREE.InstancedMesh(crownGeo,leaf,clusters.length);
 clusters.forEach(([x,y,z,sx,sy,sz],i)=>{
  tmp.position.set(x,y,z);tmp.rotation.set(R()*.8,R()*6.28,R()*.7);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();leaves.setMatrixAt(i,tmp.matrix);
  col.setHSL(.23+R()*.065,.36+R()*.18,.28+R()*.22);leaves.setColorAt(i,col);
 });
 leaves.castShadow=true;leaves.receiveShadow=true;leaves.computeBoundingSphere();parent.add(leaves);
 return leaves;
}
export function scatterDetails(parent,{count=450,seed=8}={}){
 const R=rng(seed),a=new THREE.Object3D(),col=new THREE.Color();
 const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),material('#ffffff'),count);
 for(let i=0;i<count;i++){
  const z=4-R()*19,x=(R()<.5?-1:1)*(1.08+R()*3.5),s=.025+R()*.07;
  a.position.set(x,s*.27,z);a.scale.set(s*(1+R()),s*.55,s);a.rotation.set(0,R()*6.28,R());a.updateMatrix();stones.setMatrixAt(i,a.matrix);
  col.setHSL(.075+R()*.045,.1+R()*.16,.28+R()*.25);stones.setColorAt(i,col);
 }stones.receiveShadow=true;stones.computeBoundingSphere();parent.add(stones);
 const blossoms=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.065,0),material('#ffffff'),180);
 for(let i=0;i<180;i++){
  const x=(R()<.5?-1:1)*(2.6+R()*3.1),z=2-R()*12;
  a.position.set(x,.12+R()*.18,z);a.rotation.set(R(),R(),R());a.scale.set(1,.65,1);a.updateMatrix();blossoms.setMatrixAt(i,a.matrix);
  col.set(R()<.65?'#e6c46e':'#f1e4c3');blossoms.setColorAt(i,col);
 }blossoms.receiveShadow=true;blossoms.computeBoundingSphere();parent.add(blossoms);
}
