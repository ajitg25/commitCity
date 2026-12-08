import json
env = json.load(open("assets/envelope.json"))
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
toggles = []; prev = None
for i, s in enumerate(state):
    if s != prev: toggles.append([round(i/30, 3), 1 if s else 0]); prev = s
phr = [("Okay, wait. Look up!",0.0),("There's something flying over there.",1.9),("Oh, it's a helicopter.",3.74),("And what's that banner?",5.58),
("thita.ai... let me search what that is.",7.1),("Okay, so thita.ai is AI interview prep.",10.86),("From your very first lesson, all the way to the final round.",15.02),
("You learn with roadmaps, courses, and pattern sheets,",18.46),("so you always know what to study next.",21.42),("Then you practise with real code,",23.74),
("plus an AI coach that answers on the exact line you ask about.",25.82),("And when you're ready, take AI mock interviews for every round.",29.54),
("Online assessments, all the way to the final loop.",33.26),("Pretty cool, right?",36.18),("thita.ai is Gitropolis's very first sponsor.",37.42),("Now go get that offer.",40.94)]
ends = [p[1] for p in phr[1:]] + [43.6]
ph_html = "\n".join(f'        <div class="phrase clip" id="p{i}" data-start="{s}" data-duration="{round(e-s,2)}" data-track-index="3"><span>{t.replace("&","&amp;")}</span></div>' for i,((t,s),e) in enumerate(zip(phr,ends)))
html = open("src/template.html").read().replace("__PHRASES__", ph_html).replace("__TOGGLES__", json.dumps(toggles)).replace("__PCOUNT__", str(len(phr)))
open("index.html","w").write(html)
print(len(toggles),"toggles")
