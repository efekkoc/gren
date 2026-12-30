// Çizilmiş gri tonlu sahneler. Gren motoru bunları noktalara çevirir; hiçbiri gerçek fotoğraf değil.
type C = CanvasRenderingContext2D;
export type Scene = "bogaz" | "pasta" | "top" | "kadeh" | "vapur" | "eller" | "masa" | "kedi" | "balon" | "yol" | "plak" | "hediye" | "ates" | "havai" | "kahve" | "ayakkabi";
const g = (l: number, a = 1) => `rgba(${l},${l},${l},${a})`;
const lin = (c: C, y0: number, y1: number, ...s: [number, string][]) => {
  const q = c.createLinearGradient(0, y0, 0, y1);
  s.forEach(([o, k]) => q.addColorStop(o, k));
  return q;
};
const glow = (c: C, x: number, y: number, r: number, l: number, a = 1) => {
  const q = c.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, g(l, a)); q.addColorStop(0.35, g(l, a * 0.45)); q.addColorStop(1, g(l, 0));
  c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2);
};
const disc = (c: C, x: number, y: number, r: number, f: string | CanvasGradient) => {
  c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
};
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function person(c: C, x: number, base: number, s: number, lean = 0) {
  c.save(); c.translate(x, base); c.rotate(lean);
  c.fillStyle = g(8);
  c.beginPath();
  c.moveTo(-s * 1.25, s * 0.6);
  c.bezierCurveTo(-s * 1.2, -s * 1.5, -s * 0.75, -s * 1.65, -s * 0.28, -s * 1.85);
  c.lineTo(-s * 0.24, -s * 2.3); c.lineTo(s * 0.24, -s * 2.3); c.lineTo(s * 0.28, -s * 1.85);
  c.bezierCurveTo(s * 0.75, -s * 1.65, s * 1.2, -s * 1.5, s * 1.25, s * 0.6);
  c.fill();
  c.beginPath(); c.ellipse(0, -s * 2.75, s * 0.52, s * 0.66, 0, 0, 7); c.fill();
  c.strokeStyle = g(225, 0.85); c.lineWidth = s * 0.07; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, -s * 2.75, s * 0.52, s * 0.66, 0, -1.3, 0.7); c.stroke();
  c.beginPath(); c.moveTo(s * 0.32, -s * 1.83); c.bezierCurveTo(s * 0.75, -s * 1.65, s * 1.12, -s * 1.5, s * 1.2, -s * 0.2); c.stroke();
  c.restore();
}

function ferry(c: C, x: number, y: number, s: number) {
  c.fillStyle = g(14);
  c.beginPath(); c.moveTo(x - s * 1.5, y - s * 0.32); c.lineTo(x + s * 1.6, y - s * 0.32);
  c.quadraticCurveTo(x + s * 1.45, y, x + s * 1.25, y); c.lineTo(x - s * 1.3, y); c.fill();
  c.fillRect(x - s * 1.2, y - s * 0.62, s * 2.3, s * 0.3);
  c.fillRect(x - s * 0.8, y - s * 0.88, s * 1.4, s * 0.26);
  c.fillRect(x - s * 0.18, y - s * 1.35, s * 0.3, s * 0.5);
  c.fillStyle = g(235);
  for (let i = 0; i < 11; i++) c.fillRect(x - s * 1.08 + i * s * 0.2, y - s * 0.54, s * 0.11, s * 0.13);
  for (let i = 0; i < 6; i++) c.fillRect(x - s * 0.68 + i * s * 0.21, y - s * 0.8, s * 0.11, s * 0.11);
}

const water = (c: C, w: number, h: number, y: number, sx: number, spread: number) => {
  for (let i = 0; i < 150; i++) {
    const t = rnd() ** 1.4, yy = y + t * (h - y), k = (rnd() - 0.5) * (rnd() + 0.2);
    c.fillStyle = g(250, 0.75 * (1 - t * 0.6));
    c.fillRect(sx + k * spread * (0.6 + t * 2), yy, w * (0.008 + rnd() * 0.035) * (0.5 + t), Math.max(1, h * 0.0035 * (1 + t * 2)));
  }
};

function bogaz(c: C, w: number, h: number) {
  const m = Math.min(w, h * 1.5), hz = h * 0.74, wide = w > h * 1.1, sx = w * (wide ? 0.82 : 0.7), sy = hz - m * 0.13, r = m * 0.15;
  c.fillStyle = lin(c, 0, hz, [0, g(120)], [0.6, g(132)], [1, g(165)]); c.fillRect(0, 0, w, h);
  glow(c, sx, sy, r * 3, 215, 0.8);
  disc(c, sx, sy, r, g(252));
  // uzak ve yakın sırtlar
  [[0.035, 88, 1.3], [0.022, 58, 2.7]].forEach(([a, l, f]) => {
    c.fillStyle = g(l); c.beginPath(); c.moveTo(0, hz);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, hz - h * a * (1.1 + Math.sin((x / w) * 6 * f + f) * 0.6 + Math.sin((x / w) * 17 * f) * 0.18));
    c.lineTo(w, hz); c.fill();
  });
  // köprü
  // geniş ekranda ayak metnin sağında, dar ekranda metnin altında kalır
  const a = w * (wide ? 0.58 : 0.3), b = w * (wide ? 1.12 : 1.04), deck = hz - m * 0.085, top = hz - m * (wide ? 0.33 : 0.27);
  c.strokeStyle = g(12); c.lineWidth = m * 0.008;
  c.beginPath(); c.moveTo(-w * 0.05, deck + m * 0.01); c.quadraticCurveTo(w * 0.6, deck - m * 0.025, w * 1.05, deck); c.stroke();
  c.lineWidth = m * 0.005;
  const cab = (x: number) => { const t = (x - a) / (b - a); return top + 4 * t * (1 - t) * (deck - top) * 0.93; };
  c.beginPath(); c.moveTo(wide ? w * 0.48 : -w * 0.02, deck); c.lineTo(a, top);
  for (let x = a; x <= b; x += 4) c.lineTo(x, cab(x)); c.stroke();
  c.lineWidth = m * 0.0022;
  for (let x = a; x <= b; x += m * 0.026) { c.beginPath(); c.moveTo(x, cab(x)); c.lineTo(x, deck - m * 0.005); c.stroke(); }
  c.fillStyle = g(8);
  for (const x of [a, b]) {
    c.fillRect(x - m * 0.017, top - m * 0.012, m * 0.01, hz - top + m * 0.012);
    c.fillRect(x + m * 0.007, top - m * 0.012, m * 0.01, hz - top + m * 0.012);
    for (const k of [0, 0.32, 0.66]) c.fillRect(x - m * 0.017, top + (hz - top) * k, m * 0.034, m * 0.01);
  }
  c.fillStyle = lin(c, hz, h, [0, g(98)], [1, g(22)]); c.fillRect(0, hz, w, h - hz);
  water(c, w, h, hz, sx, m * 0.3);
  ferry(c, w * 0.2, hz + h * 0.035, m * 0.045);
  // kıyıda üç arkadaş
  const s = m * 0.068;
  person(c, w * 0.8, h * 1.02, s, -0.04);
  person(c, w * 0.8 + s * 2.1, h * 1.03, s * 0.93, -0.12);
  person(c, w * 0.8 - s * 2.5, h * 1.03, s * 1.05, 0.07);
}

