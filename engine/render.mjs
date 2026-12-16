// render.mjs — frame-exact capture: puppeteer calls window.render(t) for every frame, pipes PNGs into ffmpeg.
//   node render.mjs <story>                      full video  -> stories/<story>/out/<name>.mp4 (with stories/<story>/audio/mix.wav if present)
//   node render.mjs <story> --stills=1,5.5,12    contact sheet of chosen seconds -> stories/<story>/out/stills.jpg
//   options: --scale=0.5 (draft), --from=s --to=s (a part), --crf=16
import puppeteer from 'puppeteer-core';
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { findChrome } from './chrome.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split(/=(.*)/s)).map(([k, v]) => [k, v ?? '1']));
const story = process.argv[2] || 'is-odasi';
const SD = path.join(here, '..', 'stories', story), OUT = path.join(SD, 'out'); fs.mkdirSync(OUT, { recursive: true });
const scale = +(args.scale || 1);
const profile = args.profile || 'final';
if (!['draft', 'final'].includes(profile)) throw new Error('Geçersiz render profili');
const ssaa = Number(args.ssaa ?? 1);
if (!Number.isFinite(ssaa) || ssaa < 1 || ssaa > 2 || (profile === 'draft' && ssaa !== 1)) throw new Error('Invalid SSAA for render profile');
const preset = args.preset || (profile === 'draft' ? 'veryfast' : 'slow');
const CHROME = findChrome();
const ANGLE = process.platform === 'win32' ? ['--use-angle=d3d11'] : process.platform === 'darwin' ? ['--use-angle=metal'] : [];

const CI_FLAGS = process.env.YUMURTA_CI === '1' ? ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
const { server, port } = await startServer();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', protocolTimeout: 0,
  args: ['--ignore-gpu-blocklist', ...ANGLE, ...CI_FLAGS, '--enable-gpu-rasterization', '--hide-scrollbars', '--force-device-scale-factor=1'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('PAGEERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.text()); });
await page.setViewport({ width: 540, height: 960 });
await page.goto(`http://127.0.0.1:${port}/engine/index.html?story=${story}&capture=1&scale=${scale}&profile=${profile}&ssaa=${ssaa}`, { waitUntil: 'load' });
try {
 await page.waitForFunction(() => window.__ready || window.__cameraFailure, { timeout: 120000 });
 const failure=await page.evaluate(()=>window.__cameraFailure??null);
 if(failure)throw Error('Camera preflight: '+failure);
} catch(e) {await browser.close();server.close();throw e;}
const meta = await page.evaluate(() => window.__meta);
if (meta.SSAA !== ssaa || meta.RW !== Math.round(meta.W * ssaa) || meta.RH !== Math.round(meta.H * ssaa)) throw new Error('Unexpected internal raster size');
if(meta.CAMERA) console.log('Camera354 validated:',JSON.stringify(meta.CAMERA));
console.log(`Raster: ${meta.RW}x${meta.RH} -> ${meta.W}x${meta.H}, SSAA=${meta.SSAA}`);
fs.mkdirSync(path.join(SD, 'audio'), { recursive: true });
fs.writeFileSync(path.join(SD, 'audio', 'cues.json'), JSON.stringify({ DUR: meta.DUR, FPS: meta.FPS, W: meta.W, H: meta.H, cues: meta.CUES }, null, 1));
if (args.cues) { console.log('cues written'); await browser.close(); server.close(); process.exit(0); }
const grab = async t => {
  const url = await page.evaluate(t => { window.render(t); return document.getElementById('out').toDataURL('image/png'); }, t);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};

if (args.stills) {
  const times = args.stills.split(',').map(Number);
  const dir = path.join(OUT, 'stills'); fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const t of times) { const f = path.join(dir, `s_${t.toFixed(2)}.png`); fs.writeFileSync(f, await grab(t)); files.push(f); }
  const cols = Math.min(files.length, +(args.cols || 5)), rows = Math.ceil(files.length / cols);
  const inputs = files.flatMap(f => ['-i', f]);
  const lay = files.map((_, i) => `${(i % cols) * 360}_${Math.floor(i / cols) * 640}`).join('|');
  const sheet = path.join(OUT, args.name || 'stills.jpg');
  const scaleF = files.map((_, i) => `[${i}:v]scale=360:640[v${i}]`).join(';');
  const filt = files.length === 1 ? `[0:v]scale=360:640` : `${scaleF};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}:fill=black`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filt, '-q:v', '3', sheet]);
  console.log('sheet', sheet);
} else {
  const FPS = meta.FPS, total = Math.round(meta.DUR * FPS);
  const frameMode = args['start-frame'] !== undefined || args['end-frame'] !== undefined;
  const start = +(args['start-frame'] ?? 0), end = +(args['end-frame'] ?? total);
  if (frameMode && (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > total || end <= start)) throw new Error('Geçersiz kare aralığı');
  const from = frameMode ? start / FPS : +(args.from || 0), to = frameMode ? end / FPS : Math.min(meta.DUR, +(args.to || meta.DUR)), N = frameMode ? end - start : Math.round((to - from) * FPS);
  if (!Number.isFinite(N) || N < 1 || from < 0) throw new Error('Geçersiz render aralığı');
  console.log(`Render: ${meta.W}x${meta.H}, ${N} kare, profil=${profile}, preset=${preset}`);
  const name = args.name || meta.NAME + (scale !== 1 ? `_x${scale}` : '');
  const silent = path.join(OUT, name + '_video.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(args.crf || 16), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t1 = Date.now();
  for (let i = 0; i < N; i++) {
    const buf = await grab(frameMode ? (start + i) / FPS : from + i / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i === 0 || (i + 1) % 30 === 0 || i + 1 === N) {
      const sec = (Date.now() - t1) / 1000;
      console.log(`Render ${((i + 1) / N * 100).toFixed(1)}% | ${i + 1}/${N} kare | ${((i + 1) / Math.max(sec, .001)).toFixed(2)} kare/sn | ${sec.toFixed(1)} sn`);
    }
  }
  ff.stdin.end(); const exitCode = await new Promise(r => ff.on('close', r));
  if (exitCode !== 0) throw new Error(`FFmpeg render başarısız: ${exitCode}`);
  console.log(`\n${N} frames in ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  const mix = path.join(SD, 'audio', 'mix.wav');
  const final = path.join(OUT, name + '.mp4');
  if (!args.silent && fs.existsSync(mix)) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-ss', String(from), '-t', String(to - from), '-i', mix, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', final]);
    fs.unlinkSync(silent);
  } else fs.renameSync(silent, final);
  console.log('->', final);
}
await browser.close(); server.close();
