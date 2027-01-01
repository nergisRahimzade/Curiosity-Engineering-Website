// A page's name in the same hand-drawn letters as Home's title, but smaller (Coby, 2026-12-31).
// Only the letters A to Z and spaces. The server sends a flat version; DrawnCanvas draws over it.
import DrawnCanvas from "@/components/DrawnCanvas";
import { spell } from "@/lib/opening/page-title";

export default function PageTitle({ children: text }) {
  const { w, g } = spell(text);
  const d = g.flat().map((points) => `M${points.map(([x, y]) => `${Math.round(x * 100)} ${Math.round(y * 100 + 100)}`).join("L")}Z`);
  return (
    <h1>
      <span className="sr-only">{text}</span>
      <DrawnCanvas
        text={text}
        className="page-title relative mx-auto block"
        style={{ aspectRatio: w, width: `min(100%, ${(w * 3.5).toFixed(2)}rem)` }}
      >
        <svg viewBox={`0 0 ${Math.round(w * 100)} 100`} className="absolute inset-0 size-full overflow-visible fill-accent">
          <path d={d.join("")} />
        </svg>
      </DrawnCanvas>
    </h1>
  );
}