function pasta(c: C, w: number, h: number) {
  c.fillStyle = g(26); c.fillRect(0, 0, w, h);
  const y = h * 0.62, rw = w * 0.3, cx = w / 2;
  glow(c, cx, h * 0.34, w * 0.62, 190, 0.9);
  c.fillStyle = g(52); c.fillRect(0, h * 0.84, w, h);
  c.fillStyle = g(205); c.beginPath(); c.ellipse(cx, h * 0.86, rw * 1.3, h * 0.05, 0, 0, 7); c.fill();
  const q = c.createLinearGradient(cx - rw, 0, cx + rw, 0);
  q.addColorStop(0, g(70)); q.addColorStop(0.45, g(185)); q.addColorStop(1, g(60));
  c.fillStyle = q; c.fillRect(cx - rw, y, rw * 2, h * 0.22);
  c.beginPath(); c.ellipse(cx, h * 0.84, rw, h * 0.04, 0, 0, 7); c.fill();
  c.fillStyle = g(240); c.beginPath(); c.ellipse(cx, y, rw, h * 0.055, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(cx - rw, y);
  for (let i = 0; i < 9; i++) { const x = cx - rw + (i * rw * 2) / 9; c.quadraticCurveTo(x + rw / 9, y + h * (i % 2 ? 0.15 : 0.1), x + (rw * 2) / 9, y); }
  c.fill();
  for (let i = 0; i < 5; i++) {
    const x = cx + (i - 2) * rw * 0.36, b = y - h * (i % 2 ? 0.005 : 0.022);
    c.fillStyle = g(i % 2 ? 120 : 165); c.fillRect(x - w * 0.009, b - h * 0.16, w * 0.018, h * 0.16);
    glow(c, x, b - h * 0.2, w * 0.11, 255);
    c.fillStyle = g(255); c.beginPath(); c.moveTo(x, b - h * 0.26);
    c.quadraticCurveTo(x + w * 0.024, b - h * 0.18, x, b - h * 0.165); c.quadraticCurveTo(x - w * 0.024, b - h * 0.18, x, b - h * 0.26); c.fill();
  }
}

function top(c: C, w: number, h: number) {
  c.fillStyle = lin(c, 0, h, [0, g(38)], [1, g(78)]); c.fillRect(0, 0, w, h);
  const x = w * 0.5, y = h * 0.36, r = Math.min(w, h) * 0.24;
  for (let i = 0; i < 9; i++) {
    const a = 0.25 + i * 0.33; c.fillStyle = g(215, i % 2 ? 0.13 : 0.26);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * w * 1.6, y + Math.sin(a) * w * 1.6); c.lineTo(x + Math.cos(a + 0.12) * w * 1.6, y + Math.sin(a + 0.12) * w * 1.6); c.fill();
  }
  c.fillStyle = g(10); c.fillRect(x - 1.5, 0, 3, y - r);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  c.fillStyle = g(30); c.fillRect(x - r, y - r, r * 2, r * 2);
  const n = 13;
  for (let j = 0; j < n; j++) {
    const v0 = -1.5 + (j * 3) / n, yy = Math.sin(v0) * r, rr = Math.cos(v0 + 1.5 / n) * r, hh = Math.sin(v0 + 3 / n) * r - yy;
    for (let i = 0; i < n; i++) {
      const u0 = -1.5 + (i * 3) / n, xx = Math.sin(u0) * rr, ww = Math.sin(u0 + 3 / n) * rr - xx;
      const light = Math.max(0, Math.cos(u0 + 0.6) * Math.cos(v0 + 0.6));
      c.fillStyle = g(Math.min(255, 35 + light * 150 + (rnd() > 0.8 ? 110 : rnd() * 35)));
      c.fillRect(x + xx, y + yy, ww - 1.4, hh - 1.4);
    }
  }
  c.restore();
  glow(c, x - r * 0.45, y - r * 0.5, r * 0.6, 255);
  const s = w * 0.085;
  [0.08, 0.27, 0.48, 0.7, 0.92].forEach((k, i) => person(c, w * k, h * (1.02 + (i % 2) * 0.05), s * (1 + (i % 3) * 0.12), (i - 2) * 0.05));
}

function kadeh(c: C, w: number, h: number) {
  c.fillStyle = lin(c, 0, h, [0, g(60)], [1, g(96)]); c.fillRect(0, 0, w, h);
  [[0.12, 0.2, 0.1], [0.3, 0.09, 0.07], [0.82, 0.16, 0.12], [0.62, 0.08, 0.06], [0.93, 0.5, 0.08], [0.06, 0.56, 0.07], [0.48, 0.2, 0.05]]
    .forEach(([x, y, r], i) => disc(c, w * x, h * y, w * r, g(i % 2 ? 175 : 145, 0.55)));
  const glass = (x: number, tilt: number) => {
    const s = Math.min(w, h) * 0.2; c.save(); c.translate(x, h * 0.4); c.rotate(tilt);
    c.fillStyle = g(228, 0.45); c.beginPath(); c.moveTo(-s * 0.62, -s * 0.8);
    c.bezierCurveTo(-s * 0.75, s * 0.7, -s * 0.3, s * 0.95, 0, s); c.bezierCurveTo(s * 0.3, s * 0.95, s * 0.75, s * 0.7, s * 0.62, -s * 0.8); c.fill();
    c.fillStyle = g(22); c.beginPath(); c.moveTo(-s * 0.67, -s * 0.05);
    c.bezierCurveTo(-s * 0.68, s * 0.65, -s * 0.28, s * 0.88, 0, s * 0.92); c.bezierCurveTo(s * 0.28, s * 0.88, s * 0.68, s * 0.65, s * 0.67, -s * 0.05); c.fill();
    c.fillStyle = g(90); c.beginPath(); c.ellipse(0, -s * 0.05, s * 0.67, s * 0.1, 0, 0, 7); c.fill();
    c.strokeStyle = g(250); c.lineWidth = s * 0.05; c.beginPath(); c.ellipse(0, -s * 0.8, s * 0.62, s * 0.1, 0, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-s * 0.5, -s * 0.55); c.quadraticCurveTo(-s * 0.55, s * 0.3, -s * 0.36, s * 0.55); c.stroke();
    c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(0, s); c.lineTo(0, s * 2.3); c.stroke();
    c.lineWidth = s * 0.07; c.beginPath(); c.ellipse(0, s * 2.33, s * 0.6, s * 0.09, 0, 0, 7); c.stroke();
    c.restore();
  };
  const d = Math.min(w, h) * 0.17;
  glass(w / 2 - d, 0.17); glass(w / 2 + d, -0.17);
  glow(c, w / 2, h * 0.27, w * 0.13, 255);
}

