/* Drawing helpers shared by the project pages: plain SVG, axes, tooltips, loading the data. */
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
    write(node, content);
    return node;
  }
  // SVG text with symbols: "σ_mem,max (kPa)" gives an italic σ with the index "mem,max"
  function write(node, content) {
    node.textContent = "";
    content.split(/(\p{L}\u0302?_[a-z,]+)/u).forEach((part, i, all) => {
      if (!part) return;
      const back = i > 1 ? { dy: -3 } : {};
      if (i % 2 === 0) {
        if (all.length === 1) node.textContent = part;
        else el("tspan", back, node).textContent = part;
        return;
      }
      const [symbol, index] = part.split("_");
      el("tspan", { ...(all[i - 1] ? {} : back), "font-style": "italic" }, node).textContent = symbol;
      el("tspan", { dy: 3, "font-size": "0.8em" }, node).textContent = index;
    });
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

  // nearest-value readout: `find(x, y, event)` returns { label, cx, cy } in SVG units, or null
  function hover(root, find) {
    const cursor = el("circle", { class: "cursor", r: 5, visibility: "hidden" }, root);
    const leave = () => { tip.hidden = true; cursor.setAttribute("visibility", "hidden"); };
    root.addEventListener("pointermove", (event) => {
      const rect = root.getBoundingClientRect();
      const ratio = root.viewBox.baseVal.width / rect.width;
      const hit = find((event.clientX - rect.left) * ratio, (event.clientY - rect.top) * ratio, event);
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

  window.Figures = { reduceMotion, el, text, write, scale, clamp, path, svg, axes, hover, onResize, load };
})();
