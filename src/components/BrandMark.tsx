// The jb power mark, inline so it follows the theme: body in currentColor, power line in --power.
export default function BrandMark({ className = "mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="31 7 138 185" aria-hidden="true" focusable="false">
      <g transform="translate(-1 4)" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="70" cy="26" r="11" fill="currentColor" stroke="none" />
        <path d="M70 52V150A18 18 0 0 1 52 168" strokeWidth="16" />
        <path d="M130 81.36A40 40 0 1 1 90 81.36" strokeWidth="16" />
        <path className="pw" d="M110 66V110" strokeWidth="14" />
      </g>
    </svg>
  );
}