function vapur(c: C, w: number, h: number) {
  const hz = h * 0.6;
  c.fillStyle = lin(c, 0, hz, [0, g(150)], [1, g(215)]); c.fillRect(0, 0, w, h);
  c.fillStyle = g(140); c.beginPath(); c.moveTo(0, hz);
  for (let x = 0; x <= w; x += 4) c.lineTo(x, hz - h * (0.05 + Math.sin((x / w) * 5) * 0.02)); c.lineTo(w, hz); c.fill();
  c.fillStyle = lin(c, hz, h, [0, g(150)], [1, g(45)]); c.fillRect(0, hz, w, h);
  water(c, w, h, hz, w * 0.5, w * 0.5);
  for (let i = 0; i < 6; i++) disc(c, w * (0.43 - i * 0.055), h * (0.3 - i * 0.022), w * (0.03 + i * 0.008), g(95, 0.5 - i * 0.06));
  ferry(c, w * 0.5, hz + h * 0.1, w * 0.24);
  c.strokeStyle = g(20); c.lineWidth = w * 0.01; c.lineCap = "round";
  [[0.75, 0.2, 0.06], [0.87, 0.31, 0.04], [0.64, 0.11, 0.035]].forEach(([x, y, s]) => {
    c.beginPath(); c.moveTo(w * (x - s), h * y); c.quadraticCurveTo(w * (x - s / 2), h * (y - s), w * x, h * y); c.quadraticCurveTo(w * (x + s / 2), h * (y - s), w * (x + s), h * y); c.stroke();
  });
}

function eller(c: C, w: number, h: number) {
  c.fillStyle = lin(c, 0, h, [0, g(30)], [0.6, g(120)], [1, g(60)]); c.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = w * (0.08 + i * 0.17), a = (i - 2.5) * 0.16;
    c.save(); c.translate(x, -h * 0.02); c.rotate(-a); c.fillStyle = lin(c, 0, h, [0, g(250, 0.7)], [1, g(250, 0)]);
    c.beginPath(); c.moveTo(-w * 0.008, 0); c.lineTo(w * 0.008, 0); c.lineTo(w * 0.1, h * 1.05); c.lineTo(-w * 0.1, h * 1.05); c.fill(); c.restore();
    glow(c, x, h * 0.02, w * 0.07, 255);
  }
  for (let i = 0; i < 46; i++) { c.save(); c.translate(rnd() * w, rnd() * h * 0.62); c.rotate(rnd() * 3); c.fillStyle = g(150 + rnd() * 105, 0.9); c.fillRect(0, 0, w * 0.013, w * 0.007); c.restore(); }
  const m = Math.min(w, h), n = w > h ? 8 : 5;
  c.strokeStyle = c.fillStyle = g(8); c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n, up = h * (0.5 + (i % 3) * 0.075), s = m * 0.05, tilt = (rnd() - 0.5) * m * 0.12;
    c.lineWidth = s * 1.15; c.beginPath(); c.moveTo(x, h * 1.05); c.quadraticCurveTo(x + tilt * 0.2, h * 0.8, x + tilt, up + s); c.stroke();
    c.save(); c.translate(x + tilt, up); c.rotate(tilt / m);
    c.beginPath(); c.roundRect(-s * 0.72, -s * 0.7, s * 1.44, s * 1.8, s * 0.5); c.fill();
    c.lineWidth = s * 0.32;
    for (let f = 0; f < 4; f++) { if (i % 3 === 1 && (f === 1 || f === 2)) continue; const fx = (f - 1.5) * s * 0.38; c.beginPath(); c.moveTo(fx, -s * 0.4); c.lineTo(fx * 1.55, -s * (1.75 - Math.abs(f - 1.4) * 0.2)); c.stroke(); }
    c.beginPath(); c.moveTo(s * 0.5, s * 0.5); c.lineTo(s * 1.25, -s * 0.3); c.stroke();
    c.restore();
  }
  for (let i = 0; i < n + 1; i++) { c.beginPath(); c.arc((w * i) / n, h * 1.0, m * 0.085, 0, 7); c.fill(); }
}

