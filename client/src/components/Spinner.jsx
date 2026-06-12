// A centred loading spinner used for async page/data loads.
export default function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-content-muted">
      <span
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-line border-t-brand"
        aria-hidden="true"
      />
      <span className="text-sm">{label}</span>
    </div>
  );
}
