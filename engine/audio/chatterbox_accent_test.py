"""Evaluate the official Turkish demo reference against unconditioned speech."""
import pathlib, subprocess, urllib.request, tempfile, os, random
import numpy as np
import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
OUT=pathlib.Path("accent-test")
OUT.mkdir(exist_ok=True)
URL="https://storage.googleapis.com/chatterbox-demo-samples/mtl_prompts/tr_m.flac"
TEXT="Kurye çantasını açtı. Ama içinden bir tavşan çıktı! Şaşkınlıkla etrafına bakındı."
def main():
    torch.set_num_threads(min(4,os.cpu_count() or 1))
    with tempfile.TemporaryDirectory() as td:
        ref=pathlib.Path(td)/"reference.flac"
        with urllib.request.urlopen(URL,timeout=30) as r:
            ref.write_bytes(r.read(8*1024*1024))
        wav=pathlib.Path(td)/"reference.wav"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(ref),"-ac","1","-ar","24000",str(wav)],check=True)
        model=ChatterboxMultilingualTTS.from_pretrained(device="cpu")
        for name,exag,cfg in [("01-turkce-referans",.72,.30),("02-turkce-dengeli",.50,.50)]:
            torch.manual_seed(42); np.random.seed(42); random.seed(42)
            with torch.inference_mode():
                audio=model.generate(TEXT,language_id="tr",audio_prompt_path=str(wav),exaggeration=exag,cfg_weight=cfg)
            if audio.numel()<model.sr or not torch.isfinite(audio).all():raise ValueError("Invalid generated speech")
            raw=OUT/f"{name}.wav";ta.save(str(raw),audio.cpu(),model.sr)
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","aac","-b:a","160k","-movflags","+faststart",str(OUT/f"{name}.m4a")],check=True)
            print(name,audio.shape[-1]/model.sr,flush=True)
if __name__=="__main__":main()
