# CameraDirector352 — ortak kamera motoru

Yeni Yumurta Shorts hikâyelerinde varsayılan kamera planlama katmanı. Eski onaylı hikâyeler değiştirilmez.

## API

```js
import { CameraDirector352 } from '../../engine/src/cameraDirector352.js';
export const CAMERA_POLICY = 'director352';
let director;
export async function setup(ctx) {
  director = new CameraDirector352([
    {start:0, id:'first', set:'field', sample:t=>({
      pos:[-2,1.5,-4], look:[-1,1.2,0], fov:48
    }), subjects:t=>[[-1,1.2,0]], requireFrame:true},
    {start:3, id:'second', set:'field', sample:t=>({
      pos:[2,1.5,-4], look:[1,1.2,0], fov:48
    }), subjects:t=>[[1,1.2,0]], requireFrame:true}
  ], {duration:DUR, aspect:ctx.W/ctx.H, boxes:{
    field:[{min:[-.35,0,-4.55],max:[.35,2.1,-3.45]}]
  }});
  ctx.cameraDirector=director;
}
export function frame(t,{cam,THREE}) {
  const s=director.at(t);
  cam.position.set(...s.pos);
  cam.up.set(0,1,0); cam.lookAt(...s.look);
  cam.rotateZ(s.roll*Math.PI/180);
  cam.fov=s.fov; cam.updateProjectionMatrix();
  return {focus:s.focus,blur:s.blur};
}
```

- `start`: shot nominal start, seconds, increasing; first must be zero. `duration` must match story duration.
- `sample(t)`: pure absolute-time function returning world coordinates as xyz arrays, look point, vertical fov in degrees and optional roll/blur. Must be valid across the extended bridge window. No state accumulated per frame.
- `set`: common physical coordinate system. Connected rooms can share a set; different/disconnected sets default to an annotated cut. An explicit `mode:'cut'` requires `reason`; `mode:'glide'` may not join disconnected sets. `transitionSeconds` is a preferred duration, not a guarantee.
- `subjects(t)`: world points that should fit in the frame. Include head, feet, and width bounds if full-body framing is required. The bridge checks outgoing/incoming near its ends and both near the middle. `requireFrame:true` also checks the solo shot. Without points, only the look target is tested.
- `boxes`: per-set static solid AABBs (min/max in world coordinates), required for meaningful collision tests. Optional `checkSight:true` validates the line from camera to aim against declared solids, too. Do not mark an entire building shell as solid if it has interior passages. Dynamic obstacles and arbitrary mesh collision are not yet supported.
- Default bounds: 6.5 m/s camera translation, 40°/s rotation, 45°/s lens change, .12 m clearance, .35 m height; can override per story. The director tries different bridge durations, pullback, elevation and lateral offsets; if all fail, raises an error rather than inserting an unmotivated hard cut.
- `assertValid()`: samples full timeline at 120 Hz, checks swept segments, framing where declared, and unmarked jumps. The engine requires this preflight during setup for `CAMERA_POLICY='director352'`. It checks the **base planned camera**; optional later camera effects should be tested separately with clearance margins. No continuous guarantee for arbitrary discontinuous sample callbacks between samples.
- For different sets, this version implements cuts, not cross-dissolves or automatic portal navigation. Generic automatic script-to-shot generation is not implemented. New story authoring must use this interface; old hand-written stories remain opt-in for migration.

## Tests

`node engine/tests/cameraDirector352.mjs`: two abstract subjects, blocking box, declared set transition, jump rejection, impossible route rejection, Emu comparison, deterministic random access. Use cloud CI; no phone rendering required.

## 3.5.3 continuous camera policy

New stories use `CAMERA_POLICY='director353'` and `noSameSetCuts:true`; same-set cuts throw even with a reason. `singleTake:true` forbids all cuts, including disconnected sets. Legacy director352 remains compatible. `blendTracks353(from,to,start,end)` in cameraTrack353.js smoothly joins absolute-time camera tracks (C2 for smooth inputs). `required(t,s)` can add full-timeline framing targets. All sampled transitions are validated before render; the policy does not repair arbitrary legacy callbacks, or validate unregistered dynamic meshes. For the Emu single-take comparison, camera shake is disabled and the entire 10-second route has zero cuts. 
