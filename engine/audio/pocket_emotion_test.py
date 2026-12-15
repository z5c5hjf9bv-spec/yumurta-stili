"""Turkish synthetic female narrator audition, with explicit emotion per scene."""
import pathlib, json, subprocess, wave, random
import numpy as np
import torch
from pocket_tts_turkish import TurkishTTS, save_wav

def main():
    torch.set_num_threads(2)
    out=pathlib.Path("female-emotion-test");out.mkdir(exist_ok=True)
    tts=TurkishTTS.from_pretrained()
    sr=tts.sample_rate
    beats=[("Kurye çantasını yavaşça açtı.", "sakin", .32),
           ("Ama içinden bir tavşan çıktı!", "şaşkın", .28),
           ("Kurye gözlerine inanamadı.", "mutlu", .12)]
    report=[]
    for voice in ["female_1","female_2","female_3"]:
        samples=[]; timings=[]; offset=0
        for i,(line,emotion,pause) in enumerate(beats):
            torch.manual_seed(42+i); np.random.seed(42+i); random.seed(42+i)
            audio=tts.generate(line,voice=voice,emotion=emotion)
            if isinstance(audio,torch.Tensor):audio=audio.detach().cpu().numpy()
            x=np.asarray(audio,dtype=np.float32).reshape(-1).copy()
            if len(x)<sr*.3 or len(x)>sr*20 or not np.isfinite(x).all():raise ValueError("Invalid generated audio")
            if np.max(np.abs(x))<.001:raise ValueError("Silent generated speech")
            n=min(round(sr*.008),len(x)//2)
            x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
            samples.append(x);timings.append(dict(text=line,emotion=emotion,start=offset/sr,end=(offset+len(x))/sr))
            gap=round(sr*pause);samples.append(np.zeros(gap,dtype=np.float32));offset+=len(x)+gap
        x=np.concatenate(samples)
        wav=out/f"{voice}.wav"
        with wave.open(str(wav),"wb") as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr)
            w.writeframes((np.clip(x,-1,1)*32767).astype("<i2").tobytes())
        target=out/f"{voice}.m4a"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","aac","-b:a","160k","-movflags","+faststart",str(target)],check=True)
        subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(target)],check=True)
        report.append(dict(voice=voice,duration=len(x)/sr,beats=timings))
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    (out/"ATTRIBUTION.txt").write_text("Pocket TTS Turkish — Khaled Moawad, Ammar Rashed, Ekrem Cetinkaya; derived from Kyutai Pocket TTS. CC BY 4.0. https://huggingface.co/wite-tech/pocket-tts-turkish\nGenerated speech with built-in synthetic voices; segments joined and loudness normalized.\n",encoding="utf-8")
if __name__=="__main__":main()
