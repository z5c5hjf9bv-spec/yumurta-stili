// Reusable environment and character motion primitives, frame deterministic.
import * as THREE from 'three';
import {rng, stoneTex, woodTex} from './paint.js';
export const material=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
export function textured(map,bump=.025){return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:bump,roughness:.88});}
export function mesh(p,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
export const box=(p,w,h,d,x,y,z,m)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
export function oval(p,x,y,z,s,m){const o=mesh(p,new THREE.SphereGeometry(1,20,12),m,x,y,z);o.scale.set(...s);return o;}
export function beam(p,a,b,r,m,r2=r){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A);const o=mesh(p,new THREE.CylinderGeometry(r2,r,v.length(),8),m,...A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;}
export function earth(seed=1){const R=rng(seed),c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#aa8050';g.fillRect(0,0,1024,1024);for(let i=0;i<9000;i++){g.fillStyle=R()<.5?'rgba(75,48,29,.13)':'rgba(242,201,142,.17)';g.beginPath();g.ellipse(R()*1024,R()*1024,1+R()*11,1+R()*4,R()*6.28,0,6.29);g.fill();}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,10);t.anisotropy=8;return textured(t,.045);}
export function wheat(parent,{count=1500,x=0,z=0,w=12,d=14,seed=5}={}){
 const R=rng(seed), stem=new THREE.InstancedMesh(new THREE.CylinderGeometry(.010,.016,.65,5),material('#ac842c'),count), head=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075,1),material('#e5b860'),count), leaves=new THREE.InstancedMesh(new THREE.ConeGeometry(.035,.31,4),material('#9d913c'),count*2);
 const a=new THREE.Object3D(),rows=[];for(let i=0;i<count;i++){const X=x+(R()-.5)*w,Z=z+(R()-.5)*d,H=.55+R()*.38,phase=R()*6.28;rows.push({X,Z,H,phase});a.position.set(X,H*.50,Z);a.rotation.set(.08,0,.08);a.scale.set(1,H/.65,1);a.updateMatrix();stem.setMatrixAt(i,a.matrix);a.position.set(X-.03,H+.04,Z);a.scale.set(.55,1.8,.65);a.updateMatrix();head.setMatrixAt(i,a.matrix);for(let s=0;s<2;s++){a.position.set(X+(s?-.06:.06),H*(.4+s*.15),Z);a.rotation.set(.25,0,s?.65:-.65);a.scale.set(1,1,1);a.updateMatrix();leaves.setMatrixAt(i*2+s,a.matrix);}}
 for(const o of [stem,head,leaves]){o.castShadow=false;o.receiveShadow=true;parent.add(o);o.computeBoundingSphere();}
 return {animate(t){for(let i=0;i<count;i++){const {X,Z,H,phase}=rows[i],s=.10*Math.sin(t*2.7+X*.45+phase*.18);a.position.set(X+s*.25,H*.5,Z);a.rotation.set(.06,0,s);a.scale.set(1,H/.65,1);a.updateMatrix();stem.setMatrixAt(i,a.matrix);a.position.set(X-s*H*.5,H+.04,Z);a.scale.set(.55,1.8,.65);a.updateMatrix();head.setMatrixAt(i,a.matrix);}stem.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true;}};
}
export function tree(p,x,z,seed=1){const R=rng(seed),bark=material('#776b58'),leaf=material('#748b58');beam(p,[x,0,z],[x+.2,3.8,z],.18,bark,.09);for(let k=0;k<6;k++){let a=k*1.9,xx=x+Math.sin(a)*(.8+R()),zz=z+Math.cos(a)*(.8+R()),yy=2.6+R()*1.8;beam(p,[x,1.7+R(),z],[xx,yy,zz],.065,bark,.025);oval(p,xx,yy,zz,[.75+R()*.45,.45+R()*.35,.7+R()*.4],leaf);}}
export function sky(scene){scene.background=new THREE.Color('#a5cce4');scene.fog=new THREE.Fog('#b9c9cd',18,65);}
export function wood(){return textured(woodTex({base:'#966f4b',w:1024,h:1024,rep:[2,2]}),.035);}
export function stone(){return textured(stoneTex({base:'#d6c6a9',w:1024,h:1024,bw:180,bh:100,rep:[2,2]}),.03);}
export function acting(t,{speed=0,emotion='neutral',seed=1,gesture=0}={}){const phase=t*speed*5.7+seed,step=Math.sin(phase),moving=speed>.05;return {expr:emotion,walk:moving?step*Math.min(110,speed*48):0,bob:moving?-Math.abs(step)*13:Math.sin(t*2.4+seed)*2.8,lean:moving?-Math.min(12,speed*5):gesture*3,tilt:Math.sin(t*2.2+seed)*2+gesture*7,armL:[18+(moving?step*48:gesture*85),24],armR:[18-(moving?step*48:gesture*35),26],brow:emotion==='surprised'?1:0};}
