// W5D4-FE: Shown while part of a page loads, as a <Suspense> fallback. Since 2026-12-31 it's one of Coby's loading
// sketches instead of grey blocks. It stays empty for the first 0.4 seconds (`loading-sketch` in globals.css), so
// quick pages don't flash a sketch. Screen readers hear the label.
//
//   <Suspense fallback={<LoadingState label="Loading tasks…" />}>
//
// className: the space above it.
import LoadingSketch from "@/components/LoadingSketch";

export default function LoadingState({ label, className = "mt-8" }) {
  return (
    <div className={`loading-sketch h-[50vh] min-h-60 ${className}`}>
      <LoadingSketch label={label} />
    </div>
  );
}
