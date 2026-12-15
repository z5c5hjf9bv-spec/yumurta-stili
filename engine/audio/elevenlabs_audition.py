"""Opt-in Eleven v4 Turkish narration audition. Max two short paid API calls."""
import os, json, pathlib, urllib.request, urllib.parse, urllib.error, subprocess, re

KEY=os.environ.get("ELEVENLABS_API_KEY","").strip()
BASE="https://api.elevenlabs.io"
TEXT="[curious] Kurye çantasını yavaşça açtı... [gasps] Aman Allah'ım! İçinden bir tavşan çıktı! [amused] Kurye gözlerine inanamıyordu. Bu nasıl bir teslimattı?"
def request(path, payload=None):
    data=None if payload is None else json.dumps(payload,ensure_ascii=False).encode("utf-8")
    req=urllib.request.Request(BASE+path,data=data,headers={"xi-api-key":KEY,"Content-Type":"application/json","Accept":"application/json" if data is None else "audio/mpeg"})
    try:
        with urllib.request.urlopen(req,timeout=120) as r:
            return r.read(12*1024*1024)
    except urllib.error.HTTPError as e:
        # Never log headers, keys or unfiltered response bodies.
        raise SystemExit(f"ElevenLabs {path.split('?')[0]} returned HTTP {e.code}. Check API permissions, quota and voice access.") from None

def main():
    if not KEY: raise SystemExit("Missing repository Actions secret ELEVENLABS_API_KEY")
    selected=os.environ.get("ELEVENLABS_VOICE_ID","").strip()
    if selected:
        voices=[{"voice_id":selected,"name":"Selected voice","labels":{}}]
    else:
        response=json.loads(request("/v2/voices?page_size=100"))
        voices=[v for v in response.get("voices",[]) if str((v.get("labels") or {}).get("gender","")).lower()=="female"]
        def turkish(v):
            l=v.get("labels") or {}
            return str(l.get("language","")).lower() in ("tr","turkish","türkçe") or str(l.get("accent","")).lower() in ("turkish","türkçe","istanbul") or any(a.get("language")=="tr" for a in (v.get("verified_languages") or []) if isinstance(a,dict))
        voices.sort(key=lambda v:not turkish(v))
        voices=voices[:2]
    if not voices: raise SystemExit("No female voices found. Select a voice in ElevenLabs and configure ELEVENLABS_VOICE_ID.")
    out=pathlib.Path("elevenlabs-voice-test");out.mkdir(exist_ok=True)
    report=[]
    for i,v in enumerate(voices,1):
        vid=v["voice_id"]
        if not re.fullmatch(r"[a-zA-Z0-9_-]+",vid):raise ValueError("Invalid voice ID")
        # Generate the full performance in one request, retaining emotional context.
        payload={"text":TEXT,"model_id":"eleven_v4","language_code":"tr"}
        audio=request(f"/v1/text-to-speech/{vid}?output_format=mp3_44100_128",payload)
        if len(audio)<1000:raise ValueError("Empty audio")
        raw=out/f"{i:02d}-original.mp3";raw.write_bytes(audio)
        target=out/f"{i:02d}-kadin-anlatici.m4a"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","aac","-b:a","160k","-movflags","+faststart",str(target)],check=True)
        duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(target)]))
        if not 1<duration<40:raise ValueError("Unexpected audio duration")
        report.append({"file":target.name,"voice":v.get("name"),"voice_id":vid,"labels":v.get("labels"),"duration":duration,"model":"eleven_v4","text":TEXT})
        (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        print(f"Sample {i}: {duration:.2f}s",flush=True)
if __name__=="__main__":main()
