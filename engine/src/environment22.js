// Reusable daylight landscape kit. Procedural, deterministic, no external asset dependencies.
import * as THREE from 'three';
import {rng} from './paint.js';
import {surface2,grass2} from './surface2.js';
import {material,box,beam,oval,mesh} from './world2.js';
const TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};

export function daylight(scene,{seed=61}={}){
 const R=rng(seed),w=2048,h=1024,c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),im=g.createImageData(w,h);
 const grid=Array.from({length:64*32},()=>R());
 const get=(x,y)=>grid[((y%32+32)%32)*64+((x%64+64)%64)];
 const noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return (get(a,b)*(1-u)+get(a+1,b)*u)*(1-v)+(get(a,b+1)*(1-u)+get(a+1,b+1)*u)*v;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const elevation=(.5-y/h)*Math.PI,up=clamp(Math.sin(elevation)),u=x/w;
  const horizon=[204,224,235],zenith=[93,159,209],ground=[179,195,174],k=Math.pow(up,.55);
  const a=u*16,b=y/h*22;
  const n=noise(a,b)*.58+noise(a*2,b*2)*.27+noise(a*4,b*4)*.11+noise(a*8,b*8)*.04;
  // Broad cloud shapes with softly layered edges; no grain or temporal noise.
  const band=smooth(up/.06)*(1-smooth((up-.68)/.25));
  const cloud=smooth((n-.51)/.18)*band;
  const shade=clamp(.65+n*.45);
  const i=(y*w+x)*4;
  for(let j=0;j<3;j++){
   const base=elevation>=0?horizon[j]*(1-k)+zenith[j]*k:horizon[j]*(1-smooth(-elevation/.5))+ground[j]*smooth(-elevation/.5);
   im.data[i+j]=base*(1-cloud*.83)+(244+j*3)*shade*cloud*.83;
  }
  im.data[i+3]=255;
 }
 g.putImageData(im,0,0);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.mapping=THREE.EquirectangularReflectionMapping;
 scene.background=tex;scene.fog=new THREE.Fog('#c3d6d6',23,100);
 return tex;
}

// Keep the comparison set flat under actors, road and architecture. Hills begin beyond it.
export function terrainHeight(x,z){
 const edge=Math.max(Math.abs(x)-10, -z-22,z-9);
 const k=smooth(edge/14);
 return k*(1.9+1.6*Math.sin(x*.085+z*.10)+1.2*Math.cos(z*.15-x*.07)+.65*Math.sin(x*.22+z*.16));
}
export function landscape(scene,groundMaterial){
 const g=new THREE.PlaneGeometry(150,150,108,108);g.rotateX(-Math.PI/2);g.translate(0,-.045,-26);
 const p=g.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=terrainHeight(x,z);p.setY(i,h-.045);
  c.setRGB(.86+.10*Math.sin(x*.22+z*.12),.90+.08*Math.sin(z*.18),.76+.12*Math.cos(x*.17-z*.09));
  col.set(c.toArray(),i*3);
 }p.needsUpdate=true;g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
 const m=groundMaterial.clone();m.vertexColors=true;m.map=groundMaterial.map.clone();m.map.repeat.set(28,28);m.map.needsUpdate=true;
 if(m.normalMap){m.normalMap=m.normalMap.clone();m.normalMap.repeat.set(28,28);m.normalMap.needsUpdate=true;}
 if(m.roughnessMap){m.roughnessMap=m.roughnessMap.clone();m.roughnessMap.repeat.set(28,28);m.roughnessMap.needsUpdate=true;}
 const o=mesh(scene,g,m);o.castShadow=false;return o;
}

