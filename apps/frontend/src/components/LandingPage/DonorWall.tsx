import { DonorProfileDialog } from '@/components/DonorWall/DonorProfileDialog'
import { DonorWallCard } from '@/components/DonorWall/DonorWallCard'
import { compactNaira } from '@/components/DonorWall/donor-wall-utils'
import { donorWall } from '@/services/providers/donor-wall.provider'
import { DONOR_TYPES, donorTypeLabel } from '@zerocancer/shared'
import type { TDonorWallEntry } from '@zerocancer/shared/types'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, HeartHandshake } from 'lucide-react'
import { useMemo, useState } from 'react'
import CountUp from 'react-countup'
import { useInView } from 'react-intersection-observer'

const INITIAL_VISIBLE = 8

/** Homepage wall of donors and partners who chose to be shown. */
export default function DonorWall() {
  const { data } = useQuery(donorWall())
  const donors = data?.data?.donors || []
  const [filter, setFilter] = useState<string>('ALL')
  const [showAll, setShowAll] = useState(false)
  const [selected, setSelected] = useState<TDonorWallEntry | null>(null)
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.2 })

  const presentTypes = useMemo(
    () => DONOR_TYPES.filter((type) => donors.some((donor) => donor.donorType === type)),
    [donors],
  )
  const filtered = filter === 'ALL' ? donors : donors.filter((d) => d.donorType === filter)
  const visible = showAll ? filtered : filtered.slice(0, INITIAL_VISIBLE)

  const totals = useMemo(
    () => ({
      donated: donors.reduce((sum, d) => sum + d.totalDonated, 0),
      helped: donors.reduce((sum, d) => sum + d.peopleHelped, 0),
    }),
    [donors],
  )

  // Nothing to celebrate yet: keep the homepage clean until donors opt in.
  if (donors.length === 0) return null

  return (
    <section className="relative isolate overflow-hidden bg-[#0b2c5f] text-white">
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 h-96 w-96 rounded-full bg-[#1f5b8c] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 -z-10 h-96 w-96 rounded-full bg-pink-500/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.08)_1px,transparent_0)] [background-size:28px_28px]" />

      <div className="wrapper py-16 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-pink-200 ring-1 ring-white/15">
            <HeartHandshake className="h-4 w-4" />
            Donor wall
          </span>
          <h2 className="mt-4 text-4xl font-bold leading-tight lg:text-5xl">
            The hearts behind every screening
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/75">
            Individuals, companies, churches, mosques and NGOs funding early
            cancer detection for people who could not afford it.
          </p>
        </div>

        <div ref={ref} className="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'donated by our donors', value: totals.donated, money: true },
            { label: 'people helped', value: totals.helped },
            { label: donors.length === 1 ? 'donor & partner' : 'donors & partners', value: donors.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-white/5 px-3 py-4 text-center ring-1 ring-white/10 backdrop-blur sm:px-5">
              <p className="text-2xl font-bold sm:text-3xl">
                {stat.money ? (
                  compactNaira(inView ? stat.value : 0)
                ) : inView ? (
                  <CountUp end={stat.value} duration={2} separator="," />
                ) : (
                  0
                )}
              </p>
              <p className="mt-1 text-xs text-white/65 sm:text-sm">{stat.label}</p>
            </div>
          ))}
        </div>

        {presentTypes.length > 1 ? (
          <div className="mt-10 flex flex-wrap justify-center gap-2">
            {['ALL', ...presentTypes].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setFilter(type)
                  setShowAll(false)
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  filter === type
                    ? 'bg-white text-[#0b2c5f] shadow'
                    : 'bg-white/10 text-white/85 ring-1 ring-white/15 hover:bg-white/20'
                }`}
              >
                {type === 'ALL' ? 'All' : donorTypeLabel(type)}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((donor) => (
            <DonorWallCard key={donor.id} donor={donor} onSelect={setSelected} />
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-4">
          {filtered.length > INITIAL_VISIBLE ? (
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="text-sm font-semibold text-pink-200 underline-offset-4 hover:underline"
            >
              {showAll ? 'Show fewer' : `See all ${filtered.length} donors`}
            </button>
          ) : null}
          <Link
            to="/sign-up/donor"
            className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-6 py-3 font-semibold text-white shadow-lg shadow-pink-900/30 transition hover:bg-pink-500"
          >
            Join them as a donor
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="text-xs text-white/55">
            Already a donor? Choose to appear here from your dashboard.
          </p>
        </div>
      </div>

      <DonorProfileDialog donor={selected} onClose={() => setSelected(null)} />
    </section>
  )
}
