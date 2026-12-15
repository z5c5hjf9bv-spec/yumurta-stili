// Multi-blade grass tufts: tapered, curved geometry with root-to-tip colour.
import * as THREE from 'three';
import {rng} from './paint.js';
export function grassTufts(parent,{count=3300,x=0,z=0,w=12,d=18,seed=10,exclude=()=>false}={}){
 const R=rng(seed),verts=[],colors=[],indices=[],color=new THREE.Color();
 for(let b=0;b<5;b++){
  const a=b*2.399963,cs=Math.cos(a),sn=Math.sin(a),h=.20+R()*.24,wide=.014+R()*.012,bend=.07+R()*.13;
  const start=verts.length/3,ox=(R()-.5)*.11,oz=(R()-.5)*.11;
  for(let i=0;i<5;i++){
   const t=i/4,half=wide*Math.pow(1-t,.8),curve=bend*t*t;
   color.setRGB(.44+t*.56,.56+t*.44,.34+t*.58);
   for(const s of [-1,1]){
    verts.push(ox+cs*curve-sn*s*half,h*t,oz+sn*curve+cs*s*half);
    colors.push(color.r,color.g,color.b);
   }
   if(i<4){const k=start+i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:1});
 const rows=[];for(let i=0;i<count*3&&rows.length<count;i++){
  const X=x+(R()-.5)*w,Z=z+(R()-.5)*d;if(exclude(X,Z))continue;
  rows.push([X,Z,.55+R()*.9,R()*6.283]);
 }
 const o=new THREE.InstancedMesh(geo,mat,rows.length),tmp=new THREE.Object3D();
 rows.forEach(([X,Z,k,rot],i)=>{
  tmp.position.set(X,-.035,Z);tmp.rotation.set(0,rot,(R()-.5)*.15);tmp.scale.set(k,k*(.8+R()*.4),k);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
  color.setHSL(.19+R()*.09,.36+R()*.20,.33+R()*.19,THREE.SRGBColorSpace);o.setColorAt(i,color);
 });
 o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.receiveShadow=true;o.castShadow=false;o.computeBoundingSphere();parent.add(o);return o;
}
