import * as THREE from 'three';
import {Toon,blinkAt} from '../../engine/src/toon.js';
import {CamPath,smoother} from '../../engine/src/camera.js';
import {material,box,beam,oval,tree,acting,sky} from '../../engine/src/world2.js';
import {surface31,scaleSurfaceUV} from '../../engine/src/surface31.js';
import {grove,scatterDetails} from '../../engine/src/foliage2.js';
import {daylight,landscape,naturalGrove,cottage} from '../../engine/src/environment22.js';
import {grassTufts} from '../../engine/src/grass23.js';
import {PlantedLegs,distanceAt,poseAt} from '../../engine/src/acting24.js';
import {CinemaRig,obstacle} from '../../engine/src/camera25.js';
import {workshop} from '../../engine/src/workshop25.js';
import {motion,cameraState,performance,START,FRONT,SwingArms} from '../../engine/src/continuity252.js';
import {connectedHouse29} from '../../engine/src/house29.js';
import {LOW_KEY,toneAt,shadowVisibility} from '../../engine/src/lighting30.js';
import {cameraEffects,applyEffects} from '../../engine/src/cameraFx27.js';
import {configureSunShadow,FootContactShadows} from '../../engine/src/shadows28.js';
import {addModelDetails,softenFurniture} from '../../engine/src/models32.js';
import {workshopPhysics,armTarget,aimArm,STAND,RELEASE} from '../../engine/src/physics34.js';
import {quality33Look} from '../../engine/src/quality33.js';
export const NAME='graphics-lab-v341-hair',DUR=12,FPS=30,CUES=[];
const reaction=10.55;
const events=[{type:'surprise',at:reaction,strength:1}];
let actor,sun,legs,arms,door,ambient,fill,sunDirection,contacts,sampleLight,physics,balls;
export async function setup({scene,renderer}){
 const skyTexture=daylight(scene);
 const pmrem=new THREE.PMREMGenerator(renderer);
 const env=pmrem.fromEquirectangular(skyTexture);
 scene.environment=env.texture;scene.environmentIntensity=LOW_KEY.environment;pmrem.dispose();
 renderer.shadowMap.type=THREE.PCFShadowMap;
 const grass=surface31('grass',{size:1024,seed:41}),soil=surface31('soil',{size:1024,seed:42}),stone=surface31('stone',{size:1024,seed:43}),wood=surface31('wood',{size:1024,seed:44}),metal=surface31('metal',{size:512,seed:45});
 const finishes={boards:surface31('boards',{size:1024,seed:46}),plaster:surface31('plaster',{seed:47}),interior:surface31('interior',{seed:48}),roof:surface31('roof',{size:512,seed:49})};
 const plaster=material('#dcc7a5'),roof=material('#8b4937'),dark=material('#4a423b'),glass=material('#557f91',.22,.25);
 landscape(scene,grass);
 box(scene,2.4,.05,9.74,0,0,2.13,soil);
 const trees=[];
 for(const side of [-1,1]){
  grassTufts(scene,{count:2400,x:side*5.7,z:3,w:8.5,d:12,seed:side+17,exclude:(x,z)=>Math.abs(x)<4.8&&z<FRONT+.3});
  for(let i=0;i<5;i++)trees.push([side*(6.1+i%2*2.7),1-i*3.4,3.8+(i%3)*.65]);
  for(let i=0;i<5;i++){const z=6-i*1.25;box(scene,.12,.87,.12,side*2.1,.435,z,wood);if(i<4){box(scene,.075,.10,1.3,side*2.1,.35,z-.625,wood);box(scene,.075,.10,1.3,side*2.1,.67,z-.625,wood);}}
 }
 naturalGrove(scene,trees);
 const before=new Set(scene.children);
 door=connectedHouse29(scene,{wood,stone,metal,finishes});
 const details=addModelDetails(scene,door,{wood,stone,metal});
 // The underlying roof already occludes the actor rays; avoid raycasting hundreds of tiles.
 const houseForLight=scene.children.filter(o=>!before.has(o)&&o!==details.exterior);
 const houseObjects=houseForLight;
 const lamp=houseObjects.find(o=>o.isSpotLight);
 if(!lamp)throw new Error('Desk lamp missing');
 box(scene,1.65,.17,.53,-3.0,.57,1.7,wood);for(const x of [-3.65,-2.35])box(scene,.18,.58,.45,x,.29,1.7,stone);
 ambient=new THREE.HemisphereLight('#d5eaff','#b3a087',LOW_KEY.ambient);scene.add(ambient);
 fill=new THREE.DirectionalLight('#c2ddff',LOW_KEY.fill);fill.position.set(6,5,-4);scene.add(fill);
 sun=new THREE.DirectionalLight('#fff0ce',LOW_KEY.sun);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 const beveled=softenFurniture(scene);if(beveled<10)throw new Error('Insufficient model detail coverage');
 const count=scaleSurfaceUV(scene);if(count<30)throw new Error('Surface UV coverage too low');
 sunDirection=configureSunShadow(sun);
 scene.updateMatrixWorld(true);
 sampleLight=shadowVisibility(houseObjects,sunDirection,lamp);
 actor=new Toon({height:1.75,cloth:'#447b83',clothDark:'#294951',trim:'#ddba78',buttons:'#e6c798',headW:278,headH:250,hair:'#3b354b',pocket:true},scene);
 legs=new PlantedLegs(scene,actor);arms=new SwingArms(scene,actor);
 actor.shadow.material.opacity=.16;contacts=new FootContactShadows(scene);
 physics=workshopPhysics();
 const stand=box(scene,.30,.755,.30,.44,.4025,-6.91,wood);scaleSurfaceUV(stand);
 // Painted stripes make rolling rotation visible, even without audio.
 const ballMat=(base,band)=>{const tex=new Uint8Array(128*64*4);for(let y=0;y<64;y++)for(let x=0;x<128;x++){const c=(y>=27&&y<=36||x>=59&&x<=66)?band:base;tex.set([...c,255],(y*128+x)*4);}const map=new THREE.DataTexture(tex,128,64);map.colorSpace=THREE.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;return new THREE.MeshStandardMaterial({map,roughness:.48});};
 balls=[.11,.10].map((r,i)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),i?ballMat([79,148,171],[232,218,168]):ballMat([210,104,46],[240,218,163]));o.castShadow=o.receiveShadow=true;scene.add(o);return o;});
 }
