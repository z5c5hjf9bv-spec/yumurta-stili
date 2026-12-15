"""Opt-in expressive voice test. Requires GEMINI_API_KEY as an environment secret."""
import os, base64, pathlib, subprocess, wave, json
from google import genai

def main():
    key=os.environ.get("GEMINI_API_KEY")
    if not key:
        raise SystemExit("GEMINI_API_KEY is missing. Configure a repository Actions secret, not a source file.")
    client=genai.Client(api_key=key,http_options={"api_version":"v1beta"})
    out=pathlib.Path("gemini-voice-test");out.mkdir(exist_ok=True)
    line="Kurye çantasını açtı. Ama içinden bir tavşan çıktı!"
    takes=[
        ("01-samimi","Puck","Native Istanbul Turkish. Warm, conversational storytelling, spontaneous and lightly amused. Build curiosity in the first sentence; a brief natural pause, then genuine surprise on the reveal. No announcer voice."),
        ("02-sinematik","Charon","Native Istanbul Turkish. Natural documentary storytelling with restrained suspense, clear diction, and a playful surprise at the end. Never theatrical or monotonous."),
    ]
    report=[]
    for name,voice,style in takes:
        interaction=client.interactions.create(model="gemini-3.8-flash-tts",input=[{"type":"user_input","content":[{"type":"text","text":line,"annotations":[{"type":"speech_metadata","style":style}]}]}],response_format={"type":"audio"},generation_config={"speech_config":[{"voice":voice}]})
        if not interaction.output_audio or not interaction.output_audio.data:
            raise RuntimeError("No audio returned")
        wav=out/f"{name}.wav";wav.write_bytes(base64.b64decode(interaction.output_audio.data))
        with wave.open(str(wav),"rb") as f:
            dur=f.getnframes()/f.getframerate()
        if not 1<dur<20: raise ValueError(f"Unexpected audio duration: {dur}")
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-16:TP=-1.5:LRA=7","-ar","48000","-ac","1","-c:a","aac","-b:a","160k","-movflags","+faststart",str(out/f"{name}.m4a")],check=True)
        report.append({"name":name,"voice":voice,"duration":dur,"text":line})
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
