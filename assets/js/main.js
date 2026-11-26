// Ansh Raj portfolio — small, dependency-free.
document.documentElement.classList.add('js');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Nav: mobile toggle + border on scroll ---------- */
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav-toggle');
const links = document.getElementById('nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.addEventListener('click', (e) => {
  if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
});
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Reveal on scroll (content is visible without JS) ---------- */
const revealEls = document.querySelectorAll('.reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealEls.forEach((el) => io.observe(el));
  // Safety: never leave anything hidden.
  setTimeout(() => revealEls.forEach((el) => el.classList.add('in')), 2500);
}

/* ---------- Copy email ---------- */
const copyBtn = document.getElementById('copy-email');
copyBtn.addEventListener('click', async () => {
  const text = document.getElementById('email').textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = 'Copied';
  } catch {
    const r = document.createRange(); r.selectNodeContents(document.getElementById('email'));
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    copyBtn.textContent = 'Selected — press Ctrl+C';
  }
  setTimeout(() => (copyBtn.textContent = 'Copy email'), 2200);
});
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Hero canvas: belief-aware trajectory tracking ----------
   Cyan dashed line = reference path. Amber dot = agent following it with
   drift. Ring around it = belief (uncertainty) that grows over time; when it
   gets too large the agent "re-localizes": a ping, the error snaps back and
   the belief shrinks. A small nod to the RL + MPC navigation work. */
const canvas = document.getElementById('track');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  W = r.width; H = r.height;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

// Reference path: a smooth closed curve placed to the right on wide screens.
function ref(t) {
  const wide = W > 860;
  const cx = wide ? W * 0.68 : W * 0.5;
  const cy = H * 0.5;
  const ax = wide ? W * 0.24 : W * 0.42;
  const ay = H * 0.32;
  return {
    x: cx + ax * Math.sin(t) * (0.85 + 0.15 * Math.cos(3 * t)),
    y: cy + ay * Math.sin(2 * t) * 0.9,
  };
}

const state = { t: 0, ex: 0, ey: 0, vx: 0, vy: 0, belief: 6, pings: [], trail: [] };

function step(dt) {
  state.t += dt * 0.32;
  // Drift accumulates (unknown position error), the controller damps it.
  state.vx += (Math.random() - 0.5) * 0.9 - state.ex * 0.006;
  state.vy += (Math.random() - 0.5) * 0.9 - state.ey * 0.006;
  state.vx *= 0.93; state.vy *= 0.93;
  state.ex += state.vx * dt * 6; state.ey += state.vy * dt * 6;
  state.belief += dt * 9;
  if (state.belief > 34) {
    // Re-localize: uncertainty collapses, error mostly corrected.
    const p = ref(state.t);
    state.pings.push({ x: p.x + state.ex, y: p.y + state.ey, r: 4, a: 1 });
    state.ex *= 0.15; state.ey *= 0.15; state.vx *= 0.3; state.vy *= 0.3;
    state.belief = 6;
  }
  const p = ref(state.t);
  state.trail.push({ x: p.x + state.ex, y: p.y + state.ey });
  if (state.trail.length > 140) state.trail.shift();
  state.pings.forEach((g) => { g.r += dt * 60; g.a -= dt * 0.9; });
  state.pings = state.pings.filter((g) => g.a > 0);
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // faint grid
  ctx.strokeStyle = 'rgba(139,155,176,0.06)';
  ctx.lineWidth = 1;
  const g = 48;
  ctx.beginPath();
  for (let x = (W % g) / 2; x < W; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = (H % g) / 2; y < H; y += g) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // reference path
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = 'rgba(90,209,230,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) {
    const p = ref((i / 240) * Math.PI * 2);
    i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
  }
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);

  // target point on the path
  const tgt = ref(state.t);
  ctx.fillStyle = 'rgba(90,209,230,0.9)';
  ctx.beginPath(); ctx.arc(tgt.x, tgt.y, 3, 0, Math.PI * 2); ctx.fill();

  // agent trail
  const tr = state.trail;
  for (let i = 1; i < tr.length; i++) {
    ctx.strokeStyle = `rgba(255,181,71,${(i / tr.length) * 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
  }
  const a = tr[tr.length - 1] || tgt;

  // belief ring
  ctx.strokeStyle = 'rgba(255,181,71,0.45)';
  ctx.fillStyle = 'rgba(255,181,71,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(a.x, a.y, state.belief, state.belief * 0.72, state.t, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // localization pings
  state.pings.forEach((p) => {
    ctx.strokeStyle = `rgba(90,209,230,${p.a * 0.6})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
  });

  // agent
  ctx.fillStyle = '#ffb547';
  ctx.shadowColor = 'rgba(255,181,71,0.8)'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

let last = 0, running = true;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  if (running) { step(dt); draw(); }
  requestAnimationFrame(loop);
}

resize();
window.addEventListener('resize', resize);
// Warm up so the first frame already shows a trail.
for (let i = 0; i < 160; i++) step(0.016);
draw();
if (!reduceMotion) {
  // Pause when the hero is off-screen to save battery.
  new IntersectionObserver(([en]) => { running = en.isIntersecting; }).observe(canvas);
  requestAnimationFrame(loop);
}
