export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold uppercase tracking-wide ${className}`}>
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" strokeLinejoin="round" />
        <path d="M3 7l9 5 9-5M12 12v10" strokeLinejoin="round" />
      </svg>
      <span>Lucrativa <span className="text-brand-600">3D</span></span>
    </span>
  );
}
