// Reusable starting story: camera is owned by the engine, not by frame().
import * as THREE from 'three';
import {registerCamera354} from '../../engine/src/cameraPolicy354.js';
import {Toon,blinkAt} from '../../engine/src/toon.js';
import {box,material,oval} from '../../engine/src/world2.js';
import {surface31,scaleSurfaceUV} from '../../engine/src/surface31.js';
import {configureSunShadow} from '../../engine/src/shadows28.js';
import {quality33Look} from '../../engine/src/quality33.js';
export const NAME='camera-standard-354',DUR=6,FPS=30,CUES=[];
export const CAMERA_POLICY='director354';
let actors,sunDirection;
const points=x=>[[x-.22,.08,0],[x+.22,.08,0],[x-.25,1.75,0],[x+.25,1.75,0]];
const shot=(start,id,x)=>({start,id,set:'workshop',subjects:()=>points(x),sample:t=>({pos:[x+.18*Math.sin(t*.6),1.52,3.65+.08*Math.cos(t*.5)],look:[x,.94,0],fov:48})});
export async function setup(ctx){
 const {scene,renderer}=ctx;
 registerCamera354(ctx,[shot(0,'technician',-.92),shot(3,'visitor',.92)],{duration:DUR,boxes:{workshop:[
 {min:[-2.5,0,-2.5],max:[2.5,3,-2.3]},
 {min:[-.65,0,-1.7],max:[.65,1.05,-.65]}
 ]}});
 scene.background=new THREE.Color('#a9b5b8');
 renderer.shadowMap.type=THREE.PCFShadowMap;
 const wood=surface31('wood',{size:512,seed:354}),boards=surface31('boards',{size:512,seed:355}),plaster=surface31('plaster',{size:512,seed:356}),metal=surface31('metal',{size:512,seed:357});
 box(scene,12,.1,14,0,-.05,1,boards);
 box(scene,5,3,.2,0,1.5,-2.4,plaster);
 box(scene,5,.16,.25,0,.08,-2.28,wood);
 box(scene,1.3,.12,1.05,0,.99,-1.175,wood);
 for(const x of [-.54,.54])for(const z of [-1.6,-.75])box(scene,.12,.93,.12,x,.465,z,wood);
 box(scene,.48,.22,.33,0,1.16,-1.175,metal);
 oval(scene,.18,1.33,-1.14,[.09,.09,.09],material('#b5c5c6',.4,.4));
 for(const x of [-1.8,1.8]){box(scene,.65,.65,.55,x,.325,-1.9,wood);box(scene,.68,.1,.58,x,.69,-1.9,wood);}
 box(scene,3.7,.12,.35,0,2.1,-2.08,wood);
 for(let i=0;i<5;i++)box(scene,.22,.37,.22,-1.25+i*.55,2.35,-2.04,material(i%2?'#7b8c8a':'#a78e69'));
 scaleSurfaceUV(scene);
 scene.add(new THREE.HemisphereLight('#d5eaff','#b5a080',.23));
 const sun=new THREE.DirectionalLight('#fff0ce',2.3);sun.position.set(-5,9,5);sun.target.position.set(0,0,-2);scene.add(sun,sun.target);sun.castShadow=true;sunDirection=configureSunShadow(sun);
 const fill=new THREE.DirectionalLight('#c2ddff',.10);fill.position.set(6,5,-4);scene.add(fill);
 actors=[-.92,.92].map((x,i)=>({x,toon:new Toon({height:1.75,cloth:i?'#647e91':'#9b795a',clothDark:i?'#374d60':'#64533e',buttons:'#d8c6a2',headW:278,headH:250,hair:i?'#655043':'#3b354b',pocket:true},scene)}));
}
export function frame(t,{cam,cameraFrame}){
 actors.forEach(({x,toon},i)=>{
  const yaw=Math.atan2(cam.position.x-x,cam.position.z);
  const attention=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-(i?3:0))/3)))**2;
  toon.place(x,.025,0,cam,[.96,.93,.88]);
  toon.draw({hair341:true,viewYaw:yaw,expr:attention>.4?'smile':'neutral',tilt:attention*(i?-3:3),armL:[18+attention*24,20],armR:[18+attention*40,24],blink:blinkAt(t,i+10,[i?4:1]),lit:-1,rim:{color:'#ffe5ac',a:.16}});
  toon.castFrom(sunDirection,true);
 });
 return quality33Look({focus:cameraFrame.focus,coc:2.8,range:8,bloom:.055,ink:.15,ao:.60,aoRadius:.33,sat:1.04,contrast:1.02,vignette:.04,lift:[.002,.002,.003],displaySRGB:true,exposure:1,shadowDepth:.25,aa:true,blur:0,captions:false});
}
