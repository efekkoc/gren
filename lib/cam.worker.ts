import { makeCam, type Cam, type CamOpt } from "./cam3d";
// 3B kamera sayfadan ayrı bir kolda kurulur ve çizilir; sayfa onu beklemez.
const me = self as unknown as { onmessage: (e: MessageEvent) => void; postMessage(m: string): void };
let cam: Cam | undefined; const wait: [keyof Cam, unknown[]][] = [];
const run = ([k, a]: [keyof Cam, unknown[]]) => (cam![k] as (...a: unknown[]) => void)(...a);
me.onmessage = async (e) => {
  if (Array.isArray(e.data)) { const m = e.data as [keyof Cam, unknown[]]; if (cam) run(m); else wait.push(m); return; }
  try { cam = await makeCam(e.data.canvas as OffscreenCanvas, e.data.opt as CamOpt); wait.splice(0).forEach(run); me.postMessage("ok"); } catch { me.postMessage("no"); }
};
