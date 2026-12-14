const $ = id => document.getElementById(id);
const canvas = $('out'), seek = $('seek'), status = $('status'), play = $('play'), record = $('record'), stop = $('stop');
const q = new URLSearchParams(location.search);
const story = /^[a-zA-Z0-9_-]+$/.test(q.get('story') || '') ? q.get('story') : 'is-odasi';
const scale = ['0.5','0.3333333333','0.6666666667'].includes(q.get('scale')) ? q.get('scale') : '0.5';
q.set('story',story); q.set('scale',scale); q.set('profile','live'); q.set('studio','1');
history.replaceState(null,'','?'+q);
$('quality').value = scale;
$('quality').onchange = () => { q.set('scale',$('quality').value); location.search=q.toString(); };
$('story').onchange = () => { q.set('story',$('story').value); location.search=q.toString(); };
const audio = new Audio(new URL('../../stories/'+story+'/voice/voice.wav',import.meta.url));
audio.preload='auto';
let meta, playing=false, recording=false, current=0, origin=0, raf=0, last=0, frames=0, statStart=0;
let audioCtx, destination, source, recorder, chunks=[], stream, objectUrl, recError=false;
const fmt = t => t.toFixed(1);
function controls(){
  play.disabled=!meta||recording;
  seek.disabled=!meta||recording;
  record.disabled=!meta||recording||!canvas.captureStream||!window.MediaRecorder||!window.AudioContext&&!window.webkitAudioContext;
  stop.disabled=!recording;
  $('quality').disabled=recording; $('story').disabled=recording;
  play.textContent=playing?'Duraklat':'Oynat';
}
function paint(t){
  current=Math.max(0,Math.min(t,meta.DUR));
  window.render(current); seek.value=current; $('time').textContent=fmt(current)+' / '+fmt(meta.DUR)+' sn';
}
function halt(){
  playing=false; cancelAnimationFrame(raf); audio.pause(); controls();
}
function finish(){
  halt();
  if(recording && recorder?.state!=='inactive') recorder.stop();
}
function loop(now){
  if(!playing)return;
  const t=(now-origin)/1000;
  if(now-last>=1000/meta.FPS-1||t>=meta.DUR){
    try{paint(t);}catch(e){status.textContent='Sahne hatası: '+e.message;finish();return;}
    last=now; frames++;
    if(now-statStart>=1000){$('stats').textContent=meta.W+' × '+meta.H+' · '+Math.round(frames*1000/(now-statStart))+' FPS';frames=0;statStart=now;}
  }
  if(t>=meta.DUR){finish();return;}
  raf=requestAnimationFrame(loop);
}
async function start(t){
  audio.currentTime=Math.min(t,Number.isFinite(audio.duration)?audio.duration:t);
  await audio.play();
  origin=performance.now()-t*1000; last=0; frames=0; statStart=performance.now(); playing=true;controls();
  raf=requestAnimationFrame(loop);
}
play.onclick=async()=>{
  if(playing){halt();return;}
  try{if(audioCtx)await audioCtx.resume();await start(current>=meta.DUR?0:current);status.textContent='Canlı önizleme oynuyor.';}catch(e){halt();status.textContent='Ses başlatılamadı: '+e.message;}
};
seek.oninput=()=>{halt();paint(Number(seek.value));audio.currentTime=current;};
function chooseMime(){
  const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'];
  return types.find(t=>MediaRecorder.isTypeSupported(t))||'';
}
record.onclick=async()=>{
  if(recording)return;
  halt();chunks=[];recError=false;recording=true;controls();$('download').hidden=true;$('result').hidden=true;
  try{
    if(!audioCtx){
      audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      source=audioCtx.createMediaElementSource(audio);destination=audioCtx.createMediaStreamDestination();
      source.connect(destination);source.connect(audioCtx.destination);
    }
    await audioCtx.resume();paint(0);
    stream=canvas.captureStream(meta.FPS);
    for(const track of destination.stream.getAudioTracks())stream.addTrack(track);
    const mimeType=chooseMime();
    recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:Math.max(1500000,Math.round(meta.W*meta.H*6)),audioBitsPerSecond:128000});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onerror=e=>{recError=true;status.textContent='Kayıt hatası: '+(e.error?.message||'bilinmiyor');finish();};
    recorder.onstop=()=>{
      halt();recording=false;stream?.getVideoTracks().forEach(t=>t.stop());controls();
      if(recError||!chunks.length){status.textContent='Kayıt tamamlanamadı.';return;}
      const type=recorder.mimeType||chunks[0].type||'video/webm';const blob=new Blob(chunks,{type});
      if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);
      const ext=type.includes('mp4')?'mp4':'webm';
      $('download').href=objectUrl;$('download').download='yumurta-shorts.'+ext;$('download').textContent='Videoyu kaydet (.'+ext+')';$('download').hidden=false;
      $('result').src=objectUrl;$('result').hidden=false;status.textContent='Kayıt hazır: '+ext.toUpperCase()+' · '+(blob.size/1048576).toFixed(1)+' MB';
    };
    recorder.start(1000);
    await start(0);
    status.textContent='Kayıt devam ediyor. Ekranı açık tut.';
  }catch(e){recError=true;halt();if(recorder&&recorder.state!=='inactive')recorder.stop();else{recording=false;stream?.getVideoTracks().forEach(t=>t.stop());controls();}status.textContent='Kayıt başlatılamadı: '+e.message;}
};
stop.onclick=finish;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording)finish();else if(document.hidden&&playing)halt();});
try{
  await import('./main.js');
  meta=window.__meta;seek.max=meta.DUR;paint(0);controls();
  status.textContent=record.disabled?'Sahne hazır. Bu tarayıcı canlı kaydı desteklemiyor; GitHub MP4 renderını kullan.':'Sahne hazır. Oynat veya video kaydet.';
  $('stats').textContent=meta.W+' × '+meta.H+' · hedef '+meta.FPS+' FPS';
}catch(e){status.textContent='Motor başlatılamadı: '+e.message;console.error(e);}
