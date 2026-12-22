// W5D4-FE: The dashed "nothing here yet" box. Show it only after a read that
// worked: a failed read must reach an error state, never look empty.
//
//   <EmptyState title="No projects yet" action={<Button …>Join</Button>}>
//     Why it's empty, or what to do next.
//   </EmptyState>
export default function EmptyState({ title, titleAs: Title = "h2", action, className = "", children }) {
  return (
    <div className={`rounded-lg border border-dashed border-line px-6 py-12 text-center ${className}`}>
      <Title className="text-lg font-semibold tracking-tight">{title}</Title>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{children}</p>
      {/* empty:hidden because an action can turn out to be nothing, like OfficerAction. */}
      {action && <div className="mt-6 empty:hidden">{action}</div>}
    </div>
  );
}
