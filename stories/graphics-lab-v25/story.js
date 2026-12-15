import * as THREE from 'three';
import {Toon,blinkAt} from '../../engine/src/toon.js';
import {CamPath,smoother} from '../../engine/src/camera.js';
import {material,box,beam,oval,tree,acting,sky} from '../../engine/src/world2.js';
import {surface2,grass2} from '../../engine/src/surface2.js';
import {grove,scatterDetails} from '../../engine/src/foliage2.js';
import {daylight,landscape,naturalGrove,cottage} from '../../engine/src/environment22.js';
import {grassTufts} from '../../engine/src/grass23.js';
import {PlantedLegs,distanceAt,poseAt} from '../../engine/src/acting24.js';
import {CinemaRig,obstacle} from '../../engine/src/camera25.js';
import {workshop} from '../../engine/src/workshop25.js';
export const NAME='graphics-lab-v25',DUR=10,FPS=30,CUES=[];
let actor,sun,path,legs,outdoor,indoor,ambient,fill;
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
 outdoor=new THREE.Group();for(const obj of [...scene.children])outdoor.add(obj);scene.add(outdoor);
 indoor=new THREE.Group();workshop(indoor,{wood,stone,metal});scene.add(indoor);indoor.visible=false;
 ambient=new THREE.HemisphereLight('#d5eaff','#b3a087',.95);scene.add(ambient);
 fill=new THREE.DirectionalLight('#c2ddff',.32);fill.position.set(6,5,-4);scene.add(fill);
 sun=new THREE.DirectionalLight('#fff0ce',2.0);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:35});sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;sun.shadow.radius=2.7;
 actor=new Toon({height:1.75,cloth:'#447b83',clothDark:'#294951',trim:'#ddba78',buttons:'#e6c798',headW:278,headH:250,hair:'#3b354b',pocket:true},scene);
 legs=new PlantedLegs(scene,actor);
 path=new CinemaRig([
 {id:'wide-push',set:'garden',start:0,end:1.6,from:{angle:26,radius:5.0,height:2.7,fov:47,aim:1.05},to:{angle:22,radius:3.3,height:1.55,fov:44,aim:1.04}},
 {id:'tracking',set:'garden',start:1.6,end:3.7,from:{angle:22,radius:3.3,height:1.55,fov:44,aim:1.04},to:{angle:56,radius:3.0,height:1.1,fov:46,aim:1.0,roll:-2}},
 {id:'orbit-close',set:'garden',start:3.7,end:6,from:{angle:56,radius:3.0,height:1.1,fov:46,aim:1.0,roll:-2},to:{angle:-35,radius:1.7,height:1.5,fov:42,aim:1.44}},
 {id:'workshop-reveal',set:'workshop',start:6,end:8,from:{angle:-32,radius:4.2,height:2.2,fov:52,aim:1.25},to:{angle:13,radius:2.7,height:1.45,fov:46,aim:1.05}},
 {id:'reaction-close',set:'workshop',start:8,end:10,from:{angle:13,radius:2.7,height:1.45,fov:46,aim:1.05},to:{angle:-14,radius:1.2,height:1.56,fov:39,aim:1.54}}
 ],{obstacles:{garden:[obstacle([2.0,0,-6.8],[7.6,5,-3]),obstacle([-3.7,0,.8],[-1.95,.75,1.4]),obstacle([-3.24,0,-2.14],[-2.35,.90,-1.25]),...[-1,1].map(s=>obstacle([s*2.1-.09,0,-9.6],[s*2.1+.09,.88,3.1]))],workshop:[obstacle([-4.65,0,-5.15],[-4.34,4,5]),obstacle([4.34,0,-5.15],[4.65,4,5]),obstacle([-4.5,0,-5.15],[4.5,4,-4.85]),obstacle([-1,0,-3.9],[2.9,1.8,-2.75])]}});

}
export function frame(t,{cam}){
 t=Math.max(0,Math.min(9.999,t));const inside=t>=6;
 outdoor.visible=!inside;indoor.visible=inside;
 sun.color.set(inside?'#ffd4a2':'#fff0ce');sun.intensity=inside?1.55:2;
 ambient.intensity=inside?.72:.95;fill.intensity=inside?.55:.32;
 const at=inside?0:t, z=.2-distanceAt(at), x=.05;
 const v=path.apply(cam,t,new THREE.Vector3(x,.023,z));
 const pose=inside?{...poseAt(0),expr:t>8.3?'surprised':'smile',bob:Math.sin(t*3)*2,tilt:Math.sin(t*2)*3,look:.2,armR:[40+65*smoother((t-8.3)/.6),35],blink:blinkAt(t,3,[7.1,9.3])}:poseAt(at);
 actor.place(x,.023,z,cam,[1,1,1]);actor.draw(pose);actor.castFrom(sun.position);legs.update(at,{pose});
 return {focus:v.focus,coc:inside?3.5:2.8,range:8,bloom:.08,ink:.15,ao:.48,aoRadius:.38,sat:1.04,contrast:1.02,vignette:.04,lift:[.012,.012,.018],displaySRGB:true,exposure:1,aa:true,blur:v.blur,captions:false};
}
