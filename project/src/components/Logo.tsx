export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet to-cyan shadow-glow-violet">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="white" strokeWidth="2" />
          <circle cx="12" cy="12" r="2.5" fill="white" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-tight text-white">
          OMNIX
        </span>
      )}
    </div>
  );
}
