import Can from "./Can";
import { FILMS, LOOKS, type Look } from "@/lib/grain";
import type { Words } from "@/lib/i18n";
export default function FilmPicker({ t, look, onPick }: { t: Words; look: Look; onPick: (l: Look) => void }) {
  return (
    <fieldset className="picker">
      <legend className="sr">{t.room.film}</legend>
      {LOOKS.map((l) => (
        <label key={l}>
          <input type="radio" name="look" checked={look === l} onChange={() => onPick(l)} />
          <Can color={FILMS[l].can} /><span>{t.looks[l]}</span>
        </label>
      ))}
    </fieldset>
  );
}
