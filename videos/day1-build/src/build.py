import json
OFF = 0.3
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
phr = [("Hey Chief!",0.00,0.80),("It's Day 1 in Gitropolis,",0.88,2.50),("and the city just exploded.",2.52,4.84),
("Fifty one developers have built towers,",4.88,6.92),("up from fourteen yesterday.",6.96,8.84),("We have a new number one!",8.88,10.52),
("Sanskar Pandey takes the crown",10.64,12.12),("with 19,733 commits,",12.16,15.32),("and Torvalds drops to second.",15.36,17.32),
("Mitchell H is third,",17.36,18.68),("and look at number seven.",18.72,20.36),("Arman Thakur is on a 342 day streak,",20.40,23.56),
("the longest in the whole city.",23.60,25.72),("Find your tower at gitropolis.space.",25.76,28.36),("Can Sanskar hold the crown?",28.40,30.12),("See you on Day 2.",30.16,31.4)]
phr = [(t,s,(phr[i+1][1]-0.02 if i+1<len(phr) else 31.7)) for i,(t,s,e) in enumerate(phr)]
ph = "\n".join(f'        <div class="phrase clip" id="p{i}" data-start="{round(s+OFF,2)}" data-duration="{round(e-s,2)}" data-track-index="3"><span>{t}</span></div>' for i,(t,s,e) in enumerate(phr))
html = open("src/template.html").read().replace("__PHRASES__", ph).replace("__TOGGLES__", json.dumps(toggles)).replace("__PCOUNT__", str(len(phr)))
open("index.html","w").write(html)
print(len(toggles),"toggles,",len(phr),"phrases")
