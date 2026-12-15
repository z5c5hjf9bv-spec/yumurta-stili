// 3.4.1: a fixed scalp hairline projected into the existing egg-head card.
// Surface coordinates are head-local. The camera changes visibility, not
// the hairstyle. No view-dependent ellipse translation or radius changes.
const PI=Math.PI,HALF=PI/2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function hairline341(angle,yaw){
 // normalized vertical coordinate (-1 crown, +1 chin).
 // front hairline high, temples lower, back hairline near the nape.
 return -.24-.66*Math.cos(angle-yaw);
}
export function scalpPoint341(angle,q,w,h,asym=0,v={}){
 q=clamp(q,-1,1);
 // At either pole the horizontal radius is exactly zero, including floating-point roundoff.
 if(1-Math.abs(q)<1e-12)return [0,h*.5*(v.r||1)*Math.sign(q)];
 const n=q<0?(v.nT??1.75):(v.nB??2.3);
 const span=Math.pow(Math.max(0,1-Math.pow(Math.abs(q),n)),1/n);
 let x=span*Math.sin(angle);
 x*= (1+(v.egg??-.11)*q)*(1+asym*x*(.55+.45*q));
 return [w*.5*x,h*.5*(v.r||1)*q];
}
export function hairPaths341(yaw,w,h,asym=0,v={},segments=64){
 const left=hairline341(-HALF,yaw),right=hairline341(HALF,yaw);
 const line=[],outline=[];
 for(let i=0;i<=segments;i++){
  const a=-HALF+PI*i/segments;
  line.push(scalpPoint341(a,hairline341(a,yaw),w,h,asym,v));
 }
 // Follow the same head contour as headPath, then the projected hairline.
 for(let i=0;i<=segments;i++)outline.push(scalpPoint341(-HALF,-1+(left+1)*i/segments,w,h,asym,v));
 outline.push(...line.slice(1));
 for(let i=1;i<=segments;i++)outline.push(scalpPoint341(HALF,i===segments?-1:right+(-1-right)*i/segments,w,h,asym,v));
 return {line,outline};
}
export function drawHair341(g,yaw,w,h,asym,v){
 const {line,outline}=hairPaths341(yaw,w,h,asym,v);
 g.beginPath();g.moveTo(...outline[0]);
 for(const p of outline.slice(1))g.lineTo(...p);
 g.closePath();g.fill();
 // Stroke only the anatomical hairline. The outer skull contour is drawn
 // by the existing head ink pass, not as a second independent hair outline.
 g.beginPath();g.moveTo(...line[0]);
 for(const p of line.slice(1))g.lineTo(...p);
 g.lineWidth=5;g.lineJoin='round';g.lineCap='round';g.stroke();
}