function barkMaterial(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),R=rng(43);g.fillStyle='#82705a';g.fillRect(0,0,256,256);
 for(let i=0;i<180;i++){let x=R()*256;g.lineWidth=.6+R()*3;g.strokeStyle=R()<.5?'rgba(52,37,29,.28)':'rgba(220,193,142,.22)';g.beginPath();g.moveTo(x,0);for(let y=16;y<=256;y+=16){x+=(R()-.5)*8;g.lineTo(x,y);}g.stroke();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
 return new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.035,roughness:.95});
}
function leafGeometry(){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.08,.09,.015,0,.115,.035,.08,.09,.015,0,.22,0],3));
 g.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);g.computeVertexNormals();return g;
}
export function naturalGrove(parent,trees,{seed=73}={}){
 const R=rng(seed),bark=barkMaterial(),crowns=[],leaves=[],c=new THREE.Color(),tmp=new THREE.Object3D();
 for(const [x,z,height=4.5] of trees){
  const k=height/4.5,y=terrainHeight(x,z),base=new THREE.Vector3(x,y,z),trunk=new THREE.Vector3(x+.12*k,y+height*.55,z-.08*k);
  beam(parent,base.toArray(),trunk.toArray(),.20*k,bark,.105*k);
  beam(parent,trunk.toArray(),[x-.08*k,y+height*.88,z+.12*k],.105*k,bark,.035*k);
  for(let root=0;root<4;root++){const a=root*TAU/4+R()*.4;beam(parent,[x,y+.20*k,z],[x+Math.cos(a)*.52*k,y+.025,z+Math.sin(a)*.52*k],.065*k,bark,.018*k);}
  for(let b=0;b<8;b++){
   const a=b*2.399963+R()*.4,rad=(.72+R()*.67)*k;
   const end=new THREE.Vector3(x+Math.cos(a)*rad,y+height*(.57+R()*.25),z+Math.sin(a)*rad);
   const from=new THREE.Vector3(x,y+height*(.35+R()*.16),z);
   beam(parent,from.toArray(),end.toArray(),.061*k,bark,.021*k);
   for(let j=0;j<3;j++){
    const a2=a+(j-1)*.84,tip=end.clone().add(new THREE.Vector3(Math.cos(a2)*(.30+R()*.35)*k,(.16+R()*.47)*k,Math.sin(a2)*(.30+R()*.35)*k));
    beam(parent,end.toArray(),tip.toArray(),.021*k,bark,.008*k);
    const sx=(.36+R()*.20)*k,sy=(.27+R()*.18)*k,sz=(.38+R()*.20)*k;
    crowns.push([tip.x,tip.y,tip.z,sx,sy,sz]);
    // Real folded leaf geometry at the canopy surface, distributed on ellipsoids.
    if(z>-19)for(let l=0;l<42;l++){
     const az=R()*TAU,yy=R()*2-1,radial=Math.sqrt(1-yy*yy),s=.75+R()*.40;
     leaves.push([tip.x+Math.cos(az)*radial*sx*s,tip.y+yy*sy*s,tip.z+Math.sin(az)*radial*sz*s,.50+R()*.8]);
    }
   }
  }
  crowns.push([x,y+height*.93,z,.62*k,.45*k,.59*k]);
 }
 const coreGeo=new THREE.SphereGeometry(1,12,8),p=coreGeo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=1+.07*Math.sin(x*11+y*7+z*13);p.setXYZ(i,x*a,y*a,z*a);}coreGeo.computeVertexNormals();
 const core=new THREE.InstancedMesh(coreGeo,material('#ffffff',.98),crowns.length);
 const cards=new THREE.InstancedMesh(leafGeometry(),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,side:THREE.DoubleSide}),leaves.length);
 function fill(o,rows,detail){rows.forEach((v,i)=>{tmp.position.set(v[0],v[1],v[2]);tmp.rotation.set(R()*TAU,R()*TAU,R()*TAU);if(detail)tmp.scale.setScalar(v[3]);else tmp.scale.set(v[3],v[4],v[5]);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);c.setHSL(.21+R()*.08,.37+R()*.21,(detail?.34:.27)+R()*.16,THREE.SRGBColorSpace);o.setColorAt(i,c);});o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingSphere();o.receiveShadow=true;o.castShadow=!detail;parent.add(o);}
 fill(core,crowns,false);if(leaves.length)fill(cards,leaves,true);
 return {core,cards};
}

