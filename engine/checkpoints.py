"""Plan frame-exact chunks, validate them, and assemble once with continuous audio."""
import argparse, json, math, pathlib, subprocess, sys
from fractions import Fraction

def command(*args):
    subprocess.run(args, check=True)

def probe(path):
    return json.loads(subprocess.check_output([
        'ffprobe','-v','error','-select_streams','v:0','-count_frames',
        '-show_streams','-of','json',str(path)]))['streams'][0]

def check(path, count, plan):
    s=probe(path)
    if (int(s['nb_read_frames'])!=count or int(s['width'])!=plan['W']
        or int(s['height'])!=plan['H'] or Fraction(s['avg_frame_rate'])!=Fraction(plan['FPS'])
        or s['codec_name']!='h264' or s['pix_fmt']!='yuv420p'):
        raise ValueError(f'Invalid segment: {path}, {s}')
    return s

def create_plan(meta, quality, seconds=5):
    fps=int(meta['FPS'])
    total=round(float(meta['DUR'])*fps)
    if quality=='preview': total=min(total,5*fps)
    if total<=0 or fps<=0: raise ValueError('Invalid duration or frame rate')
    # GitHub matrix supports up to 256 jobs. Enlarge chunks for very long videos.
    size=max(fps*seconds,math.ceil(total/256))
    parts=[{'id':f'{i:04d}','start':start,'end':min(start+size,total)}
           for i,start in enumerate(range(0,total,size))]
    return {**{k:int(meta[k]) for k in ('FPS','W','H')},'frames':total,'parts':parts}

def assemble(plan, folder, audio, output):
    folder=pathlib.Path(folder).resolve()
    output=pathlib.Path(output).resolve()
    output.parent.mkdir(parents=True,exist_ok=True)
    lines=[]
    for p in plan['parts']:
        path=folder/f"part-{p['id']}.mp4"
        check(path,p['end']-p['start'],plan)
        lines.append("file '"+path.as_posix().replace("'","'\\''")+"'")
    manifest=folder/'concat.txt'
    manifest.write_text('\n'.join(lines)+'\n')
    silent=folder/'joined.mp4'
    command('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(manifest),
            '-c','copy',str(silent))
    check(silent,plan['frames'],plan)
    duration=plan['frames']/plan['FPS']
    command('ffmpeg','-v','error','-y','-i',str(silent),'-i',str(audio),
            '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k',
            '-af','apad','-t',str(duration),'-movflags','+faststart',str(output))
    check(output,plan['frames'],plan)
    print(f'OK {output}: {plan["frames"]} frames, {duration:.3f}s')

def main():
    a=argparse.ArgumentParser()
    sub=a.add_subparsers(dest='cmd',required=True)
    p=sub.add_parser('plan');p.add_argument('meta');p.add_argument('quality');p.add_argument('output')
    p=sub.add_parser('check');p.add_argument('plan');p.add_argument('part');p.add_argument('file')
    p=sub.add_parser('join');p.add_argument('plan');p.add_argument('folder');p.add_argument('audio');p.add_argument('output')
    x=a.parse_args()
    if x.cmd=='plan':
        plan=create_plan(json.loads(pathlib.Path(x.meta).read_text()),x.quality)
        pathlib.Path(x.output).write_text(json.dumps(plan))
        print(json.dumps({'include':plan['parts']},separators=(',',':')))
    else:
        plan=json.loads(pathlib.Path(x.plan).read_text())
        if x.cmd=='check':
            p=next(p for p in plan['parts'] if p['id']==x.part)
            check(x.file,p['end']-p['start'],plan)
        else: assemble(plan,x.folder,x.audio,x.output)

if __name__=='__main__': main()
