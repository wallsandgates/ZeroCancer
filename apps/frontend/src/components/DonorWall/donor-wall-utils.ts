/** ₦2,500,000 → "₦2.5M"; small amounts keep full digits. */
export function compactNaira(amount: number) {
  const value = Number(amount) || 0
  if (value >= 1_000_000_000) return `₦${trim(value / 1_000_000_000)}B`
  if (value >= 1_000_000) return `₦${trim(value / 1_000_000)}M`
  if (value >= 100_000) return `₦${trim(value / 1_000)}K`
  return `₦${value.toLocaleString()}`
}

function trim(value: number) {
  return value.toFixed(value >= 100 ? 0 : 1).replace(/\.0$/, '')
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

/** Colour identity per donor type, used for avatars and type pills. */
export const DONOR_TYPE_STYLE: Record<
  string,
  { avatar: string; pill: string }
> = {
  INDIVIDUAL: { avatar: 'from-pink-500 to-rose-600', pill: 'bg-pink-50 text-pink-700 ring-pink-200' },
  CORPORATE: { avatar: 'from-sky-600 to-blue-800', pill: 'bg-sky-50 text-sky-800 ring-sky-200' },
  CHURCH: { avatar: 'from-violet-500 to-purple-700', pill: 'bg-violet-50 text-violet-700 ring-violet-200' },
  MOSQUE: { avatar: 'from-emerald-500 to-teal-700', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  NGO: { avatar: 'from-amber-500 to-orange-600', pill: 'bg-amber-50 text-amber-800 ring-amber-200' },
  FOUNDATION: { avatar: 'from-fuchsia-500 to-pink-700', pill: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200' },
  GOVERNMENT: { avatar: 'from-slate-600 to-slate-800', pill: 'bg-slate-100 text-slate-700 ring-slate-200' },
  OTHER: { avatar: 'from-cyan-500 to-sky-700', pill: 'bg-cyan-50 text-cyan-800 ring-cyan-200' },
}

export function donorTypeStyle(type?: string | null) {
  return DONOR_TYPE_STYLE[type || 'OTHER'] || DONOR_TYPE_STYLE.OTHER
}
