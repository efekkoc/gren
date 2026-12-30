// Görünmeyen Chrome'u sürer; ekran kaydı ve video kareleri için kullanılır.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function chrome(extra = []) {
  const dir = await mkdtemp(join(tmpdir(), "gren-chrome-"));
  const p = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--hide-scrollbars", "--mute-audio", ...extra, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  process.once("exit", () => p.kill("SIGKILL")); // betik yarıda kalsa da Chrome arkada açık kalmaz
  const url = await new Promise((ok, no) => { let s = ""; const t = setTimeout(() => no(new Error("Chrome açılmadı")), 20000); p.stderr.on("data", (d) => { const m = /ws:\/\/\S+/.exec(s += d); if (m) { clearTimeout(t); ok(m[0]); } }); });
  const ws = new WebSocket(url); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data), w = wait.get(m.id); if (w) { wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  // Her sayfa ayrı bir telefon gibidir: kendi depolaması vardır.
  async function page(w, h, scale, mobile = false, shared = false) {
    const { browserContextId } = shared ? {} : await send("Target.createBrowserContext"); // shared: gizli olmayan ana profil
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, ...(shared ? {} : { width: w, height: h }) });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const go = (m, q) => send(m, q, sessionId);
    await go("Page.enable"); await go("Runtime.enable");
    await go("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: scale, mobile });
    if (mobile) await go("Emulation.setTouchEmulationEnabled", { enabled: true });
    const run = async (f, ...a) => { const r = await go("Runtime.evaluate", { expression: typeof f === "string" ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    return { go, run, browserContextId,
      open: async (u) => { await go("Page.navigate", { url: u }); await sleep(300); for (let i = 0; i < 100 && (await run("document.readyState").catch(() => "")) !== "complete"; i++) await sleep(100); },
      shot: async (quality = 88) => Buffer.from((await go("Page.captureScreenshot", { format: "jpeg", quality, optimizeForSpeed: true })).data, "base64") };
  }
  return { page, send, close: async () => { ws.close(); p.kill(); await new Promise((r) => p.on("exit", r)); await rm(dir, { recursive: true, force: true, maxRetries: 5 }).catch(() => {}); } };
}
