import { BOX, wordSvg } from "@/lib/logo";
export default function Logo({ label }: { label?: string }) {
  return <svg className="wordmark" viewBox={BOX.word.join(" ")} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={{ __html: wordSvg("currentColor") }} />;
}
