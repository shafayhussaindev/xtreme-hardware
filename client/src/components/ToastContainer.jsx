import { useToast } from '../context/ToastContext.jsx';

// Renders the stack of active toasts in a fixed corner overlay.
const STYLES = {
  success: 'border-green-500/40 bg-green-500/10 text-green-300',
  error: 'border-brand/50 bg-brand/10 text-brand-300',
  info: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
};

const ICONS = { success: '✓', error: '✕', info: 'ℹ' };

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-lg backdrop-blur transition ${
            STYLES[t.type] || STYLES.info
          }`}
        >
          <span className="mt-0.5 font-bold">{ICONS[t.type] || ICONS.info}</span>
          <p className="flex-1 text-sm font-medium text-content">{t.message}</p>
          <button
            onClick={() => dismiss(t.id)}
            className="text-content-muted transition hover:text-content"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