function masa(c: C, w: number, h: number) {
  c.fillStyle = g(92); c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { c.fillStyle = g(i % 2 ? 84 : 102); c.fillRect(0, (h * i) / 9, w, h / 9 - 2); }
  const m = Math.min(w, h);
  const plate = (x: number, y: number, r: number) => { disc(c, x + r * 0.08, y + r * 0.12, r, g(20, 0.45)); disc(c, x, y, r, g(236)); disc(c, x, y, r * 0.7, g(214)); };
  plate(w * 0.36, h * 0.44, m * 0.3);
  c.fillStyle = g(170); c.beginPath(); c.moveTo(w * 0.36, h * 0.44); c.arc(w * 0.36, h * 0.44, m * 0.23, -0.4, 4.4); c.fill();
  for (let i = 0; i < 9; i++) { const a = i * 0.52 - 0.2; disc(c, w * 0.36 + Math.cos(a) * m * 0.15, h * 0.44 + Math.sin(a) * m * 0.15, m * 0.032, g(i % 3 ? 70 : 120)); }
  plate(w * 0.83, h * 0.76, m * 0.18); disc(c, w * 0.83, h * 0.76, m * 0.045, g(80)); disc(c, w * 0.87, h * 0.72, m * 0.022, g(120));
  const cup = (x: number, y: number, r: number, l: number) => { disc(c, x + r * 0.15, y + r * 0.2, r, g(20, 0.4)); disc(c, x, y, r, g(225)); disc(c, x, y, r * 0.82, g(l)); c.strokeStyle = g(255, 0.8); c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y, r * 0.6, 3.5, 4.6); c.stroke(); };
  cup(w * 0.72, h * 0.26, m * 0.1, 48); cup(w * 0.9, h * 0.34, m * 0.085, 150); cup(w * 0.09, h * 0.84, m * 0.1, 60);
  c.save(); c.translate(w * 0.62, h * 0.74); c.rotate(0.35); c.strokeStyle = g(235); c.lineCap = "round"; c.lineWidth = m * 0.016;
  c.beginPath(); c.moveTo(0, -m * 0.06); c.lineTo(0, m * 0.19); for (let i = -1; i < 2; i++) { c.moveTo(i * m * 0.022, -m * 0.16); c.lineTo(i * m * 0.022, -m * 0.08); } c.moveTo(-m * 0.022, -m * 0.08); c.lineTo(m * 0.022, -m * 0.08); c.stroke(); c.restore();
  c.save(); c.translate(w * 0.5, h * 0.09); c.rotate(-0.2); c.fillStyle = g(205); c.fillRect(-m * 0.12, -m * 0.09, m * 0.24, m * 0.18); c.fillStyle = g(175); c.beginPath(); c.moveTo(-m * 0.12, -m * 0.09); c.lineTo(m * 0.12, m * 0.09); c.lineTo(-m * 0.12, m * 0.09); c.fill(); c.restore();
  for (let i = 0; i < 40; i++) disc(c, rnd() * w, rnd() * h, m * (0.003 + rnd() * 0.006), g(rnd() > 0.5 ? 225 : 40));
  glow(c, w * 0.15, h * 0.1, m * 0.7, 255, 0.35);
}

function kedi(c: C, w: number, h: number) {
  c.fillStyle = g(26); c.fillRect(0, 0, w, h);
  const m = Math.min(w, h), x0 = w / 2 - m * 0.52, y0 = h * 0.08, ww = m * 1.04, hh = h * 0.7;
  c.save(); c.beginPath(); c.rect(x0, y0, ww, hh); c.clip();
  c.fillStyle = lin(c, y0, y0 + hh, [0, g(80)], [1, g(165)]); c.fillRect(x0, y0, ww, hh);
  for (let i = 0; i < 24; i++) disc(c, x0 + rnd() * ww, y0 + rnd() * hh * 0.5, m * 0.004, g(240));
  glow(c, x0 + ww * 0.74, y0 + hh * 0.27, m * 0.3, 230, 0.8); disc(c, x0 + ww * 0.74, y0 + hh * 0.27, m * 0.085, g(252));
  for (let i = 0; i < 8; i++) { const bw = ww / 8, bh = hh * (0.16 + rnd() * 0.2), bx = x0 + i * bw; c.fillStyle = g(44); c.fillRect(bx, y0 + hh - bh, bw - 2, bh); c.fillStyle = g(235); for (let k = 0; k < 6; k++) if (rnd() > 0.5) c.fillRect(bx + bw * (0.2 + (k % 2) * 0.4), y0 + hh - bh + bh * (0.15 + Math.floor(k / 2) * 0.2), bw * 0.18, bh * 0.09); }
  c.restore();
  c.fillStyle = g(120); c.fillRect(x0 - m * 0.03, y0 - m * 0.03, ww + m * 0.06, m * 0.03); c.fillRect(x0 - m * 0.03, y0, m * 0.03, hh); c.fillRect(x0 + ww, y0, m * 0.03, hh); c.fillRect(x0 + ww * 0.5 - m * 0.012, y0, m * 0.024, hh);
  c.fillStyle = g(150); c.fillRect(0, y0 + hh, w, m * 0.05); c.fillStyle = g(60); c.fillRect(0, y0 + hh + m * 0.05, w, m * 0.02);
  const cx = x0 + ww * 0.3, b = y0 + hh + 2, s = m * 0.115;
  c.fillStyle = g(6); c.beginPath(); c.moveTo(cx - s, b); c.bezierCurveTo(cx - s * 1.25, b - s * 1.9, cx - s * 0.5, b - s * 2.2, cx - s * 0.35, b - s * 2.6); c.lineTo(cx + s * 0.5, b - s * 2.6); c.bezierCurveTo(cx + s * 0.55, b - s * 2, cx + s * 0.95, b - s * 1.4, cx + s * 0.85, b); c.fill();
  c.beginPath(); c.ellipse(cx + s * 0.08, b - s * 3, s * 0.68, s * 0.58, 0, 0, 7); c.fill();
  for (const d of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * (0.08 + d * 0.62), b - s * 3.05); c.lineTo(cx + s * (0.08 + d * 0.56), b - s * 4); c.lineTo(cx + s * (0.08 + d * 0.06), b - s * 3.45); c.fill(); }
  c.strokeStyle = g(6); c.lineWidth = s * 0.3; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - s * 0.7, b - s * 0.15); c.bezierCurveTo(cx - s * 2, b + s * 0.1, cx - s * 1.7, b + s * 1.5, cx - s * 1.2, b + s * 1.55); c.stroke();
  c.strokeStyle = g(225, 0.8); c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(cx + s * 0.62, b - s * 2.3); c.bezierCurveTo(cx + s * 0.75, b - s * 1.8, cx + s * 1, b - s * 1.3, cx + s * 0.88, b - s * 0.2); c.stroke();
}

