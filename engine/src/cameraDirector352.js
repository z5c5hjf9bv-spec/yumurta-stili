// CameraDirector352: reusable deterministic shot compiler and collision/framing preflight.
// All positions are world-space xyz arrays. Shot sample functions must be pure and extend across their bridge windows.
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}

function smooth(x){x=clamp(x,0,1);return x>.5?1-smooth(1-x):x*x*x*(x*(x*6-15)+10)}

function add(a,b){return a.map((v,i)=>v+b[i])}

function sub(a,b){return a.map((v,i)=>v-b[i])}

function mul(a,k){return a.map(v=>v*k)}

function mix(a,b,u){return add(a,mul(sub(b,a),u))}

function len(a){return Math.hypot(...a)}

function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}

function unit(a){const n=len(a);return n>1e-8?mul(a,1/n):[0,0,0]}

function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}

function degrees(a){return a*180/Math.PI}

function rad(a){return a*Math.PI/180}

function v3(a){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw Error('CameraDirector352: expected finite xyz array');return a.slice()}

function readShot(shot,t){const s=shot.sample(t),pos=v3(s.pos),look=v3(s.look),fov=s.fov,roll=s.roll??0;if(!Number.isFinite(fov)||fov<20||fov>85||!Number.isFinite(roll)||len(sub(pos,look))<.2)throw Error('CameraDirector352: invalid camera pose at '+t);return {...s,pos,look,fov,roll,focus:len(sub(pos,look)),set:shot.set,shot:shot.id}}

function hitsBox(a,b,box,pad=0){let lo=0,hi=1;for(let i=0;i<3;i++){const d=b[i]-a[i],mn=box.min[i]-pad,mx=box.max[i]+pad;if(Math.abs(d)<1e-9){if(a[i]<mn||a[i]>mx)return false;continue}let u=(mn-a[i])/d,v=(mx-a[i])/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return false}return true}

function inFrame(s,point,aspect,margin){const f=unit(sub(s.look,s.pos)),r=unit(cross(f,[0,1,0])),up=cross(r,f),delta=sub(point,s.pos),z=dot(delta,f);if(z<=.11||len(r)<.9)return false;const x=dot(delta,r),y=dot(delta,up),a=rad(s.roll||0),xx=x*Math.cos(a)+y*Math.sin(a),yy=-x*Math.sin(a)+y*Math.cos(a),q=z*Math.tan(rad(s.fov)/2);return Math.abs(xx)<=q*aspect*margin&&Math.abs(yy)<=q*margin}

function bridgeState352(a,b,p,t){const w=smooth((t-p.start)/(p.end-p.start)),h=4*w*(1-w),l=readShot(a,t),r=readShot(b,t),pos=add(mix(l.pos,r.pos,w),mul(p.offset,h)),look=mix(l.look,r.look,w),fov=l.fov+(r.fov-l.fov)*w+p.widen*h;return {pos,look,fov,roll:l.roll+(r.roll-l.roll)*w,focus:len(sub(pos,look)),blur:0,set:a.set,shot:w<.5?a.id:b.id,bridge:true,weight:w}}

function inspectCamera352(sample,start,end,opt={}){const hz=opt.hz??120,maxSpeed=opt.maxSpeed??6.5,maxTurn=opt.maxTurn??40,maxZoom=opt.maxZoom??45,floor=opt.floor??.35,margin=opt.clearance??.12,boxes=opt.boxes??{},cuts=opt.cuts??[],aspect=opt.aspect??9/16,framing=opt.framing??.92;let prev=null,lastT=start,stats={samples:0,maxSpeed:0,maxTurn:0,maxZoom:0,issues:[]};const issue=(t,msg)=>{if(stats.issues.length<12)stats.issues.push({t:+t.toFixed(4),message:msg})};const count=Math.max(1,Math.ceil((end-start)*hz));for(let i=0;i<=count;i++){const t=i===count?end:start+i*(end-start)/count,s=sample(t);stats.samples++;const heading=unit(sub(s.look,s.pos)),solids=boxes[s.set]??[];if(![...s.pos,...s.look,s.fov,s.roll??0].every(Number.isFinite)||len(sub(s.look,s.pos))<.2||s.fov<20||s.fov>85)issue(t,'invalid pose');if(s.pos[1]<floor)issue(t,'camera below floor');for(const box of solids){if(hitsBox(s.pos,s.pos,box,margin))issue(t,'camera inside solid');if(opt.checkSight&&hitsBox(s.pos,s.look,box,0))issue(t,'aim occluded by solid')}
if(prev){const cut=cuts.some(c=>c.time>lastT&&c.time<=t);if(s.set!==prev.set&&!cut)issue(t,'undeclared set change');if(!cut){const dt=t-lastT,sp=len(sub(s.pos,prev.pos))/dt,turn=degrees(Math.acos(clamp(dot(heading,prev.heading),-1,1)))/dt,zoom=Math.abs(s.fov-prev.fov)/dt;stats.maxSpeed=Math.max(stats.maxSpeed,sp);stats.maxTurn=Math.max(stats.maxTurn,turn);stats.maxZoom=Math.max(stats.maxZoom,zoom);if(sp>maxSpeed+1e-6)issue(t,'camera translation too fast');if(turn>maxTurn+1e-6)issue(t,'camera rotation too fast');if(zoom>maxZoom+1e-6)issue(t,'lens change too fast');for(const box of solids)if(hitsBox(prev.pos,s.pos,box,margin))issue(t,'camera path intersects solid')}}for(const p of opt.required?.(t,s)??[]){if(!inFrame(s,v3(p),aspect,framing))issue(t,'required subject outside frame')}
if(stats.issues.length>=12)break;prev={...s,heading};lastT=t}return {...stats,ok:stats.issues.length===0}}

