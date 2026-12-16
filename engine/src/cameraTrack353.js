// Generic continuous motion between two absolute-time camera tracks.
// C2 smootherstep weighting preserves endpoint position, velocity and acceleration.
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u>.5?1-smooth(1-u):u*u*u*(u*(u*6-15)+10)};
const mix=(a,b,w)=>a+(b-a)*w;
export function blendTracks353(from,to,start,end){
 if(typeof from!=='function'||typeof to!=='function'||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw Error('Invalid continuous track window');
 return t=>{
  if(t<=start)return from(t);
  if(t>=end)return to(t);
  const a=from(t),b=to(t),w=smooth((t-start)/(end-start));
  return {...a,pos:a.pos.map((v,i)=>mix(v,b.pos[i],w)),look:a.look.map((v,i)=>mix(v,b.look[i],w)),fov:mix(a.fov,b.fov,w),roll:mix(a.roll??0,b.roll??0,w),blur:0};
 };
}
