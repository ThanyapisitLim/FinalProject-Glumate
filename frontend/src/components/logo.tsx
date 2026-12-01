/** Glumate app icon — drop with a curled baby, on a white rounded tile (handoff §5 App Icon). */
export function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Glumate">
      <rect x="1" y="1" width="98" height="98" rx="22" fill="#fff" stroke="#F3E3EA" strokeWidth="2" />
      <path
        d="M50 12C50 12 22 44 22 62C22 78 34.5 90 50 90C65.5 90 78 78 78 62C78 44 50 12 50 12Z"
        fill="#F48FB1"
      />
      <circle cx="45" cy="58" r="7" fill="#fff" />
      <path
        d="M41 72a13 13 0 1 0 16-15"
        stroke="#fff"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
