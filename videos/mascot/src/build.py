import json
env = json.load(open("assets/envelope.json"))
# smooth (3-frame mean), threshold, min hold 2 frames
sm = [sum(env[max(0,i-1):i+2])/len(env[max(0,i-1):i+2]) for i in range(len(env))]
state = [s > 0.30 for s in sm]
for _ in range(2):
    i = 0
    while i < len(state):
        j = i
        while j < len(state) and state[j] == state[i]: j += 1
        if j - i < 2 and 0 < i and j < len(state): 
            for k in range(i, j): state[k] = state[i-1]
        i = j
toggles = []  # [time, open?]
prev = None
for i, s in enumerate(state):
    if s != prev:
        toggles.append([round(i/30, 3), 1 if s else 0]); prev = s
print(len(toggles), "toggles; open frames:", sum(state), "/", len(state))
phr = [("Hey Chief,",0.0,0.9),("12 days have been in Gitropolis.",0.88,3.08),("The city is developing and new developers just joined the skyline,",3.12,6.85),("and the top spot changed hands overnight.",6.88,9.55),
("Let's see who is building the tallest tower today.",9.58,12.1)]
ph_html = "\n".join(f'        <div class="phrase clip" id="p{i}" data-start="{s}" data-duration="{round(e-s,2)}" data-track-index="3"><span>{t}</span></div>' for i,(t,s,e) in enumerate(phr))
html = open("src/template.html").read().replace("__PHRASES__", ph_html).replace("__TOGGLES__", json.dumps(toggles)).replace("__PCOUNT__", str(len(phr)))
open("index.html","w").write(html)
