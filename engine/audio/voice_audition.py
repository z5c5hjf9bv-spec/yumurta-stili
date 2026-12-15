"""Compare Turkish voices without rendering video. No API credentials required."""
import asyncio, json, pathlib, subprocess, tempfile
import edge_tts

OUT=pathlib.Path("voice-audition")
OUT.mkdir(exist_ok=True)
LINE="Kurye çantasını açtı. Ama içinden bir tavşan çıktı!"
TAKES=[
    ("01-ahmet-dengeli","tr-TR-AhmetNeural","+0%","+0Hz"),
    ("02-ahmet-hikaye","tr-TR-AhmetNeural","-5%","-3Hz"),
    ("03-emel-hikaye","tr-TR-EmelNeural","+0%","+0Hz"),
]
async def main():
    report=[]
    with tempfile.TemporaryDirectory() as td:
        for name,voice,rate,pitch in TAKES:
            raw=pathlib.Path(td)/f"{name}.mp3"
            for attempt in range(3):
                try:
                    async with asyncio.timeout(45):
                        await edge_tts.Communicate(LINE,voice,rate=rate,pitch=pitch).save(str(raw))
                    if raw.stat().st_size<1000: raise ValueError("Empty TTS")
                    break
                except Exception:
                    if attempt==2: raise
                    await asyncio.sleep(2**attempt)
            wav=OUT/f"{name}.wav"
            # Same loudness target for a fair comparison; keep natural tempo.
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af","highpass=f=65,loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","pcm_s16le",str(wav)],check=True)
            m4a=OUT/f"{name}.m4a"
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-c:a","aac","-b:a","160k","-movflags","+faststart",str(m4a)],check=True)
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(wav)],text=True).strip())
            report.append({"name":name,"voice":voice,"rate":rate,"pitch":pitch,"duration_seconds":duration,"text":LINE})
            print(name,duration)
    (OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
if __name__=="__main__": asyncio.run(main())
