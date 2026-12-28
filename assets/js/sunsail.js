/* Sun sail page: the design of experiments, the linked demo and the comparison of the models.
   Draws plain SVG from assets/data/sun-sail-surrogate/*.json (see scripts/sunsail/export.py); needs figures.js. */
(() => {
  "use strict";

  const { reduceMotion, el, text, scale, clamp, path, svg, axes, hover, onResize, load } = window.Figures;
  const kPa = (v) => Math.round(v).toLocaleString("en");
  const MODELS = [["gpr", "Gaussian process"], ["polynomial", "Polynomial"], ["svr", "Support vector regression"]];

  const cell = (host) => host.appendChild(document.createElement("div"));
  const nearest = (points, px, py, reach = 12) => {
    let best = -1, distance = reach * reach;
    points.forEach(([x, y], i) => {
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < distance) { best = i; distance = d; }
    });
    return best;
  };
  const withUnit = (value, input) => `${value.toFixed(input.digits)}${input.unit ? ` ${input.unit}` : ""}`;

  // the density of an input as an area over x, `depth` px high, standing on y = bottom
  function densityCurve(root, input, x, bottom, depth) {
    const xs = input.density.map((_, i) => x(input.min + ((input.max - input.min) * i) / (input.density.length - 1)));
    const line = path(xs, input.density.map((d) => bottom - d * depth));
    el("path", { class: "prior-area", d: `${line}L${xs[xs.length - 1]} ${bottom}L${xs[0]} ${bottom}Z` }, root);
    el("path", { class: "prior-line", d: line }, root);
  }

  // ---- design of experiments ----
  function design(container, data) {
    const [load0, stress0] = data.inputs;
    const designHost = container.querySelector("[data-designs]");
    const names = { random: "Random points", lhs: "Latin hypercube", optimized: "Optimized Latin hypercube" };
    const BINS = 20, MARGIN = 26;

    // points in the unit square with a histogram of each coordinate: equal bars = evenly covered
    function designs() {
      designHost.textContent = "";
      data.designs.forEach((d) => {
        const host = cell(designHost);
        const size = Math.min(Math.max(host.clientWidth, 120), 300);
        const { root } = svg(host, size + 46, `${names[d.key]}: 200 points in two of the six inputs, force ${d.force}`);
        const box = { left: 14, right: size - MARGIN, top: 20 + MARGIN, bottom: size + 10 };
        const x = scale(0, 1, box.left, box.right), y = scale(0, 1, box.bottom, box.top);
        text(root, box.left, 12, names[d.key], "start").setAttribute("class", "strong");
        text(root, box.left, size + 42, `force ${kPa(d.force)}`, "start");
        el("rect", { class: "frame", x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top }, root);
        d.u.forEach((values, axis) => {
          const counts = new Array(BINS).fill(0);
          values.forEach((v) => { counts[clamp(Math.floor(v * BINS), 0, BINS - 1)] += 1; });
          const step = (box.right - box.left) / BINS, depth = (c) => (c / 20) * (MARGIN - 4);
          counts.forEach((c, i) => el("rect", axis === 0
            ? { class: "margin-bar", x: box.left + i * step + 0.5, y: box.top - 2 - depth(c), width: step - 1, height: depth(c) }
            : { class: "margin-bar", x: box.right + 2, y: box.bottom - (i + 1) * step + 0.5, width: depth(c), height: step - 1 }, root));
        });
        const points = d.u[0].map((u, i) => [x(u), y(d.u[1][i])]);
        points.forEach(([cx, cy]) => el("circle", { class: "dot dot--design", cx, cy, r: 2 }, root));
        text(root, (box.left + box.right) / 2, box.bottom + 14, load0.name);
        text(root, 8, (box.top + box.bottom) / 2, stress0.name).setAttribute("transform", `rotate(-90 8 ${(box.top + box.bottom) / 2})`);
      });
    }

    const forceHost = container.querySelector("[data-force]");
    function force() {
      const { generation, force: values } = data.history;
      const { root, width } = svg(forceHost, 230, "Force of the best design in every generation of the genetic algorithm");
      const box = { left: 54, right: width - 10, top: 26, bottom: 186 };
      const x = scale(0, generation[generation.length - 1], box.left, box.right), y = scale(25000, 27500, box.bottom, box.top);
      axes(root, box, x, y, [0, 250, 500, 750, 1000].map((v) => [v, kPa(v)]), [25000, 26000, 27000].map((v) => [v, kPa(v)]), "generation", "force");
      const xs = generation.map(x), ys = values.map(y);
      el("path", { class: "line", d: path(xs, ys) }, root);
      hover(root, (px) => {
        const i = clamp(Math.round(scale(box.left, box.right, 0, generation.length - 1)(px)), 0, generation.length - 1);
        return { cx: xs[i], cy: ys[i], label: `generation ${generation[i]}\nforce ${kPa(values[i])}` };
      });
    }

    const pointHost = container.querySelector("[data-points]");
    function points() {
      const { root, width } = svg(pointHost, 230, "The 200 simulated points in snow load and membrane pre-stress, with the density of both inputs");
      const box = { left: 38, right: width - 30, top: 40, bottom: 186 };
      const x = scale(load0.min, load0.max, box.left, box.right), y = scale(stress0.min, stress0.max, box.bottom, box.top);
      axes(root, box, x, y, [0.2, 0.4, 0.6, 0.8, 1].map((v) => [v, String(v)]), [2, 4, 6, 8].filter((v) => v < stress0.max).map((v) => [v, String(v)]), `${load0.name} (${load0.unit})`);
      const middle = (box.top + box.bottom) / 2;
      text(root, 10, middle, `${stress0.name} (${stress0.unit})`).setAttribute("transform", `rotate(-90 10 ${middle})`);
      densityCurve(root, load0, x, box.top - 2, 20);
      const side = el("g", { transform: `translate(${box.right + 2} ${box.bottom}) rotate(-90)` }, root);
      densityCurve(side, stress0, scale(stress0.min, stress0.max, 0, box.bottom - box.top), 0, -24);
      const [loads, stresses] = data.points;
      const spots = loads.map((v, i) => [x(v), y(stresses[i])]);
      spots.forEach(([cx, cy], i) => el("circle", { class: data.training[i] ? "dot dot--design" : "dot dot--design dot--2", cx, cy, r: 2.6 }, root));
      hover(root, (px, py) => {
        const i = nearest(spots, px, py);
        return i < 0 ? null : { cx: spots[i][0], cy: spots[i][1], label: `${load0.name} ${withUnit(loads[i], load0)}\n${stress0.name} ${withUnit(stresses[i], stress0)}\n${data.training[i] ? "training" : "test"}` };
      });
    }

    const draw = () => { designs(); force(); points(); };
    draw();
    onResize(designHost, draw);
  }

  // ---- demo: one set of inputs, its simulation, the predictions, its place in the distribution ----
  function demo(container, data) {
    const [inputHost, sailHost, predictHost, distributionHost] = ["inputs", "sail", "predict", "distribution"]
      .map((name) => container.querySelector(`[data-${name}]`));
    const which = container.querySelector("[data-which]");
    const all = data.cases.flatMap((c) => c.stress), low = Math.min(...all), high = Math.max(...all);
    let index = 0, frame = 0;

    const inputCards = data.inputs.map((input) => {
      const card = cell(inputHost);
      card.innerHTML = `<span class="cosmo-param">${input.name}</span><span class="cosmo-detail" data-value></span><div data-plot></div>`;
      return card;
    });

    function inputs(shown) {
      data.inputs.forEach((input, j) => {
        const value = withUnit(data.cases[index].inputs[j], input);
        inputCards[j].querySelector("[data-value]").textContent = value;
        const { root, width } = svg(inputCards[j].querySelector("[data-plot]"), 62, `${input.name}: density of the input, drawn value ${value}`);
        const box = { left: 6, right: width - 6, top: 8, bottom: 42 }, x = scale(input.min, input.max, box.left, box.right);
        densityCurve(root, input, x, box.bottom, box.bottom - box.top);
        axes(root, box, x, null, [[input.min, input.min.toFixed(input.digits)], [input.max, input.max.toFixed(input.digits)]], []);
        root.querySelectorAll("text").forEach((t, i) => t.setAttribute("text-anchor", i ? "end" : "start"));
        const at = clamp(x(shown.inputs[j]), box.left, box.right);
        el("line", { class: "truth", x1: at, x2: at, y1: box.top - 4, y2: box.bottom }, root);
        el("circle", { class: "sample", cx: at, cy: box.bottom, r: 5 }, root);
      });
    }

    // the sail is drawn once; a new case only changes the colours and the mark
    const { nodes, membrane, edge, support, strut } = data.sail;
    const spanX = [Math.min(...nodes.map((n) => n[0])), Math.max(...nodes.map((n) => n[0]))];
    const spanY = [Math.min(...nodes.map((n) => n[1])), Math.max(...nodes.map((n) => n[1]))];
    let triangles = [], mark, markText, place;
    function drawSail() {
      const width = Math.max(sailHost.clientWidth, 120);
      const ratio = Math.min((width - 24) / (spanX[1] - spanX[0]), 62), height = ratio * (spanY[1] - spanY[0]) + 34;
      const { root } = svg(sailHost, height, "Simulated stress in the membrane of the sun sail; the darkest places carry the largest stress");
      const left = (width - ratio * (spanX[1] - spanX[0])) / 2;
      place = ([x, y]) => [left + (x - spanX[0]) * ratio, 24 + (y - spanY[0]) * ratio];
      const bars = (list, cls) => list.forEach(([a, b]) => {
        const [p, q] = [place(nodes[a]), place(nodes[b])];
        el("line", { class: cls, x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, root);
      });
      bars(support, "sail-cable");
      bars(strut, "sail-strut");
      triangles = membrane.map((t) => el("polygon", { class: "sail-element", points: t.map((n) => place(nodes[n]).map((v) => v.toFixed(1)).join()).join(" ") }, root));
      bars(edge, "sail-edge");
      mark = el("circle", { class: "sail-mark", r: 7 }, root);
      markText = text(root, 0, 0, "");
      markText.setAttribute("class", "strong halo");
      hover(root, (px, py) => {
        const i = nearest(membrane.map((t) => centre(t)), px, py, 14);
        return i < 0 ? null : { cx: centre(membrane[i])[0], cy: centre(membrane[i])[1], label: `${kPa(data.cases[index].stress[i])} kPa` };
      });
    }
    const centre = (t) => [0, 1].map((axis) => t.reduce((sum, n) => sum + place(nodes[n])[axis], 0) / 3);
    function sail(shown) {
      const { stress, simulated } = data.cases[index];
      triangles.forEach((node, i) => node.style.setProperty("--share", `${(100 * (shown.stress[i] - low)) / (high - low)}%`));
      const [x, y] = centre(membrane[stress.indexOf(Math.max(...stress))]);
      mark.setAttribute("cx", x);
      mark.setAttribute("cy", y);
      markText.setAttribute("x", x);
      markText.setAttribute("y", y - 13);
      markText.textContent = `${kPa(simulated)} kPa`;
    }

    // every row has the same scale: 700 kPa around the simulated stress
    function predict(shown) {
      const item = data.cases[index], ROW = 34;
      const { root, width } = svg(predictHost, 24 + MODELS.length * ROW + 34, "Predicted stress of the three models against the simulated stress");
      const box = { left: 6, right: width - 6, top: 20, bottom: 24 + MODELS.length * ROW };
      const x = scale(shown.simulated - 350, shown.simulated + 350, box.left, box.right);
      const ticks = [];
      for (let v = Math.ceil((shown.simulated - 330) / 100) * 100; v <= shown.simulated + 330; v += 100) ticks.push([v, width > 420 || v % 200 === 0 ? kPa(v) : ""]);
      axes(root, box, x, null, ticks, [], "largest stress (kPa)");
      el("line", { class: "truth", x1: x(shown.simulated), x2: x(shown.simulated), y1: box.top, y2: box.bottom }, root);
      text(root, x(shown.simulated), 12, `simulated ${kPa(item.simulated)}`).setAttribute("class", "strong");
      MODELS.forEach(([key, name], j) => {
        const y = box.top + 24 + j * ROW;
        text(root, box.left, y - 8, name, "start");
        text(root, box.right, y - 8, `${kPa(item.predicted[key])} kPa`, "end");
        el("line", { class: "track", x1: box.left, x2: box.right, y1: y, y2: y }, root);
        if (key === "gpr") el("line", { class: "interval interval--soft", x1: x(shown.interval[0]), x2: x(shown.interval[1]), y1: y, y2: y }, root);
        el("circle", { class: "guess", cx: clamp(x(shown.predicted[key]), box.left, box.right), cy: y, r: 5 }, root);
      });
    }

    function distribution(shown) {
      const { predicted, simulated, quantiles } = data.distribution;
      const { root, width } = svg(distributionHost, 220, "Distribution of the largest stress: 10,000 predictions and 1,000 simulations");
      const box = { left: 6, right: width - 6, top: 34, bottom: 180 }, first = predicted.edges[0], last = simulated.edges[simulated.edges.length - 1];
      const x = scale(first, last, box.left, box.right), y = scale(0, Math.max(...predicted.density, ...simulated.density), box.bottom, box.top);
      predicted.density.forEach((d, i) => el("rect", { class: "bar", x: x(predicted.edges[i]) + 0.5, y: y(d), width: x(predicted.edges[i + 1]) - x(predicted.edges[i]) - 1, height: box.bottom - y(d) }, root));
      let outline = `M${x(first)} ${box.bottom}`;
      simulated.density.forEach((d, i) => { outline += `V${y(d)}H${x(simulated.edges[i + 1])}`; });
      el("path", { class: "outline", d: `${outline}V${box.bottom}` }, root);
      axes(root, box, x, null, [4000, 5000, 6000, 7000, 8000].map((v) => [v, kPa(v)]), [], "largest stress (kPa)");
      [["2.5%", quantiles[0]], ["97.5%", quantiles[2]]].forEach(([name, v]) => {
        el("line", { class: "quantile", x1: x(v), x2: x(v), y1: box.top - 6, y2: box.bottom }, root);
        text(root, x(v), box.top - 23, name);
        text(root, x(v), box.top - 10, kPa(v));
      });
      const at = x(shown.simulated);
      el("line", { class: "truth", x1: at, x2: at, y1: box.top, y2: box.bottom }, root);
      el("circle", { class: "sample", cx: at, cy: box.bottom, r: 6 }, root);
      hover(root, (px) => {
        const i = clamp(Math.floor((px - box.left) / (x(predicted.edges[1]) - x(first))), 0, predicted.density.length - 1);
        return { cx: (x(predicted.edges[i]) + x(predicted.edges[i + 1])) / 2, cy: y(predicted.density[i]), label: `${kPa(predicted.edges[i])} to ${kPa(predicted.edges[i + 1])} kPa\n${(predicted.density[i] * 10000).toFixed(1)}% of predictions` };
      });
    }

    const mix = (a, b, t) => (Array.isArray(b) ? b.map((v, i) => mix(a[i], v, t))
      : typeof b === "object" ? Object.fromEntries(Object.keys(b).map((k) => [k, mix(a[k], b[k], t)]))
      : a + (b - a) * t);
    let shown = data.cases[0];
    const steps = [[inputs, 0], [sail, 350], [predict, 750], [distribution, 1100]].map(([draw, delay]) => ({ draw, delay }));

    // the animation follows the steps: inputs, simulation, predictions, distribution
    function show(animate) {
      const from = shown, to = data.cases[index];
      which.textContent = `Case ${index + 1} of ${data.cases.length}`;
      cancelAnimationFrame(frame);
      if (!animate || reduceMotion.matches) {
        shown = to;
        steps.forEach(({ draw }) => draw(to));
        return;
      }
      const start = performance.now(), done = new Set();
      const tick = (now) => {
        steps.forEach((step) => {
          const t = clamp((now - start - step.delay) / 380, 0, 1);
          if (t === 0 || done.has(step)) return;
          step.draw(t === 1 ? to : mix(from, to, 1 - (1 - t) ** 3));
          if (t === 1) done.add(step);
        });
        if (done.size < steps.length) frame = requestAnimationFrame(tick);
        else shown = to;
      };
      frame = requestAnimationFrame(tick);
    }

    container.querySelector("[data-next]").addEventListener("click", () => {
      index = (index + 1) % data.cases.length;
      show(true);
    });
    container.querySelector("[data-low]").textContent = kPa(low);
    container.querySelector("[data-high]").textContent = `${kPa(high)} kPa`;
    drawSail();
    show(false);
    onResize(sailHost, () => { drawSail(); show(false); });
  }

  // ---- comparison of the models on the 1,000 check points ----
  function models(container, data) {
    const host = container.querySelector("[data-errors]");
    function draw() {
      host.textContent = "";
      MODELS.forEach(([key, name]) => {
        const { root, width } = svg(cell(host), 230, `${name}: simulated minus predicted stress on 1,000 check points`);
        const box = { left: 44, right: width - 6, top: 24, bottom: 190 };
        const x = scale(3400, 8300, box.left, box.right), y = scale(-260, 880, box.bottom, box.top);
        text(root, box.left, 12, name, "start").setAttribute("class", "strong");
        axes(root, box, x, y, [4000, 6000, 8000].map((v) => [v, kPa(v)]), [[-200, "−200"], [0, "0"], [400, "400"], [800, "800"]], "simulated (kPa)", "simulated − predicted (kPa)");
        const points = data.errors[key].map((e, i) => [x(data.simulated[i]), y(e)]);
        // the few points outside the training range are drawn on top
        [1, 0].forEach((inside) => points.forEach(([cx, cy], i) => {
          if (data.inside[i] === inside) el("circle", { class: inside ? "dot" : "dot dot--2", cx, cy, r: 1.8 }, root);
        }));
        el("line", { class: "zero", x1: box.left, x2: box.right, y1: y(0), y2: y(0) }, root);
        hover(root, (px, py) => {
          const i = nearest(points, px, py);
          return i < 0 ? null : { cx: points[i][0], cy: points[i][1], label: `simulated ${kPa(data.simulated[i])} kPa\npredicted ${kPa(data.simulated[i] - data.errors[key][i])} kPa` };
        });
      });
    }
    draw();
    onResize(host, draw);
  }

  document.querySelectorAll("[data-sail-design]").forEach((c) => load(c, design));
  document.querySelectorAll("[data-sail-demo]").forEach((c) => load(c, demo));
  document.querySelectorAll("[data-sail-models]").forEach((c) => load(c, models));
})();
