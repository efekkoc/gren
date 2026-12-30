/** Bütün sayfayı aydınlatan flaş. x ve y, ışığın çıktığı yer. */
export function flash(x: number, y: number) {
  const d = document.createElement("div"); d.className = "flash"; d.style.setProperty("--x", `${x}px`); d.style.setProperty("--y", `${y}px`);
  d.addEventListener("animationend", () => d.remove()); setTimeout(() => d.remove(), 900); document.body.append(d);
}
