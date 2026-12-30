export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span
      title="Pre-loaded sample/demo entry — not a real live email or application"
      className={`inline-flex shrink-0 items-center rounded border border-dashed border-amber-500/50 bg-amber-500/12 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 ${className}`}
    >
      DEMO
    </span>
  );
}
