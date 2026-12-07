# usage: python3 assemble.py <voice.mp3> <out.mp4>   (run in the work dir with timeline.json and video/*.webm)
import json, glob, subprocess, sys, os
voice, out = sys.argv[1], sys.argv[2]
segs = json.load(open('timeline.json')); v = sorted(glob.glob('video/*.webm'), key=os.path.getmtime)[-1]
parts = [f"[0:v]trim={s['a']}:{s['b']},setpts=PTS-STARTPTS,fps=30,scale=1920:1080[v{i}]" for i, s in enumerate(segs)]
fc = ";".join(parts + ["".join(f"[v{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=0[vo]", "[1:a]adelay=500|500,apad[ao]"])
tot = sum(s['b'] - s['a'] for s in segs)
os.makedirs(os.path.dirname(out), exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", v, "-i", voice, "-filter_complex", fc, "-map", "[vo]", "-map", "[ao]", "-t", f"{tot:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out], check=True)
print("total", round(tot, 2), out)
