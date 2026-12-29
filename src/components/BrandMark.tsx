interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        {/* Play-style faceted prism triangle */}
        <path d="M5 4.2C4.4 4.8 4 5.8 4 7.1V28.9C4 30.2 4.4 31.2 5 31.8L5.3 32L18.4 18.9V18V17.1L5.3 4L5 4.2Z" fill="#0EA5E9" />
        <path d="M22.7 23.2L18.4 18.9V18V17.1L22.7 12.8L23 13L28.1 15.9C29.6 16.7 29.6 18.1 28.1 19L23 22.9L22.7 23.2Z" fill="#F59E0B" />
        <path d="M23 22.9L18.4 18L5 31.8C5.5 32.3 6.3 32.4 7.3 31.8L23 22.9Z" fill="#EF4444" />
        <path d="M23 13L7.3 4.2C6.3 3.6 5.5 3.7 5 4.2L18.4 18L23 13Z" fill="#10B981" />
      </svg>
      <span className={`font-extrabold tracking-tight text-slate-900 ${compact ? 'text-base' : 'text-xl'}`}>
        أب بلاي
      </span>
    </span>
  );
}
