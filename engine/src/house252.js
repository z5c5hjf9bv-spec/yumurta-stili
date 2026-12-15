// One continuous exterior/interior model with a genuine open doorway.
import * as THREE from 'three';
import {box,oval,mesh,material} from './world2.js';
import {workshop} from './workshop25.js';
import {FRONT,DOOR_WIDTH} from './continuity252.js';
export function connectedHouse(scene,{wood,stone,metal}){
 const room=new THREE.Group();room.position.z=FRONT-5;scene.add(room);
 workshop(room,{wood,stone,metal,frontGap:.26});
 const plaster=material('#ddc9a7'),roof=material('#894e39'),trim=material('#634632'),glass=material('#7298ad',.34);
 const side=(9-DOOR_WIDTH)/2;
 for(const s of [-1,1]){
  const x=s*(DOOR_WIDTH/2+side/2);
  box(scene,side,4,.22,x,2,FRONT,plaster);
  box(scene,side,.16,.28,x,.08,FRONT,stone);
  box(scene,.18,2.50,.34,s*1.08,1.25,FRONT,trim);
  box(scene,1.44,1.40,.15,s*2.7,2.05,FRONT+.15,wood);
  box(scene,1.18,1.16,.16,s*2.7,2.05,FRONT+.19,glass);
  box(scene,.055,1.20,.18,s*2.7,2.05,FRONT+.23,wood);
  box(scene,1.22,.055,.18,s*2.7,2.05,FRONT+.23,wood);
  box(scene,1.58,.12,.32,s*2.7,1.33,FRONT+.20,stone);
 }
 box(scene,2.0,1.42,.22,0,3.29,FRONT,plaster);
 box(scene,2.25,.18,.34,0,2.49,FRONT,trim);
 // Threshold flush with the room floor.
 box(scene,2.0,.05,.52,0,0,FRONT,stone);
 // Roof built above the visible room, so the camera never needs to hide it.
 const rise=1.6,run=4.8,ang=Math.atan2(rise,run),len=Math.hypot(run,rise);
 for(const s of [-1,1]){
  const r=box(scene,len,.18,10.6,s*run/2,4+rise/2,FRONT-5,roof);r.rotation.z=-s*ang;
  box(scene,.16,.22,10.65,s*run,4,FRONT-5,wood);
 }
 const shape=new THREE.Shape();shape.moveTo(-4.5,0);shape.lineTo(4.5,0);shape.lineTo(0,rise);shape.closePath();
 for(const z of [FRONT,FRONT-10])mesh(scene,new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:false}),plaster,0,4,z-.10);
 const pivot=new THREE.Group();pivot.position.set(-.98,0,FRONT);scene.add(pivot);
 box(pivot,1.94,2.38,.11,.97,1.22,0,wood);
 for(const x of [.48,1.46])box(pivot,.045,2.24,.15,x,1.22,0,trim);
 for(const y of [.23,2.18])box(pivot,1.89,.09,.16,.97,y,0,trim);
 oval(pivot,1.32,1.10,.10,[.065,.065,.045],metal);
 oval(pivot,1.32,1.10,-.10,[.065,.065,.045],metal);
 const lamp=new THREE.PointLight('#ffd29b',18,7,2);lamp.position.set(0,3.25,FRONT-3);scene.add(lamp);
 oval(scene,0,3.53,FRONT-3,[.16,.11,.16],new THREE.MeshStandardMaterial({color:'#fff1d0',emissive:'#ffbc71',emissiveIntensity:1.2}));
 return pivot;
}
