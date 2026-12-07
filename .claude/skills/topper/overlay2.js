// Theme "drama": suspense (dark, red alert, DIN Condensed + Menlo) -> celebration (gold Bodoni, rays, confetti, fireworks, fountains).
// API (window.__ann): suspense(on) alert(text) hero(kicker, html, mode 'dark'|'gold') unhero() plate(rank, name, meta, mode 'dim'|'red'|'gold') unplate()
//                     flash() fire(n,every,size) confetti(n) fountain(on) rays(on) card()/unbig()/top() = clear helpers used by cap.mjs
(() => {
  if (window.__ann) return;
  const st = document.createElement("style");
  st.textContent = `
  #ann{position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:2147483647;pointer-events:none;overflow:hidden;font-family:'DIN Condensed','Impact',sans-serif}
  #ann canvas{position:absolute;left:0;top:0;width:1920px;height:1080px}
  #ann .vig{position:absolute;left:0;top:0;width:1920px;height:1080px;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at center,rgba(0,0,0,.25) 25%,rgba(0,0,0,.88) 100%)}
  #ann .vig.s{opacity:1;animation:beat 1.1s infinite}
  #ann .vig.s::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 220px 40px rgba(220,20,40,.55)}
  @keyframes beat{0%,100%{filter:brightness(1)}12%{filter:brightness(1.5)}24%{filter:brightness(1)}36%{filter:brightness(1.35)}}
  #ann .alert{position:absolute;left:0;top:44px;width:1920px;text-align:center;font-family:Menlo,monospace;font-weight:700;font-size:30px;letter-spacing:.35em;color:#ff4d5e;opacity:0;transition:opacity .3s;text-shadow:0 0 18px #ff1030}
  #ann .alert.a{opacity:1;animation:blink 1s steps(2) infinite}
  @keyframes blink{50%{opacity:.35}}
  #ann .rays{position:absolute;left:460px;top:-140px;width:1000px;height:1000px;opacity:0;transition:opacity 1s;background:repeating-conic-gradient(from 0deg,rgba(255,214,90,.5) 0 7deg,rgba(255,214,90,0) 7deg 18deg);-webkit-mask-image:radial-gradient(circle,#000 8%,transparent 68%);animation:spin 14s linear infinite}
  #ann .rays.r{opacity:1}
  @keyframes spin{to{transform:rotate(360deg)}}
  #ann .hero{z-index:1;position:absolute;left:0;top:300px;width:1920px;text-align:center;opacity:0;transform:scale(.88);transition:opacity .5s,transform .6s cubic-bezier(.2,1.5,.4,1)}
  #ann .hero.h{opacity:1;transform:scale(1)}
  #ann .hero .k{font-family:Menlo,monospace;font-size:30px;letter-spacing:.5em;font-weight:700}
  #ann .hero .t{margin-top:14px;line-height:.95;white-space:nowrap}
  #ann .hero.dark .k{color:#ff6b78;text-shadow:0 0 14px #ff1030}
  #ann .hero.dark .t{font-size:230px;font-weight:700;letter-spacing:.07em;color:#fff;text-transform:uppercase;text-shadow:0 0 40px rgba(255,40,60,.7),0 6px 0 rgba(0,0,0,.6);animation:jit .22s steps(2) infinite}
  @keyframes jit{0%{transform:translate(0,0)}50%{transform:translate(3px,-2px)}100%{transform:translate(-3px,2px)}}
  #ann .hero.gold{left:-100px}
  #ann .hero.gold::before{content:'';position:absolute;left:-200px;right:-200px;top:-90px;bottom:-90px;z-index:-1;background:radial-gradient(ellipse at center,rgba(8,6,2,.82) 0%,rgba(8,6,2,.7) 45%,rgba(8,6,2,0) 72%)}
  #ann .hero.gold .k{color:#ffe28a;font-family:'Futura',sans-serif;font-weight:700;font-size:38px;letter-spacing:.55em;text-shadow:0 0 18px #f59e0b}
  #ann .hero.gold .t{font-family:'Bodoni 72','Didot',serif;font-weight:700;font-size:142px;letter-spacing:.01em;word-spacing:.18em;background:linear-gradient(100deg,#f59e0b 0%,#fff3b0 25%,#ffffff 38%,#fde047 52%,#f59e0b 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 3px #5a3200) drop-shadow(0 6px 24px rgba(250,180,20,.6));animation:shine 2.4s linear infinite}
  @keyframes shine{to{background-position:-250% 0}}
  #ann .plate{position:absolute;left:90px;bottom:110px;display:flex;align-items:center;gap:34px;padding:22px 50px 22px 26px;border-radius:20px;background:rgba(6,8,20,.9);border:2px solid #64748b;transform:translateX(-120%);opacity:0;transition:transform .6s cubic-bezier(.2,1.2,.3,1),opacity .4s;backdrop-filter:blur(8px)}
  #ann .plate.p{transform:translateX(0);opacity:1}
  #ann .plate .r{font-family:'Bodoni 72','Didot',serif;font-size:120px;font-weight:700;line-height:1;color:#94a3b8;min-width:150px;text-align:center}
  #ann .plate .n{font-size:84px;font-weight:700;color:#fff;letter-spacing:.03em;line-height:1;text-transform:uppercase}
  #ann .plate .m{font-family:Menlo,monospace;font-size:27px;color:#cbd5e1;margin-top:8px}
  #ann .plate.red{border-color:#ff4d5e;box-shadow:0 0 50px rgba(255,40,60,.45)}
  #ann .plate.red .r{color:#ff4d5e}
  #ann .plate.gold{border-color:#facc15;box-shadow:0 0 70px rgba(250,204,21,.55);background:rgba(20,12,2,.9)}
  #ann .plate.gold .r{color:#facc15;text-shadow:0 0 30px #f59e0b}
  #ann .cov{position:absolute;background:rgba(2,4,12,.35);backdrop-filter:blur(22px);opacity:0;transition:opacity .4s}
  #ann .cov.c{opacity:1}
  #ann .flash{position:absolute;left:0;top:0;width:1920px;height:1080px;background:#fff;opacity:0}
  #ann .flash.f{animation:fl 1s ease-out}
  @keyframes fl{0%{opacity:1}100%{opacity:0}}`;
  document.head.appendChild(st);
  const root = document.createElement("div"); root.id = "ann";
  root.innerHTML = `<div class="vig"></div><div class="rays"></div><canvas></canvas><div class="cov" id="covB" style="left:0;top:976px;width:1250px;height:48px"></div><div class="cov" id="covP" style="left:1700px;top:10px;width:220px;height:960px"></div><div class="alert"></div><div class="hero"><div class="k"></div><div class="t"></div></div><div class="plate"><div class="r"></div><div><div class="n"></div><div class="m"></div></div></div><div class="flash"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const cv = $("canvas"), g = cv.getContext("2d"); cv.width = 1920; cv.height = 1080;
  const parts = [], conf = [], cols = ["#facc15", "#fb923c", "#f43f5e", "#a78bfa", "#38bdf8", "#4ade80", "#ffffff"];
  let fountain = false;
  function burst(x, y, size = 1) {
    const c = cols[(Math.random() * cols.length) | 0], c2 = cols[(Math.random() * cols.length) | 0], n = 150 * size;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (2 + Math.random() * 8) * (0.7 + size * 0.3); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: i % 3 ? c : c2, r: 3 + Math.random() * 3 }); }
  }
  let last = performance.now(), fc = 0;
  (function loop(now) {
    const dt = Math.min(2, (now - last) / 16.7); last = now; fc++;
    g.clearRect(0, 0, 1920, 1080);
    if (fountain && fc % 1 === 0) for (const sx of [70, 1850]) for (let k = 0; k < 4; k++) parts.push({ x: sx, y: 1040, vx: (sx < 900 ? 1 : -1) * (1 + Math.random() * 4), vy: -(12 + Math.random() * 9), life: 1, c: cols[(Math.random() * 4) | 0], r: 3 });
    g.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.12 * dt; p.vx *= 0.985; p.vy *= 0.987; p.life -= 0.012 * dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * p.life + .5, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = "source-over";
    for (let i = conf.length - 1; i >= 0; i--) {
      const p = conf[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.vx += Math.sin(p.y / 60 + p.ph) * 0.04;
      if (p.y > 1120) { conf.splice(i, 1); continue; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    requestAnimationFrame(loop);
  })(last);
  let ft;
  window.__ann = {
    suspense(on) { $(".vig").classList.toggle("s", !!on); if (on) $("#covB").classList.add("c"); },
    cover(on) { $("#covP").classList.toggle("c", !!on); },
    alert(t) { const e = $(".alert"); if (t) { e.textContent = "▲ " + t + " ▲"; e.classList.add("a"); } else e.classList.remove("a"); },
    hero(k, t, mode = "dark") { const e = $(".hero"); e.className = "hero " + mode; e.querySelector(".k").textContent = k; e.querySelector(".t").innerHTML = t; requestAnimationFrame(() => e.classList.add("h")); },
    unhero() { $(".hero").classList.remove("h"); },
    plate(r, n, m, mode = "dim") { const e = $(".plate"); e.classList.remove("p"); setTimeout(() => { e.className = "plate " + mode; e.querySelector(".r").textContent = r; e.querySelector(".n").textContent = n; e.querySelector(".m").textContent = m; requestAnimationFrame(() => e.classList.add("p")); }, 80); },
    unplate() { $(".plate").classList.remove("p"); },
    flash() { const e = $(".flash"); e.classList.remove("f"); void e.offsetWidth; e.classList.add("f"); },
    rays(on) { $(".rays").classList.toggle("r", !!on); },
    fountain(on) { fountain = !!on; },
    fire(n = 6, every = 350, size = 1) { clearInterval(ft); let i = 0; ft = setInterval(() => { burst(200 + Math.random() * 1520, 110 + Math.random() * 480, size); if (++i >= n) clearInterval(ft); }, every); },
    confetti(n = 200) { for (let i = 0; i < n; i++) setTimeout(() => conf.push({ x: Math.random() * 1920, y: -20, vx: (Math.random() - .5) * 3, vy: 3 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, w: 14 + Math.random() * 12, h: 8 + Math.random() * 8, c: cols[(Math.random() * cols.length) | 0], ph: Math.random() * 6 }), Math.random() * 3500); },
    // cleared by cap.mjs after each scene
    card() { this.unplate(); this.unhero(); this.alert(""); },
    unbig() {}, top() {},
  };
})();
