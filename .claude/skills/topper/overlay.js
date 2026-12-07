(() => {
  if (window.__ann) return;
  const st = document.createElement("style");
  st.textContent = `
  #ann{position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:-apple-system,"Segoe UI",Inter,sans-serif}
  #ann canvas{position:absolute;inset:0;height:100%}
  #ann .top{position:absolute;top:34px;left:50%;transform:translate(-50%,-30px);opacity:0;transition:.5s;padding:12px 34px;border-radius:999px;background:linear-gradient(90deg,#b45309,#facc15,#b45309);color:#1a1200;font-weight:900;letter-spacing:.22em;font-size:26px;box-shadow:0 0 40px #facc1599}
  #ann .card{position:absolute;left:50%;bottom:64px;transform:translate(-50%,40px) scale(.9);opacity:0;transition:.55s cubic-bezier(.2,1.4,.4,1);min-width:880px;padding:26px 44px;border-radius:26px;background:rgba(8,12,28,.88);border:2px solid #facc15;box-shadow:0 0 60px #facc1566;text-align:center;backdrop-filter:blur(8px)}
  #ann .card.dim{border-color:#64748b;box-shadow:none}
  #ann .k{font-size:24px;font-weight:800;letter-spacing:.18em;color:#facc15}
  #ann .card.dim .k{color:#94a3b8}
  #ann .t{font-size:74px;font-weight:900;color:#fff;line-height:1.1;margin-top:6px}
  #ann .s{font-size:32px;color:#cbd5e1;margin-top:8px;font-family:ui-monospace,Menlo,monospace}
  #ann .card.on{opacity:1!important;transform:translate(-50%,0) scale(1)!important}
  #ann .big{position:absolute;left:0;top:0;width:1920px;height:1080px;opacity:0;transition:.6s;background:radial-gradient(ellipse at center,rgba(2,6,23,.55),rgba(2,6,23,.15) 70%)}
  #ann .bw{position:absolute;left:960px;top:540px;transform:translate(-50%,-50%);text-align:center;white-space:nowrap}
  #ann .big.on{opacity:1}
  #ann .big h1{font-size:150px;margin:0;font-weight:900;color:#fff;text-shadow:0 0 50px #facc15;letter-spacing:-.02em;text-align:center;line-height:1}
  #ann .big p{text-align:center;font-size:38px;margin:18px 0 0;color:#facc15;font-weight:800;letter-spacing:.3em}`;
  document.head.appendChild(st);
  const root = document.createElement("div"); root.id = "ann";
  root.innerHTML = `<canvas></canvas><div class="big"><div class="bw"><p></p><h1></h1></div></div><div class="top"></div><div class="card"><div class="k"></div><div class="t"></div><div class="s"></div></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector("canvas"), g = cv.getContext("2d");
  cv.width = 1920; cv.height = 1080;
  const parts = []; const cols = ["#facc15","#fb923c","#f43f5e","#a78bfa","#38bdf8","#4ade80","#ffffff"];
  function burst(x, y, size = 1) {
    const c = cols[(Math.random() * cols.length) | 0], c2 = cols[(Math.random() * cols.length) | 0];
    const n = 140 * size;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (2 + Math.random() * 7) * (0.7 + size * 0.3);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: i % 3 ? c : c2, r: 3 + Math.random() * 3 });
    }
  }
  let last = performance.now();
  (function loop(now) {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    g.clearRect(0, 0, 1920, 1080); g.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.09 * dt; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.011 * dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * p.life + .5, 0, 6.283); g.fill();
    }
    requestAnimationFrame(loop);
  })(last);
  const $ = (s) => root.querySelector(s);
  let timer;
  window.__ann = {
    fire(n = 6, every = 350, size = 1) {
      clearInterval(timer); let i = 0;
      timer = setInterval(() => {
        burst(200 + Math.random() * 1520, 120 + Math.random() * 460, size);
        if (++i >= n) clearInterval(timer);
      }, every);
    },
    big(kicker, title) { $(".big p").textContent = kicker; $(".big h1").innerHTML = title; $(".big").classList.add("on"); },
    unbig() { $(".big").classList.remove("on"); },
    top(t) { const e = $(".top"); if (t) { e.textContent = t; e.style.opacity = 1; e.style.transform = "translate(-50%,0)"; } else { e.style.opacity = 0; e.style.transform = "translate(-50%,-30px)"; } },
    card(k, t, s, dim) {
      const e = $(".card"); e.classList.remove("on");
      if (!k) return;
      setTimeout(() => { e.classList.toggle("dim", !!dim); e.querySelector(".k").textContent = k; e.querySelector(".t").textContent = t; e.querySelector(".s").textContent = s || ""; e.classList.add("on"); }, 60);
    },
  };
})();
