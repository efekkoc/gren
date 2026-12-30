"use client";
import { useEffect, useRef } from "react";
import { COLORS } from "./Can";
import { BOX, drawLogo } from "@/lib/logo";

// Kaydırdıkça dönen film kutusu: film çıkar, bekler, kareler renklenir.
// Kareler hazır görseldir (üst sıra renkli, alt sıra negatif), telefonda çizilmez: masa, balon, eller, hediye, yol, ayakkabı, vapur.
const SHOTS = 7, PW = 400, PH = 348;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const part = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
// Kutunun çevresini saran etiket. Genişliği bir tam tur.
function label(text: string) {
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!, [bg, ink] = COLORS.butter;
  cv.width = 1640; cv.height = 700;
  c.fillStyle = bg; c.fillRect(0, 0, 1640, 700);
  c.fillStyle = ink; c.fillRect(0, 560, 1640, 140);
  for (const x of [0, 820]) {
    drawLogo(c, x + 410, 90, 360 * (BOX.word[3] / BOX.word[2]), ink);
    c.fillStyle = ink; c.font = "600 46px -apple-system, system-ui, sans-serif"; c.fillText(text, x + 236, 330);
    for (let i = 0; i < 12; i++) if ((i * 7 + 3) % 5 > 1) c.fillRect(x + 236 + i * 26, 400, 18, 96);
    c.fillStyle = bg; c.font = "700 60px -apple-system, system-ui, sans-serif"; c.fillText("35 mm", x + 236, 652);
  }
  return cv;
}