export function frame(t,{cam}){
 t=Math.max(0,Math.min(11.999,t));const m=motion(t);door.rotation.y=m.door;
 const shot=cameraState(t);
 const follow=smoother((t-9.4)/1.0);shot.look.lerp(new THREE.Vector3(.48,.53,-7.10),follow);shot.pos.lerp(new THREE.Vector3(-.32,1.42,-9.25),follow);shot.fov+=follow*6;
 const v=applyEffects(cam,cameraEffects(t,shot,events,{handheld:.5*smoother((t-8)/.5)}));
 const viewYaw=Math.atan2(v.pos.x-m.x,m.z-v.pos.z),p=performance(t,viewYaw);
 const react=smoother((t-reaction)/.12),recoil=react*(1-smoother((t-reaction-.12)/.33));
 const pose={...p,hair341:true,expr:react>.3?'surprised':'smile',brow:react*1.6,tilt:p.tilt+react*3-recoil*6,bob:p.bob-recoil*9,blink:blinkAt(t,3,[3.55,9.12])};
 door.updateMatrixWorld(true);
 const light=sampleLight(m),lighting=toneAt(m,cam.position,light.sun,light.lamp);
 actor.place(m.x,m.y,m.z,cam,lighting.tint);actor.draw(pose);actor.castFrom(sunDirection,true);
 legs.update(t,{x:m.x,z:START,y:m.y,pose,distance:m.distance,speed:m.speed});arms.update(t,pose,(side,base)=>side===1&&t>=8.15&&t<=RELEASE+.32?aimArm(base.shoulder,armTarget(t,base.hand),120*actor.px,112*actor.px):base);contacts.update(m,START);
 physics.sample(t).forEach((b,i)=>{balls[i].position.copy(b.p);balls[i].quaternion.copy(b.q);});
 return quality33Look({focus:v.focus,coc:2.8+1.4*v.focusPull,range:8,bloom:.055,ink:.15,ao:.60,aoRadius:.33,sat:1.04,contrast:1.02,vignette:.04,lift:[.002,.002,.003],displaySRGB:true,exposure:lighting.exposure,shadowDepth:lighting.shadowDepth,aa:true,blur:v.blur,captions:false});
}
