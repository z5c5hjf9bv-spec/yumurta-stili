import * as THREE from 'three';
import { Toon, blinkAt, flap } from '../../engine/src/toon.js';
import { CamPath, smoother } from '../../engine/src/camera.js';
import { flat, painted, stoneTex, woodTex } from '../../engine/src/paint.js';

export const NAME='saskin-soyguncu', FPS=30, DUR=30;
export const LOOK={
  robber:{cloth:'#a54450',clothDark:'#612b51',buttons:'#d8a56a',hair:'#332843',height:1.75,headW:283,headH:250,pocket:true},
  teller:{cloth:'#2c9b95',clothDark:'#236070',buttons:'#f9d79c',hair:'#543b36',height:1.67,headW:265,headH:249}
};
export const CUES=[
 {t:0.1,type:'whoosh',dur:.45},{t:5,type:'cut',dur:.3},{t:10,type:'whoosh',dur:.45},
 {t:14.8,type:'lock',dur:.6},{t:19.8,type:'shimmer',dur:2.2},{t:24.7,type:'whoosh',dur:.45}
];
let robber,teller,camPath,bag,brochure,note,light;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=(t,a,b)=>smoother(clamp((t-a)/(b-a)));
const mix=(a,b,k)=>a+(b-a)*k;
function box(scene,w,h,d,x,y,z,mat,shadow=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);return m;
}
function sign(scene,lines,w,h,x,y,z,{bg='#f6edd8',fg='#27364a',size=90}={}){
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,512);
 g.strokeStyle=fg;g.lineWidth=16;g.strokeRect(16,16,992,480);
 g.font='bold '+size+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;
 lines.forEach((s,i)=>g.fillText(s,512,256+(i-(lines.length-1)/2)*(size*1.13),960));
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
 m.position.set(x,y,z);scene.add(m);return m;
}
export async function setup(ctx){
 const {scene}=ctx;
 scene.background=new THREE.Color('#29364f');
 const floor=painted(stoneTex({base:'#b4bccc',seam:'#657189',bw:96,bh:96,rep:[3,3]}));
 const wall=flat('#587588'), dark=flat('#354760'), gold=flat('#d7aa69'), steel=flat('#8a9eb2');
 box(scene,11,.16,13,0,-.08,1.2,floor,false);
 box(scene,11,4.2,.22,0,2.1,-3.15,wall);
 box(scene,.22,4.2,12,-5.45,2.1,1,dark);
 box(scene,.22,4.2,12,5.45,2.1,1,dark);
 for(const x of [-4.3,-2.4,2.4,4.3])box(scene,.22,3.8,.22,x,1.9,-2.95,gold);
 box(scene,11,.18,.18,0,.2,-2.95,gold);
 box(scene,11,.18,.18,0,3.55,-2.95,gold);
 sign(scene,['BANKA'],2.3,.52,-1.7,2.94,-2.98,{bg:'#25364f',fg:'#ffe4a8',size:150});
 // Decorative, already open fictional vault: no lock mechanics are represented.
 const disk=new THREE.Mesh(new THREE.CircleGeometry(1.05,64),new THREE.MeshBasicMaterial({color:'#202a40'}));
 disk.position.set(.9,1.53,-2.92);scene.add(disk);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.08,.14,18,64),steel);
 ring.position.set(.9,1.53,-2.78);ring.castShadow=true;scene.add(ring);
 box(scene,1.78,.09,.38,.9,.57,-2.76,steel);
 note=sign(scene,['ARTIK DİJİTAL','BANKACILIK','KULLANIYORUZ!'],.95,.49,.9,1.47,-2.68,{size:100});
 // Bank counter in the side of the lobby, leaves both characters visible.
 box(scene,1.5,.9,.72,-2.25,.45,.0,painted(woodTex({base:'#9b694c',rep:[2,1]})));
 box(scene,1.66,.08,.84,-2.25,.94,.0,gold);
 box(scene,.35,.3,.06,-2.25,1.15,.0,dark);
 const lampMat=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(2.4,1.55,.65)});
 box(scene,1.1,.12,.32,0,3.38,-1.1,lampMat,false);
 box(scene,.34,1.8,.12,-4.95,1.9,-2.8,lampMat,false);
 scene.add(new THREE.HemisphereLight('#b7cfff','#5c527c',1.8));
 light=new THREE.SpotLight('#ffe3b0',3.3,0,Math.PI/3,.6,0);
 light.position.set(-2.2,3.5,2.6);light.target.position.set(.3,.8,-1.2);light.castShadow=true;
 light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=.2;light.shadow.camera.far=14;light.shadow.bias=-.0005;
 scene.add(light,light.target);
 robber=new Toon(LOOK.robber,scene);teller=new Toon(LOOK.teller,scene);
 bag=new THREE.Group();
 const b=new THREE.Mesh(new THREE.BoxGeometry(.37,.32,.18),flat('#674760'));b.position.y=-.17;bag.add(b);
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.09,.016,8,24),flat('#302840'));handle.position.y=.015;bag.add(handle);
 bag.traverse(o=>o.layers.set(1));scene.add(bag);
 brochure=sign(scene,['DİJİTAL','BANKA'],.24,.32,0,0,0,{bg:'#e3f9f4',fg:'#236070',size:165});brochure.layers.set(1);
 camPath=new CamPath([
  {t:0,pos:[.1,1.28,5.7],look:[-.65,1.0,0],fov:48,creep:.15},
  {t:4.7,dur:2.0,pos:[.0,1.3,4.4],look:[-.12,1.05,-.2],fov:49,creep:.1},
  {t:8.6,dur:1.0,pos:[.2,1.35,3.8],look:[.08,1.2,-.25],fov:52,creep:.12},
  {t:12.5,dur:1.5,pos:[.9,1.6,1.5],look:[.9,1.55,-2.8],fov:47,creep:.2},
  {t:15.5,dur:.8,pos:[.1,1.35,3.4],look:[-.45,1.2,-.7],fov:43,creep:.1},
  {t:20.3,dur:.8,pos:[.9,1.5,-.4],look:[.9,1.47,-2.7],fov:37,creep:.15},
  {t:24.8,dur:1.0,pos:[.1,1.25,4.2],look:[.05,1.0,-.2],fov:50,creep:.12},
  {t:29.9,dur:1.5,pos:[.0,1.25,3.8],look:[-.05,1.1,-.15],fov:48,creep:0}
 ],{fps:FPS,drift:.035});
}
export function frame(t,ctx){
 t=Math.max(0,Math.min(29.999,t));
 const {cam,env}=ctx;camPath.apply(cam,t);
 const approach=ease(t,0,4.5), confused=t>=15&&t<24.5, ending=t>=25;
 const rx=mix(-1.25,-.53,approach), rz=mix(1.1,-.1,approach);
 robber.place(rx,0,rz,cam,[1,1,1],1);
 teller.place(.68,0,-.4,cam,[1,1,1],1);
 const rTalk=(t>=5&&t<10)||(t>=26&&t<29.8);
 const bTalk=(t>=10&&t<15)||(t>=20&&t<25);
 const walk=t<4.5?Math.sin(t*9)*7:0;
 robber.draw({expr:ending?'worried':confused?'surprised':t>=10?'worried':'smug',look:.55,lookY:confused?.2:0,
  blink:blinkAt(t,1,[5,10,15,20,25]),mouth:rTalk?flap(env,t):0,bob:walk,lean:t<4.5?Math.sin(t*4.5)*2:0,
  armL:[20,15],armR:rTalk?[65,35]:confused?[80,60]:[12,8],sweat:confused?.8:0,lit:-1});
 teller.draw({expr:'smile',look:-.55,blink:blinkAt(t,2,[10,20,25]),mouth:bTalk?flap(env,t):0,
  armL:ending?[68,36]:[12,8],armR:t>=10&&t<15?[100,40]:[12,8],lit:-1});
 robber.castFrom(light.position);teller.castFrom(light.position);
 const hand=robber.hand(-1);if(hand){bag.position.copy(hand);bag.position.y-=.03;bag.rotation.y=robber.mesh.rotation.y;}
 const offer=teller.hand(-1);brochure.visible=ending&&!!offer;
 if(offer){brochure.position.copy(offer);brochure.position.y+=.08;brochure.position.z+=.04;brochure.quaternion.copy(teller.mesh.quaternion);}
 // Keep the note reveal clear; the foreground characters aren't in the close-up.
 const detail=(t>=12&&t<14.8)||(t>=20&&t<23.8);
 robber.mesh.visible=!detail;teller.mesh.visible=!detail;bag.visible=!detail;brochure.visible=brochure.visible&&!detail;
 return {focus:detail?2.3:4,coc:detail?1.5:3,range:7,bloom:.65,sat:1.12,captions:!detail};
}
