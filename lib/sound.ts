// Deklanşör ve geri sayım sesi: dosya yok, gürültüden üretiliyor.
let ac: AudioContext | undefined;
function tick(at: number, freq: number, vol: number, len: number) {
  const c = ac!, n = Math.ceil(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 1.1; g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + at);
}
const ready = () => { ac ??= new AudioContext(); void ac.resume(); };
/** Tek, kısa klik. */
export function shutter() {
  try { ready(); tick(0, 2600, 0.5, 0.022); tick(0.016, 1100, 0.42, 0.04); } catch {}
}
/** Geri sayım sesi; son saniyelerde tizleşir. */
export function beep(last: boolean) {
  try { ready(); tick(0, last ? 2400 : 1500, 0.35, 0.04); } catch {}
}
