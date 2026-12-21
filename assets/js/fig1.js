/* Fig. 1, "Slow Exposure": a forward simulator for galaxy postage stamps.
   Sérsic profile -> ellipticity and rotation -> sub-pixel sampling -> Gaussian PSF
   -> sky noise, integrated frame by frame. Seeded: same seed, same galaxies, same noise.
   Philosophy: notes/fig1-philosophy.md (shown on /portfolio/galaxy-morphology/) */
(() => {
  "use strict";

  const root = document.querySelector("[data-fig1]");
  if (!root) return;

  const S = 48;        // stamp size in detector pixels
  const SUB = 4;       // sub-pixel samples per axis
  const FRAMES = 16;   // exposures stacked per stamp
  const FRAME_MS = 52; // cadence of the stack

  const stamps = Array.from(root.querySelectorAll(".stamp"));
  const seedOut = root.querySelector("[data-seed]");
  const framesOut = root.querySelector("[data-frames]");
  const status = root.querySelector("[data-status]");
  const button = root.querySelector("[data-resim]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    let u = 0;
    while (u === 0) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  }
  const uniform = (rng, a, b) => a + (b - a) * rng();
  const logUniform = (rng, a, b) => Math.exp(uniform(rng, Math.log(a), Math.log(b)));

  // Ciotti & Bertin (1999) asymptotic expansion for b_n
  const bn = (n) => 2 * n - 1 / 3 + 4 / (405 * n) + 46 / (25515 * n * n);

  function addSersic(img, g, flux) {
    const c = Math.cos(g.pa), s = Math.sin(g.pa), b = bn(g.n), invN = 1 / g.n;
    const tmp = new Float32Array(S * S);
    let sum = 0;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let v = 0;
        for (let j = 0; j < SUB; j++) {
          const dy = y + (j + 0.5) / SUB - g.cy;
          for (let i = 0; i < SUB; i++) {
            const dx = x + (i + 0.5) / SUB - g.cx;
            const xr = dx * c + dy * s;
            const yr = (-dx * s + dy * c) / g.q;
            const r = Math.sqrt(xr * xr + yr * yr);
            v += Math.exp(-b * (Math.pow(r / g.re, invN) - 1));
          }
        }
        tmp[y * S + x] = v;
        sum += v;
      }
    }
    const k = flux / sum;
    for (let p = 0; p < S * S; p++) img[p] += tmp[p] * k;
  }

  function blur(img, sigma) {
    const rad = Math.ceil(3 * sigma), ker = [];
    let norm = 0;
    for (let i = -rad; i <= rad; i++) { const w = Math.exp(-(i * i) / (2 * sigma * sigma)); ker.push(w); norm += w; }
    for (let i = 0; i < ker.length; i++) ker[i] /= norm;
    const tmp = new Float32Array(S * S), out = new Float32Array(S * S);
    const clamp = (v) => (v < 0 ? 0 : v >= S ? S - 1 : v);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0;
      for (let k = -rad; k <= rad; k++) v += img[y * S + clamp(x + k)] * ker[k + rad];
      tmp[y * S + x] = v;
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0;
      for (let k = -rad; k <= rad; k++) v += tmp[clamp(y + k) * S + x] * ker[k + rad];
      out[y * S + x] = v;
    }
    return out;
  }

  // One observation: draw parameters from broad priors, render, convolve, prepare noise.
  function observe(rng) {
    const g = {
      n: logUniform(rng, 0.6, 5.5),
      re: uniform(rng, 2.4, 7.5),
      q: uniform(rng, 0.28, 1),
      pa: uniform(rng, 0, Math.PI),
      cx: S / 2 + 0.6 * gaussian(rng),
      cy: S / 2 + 0.6 * gaussian(rng),
      psf: uniform(rng, 0.8, 1.5),
      snr: logUniform(rng, 14, 70),
    };
    const raw = new Float32Array(S * S);
    addSersic(raw, g, 1);
    // real cutouts are crowded: sometimes a faint neighbour shares the stamp
    if (rng() < 0.4) {
      const ang = uniform(rng, 0, 2 * Math.PI), dist = uniform(rng, 11, 19);
      addSersic(raw, {
        n: uniform(rng, 0.7, 2), re: uniform(rng, 1, 2.6), q: uniform(rng, 0.5, 1), pa: uniform(rng, 0, Math.PI),
        cx: S / 2 + dist * Math.cos(ang), cy: S / 2 + dist * Math.sin(ang),
      }, uniform(rng, 0.04, 0.2));
    }
    const signal = blur(raw, g.psf);
    let peak = 0;
    for (let p = 0; p < S * S; p++) if (signal[p] > peak) peak = signal[p];
    for (let p = 0; p < S * S; p++) signal[p] *= g.snr / peak; // sky sigma = 1

    // FRAMES single exposures, each with sigma sqrt(FRAMES); their mean has sigma 1
    const frameSigma = Math.sqrt(FRAMES);
    const noise = new Float32Array(S * S * FRAMES);
    for (let i = 0; i < noise.length; i++) noise[i] = frameSigma * gaussian(rng);

    return { g, signal, noise, sum: new Float32Array(S * S) };
  }

  // asinh stretch (after Lupton et al. 2004): bright cores and faint wings in one view
  function paint(ctx, obs, k) {
    const im = ctx.createImageData(S, S), d = im.data;
    const beta = 1.6, lo = -2, hi = obs.g.snr * 0.85;
    const aLo = Math.asinh(lo / beta), span = Math.asinh(hi / beta) - aLo;
    for (let p = 0; p < S * S; p++) {
      const x = obs.signal[p] + obs.sum[p] / k;
      let v = (Math.asinh(x / beta) - aLo) / span;
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      const c = Math.round(10 + 240 * Math.pow(v, 1.08));
      d[p * 4] = c; d[p * 4 + 1] = c; d[p * 4 + 2] = c; d[p * 4 + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  }

  function accumulate(obs, k) { // add frame k (1-based) to the running sum
    const off = (k - 1) * S * S;
    for (let p = 0; p < S * S; p++) obs.sum[p] += obs.noise[off + p];
  }

  const fmt = (v, d) => v.toFixed(d);
  function describe(stamp, g) {
    const deg = Math.round((g.pa * 180) / Math.PI);
    stamp.querySelector(".stamp__p").innerHTML =
      `<span>n ${fmt(g.n, 2)} · q ${fmt(g.q, 2)}</span><span>R<sub>e</sub> ${fmt(g.re, 1)} px · ${deg}°</span>`;
    stamp.querySelector("canvas").setAttribute("aria-label",
      `Synthetic galaxy: Sérsic index ${fmt(g.n, 2)}, axis ratio ${fmt(g.q, 2)}, effective radius ${fmt(g.re, 1)} pixels, position angle ${deg} degrees`);
  }

  let run = null, timer = 0;

  function simulate(seed, { animate, announce }) {
    clearTimeout(timer);
    const rng = mulberry32(seed);
    const items = stamps.map((stamp) => {
      const obs = observe(rng);
      describe(stamp, obs.g);
      return { ctx: stamp.querySelector("canvas").getContext("2d"), obs };
    });
    run = { seed, items, k: 0, announce };
    seedOut.textContent = `seed ${String(seed).padStart(5, "0")}`;
    if (!animate) {
      while (run.k < FRAMES) step(false);
      finish();
      return;
    }
    step(true);
  }

  function step(paintNow) {
    run.k += 1;
    for (const it of run.items) {
      accumulate(it.obs, run.k);
      if (paintNow) paint(it.ctx, it.obs, run.k);
    }
    if (framesOut) framesOut.textContent = `${run.k} / ${FRAMES} frames`;
  }

  function finish() {
    for (const it of run.items) paint(it.ctx, it.obs, FRAMES);
    if (framesOut) framesOut.textContent = `${FRAMES} / ${FRAMES} frames`;
    if (run.announce && status) status.textContent = `Exposure complete, ${seedOut.textContent}.`;
  }

  function play() {
    clearTimeout(timer);
    if (run.k >= FRAMES) { finish(); return; }
    timer = setTimeout(() => { step(true); play(); }, FRAME_MS);
  }

  const newSeed = () => Math.floor(Math.random() * 100000);
  const param = Number(new URLSearchParams(location.search).get("seed"));
  const firstSeed = Number.isInteger(param) && param >= 0 ? param : newSeed();

  if (reduceMotion.matches) {
    simulate(firstSeed, { animate: false });
  } else {
    simulate(firstSeed, { animate: true }); // frame 1 is on screen at once
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: 0.35 });
    io.observe(root);
  }

  button.addEventListener("click", () => {
    const animate = !reduceMotion.matches;
    simulate(newSeed(), { animate, announce: true });
    if (animate) play();
  });
})();
