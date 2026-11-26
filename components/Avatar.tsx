// Neutral placeholder portrait for the ID card, used until content.photo is set in lib/content.ts.

export function Avatar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 250" role="img" aria-label="Portrait placeholder">
      <rect width="200" height="250" fill="#1c1d24" />
      <circle cx="100" cy="105" r="48" fill="#3b3f4d" />
      <path d="M22 250 C 28 190 60 168 100 168 C 140 168 172 190 178 250 Z" fill="#3b3f4d" />
      <text x="100" y="236" textAnchor="middle" fontSize="18" fontFamily="sans-serif" fill="#9aa3b5">RB</text>
    </svg>
  )
}
