// One continuous exterior/interior model with a genuine open doorway.
import * as THREE from 'three';
import {box,oval,mesh,material} from './world2.js';
import {workshop29} from './workshop29.js';
import {windowWall,addDeskLamp} from './lighting29.js';
import {FRONT,DOOR_WIDTH} from './continuity252.js';
export function connectedHouse29(scene,{wood,stone,metal,finishes={}}){
 const room=new THREE.Group();room.position.z=FRONT-5;scene.add(room);
 workshop29(room,{wood,stone,metal,frontGap:.26,finishes});
 const plaster=finishes.plaster??material('#ddc9a7'),roof=finishes.roof??material('#894e39'),trim=material('#634632'),glass=material('#7298ad',.34);
 const side=(9-DOOR_WIDTH)/2;
 for(const s of [-1,1]){
  const x=s*(DOOR_WIDTH/2+side/2);
  const frontPanel=new THREE.Group();frontPanel.position.x=x;scene.add(frontPanel);
  windowWall(frontPanel,{width:side,height:4,center:s*2.7-x,bottom:1.35,openingWidth:1.44,openingHeight:1.40,z:FRONT,wall:plaster,wood});
  box(scene,side,.16,.28,x,.08,FRONT,stone);
  box(scene,.18,2.50,.34,s*1.08,1.25,FRONT,trim);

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
 addDeskLamp(scene,wood,metal);
 return pivot;
}
