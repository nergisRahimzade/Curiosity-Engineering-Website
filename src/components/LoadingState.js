// W5D4-FE: Grey blocks shown while part of a page loads, as a <Suspense>
// fallback. Screen readers hear the label; the blocks are hidden from them.
//
//   <Suspense fallback={<LoadingState label="Loading tasks…" />}>
//
// rows: how many list rows to draw. className: the space above it.
export default function LoadingState({ label, rows = 3, className = "mt-8" }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <div className="h-5 w-2/3 max-w-md animate-pulse rounded-md bg-line/60 motion-reduce:animate-none" />
        <div className="mt-8 space-y-4">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-md bg-line/40 motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    </div>
  );
}
