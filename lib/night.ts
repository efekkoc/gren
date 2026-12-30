// Geceden 9:16 video. Kareler canvas'a çizilir ve cihazda kaydedilir; hiçbir şey yüklenmez.
import { drawLogo } from "./logo";
import { cover, fitText, FONT, handFont } from "./story";
export type Clip = { blob: Blob; by: string; note?: string; hand?: boolean };
const W = 720, H = 1280, INTRO = 1600, EACH = 1050, OUTRO = 1900;
export const LIMIT = 12;
const TYPES = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
export const videoType = () => (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));
const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

export async function recordNight(cv: HTMLCanvasElement, clips: Clip[], title: string, date: string, onProgress: (p: number) => void, signal: AbortSignal): Promise<Blob> {
  const type = videoType();
  if (!type) throw new Error("unsupported");
  cv.width = W; cv.height = H;
  const hand = await handFont();
  const c = cv.getContext("2d")!, ims = await Promise.all(clips.map((p) => createImageBitmap(p.blob)));
  const hazes = ims.map((im) => { const t = document.createElement("canvas"); t.width = 18; t.height = 32; cover(t.getContext("2d")!, im, 0, 0, 18, 32); return t; });
  const total = INTRO + ims.length * EACH + OUTRO;
  const haze = (i: number, dim: number) => { c.imageSmoothingQuality = "high"; c.drawImage(hazes[i], 0, 0, W, H); c.fillStyle = `rgba(0,0,0,${dim})`; c.fillRect(0, 0, W, H); };

  function draw(ms: number) {
    c.textAlign = "center"; c.fillStyle = "#fff"; c.globalAlpha = 1;
    if (ms < INTRO) {
      haze(0, 0.55);
      const k = ease(ms / 700);
      c.globalAlpha = k; c.fillStyle = "#fff";
      fitText(c, title, W - 90, 84); c.fillText(title, W / 2, 640 - k * 20);
      c.font = `500 32px ${FONT}`; c.globalAlpha = k * 0.8; c.fillText(date, W / 2, 690);
    } else if (ms < total - OUTRO) {
      const i = Math.min(ims.length - 1, Math.floor((ms - INTRO) / EACH)), q = (ms - INTRO - i * EACH) / EACH, im = ims[i], k = ease(q * 3.2);
      haze(i, 0.5);
      const f = Math.min((W - 90) / im.width, 860 / im.height), w = im.width * f, h = im.height * f, s = 1.14 - k * 0.14 + q * 0.03;
      c.save(); c.translate(W / 2, 590); c.rotate((i % 2 ? 0.022 : -0.022) * k); c.scale(s, s);
      c.shadowColor = "#0009"; c.shadowBlur = 50; c.shadowOffsetY = 18;
      c.fillStyle = "#fffdf8"; c.fillRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 36);
      c.shadowColor = "#0000"; c.drawImage(im, -w / 2, -h / 2, w, h);
      c.restore();
      c.globalAlpha = k; c.fillStyle = "#fff"; c.font = `650 44px ${FONT}`; c.fillText(clips[i].by, W / 2, 1140);
      if (clips[i].note) { c.fillStyle = "#f0c75e"; fitText(c, clips[i].note!, W - 100, clips[i].hand ? 58 : 32, 600, clips[i].hand ? hand : FONT); c.fillText(clips[i].note!, W / 2, clips[i].hand ? 1200 : 1188); }
      if (q < 0.16) { c.globalAlpha = (1 - q / 0.16) * 0.85; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); }
    } else {
      const k = ease((ms - total + OUTRO) / 600);
      c.fillStyle = "#f0c75e"; c.fillRect(0, 0, W, H);
      c.globalAlpha = k; drawLogo(c, W / 2, 545 - k * 15, 150, "#1d1d1f");
    }
    c.globalAlpha = 1;
  }

  draw(0);
  const stream = cv.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 7_000_000 }), parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  // Sekme arkaya alınırsa kayıt durur, dönünce kaldığı yerden sürer.
  const vis = () => { if (document.hidden && rec.state === "recording") rec.pause(); else if (!document.hidden && rec.state === "paused") rec.resume(); };
  document.addEventListener("visibilitychange", vis);
  try {
    const done = new Promise<void>((ok, no) => { rec.onstop = () => ok(); rec.onerror = () => no(new Error("record")); });
    rec.start();
    await new Promise<void>((ok) => {
      let ms = 0, last = performance.now();
      const step = (now: number) => {
        ms += Math.min(100, now - last); last = now;
        if (signal.aborted || ms >= total) return ok();
        draw(ms); onProgress(ms / total); requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    rec.stop(); await done;
    if (signal.aborted) throw new DOMException("", "AbortError");
    return new Blob(parts, { type: type.split(";")[0] });
  } finally {
    document.removeEventListener("visibilitychange", vis);
    if (rec.state !== "inactive") rec.stop();
    stream.getTracks().forEach((t) => t.stop()); ims.forEach((i) => i.close());
  }
}
