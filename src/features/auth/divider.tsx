export function OrDivider({ label = "o con email" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
      <span aria-hidden className="h-px flex-1 bg-border-subtle" />
      {label}
      <span aria-hidden className="h-px flex-1 bg-border-subtle" />
    </div>
  );
}
