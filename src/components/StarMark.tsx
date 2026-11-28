// 8-pointed star (Rub el Hizb) — the site's single geometric motif, used as
// the logo mark and as a section divider. Colour comes from `color` (currentColor).
export default function StarMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
      <rect x="30" y="30" width="40" height="40" />
      <rect x="30" y="30" width="40" height="40" transform="rotate(45 50 50)" />
    </svg>
  );
}