function balon(c: C, w: number, h: number) {
  c.fillStyle = lin(c, 0, h, [0, g(205)], [1, g(150)]); c.fillRect(0, 0, w, h);
  const m = Math.min(w, h);
  c.strokeStyle = g(70); c.lineWidth = m * 0.005; c.beginPath(); c.moveTo(0, h * 0.06); c.quadraticCurveTo(w / 2, h * 0.2, w, h * 0.05); c.stroke();
  for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, x = w * k, y = h * (0.06 * (1 - k) ** 2 + 0.4 * k * (1 - k) + 0.05 * k * k), s = m * 0.052; c.fillStyle = g([60, 240, 110][i % 3]); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.lineTo(x, y + s * 2); c.fill(); }
  ([[0.2, 0.5, 0.15, 70], [0.78, 0.44, 0.16, 105], [0.36, 0.36, 0.14, 225], [0.62, 0.34, 0.13, 55], [0.5, 0.55, 0.17, 135], [0.88, 0.64, 0.12, 235]] as const).forEach(([x, y, r, l]) => {
    const px = w * x, py = h * y, s = m * r;
    c.strokeStyle = g(60, 0.7); c.lineWidth = m * 0.004; c.beginPath(); c.moveTo(px, py + s * 1.2); c.bezierCurveTo(px + s * 0.3, h * 0.8, w * 0.5, h * 0.8, w * 0.5, h * 1.02); c.stroke();
    const q = c.createRadialGradient(px - s * 0.35, py - s * 0.45, 0, px, py, s * 1.3); q.addColorStop(0, g(Math.min(255, l + 95))); q.addColorStop(0.3, g(l + 12)); q.addColorStop(1, g(l * 0.6));
    c.fillStyle = q; c.beginPath(); c.ellipse(px, py, s * 0.88, s * 1.08, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(px - s * 0.1, py + s * 1.2); c.lineTo(px + s * 0.1, py + s * 1.2); c.lineTo(px, py + s * 1.04); c.fill();
  });
}

function yol(c: C, w: number, h: number) {
  const hz = h * 0.48, m = Math.min(w, h), sx = w * 0.56;
  c.fillStyle = lin(c, 0, hz, [0, g(110)], [1, g(225)]); c.fillRect(0, 0, w, h);
  glow(c, sx, hz * 0.84, m * 0.5, 250, 0.8); disc(c, sx, hz * 0.84, m * 0.09, g(254));
  [[0.2, 118, 2.1], [0.12, 84, 3.7]].forEach(([a, l, f]) => { c.fillStyle = g(l); c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= w; x += 4) c.lineTo(x, hz - h * a * (0.5 + 0.3 * Math.sin((x / w) * f * 3) + 0.2 * Math.sin((x / w) * f * 7 + 1))); c.lineTo(w, hz); c.fill(); });
  c.fillStyle = lin(c, hz, h, [0, g(130)], [1, g(70)]); c.fillRect(0, hz, w, h);
  c.fillStyle = g(50); c.beginPath(); c.moveTo(sx - w * 0.012, hz); c.lineTo(sx + w * 0.012, hz); c.lineTo(w * 0.95, h); c.lineTo(w * 0.05, h); c.fill();
  c.fillStyle = g(240); for (let i = 0; i < 7; i++) { const a = (i / 7) ** 2, b = ((i + 0.5) / 7) ** 2, X = (k: number) => sx + (w * 0.5 - sx) * k; c.beginPath(); c.moveTo(X(a) - w * 0.012 * a, hz + (h - hz) * a); c.lineTo(X(a) + w * 0.012 * a, hz + (h - hz) * a); c.lineTo(X(b) + w * 0.012 * b, hz + (h - hz) * b); c.lineTo(X(b) - w * 0.012 * b, hz + (h - hz) * b); c.fill(); }
  for (const [k, s] of [[0.08, 1], [0.2, 0.6], [0.3, 0.38], [0.94, 0.9], [0.82, 0.55]]) { const x = w * k, b = hz + (h - hz) * s * 0.32; c.fillStyle = g(18); c.beginPath(); c.moveTo(x, b - h * 0.36 * s); c.lineTo(x + m * 0.09 * s, b); c.lineTo(x - m * 0.09 * s, b); c.fill(); }
  c.fillStyle = g(8); c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.9); c.quadraticCurveTo(w / 2, h * 0.79, w, h * 0.9); c.lineTo(w, h); c.fill();
  c.beginPath(); c.roundRect(w * 0.5 - m * 0.16, h * 0.03, m * 0.32, m * 0.1, m * 0.03); c.fill(); c.fillStyle = g(150); c.beginPath(); c.roundRect(w * 0.5 - m * 0.145, h * 0.03 + m * 0.013, m * 0.29, m * 0.074, m * 0.022); c.fill();
}

function plak(c: C, w: number, h: number) {
  const m = Math.min(w, h), x = w * 0.43, y = h * 0.52, r = m * 0.37;
  c.fillStyle = lin(c, 0, h, [0, g(150)], [1, g(96)]); c.fillRect(0, 0, w, h);
  c.fillStyle = g(20, 0.4); c.beginPath(); c.roundRect(w * 0.05 + m * 0.02, h * 0.07 + m * 0.03, w * 0.9, h * 0.88, m * 0.05); c.fill();
  c.fillStyle = g(205); c.beginPath(); c.roundRect(w * 0.05, h * 0.07, w * 0.9, h * 0.88, m * 0.05); c.fill();
  disc(c, x, y, r * 1.06, g(120)); disc(c, x, y, r, g(16));
  c.lineWidth = m * 0.0022;
  for (let i = 0; i < 26; i++) { c.strokeStyle = g(i % 5 ? 42 : 66); c.beginPath(); c.arc(x, y, r * (0.4 + i * 0.0225), 0, 7); c.stroke(); }
  for (const a of [-0.75, 2.39]) { c.fillStyle = g(255, 0.17); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.98, a - 0.2, a + 0.2); c.fill(); c.fillStyle = g(255, 0.16); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.98, a - 0.08, a + 0.08); c.fill(); }
  disc(c, x, y, r * 0.35, g(178)); disc(c, x, y, r * 0.27, g(228)); disc(c, x, y, r * 0.035, g(30));
  c.strokeStyle = g(120); c.lineWidth = m * 0.008; for (const q of [-0.13, 0.13]) { c.beginPath(); c.moveTo(x - r * 0.13, y + r * q); c.lineTo(x + r * 0.13, y + r * q); c.stroke(); }
  const ax = x + r * 1.06 + m * 0.13, ay = h * 0.22;
  const arm = (dx: number, l: string) => { c.strokeStyle = l; c.lineCap = c.lineJoin = "round"; c.lineWidth = m * 0.022; c.beginPath(); c.moveTo(ax + dx, ay - m * 0.07 + dx); c.lineTo(ax + dx, ay + m * 0.34 + dx); c.lineTo(x + r * 0.76 + dx, y + r * 0.5 + dx); c.stroke(); };
  arm(m * 0.018, g(20, 0.35)); disc(c, ax, ay, m * 0.075, g(90)); disc(c, ax, ay, m * 0.055, g(170)); arm(0, g(244));
  c.save(); c.translate(x + r * 0.76, y + r * 0.5); c.rotate(0.65); c.fillStyle = g(30); c.fillRect(-m * 0.05, -m * 0.026, m * 0.085, m * 0.052); c.restore();
  for (let i = 0; i < 2; i++) { disc(c, ax - m * 0.055 + i * m * 0.11, h * 0.85, m * 0.034, g(80)); disc(c, ax - m * 0.055 + i * m * 0.11, h * 0.845, m * 0.026, g(238)); }
  glow(c, w * 0.12, h * 0.1, m * 0.6, 255, 0.3);
}

