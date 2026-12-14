"""Generate the original Turkish dialogue on the cloud runner, no API key.
Word timings are estimates within each fitted phrase, not speech recognition.
"""
import json, pathlib, subprocess, tempfile, wave
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'voice'
OUT.mkdir(exist_ok=True)
SR=24000
phrases=[
 (0.25,4.55,'Bir soyguncu, boş çantasıyla bankaya geldi.'),
 (5.10,9.55,'Bütün paraları çantama koyun, lütfen!'),
 (10.10,14.55,'Üzgünüm beyefendi. Kasamız bomboş.'),
 (15.10,19.50,'Ne? Burada sadece bir kâğıt var!'),
 (20.05,24.45,'Artık dijital bankacılık kullanıyoruz!'),
 (25.10,29.65,'Peki, hesap açtırmak ücretsiz mi?'),
]
track=np.zeros(30*SR,dtype=np.float32)
words=[]
with tempfile.TemporaryDirectory() as td:
 for i,(start,end,line) in enumerate(phrases):
  wav=pathlib.Path(td)/f'{i}.wav'
  voice='tr' if i in (0,1,3,5) else 'tr+f3'
  subprocess.run(['espeak-ng','-v',voice,'-s','155','-w',str(wav),line],check=True)
  def decode(filters=None):
   args=['ffmpeg','-v','error','-i',str(wav)]
   if filters: args+=['-af',filters]
   return np.frombuffer(subprocess.run(args+['-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32)
  x=decode()
  slot=int((end-start)*SR)
  if len(x)>slot: x=decode(f'atempo={min(2,max(1.0,len(x)/slot*1.03)):.5f}')
  x=x[:slot].copy()
  fade=min(240,len(x)//2)
  if fade: x[-fade:]*=np.linspace(1,0,fade)
  off=int(start*SR);track[off:off+len(x)]=x*.8
  tokens=line.split(); weights=[max(2,len(w.strip(',.!?'))) for w in tokens]
  duration=len(x)/SR; now=start
  for word,weight in zip(tokens,weights):
   nxt=now+duration*weight/sum(weights)
   words.append({'word':word,'start':round(now,3),'end':round(nxt,3)})
   now=nxt
with wave.open(str(OUT/'voice.wav'),'wb') as f:
 f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR)
 f.writeframes((np.clip(track,-1,1)*32767).astype('<i2').tobytes())
(OUT/'words.json').write_text(json.dumps({'words':words},ensure_ascii=False),encoding='utf-8')
(OUT/'script.txt').write_text('\n'.join(p[2] for p in phrases),encoding='utf-8')
hop=SR//30
rms=np.sqrt(np.mean(track.reshape(-1,hop)**2,axis=1))
ref=np.percentile(rms[rms>1e-4],95) if (rms>1e-4).any() else 1
env=np.clip(rms/max(ref,1e-5),0,1)
(OUT/'env.json').write_text(json.dumps([round(float(x),3) for x in env]))
print('Generated 30-second Turkish voice, estimated captions and amplitude envelope.')
