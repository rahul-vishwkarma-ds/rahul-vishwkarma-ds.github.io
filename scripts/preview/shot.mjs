#!/usr/bin/env node
// Full-page screenshot of a page with headless Chrome, over the DevTools Protocol. No npm packages.
//
//   node scripts/preview/shot.mjs <url> <out.png> [--width 1280]
//        [--theme light|dark]   system colour scheme to emulate
//        [--stored light|dark]  theme the visitor chose earlier (localStorage)
//        [--no-js]
//
// Prints {"overflow": px, "theme": "light"|"dark"} and exits 1 if the page scrolls sideways.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    width: { type: "string", default: "1280" },
    theme: { type: "string", default: "light" },
    stored: { type: "string" },
    "no-js": { type: "boolean", default: false },
  },
});
const [url, out] = positionals;
if (!url || !out) {
  console.error("usage: shot.mjs <url> <out.png> [--width N] [--theme light|dark] [--stored light|dark] [--no-js]");
  process.exit(2);
}
const width = Number(opt.width);
const HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), "shot-"));
const chrome = spawn(process.env.CHROME || "google-chrome", [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "about:blank",
], { stdio: "ignore", detached: true }); // own process group, so its helpers can be stopped too

async function debuggingPort() {
  for (let i = 0; i < 200; i++) {
    try {
      const port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
      if (port) return port;
    } catch { /* not written yet */ }
    await sleep(100);
  }
  throw new Error("Chrome did not start");
}

async function connect(port) {
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const socket = new WebSocket(pages.find((p) => p.type === "page").webSocketDebuggerUrl);
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
  const pending = new Map(), waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
    } else if (waiting.has(msg.method)) {
      waiting.get(msg.method)();
      waiting.delete(msg.method);
    }
  };
  return {
    send: (method, params = {}) => new Promise((ok, fail) => {
      pending.set(++id, { ok, fail });
      socket.send(JSON.stringify({ id, method, params }));
    }),
    once: (method) => new Promise((ok) => waiting.set(method, ok)),
    close: () => socket.close(),
  };
}

let code = 2;
try {
  const page = await connect(await debuggingPort());
  const { send, once } = page;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setScrollbarsHidden", { hidden: true });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: opt.theme }] });
  if (opt["no-js"]) await send("Emulation.setScriptExecutionDisabled", { value: true });
  if (opt.stored) {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("theme", ${JSON.stringify(opt.stored)})` });
  }
  const loaded = once("Page.loadEventFired");
  const nav = await send("Page.navigate", { url });
  if (nav.errorText) throw new Error(`${url}: ${nav.errorText}`);
  await Promise.race([loaded, sleep(30000).then(() => { throw new Error("page did not finish loading"); })]);
  await sleep(1500); // late fonts, MathJax, canvas animations

  const { result } = await send("Runtime.evaluate", {
    returnByValue: true,
    expression: `({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      height: document.documentElement.scrollHeight,
      theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light",
    })`,
  });
  const { overflow, height, theme } = result.value;
  const shot = await send("Page.captureScreenshot", {
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height: Math.max(height, HEIGHT), scale: 1 },
  });
  writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log(JSON.stringify({ overflow, theme }));
  code = overflow > 0 ? 1 : 0;
  page.close();
} catch (err) {
  console.error(err.message);
} finally {
  const exited = new Promise((r) => (chrome.exitCode === null && chrome.signalCode === null ? chrome.once("exit", r) : r()));
  try { process.kill(-chrome.pid, "SIGTERM"); } catch { /* already gone */ }
  await exited;
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  } catch (err) {
    console.error(`left ${profile} behind: ${err.code}`);
  }
}
process.exit(code);
