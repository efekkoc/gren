import type { Look, Tone } from "@/lib/grain";
import type { Scene } from "@/lib/scenes";
/** Hazır basılmış film karesi (brand/pics.mjs). Sayfada çizilmez, ekrana yaklaşınca iner. */
export const pic = (scene: Scene, tone: Tone, look: Look, tag?: "genis" | "dik") => `/pic/${[scene, tone, look, tag].filter(Boolean).join("-")}.webp`;
export default function Pic({ scene, tone, look, tag, label = "" }: { scene: Scene; tone: Tone; look: Look; tag?: "genis" | "dik"; label?: string }) {
  return <img className="pic-i" src={pic(scene, tone, look, tag)} alt={label} loading="lazy" decoding="async" />;
}
