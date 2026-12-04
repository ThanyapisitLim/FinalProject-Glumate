/** LINE's brand green, only as a small mark: white text on it fails contrast, so buttons stay ours. */
export function LineMark({ className = "size-7 rounded-lg text-[11px]" }: { className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center bg-[#06C755] font-black text-white ${className}`}
      aria-hidden="true"
    >
      LINE
    </span>
  );
}
