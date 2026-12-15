// Small workshop set, built from reusable geometry. Local coordinates match the garden.
import * as THREE from 'three';
import {box,beam,oval,mesh,material} from './world2.js';
export function workshop(parent,{wood,stone,metal,frontGap=0}){
 const wall=material('#bda98b'),dark=material('#3e4148'),paper=material('#e9d8a8'),red=material('#a74f3c'),green=material('#658b79');
 box(parent,9,.16,10-frontGap,0,-.055,-frontGap/2,wood);
 box(parent,9,4.0,.22,0,2,-5,wall);
 box(parent,.22,4,10,4.5,2,0,wall);
 box(parent,.22,4,10,-4.5,2,0,wall);
 for(const x of [-4.3,4.3]){box(parent,.16,.20,10,x,.15,0,wood);box(parent,.25,.23,10,x,3.8,0,wood);}
 box(parent,9,.20,.16,0,.15,-4.86,wood);
 // Inset window assembly, no cutout required for this stylised set.
 box(parent,2.4,1.8,.18,-2.5,2.45,-4.8,wood);
 box(parent,2.1,1.5,.20,-2.5,2.45,-4.68,new THREE.MeshStandardMaterial({color:'#a7c7d7',emissive:'#809eb0',emissiveIntensity:.35,roughness:.3}));
 box(parent,.08,1.56,.23,-2.5,2.45,-4.55,wood);box(parent,2.15,.08,.23,-2.5,2.45,-4.55,wood);
 box(parent,2.6,.15,.55,-2.5,1.52,-4.55,wood);
 // Rear workbench, drawers and objects.
 box(parent,3.8,.20,1.1,.9,.95,-3.3,wood);
 for(const x of [-.8,2.6])for(const z of [-3.7,-2.9])box(parent,.14,.95,.14,x,.475,z,wood);
 box(parent,1.42,.43,.9,1.83,.66,-3.3,wood);
 for(const x of [1.50,2.17])box(parent,.48,.06,.10,x,.7,-2.79,metal);
 for(let i=0;i<5;i++){const o=box(parent,.23,.43+(i%3)*.10,.28,-.45+i*.25,1.25,-3.50,i%2?red:green);o.rotation.z=(i-2)*.035;}
 box(parent,.61,.09,.43,.9,1.09,-3.09,paper);
 // Wall shelves, labelled-looking books without synthetic writing.
 for(const y of [2.0,2.95]){
  box(parent,2.4,.13,.5,2.35,y,-4.52,wood);
  for(const x of [1.4,3.25])box(parent,.10,.35,.37,x,y-.22,-4.6,wood);
  for(let i=0;i<8;i++){const h=.26+(i%3)*.065;box(parent,.19,h,.30,1.47+i*.22,y+.07+h/2,-4.5,[red,green,paper,dark][i%4]);}
 }
 // Brass desk lamp and a small crate stack off the camera route.
 beam(parent,[2.25,1.08,-3.42],[2.25,1.65,-3.42],.035,metal);
 beam(parent,[2.25,1.65,-3.42],[1.94,1.79,-3.22],.027,metal);
 const shade=mesh(parent,new THREE.ConeGeometry(.25,.23,20),green,1.94,1.73,-3.22);
 shade.rotation.z=.10;
 oval(parent,1.94,1.61,-3.22,[.11,.055,.11],new THREE.MeshStandardMaterial({color:'#fff3cd',emissive:'#ffc77f',emissiveIntensity:1.0}));
 for(let i=0;i<2;i++){box(parent,.85,.58,.75,-3.45,.29+i*.58,-3.55,wood);for(const y of [.08,.5])box(parent,.90,.09,.79,-3.45,i*.58+y,-3.55,metal);}
 return parent;
}
