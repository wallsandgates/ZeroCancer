import { donorTypeStyle, initials } from './donor-wall-utils'

/** Donor logo, or initials on the donor type's colour when there is none. */
export function DonorAvatar({
  name,
  logoUrl,
  donorType,
  size = 'md',
}: {
  name: string
  logoUrl?: string | null
  donorType?: string | null
  size?: 'md' | 'lg'
}) {
  const box = size === 'lg' ? 'h-24 w-24 rounded-3xl text-3xl' : 'h-14 w-14 rounded-2xl text-lg'
  if (logoUrl) {
    return (
      <div className={`${box} shrink-0 overflow-hidden bg-white p-1.5 shadow-sm ring-1 ring-slate-200`}>
        <img src={logoUrl} alt={`${name} logo`} className="h-full w-full rounded-[inherit] object-contain" />
      </div>
    )
  }
  return (
    <div
      className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br font-bold text-white shadow-sm ${donorTypeStyle(donorType).avatar}`}
      aria-hidden
    >
      {initials(name)}
    </div>
  )
}
