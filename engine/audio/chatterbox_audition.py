"""Short Turkish model evaluation using the built-in voice; no cloning or API key."""
import pathlib, subprocess, os
import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
def main():
    torch.set_num_threads(min(4,os.cpu_count() or 1))
    torch.manual_seed(42)
    out=pathlib.Path("chatterbox-voice-test");out.mkdir(exist_ok=True)
    model=ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    text="Kurye çantasını açtı. Ama içinden bir tavşan çıktı!"
    for name,exaggeration,cfg in [("01-dogal",.5,.5),("02-ifadeli",.72,.3)]:
        with torch.inference_mode():
            audio=model.generate(text,language_id="tr",exaggeration=exaggeration,cfg_weight=cfg)
        wav=out/f"{name}.wav"
        if audio.numel()<model.sr or not torch.isfinite(audio).all(): raise RuntimeError("Invalid generated audio")
        ta.save(str(wav),audio.cpu(),model.sr)
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","aac","-b:a","160k","-movflags","+faststart",str(out/f"{name}.m4a")],check=True)
        print(name, audio.shape[-1]/model.sr, flush=True)
if __name__=="__main__":main()
