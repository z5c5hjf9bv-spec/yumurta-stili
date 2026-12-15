import * as THREE from 'three';
import {Toon,blinkAt} from '../../engine/src/toon.js';
import {CamPath,smoother} from '../../engine/src/camera.js';
import {material,box,beam,oval,tree,acting,sky} from '../../engine/src/world2.js';
import {surface2,grass2} from '../../engine/src/surface2.js';
import {grove,scatterDetails} from '../../engine/src/foliage2.js';
import {daylight,landscape,naturalGrove,cottage} from '../../engine/src/environment22.js';
import {grassTufts} from '../../engine/src/grass23.js';
export const NAME='graphics-lab-v23',DUR=4,FPS=30,CUES=[];
let actor,sun,path;
export async function setup({scene,renderer}){
 const skyTexture=daylight(scene);
 const pmrem=new THREE.PMREMGenerator(renderer);
 const env=pmrem.fromEquirectangular(skyTexture);
 scene.environment=env.texture;scene.environmentIntensity=.38;pmrem.dispose();
 renderer.shadowMap.type=THREE.PCFShadowMap;
 const grass=surface2('grass',{repeat:[12,12],size:1024,detail:true}),soil=surface2('soil',{repeat:[5,9],size:1024,detail:true}),stone=surface2('stone',{repeat:[2,2],size:1024,detail:true}),wood=surface2('wood',{repeat:[2,2],size:1024,detail:true}),metal=surface2('metal',{detail:true});
 const plaster=material('#dcc7a5'),roof=material('#8b4937'),dark=material('#4a423b'),glass=material('#557f91',.22,.25);
 landscape(scene,grass);
 box(scene,2.4,.05,30,0,-.005,0,soil);
 const trees=[];
 for(const side of [-1,1]){
  grassTufts(scene,{count:3300,x:side*5.7,z:-3,w:8.5,d:18,seed:side+17,exclude:(x,z)=>x>2.1&&x<7.4&&z>-7&&z<-3.1});
  for(let i=0;i<6;i++)trees.push([side*(4.8+i%2*2.7),-4-i*3.4,3.8+(i%3)*.65]);
  for(let i=0;i<11;i++){const z=3-i*1.25;box(scene,.12,.87,.12,side*2.1,.435,z,wood);if(i<10){box(scene,.075,.10,1.3,side*2.1,.35,z-.625,wood);box(scene,.075,.10,1.3,side*2.1,.67,z-.625,wood);}}
 }
 for(let i=0;i<8;i++){trees.push([(-1)**i*(12+i%3*3),-25-i*4,4.0+(i%3)*.65]);}
 naturalGrove(scene,trees);scatterDetails(scene,{count:850});
 cottage(scene,{x:4.7,z:-5,wood,stone,metal});
 // Foreground material samples integrated as a garden seat and water barrel.
 box(scene,1.65,.17,.53,-2.85,.57,1.1,wood);for(const x of [-3.48,-2.22])box(scene,.18,.58,.45,x,.29,1.1,stone);
 const b=new THREE.Group();b.position.set(-2.8,0,-1.7);scene.add(b);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.39,.34,.86,32),wood);barrel.position.y=.43;barrel.castShadow=barrel.receiveShadow=true;b.add(barrel);
 for(const y of [.13,.68]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.378,.034,8,36),metal);ring.rotation.x=Math.PI/2;ring.position.y=y;ring.castShadow=true;b.add(ring);}
 oval(scene,3.9,.25,-2.35,[.42,.25,.38],stone);
 scene.add(new THREE.HemisphereLight('#d5eaff','#b3a087',.95));
 const fill=new THREE.DirectionalLight('#c2ddff',.32);fill.position.set(6,5,-4);scene.add(fill);
 sun=new THREE.DirectionalLight('#fff0ce',2.0);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:35});sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;sun.shadow.radius=2.7;
 actor=new Toon({height:1.75,cloth:'#447b83',clothDark:'#294951',trim:'#ddba78',buttons:'#e6c798',headW:278,headH:250,hair:'#3b354b',pocket:true},scene);
 path=new CamPath([{t:0,pos:[2.6,2.1,6],look:[0,1.1,-.3],fov:48,creep:0},
 {t:1.25,dur:1.25,pos:[1.55,1.45,3.1],look:[0,1.15,-.5],fov:42},
 {t:2.35,dur:.85,pos:[-2.2,1.25,2.8],look:[.0,1.08,-1.05],fov:47,move:'glide'},
 {t:3.98,dur:1.4,pos:[-3.8,2.6,6.0],look:[.4,1.25,-2.8],fov:51}],{drift:.10,creep:.12});
}
export function frame(t,{cam}){
 t=Math.max(0,Math.min(3.999,t));const v=path.apply(cam,t);
 const walk=smoother(Math.min(1,t/2.1));const moving=t<2.1;
 actor.place(.05,0,.2-walk*1.65,cam,[1,1,1]);
 actor.draw({...acting(t,{speed:moving?.82:0,emotion:t>2.1?'surprised':'smile',gesture:t>2.1?.8:0,seed:3}),look:t>2.1?.35:-.2,blink:blinkAt(t,3,[2.1]),lit:-1,rim:{color:'#ffe5ac',a:.16}});
 actor.castFrom(sun.position);
 return {focus:v.pos.distanceTo(v.look),coc:2.8,range:8,bloom:.08,ink:.15,ao:.48,aoRadius:.38,sat:1.04,contrast:1.02,vignette:.04,lift:[.012,.012,.018],displaySRGB:true,exposure:1,aa:true,blur:1,captions:false};
}
