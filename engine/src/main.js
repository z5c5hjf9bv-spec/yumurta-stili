// main.js — loads a story, exposes window.render(t) for frame-exact capture (no Remotion, no realtime clock).
// URL: /engine/index.html?story=is-odasi[&scale=0.5][&nocap=1]
import * as THREE from 'three';
import { Post } from './post.js';
import { rasterSize } from './quality33.js';
import { CameraDirector352 } from './cameraDirector352.js';
import { prepareCamera354 } from './cameraPolicy354.js';
import { groupWords, drawCaption } from './captions.js';

const q = new URLSearchParams(location.search);
const STORY = q.get('story') || 'is-odasi';
const SCALE = parseFloat(q.get('scale') || '1');
const LIVE = q.get('profile') === 'live';
const DRAFT = LIVE || q.get('profile') === 'draft';
const {W,H,RW,RH,factor} = rasterSize(Math.round(1080 * SCALE), Math.round(1920 * SCALE), DRAFT ? 1 : (q.get('ssaa') ?? 1));

const glc = document.getElementById('gl'), out = document.getElementById('out');
glc.width = RW; glc.height = RH; out.width = W; out.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;        // post.js refreshes the shadow maps once per frame, in the world pass
const g = out.getContext('2d');
if(factor>1){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';}
const drawRaster=()=>g.drawImage(glc,0,0,W,H);

if (!/^[a-zA-Z0-9_-]+$/.test(STORY)) throw new Error('Geçersiz hikâye adı');
const base = new URL(`../../stories/${STORY}/`, import.meta.url).href;
const story = await import(base + 'story.js');
const words = await (await fetch(base + (story.WORDS || 'voice/words.json'))).json();
const env = await (await fetch(base + (story.ENV || 'voice/env.json'))).json().catch(() => []);
const groups = groupWords(words.words);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W / H, .1, 400);
const ctx = { THREE, scene, cam, renderer, W, H, words: words.words, env, fps: story.FPS || 30 };
let managedCamera;
try {
 await story.setup(ctx);
 managedCamera=prepareCamera354(STORY,story,ctx);
} catch(e) {window.__cameraFailure=String(e?.message??e);throw e;}
// New director-policy stories must pass deterministic camera preflight before any frame.
// Legacy stories retain their approved camera behavior.
if(!managedCamera&&['director352','director353'].includes(story.CAMERA_POLICY)){
 if(!(ctx.cameraDirector instanceof CameraDirector352))throw new Error('Camera policy requires ctx.cameraDirector');
 if(story.CAMERA_POLICY==='director353'&&!ctx.cameraDirector.opt.noSameSetCuts&&!ctx.cameraDirector.opt.singleTake)throw new Error('Continuous camera policy must forbid same-set cuts');
 if(Math.abs(ctx.cameraDirector.opt.duration-story.DUR)>1e-8)throw new Error('Camera director duration must match story');
 if(Math.abs(ctx.cameraDirector.opt.aspect-W/H)>1e-8)throw new Error('Camera director aspect must match raster');
 const report=ctx.cameraDirector.assertValid();
 console.log('CameraDirector352 preflight:',JSON.stringify({samples:report.samples,maxSpeed:report.maxSpeed,maxTurn:report.maxTurn,maxZoom:report.maxZoom,bridges:ctx.cameraDirector.bridges.length,cuts:ctx.cameraDirector.cuts}));
}
// Only preview/draft uses smaller shadow maps; final output retains the original look.
if (DRAFT) scene.traverse(o => {
  if (o.isLight && o.castShadow && o.shadow) {
    const s = o.shadow.mapSize;
    const limit = LIVE ? 512 : 1024;
    s.set(Math.min(s.x, limit), Math.min(s.y, limit));
  }
});
const post = new Post(renderer, RW, RH, { lensSamples: DRAFT ? 24 : 40 });

function frameState(t){return managedCamera?managedCamera.frame(t,tt=>story.frame(tt,ctx)):(story.frame(t,ctx)||{});}
function one(t) {
  const look = frameState(t);
  post.render(scene, cam, look);
  return look;
}
window.render = (t) => {
  const look = frameState(t);
  const requested = look.blur ? Math.max(2, Math.round(look.blur)) : 1;
  const n = LIVE || managedCamera?.crossesCut(t,ctx.fps) ? 1 : DRAFT ? Math.min(4, requested) : requested;
  if (n === 1) { post.render(scene, cam, look); g.globalAlpha = 1; drawRaster(); }
  else {
    // motion blur: average sub-frames across the shutter (180°)
    for (let k = 0; k < n; k++) {
      const tk = t + ((k + .5) / n - .5) * (.5 / ctx.fps);
      one(tk); g.globalAlpha = 1 / (k + 1); drawRaster();
    }
    g.globalAlpha = 1;
  }
  if (!q.has('nocap') && look.captions !== false) drawCaption(g, groups, t, W, H);
  if (story.overlay) story.overlay(g, t, ctx);
};
window.__meta = { DUR: story.DUR, FPS: story.FPS || 30, NAME: story.NAME || STORY, W, H, RW, RH, SSAA:factor, CUES: story.CUES || [], CAMERA: managedCamera?.audit??null };
window.__ready = true;
window.dispatchEvent(new Event('yumurta-ready'));
if (!q.has('capture') && !q.has('studio')) { const t0 = performance.now(); const loop = () => { window.render(((performance.now() - t0) / 1000) % story.DUR); requestAnimationFrame(loop); }; loop(); }
