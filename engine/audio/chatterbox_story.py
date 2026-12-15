"""Build a continuous Turkish narration from short expressive takes.
Audio is generated first, with measured scene boundaries. No forced speed or silent fallback.
"""
import json, os, pathlib, subprocess, sys, wave
import numpy as np
import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

def trim_edges(x, sr):
    # Remove only long edge silence, retaining 80 ms around speech.
    frame=max(1,sr//100)
    n=len(x)//frame
    rms=np.sqrt(np.mean(x[:n*frame].reshape(n,frame)**2,axis=1))
    hits=np.flatnonzero(rms>max(.001,float(rms.max())*.015))
    if not len(hits): raise ValueError("Silent narration")
    a=max(0,(int(hits[0])-8)*frame)
    b=min(len(x),(int(hits[-1])+9)*frame)
    return x[a:b].copy()

def main():
    source=pathlib.Path(sys.argv[1])
    out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    spec=json.loads(source.read_text(encoding="utf-8"))
    torch.set_num_threads(min(4,os.cpu_count() or 1))
    model=ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    sr=model.sr
    parts=[];cues=[];offset=0
    for i,beat in enumerate(spec["beats"]):
        torch.manual_seed(42+i)
        with torch.inference_mode():
            audio=model.generate(beat["text"],language_id="tr",exaggeration=.72,cfg_weight=.30)
        x=audio.detach().cpu().float().numpy().reshape(-1)
        if not np.isfinite(x).all() or len(x)<sr*.5:raise ValueError("Invalid generated audio")
        x=trim_edges(x,sr)
        if len(x)>sr*30:raise ValueError("Unexpectedly long beat")
        fade=min(round(sr*.008),len(x)//2)
        x[:fade]*=np.linspace(0,1,fade);x[-fade:]*=np.linspace(1,0,fade)
        # Match the levels of separate takes conservatively without changing pitch or tempo.
        rms=float(np.sqrt(np.mean(x*x)))
        x*=min(.12/max(rms,1e-6),.90/max(float(np.max(np.abs(x))),1e-6))
        start=offset/sr;offset+=len(x)
        cues.append({"scene":beat["scene"],"text":beat["text"],"start":round(start,3),"end":round(offset/sr,3)})
        parts.append(x)
        gap=round(sr*beat.get("pause_after",.18))
        if gap<0 or gap>sr:raise ValueError("Invalid pause")
        parts.append(np.zeros(gap,dtype=np.float32));offset+=gap
        print(f"Beat {i+1}: {len(x)/sr:.2f} seconds",flush=True)
    track=np.concatenate(parts)
    raw=out/"raw.wav"
    ta.save(str(raw),torch.from_numpy(track).unsqueeze(0),sr)
    wav=out/"voice.wav"
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","pcm_s16le",str(wav)],check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-c:a","aac","-b:a","160k","-movflags","+faststart",str(out/"Yanlis_Teslimat_Anlatici.m4a")],check=True)
    with wave.open(str(wav),"rb") as f: duration=f.getnframes()/f.getframerate()
    (out/"scene_timing.json").write_text(json.dumps({"duration":duration,"timing_type":"measured phrase boundaries, not word alignment","language":"tr","exaggeration":.72,"cfg_weight":.30,"beats":cues},ensure_ascii=False,indent=2),encoding="utf-8")
    (out/"script.txt").write_text("\n".join(b["text"] for b in spec["beats"]),encoding="utf-8")
    raw.unlink()
    print(f"Finished {duration:.2f}s narration",flush=True)
if __name__=="__main__":main()
