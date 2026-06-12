// Simple placeholder red logo — an "X" mark plus the wordmark.
export default function Logo({ className = '' }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <svg
        viewBox="0 0 32 32"
        className="h-8 w-8 shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" className="fill-brand" />
        <path
          d="M8 7h5l3 5 3-5h5l-5.5 9L24 25h-5l-3-5-3 5H8l5.5-9z"
          fill="white"
        />
      </svg>
      <span className="text-lg font-extrabold tracking-tight">
        Xtreme<span className="text-brand">Hardware</span>
      </span>
    </span>
  );
}
