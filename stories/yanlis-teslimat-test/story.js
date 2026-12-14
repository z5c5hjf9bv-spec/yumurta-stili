import * as THREE from 'three';
import { Toon, blinkAt } from '../../engine/src/toon.js';
import { CamPath, smoother } from '../../engine/src/camera.js';
import { rng, stoneTex, woodTex } from '../../engine/src/paint.js';
export const NAME='yanlis-teslimat-test',FPS=30,DUR=5;
export const CUES=[{t:.1,type:'whoosh',dur:.3},{t:2.1,type:'whoosh',dur:.3},{t:3.1,type:'cut',dur:.2}];
let courier,bike,bag,lid,rabbit,ears=[],feet=[],camera,sun,market;
const clamp=x=>Math.max(0,Math.min(1,x)), e=(t,a,b)=>smoother(clamp((t-a)/(b-a)));
function surface(base,kind,seed,repeat=[1,1]){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),R=rng(seed);
 g.fillStyle=base;g.fillRect(0,0,1024,1024);
 for(let i=0;i<2400;i++){g.fillStyle=R()<.5?'#182842':'#fff0c7';g.globalAlpha=.015+R()*.08;g.beginPath();g.ellipse(R()*1024,R()*1024,2+R()*20,1+R()*7,R()*3.14,0,6.29);g.fill();}
 g.globalAlpha=1;
 if(kind==='fabric'){for(let i=0;i<1024;i+=5){g.strokeStyle='rgba(20,25,40,.16)';g.beginPath();g.moveTo(i,0);g.lineTo(i,1024);g.stroke();g.strokeStyle='rgba(255,230,190,.11)';g.beginPath();g.moveTo(0,i);g.lineTo(1024,i);g.stroke();}}
 if(kind==='asphalt'){for(let i=0;i<2200;i++){g.fillStyle=R()<.5?'rgba(15,23,37,.25)':'rgba(220,210,190,.22)';g.fillRect(R()*1024,R()*1024,1+R()*3,1+R()*3);}for(let i=0;i<8;i++){let x=R()*1024,y=R()*1024;g.strokeStyle='rgba(26,35,48,.38)';g.lineWidth=2;g.beginPath();g.moveTo(x,y);for(let j=0;j<7;j++){x+=(R()-.45)*45;y+=R()*38;g.lineTo(x,y);}g.stroke();}}
 if(kind==='metal'){for(let i=0;i<120;i++){g.strokeStyle='rgba(245,248,255,.13)';g.beginPath();const y=R()*1024;g.moveTo(R()*850,y);g.lineTo(850+R()*174,y);g.stroke();}}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(...repeat);map.anisotropy=8;
 return new THREE.MeshStandardMaterial({map,roughness:kind==='metal'?.32:.87,metalness:kind==='metal'?.48:0,bumpMap:map,bumpScale:kind==='asphalt'?.035:kind==='fabric'?.008:.004});
}
const mat=(color,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const painted=t=>new THREE.MeshStandardMaterial({map:t,roughness:.88,bumpMap:t,bumpScale:.025});
function mesh(p,geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
const box=(p,w,h,d,x,y,z,m)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function ball(p,s,x,y,z,m){const o=mesh(p,new THREE.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(...s);return o;}
function rod(p,a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A);const o=mesh(p,new THREE.CylinderGeometry(r,r,v.length(),12),m,...A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;}
function sign(p,label,x,y,z,w,h,bg,fg){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle=fg;g.lineWidth=9;g.strokeRect(16,16,992,224);g.font='bold 118px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(label,512,128,930);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return mesh(p,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}),x,y,z);}
export async function setup({scene}){
 scene.background=new THREE.Color('#91b9d6');scene.fog=new THREE.Fog('#a4b9cb',13,45);
 const road=surface('#666a77','asphalt',2,[5,6]), plaster=surface('#dbb89a','plaster',9,[2,2]), blueWall=surface('#688b9b','plaster',7,[2,2]);
 const paving=painted(stoneTex({base:'#b1a69a',bw:128,bh:100,rep:[3,8],seed:23}));
 const wood=painted(woodTex({base:'#a36e48',rep:[2,1],seed:8}));
 const iron=surface('#aab7bf','metal',5), rubber=surface('#343743','fabric',19);
 const red=mat('#a63543',.34,.12), cream=mat('#f3d9aa'), frame=mat('#354d62'), glass=mat('#4a879c',.18,.25);
 box(scene,18,.2,28,0,-.12,-4,road);box(scene,4,.2,25,4,.02,-4,paving);box(scene,.2,.26,25,2,.07,-4,cream);
 for(let k=0;k<8;k++)box(scene,.10,.01,1.3,-1.7,.0,7-k*3,cream);
 // Real facade depth: bays, recessed panes, stone surrounds, ledges, cornices and awnings.
 for(let i=0;i<5;i++){
  const z=4-i*5.2,wall=i%2?blueWall:plaster;
  box(scene,3.8,5.8,5.05,6.3,2.9,z,wall);
  for(let f=0;f<2;f++)for(const dz of [-1.25,1.25]){
   const y=2.1+f*2.15;box(scene,.17,1.38,.94,4.35,y,z+dz,frame);box(scene,.19,1.16,.74,4.26,y,z+dz,glass);
   box(scene,.24,.055,.78,4.18,y,z+dz,cream);box(scene,.24,1.2,.06,4.18,y,z+dz,cream);box(scene,.42,.12,1.15,4.19,y-.73,z+dz,cream);
  }
  box(scene,.55,.18,5.0,4.25,5.8,z,cream);box(scene,.31,.16,5.0,4.29,3.25,z,cream);
 }
 // Shops behind scooter, and an open market on the adjacent side street.
 box(scene,12,4,.32,0,2,-5.7,plaster);
 for(const x of [-4.3,0,4.3]){box(scene,2.7,2.5,.15,x,1.35,-5.49,frame);box(scene,2.38,2.22,.16,x,1.35,-5.39,glass);box(scene,.10,2.4,.22,x,1.35,-5.27,cream);box(scene,2.8,.12,1.15,x,2.8,-5.1,red);}
 sign(scene,'KAFE',0,3.32,-5.43,2.1,.48,'#315767','#ffe9b6');
 market=new THREE.Group();scene.add(market);
 for(let i=0;i<3;i++){const x=-3.6+i*2.65,z=-2.7-i*.7;
  box(market,2,.82,.8,x,.44,z,wood);box(market,2.1,.12,1,x,.91,z,wood);
  for(const a of [-.9,.9])for(const b of [-.4,.4])rod(market,[x+a,0,z+b],[x+a,2.35,z+b],.035,iron);
  for(let s=0;s<8;s++)box(market,.26,.09,1.45,x-.91+s*.26,2.32,z,s%2?cream:red);
  for(let k=0;k<9;k++)ball(market,[.105,.10,.10],x-.76+(k%5)*.34,1.06,z-.2+Math.floor(k/5)*.3,mat(k%2?'#e79b30':'#839d36'));
 }
 for(let i=0;i<3;i++){const x=-5+i*4;rod(scene,[x,0,-4.5],[x,3.4,-4.5],.055,iron);ball(scene,[.19,.25,.19],x,3.45,-4.5,new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(2,1.65,1.1)}));}
 bike=new THREE.Group();scene.add(bike);bike.position.set(0,0,.8);
 for(const x of [-.72,.72]){
  const tire=mesh(bike,new THREE.TorusGeometry(.30,.078,16,40),rubber,x,.38,0);
  mesh(bike,new THREE.CylinderGeometry(.225,.225,.12,32),iron,x,.38,0).rotation.x=Math.PI/2;
  for(let k=0;k<8;k++){const a=k*Math.PI/4;rod(bike,[x,.38,.085],[x+.20*Math.cos(a),.38+.20*Math.sin(a),.085],.012,frame);}
 }
 ball(bike,[.83,.24,.28],-.12,.66,0,red);ball(bike,[.28,.55,.24],.63,.88,0,red);
 box(bike,.82,.09,.38,.05,.79,0,rubber);ball(bike,[.40,.11,.25],-.35,1.02,0,rubber);
 rod(bike,[.72,.38,0],[.45,1.40,0],.052,iron);rod(bike,[.45,1.40,-.31],[.45,1.40,.31],.034,iron);
 ball(bike,[.15,.12,.19],.74,1.17,0,cream);ball(bike,[.10,.10,.14],-.82,.89,0,red);
 bag=new THREE.Group();bike.add(bag);bag.position.set(-.72,1.15,0);
 const fabric=surface('#e4993c','fabric',11),darkFabric=surface('#85532b','fabric',12);
 box(bag,.64,.48,.56,0,.24,0,fabric);
 box(bag,.66,.035,.58,0,.46,0,darkFabric);box(bag,.65,.07,.58,0,.07,0,darkFabric);
 for(const x of [-.27,.27])box(bag,.035,.46,.58,x,.24,0,darkFabric);
 sign(bag,'HIZLI',0,.23,.286,.48,.20,'#b96b27','#fff0ca');
 lid=new THREE.Group();lid.position.set(0,.48,-.28);bag.add(lid);box(lid,.66,.075,.58,0,0,.29,fabric);
 for(let k=0;k<15;k++)box(bag,.024,.016,.018,-.29+k*.04,.474,.286,iron);
 rabbit=new THREE.Group();scene.add(rabbit);
 const fur=surface('#e9e1d3','fabric',27),pink=mat('#e4a6a8'),eye=mat('#302b3e');
 ball(rabbit,[.18,.22,.27],0,.22,0,fur);ball(rabbit,[.16,.16,.15],0,.43,.13,fur);ball(rabbit,[.10,.10,.10],0,.20,-.26,fur);
 for(const s of [-1,1]){
  const a=new THREE.Group();a.position.set(s*.08,.55,.12);rabbit.add(a);a.rotation.z=s*.16;
  ball(a,[.047,.18,.048],0,.15,0,fur);ball(a,[.028,.13,.021],0,.16,.039,pink);ears.push(a);
  ball(rabbit,[.021,.028,.022],s*.091,.45,.245,eye);
  const f=ball(rabbit,[.067,.056,.13],s*.11,.075,.09,fur);feet.push(f);
 }
 ball(rabbit,[.038,.023,.023],0,.39,.272,pink);
 courier=new Toon({cloth:'#d88b38',clothDark:'#8b4b35',trim:'#f9e3b2',buttons:'#e7d4a0',pocket:true,headW:278,headH:250,height:1.75,hair:'#3b354b'},scene);
 scene.add(new THREE.HemisphereLight('#b7d9ff','#675066',1.45));
 sun=new THREE.DirectionalLight('#ffe4b2',2.55);sun.position.set(-4,7,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:24});sun.shadow.normalBias=.018;scene.add(sun);
 camera=new CamPath([{t:0,pos:[2.0,1.52,4.4],look:[-.1,.95,.8],fov:48,creep:.15},
 {t:1.15,dur:1.15,pos:[.15,1.38,3.45],look:[-.45,1.1,.8],fov:42},
 {t:2.05,dur:.65,pos:[-1.6,1.73,2.42],look:[-.72,1.57,.8],fov:39,move:'glide'},
 {t:3.10,dur:.55,pos:[-2.25,1.30,3.0],look:[-.6,.85,.25],fov:48},
 {t:4.92,dur:1.65,pos:[-2.6,.9,1.65],look:[-1.45,.52,-1.7],fov:51}],{drift:.10,creep:.20});
}
export function frame(t,{cam}){
 t=clamp(t/5)*5;const view=camera.apply(cam,t);
 const open=e(t,1.65,2.24);lid.rotation.x=-1.42*open;
 const escape=e(t,2.2,3.0),run=e(t,3.0,5),hop=run>0?Math.abs(Math.sin((t-3)*11))*.16:0;
 rabbit.visible=t>1.82;
 rabbit.position.set(-.72-1.0*run,1.58+.21*e(t,1.82,2.2)-1.78*escape+.025*escape+hop,.8-.35*escape-2.1*run);
 if(t>=3)rabbit.position.y=hop;else if(t>2.2)rabbit.position.y=1.79*(1-escape)+Math.sin(Math.PI*escape)*.30;
 rabbit.rotation.y=t<2.5?.15:-2.7*e(t,2.5,3.3);
 ears.forEach((a,i)=>{a.rotation.x=.25*Math.sin(t*10+i)*open;a.rotation.z=(i?1:-1)*.16+.10*Math.sin(t*8);});
 feet.forEach((f,i)=>f.rotation.x=t>3?Math.sin(t*11+i*Math.PI)*.65:0);
 const chase=e(t,3.18,5),rx=.68-1.0*chase,rz=1.10-1.1*chase;
 courier.place(rx,0,rz,cam,[1,1,1],1);
 const stride=t>3.18?Math.sin((t-3.18)*13)*70:0;
 courier.draw({expr:t>1.8?'surprised':'smug',look:-.68,lookY:t>2.6?.7:0,blink:blinkAt(t,3,[1.8]),walk:stride,bob:t>3.18?Math.abs(stride)*-.07:0,lean:t>3.18?-7:0,armL:t>1.7?[65+stride*.25,28]:[17,12],armR:t>1.7?[42-stride*.22,45]:[10,12],lit:-1});
 courier.castFrom(sun.position);
 return {focus:view.pos.distanceTo(view.look),coc:5,range:5,bloom:.45,sat:1.08,contrast:1.08,vignette:.13,blur:2};
}
