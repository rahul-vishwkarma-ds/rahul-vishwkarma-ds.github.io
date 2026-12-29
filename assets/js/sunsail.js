/* Sun sail page: the design of experiments, the linked demo and the comparison of the models.
   Draws plain SVG from assets/data/sun-sail-surrogate/*.json (see scripts/sunsail/export.py); needs figures.js. */
(() => {
  "use strict";

  const { reduceMotion, el, text, write, scale, clamp, path, svg, axes, hover, onResize, load } = window.Figures;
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

  // symbols in HTML: "σ_mem" gives an italic σ with the index "mem"
  const symbol = (name) => name.replace(/(.+)_(.+)/, "<i>$1</i><sub>$2</sub>");

  // ---- 3D: orthographic view, turned by dragging or with the arrow keys ----
  // screen right, screen up and depth towards the viewer of a point
  function camera(view) {
    const turn = (view.turn * Math.PI) / 180, tilt = (view.tilt * Math.PI) / 180;
    const [s, c, up, over] = [Math.sin(turn), Math.cos(turn), Math.cos(tilt), Math.sin(tilt)];
    return ([x, y, z]) => [y * c - x * s, z * up - (x * c + y * s) * over, (x * c + y * s) * up + z * over];
  }
  // makes the drawing turn; returns a function that says if it is being dragged
  // with view.zoom, it also zooms: + and −, two fingers, or the mouse wheel once the drawing is clicked
  function orbit(root, view, start, redraw) {
    let last = null, frame = 0;
    const fingers = new Map(), canZoom = "zoom" in start;
    const zoomBy = (factor) => {
      view.zoom = clamp(view.zoom * factor, 0.6, 5);
      turnBy(0, 0);
    };
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const turnBy = (turn, tilt) => {
      view.turn = (view.turn + turn) % 360;
      view.tilt = clamp(view.tilt + tilt, 0, 90);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(redraw);
    };
    root.classList.add("turnable");
    root.setAttribute("tabindex", "0");
    root.setAttribute("role", "application");
    root.prepend(el("rect", { class: "turnable-back", width: root.viewBox.baseVal.width, height: root.viewBox.baseVal.height }));
    root.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      last = [event.clientX, event.clientY];
      fingers.set(event.pointerId, last);
      root.setPointerCapture(event.pointerId);
    });
    root.addEventListener("pointermove", (event) => {
      if (!last) return;
      if (fingers.size === 2) {
        const before = spread();
        fingers.set(event.pointerId, [event.clientX, event.clientY]);
        if (canZoom && before > 0) zoomBy(spread() / before);
        last = [event.clientX, event.clientY];
        return;
      }
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      turnBy((last[0] - event.clientX) * 0.5, (event.clientY - last[1]) * 0.4);
      last = [event.clientX, event.clientY];
    });
    ["pointerup", "pointercancel"].forEach((name) => root.addEventListener(name, (event) => {
      fingers.delete(event.pointerId);
      last = [...fingers.values()][0] || null;
    }));
    root.addEventListener("dblclick", () => {
      if (canZoom) view.zoom = start.zoom;
      turnBy(start.turn - view.turn, start.tilt - view.tilt);
    });
    if (canZoom) {
      root.addEventListener("wheel", (event) => {
        if (!event.ctrlKey && document.activeElement !== root) return; // the page scrolls as usual
        event.preventDefault();
        zoomBy(Math.exp(-clamp(event.deltaY, -60, 60) * 0.004));
      }, { passive: false });
      root.addEventListener("pointerleave", () => root.blur());
    }
    root.addEventListener("keydown", (event) => {
      if (canZoom && ["+", "=", "-"].includes(event.key)) return zoomBy(event.key === "-" ? 1 / 1.25 : 1.25);
      const step = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[event.key];
      if (!step) return;
      event.preventDefault();
      turnBy(...step);
    });
    return { turning: () => last !== null, zoomBy };
  }

  // ---- design of experiments: random points beside a Latin hypercube that gets optimised ----
  function design(container, data) {
    const START = { turn: -62, tilt: 20 }, view = { ...START }, STEP = 450; // ms from one frame to the next
    const edges = data.neighbour_edges;
    let size = data.sizes.find((s) => s.points === 50), most, farthest, lastFrame; // of the design with this number of points
    const find = (name) => container.querySelector(`[data-${name}]`);
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2].map((v) => v - 0.5));
    const sides = corners.flatMap((a, i) => [0, 1, 2].filter((axis) => a[axis] < 0).map((axis) => [a, corners[i + (1 << axis)], axis]));

    // three of the six inputs as a cube; points with a close neighbour in all six are marked
    function cube(host, label) {
      const height = Math.min(host.clientWidth, 290), { root, width } = svg(host, height, label), side = Math.min(width, height) / 1.72, radius = size.points > 100 ? 2.8 : size.points > 20 ? 4 : 5.5;
      const lines = sides.map(() => el("line", { class: "cube-side" }, root));
      const dots = size.random.u[0].map(() => el("circle", { class: "dot dot--design" }, root));
      const names = data.axes.map((name) => { const node = text(root, 0, 0, name); node.setAttribute("class", "halo"); return node; });
      let points = [];
      const draw = () => {
        const look = camera(view), place = (p) => { const [x, y, depth] = look(p); return [width / 2 + x * side, height / 2 - y * side, depth]; };
        const ends = sides.map(([a, b]) => [place(a), place(b)]);
        ends.forEach(([a, b], i) => Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] }).forEach(([key, v]) => lines[i].setAttribute(key, v)));
        points.forEach((p, i) => {
          const [x, y, depth] = place(p);
          dots[i].setAttribute("cx", x);
          dots[i].setAttribute("cy", y);
          dots[i].setAttribute("r", radius * (1 + 0.3 * depth));
        });
        // every axis is named at its outermost side: the two on the floor below, the upright one on the left
        names.forEach((node, axis) => {
          const middles = ends.filter((_, i) => sides[i][2] === axis).map(([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
          const [x, y] = middles.reduce((a, b) => ((axis === 2 ? b[0] < a[0] : b[1] > a[1]) ? b : a));
          const away = Math.hypot(x - width / 2, y - height / 2) || 1;
          node.setAttribute("x", x + ((x - width / 2) / away) * 18);
          node.setAttribute("y", y + ((y - height / 2) / away) * 18 + 4);
        });
      };
      return { root, draw, show: (u, close) => {
        points = u[0].map((_, i) => u.map((axis) => axis[i] / 1000 - 0.5));
        dots.forEach((dot, i) => dot.classList.toggle("dot--close", close[i] === "1"));
        draw();
      } };
    }

    // how far every point is from its nearest neighbour in all six dimensions
    function distances(host, { counts, median }) {
      const { root, width } = svg(host, 140, `Distance from each of the ${size.points} points to its nearest neighbour in six dimensions, median ${median.toFixed(2)}`);
      const box = { left: 6, right: width - 6, top: 22, bottom: 106 }, x = scale(0, farthest, box.left, box.right), y = scale(0, most, box.bottom, box.top);
      counts.forEach((c, i) => c > 0 && el("rect", { class: edges[i + 1] <= size.close ? "bar bar--close" : "bar bar--design", x: x(edges[i]) + 0.5, y: y(c), width: x(edges[i + 1]) - x(edges[i]) - 1, height: box.bottom - y(c) }, root));
      axes(root, box, x, null, [0, 0.2, 0.4, 0.6, 0.8, 1].filter((v) => v < farthest).map((v) => [v, String(v)]), [], "distance to the nearest point in 6D");
      el("line", { class: "truth", x1: x(median), x2: x(median), y1: box.top - 6, y2: box.bottom }, root);
      text(root, x(median), box.top - 11, `median ${median.toFixed(2)}`);
      hover(root, (px) => {
        const i = counts.findIndex((_, j) => px >= x(edges[j]) && px < x(edges[j + 1]));
        return i < 0 ? null : { cx: x((edges[i] + edges[i + 1]) / 2), cy: y(counts[i]), label: `distance ${edges[i]} to ${edges[i + 1]}\n${Math.round(counts[i])} of ${size.points} points` };
      });
    }

    // round values for an axis
    const ticks = (low, high) => {
      const step = [1, 2, 5, 10, 20, 50, 100, 200, 250, 500, 1000].find((s) => (high - low) / s <= 5);
      return Array.from({ length: 7 }, (_, i) => (Math.ceil(low / step) + i) * step).filter((v) => v <= high).map((v) => [v, kPa(v)]);
    };
    const forceAt = (generation) => {
      const { generation: at, force: values } = size.history, next = at.findIndex((g) => g > generation);
      if (next < 0) return values[values.length - 1];
      return values[next - 1] + ((generation - at[next - 1]) / (at[next] - at[next - 1])) * (values[next] - values[next - 1]);
    };
    function force(generation) {
      const { generation: at, force: values } = size.history, end = at[at.length - 1], low = values[values.length - 1], high = values[0], room = (high - low) * 0.1;
      const { root, width } = svg(find("force"), 170, "Force of the best Latin hypercube in every generation of the genetic algorithm");
      const box = { left: 54, right: width - 10, top: 12, bottom: 128 };
      const x = scale(0, end, box.left, box.right), y = scale(low - room, high + room, box.bottom, box.top);
      axes(root, box, x, y, ticks(0, end), ticks(low - room, high + room), "generation", "force");
      const done = at.filter((g) => g < generation), xs = [...done, generation].map(x), ys = [...done.map((_, i) => values[i]), forceAt(generation)].map(y);
      el("path", { class: "line line--design", d: path(xs, ys) }, root);
      el("circle", { class: "sample", cx: xs[xs.length - 1], cy: ys[ys.length - 1], r: 5 }, root);
      hover(root, (px) => {
        const g = Math.round(scale(box.left, box.right, 0, end)(px));
        return g < 0 || g > generation ? null : { cx: x(g), cy: y(forceAt(g)), label: `generation ${g}\nforce ${kPa(forceAt(g))}` };
      });
    }

    const closeCount = (d) => [...d.close].filter((c) => c === "1").length;
    const button = find("optimize"), replay = find("replay"), name = find("name"), sizes = container.querySelectorAll("[data-size]");
    let position = 0, moving = null, fixed, run = 0; // run: the next animation frame, 0 while it stands still
    function showFrame() {
      const i = Math.min(Math.floor(position), lastFrame - 1), t = position - i, [a, b] = [size.frames[i], size.frames[i + 1]], near = t < 0.5 ? a : b;
      const between = (p, q) => p + (q - p) * t, generation = Math.round(between(a.generation, b.generation));
      moving.show(a.u.map((axis, k) => axis.map((v, j) => between(v, b.u[k][j]))), near.close);
      distances(find("moving-distances"), { counts: a.counts.map((v, j) => between(v, b.counts[j])), median: between(a.median, b.median) });
      force(generation);
      name.textContent = position === lastFrame ? "Optimised Latin hypercube" : "Latin hypercube";
      find("moving-text").textContent = `generation ${kPa(generation)} · force ${kPa(forceAt(generation))} · ${closeCount(near)} marked`;
      button.textContent = run ? "Pause" : position > 0 && position < lastFrame ? "Continue" : "Optimise";
      button.disabled = position === lastFrame;
      replay.disabled = position === 0;
    }

    function stop() {
      cancelAnimationFrame(run);
      run = 0;
    }
    function play() {
      if (reduceMotion.matches) {
        position = lastFrame;
        return showFrame();
      }
      let before = performance.now();
      const tick = (now) => {
        position = clamp(position + (now - before) / STEP, 0, lastFrame);
        before = now;
        run = position < lastFrame ? requestAnimationFrame(tick) : 0;
        showFrame();
      };
      run = requestAnimationFrame(tick);
      showFrame();
    }
    button.addEventListener("click", () => {
      if (!run) return play();
      stop();
      showFrame();
    });
    replay.addEventListener("click", () => {
      stop();
      position = 0;
      if (reduceMotion.matches) showFrame();
      else play();
    });
    function choose(points) {
      stop();
      position = 0;
      size = data.sizes.find((s) => s.points === points);
      lastFrame = size.frames.length - 1;
      const all = [size.random, ...size.frames].map((f) => f.counts);
      most = Math.max(...all.flat());
      farthest = edges[Math.max(...all.map((counts) => counts.findLastIndex((c) => c > 0))) + 1];
      find("limit").textContent = size.close;
      sizes.forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.size) === points));
      draw();
    }
    sizes.forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.size))));

    function draw() {
      fixed = cube(find("random"), `${size.points} random points in a cube of three of the six inputs. The arrow keys turn it.`);
      moving = cube(find("moving"), `${size.points} points of a Latin hypercube in a cube of three of the six inputs. The arrow keys turn it.`);
      const turned = () => { fixed.draw(); moving.draw(); }; // both cubes are always seen from the same side
      [fixed, moving].forEach(({ root }) => orbit(root, view, START, turned));
      const { random } = size;
      fixed.show(random.u, random.close);
      distances(find("random-distances"), random);
      find("random-text").textContent = `force ${kPa(random.force)} · ${closeCount(random)} marked`;
      showFrame();
    }
    choose(size.points);
    onResize(find("random"), draw);
  }

  // ---- demo: one set of inputs, its simulation, the predictions, its place in the distribution ----
  function demo(container, data) {
    const [inputHost, sailHost, predictHost, distributionHost] = ["inputs", "sail", "predict", "distribution"]
      .map((name) => container.querySelector(`[data-${name}]`));
    const which = container.querySelector("[data-which]");
    data.cases.forEach((c) => { c.stress = c.stress.map((v) => v * 10); }); // stored in 10 kPa
    const all = data.cases.flatMap((c) => c.stress), low = Math.min(...all), high = Math.max(...all);
    let index = 0, frame = 0;

    const inputCards = data.inputs.map((input) => {
      const card = cell(inputHost);
      card.innerHTML = `<span class="cosmo-param">${input.name} ${symbol(input.symbol)}</span><span class="cosmo-detail" data-value></span><div data-plot></div>`;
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

    // the sail in 3D: turning it moves the shapes, a new case only changes the colours and the mark
    const { nodes, membrane } = data.sail;
    const ground = Math.min(...nodes.map((n) => n[2])), reach = Math.max(...nodes.map((n) => Math.hypot(n[0], n[1]))) + 0.3;
    const mast = Math.max(...data.sail.strut.flat().map((n) => Math.hypot(nodes[n][0], nodes[n][1])));
    const START = { turn: -60, tilt: 22, zoom: 1 }, view = { ...START };
    const middle = (points) => [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length);
    const between = (p, q, t) => p.map((v, axis) => v + (q[axis] - v) * t);
    // long bars are cut into pieces, so that each piece can be in front of or behind the membrane
    const pieces = (list, cls, count) => list.flatMap(([a, b]) => Array.from({ length: count }, (_, i) =>
      ({ cls, points: [between(nodes[a], nodes[b], i / count), between(nodes[a], nodes[b], (i + 1) / count)] })));
    const parts = [
      ...membrane.map((t) => ({ cls: "sail-element", points: t.map((n) => nodes[n]) })),
      ...pieces(data.sail.edge, "sail-edge", 1),
      ...pieces(data.sail.support, "sail-cable", 8),
      ...pieces(data.sail.strut, "sail-strut", 8),
    ].map((part) => ({ ...part, middle: middle(part.points) }));
    const circle = Array.from({ length: 72 }, (_, i) => [reach * Math.cos((i * Math.PI) / 36), reach * Math.sin((i * Math.PI) / 36), ground]);
    const grid = [-6, -3, 0, 3, 6].map((v) => [v, Math.sqrt(reach * reach - v * v)]); // position and half length
    let sailRoot, layer, floor, shadow, mark, markText, zoom, largest = 0;

    // screen position and depth of a point, with the whole ground in view
    function placer() {
      const { width, height } = sailRoot.viewBox.baseVal, look = camera(view), tilt = (view.tilt * Math.PI) / 180, [up, over] = [Math.cos(tilt), Math.sin(tilt)];
      const above = Math.max(mast * over - ground * up, reach * over + ground * up), below = reach * over - ground * up;
      const size = Math.min((width - 8) / (2 * reach), (height - 40) / (above + below));
      const centre = height / 2 + 12 + ((above - below) / 2) * size;
      return (point) => { const [x, y, depth] = look(point); return [width / 2 + x * size * view.zoom, height / 2 + (centre - height / 2 - y * size) * view.zoom, depth]; };
    }

    function turnSail() {
      const place = placer(), outline = (points) => points.map((p) => place(p).slice(0, 2).map((v) => v.toFixed(1)).join(" ")).join("L");
      floor.setAttribute("d", `M${outline(circle)}Z${grid.map(([v, half]) => `M${outline([[v, -half, ground], [v, half, ground]])}M${outline([[-half, v, ground], [half, v, ground]])}`).join("")}`);
      shadow.setAttribute("d", membrane.map((t) => `M${outline(t.map((n) => [nodes[n][0], nodes[n][1], ground]))}Z`).join(""));
      parts.forEach((part) => {
        part.depth = place(part.middle)[2] + (part.cls === "sail-edge" ? 0.05 : 0); // the edge cable lies on the membrane
        part.node.setAttribute("d", `M${outline(part.points)}${part.cls === "sail-element" ? "Z" : ""}`);
      });
      layer.append(...[...parts].sort((a, b) => a.depth - b.depth).map((part) => part.node));
      placeMark(place);
    }
    function placeMark(place) {
      const [x, y] = place(parts[largest].middle);
      mark.setAttribute("cx", x);
      mark.setAttribute("cy", y);
      markText.setAttribute("x", x);
      markText.setAttribute("y", y - 13);
    }
    function drawSail() {
      const height = Math.min(380, sailHost.clientWidth * 0.75);
      const { root } = svg(sailHost, height, "3D model of the sun sail, coloured by the stress in each part. The arrow keys turn it, plus and minus zoom.");
      sailRoot = root;
      floor = el("path", { class: "sail-floor" }, root);
      shadow = el("path", { class: "sail-shadow" }, root);
      layer = el("g", {}, root);
      parts.forEach((part, i) => { part.node = el("path", { class: part.cls }, layer); part.node.part = i; });
      mark = el("circle", { class: "sail-mark", r: 7 }, root);
      markText = text(root, 0, 0, "");
      markText.setAttribute("class", "strong halo");
      root.classList.add("zoomable");
      const { turning, zoomBy } = orbit(root, view, START, turnSail);
      zoom = zoomBy;
      hover(root, (px, py, event) => {
        const i = event.target.part;
        if (turning() || !(i < membrane.length)) return null;
        const [cx, cy] = placer()(parts[i].middle);
        return { cx, cy, label: `${kPa(data.cases[index].stress[i])} kPa` };
      });
      turnSail();
    }
    function sail(shown) {
      shown.stress.forEach((v, i) => parts[i].node.style.setProperty("--share", `${(100 * (v - low)) / (high - low)}%`));
      largest = data.cases[index].largest;
      write(markText, `σ_mem,max = ${kPa(data.cases[index].simulated)} kPa`);
      placeMark(placer());
    }

    // every row has the same scale, 150 kPa around the simulated stress. The Gaussian process gives a
    // normal distribution, the other models one number
    function predict(shown) {
      const item = data.cases[index], ROW = 36, BELL = 84, SMALLEST_SD = 20;
      const { root, width } = svg(predictHost, 20 + BELL + 22 + 2 * ROW + 34, "Predictions of the three models against the simulated stress; the Gaussian process gives a distribution");
      const box = { left: 6, right: width - 6, top: 20, bottom: 20 + BELL + 22 + 2 * ROW };
      const x = scale(shown.simulated - 150, shown.simulated + 150, box.left, box.right);
      const ticks = [];
      for (let v = Math.ceil((shown.simulated - 135) / 50) * 50; v <= shown.simulated + 135; v += 50) ticks.push([v, kPa(v)]);
      axes(root, box, x, null, ticks, [], "σ_mem,max (kPa)");
      const mean = shown.predicted.gpr, sd = shown.sd, base = box.top + BELL + 8;
      const bell = (from, to) => {
        const steps = Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60);
        return [steps.map((z) => clamp(x(mean + z * sd), box.left, box.right)), steps.map((z) => base - (BELL - 14) * (SMALLEST_SD / sd) * Math.exp((-z * z) / 2))];
      };
      const [xs, ys] = bell(-1.96, 1.96);
      el("path", { class: "bell-area", d: `${path(xs, ys)}L${xs[60]} ${base}L${xs[0]} ${base}Z` }, root);
      el("path", { class: "bell-line", d: path(...bell(-4, 4)) }, root);
      el("line", { class: "truth", x1: x(shown.simulated), x2: x(shown.simulated), y1: box.top, y2: box.bottom }, root);
      text(root, x(shown.simulated), 12, `simulated ${kPa(item.simulated)}`).setAttribute("class", "strong");
      MODELS.forEach(([key, name], j) => {
        const y = base + j * ROW;
        text(root, box.left, y - 8, name, "start").setAttribute("class", key === "gpr" ? "strong halo" : "halo");
        text(root, box.right, y - 8, `${kPa(item.predicted[key])} kPa`, "end").setAttribute("class", key === "gpr" ? "strong halo" : "halo");
        el("line", { class: "track", x1: box.left, x2: box.right, y1: y, y2: y }, root);
        el("circle", { class: "guess", cx: clamp(x(shown.predicted[key]), box.left, box.right), cy: y, r: 5 }, root);
      });
      hover(root, (px, py) => (py > base || Math.abs(px - x(item.predicted.gpr)) > x(4 * item.sd) - x(0) ? null
        : { cx: x(item.predicted.gpr), cy: base, label: `95% interval\n${kPa(item.predicted.gpr - 1.96 * item.sd)} to ${kPa(item.predicted.gpr + 1.96 * item.sd)} kPa` }));
    }

    function distribution(shown) {
      const { edges, density, quantiles, grid, curves } = data.response;
      const { root, width } = svg(distributionHost, 220, "Marginal distribution of the maximal stress: 10,000 predictions of the Gaussian process with a fitted lognormal and gamma density");
      const box = { left: 6, right: width - 6, top: 34, bottom: 180 }, x = scale(edges[0], edges[edges.length - 1], box.left, box.right);
      const y = scale(0, Math.max(...density, ...curves.lognormal, ...curves.gamma), box.bottom, box.top);
      density.forEach((d, i) => el("rect", { class: "bar bar--response", x: x(edges[i]) + 0.5, y: y(d), width: x(edges[i + 1]) - x(edges[i]) - 1, height: box.bottom - y(d) }, root));
      ["lognormal", "gamma"].forEach((name) => el("path", { class: `fit fit--${name}`, d: path(grid.map(x), curves[name].map(y)) }, root));
      axes(root, box, x, null, [4000, 5000, 6000, 7000, 8000].map((v) => [v, kPa(v)]), [], "σ_mem,max (kPa)");
      [["2.5%", quantiles[0]], ["97.5%", quantiles[2]]].forEach(([name, v]) => {
        el("line", { class: "quantile", x1: x(v), x2: x(v), y1: box.top - 6, y2: box.bottom }, root);
        text(root, x(v), box.top - 23, name);
        text(root, x(v), box.top - 10, kPa(v));
      });
      const at = x(shown.predicted.gpr);
      el("circle", { class: "sample", cx: at, cy: box.bottom, r: 6 }, root);
      hover(root, (px) => {
        const i = clamp(Math.floor((px - box.left) / (x(edges[1]) - x(edges[0]))), 0, density.length - 1);
        return { cx: (x(edges[i]) + x(edges[i + 1])) / 2, cy: y(density[i]), label: `${kPa(edges[i])} to ${kPa(edges[i + 1])} kPa\n${(density[i] * 10000).toFixed(1)}% of predictions` };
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
      which.textContent = `Test point ${index + 1} of ${data.cases.length}`;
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
    container.querySelectorAll("[data-zoom]").forEach((button) => button.addEventListener("click", () => zoom(Number(button.dataset.zoom))));
    drawSail();
    show(false);
    onResize(sailHost, () => { drawSail(); show(false); });
  }

  // ---- comparison of the models: residuals on the 200 points of the budget ----
  function models(container, data) {
    const host = container.querySelector("[data-residuals]");
    function draw() {
      host.textContent = "";
      MODELS.forEach(([key, name]) => {
        const { root, width } = svg(cell(host), 230, `${name}: residuals of the 160 training and 40 test points against the predicted stress`);
        const box = { left: 44, right: width - 6, top: 24, bottom: 190 };
        const x = scale(3900, 7350, box.left, box.right), y = scale(-65, 115, box.bottom, box.top);
        text(root, box.left, 12, name, "start").setAttribute("class", "strong");
        axes(root, box, x, y, [4000, 5000, 6000, 7000].map((v) => [v, kPa(v)]), [[-50, "−50"], [0, "0"], [50, "50"], [100, "100"]], "σ\u0302_mem,max (kPa)", "residual (kPa)");
        const points = ["training", "test"].flatMap((part) => data[key][part].predicted.map((p, i) =>
          ({ part, predicted: p, residual: data[key][part].residual[i], at: [x(p), y(data[key][part].residual[i])] })));
        points.forEach(({ part, at: [cx, cy] }) => el("circle", { class: `dot dot--${part}`, cx, cy, r: 2.4 }, root));
        el("line", { class: "zero", x1: box.left, x2: box.right, y1: y(0), y2: y(0) }, root);
        hover(root, (px, py) => {
          const point = points[nearest(points.map((p) => p.at), px, py)];
          return point ? { cx: point.at[0], cy: point.at[1], label: `${point.part}\npredicted ${kPa(point.predicted)} kPa\nresidual ${point.residual.toFixed(0)} kPa` } : null;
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