function hediye(c: C, w: number, h: number) {
  const m = Math.min(w, h), f = h * 0.8, cx = w * 0.5;
  c.fillStyle = lin(c, 0, f, [0, g(70)], [1, g(140)]); c.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) disc(c, rnd() * w, rnd() * f * 0.75, m * (0.02 + rnd() * 0.05), g(235, 0.1 + rnd() * 0.16));
  c.fillStyle = lin(c, f, h, [0, g(110)], [1, g(60)]); c.fillRect(0, f, w, h - f);
  c.fillStyle = g(15, 0.4); c.beginPath(); c.ellipse(cx, f + m * 0.03, m * 0.54, m * 0.045, 0, 0, 7); c.fill();
  const box = (x: number, b: number, bw: number, bh: number, l: number, rib: number, dots: boolean) => {
    const q = c.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0); q.addColorStop(0, g(l * 0.72)); q.addColorStop(0.4, g(l)); q.addColorStop(1, g(l * 0.6));
    c.fillStyle = q; c.fillRect(x - bw / 2, b - bh, bw, bh);
    if (dots) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const dx = x - bw / 2 + bw * (0.1 + i * 0.16), dy = b - bh * (0.1 + j * 0.21); if (Math.abs(dx - x) > bw * 0.1) disc(c, dx, dy, m * 0.009, g(rib)); }
    else for (let i = 0; i < 7; i++) if (i !== 3) { c.fillStyle = g(rib, 0.45); c.fillRect(x - bw / 2 + bw * (0.045 + i * 0.145), b - bh, bw * 0.035, bh); }
    c.fillStyle = g(rib); c.fillRect(x - bw * 0.065, b - bh, bw * 0.13, bh);
    c.fillStyle = q; c.fillRect(x - bw * 0.54, b - bh, bw * 1.08, bh * 0.2); c.fillStyle = g(10, 0.3); c.fillRect(x - bw * 0.5, b - bh * 0.8, bw, bh * 0.03);
    c.fillStyle = g(rib); c.fillRect(x - bw * 0.065, b - bh, bw * 0.13, bh * 0.2);
  };
  const bow = (x: number, y: number, s: number, l: number) => { for (const d of [-1, 1]) { c.fillStyle = g(l); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + d * s * 0.5, y - s * 1.2, x + d * s * 1.6, y - s * 0.9, x + d * s * 1.25, y - s * 0.1); c.bezierCurveTo(x + d * s, y + s * 0.2, x + d * s * 0.4, y + s * 0.1, x, y); c.fill(); c.fillStyle = g(l * 0.55); c.beginPath(); c.ellipse(x + d * s * 0.85, y - s * 0.38, s * 0.27, s * 0.17, d * -0.5, 0, 7); c.fill(); } disc(c, x, y - s * 0.12, s * 0.23, g(Math.min(255, l * 1.1))); };
  box(cx - m * 0.13, f, m * 0.5, m * 0.29, 205, 60, false); box(cx + m * 0.3, f, m * 0.27, m * 0.36, 78, 235, true);
  bow(cx + m * 0.3, f - m * 0.36, m * 0.085, 240);
  box(cx - m * 0.16, f - m * 0.29, m * 0.34, m * 0.2, 120, 245, true); bow(cx - m * 0.16, f - m * 0.49, m * 0.12, 250);
  c.lineCap = "round"; c.lineWidth = m * 0.012; for (const [x, y, d] of [[0.13, 0.9, 1], [0.8, 0.93, -1], [0.52, 0.95, 1]]) { c.strokeStyle = g(225); c.beginPath(); c.moveTo(w * x, h * y); c.bezierCurveTo(w * x + m * 0.05, h * y - d * m * 0.05, w * x + m * 0.08, h * y + d * m * 0.05, w * x + m * 0.14, h * y); c.stroke(); }
}

