/* Cosmology page: the prior-to-posterior demo and the result figures.
   Draws plain SVG from assets/data/cosmological-parameters/*.json (see scripts/cosmology/export.py). */
(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function text(parent, x, y, content, anchor = "middle") {
    const node = el("text", { x, y, "text-anchor": anchor }, parent);
    node.textContent = content;
    return node;
  }
  const scale = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const path = (xs, ys) => xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join("");

  function svg(host, height, label) {
    host.textContent = "";
    const width = Math.max(host.clientWidth, 120);
    return { root: el("svg", { viewBox: `0 0 ${width} ${height}`, height, role: "img", "aria-label": label }, host), width };
  }

  // x/y ticks and the baseline; `box` is the plotting area in pixels
  function axes(root, box, x, y, xTicks, yTicks, xLabel, yLabel) {
    el("line", { class: "axis", x1: box.left, x2: box.right, y1: box.bottom, y2: box.bottom }, root);
    xTicks.forEach(([v, name]) => text(root, x(v), box.bottom + 14, name));
    yTicks.forEach(([v, name]) => text(root, box.left - 5, y(v) + 4, name, "end"));
    if (xLabel) text(root, (box.left + box.right) / 2, box.bottom + 29, xLabel);
    if (yLabel) {
      const middle = (box.top + box.bottom) / 2;
      text(root, 10, middle, yLabel).setAttribute("transform", `rotate(-90 10 ${middle})`);
    }
  }

  const tip = document.createElement("div");
  tip.className = "cosmo-tip";
  tip.hidden = true;
  document.body.appendChild(tip);

  // nearest-value readout: `find(x, y)` returns { label, cx, cy } in SVG units, or null
  function hover(root, find) {
    const cursor = el("circle", { class: "cursor", r: 5, visibility: "hidden" }, root);
    const leave = () => { tip.hidden = true; cursor.setAttribute("visibility", "hidden"); };
    root.addEventListener("pointermove", (event) => {
      const rect = root.getBoundingClientRect();
      const ratio = root.viewBox.baseVal.width / rect.width;
      const hit = find((event.clientX - rect.left) * ratio, (event.clientY - rect.top) * ratio);
      if (!hit) return leave();
      cursor.setAttribute("cx", hit.cx);
      cursor.setAttribute("cy", hit.cy);
      cursor.setAttribute("visibility", "visible");
      tip.textContent = hit.label;
      tip.hidden = false;
      const left = Math.min(event.pageX + 12, window.scrollX + document.documentElement.clientWidth - tip.offsetWidth - 8);
      tip.style.left = `${left}px`;
      tip.style.top = `${event.pageY - tip.offsetHeight - 10}px`;
    });
    root.addEventListener("pointerleave", leave);
  }

  function onResize(host, draw) {
    let width = host.clientWidth;
    new ResizeObserver(() => {
      if (host.clientWidth !== width) { width = host.clientWidth; draw(); }
    }).observe(host);
  }

  async function load(container, build) {
    const status = container.querySelector("[data-status]");
    status.hidden = false; // hidden in the page, so it never shows without JavaScript
    try {
      const response = await fetch(container.dataset.src);
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      container.querySelector("[data-body]").hidden = false;
      status.remove();
      build(container, data);
    } catch (error) {
      status.textContent = "The interactive figures could not be loaded. Reload the page to try again.";
      console.error(error);
    }
  }

  // density of Uniform(min, max): flat inside the range, zero outside; `top` is the height of the plateau
  function uniform(root, box, x, p, top) {
    const left = x(p.min), right = x(p.max);
    el("rect", { class: "prior-area", x: left, y: top, width: right - left, height: box.bottom - top }, root);
    el("path", { class: "prior-line", d: `M${box.left} ${box.bottom}H${left}V${top}H${right}V${box.bottom}H${box.right}` }, root);
  }

  // ---- demo: one universe from prior to posterior ----
  function demo(container, data) {
    const priorHost = container.querySelector("[data-prior]");
    const spectrumHost = container.querySelector("[data-spectrum]");
    const posteriorHost = container.querySelector("[data-posteriors]");
    const which = container.querySelector("[data-which]");
    const all = data.cases.flatMap((c) => c.spectrum);
    const yMin = Math.floor(Math.min(...all)), yMax = Math.ceil(Math.max(...all));
    const { log10min, log10max, n } = data.k;
    const logK = Array.from({ length: n }, (_, i) => log10min + ((log10max - log10min) * i) / (n - 1));
    // posterior density relative to the prior: a flat histogram has total / bins draws per bin
    const relative = (counts) => counts.map((c) => (c * data.bins) / counts.reduce((a, b) => a + b, 0));
    // the prior is this high in step 1 and in step 3; tall posteriors rise behind the text above the plot
    const PRIOR_HEIGHT = 20;
    let index = 0, frame = 0;

    // what is drawn, one entry per step of the pipeline
    const stateOf = (item) => ({
      prior: { truth: item.truth },
      spectrum: { clean: item.clean, noisy: item.spectrum },
      posterior: {
        truth: item.truth, lo: item.lo, hi: item.hi,
        hist: item.hist.map(([first, counts]) => {
          const row = new Array(data.bins + 2 * data.margin).fill(0);
          counts.forEach((c, i) => { row[first + data.margin + i] = c; });
          return row;
        }),
      },
    });
    const mix = (a, b, t) => (Array.isArray(b) ? b.map((v, i) => mix(a[i], v, t))
      : typeof b === "object" ? Object.fromEntries(Object.keys(b).map((k) => [k, mix(a[k], b[k], t)]))
      : a + (b - a) * t);
    let shown = stateOf(data.cases[0]);

    const cards = (host, html) => data.params.map((p) => {
      const card = host.appendChild(document.createElement("div"));
      card.innerHTML = `<span class="cosmo-param">${p.name} ${p.symbol}</span>${html}<div data-plot></div>`;
      return card;
    });
    const priorCards = cards(priorHost, '<span class="cosmo-detail" data-value></span>');
    const posteriorCards = cards(posteriorHost, '<span class="cosmo-estimate"></span><span class="cosmo-detail" data-interval></span><span class="cosmo-detail" data-truth></span>');
    // both rows share this x axis, so prior and posterior line up; it is a bit wider than the prior
    const column = (card, height, label, p) => {
      const { root, width } = svg(card.querySelector("[data-plot]"), height, label);
      const box = { left: 6, right: width - 6, top: 8, bottom: height - 22 }, pad = (data.margin / data.bins) * (p.max - p.min);
      return { root, box, x: scale(p.min - pad, p.max + pad, box.left, box.right) };
    };
    const rangeAxis = (root, box, x, p) => {
      axes(root, box, x, null, [[p.min, String(p.min)], [p.max, String(p.max)]], []);
    };

    function prior(item) {
      data.params.forEach((p, j) => {
        const card = priorCards[j], width = Number((p.max - p.min).toPrecision(3));
        const density = `p(${p.symbol}) = 1/${width}`;
        card.querySelector("[data-value]").textContent = `drawn: ${item.truth[j].toFixed(p.digits)}`;
        const { root, box, x } = column(card, 70, `${p.name}: density of the uniform prior from ${p.min} to ${p.max}, drawn value ${item.truth[j].toFixed(p.digits)}`, p);
        const top = box.bottom - PRIOR_HEIGHT;
        uniform(root, box, x, p, top);
        text(root, x(p.min), top - 6, density, "start");
        rangeAxis(root, box, x, p);
        const at = x(shown.prior.truth[j]);
        el("line", { class: "truth", x1: at, x2: at, y1: top, y2: box.bottom }, root);
        el("circle", { class: "sample", cx: at, cy: box.bottom, r: 6 }, root);
        hover(root, (px) => {
          const value = scale(x(p.min), x(p.max), p.min, p.max)(px);
          const inside = value >= p.min && value <= p.max;
          return { cx: px, cy: inside ? top : box.bottom, label: `${p.symbol} = ${value.toFixed(p.digits)}\n${inside ? `${density} = ${(1 / width).toPrecision(2)}` : `p(${p.symbol}) = 0`}` };
        });
      });
    }

    function spectrum(item) {
      const { root, width } = svg(spectrumHost, 210, "Log power spectrum against wavenumber, without and with noise");
      const box = { left: 30, right: width - 8, top: 10, bottom: 170 };
      const x = scale(log10min, log10max, box.left, box.right), y = scale(yMin, yMax, box.bottom, box.top);
      const xTicks = [[-4, "0.0001"], [-3, "0.001"], [-2, "0.01"], [-1, "0.1"], [0, "1"], [1, "10"]];
      const step = Math.max(1, Math.round((yMax - yMin) / 4));
      const yTicks = [];
      for (let v = yMin; v <= yMax; v += step) yTicks.push([v, String(v).replace("-", "−")]);
      axes(root, box, x, y, xTicks, yTicks, "wavenumber k (h/Mpc), log scale");
      text(root, box.left + 6, box.top + 4, "log₁₀ P(k)", "start");
      const xs = logK.map(x);
      el("path", { class: "line line--noisy", d: path(xs, shown.spectrum.noisy.map(y)) }, root);
      el("path", { class: "line line--clean", d: path(xs, shown.spectrum.clean.map(y)) }, root);
      hover(root, (px) => {
        const i = clamp(Math.round(scale(box.left, box.right, 0, n - 1)(px)), 0, n - 1);
        return { cx: xs[i], cy: y(item.spectrum[i]), label: `k = ${(10 ** logK[i]).toPrecision(2)} h/Mpc\nwith noise ${item.spectrum[i].toFixed(2)}\nno noise ${item.clean[i].toFixed(2)}` };
      });
    }

    function posteriors(item) {
      data.params.forEach((p, j) => {
        const card = posteriorCards[j], now = shown.posterior, fmt = (v) => v.toFixed(p.digits);
        card.querySelector(".cosmo-estimate").textContent = fmt(item.mean[j]);
        card.querySelector("[data-interval]").textContent = `90%: ${fmt(item.lo[j])} to ${fmt(item.hi[j])}`;
        card.querySelector("[data-truth]").textContent = `true value: ${fmt(item.truth[j])}`;
        const { root, box, x } = column(card, 260, `${p.name}: posterior histogram in front of the uniform prior, with the true value marked`, p);
        const counts = now.hist[j], ratio = relative(counts), total = counts.reduce((a, b) => a + b, 0);
        const start = box.left, barWidth = (box.right - start) / counts.length; // includes the bins outside the prior
        const height = (c) => c * PRIOR_HEIGHT;
        uniform(root, box, x, p, box.bottom - height(1));
        ratio.forEach((c, i) => {
          if (c) el("rect", { class: "bar", x: start + i * barWidth, y: box.bottom - height(c), width: Math.max(barWidth - 0.4, 0.8), height: height(c) }, root);
        });
        rangeAxis(root, box, x, p);
        root.querySelectorAll("text").forEach((t) => t.setAttribute("y", box.bottom + 21)); // below the interval bar
        el("line", { class: "interval", x1: x(now.lo[j]), x2: x(now.hi[j]), y1: box.bottom + 5, y2: box.bottom + 5 }, root);
        el("line", { class: "truth", x1: x(now.truth[j]), x2: x(now.truth[j]), y1: box.top - 6, y2: box.bottom + 9 }, root);
        hover(root, (px) => {
          const i = clamp(Math.floor((px - start) / barWidth), 0, counts.length - 1);
          const from = p.min + ((p.max - p.min) * (i - data.margin)) / data.bins, to = from + (p.max - p.min) / data.bins;
          return { cx: start + (i + 0.5) * barWidth, cy: box.bottom - height(ratio[i]), label: `${fmt(from)} to ${fmt(to)}\n${((100 * counts[i]) / total).toFixed(1)}% of samples` };
        });
      });
    }

    const steps = [["prior", prior, 0, 350], ["spectrum", spectrum, 350, 400], ["posterior", posteriors, 750, 400]];

    // the one animation follows the pipeline: the draw moves, then the spectrum, then the posterior
    function show(animate) {
      const item = data.cases[index], from = shown, to = stateOf(item);
      which.textContent = `Universe ${index + 1} of ${data.cases.length}`;
      cancelAnimationFrame(frame);
      if (!animate || reduceMotion.matches) {
        shown = to;
        steps.forEach(([, draw]) => draw(item));
        return;
      }
      const start = performance.now(), done = new Set();
      const step = (now) => {
        steps.forEach(([name, draw, delay, duration]) => {
          const t = clamp((now - start - delay) / duration, 0, 1);
          if (t === 0 || done.has(name)) return;
          shown = { ...shown, [name]: t === 1 ? to[name] : mix(from[name], to[name], 1 - (1 - t) ** 3) };
          draw(item);
          if (t === 1) done.add(name);
        });
        if (done.size < steps.length) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    container.querySelector("[data-next]").addEventListener("click", () => {
      index = (index + 1) % data.cases.length;
      show(true);
    });
    show(false);
    onResize(spectrumHost, () => show(false));
  }

  // ---- result figures ----
  function diagnostics(container, data) {
    const recoveryHost = container.querySelector("[data-recovery]");
    const calibrationHost = container.querySelector("[data-calibration]");
    const lossHost = document.querySelector("[data-loss]"); // in the training fold-out
    const cells = (host) => {
      host.textContent = "";
      return data.params.map(() => host.appendChild(document.createElement("div")));
    };

    function recovery() {
      const { truth, mean, r } = data.recovery;
      cells(recoveryHost).forEach((host, j) => {
        const p = data.params[j];
        const { root, width } = svg(host, Math.min(Math.max(host.clientWidth, 120), 320), `${p.name}: estimate against ground truth, r = ${r[j].toFixed(3)}`);
        const box = { left: 30, right: width - 6, top: 24, bottom: root.viewBox.baseVal.height - 32 };
        const x = scale(p.min, p.max, box.left, box.right), y = scale(p.min, p.max, box.bottom, box.top);
        const ticks = [[p.min, String(p.min)], [p.max, String(p.max)]];
        axes(root, box, x, y, ticks, ticks, "Ground truth", "Estimate");
        // end labels point inwards so they do not run into the y axis labels
        root.querySelectorAll("text").forEach((t, i) => { if (i < 2) t.setAttribute("text-anchor", i ? "end" : "start"); });
        text(root, box.left, 11, `${p.symbol}, r = ${r[j].toFixed(3)}`, "start");
        const points = truth[j].map((t, i) => [x(t), y(mean[j][i])]);
        points.forEach(([cx, cy]) => el("circle", { class: "dot", cx, cy, r: 1.8 }, root));
        el("line", { class: "diagonal", x1: x(p.min), y1: y(p.min), x2: x(p.max), y2: y(p.max) }, root);
        hover(root, (px, py) => {
          let best = -1, distance = 144;
          points.forEach(([cx, cy], i) => {
            const d = (cx - px) ** 2 + (cy - py) ** 2;
            if (d < distance) { best = i; distance = d; }
          });
          return best < 0 ? null : { cx: points[best][0], cy: points[best][1], label: `ground truth ${truth[j][best].toFixed(p.digits)}\nestimate ${mean[j][best].toFixed(p.digits)}` };
        });
      });
    }

    function calibration() {
      const { z, diff, low, high } = data.calibration;
      const reach = Math.max(0.06, ...diff.flat().map(Math.abs), ...high) * 1.1;
      cells(calibrationHost).forEach((host, j) => {
        const p = data.params[j];
        const { root, width } = svg(host, 160, `${p.name}: calibration ECDF with its 95% band`);
        const box = { left: 50, right: width - 6, top: 18, bottom: 128 };
        const x = scale(0, 1, box.left, box.right), y = scale(-reach, reach, box.bottom, box.top);
        const xs = z.map(x);
        el("path", { class: "band", d: `${path(xs, high.map(y))}L${path([...xs].reverse(), [...low].reverse().map(y)).slice(1)}Z` }, root);
        const mark = reach > 0.12 ? 0.1 : 0.05;
        axes(root, box, x, y, [[0, "0"], [1, "1"]], [[-mark, `−${mark}`], [0, "0"], [mark, String(mark)]], "Fractional rank statistic", "ECDF difference");
        text(root, box.left, 11, p.symbol, "start");
        el("path", { class: "line", d: path(xs, diff[j].map(y)) }, root);
        hover(root, (px) => {
          const i = clamp(Math.round(scale(box.left, box.right, 0, z.length - 1)(px)), 0, z.length - 1);
          return { cx: xs[i], cy: y(diff[j][i]), label: `fractional rank ${z[i].toFixed(2)}\nECDF difference ${diff[j][i].toFixed(3)}\nband ${low[i].toFixed(3)} to ${high[i].toFixed(3)}` };
        });
      });
    }

    function loss() {
      const { train, val } = data.loss;
      const { root, width } = svg(lossHost, 220, "Training and validation loss over 200 epochs");
      const box = { left: 30, right: width - 8, top: 20, bottom: 180 };
      const top = Math.ceil(Math.max(...train, ...val)), bottom = Math.floor(Math.min(...train, ...val));
      const x = scale(1, train.length, box.left, box.right), y = scale(bottom, top, box.bottom, box.top);
      const yTicks = [];
      for (let v = bottom; v <= top; v += Math.max(1, Math.round((top - bottom) / 4))) yTicks.push([v, String(v)]);
      axes(root, box, x, y, [[1, "1"], [50, "50"], [100, "100"], [150, "150"], [200, "200"]], yTicks, "epoch");
      const epochs = train.map((_, i) => x(i + 1));
      el("path", { class: "line", d: path(epochs, train.map(y)) }, root);
      el("path", { class: "line line--2", d: path(epochs, val.map(y)) }, root);
      [["training", "line"], ["validation", "line line--2"]].forEach(([name, cls], i) => {
        const left = box.right - 190 + i * 90;
        el("line", { class: cls, x1: left, x2: left + 16, y1: 10, y2: 10 }, root);
        text(root, left + 21, 14, name, "start");
      });
      hover(root, (px) => {
        const i = clamp(Math.round(scale(box.left, box.right, 0, train.length - 1)(px)), 0, train.length - 1);
        return { cx: epochs[i], cy: y(val[i]), label: `epoch ${i + 1}\ntraining ${train[i].toFixed(2)}\nvalidation ${val[i].toFixed(2)}` };
      });
    }

    const draw = () => { recovery(); calibration(); };
    draw();
    onResize(recoveryHost, draw);
    const fold = lossHost.closest("details");
    const drawLoss = () => { if (fold.open) loss(); };
    fold.addEventListener("toggle", drawLoss);
    onResize(lossHost, drawLoss);
    drawLoss();
  }

  document.querySelectorAll("[data-cosmo-demo]").forEach((c) => load(c, demo));
  document.querySelectorAll("[data-cosmo-diagnostics]").forEach((c) => load(c, diagnostics));
})();
