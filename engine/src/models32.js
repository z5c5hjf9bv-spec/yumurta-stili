// 3.2 reusable bevelled models and architectural detail kit.
// Keep all additions outside the doorway and the camera/actor corridor.
import * as THREE from 'three';
import {box,beam,oval,mesh,material} from './world2.js';
import {rng} from './paint.js';
import {FRONT} from './continuity252.js';

export function bevelBox(w,h,d,r=.025){
 const radius=Math.min(r,w*.24,h*.24,d*.24);
 if(!(radius>0))throw new Error('Invalid bevel size');
 const g=new THREE.BoxGeometry(w,h,d,4,4,4);
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const half=[w/2,h/2,d/2],core=half.map(v=>v-radius);
 const remap=(q,H)=>Math.abs(q)<.001?0:Math.sign(q)*(Math.abs(q)>.75?H:H-radius);
 const unit=(u,H)=>.5+remap(u*2-1,H)/(2*H);
 for(let i=0;i<p.count;i++){
  const a=[p.getX(i),p.getY(i),p.getZ(i)].map((v,j)=>remap(v/half[j],half[j]));
  const c=a.map((v,j)=>Math.max(-core[j],Math.min(core[j],v)));
  const delta=new THREE.Vector3(a[0]-c[0],a[1]-c[1],a[2]-c[2]).normalize();
  const axis=Math.abs(n.getX(i))>.5?0:Math.abs(n.getY(i))>.5?1:2;
  const U=axis===0?half[2]:half[0],V=axis===1?half[2]:half[1];
  uv.setXY(i,unit(uv.getX(i),U),unit(uv.getY(i),V));
  p.setXYZ(i,c[0]+radius*delta.x,c[1]+radius*delta.y,c[2]+radius*delta.z);
  n.setXYZ(i,delta.x,delta.y,delta.z);
 }
 p.needsUpdate=n.needsUpdate=uv.needsUpdate=true;
 g.computeBoundingBox();g.computeBoundingSphere();g.userData.bevel32=true;return g;
}
export function softenFurniture(root){
 let count=0;
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.geometry?.type!=='BoxGeometry'||o.geometry.userData.bevel32)return;
  const {width:w,height:h,depth:d}=o.geometry.parameters;
  if(!['wood','metal'].includes(o.material?.userData?.surface31?.kind))return;
  // Do not change structural panels, aperture frames or doors.
  if(Math.max(w,h,d)>4||Math.min(w,h,d)<.075||[w,h,d].filter(v=>v>1.3).length>=2)return;
  const old=o.geometry;o.geometry=bevelBox(w,h,d,.025);old.dispose();count++;
 });return count;
}
export function roofTiles(parent){
 const run=4.8,rise=1.6,L=Math.hypot(run,rise),ang=Math.atan2(rise,run);
 const cols=24,rows=14,R=rng(3201);
 const geo=bevelBox(L/rows+.025,.075,10.6/cols-.018,.014);
 const mat=material('#ffffff',.86),tiles=new THREE.InstancedMesh(geo,mat,2*rows*cols);
 const o=new THREE.Object3D(),color=new THREE.Color();let i=0;
 for(const s of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const f=(row+.5)/rows;
  o.position.set(s*(run*f+.105*Math.sin(ang)),4+rise*(1-f)+.105*Math.cos(ang),FRONT-5-5.3+(col+.5)*10.6/cols);
  o.rotation.set(0,0,-s*ang);o.updateMatrix();tiles.setMatrixAt(i,o.matrix);
  color.setHSL(.035+R()*.017,.43+R()*.11,.34+R()*.11,THREE.SRGBColorSpace);tiles.setColorAt(i++,color);
 }
 tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.castShadow=tiles.receiveShadow=true;tiles.computeBoundingSphere();tiles.name='Roof tiles';parent.add(tiles);
 return tiles;
}
export function addModelDetails(scene,door,{wood,stone,metal}){
 const exterior=new THREE.Group(),interior=new THREE.Group();
 exterior.name='3.2 exterior detail kit';interior.name='3.2 workshop detail kit';scene.add(exterior,interior);
 const trim=material('#634632'),iron=material('#41464b',.48,.65),copper=material('#996947',.58,.44),cream=material('#d9c6a1'),green=material('#627e69'),red=material('#98523d');
 const B=(p,w,h,d,x,y,z,m,r=.018)=>mesh(p,bevelBox(w,h,d,r),m,x,y,z);
 const tiles=roofTiles(exterior);
 // Ridge cap and eaves, kept outside the window apertures.
 beam(exterior,[0,5.72,FRONT+.28],[0,5.72,FRONT-10.28],.105,red);
 for(const s of [-1,1]){
  const x=s*2.7;
  for(const dx of [-.80,.80])B(exterior,.12,1.67,.11,x+dx,2.05,FRONT+.19,trim);
  B(exterior,1.73,.14,.12,x,2.84,FRONT+.19,trim);
  B(exterior,1.82,.12,.43,x,1.25,FRONT+.22,stone);
  for(const dx of [-.48,.48])B(exterior,.10,.27,.15,x+dx,1.10,FRONT+.16,trim);
  for(const x2 of [s*4.32])B(exterior,.18,3.8,.18,x2,2,FRONT+.16,wood);
  // Timber fascia following the original roof slope.
  beam(exterior,[0,5.65,FRONT+.35],[s*4.8,4.05,FRONT+.35],.075,wood);
 }
 // Door hardware: small pieces move with the existing door pivot.
 for(const y of [.46,1.90]){
  B(door,.18,.20,.035,.15,y,.073,iron,.008);
  oval(door,.15,y,.104,[.025,.025,.014],metal);
 }
 B(door,.11,.24,.028,1.32,1.10,.066,copper,.009);
 // Workshop props are placed well away from the central movement corridor.
 const shelfZ=-11.3;
 for(const y of [2.0,2.95]){
  for(const x of [1.32,3.34])B(interior,.10,.16,.49,x,y-.12,-12.52,wood);
 }
 // A vise on the right end of the existing workbench.
 B(interior,.36,.065,.30,2.28,1.08,shelfZ,iron);
 B(interior,.27,.20,.21,2.28,1.21,shelfZ,metal);
 for(const dx of [-.12,.12])B(interior,.085,.12,.24,2.28+dx,1.36,shelfZ,iron);
 beam(interior,[2.08,1.20,shelfZ+.12],[2.48,1.20,shelfZ+.12],.019,metal);
 // Open toolbox on rear left of bench, with visible sides and tools.
 const tx=-.48,tz=-11.36;
 B(interior,.48,.055,.34,tx,1.08,tz,red);
 for(const s of [-1,1]){
  B(interior,.48,.16,.035,tx,1.18,tz+s*.153,red);
  B(interior,.035,.16,.34,tx+s*.222,1.18,tz,red);
 }
 for(let k=0;k<3;k++){
  const x=tx-.13+k*.13;
  beam(interior,[x,1.12,tz-.07],[x+.03,1.36,tz+.05],.022,metal);
 }
 // Wall-mounted tool rail on the right wall, not over a window.
 B(interior,.10,.67,1.36,4.31,1.88,-9.6,wood);
 for(let k=0;k<5;k++){
  const z=-10.1+k*.25;
  beam(interior,[4.20,2.03,z],[4.20,1.61,z],.022,k%2?metal:iron);
  if(k%2)B(interior,.075,.09,.16,4.20,1.63,z,metal,.008);
  else oval(interior,4.20,1.60,z,[.045,.07,.045],copper);
 }
 // Small wooden stool placed off the walking and camera route.
 const sx=3.10,sz=-7.65;
 const seat=mesh(interior,new THREE.CylinderGeometry(.31,.30,.095,24),wood,sx,.68,sz);
 for(const a of [0,Math.PI*2/3,Math.PI*4/3]){
  const cx=Math.cos(a),cz=Math.sin(a);
  beam(interior,[sx+cx*.24,.06,sz+cz*.24],[sx+cx*.18,.65,sz+cz*.18],.043,wood,.037);
 }
 // Decorative ceramic jars on the rear sill/workbench, not in the window opening.
 const jarMat=material('#a9a58b',.76),jarGeo=new THREE.LatheGeometry([
  new THREE.Vector2(0,0),new THREE.Vector2(.11,0),new THREE.Vector2(.14,.08),
  new THREE.Vector2(.145,.21),new THREE.Vector2(.09,.30),new THREE.Vector2(.087,.35),new THREE.Vector2(.105,.36),new THREE.Vector2(0,.36)],20);
 for(let k=0;k<2;k++){
  const jar=mesh(interior,jarGeo,jarMat,-.80+k*.33,1.05,-11.65);jar.scale.setScalar(1-k*.19);
 }
 return {exterior,interior,tiles};
}
