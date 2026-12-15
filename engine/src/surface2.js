// Independent colour / height / roughness maps for the 2.0 graphics lab.
import * as THREE from 'three';
import {rng,stoneTex,woodTex} from './paint.js';
const clamp=x=>Math.max(0,Math.min(1,x));
function mapFrom(w,h,fill,repeat,color=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),im=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=4*(y*w+x);const v=fill(x,y);im.data[i]=v[0];im.data[i+1]=v[1];im.data[i+2]=v[2];im.data[i+3]=255;}
 g.putImageData(im,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=8;return t;
}
export function surface2(kind,{seed=1,repeat=[1,1],size=512,detail=false}={}){
 const R=rng(seed),n=size,grid=32,noise=Array.from({length:grid*grid},()=>R());
 const h=new Float32Array(n*n),r=new Float32Array(n*n);
 const colors=new Uint8Array(n*n*3);
 const palettes={stone:[184,166,141],wood:[151,111,70],soil:[148,111,72],grass:[100,139,70],metal:[111,125,133]};
 const base=palettes[kind];if(!base)throw new Error('Unknown surface '+kind);
 function soft(x,y){const a=x/n*grid,b=y/n*grid,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
 const get=(k,l)=>noise[((l+grid)%grid)*grid+((k+grid)%grid)];
 const s=u*u*(3-2*u),t=v*v*(3-2*v);
 return (get(i,j)*(1-s)+get(i+1,j)*s)*(1-t)+(get(i,j+1)*(1-s)+get(i+1,j+1)*s)*t;}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,grain=soft(x,y)-.5,fine=R()-.5;let relief=.5+grain*.25+fine*.045,shade=1+grain*.18+fine*.045,rough=.85;
  if(kind==='stone'){const row=Math.floor(y/(n/8)),u=((x+(row%2)*n/8)%(n/4))/(n/4),v=(y%(n/8))/(n/8);const edge=Math.min(u,1-u,v,1-v);const bevel=clamp(edge/.055);relief=.14+bevel*.65+grain*.10;shade=(.58+.42*bevel)*(1+grain*.16);rough=.9;}
  if(kind==='wood'){const plank=x/(n/8),edge=Math.min(plank%1,1-plank%1),line=clamp(edge/.035);const grainLine=Math.sin(x*.29+soft(x,y)*8+Math.sin(y*.025)*.8);relief=.16+.62*line+grainLine*.035+grain*.05;shade=(.64+.36*line)*(1+grainLine*.07+grain*.19);rough=.72;}
  if(kind==='metal'){relief=.5+grain*.04+Math.sin(y*.8)*.008;shade=1+grain*.08;rough=.38+grain*.12;}
  if(detail){
   // Larger scale colour variation, with restrained high frequency relief to avoid sparkling.
   const broad=soft(x*.25,y*.25)-.5,mid=soft(x*2,y*2)-.5;
   shade*=1+broad*.18+mid*.065;relief+=mid*.022;
   if(kind==='soil'||kind==='grass'){shade*=1+Math.sin(x/n*12.566+grain*2)*.028;relief+=broad*.06;}
  }
  h[i]=clamp(relief);r[i]=clamp(rough+grain*.1);for(let k=0;k<3;k++)colors[i*3+k]=Math.round(255*clamp(base[k]*shade/255));
 }
 const get=(x,y)=>h[((y+n)%n)*n+((x+n)%n)];
 const map=mapFrom(n,n,(x,y)=>colors.subarray(3*(y*n+x),3*(y*n+x)+3),repeat,true);
 const normalMap=mapFrom(n,n,(x,y)=>{const a=(get(x-1,y)-get(x+1,y))*2,b=(get(x,y+1)-get(x,y-1))*2,z=Math.hypot(a,b,1);return [(a/z*.5+.5)*255,(b/z*.5+.5)*255,(1/z*.5+.5)*255];},repeat);
 const roughnessMap=mapFrom(n,n,(x,y)=>{const v=r[y*n+x]*255;return [v,v,v];},repeat);
 return new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,normalScale:new THREE.Vector2(detail?.48:.65,detail?.48:.65),roughness:1,metalness:kind==='metal'?.5:0});
}
// Thin curved grass blades, grouped as instances rather than thousands of draw calls.
export function grass2(p,{count=4200,x=0,z=0,w=12,d=12,seed=10}={}){
 const R=rng(seed),g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute([-.045,0,0,.045,0,0,-.027,.18,.025,.027,.18,.025,0,.37,.11],3));
 g.setIndex([0,1,2,1,3,2,2,3,4]);g.computeVertexNormals();
 const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,side:THREE.DoubleSide});
 const a=new THREE.Object3D(),o=new THREE.InstancedMesh(g,m,count),c=new THREE.Color();
 for(let i=0;i<count;i++){const X=x+(R()-.5)*w,Z=z+(R()-.5)*d;a.position.set(X,.008,Z);a.rotation.set(0,R()*Math.PI*2,(R()-.5)*.24);a.scale.set(.55+R()*.7,.45+R()*.7,1);a.updateMatrix();o.setMatrixAt(i,a.matrix);c.setHSL(.23+R()*.08,.32+R()*.24,.27+R()*.18);o.setColorAt(i,c);}
 o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.receiveShadow=true;o.castShadow=false;o.computeBoundingSphere();p.add(o);return o;
}
