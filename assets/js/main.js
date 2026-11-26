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

/* ---------- Hero canvas: a model learning from data ----------
   Cyan dots = data points arriving over time. Amber line = the model's fit,
   re-learned every frame from the points it has seen. Soft band = how sure
   the model is (wider where data is sparse or noisy). Old points fade out,
   and the hidden pattern slowly drifts, so the model keeps re-fitting. */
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

// Plot area: right side on wide screens, full width on phones.
function box() {
  const wide = W > 860;
  return wide
    ? { x0: W * 0.46, x1: W * 0.95, y0: H * 0.2, y1: H * 0.8 }
    : { x0: W * 0.06, x1: W * 0.94, y0: H * 0.18, y1: H * 0.82 };
}

const N = 72;                         // points on the fitted curve
const state = { t: 0, pts: [], acc: 0, fit: new Array(N).fill(0.5), sd: new Array(N).fill(0.2) };
const truth = (x, t) => 0.5 + 0.24 * Math.sin(Math.PI * 2 * (x * 1.15) + t * 0.35) + 0.12 * (x - 0.5);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

function step(dt) {
  state.t += dt;
  state.acc += dt;
  while (state.acc > 0.12) {
    state.acc -= 0.12;
    const x = Math.random();
    const noise = 0.035 + 0.06 * Math.abs(Math.sin(x * 3 + state.t * 0.2));
    state.pts.push({ x, y: truth(x, state.t) + gauss() * noise, age: 0 });
  }
  state.pts.forEach((p) => (p.age += dt));
  state.pts = state.pts.filter((p) => p.age < 9);
  // Kernel regression: weighted mean and spread around each x.
  const bw = 0.075;
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    let sw = 0, sy = 0, syy = 0;
    for (const p of state.pts) {
      const w = Math.exp(-((p.x - x) ** 2) / (2 * bw * bw)) * Math.max(0, 1 - p.age / 9);
      sw += w; sy += w * p.y; syy += w * p.y * p.y;
    }
    const m = sw > 1e-6 ? sy / sw : state.fit[i];
    const v = sw > 1e-6 ? Math.max(0, syy / sw - m * m) : 0.04;
    const sd = Math.sqrt(v) + 0.04 / Math.sqrt(1 + sw);   // less data → wider band
    state.fit[i] += (m - state.fit[i]) * Math.min(1, dt * 4);
    state.sd[i] += (sd - state.sd[i]) * Math.min(1, dt * 4);
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const b = box();
  const X = (x) => b.x0 + x * (b.x1 - b.x0);
  const Y = (y) => b.y1 - y * (b.y1 - b.y0);

  // faint grid
  ctx.strokeStyle = 'rgba(139,155,176,0.06)';
  ctx.lineWidth = 1;
  const g = 48;
  ctx.beginPath();
  for (let x = (W % g) / 2; x < W; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = (H % g) / 2; y < H; y += g) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // axes
  ctx.strokeStyle = 'rgba(139,155,176,0.28)';
  ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x0, b.y1); ctx.lineTo(b.x1, b.y1); ctx.stroke();
  ctx.fillStyle = 'rgba(139,155,176,0.28)';
  for (let i = 1; i <= 4; i++) {
    ctx.fillRect(X(i / 4) - 0.5, b.y1, 1, 5);
    ctx.fillRect(b.x0 - 5, Y(i / 4) - 0.5, 5, 1);
  }

  // confidence band
  ctx.fillStyle = 'rgba(255,181,71,0.09)';
  ctx.beginPath();
  for (let i = 0; i < N; i++) { const x = i / (N - 1); const y = Y(state.fit[i] + 1.6 * state.sd[i]); i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); }
  for (let i = N - 1; i >= 0; i--) { const x = i / (N - 1); ctx.lineTo(X(x), Y(state.fit[i] - 1.6 * state.sd[i])); }
  ctx.closePath(); ctx.fill();

  // data points
  for (const p of state.pts) {
    const fadeIn = Math.min(1, p.age * 4), fadeOut = Math.max(0, 1 - p.age / 9);
    const a = fadeIn * fadeOut;
    ctx.fillStyle = `rgba(90,209,230,${0.85 * a})`;
    ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), p.age < 0.25 ? 4.5 - p.age * 8 : 2.6, 0, Math.PI * 2); ctx.fill();
  }

  // fitted line
  ctx.strokeStyle = '#ffb547';
  ctx.lineWidth = 2.2;
  ctx.shadowColor = 'rgba(255,181,71,0.7)'; ctx.shadowBlur = 12;
  ctx.beginPath();
  for (let i = 0; i < N; i++) { const x = i / (N - 1); i ? ctx.lineTo(X(x), Y(state.fit[i])) : ctx.moveTo(X(x), Y(state.fit[i])); }
  ctx.stroke();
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
// Warm up so the first frame already shows data and a fit.
for (let i = 0; i < 400; i++) step(0.02);
draw();
if (!reduceMotion) {
  // Pause when the hero is off-screen to save battery.
  new IntersectionObserver(([en]) => { running = en.isIntersecting; }).observe(canvas);
  requestAnimationFrame(loop);
}
