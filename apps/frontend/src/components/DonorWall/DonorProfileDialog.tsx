import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/shared/ui/dialog'
import { donorTypeLabel } from '@zerocancer/shared'
import type { TDonorWallEntry } from '@zerocancer/shared/types'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Globe, MapPin, X } from 'lucide-react'
import { DonorAvatar } from './DonorAvatar'
import { compactNaira, donorTypeStyle } from './donor-wall-utils'

/** Public profile of a donor on the wall: who they are and what they have funded. */
export function DonorProfileDialog({
  donor,
  onClose,
}: {
  donor: TDonorWallEntry | null
  onClose: () => void
}) {
  return (
    <Dialog open={Boolean(donor)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] gap-0 overflow-y-auto rounded-3xl border-0 p-0 sm:max-w-2xl"
      >
        {donor ? <DonorProfile donor={donor} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function DonorProfile({ donor }: { donor: TDonorWallEntry }) {
  const since = new Date(donor.memberSince).getFullYear()
  const stats = [
    { label: 'Donated', value: compactNaira(donor.totalDonated), tone: 'text-primary' },
    { label: 'People helped', value: donor.peopleHelped.toLocaleString(), tone: 'text-pink-600' },
    { label: 'Screenings completed', value: donor.screeningsCompleted.toLocaleString(), tone: 'text-emerald-600' },
    { label: 'Campaigns funded', value: donor.campaignsFunded.toLocaleString(), tone: 'text-slate-900' },
  ]

  return (
    <div>
      <div className="relative h-32 overflow-hidden rounded-t-3xl bg-gradient-to-br from-[#0b2c5f] via-[#1f5b8c] to-[#c2457f]">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute bottom-0 left-1/3 h-24 w-24 rounded-full bg-pink-300/30 blur-2xl" />
        <DialogClose className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white backdrop-blur transition hover:bg-white/25">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>
      </div>

      <div className="px-6 pb-6 sm:px-8">
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
          <DonorAvatar name={donor.name} logoUrl={donor.logoUrl} donorType={donor.donorType} size="lg" />
          <span
            className={`mb-1 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${donorTypeStyle(donor.donorType).pill}`}
          >
            {donorTypeLabel(donor.donorType)}
          </span>
        </div>

        <DialogTitle className="mt-4 text-2xl font-bold leading-tight text-slate-900">
          {donor.name}
        </DialogTitle>
        <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
          {donor.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {donor.location}
            </span>
          ) : null}
          <span>Supporting screening since {since}</span>
        </DialogDescription>

        {donor.bio ? (
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{donor.bio}</p>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
              <p className={`text-xl font-bold ${stat.tone}`}>{stat.value}</p>
              <p className="text-xs text-slate-500">{stat.label}</p>
            </div>
          ))}
        </div>

        {donor.supportedServices.length > 0 ? (
          <ChipGroup title="Funds" items={donor.supportedServices} />
        ) : null}
        {donor.regions.length > 0 ? (
          <ChipGroup title="Reaching people in" items={donor.regions} />
        ) : null}

        <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          {donor.website ? (
            <a
              href={donor.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <Globe className="h-4 w-4" />
              {donor.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          ) : (
            <span />
          )}
          <Link
            to="/sign-up/donor"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700"
          >
            Become a donor too
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}

function ChipGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="rounded-full bg-primary/5 px-3 py-1 text-sm text-primary ring-1 ring-primary/15">
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