export default function Unroll({ name, can, steps }: { name: string; can: string; steps: readonly (readonly string[])[] }) {
  const root = useRef<HTMLElement>(null), view = useRef<HTMLCanvasElement>(null), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = root.current!, cv = view.current!, c = cv.getContext("2d")!, texts = [...list.current!.children] as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion:reduce)");
    let tex: ImageBitmap | null = null, film: ImageBitmap | null = null, asked = false, dead = false, now = -1, raf = 0, near = false, last = 0, W = 0, H = 0, k = 1;

    function drawCan(x: number, y: number, w: number, turn: number) {
      const R = w / 2, h = w * 1.36, top = y - h / 2, bow = R * 0.13, step = 2 / k;
      const metal = c.createLinearGradient(x - R, 0, x + R, 0);
      ([[0, "#2c2c2f"], [0.26, "#c5c5ca"], [0.36, "#fafafc"], [0.64, "#8a8a90"], [1, "#1d1d20"]] as const).forEach(([s, v]) => metal.addColorStop(s, v));
      const tube = (r: number, a: number, b: number, fill: string | CanvasGradient) => { const q = bow * (r / R); c.beginPath(); c.ellipse(x, a, r, q, 0, Math.PI, 0, true); c.lineTo(x + r, b); c.ellipse(x, b, r, q, 0, 0, Math.PI); c.closePath(); c.fillStyle = fill; c.fill(); };
      const lid = (r: number, a: number, fill: string | CanvasGradient) => { c.beginPath(); c.ellipse(x, a, r, bow * (r / R), 0, 0, 7); c.fillStyle = fill; c.fill(); };
      const cap = w * 0.085;
      tube(R * 1.05, top + h - cap, top + h, metal);
      for (let d = -R; d < R; d += step) {
        const a = Math.asin(clamp((d + step / 2 + R) / (2 * R)) * 2 - 1), u = (((a + turn) / (2 * Math.PI) + 0.25) % 1 + 1) % 1;
        c.drawImage(tex!, Math.min(1638, u * 1640), 0, 1.5, 700, x + d, top + cap + bow * Math.cos(a), step + 0.6 / k, h - 2 * cap);
      }
      const shade = c.createLinearGradient(x - R, 0, x + R, 0);
      ([[0, "#000000b8"], [0.24, "#00000014"], [0.36, "#ffffff59"], [0.5, "#ffffff00"], [1, "#000000c4"]] as const).forEach(([s, v]) => shade.addColorStop(s, v));
      tube(R + 0.5, top + cap, top + h - cap, shade);
      tube(R * 1.05, top, top + cap, metal); lid(R * 1.05, top, "#8f8f95"); lid(R * 0.95, top, "#55555a");
      tube(R * 0.34, top - w * 0.1, top, metal); lid(R * 0.34, top - w * 0.1, "#3a3a3e"); lid(R * 0.2, top - w * 0.1, "#0c0c0d");
    }

    function draw(p: number) {
      if (!tex || !W) return;
      const big = Math.min(H * 0.33, W * 0.56), small = Math.min(H * 0.27, Math.max(W * 0.2, 164)), go = part(p, 0.18, 0.36), out = part(p, 0.2, 0.62);
      const w = big + (small - big) * go, x = W * 0.5 + ((W < 700 ? 0.1 : 0.15) - 0.5) * W * go, y = H * (W < 700 ? 0.6 : 0.64);
      // Film ekranın içinde biter: kutuyla sağ boşluk arasına tam kareler sığdırılır, yarım kare kalmaz.
      const x1 = W * (W < 700 ? 0.1 : 0.15), sh = w * 0.98, ph = sh * 0.66, gap = small * 0.05, room = W * (W < 700 ? 0.95 : 0.92) - x1 - small / 2 - gap * 2;
      const n = Math.max(2, Math.min(SHOTS, Math.round(room / (small * 0.647 * 1.25 + gap)))), fw = Math.min(room / n - gap, small * 0.647 * 1.6);
      const end = x + (small / 2 + gap * 2 + n * (fw + gap)) * out;
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
      if (out > 0) {
        c.save(); c.beginPath(); c.rect(x, 0, W, H); c.clip();
        c.fillStyle = "#33190f"; c.beginPath(); c.roundRect(x - 40, y - sh / 2, end - x + 40, sh, [0, sh * 0.06, sh * 0.16, 0]); c.fill();
        // Delikler gerçekten deliktir: arkadaki sayfa rengi, açık ya da koyu, içinden görünür.
        c.globalCompositeOperation = "destination-out"; const hole = sh * 0.07;
        for (let q = end - hole * 2; q > x - hole; q -= hole * 2) for (const r of [y - sh / 2 + hole * 0.7, y + sh / 2 - hole * 1.7]) { c.beginPath(); c.roundRect(q, r, hole, hole, hole * 0.25); c.fill(); }
        c.globalCompositeOperation = "source-over";
        for (let i = 0, q = end - fw - gap; i < n && q > x - fw; i++, q -= fw + gap) {
          const t = y - ph / 2;
          c.save(); c.beginPath(); c.roundRect(q, t, fw, ph, sh * 0.025); c.clip();
          c.fillStyle = "#6b3019"; c.fillRect(q, t, fw, ph);
          if (film) {
            // Kareler soldan sağa renklenir; kaynak, kareyi dolduracak kadar kırpılır.
            const s = Math.min(PW / fw, PH / ph), a = i * PW + (PW - fw * s) / 2, b = (PH - ph * s) / 2, at = 0.72 + clamp(q / W) * 0.12, dev = part(p, at, at + 0.09);
            c.globalAlpha = 0.75; c.drawImage(film, a, b + PH, fw * s, ph * s, q, t, fw, ph);
            if (dev) { c.globalAlpha = dev; c.drawImage(film, a, b, fw * s, ph * s, q, t, fw, ph); }
            c.globalAlpha = Math.sin(dev * Math.PI) * 0.45; c.fillStyle = "#ffe2b8"; c.fillRect(q, t, fw, ph);
          }
          c.restore();
        }
        const dark = c.createLinearGradient(x, 0, x + w * 0.85, 0); dark.addColorStop(0, "#000000e6"); dark.addColorStop(1, "#0000"); c.fillStyle = dark; c.globalCompositeOperation = "source-atop"; c.fillRect(x, y - sh / 2, w * 0.85, sh);
        c.restore();
      }
      c.save(); c.translate(x, y + w * 0.72); c.scale(1, 0.16);
      const floor = c.createRadialGradient(0, 0, w * 0.2, 0, 0, w * 0.72); floor.addColorStop(0, "#0000006b"); floor.addColorStop(1, "#0000");
      c.fillStyle = floor; c.beginPath(); c.arc(0, 0, w * 0.72, 0, 7); c.fill(); c.restore();
      // Bütün turlar tamdır: logo başta ve sonda öne bakar.
      drawCan(x, y, w, (part(p, 0, 0.22) + out) * Math.PI * 2);
    }
    const goal = () => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    function text(p: number) {
      const n = texts.length, cut = [0, 0.24, 0.5, 0.74, 1.2];
      for (let i = 0; i < n; i++) {
        const a = i ? part(p, cut[i], cut[i] + 0.06) : 1, b = i < n - 1 ? 1 - part(p, cut[i + 1] - 0.05, cut[i + 1]) : 1;
        texts[i].style.opacity = String(a * b); texts[i].style.transform = `translateY(${(1 - a) * 28 - (1 - b) * 28}px)`;
      }
    }
    function tick(time: number) {
      raf = 0; const dt = Math.min(100, last ? time - last : 16); last = time;
      if (still.matches) { texts.forEach((x) => x.removeAttribute("style")); draw(0.97); return; }
      const g = goal();
      // Tekerleğin basamakları yumuşasın diye hedefe adım adım yaklaşır.
      now = now < 0 || Math.abs(g - now) < 0.0004 ? g : now + (g - now) * (1 - Math.exp(-dt / 90));
      draw(now); text(now);
      if (now !== g && near) raf = requestAnimationFrame(tick); else last = 0;
    }
    const wake = () => { if (near && !raf) raf = requestAnimationFrame(tick); };
    // Görseller sayfa akışını durdurmadan, arka planda açılır.
    async function prepare() {
      asked = true;
      try {
        tex = await createImageBitmap(label(can)); wake();
        const got = await createImageBitmap(await (await fetch("/unroll.webp")).blob());
        if (!dead) film = got; wake();
      } catch { /* görsel gelmezse film boş karelerle döner */ }
    }
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) { if (!asked) void prepare(); wake(); } }, { rootMargin: "150% 0px" });
    const ro = new ResizeObserver(() => { W = cv.clientWidth; H = cv.clientHeight; k = Math.min(devicePixelRatio, 2, Math.sqrt(2e6 / Math.max(1, W * H))); cv.width = Math.round(W * k); cv.height = Math.round(H * k); wake(); });
    io.observe(el); ro.observe(cv);
    addEventListener("scroll", wake, { passive: true }); still.addEventListener("change", wake);
    return () => { dead = true; io.disconnect(); ro.disconnect(); removeEventListener("scroll", wake); still.removeEventListener("change", wake); cancelAnimationFrame(raf); };
  }, [can]);
  return (
    <section className="unroll" ref={root} aria-label={name}>
      <div><canvas ref={view} aria-hidden="true" /><ol ref={list}>{steps.map(([h, p]) => <li key={h}><h2>{h}</h2><p>{p}</p></li>)}</ol></div>
    </section>
  );
}
