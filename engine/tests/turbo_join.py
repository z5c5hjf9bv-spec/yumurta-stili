"""Silent CI benchmark assembly. Validate each segment before stream-copy joining."""
import pathlib, sys, json, re, subprocess
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from checkpoints import check
folder=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve()
plan={"W":720,"H":1280,"FPS":30}
workers=int(sys.argv[3]) if len(sys.argv)>3 else 6
frames_per_part=int(sys.argv[4]) if len(sys.argv)>4 else 30
name=sys.argv[5] if len(sys.argv)>5 else 'Grafik_Lab_V24_Turbo'
total=workers*frames_per_part
parts=[]
times=[]
for i in range(workers):
    p=folder/f"part-{i}.mp4"
    check(p,frames_per_part,plan)
    parts.append(p)
    log=(folder/f"render-{i}.log").read_text()
    m=re.findall(rf"{frames_per_part} frames in ([0-9.]+) s",log)
    if not m: raise ValueError(f"Missing timing for {i}")
    times.append(float(m[-1]))
manifest=folder/"concat.txt"
manifest.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts))
target=out/(name+".mp4")
subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",str(manifest),"-map","0:v:0","-c","copy","-movflags","+faststart",str(target)],check=True)
# MP4 concat rounds segment timestamps to the container time base.
# Keep exact frame count and nominal FPS, allow <0.01 fps average-rate rounding.
from checkpoints import probe as probe_video
from fractions import Fraction
v=probe_video(target)
assert int(v["nb_read_frames"])==total
assert (int(v["width"]),int(v["height"]),v["codec_name"],v["pix_fmt"])==(plan["W"],plan["H"],"h264","yuv420p")
assert Fraction(v["r_frame_rate"])==plan["FPS"]
assert abs(float(Fraction(v["avg_frame_rate"]))-plan["FPS"])<.01,v
subprocess.run(["ffmpeg","-v","error","-i",str(target),"-f","null","-"],check=True)
probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_format","-show_streams","-of","json",str(target)]))
assert abs(float(probe["format"]["duration"])-total/plan["FPS"])<.05
assert len(probe["streams"])==1
(out/"benchmark.json").write_text(json.dumps({"workers":workers,"frames":total,"segment_render_seconds":times,"sum_render_seconds":sum(times),"max_render_seconds":max(times),"note":"Render loop time only; total elapsed time from Actions run includes queue, setup and join."},indent=2))
print(f"Verified {total} frames, {total/plan['FPS']} seconds, silent H264; render seconds:",times)
