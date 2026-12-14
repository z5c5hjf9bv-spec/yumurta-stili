"""Neural Turkish speech via edge-tts. Network/service access required; no silent fallback."""
import asyncio, json, pathlib, subprocess, sys, tempfile, wave
import numpy as np
import edge_tts

SR=24000
async def synth(path, text, voice, rate):
    for attempt in range(3):
        try:
            events=[]
            async with asyncio.timeout(45):
                with path.open('wb') as f:
                    async for event in edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary").stream():
                        if event['type']=='audio': f.write(event['data'])
                        elif event['type']=='WordBoundary': events.append(event)
            if path.stat().st_size<1000: raise RuntimeError('Empty speech')
            return events
        except Exception:
            if attempt==2: raise
            await asyncio.sleep(2**attempt)

def decode(path, filters=None):
    cmd=['ffmpeg','-v','error','-i',str(path)]
    if filters: cmd+=['-af',filters]
    return np.frombuffer(subprocess.run(cmd+['-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32).copy()

async def main(root):
    root=pathlib.Path(root)
    config=json.loads((root/'dialogue.json').read_text(encoding='utf-8'))
    duration=config['duration']; out=root/'voice';out.mkdir(exist_ok=True)
    track=np.zeros(round(duration*SR),dtype=np.float32); words=[]
    with tempfile.TemporaryDirectory() as tmp:
        for i,p in enumerate(config['phrases']):
            start,end,text=p['start'],p['end'],p['text']
            if not 0<=start<end<=duration: raise ValueError('Bad dialogue slot')
            path=pathlib.Path(tmp)/f'{i}.mp3'
            events=await synth(path,text,p['voice'],p.get('rate','+0%'))
            x=decode(path);slot=round((end-start)*SR)
            speed=max(1,len(x)/slot*1.025)
            if speed>1.65: raise ValueError(f'Line {i} too long for natural timing')
            if speed>1: x=decode(path,f'atempo={speed:.6f}')
            if len(x)>slot: raise ValueError(f'Line {i} still too long')
            rms=np.sqrt(np.mean(x*x))
            if rms<.0001: raise ValueError('Silent speech')
            x*=min(.15/rms,.93/max(np.max(np.abs(x)),1e-6))
            fade=min(120,len(x)//2)
            if fade: x[-fade:]*=np.linspace(1,0,fade)
            j=round(start*SR);track[j:j+len(x)]=x
            for event in events:
                a=start+event['offset']/1e7/speed
                b=min(end,a+event['duration']/1e7/speed)
                if a<end: words.append({'word':event['text'],'start':round(a,3),'end':round(b,3)})
            if not events:
                tokens=text.split()
                for k,token in enumerate(tokens):
                    words.append({'word':token,'start':round(start+k*len(x)/SR/len(tokens),3),'end':round(start+(k+1)*len(x)/SR/len(tokens),3)})
            print(f'Line {i+1}: {p["voice"]} {len(x)/SR:.2f}s')
    with wave.open(str(out/'voice.wav'),'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(track,-1,1)*32767).astype('<i2').tobytes())
    (out/'words.json').write_text(json.dumps({'words':words},ensure_ascii=False),encoding='utf-8')
    (out/'script.txt').write_text('\n'.join(p['text'] for p in config['phrases']),encoding='utf-8')
    hop=SR//30;rms=np.sqrt(np.mean(track[:len(track)//hop*hop].reshape(-1,hop)**2,axis=1))
    ref=np.percentile(rms[rms>1e-4],95)
    (out/'env.json').write_text(json.dumps(np.clip(rms/max(ref,1e-5),0,1).round(3).tolist()))
    print('Neural speech complete.')

if __name__=='__main__': asyncio.run(main(sys.argv[1]))
