import json,glob,subprocess,sys
tl=json.load(open('timeline.json'));m={e['name']:e['t'] for e in tl['log']};sk=tl['skips']
v=sorted(glob.glob('video/*.webm'),key=lambda p:__import__('os').path.getmtime(p))[-1]
def after(t): return min(e[1] for e in sk if e[0]>=t-0.05)   # end of the load gap that starts at t
segs=[(m['home']-0.4,sk[0][0],1.0),
 (m['orbit'],m['orbit']+5.4,1.8),(m['top-view']+0.5,m['top-view']+4.9,1.8),(m['low-angle']+1.4,m['low-angle']+5.4,1.8)]
for u,nxt in (("torvalds","focus-mitchellh"),("mitchellh","focus-karpathy"),("karpathy","leaderboard")):
    s=after(m['focus-'+u]); segs.append((s,s+(4.2 if u=="torvalds" else 3.7),1.0))
s=after(m['leaderboard']); segs.append((s,m['outro-world']-0.1,1.6))
s=after(m['outro-world']); segs.append((s,m['end']-0.1,1.0))
parts=[];tot=0
for i,(a,b,sp) in enumerate(segs):
    parts.append(f"[0:v]trim={a:.2f}:{b:.2f},setpts=(PTS-STARTPTS)/{sp},fps=30,scale=1920:1080[v{i}]");tot+=(b-a)/sp
cat="".join(f"[v{i}]" for i in range(len(segs)))+f"concat=n={len(segs)}:v=1:a=0[vout]"
fc=";".join(parts+[cat,"[1:a]adelay=1500|1500,apad[aout]"])
print("total",round(tot,2))
subprocess.run(["ffmpeg","-y","-hide_banner","-loglevel","error","-i",v,"-i",".media/audio/voice/voice_002.mp3","-filter_complex",fc,"-map","[vout]","-map","[aout]","-t",f"{tot:.2f}","-c:v","libx264","-preset","medium","-crf","17","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","base2.mp4"],check=True)
