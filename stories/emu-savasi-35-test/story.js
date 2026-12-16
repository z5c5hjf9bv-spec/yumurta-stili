import * as THREE from 'three';
import {Toon} from '../../engine/src/toon.js';
import {smoother} from '../../engine/src/camera.js';
import {material,box,beam,wheat} from '../../engine/src/world2.js';
import {surface31,scaleSurfaceUV} from '../../engine/src/surface31.js';
import {daylight,landscape,naturalGrove} from '../../engine/src/environment22.js';
import {configureSunShadow,FootContactShadows} from '../../engine/src/shadows28.js';
import {LOW_KEY} from '../../engine/src/lighting30.js';
import {quality33Look} from '../../engine/src/quality33.js';
import {cameraEffects,applyEffects} from '../../engine/src/cameraFx27.js';
import {farmerMotion,farmerPose,NaturalLegs35,NaturalArms35,ACTOR_X,START_Z} from '../../engine/src/acting35.js';
import {Emu35,emuState} from '../../engine/src/emu35.js';
export const NAME='emu-savasi-35-test',DUR=10,FPS=30,CUES=[];
let actor,legs,arms,contacts,birds,sunDirection;
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,u)=>a+(b-a)*u;
export function shotAt(t){
 const m=farmerMotion(t),b=emuState(t,0);
 if(t<2.65){
  const u=smoother(t/2.65);
  return {pos:vec(lerp(-.52,-.22,u),lerp(1.02,1.42,u),b.z-lerp(2.75,3.8,u)),look:vec(b.x+.26,1.05,b.z-.36),fov:48,blur:0};
 }
 if(t<6.35){
  const u=smoother((t-2.65)/3.7);
  return {pos:vec(m.x-lerp(.95,1.6,u),1.56,m.z-lerp(2.8,2.4,u)),look:vec(m.x+.16,1.04,m.z),fov:46,blur:0};
 }
 if(t<8.05){
  const u=smoother((t-6.35)/1.7);
  return {pos:vec(m.x-lerp(.95,.75,u),1.56,m.z-lerp(1.8,1.55,u)),look:vec(m.x+.08,1.39,m.z),fov:43,blur:0};
 }
 const u=smoother((t-8.05)/1.95);
 return {pos:vec(-2.2-u*.2,2.25+u*.90,-6.2-u*.6),look:vec(1.05,1.10,-1.7-u*.75),fov:50,blur:0};
}
export async function setup({scene,renderer}){
 const sky=daylight(scene,{seed:1932}),pmrem=new THREE.PMREMGenerator(renderer);
 scene.environment=pmrem.fromEquirectangular(sky).texture;scene.environmentIntensity=LOW_KEY.environment;pmrem.dispose();
 renderer.shadowMap.type=THREE.PCFShadowMap;
 const earth=surface31('soil',{size:1024,seed:1932}),wood=surface31('wood',{size:512,seed:1933}),metal=surface31('metal',{size:512,seed:1934});
 landscape(scene,earth);
 box(scene,6.6,.05,19,0,0,-2.5,earth);
 // Golden crop rows surrounding a trampled dirt corridor; all original geometry.
 for(const side of [-1,1])for(let row=0;row<5;row++)
  wheat(scene,{count:270,x:side*(3.65+row*1.35),z:-2,w:.95,d:19,seed:1932+row+side*23});
 wheat(scene,{count:620,x:1,z:-11,w:8,d:6,seed:1939});
 const trees=[[-9,-9,4.0],[-13,-13,4.5],[11,-11,4.9],[14,-17,4.0],[-13,4,3.6]];
 naturalGrove(scene,trees,{seed:1932});
 // Simple period-neutral timber fence and farm shed, away from actor route.
 for(let i=0;i<9;i++){
  const z=5-i*2.15;
  box(scene,.16,.98,.16,-2.8,.49,z,wood);
  if(i<8)for(const y of [.35,.76])box(scene,.075,.09,2.19,-2.8,y,z-1.075,wood);
 }
 const shed=material('#a79072'),roof=material('#71685c',.84,.12);
 box(scene,4.7,2.45,3.5,-7.2,1.225,-8.9,shed);
 for(const side of [-1,1]){const r=box(scene,2.75,.12,3.9,-7.2+side*1.23,2.89,-8.9,roof);r.rotation.z=-side*.34;}
 box(scene,1.3,1.95,.10,-7.2,1.05,-7.10,wood);
 for(let i=0;i<8;i++)box(scene,.035,1.95,.04,-7.79+i*.168,1.05,-7.025,wood);
 box(scene,.5,.5,.5,-5.9,.25,-6.8,wood);scaleSurfaceUV(scene);
 scene.add(new THREE.HemisphereLight('#d5eaff','#b5a080',LOW_KEY.ambient));
 const fill=new THREE.DirectionalLight('#c2ddff',LOW_KEY.fill);fill.position.set(6,5,-4);scene.add(fill);
 const sun=new THREE.DirectionalLight('#fff0ce',LOW_KEY.sun);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);sun.castShadow=true;sunDirection=configureSunShadow(sun);
 actor=new Toon({height:1.75,cloth:'#998365',clothDark:'#64533e',trim:'#dbc393',buttons:'#d8c6a2',headW:278,headH:250,hair:'#3b354b',pocket:true,mustache:'#5c4a36'},scene);
 legs=new NaturalLegs35(scene,actor);arms=new NaturalArms35(scene,actor);contacts=new FootContactShadows(scene);actor.shadow.material.opacity=.16;
 birds=Array.from({length:9},(_,i)=>new Emu35(scene,i));
}
export function frame(t,{cam}){
 t=Math.max(0,Math.min(9.999,t));
 const m=farmerMotion(t),shot=shotAt(t);
 const v=applyEffects(cam,cameraEffects(t,shot,[{type:'surprise',at:6.65,strength:.8}],{handheld:.35}));
 const yaw=Math.atan2(v.pos.x-m.x,m.z-v.pos.z),p=farmerPose(t,m,yaw);
 actor.place(m.x,m.y,m.z,cam,[.96,.93,.87]);actor.draw(p);actor.castFrom(sunDirection,true);
 legs.updateMotion(m);arms.updateMotion(t,m,p);contacts.update({...m,x:ACTOR_X},START_Z);
 birds.forEach(b=>b.update(t));
 return quality33Look({focus:v.focus,coc:2.8+1.4*v.focusPull,range:8,bloom:.055,ink:.15,ao:.60,aoRadius:.33,sat:1.04,contrast:1.02,vignette:.04,lift:[.002,.002,.003],displaySRGB:true,exposure:1,shadowDepth:.25,aa:true,blur:v.blur,captions:false});
}