function ates(c: C, w: number, h: number) {
  const m = Math.min(w, h), hz = h * 0.58, cx = w * 0.5, b = h * 0.84;
  c.fillStyle = lin(c, 0, hz, [0, g(22)], [1, g(92)]); c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) disc(c, rnd() * w, rnd() * hz * 0.92, m * (0.0014 + rnd() * 0.0028), g(200 + rnd() * 55));
  c.fillStyle = lin(c, hz, h * 0.68, [0, g(105)], [1, g(52)]); c.fillRect(0, hz, w, h * 0.12);
  for (let i = 0; i < 26; i++) { c.fillStyle = g(190, 0.3); c.fillRect(rnd() * w, hz + rnd() * h * 0.08, w * (0.02 + rnd() * 0.06), m * 0.003); }
  c.fillStyle = lin(c, h * 0.67, h, [0, g(66)], [1, g(28)]); c.beginPath(); c.moveTo(0, h * 0.7); c.quadraticCurveTo(w * 0.5, h * 0.64, w, h * 0.7); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  glow(c, cx, b - m * 0.12, m * 0.62, 235, 0.75);
  c.fillStyle = g(215, 0.45); c.beginPath(); c.ellipse(cx, b + m * 0.015, m * 0.32, m * 0.05, 0, 0, 7); c.fill();
  const flame = (s: number, l: number, d: number) => { c.fillStyle = g(l); c.beginPath(); c.moveTo(cx - s * 0.42, b); c.bezierCurveTo(cx - s * 0.75, b - s * 0.55, cx - s * 0.2 + d, b - s * 0.7, cx - s * 0.16 + d, b - s * 1.15); c.bezierCurveTo(cx + s * 0.08, b - s * 0.98, cx + s * 0.05, b - s * 0.8, cx + s * 0.13, b - s * 0.72); c.bezierCurveTo(cx + s * 0.27, b - s * 0.8, cx + s * 0.24, b - s * 0.95, cx + s * 0.3, b - s); c.bezierCurveTo(cx + s * 0.62, b - s * 0.55, cx + s * 0.6, b - s * 0.2, cx + s * 0.42, b); c.fill(); };
  flame(m * 0.27, 172, 0); flame(m * 0.195, 222, m * 0.012); flame(m * 0.115, 255, m * 0.012);
  c.lineCap = "round"; c.lineWidth = m * 0.036; c.strokeStyle = g(14); c.beginPath(); c.moveTo(cx - m * 0.16, b + m * 0.035); c.lineTo(cx + m * 0.13, b - m * 0.015); c.moveTo(cx + m * 0.16, b + m * 0.035); c.lineTo(cx - m * 0.13, b - m * 0.015); c.stroke();
  for (let i = 0; i < 26; i++) disc(c, cx + (rnd() - 0.5) * m * 0.34, b - m * 0.25 - rnd() * m * 0.42, m * (0.002 + rnd() * 0.004), g(250));
  // ateşe dönük oturan iki kişi
  const sit = (x: number, d: number, s: number) => {
    c.save(); c.translate(x, b + m * 0.05); c.scale(d, 1); c.fillStyle = c.strokeStyle = g(7); c.lineCap = c.lineJoin = "round";
    disc(c, s * 0.12, -s * 1.62, s * 0.29, g(7));
    c.lineWidth = s * 0.5; c.beginPath(); c.moveTo(-s * 0.12, -s * 0.2); c.quadraticCurveTo(-s * 0.26, -s * 0.75, 0, -s * 1.08); c.stroke();
    c.lineWidth = s * 0.29; c.beginPath(); c.moveTo(-s * 0.08, -s * 0.14); c.lineTo(s * 0.72, -s * 0.7); c.lineTo(s * 0.98, 0); c.lineTo(s * 1.2, 0); c.stroke();
    c.lineWidth = s * 0.19; c.beginPath(); c.moveTo(s * 0.05, -s); c.lineTo(s * 0.42, -s * 0.62); c.lineTo(s * 0.8, -s * 0.8); c.stroke();
    c.strokeStyle = g(228, 0.9); c.lineWidth = s * 0.045; c.beginPath(); c.arc(s * 0.12, -s * 1.62, s * 0.28, -1.1, 1); c.stroke();
    c.beginPath(); c.moveTo(s * 0.78, -s * 0.82); c.lineTo(s * 1.1, -s * 0.12); c.stroke(); c.restore();
  };
  const o = Math.min(w * 0.36, m * 0.52); sit(cx - o, 1, m * 0.16); sit(cx + o, -1, m * 0.15);
}

function havai(c: C, w: number, h: number) {
  const m = Math.min(w, h);
  c.fillStyle = lin(c, 0, h, [0, g(16)], [0.75, g(74)], [1, g(40)]); c.fillRect(0, 0, w, h);
  c.lineCap = "round";
  const burst = (x: number, y: number, r: number, n: number, l: number) => {
    glow(c, x, y, r * 1.25, l, 0.4);
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k * 0.14, q = r * (1 - k * 0.3) * (0.92 + rnd() * 0.14), ex = x + Math.cos(a) * q, ey = y + Math.sin(a) * q + q * 0.12;
      c.strokeStyle = g(l, 0.85 - k * 0.12); c.lineWidth = m * 0.0045; c.beginPath(); c.moveTo(x + Math.cos(a) * q * 0.3, y + Math.sin(a) * q * 0.3); c.quadraticCurveTo(x + Math.cos(a) * q * 0.75, y + Math.sin(a) * q * 0.72, ex, ey); c.stroke();
      disc(c, ex, ey, m * 0.0065, g(255));
    }
    disc(c, x, y, r * 0.06, g(255));
  };
  burst(w * 0.36, h * 0.3, m * 0.27, 22, 238); burst(w * 0.75, h * 0.22, m * 0.18, 18, 185); burst(w * 0.72, h * 0.52, m * 0.13, 14, 215); burst(w * 0.12, h * 0.55, m * 0.1, 12, 170);
  c.strokeStyle = g(200, 0.45); c.lineWidth = m * 0.004; c.beginPath(); c.moveTo(w * 0.46, h * 0.82); c.quadraticCurveTo(w * 0.44, h * 0.55, w * 0.37, h * 0.36); c.stroke();
  for (let x = 0; x < w;) { const bw = m * (0.06 + rnd() * 0.08), bh = h * (0.08 + rnd() * 0.12); c.fillStyle = g(24); c.fillRect(x, h * 0.86 - bh, bw + 1, bh + h); for (let i = 0; i < 6; i++) if (rnd() > 0.45) { c.fillStyle = g(225, 0.9); c.fillRect(x + bw * (0.2 + (i % 2) * 0.4), h * 0.86 - bh * (0.85 - Math.floor(i / 2) * 0.27), bw * 0.16, bh * 0.1); } x += bw; }
  const s = m * 0.062;
  [0.14, 0.26, 0.47, 0.58, 0.86].forEach((k, i) => person(c, w * k, h * 1.03, s * (1.2 + (i % 2) * 0.18), (i % 2 ? -1 : 1) * 0.05));
}

