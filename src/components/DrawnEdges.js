// The filter that gives the navbar links their unsteady, hand-drawn edges. Not a plan task; Coby asked for it on
// 2026-12-23. It draws nothing itself: the `drawn` and `drawn-edges` classes in globals.css point to it.
export default function DrawnEdges() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <filter id="drawn-edges" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