export function cottage(p,{x=4.7,z=-5,wood,stone,metal}){
 const plaster=material('#e2cfad'),tile=material('#ffffff',.87),dark=material('#4d4438'),glass=material('#81a4ac',.26,.15);
 const w=5,d=3.4,h=3.05;
 box(p,w,h,d,x,h/2,z,plaster);box(p,w+.24,.34,d+.24,x,.17,z,stone);
 const gable=new THREE.Shape();gable.moveTo(-w/2,0);gable.lineTo(w/2,0);gable.lineTo(0,1.35);gable.closePath();
 const roofWall=new THREE.ExtrudeGeometry(gable,{depth:d,bevelEnabled:false});mesh(p,roofWall,plaster,x,h,z-d/2);
 const eave=3.10,run=2.8,rise=1.45,L=Math.hypot(run,rise),ang=Math.atan2(rise,run);
 const tileGeo=new THREE.BoxGeometry(.37,.085,.38),rows=11,cols=12,count=2*rows*cols,R=rng(6),a=new THREE.Object3D(),col=new THREE.Color(),tiles=new THREE.InstancedMesh(tileGeo,tile,count);let id=0;
 for(const s of [-1,1]){
  const r=box(p,L,.13,4.0,x+s*run/2,eave+rise/2,z,dark);r.rotation.z=-s*ang;
  for(let row=0;row<rows;row++)for(let j=0;j<cols;j++){
   const u=(row+.5)/rows,xx=x+s*run*u,yy=eave+rise*(1-u)+.085;
   a.position.set(xx,yy,z-1.94+(j+.5)*3.88/cols);a.rotation.set(0,0,-s*ang);a.scale.set(1,1,1);a.updateMatrix();tiles.setMatrixAt(id,a.matrix);
   col.setHSL(.035+R()*.018,.42+R()*.14,.38+R()*.15,THREE.SRGBColorSpace);tiles.setColorAt(id++,col);
  }
  box(p,.17,.16,4.1,x+s*run,eave,z,wood);
  const wx=x+s*1.52;
  box(p,1.05,1.34,.18,wx,1.98,z+d/2+.055,stone);box(p,.81,1.06,.20,wx,1.98,z+d/2+.10,wood);
  box(p,.65,.90,.21,wx,1.98,z+d/2+.12,glass);
  box(p,.052,.96,.23,wx,1.98,z+d/2+.14,wood);box(p,.70,.052,.23,wx,1.98,z+d/2+.14,wood);
  box(p,1.22,.13,.36,wx,1.35,z+d/2+.16,stone);
  for(let j=0;j<6;j++)box(p,.032,.13,.11,wx+s*.54,1.44+j*.18,z+d/2+.14,wood);
 }
 tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.castShadow=tiles.receiveShadow=true;tiles.computeBoundingSphere();p.add(tiles);
 box(p,.22,.21,4.05,x,eave+rise,z,tile);
 box(p,.55,1.5,.65,x+1.18,4.15,z-.76,stone);box(p,.72,.14,.8,x+1.18,4.92,z-.76,stone);
 box(p,1.22,2.18,.19,x,1.21,z+d/2+.065,stone);box(p,1.02,2.02,.21,x,1.13,z+d/2+.09,wood);
 oval(p,x+.31,1.05,z+d/2+.225,[.05,.05,.035],metal);
 for(let i=0;i<3;i++)box(p,1.35+i*.19,.12,.34,x,.18-i*.055,z+d/2+.26+i*.29,stone);
 // Low porch lantern and timber lintels.
 box(p,1.45,.13,.22,x,2.31,z+d/2+.15,wood);
 box(p,.16,.29,.16,x- .86,2.35,z+d/2+.20,metal);
 box(p,.105,.18,.18,x-.86,2.35,z+d/2+.215,new THREE.MeshStandardMaterial({color:'#edd8a3',emissive:'#d9a64a',emissiveIntensity:.35}));
}
