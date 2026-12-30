// Açılıştaki 3B parti kamerası. Model dosyası yok: gövde, mercek, flaş ve etiket burada kurulur.
// Çizim yalnızca bir şey kıpırdarken sürer; durunca pil harcamaz.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BOX, drawLogo } from "./logo";

const YELLOW = "#f2bd3f", INK = "#1d1d1f", CORAL = "#ec6a2c";
const FONT = "-apple-system, system-ui, sans-serif";
// Sayfadan ayrı kolda (worker) belge yoktur; tuval oradan da buradan da kurulabilir.
const board = (w: number, h: number) => { if (typeof document === "undefined") return new OffscreenCanvas(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctx = (c: HTMLCanvasElement | OffscreenCanvas) => c.getContext("2d") as CanvasRenderingContext2D;
function paint(w: number, h: number, f: (c: CanvasRenderingContext2D) => void, color = true) {
  const cv = board(w, h); f(ctx(cv));
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Plastiğin ince pürüzü */
const rough = (size: number, a: number) => { const t = paint(size, size, (c) => { const im = c.createImageData(size, size); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 128 + (Math.random() - 0.5) * a; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; };

/** Stüdyo ışıkları: plastikteki ve camdaki uzun yansımalar buradan gelir. */
function studio(gl: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), box = (x: number, y: number, z: number, w: number, h: number, power: number, tint = "#ffffff") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new THREE.Color("#3b3a3d");
  box(0, 7, 2, 9, 4, 9); box(-7, 2, 4, 2.2, 7, 7, "#fff1de"); box(7, 1.5, 3, 1.4, 7, 8, "#e6efff"); box(0, 1, -8, 12, 3, 2.5, "#ffd9b8"); box(3, 4, 8, 3, 1.6, 5); box(0, -6, 0, 14, 14, 0.35, "#ffe8cf");
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.02).texture; p.dispose();
  return t;
}

export type Cam = { fire(): void; count(n: number): void; look(x: number, y: number): void; scroll(p: number): void; feed(on: boolean): void; spin(dx: number, dy: number): void; drop(): void; size(w: number, h: number, dpr: number): void; show(on: boolean): void; end(): void };

export type CamOpt = { left: number; still: boolean; word: string; paint?: readonly [string, string]; w: number; h: number; dpr: number };
export async function makeCam(cv: HTMLCanvasElement | OffscreenCanvas, opt: CamOpt): Promise<Cam> {
  const gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  scene.environment = studio(gl);
  const key = new THREE.DirectionalLight("#fff4e4", 1.5); key.position.set(-3, 5, 6); scene.add(key);
  const rig = new THREE.Group(), body = new THREE.Group(); rig.add(body); scene.add(rig);
  const [YEL, INKY] = opt.paint ?? [YELLOW, INK]; // kartonun ve yazının rengi; ruloda partinin rengi
  const grain = rough(256, 90);
  const mat = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, bumpMap: grain, bumpScale: 0.35, ...o });
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, to: THREE.Object3D = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); to.add(o); return o; };
  const rod = (r: number, r2: number, h: number, seg = 96) => { const g = new THREE.CylinderGeometry(r, r2, h, seg); g.rotateX(Math.PI / 2); return g; };

  const black = mat("#19191b", { clearcoat: 0.35, clearcoatRoughness: 0.35 }), soft = mat("#101011", { roughness: 0.7 }), chrome = new THREE.MeshPhysicalMaterial({ color: "#d9d9de", metalness: 1, roughness: 0.17 }), coral = mat(CORAL, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });

  // Gövde ve üstüne sarılı karton etiket
  add(new RoundedBoxGeometry(3.5, 2.06, 0.98, 8, 0.24), black);
  const stripes = (c: CanvasRenderingContext2D) => { c.fillStyle = "#ec6f33"; c.fillRect(0, 548, 1764, 40); c.fillStyle = "#c04460"; c.fillRect(0, 588, 1764, 40); c.fillStyle = "#43306e"; c.fillRect(0, 628, 1764, 72); };
  const front = paint(1764, 700, (c) => {
    c.fillStyle = YEL; c.fillRect(0, 0, 1764, 700);
    stripes(c);
    drawLogo(c, 392, 210, 480 * (BOX.word[3] / BOX.word[2]), INKY);
    c.fillStyle = INKY; c.font = `650 42px ${FONT}`; c.fillText(opt.word, 156, 470, 540);
    c.textAlign = "right"; c.font = `700 74px ${FONT}`; c.fillText("35", 1650, 300); c.font = `600 34px ${FONT}`; c.fillText("mm", 1650, 342);
    for (let i = 0; i < 9; i++) if ((i * 7 + 3) % 5 > 1) c.fillRect(1500 + i * 17, 420, 11, 74);
  });
  const back = paint(1764, 700, (c) => { c.fillStyle = YEL; c.fillRect(0, 0, 1764, 700); stripes(c); drawLogo(c, 882, 170, 760 * (BOX.word[3] / BOX.word[2]), INKY); });
  const card = (map?: THREE.Texture) => mat(map ? "#ffffff" : YEL, { map, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, bumpScale: 0.2 });
  const edge = card(), side = card(paint(64, 700, (c) => { c.fillStyle = YEL; c.fillRect(0, 0, 64, 700); stripes(c); }));
  add(new RoundedBoxGeometry(3.53, 1.4, 1.02, 8, 0.23), [side, side, edge, edge, card(front), card(back)], 0, -0.2, 0);

  // Üst kat: deklanşör, sayaç, sarma tekeri
  add(new RoundedBoxGeometry(2.1, 0.22, 0.72, 6, 0.1), black, 0.42, 1.08, 0);
  const collar = add(new THREE.CylinderGeometry(0.3, 0.32, 0.07, 64), chrome, -1.18, 1.04, 0.04), knob = add(new THREE.CylinderGeometry(0.235, 0.245, 0.17, 64), coral, -1.18, 1.13, 0.04);
  collar.receiveShadow = true;
  const teeth = new THREE.Shape(), N = 40;
  for (let i = 0; i <= N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, r = i % 2 ? 0.4 : 0.365; teeth[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const gear = new THREE.ExtrudeGeometry(teeth, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); gear.rotateX(Math.PI / 2);
  const wheel = add(gear, soft, 1.27, 1.02, -0.27);
  let left = opt.left;
  const dialCv = board(128, 128);
  const dialTex = new THREE.CanvasTexture(dialCv); dialTex.colorSpace = THREE.SRGBColorSpace;
  const dial = () => { const c = ctx(dialCv); c.fillStyle = "#f7f4ea"; c.fillRect(0, 0, 128, 128); c.fillStyle = INK; c.font = `700 ${left > 99 ? 58 : 84}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(left), 64, 70); dialTex.needsUpdate = true; };
  dial();
  const plate = add(new THREE.CircleGeometry(0.17, 48), new THREE.MeshPhysicalMaterial({ map: dialTex, roughness: 0.4, clearcoat: 1 }), 0.02, 1.197, 0.06); plate.rotation.x = -Math.PI / 2;
  add(new THREE.TorusGeometry(0.18, 0.022, 12, 64), chrome, 0.02, 1.197, 0.06).rotation.x = Math.PI / 2;

  // Mercek: iç içe halkalar, koyu cam ve kaplama yansıması
  const lens = new THREE.Group(); lens.position.set(0.42, -0.08, 0.49); body.add(lens);
  add(rod(0.72, 0.76, 0.16), black, 0, 0, 0.06, lens); add(new THREE.TorusGeometry(0.7, 0.026, 16, 128), chrome, 0, 0, 0.14, lens);
  add(rod(0.57, 0.62, 0.2), black, 0, 0, 0.2, lens);
  const ring = paint(1024, 1024, (c) => {
    c.fillStyle = "#121213"; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.fillStyle = "#e9e7e1"; c.font = `600 50px ${FONT}`; c.textAlign = "center";
    const s = "GREN PARTY LENS  32 mm  1:9.5"; [...s].forEach((x, i) => { c.save(); c.rotate((i - (s.length - 1) / 2) * 0.105); c.fillText(x, 0, -408); c.restore(); });
    c.fillStyle = CORAL; c.beginPath(); c.arc(0, 432, 17, 0, 7); c.fill();
  });
  add(new THREE.RingGeometry(0.36, 0.565, 128), mat("#ffffff", { map: ring, bumpScale: 0.1, clearcoat: 0.6 }), 0, 0, 0.302, lens);
  for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.355 - i * 0.045, 0.014, 10, 96), soft, 0, 0, 0.29 - i * 0.035, lens);
  add(new THREE.CircleGeometry(0.36, 96), new THREE.MeshBasicMaterial({ color: "#050507" }), 0, 0, 0.1, lens);
  const iris = add(new THREE.RingGeometry(0.085, 0.2, 7), mat("#26262b", { metalness: 0.6 }), 0, 0, 0.115, lens);
  const dome = new THREE.SphereGeometry(0.52, 64, 32, 0, Math.PI * 2, 0, 0.75); dome.rotateX(Math.PI / 2);
  add(dome, new THREE.MeshPhysicalMaterial({ color: "#20123c", metalness: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [240, 520], transparent: true, opacity: 0.52, envMapIntensity: 1.5 }), 0, 0, -0.1, lens);

  // Flaş ve vizör
  add(new RoundedBoxGeometry(0.98, 0.52, 0.14, 6, 0.09), black, -1.05, 0.68, 0.47);
  const ribs = paint(256, 128, (c) => { for (let x = 0; x < 256; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, "#333"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "#333"); c.fillStyle = g; c.fillRect(x, 0, 8, 128); } }, false);
  const bulb = new THREE.MeshPhysicalMaterial({ color: "#e9ecef", roughness: 0.18, metalness: 0.35, bumpMap: ribs, bumpScale: 3, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#fff6e2", emissiveIntensity: 0 });
  add(new RoundedBoxGeometry(0.82, 0.37, 0.06, 6, 0.05), bulb, -1.05, 0.68, 0.53);
  add(new RoundedBoxGeometry(0.56, 0.34, 0.1, 6, 0.07), black, 0.42, 0.81, 0.47);
  add(new RoundedBoxGeometry(0.4, 0.2, 0.04, 4, 0.03), new THREE.MeshPhysicalMaterial({ color: "#0c1420", roughness: 0.04, clearcoat: 1, iridescence: 0.7, iridescenceIOR: 1.6, envMapIntensity: 1.6 }), 0.42, 0.81, 0.51);
  const lamp = new THREE.MeshStandardMaterial({ color: CORAL, emissive: CORAL, emissiveIntensity: 1.4 }); add(new THREE.SphereGeometry(0.035, 16, 12), lamp, 1.32, 0.78, 0.48);

  // Bilek ipi
  const cord = new THREE.CatmullRomCurve3([[1.72, 0.5, 0], [2.02, 0.44, 0.1], [2.24, -0.1, 0.22], [2.2, -0.86, 0.26], [1.98, -1.3, 0.2], [1.86, -0.92, 0.04], [2.02, -0.16, -0.06], [1.94, 0.36, -0.04], [1.72, 0.5, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const braid = paint(64, 64, (c) => { c.fillStyle = "#888"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#fff"; c.lineWidth = 12; for (let i = -64; i < 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.stroke(); } }, false); braid.wrapS = braid.wrapT = THREE.RepeatWrapping; braid.repeat.set(46, 2);
  add(new THREE.TubeGeometry(cord, 160, 0.042, 12), new THREE.MeshStandardMaterial({ color: CORAL, roughness: 0.85, bumpMap: braid, bumpScale: 2 }));
  add(new RoundedBoxGeometry(0.16, 0.2, 0.2, 4, 0.05), black, 1.74, 0.5, 0);

  // Yer gölgesi
  const shade = paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(0.45, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.7), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.62; scene.add(floor);
  const burst = new THREE.PointLight("#fff2d8", 0, 14, 1.4); burst.position.set(-1.05, 0.7, 1.6); rig.add(burst);

  // --- hareket ---
  const REST = 7; // bu kadar saniye dokunulmazsa çizim durur, ilk harekette sürer
  let born = 0; // ilk göründüğü an
  const rest = { x: 0.13, y: -0.36 };
  let ry = rest.y, rx = rest.x, vy = 0, vx = 0, ax = 0, ay = 0, down = 0, held = false, shot = -9, wound = 0, windTo = 0, prog = 0, raf = 0, on = false, last = 0, calm = 0;
  let feeding = false, spun = 0, hush = 0; // film çıkarken teker döner, kamera öne bakar, gölge silinir
  let turns = 0; // sürükleyince en yakın tam tura oturur
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  function frame(ms: number) {
    raf = 0; const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016), t = ms / 1000; last = ms;
    if (!held) {
      ry += vy * dt; rx += vx * dt; vy *= Math.exp(-dt * 2.6); vx *= Math.exp(-dt * 5);
      if (Math.abs(vy) < 2.2) { if (Math.abs(vy) > 0.02) turns = Math.round((ry - rest.y) / (Math.PI * 2)); const k = 1 - Math.exp(-dt * 3.2); ry = lerp(ry, rest.y + turns * Math.PI * 2 + ax * 0.34 + prog * 0.9, k); }
      rx = lerp(rx, rest.x + ay * 0.2 + prog * 0.35, 1 - Math.exp(-dt * 3.4));
    }
    const age = t - shot, press = age < 0.09 ? age / 0.09 : Math.max(0, 1 - (age - 0.09) / 0.2);
    down = opt.still ? 0 : press; knob.position.y = 1.13 - down * 0.075;
    const f = age < 0 || age > 0.5 ? 0 : age < 0.05 ? 0 : Math.exp(-(age - 0.05) * 11); bulb.emissiveIntensity = f * 14; burst.intensity = f * 60;
    iris.scale.setScalar(1 - (age < 0.18 ? Math.sin((age / 0.18) * Math.PI) * 0.75 : 0)); iris.rotation.z = age < 0.18 ? age * 6 : 0;
    if (age > 0.35 && wound < windTo) { wound = Math.min(windTo, wound + dt * 3.4); if (wound === windTo) dial(); }
    if (feeding) { calm = 0; spun += dt * 5; } hush = lerp(hush, feeding ? 1 : hush, 1 - Math.exp(-dt * 4));
    wheel.rotation.y = -wound - spun; lamp.emissiveIntensity = feeding ? 1.4 + Math.sin(t * 9) * 1.2 : left ? 1.4 : 0.1;
    const kick = opt.still || age > 0.45 || age < 0 ? 0 : Math.sin((age / 0.45) * Math.PI) * Math.exp(-age * 5);
    // Karşılama turu: hazır resmin durduğu pozdan, resim kalktıktan sonra yavaşça başlar ve aynı poza döner.
    const q = opt.still || !born ? 0 : Math.max(0, Math.min(1, (t - born - 0.35) / 1.9)), tour = q * q * q * (q * (q * 6 - 15) + 10) * Math.PI * 2;
    rig.rotation.set(rx - kick * 0.16, ry + tour, kick * 0.02); const bob = opt.still || !born ? 0 : Math.sin((t - born) * 1.1) * 0.035 * Math.max(0, Math.min(1, (REST - calm) / 2)); rig.position.set(feeding && !opt.still ? Math.sin(t * 47) * 0.005 : 0, bob * (1 - hush) + kick * 0.07, -kick * 0.3);
    floor.scale.setScalar(1 - bob * 0.8); (floor.material as THREE.MeshBasicMaterial).opacity = (0.9 - prog * 0.5) * (1 - hush);
    gl.render(scene, eye);
    calm += dt; if (on && calm < (opt.still ? 0.7 : REST)) raf = requestAnimationFrame(frame); else last = 0;
  }
  const wake = () => { calm = 0; if (on && !raf) raf = requestAnimationFrame(frame); };
  const size = (w: number, h: number, dpr: number) => {
    if (!w || !h) return;
    gl.setPixelRatio(Math.min(dpr, 1.75)); gl.setSize(w, h, false); eye.aspect = w / h;
    // Kamera hem dar telefonda hem geniş ekranda kenara değmeden sığar.
    const v = Math.tan((eye.fov * Math.PI) / 360); eye.position.set(0, 0.35, Math.max(1.9 / v, 2.5 / (v * eye.aspect))); eye.lookAt(0, -0.12, 0); eye.updateProjectionMatrix(); wake();
  };
  size(opt.w, opt.h, opt.dpr);
  await gl.compileAsync(scene, eye); // malzemeler hazır olmadan ilk kare çizilmez
  frame(performance.now()); // görünmeden önce ilk kare hazır olsun
  return {
    fire() { if (!left) return; shot = performance.now() / 1000; left--; windTo += Math.PI * 0.9; wake(); },
    count(n) { left = n; dial(); wake(); },
    feed(v) { feeding = v; if (v) { rest.x = 0.04; rest.y = 0; ax = ay = 0; held = false; } wake(); },
    look(x, y) { if (hush) return; ax = x; ay = y; wake(); },
    scroll(p) { prog = p; wake(); },
    spin(dx, dy) { if (hush) return; held = true; ry += dx * 0.009; rx = Math.max(-0.7, Math.min(0.9, rx + dy * 0.006)); vy = lerp(vy, dx * 0.55, 0.5); wake(); },
    drop() { held = false; turns = Math.round((ry - rest.y) / (Math.PI * 2)); wake(); },
    size, show(v) { on = v; if (v) { born ||= performance.now() / 1000; wake(); } else { cancelAnimationFrame(raf); raf = 0; last = 0; } },
    end() { on = false; cancelAnimationFrame(raf); scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); }); scene.environment?.dispose(); gl.dispose(); },
  };
}
