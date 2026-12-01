import { donorTypeLabel } from '@zerocancer/shared'
import type { TDonorWallEntry } from '@zerocancer/shared/types'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { DonorAvatar } from './DonorAvatar'
import { compactNaira, donorTypeStyle } from './donor-wall-utils'

export function DonorWallCard({
  donor,
  onSelect,
}: {
  donor: TDonorWallEntry
  onSelect?: (donor: TDonorWallEntry) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(donor)}
      className="group relative flex h-full w-full flex-col rounded-3xl bg-white p-5 text-left text-slate-900 shadow-sm ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-pink-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
    >
      <div className="flex items-start justify-between gap-3">
        <DonorAvatar name={donor.name} logoUrl={donor.logoUrl} donorType={donor.donorType} />
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${donorTypeStyle(donor.donorType).pill}`}
        >
          {donorTypeLabel(donor.donorType)}
        </span>
      </div>

      <p className="mt-4 line-clamp-2 text-lg font-semibold leading-snug">{donor.name}</p>
      {donor.location ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5" />
          {donor.location}
        </p>
      ) : null}
      {donor.bio ? (
        <p className="mt-3 line-clamp-2 text-sm text-slate-600">{donor.bio}</p>
      ) : null}

      <div className="mt-auto grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xl font-bold text-primary">{compactNaira(donor.totalDonated)}</p>
          <p className="text-xs text-slate-500">donated</p>
        </div>
        <div>
          <p className="text-xl font-bold text-pink-600">{donor.peopleHelped.toLocaleString()}</p>
          <p className="text-xs text-slate-500">
            {donor.peopleHelped === 1 ? 'person helped' : 'people helped'}
          </p>
        </div>
      </div>

      <ArrowUpRight className="absolute right-5 top-[4.75rem] h-4 w-4 text-pink-500 opacity-0 transition group-hover:opacity-100" />
    </button>
  )
}
