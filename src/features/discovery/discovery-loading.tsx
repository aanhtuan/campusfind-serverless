export default function Loading() {
  return (
    <div className="page-width py-10 sm:py-12" role="status" aria-label="Đang tải bảng tin" aria-busy="true">
      <span className="sr-only">Đang tải bảng tin…</span>
      <div aria-hidden="true" className="animate-pulse">
        <div className="mb-8 space-y-3"><div className="h-10 w-3/4 max-w-96 rounded-lg bg-muted" /><div className="h-5 w-full max-w-96 rounded bg-muted" /></div>
        <div className="mb-8 space-y-4 rounded-xl border border-border bg-card p-6"><div className="h-4 w-48 rounded bg-muted" /><div className="h-11 rounded-lg bg-muted" /><div className="h-6 w-48 rounded bg-muted" /></div>
        <div className="mb-5 h-12 border-b border-border bg-muted/50" />
        <div className="discovery-feed">
          {[1, 2, 3, 4].map(i => <div key={i} className="space-y-3 rounded-xl border border-border bg-card p-6"><div className="h-5 w-40 rounded bg-muted" /><div className="h-6 w-3/4 rounded bg-muted" /><div className="h-4 w-1/2 rounded bg-muted" /></div>)}
        </div>
      </div>
    </div>
  );
}