function kahve(c: C, w: number, h: number) {
  const m = Math.min(w, h), t = h * 0.7, x = w * 0.45, r = m * 0.2;
  c.fillStyle = lin(c, 0, t, [0, g(200)], [1, g(228)]); c.fillRect(0, 0, w, h);
  // pencereden duvara düşen sabah ışığı
  c.save(); c.translate(w * 0.58, h * 0.06); c.transform(1, 0.12, -0.3, 1, 0, 0); c.fillStyle = g(253); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.fillRect(i * m * 0.24, j * m * 0.26, m * 0.215, m * 0.235); c.restore();
  c.fillStyle = lin(c, t, h, [0, g(172)], [1, g(108)]); c.fillRect(0, t, w, h - t); c.fillStyle = g(245, 0.6); c.fillRect(0, t, w, m * 0.007);
  c.fillStyle = g(60, 0.35); c.beginPath(); c.ellipse(x - m * 0.1, t + m * 0.15, r * 1.9, m * 0.05, 0, 0, 7); c.fill();
  c.fillStyle = g(248); c.beginPath(); c.ellipse(x, t + m * 0.12, r * 1.6, m * 0.055, 0, 0, 7); c.fill(); c.fillStyle = g(205); c.beginPath(); c.ellipse(x, t + m * 0.112, r * 1.05, m * 0.033, 0, 0, 7); c.fill();
  const y = t - m * 0.16;
  c.strokeStyle = g(120); c.lineWidth = m * 0.036; c.beginPath(); c.arc(x + r * 1.02, y + m * 0.1, m * 0.068, -1.5, 1.9); c.stroke();
  const q = c.createLinearGradient(x - r, 0, x + r, 0); q.addColorStop(0, g(70)); q.addColorStop(0.65, g(135)); q.addColorStop(1, g(105));
  c.fillStyle = q; c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r, y + m * 0.22, x - r * 0.6, y + m * 0.275, x - r * 0.4, y + m * 0.275); c.lineTo(x + r * 0.4, y + m * 0.275); c.bezierCurveTo(x + r * 0.6, y + m * 0.275, x + r, y + m * 0.22, x + r, y); c.fill();
  c.fillStyle = g(165); c.beginPath(); c.ellipse(x, y, r, m * 0.043, 0, 0, 7); c.fill(); c.fillStyle = g(26); c.beginPath(); c.ellipse(x, y + m * 0.005, r * 0.88, m * 0.032, 0, 0, 7); c.fill();
  c.lineCap = "round"; for (let i = -1; i < 2; i++) { const sx = x + i * r * 0.42; for (const [l, a] of [[0.032, 0.35], [0.014, 0.75]]) { c.strokeStyle = g(255, a); c.lineWidth = m * l; c.beginPath(); c.moveTo(sx, y - m * 0.05); c.bezierCurveTo(sx + m * 0.06, y - m * 0.14, sx - m * 0.06, y - m * 0.22, sx + m * 0.02, y - m * (0.32 - Math.abs(i) * 0.06)); c.stroke(); } }
  // yanında geceden kalan parti şapkası
  const px = Math.min(w * 0.84, x + m * 0.52), py = t + m * 0.08, s = m * 0.11;
  c.fillStyle = g(60, 0.3); c.beginPath(); c.ellipse(px - s * 0.4, py + s * 0.1, s * 1.5, s * 0.25, 0, 0, 7); c.fill();
  c.save(); c.translate(px, py); c.rotate(-0.1); c.fillStyle = g(60); c.beginPath(); c.moveTo(0, -s * 2.5); c.lineTo(s, 0); c.quadraticCurveTo(0, s * 0.35, -s, 0); c.fill(); c.clip();
  c.strokeStyle = g(235); c.lineWidth = s * 0.22; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-s * 1.3, -s * 2.3 + i * s * 0.6); c.lineTo(s * 1.3, -s * 3 + i * s * 0.6); c.stroke(); } c.restore();
  disc(c, px - s * 0.25, py - s * 2.5, s * 0.27, g(250));
}

function ayakkabi(c: C, w: number, h: number) {
  const m = Math.min(w, h), f = h * 0.62;
  c.fillStyle = lin(c, 0, f, [0, g(96)], [1, g(150)]); c.fillRect(0, 0, w, h);
  // damalı pist
  for (let j = 0; j < 7; j++) { const a = (j / 7) ** 1.7, b = ((j + 1) / 7) ** 1.7, X = (k: number, i: number) => w / 2 + (i - 7) * w * (0.085 + k * 0.16); for (let i = 0; i < 14; i++) { c.fillStyle = g((i + j) % 2 ? 218 : 34); c.beginPath(); c.moveTo(X(a, i), f + (h - f) * a); c.lineTo(X(a, i + 1), f + (h - f) * a); c.lineTo(X(b, i + 1), f + (h - f) * b + 1); c.lineTo(X(b, i), f + (h - f) * b + 1); c.fill(); } }
  glow(c, w * 0.5, 0, m * 0.8, 240, 0.35);
  const shoe = (x: number, y: number, s: number, d: number, l: number, trim: number, leg: number) => {
    c.save(); c.translate(x, y); c.scale(d * s, s);
    c.fillStyle = g(10, 0.45); c.beginPath(); c.ellipse(0.1, 0.05, 1.2, 0.1, 0, 0, 7); c.fill();
    c.fillStyle = g(leg); c.beginPath(); c.moveTo(-0.84, -1.05); c.lineTo(-0.9, -5); c.lineTo(0.12, -5); c.lineTo(-0.06, -1.05); c.fill();
    c.fillStyle = g(240); c.fillRect(-0.76, -1.22, 0.64, 0.26);
    c.fillStyle = g(l); c.beginPath(); c.moveTo(-0.88, -0.2); c.bezierCurveTo(-0.95, -0.6, -0.9, -0.9, -0.82, -1.08); c.quadraticCurveTo(-0.45, -0.96, -0.08, -1.12); c.bezierCurveTo(0.12, -0.75, 0.45, -0.62, 0.8, -0.55); c.bezierCurveTo(1.12, -0.48, 1.2, -0.35, 1.18, -0.2); c.fill();
    c.fillStyle = g(trim); c.beginPath(); c.moveTo(0.74, -0.2); c.bezierCurveTo(0.74, -0.4, 0.85, -0.52, 0.93, -0.52); c.bezierCurveTo(1.14, -0.46, 1.2, -0.35, 1.18, -0.2); c.fill();
    disc(c, -0.52, -0.66, 0.15, g(trim));
    c.strokeStyle = g(trim); c.lineWidth = 0.065; c.lineCap = "round"; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-0.1 + i * 0.16, -0.94 + i * 0.105); c.lineTo(-0.21 + i * 0.16, -0.72 + i * 0.09); c.stroke(); }
    c.fillStyle = g(248); c.beginPath(); c.roundRect(-0.94, -0.24, 2.15, 0.24, 0.1); c.fill(); c.fillStyle = g(trim * 0.6); c.fillRect(-0.9, -0.145, 2.06, 0.035);
    c.restore();
  };
  const s = m * 0.165;
  shoe(w * 0.5 - m * 0.4, f + m * 0.09, s * 0.92, 1, 60, 240, 26); shoe(w * 0.5 + m * 0.44, f + m * 0.1, s * 0.95, -1, 205, 45, 58);
  shoe(w * 0.5 - m * 0.18, f + m * 0.25, s * 1.12, 1, 60, 240, 20); shoe(w * 0.5 + m * 0.28, f + m * 0.27, s * 1.14, -1, 205, 45, 48);
}

const all = { bogaz, pasta, top, kadeh, vapur, eller, masa, kedi, balon, yol, plak, hediye, ates, havai, kahve, ayakkabi };
export function drawScene(s: Scene, w: number, h: number) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  seed = 4271; all[s](c, w, h);
  return cv;
}
