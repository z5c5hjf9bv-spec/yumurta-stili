// 2.9: actual architectural apertures and motivated indoor lighting.
// Windows are open apertures, rather than opaque emissive meshes: the sun's
// existing shadow map projects their frame/muntin shadows onto real surfaces.
import * as THREE from 'three';
import {box,beam,oval,mesh,material} from './world2.js';
import {smoother} from './camera.js';

export function windowWall(parent,{width,height,center,bottom,openingWidth,openingHeight,z=0,wall,wood}){
 const left=-width/2,right=width/2,a=center-openingWidth/2,b=center+openingWidth/2,top=bottom+openingHeight;
 if(!(a>left&&b<right&&bottom>0&&top<height))throw new Error('Invalid window aperture');
 const panel=(w,h,x,y)=>box(parent,w,h,.22,x,y,z,wall);
 panel(a-left,height,(a+left)/2,height/2);
 panel(right-b,height,(b+right)/2,height/2);
 panel(openingWidth,bottom,center,bottom/2);
 panel(openingWidth,height-top,center,(height+top)/2);
 const edge=.095,depth=.34;
 for(const x of [a+edge/2,b-edge/2,center])box(parent,edge,openingHeight,depth,x,bottom+openingHeight/2,z,wood);
 for(const y of [bottom+edge/2,top-edge/2,bottom+openingHeight/2])box(parent,openingWidth,edge,depth,center,y,z,wood);
 box(parent,openingWidth+.23,.12,.52,center,bottom-.06,z,wood);
 return {a,b,bottom,top,center,z};
}

export const LAMP=Object.freeze({x:1.04,y:1.66,z:-8.75});
export function addDeskLamp(scene,wood,metal){
 const x=LAMP.x,z=LAMP.z;
 const green=material('#476d59',.5,.15),brass=material('#a98b54',.38,.42);
 box(scene,.82,.12,.76,x,.92,z,wood);
 for(const dx of [-.32,.32])for(const dz of [-.29,.29])box(scene,.085,.86,.085,x+dx,.43,z+dz,wood);
 oval(scene,x+.14,1.015,z-.12,[.15,.035,.15],brass);
 beam(scene,[x+.14,1.04,z-.12],[x+.14,1.45,z-.12],.027,brass);
 beam(scene,[x+.14,1.45,z-.12],[x,1.80,z],.024,metal);
 const origin=new THREE.Vector3(x,LAMP.y,z),target=new THREE.Vector3(.13,.88,-7.52);
 const axis=origin.clone().sub(target).normalize();
 const shade=mesh(scene,new THREE.ConeGeometry(.22,.24,24,1,true),green,...origin.clone().addScaledVector(axis,.10).toArray());
 shade.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
 shade.material.side=THREE.DoubleSide;shade.castShadow=false;
 const bulb=oval(scene,x,LAMP.y,z,[.083,.055,.083],new THREE.MeshStandardMaterial({color:'#fff4d7',emissive:'#ffbc63',emissiveIntensity:2.1,roughness:.4}));
 bulb.castShadow=false;
 const spot=new THREE.SpotLight('#ffd19a',13.5,5,Math.PI*.245,.67,2);
 spot.position.copy(origin).addScaledVector(axis,-.09);spot.target.position.copy(target);
 spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=.12;spot.shadow.camera.far=5;
 spot.shadow.bias=-.00015;spot.shadow.normalBias=.006;spot.shadow.radius=3;
 scene.add(spot,spot.target);
 const bounce=new THREE.PointLight('#ffc68a',.65,3,2);bounce.position.copy(origin);scene.add(bounce);
 return {spot,bulb,origin};
}

// Opt-in compensation for the existing 2D character card (MeshBasicMaterial).
// All parameters are spatial and deterministic, independent of render order.
export function lightingAt(actor,cam){
 const indoor=smoother((-actor.z-3.05)/1.20);
 const dist=Math.hypot(actor.x-LAMP.x,actor.y+1.35-LAMP.y,actor.z-LAMP.z);
 const warm=indoor*Math.min(1,1.35/Math.max(.5,dist*dist));
 const tint=[1-indoor*.24+warm*.14,1-indoor*.27+warm*.065,1-indoor*.29-warm*.025];
 const adapted=smoother((-cam.z-3.05)/1.6);
 return {indoor,warm,tint,exposure:1+.16*adapted};
}