class CameraDirector352{
 constructor(shots,opt={}){
  if(!Array.isArray(shots)||!shots.length||shots[0].start!==0||!Number.isFinite(opt.duration)||opt.duration<=0)throw Error('CameraDirector352: first shot at zero and positive duration required');
  this.opt={aspect:9/16,maxSpeed:6.5,maxTurn:40,maxZoom:45,clearance:.12,framing:.92,floor:.35,...opt};this.shots=shots.map((s,i)=>({...s,id:s.id??'shot-'+i,set:s.set??'world'}));this.cuts=[];this.bridges=[];
  for(let i=0;i<this.shots.length;i++){const s=this.shots[i];if(typeof s.sample!=='function'||!Number.isFinite(s.start)||s.start<0||s.start>=opt.duration||(i&&s.start<=this.shots[i-1].start))throw Error('CameraDirector352: invalid shot order');if(!['auto','glide','cut'].includes(s.mode??'auto'))throw Error('CameraDirector352: invalid mode');if(!i)continue;const a=this.shots[i-1];if(s.mode==='cut'||a.set!==s.set){if(this.opt.singleTake||((this.opt.noSameSetCuts)&&a.set===s.set))throw Error('CameraDirector352: cut forbidden by continuous camera policy');if(s.mode==='glide'&&a.set!==s.set)throw Error('CameraDirector352: cannot glide between disconnected sets');if(s.mode==='cut'&&!s.reason)throw Error('CameraDirector352: explicit cut needs a reason');this.cuts.push({time:s.start,reason:s.reason??'set change',from:a.set,to:s.set});continue}this.bridges.push(this.plan(i))}
 }
 required(t,s,bridge){const a=this.shots[bridge.index-1],b=this.shots[bridge.index],w=s.weight??smooth((t-bridge.start)/(bridge.end-bridge.start)),points=(shot)=>shot.subjects?.(t)??[readShot(shot,t).look];if(w<.18)return points(a);if(w>.82)return points(b);if(w>=.45&&w<=.55)return [...points(a),...points(b)];return []}
 plan(i){
  const a=this.shots[i-1],b=this.shots[i],boundary=b.start,lo=(a.start+boundary)/2,hi=(boundary+(this.shots[i+1]?.start??this.opt.duration))/2,avail=hi-lo;
  const preferred=clamp(b.transitionSeconds??2.8,.35,avail),ds=[preferred,Math.min(avail,preferred*1.25),avail].filter((x,j,l)=>x>.1&&l.indexOf(x)===j);
  let detail='no legal bridge';
  for(const duration of ds){
   const start=clamp(boundary-.4*duration,lo,hi-duration),end=start+duration,mid=(start+end)/2,l=readShot(a,mid),r=readShot(b,mid),p=mix(l.pos,r.pos,.5),aim=mix(l.look,r.look,.5),d=len(sub(l.look,r.look)),h=unit([p[0]-aim[0],0,p[2]-aim[2]]);
   if(len(h)<.5)h[2]=-1;
   const setback=Math.max(.65,d*.82),rise=Math.max(.18,d*.18),widen=Math.max(0,Math.min(17,65-Math.max(l.fov,r.fov)));
   for(const lift of [0,.9,1.8,3])for(const scale of [1,.65,1.3,0,1.7])for(const angle of [0,-35,35,-70,70]){
    const c=Math.cos(rad(angle)),s=Math.sin(rad(angle)),offset=[(h[0]*c-h[2]*s)*setback*scale,rise+lift,(h[0]*s+h[2]*c)*setback*scale],plan={index:i,start,end,offset,widen};
    const get=t=>bridgeState352(a,b,plan,t),report=inspectCamera352(get,start,end,{...this.opt,hz:120,required:(t,s)=>this.required(t,s,plan)});
    if(report.ok)return {...plan,metrics:{samples:report.samples,maxSpeed:report.maxSpeed,maxTurn:report.maxTurn,maxZoom:report.maxZoom}};
    detail=report.issues[0]?.message??detail;
   }
  }
  throw Error('CameraDirector352: cannot bridge '+a.id+' -> '+b.id+' ('+detail+'); adjust shot timing/obstacles or declare a motivated cut');
 }
 at(t){t=clamp(t,0,this.opt.duration);const b=this.bridges.find(p=>t>=p.start&&t<=p.end);if(b)return bridgeState352(this.shots[b.index-1],this.shots[b.index],b,t);let i=0;while(i+1<this.shots.length&&this.shots[i+1].start<=t)i++;return readShot(this.shots[i],t)}
 validate(){return inspectCamera352(t=>this.at(t),0,this.opt.duration,{...this.opt,cuts:this.cuts,required:(t,s)=>{const b=this.bridges.find(p=>t>=p.start&&t<=p.end);const extra=this.opt.required?.(t,s)??[];if(b)return [...this.required(t,s,b),...extra];const shot=this.shots.find(p=>p.id===s.shot);return [...(shot?.requireFrame?shot.subjects?.(t)??[s.look]:[]),...extra]}})}
 assertValid(){const r=this.validate();if(!r.ok)throw Error('CameraDirector352 preflight: '+JSON.stringify(r.issues));return r}
}

export {CameraDirector352,inspectCamera352,bridgeState352};
