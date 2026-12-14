import * as THREE from 'three';
import { Toon, blinkAt, flap } from '../../engine/src/toon.js';
import { CamPath, smoother } from '../../engine/src/camera.js';
import { flat, painted, stoneTex } from '../../engine/src/paint.js';

export const NAME='robotun-ilk-gunu', FPS=30, DUR=30;
export const LOOK={scientist:{cloth:'#d9e4ed',clothDark:'#7489ad',buttons:'#475674',hair:'#72482f',height:1.75,pocket:true,headW:268,headH:250}};
export const CUES=[{t:.1,type:'whoosh',dur:.45},{t:6.1,type:'lock',dur:.6},{t:10,type:'cut',dur:.3},{t:11,type:'shimmer',dur:2.2},{t:16,type:'whoosh',dur:.45},{t:21,type:'boom',dur:1.2},{t:25,type:'cut',dur:.3}];
let scientist,robot,head,eyeL,eyeR,armL,armR,light,camPath,screen,coffee,steam,button;
const ease=(t,a,b)=>smoother(Math.max(0,Math.min(1,(t-a)/(b-a))));
function box(parent,w,h,d,x,y,z,mat,shadow=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;
}
function sphere(parent,r,x,y,z,mat){
 const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
function cylinder(parent,r,h,x,y,z,mat){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
function label(parent,w,h,x,y,z){
 const c=document.createElement('canvas');c.width=768;c.height=256;
 const g=c.getContext('2d');const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);parent.add(m);
 let old='';
 return (text)=>{if(text===old)return;old=text;g.fillStyle='#102b40';g.fillRect(0,0,768,256);g.strokeStyle='#4dcdc9';g.lineWidth=12;g.strokeRect(12,12,744,232);g.fillStyle='#92f6d9';g.textAlign='center';g.textBaseline='middle';g.font='bold 80px Arial';g.fillText(text,384,128,700);tex.needsUpdate=true;};
}
export async function setup({scene}){
 scene.background=new THREE.Color('#17283c');
 const steel=flat('#91a4bc'),dark=flat('#28384e'),wall=flat('#466078'),orange=flat('#dd9a57'),white=flat('#dbe3eb');
 const glow=new THREE.MeshBasicMaterial({color:'#86f5df'});
 box(scene,10,.18,12,0,-.09,1,painted(stoneTex({base:'#7b92a6',seam:'#344e67',bw:96,bh:96,rep:[3,3]})),false);
 box(scene,10,4,.2,0,2,-3.3,wall);
 box(scene,.2,4,12,-4.95,2,1,dark);box(scene,.2,4,12,4.95,2,1,dark);
 for(let x=-4;x<=4;x+=2){box(scene,.14,4,.15,x,2,-3.12,steel);box(scene,1.3,.09,.08,x,3.3,-3.1,glow,false);}
 const title=label(scene,2.4,.65,-.1,2.95,-3.05);title('LAB 01');
 box(scene,1.6,.9,.8,-1.7,.45,-1.25,dark);box(scene,1.7,.08,.92,-1.7,.94,-1.25,steel);
 screen=label(scene,1.3,.45,-1.7,1.48,-1.6);screen('BEKLEME');
 box(scene,.75,.34,.65,-1.7,1.12,-1.25,dark);
 button=cylinder(scene,.12,.08,-1.7,1.33,-.98,orange);
 box(scene,1.6,.12,1.5,.85,.06,-.55,steel);
 robot=new THREE.Group();robot.position.set(.85,.12,-.55);scene.add(robot);
 box(robot,.62,.65,.38,0,.91,0,steel);
 box(robot,.38,.26,.055,0,.98,.218,dark);box(robot,.15,.06,.065,0,.99,.25,glow,false);
 for(const side of [-1,1]){
  box(robot,.16,.48,.18,side*.18,.36,0,dark);
  box(robot,.25,.13,.37,side*.18,.08,.07,steel);
 }
 head=new THREE.Group();head.position.y=1.48;robot.add(head);
 box(head,.77,.53,.45,0,0,0,steel);
 box(head,.64,.34,.06,0,.015,.25,dark);
 eyeL=sphere(head,.08,-.17,.055,.299,new THREE.MeshBasicMaterial({color:'#253549'}));
 eyeR=sphere(head,.08,.17,.055,.299,new THREE.MeshBasicMaterial({color:'#253549'}));
 box(head,.24,.055,.05,0,-.11,.295,glow,false);
 cylinder(head,.025,.24,0,.37,0,dark);sphere(head,.065,0,.5,0,orange);
 function arm(side){const g=new THREE.Group();g.position.set(side*.4,1.12,0);robot.add(g);sphere(g,.1,0,0,0,dark);box(g,.14,.42,.15,0,-.23,0,steel);sphere(g,.11,0,-.47,0,orange);return g;}
 armL=arm(-1);armR=arm(1);
 coffee=new THREE.Group();scene.add(coffee);
 cylinder(coffee,.12,.24,0,.12,0,white);
 cylinder(coffee,.098,.015,0,.245,0,flat('#573423'));
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.09,.022,10,24),white);handle.position.set(.14,.14,0);coffee.add(handle);
 steam=new THREE.Group();for(let i=0;i<3;i++){const m=sphere(steam,.04+i*.012,0,i*.13,0,new THREE.MeshBasicMaterial({color:'#d9f9ff',transparent:true,opacity:.2,depthWrite:false}));m.castShadow=false;}coffee.add(steam);
 scientist=new Toon(LOOK.scientist,scene);
 scene.add(new THREE.HemisphereLight('#a5d9ff','#675b8e',2.2));
 light=new THREE.SpotLight('#ffe3b5',3.3,0,Math.PI/3,.6,0);
 light.position.set(-2.2,3.8,3);light.target.position.set(0,.8,-.4);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=.2;light.shadow.camera.far=14;light.shadow.bias=-.0005;scene.add(light,light.target);
 camPath=new CamPath([
 {t:0,pos:[.1,1.4,5.6],look:[0,1.1,-.4],fov:48,creep:.12},
 {t:5,dur:1.5,pos:[-.5,1.35,4.6],look:[-.4,1.15,-.6],fov:45,creep:.08},
 {t:10,dur:.8,pos:[1,1.6,2.9],look:[.85,1.35,-.55],fov:42,creep:.08},
 {t:15,dur:1,pos:[0,1.35,4.8],look:[0,1.1,-.4],fov:44,creep:.09},
 {t:20,dur:1,pos:[.3,1.4,3.8],look:[.35,1.1,-.2],fov:45,creep:.09},
 {t:25,dur:.8,pos:[.1,1.3,4.6],look:[0,1.15,-.3],fov:45,creep:.1},
 {t:29.9,dur:1.5,pos:[0,1.3,4.05],look:[0,1.18,-.3],fov:43,creep:0}],{fps:30,drift:.015});
}
export function frame(t,{cam,env}){
 camPath.apply(cam,t);
 const active=ease(t,10,11),forward=ease(t,15,19),offer=ease(t,20,22),end=ease(t,25,27);
 robot.position.set(.85-.18*forward,.12*(1-forward),-.55+.55*forward);
 head.rotation.y=.23*Math.sin(t*1.6)*active;head.rotation.z=-.12*end;
 eyeL.material.color.set(active>.2?'#79f8ca':'#253549');eyeR.material.color.copy(eyeL.material.color);
 armL.rotation.z=-.25*active-.9*offer;armR.rotation.z=.2*active+.25*Math.sin(t*5)*forward*(1-offer);
 const talk=t>=5&&t<10||t>=15&&t<20||t>=25&&t<30;
 scientist.place(-.95,0,.1,cam,[1,1,1]);
 scientist.draw({expr:t>=20?'surprised':t>=10?'proud':'focused',look:.65,lookY:t>=20?.35:0,blink:blinkAt(t,2,[10,20,25]),mouth:talk?flap(env,t):0,armR:t>=5&&t<10?[85,45]:t>=20?[55,55]:[12,8],armL:[18,12],lean:-2*end,sweat:t>=25?.7:0});
 scientist.castFrom(light.position);
 screen(t<10?'BEKLEME':t<20?'SİSTEM AÇIK':'KAHVE HAZIR');
 button.position.y=1.33-.035*Math.sin(Math.PI*ease(t,6,6.6));
 coffee.visible=t>=20;coffee.position.set(.2-.3*end,.88+.2*offer,.35);
 steam.position.set(.035*Math.sin(t*2),.34+.035*Math.sin(t*3),0);
 return {focus:4,range:7,coc:2,bloom:.5,sat:1.08};
}
