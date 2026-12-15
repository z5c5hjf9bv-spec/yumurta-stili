// 3.1 deterministic periodic PBR materials, independent albedo, normal and roughness.
// No downloaded assets, temporal noise, geometry displacement or extra render passes.
import * as THREE from 'three';
import {rng} from './paint.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const fract=x=>x-Math.floor(x);
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
export const MATERIALS=Object.freeze({
 wood:{color:[151,111,70],tile:1.6,rough:.69,metal:0,depth:.0035,normal:.75},
 boards:{color:[151,111,70],tile:1.6,rough:.76,metal:0,depth:.006,normal:.75},
 stone:{color:[184,166,141],tile:1.6,rough:.88,metal:0,depth:.013,normal:.82},
 plaster:{color:[221,201,167],tile:2,rough:.9,metal:0,depth:.003,normal:.72},
 interior:{color:[189,169,139],tile:2,rough:.91,metal:0,depth:.003,normal:.72},
 roof:{color:[137,78,57],tile:1.6,rough:.84,metal:0,depth:.009,normal:.78},
 soil:{color:[148,111,72],tile:2.4,rough:.95,metal:0,depth:.008,normal:.68},
 grass:{color:[100,139,70],tile:5.36,rough:.94,metal:0,depth:.006,normal:.60},
 metal:{color:[111,125,133],tile:.6,rough:.46,metal:.68,depth:.0007,normal:.48}
});
function periodic(seed,size){
 const R=rng(seed),data=Float32Array.from({length:size*size},()=>R());
 const get=(x,y)=>data[((y%size+size)%size)*size+((x%size+size)%size)];
 return (u,v)=>{const a=u*size,b=v*size,x=Math.floor(a),y=Math.floor(b),s=smooth(a-x),t=smooth(b-y);return mix(mix(get(x,y),get(x+1,y),s),mix(get(x,y+1),get(x+1,y+1),s),t);};
}
export function sampler31(kind,seed=31){
 const p=MATERIALS[kind];if(!p)throw new Error('Unknown material '+kind);
 const coarse=periodic(seed,8),mid=periodic(seed+13,32),fine=periodic(seed+29,128);
 return (u,v)=>{
  u=fract(u);v=fract(v);
  const a=coarse(u,v)-.5,b=mid(u,v)-.5,c=fine(u,v)-.5;
  let shade=1+a*.20+b*.10+c*.04,height=.5+a*.21+b*.15+c*.06,rough=p.rough+b*.08;
  if(kind==='wood'||kind==='boards'){
   const warp=coarse(u,v)*.025+.007*Math.sin(v*TAU*2);
   const vein=Math.sin(TAU*(u*38+warp*38)),grain=Math.sin(TAU*(u*106+warp*48));
   const fiber=mid(u,fract(v*.0+v))-.5;
   shade=1+.13*a+.09*vein+.025*grain+.055*fiber;
   height=.55+.08*vein+.025*grain+.10*b;
   rough=p.rough+.07*a+.04*vein;
   if(kind==='boards'){
    const plank=fract(u*8),edge=Math.min(plank,1-plank),seam=smooth(edge/.036);
    const row=Math.floor(u*8),join=fract(v+(row%2)*.5),end=smooth(Math.min(join,1-join)/.012);
    const bevel=Math.min(seam,end);shade*=.49+.51*bevel;height=.12+.76*bevel+height*.10;
    shade*=.94+.10*coarse((row+.5)/8,.1);
   }
  }else if(kind==='stone'||kind==='roof'){
   const rows=kind==='stone'?4:6,cols=kind==='stone'?3:4;
   const row=Math.floor(v*rows),x=fract(u*cols+(row%2)*.5),y=fract(v*rows);
   const edge=Math.min(x,1-x,y,1-y),bevel=smooth((edge-.018)/.045);
   const block=coarse(fract((Math.floor(u*cols+(row%2)*.5)+.5)/cols),(row+.5)/rows)-.5;
   height=.09+bevel*(.67+a*.12+b*.08+c*.025);
   shade=(.50+.50*bevel)*(1+block*.19+a*.14+b*.065+c*.03);
   rough=p.rough+(1-bevel)*.07+b*.06;
  }else if(kind==='plaster'||kind==='interior'){
   shade=1+a*.11+b*.055+c*.025;
   height=.5+a*.16+b*.20+c*.12;rough=p.rough+b*.06;
  }else if(kind==='metal'){
   const brush=Math.sin(TAU*(v*96+.18*Math.sin(TAU*u*2)));
   shade=1+a*.12+b*.04+brush*.014;
   height=.5+a*.08+b*.04+brush*.022;
   rough=p.rough+a*.17+b*.055+brush*.015;
  }else if(kind==='soil'||kind==='grass'){
   const fleck=smooth((c+.5-.68)/.25);
   shade=1+a*.25+b*.14+c*.05-fleck*.045;
   height=.5+a*.24+b*.17+c*.06;rough=p.rough+b*.06;
  }
  return {shade:Math.max(.25,shade),height:clamp(height),roughness:Math.max(.28,clamp(rough))};
 };
}
export function maps31(kind,{seed=31,size=512}={}){
 const p=MATERIALS[kind],sample=sampler31(kind,seed),n=size,albedo=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),h=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,j=i*4,s=sample(x/n,y/n);h[i]=s.height;
  for(let k=0;k<3;k++)albedo[j+k]=Math.round(255*clamp(p.color[k]*s.shade/255));
  albedo[j+3]=255;rough[j]=rough[j+1]=rough[j+2]=Math.round(s.roughness*255);rough[j+3]=255;
 }
 const get=(x,y)=>h[((y+n)%n)*n+((x+n)%n)],strength=p.depth*n/(2*p.tile);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(get(x-1,y)-get(x+1,y))*strength,dy=(get(x,y-1)-get(x,y+1))*strength,len=Math.hypot(dx,dy,1),j=(y*n+x)*4;
  normal[j]=Math.round((dx/len*.5+.5)*255);normal[j+1]=Math.round((dy/len*.5+.5)*255);normal[j+2]=Math.round((1/len*.5+.5)*255);normal[j+3]=255;
 }
 return {albedo,normal,rough};
}
export function surface31(kind,{seed=31,size=512,anisotropy=8}={}){
 const p=MATERIALS[kind],maps=maps31(kind,{seed,size});
 function tex(data,color){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=anisotropy;t.needsUpdate=true;return t;
 }
 const m=new THREE.MeshStandardMaterial({map:tex(maps.albedo,true),normalMap:tex(maps.normal,false),roughnessMap:tex(maps.rough,false),normalScale:new THREE.Vector2(p.normal,p.normal),roughness:1,metalness:p.metal});
 m.userData.surface31={kind,tile:p.tile};return m;
}
// Scale existing box UVs by real dimensions. Keep mesh shape, transform and shadow casters.
export function scaleBoxUV(mesh){
 const g=mesh.geometry,tag=mesh.material?.userData?.surface31;
 if(!tag||g?.type!=='BoxGeometry'||g.userData.surface31UV)return false;
 const {width:w,height:h,depth:d}=g.parameters,uv=g.attributes.uv,n=g.attributes.normal;
 const grain=tag.kind==='wood'||tag.kind==='boards';
 for(let i=0;i<uv.count;i++){
  const face=g.userData.bevel32?Math.floor(i/25):-1;
  const x=face>=0?(face<2?1:0):Math.abs(n.getX(i)),y=face>=0?(face>=2&&face<4?1:0):Math.abs(n.getY(i));
  const U=x>.5?d:w,V=y>.5?d:h;
  const u=uv.getX(i),v=uv.getY(i);
  if(grain&&U>V)uv.setXY(i,v*V/tag.tile,(1-u)*U/tag.tile);
  else uv.setXY(i,u*U/tag.tile,v*V/tag.tile);
 }
 uv.needsUpdate=true;g.userData.surface31UV=true;return true;
}
export function scaleSurfaceUV(root){
 let changed=0;root.traverse(o=>{if(o.isMesh&&scaleBoxUV(o))changed++;});return changed;
}
