import { DonorWallCard } from '@/components/DonorWall/DonorWallCard'
import { Button } from '@/components/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shared/ui/card'
import { Input } from '@/components/shared/ui/input'
import { Label } from '@/components/shared/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shared/ui/select'
import { Textarea } from '@/components/shared/ui/textarea'
import {
  myDonorWallProfile,
  useUpdateMyDonorWallProfile,
} from '@/services/providers/donor-wall.provider'
import { DONOR_TYPES, donorTypeLabel, type TDonorType } from '@zerocancer/shared'
import { useQuery } from '@tanstack/react-query'
import { Eye, EyeOff, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

const BIO_LIMIT = 400
const LOGO_MAX_BYTES = 2 * 1024 * 1024

type Draft = {
  showOnWall: boolean
  publicName: string
  donorType: TDonorType
  publicBio: string
  publicLocation: string
  publicWebsite: string
}

/** Donor dashboard: choose whether and how you appear on the homepage donor wall. */
export function DonorWallSettingsPage() {
  const { data, isLoading } = useQuery(myDonorWallProfile())
  const save = useUpdateMyDonorWallProfile()
  const profile = data?.data
  const fileInput = useRef<HTMLInputElement>(null)

  const [draft, setDraft] = useState<Draft>({
    showOnWall: false,
    publicName: '',
    donorType: 'INDIVIDUAL',
    publicBio: '',
    publicLocation: '',
    publicWebsite: '',
  })
  const [logoBase64, setLogoBase64] = useState<string | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)

  useEffect(() => {
    if (!profile) return
    setDraft({
      showOnWall: profile.showOnWall,
      publicName: profile.publicName || profile.preview.name,
      donorType: (profile.donorType as TDonorType) || 'INDIVIDUAL',
      publicBio: profile.publicBio || '',
      publicLocation: profile.publicLocation || '',
      publicWebsite: profile.publicWebsite || '',
    })
  }, [profile])

  const update = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }))

  const onPickLogo = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file (PNG, JPG or SVG)')
      return
    }
    if (file.size > LOGO_MAX_BYTES) {
      toast.error('Logo must be 2 MB or smaller')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setLogoBase64(String(reader.result))
      setRemoveLogo(false)
    }
    reader.readAsDataURL(file)
  }

  const onSave = () => {
    save.mutate(
      {
        ...draft,
        logoBase64: logoBase64 || undefined,
        removeLogo: removeLogo || undefined,
      },
      {
        onSuccess: () => {
          setLogoBase64(null)
          setRemoveLogo(false)
          toast.success(
            draft.showOnWall
              ? 'Saved — you now appear on the homepage donor wall'
              : 'Saved — you are hidden from the donor wall',
          )
        },
        onError: (error: any) =>
          toast.error(error?.response?.data?.error?.issues?.[0]?.message || error?.response?.data?.error || 'Could not save'),
      },
    )
  }

  if (isLoading || !profile) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  const currentLogo = removeLogo ? null : logoBase64 || profile.publicLogoUrl
  const preview = {
    ...profile.preview,
    name: draft.publicName.trim() || profile.preview.name,
    donorType: draft.donorType,
    bio: draft.publicBio.trim() || null,
    location: draft.publicLocation.trim() || null,
    website: draft.publicWebsite.trim() || null,
    logoUrl: currentLogo,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Donor wall</h1>
        <p className="text-muted-foreground">
          Choose whether to appear on the ZeroCancer homepage, and what people
          see when they open your profile. Your totals update automatically
          from your campaigns.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Your public profile</CardTitle>
            <CardDescription>Nothing is shown publicly until you switch this on.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <button
              type="button"
              role="switch"
              aria-checked={draft.showOnWall}
              onClick={() => update({ showOnWall: !draft.showOnWall })}
              className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${
                draft.showOnWall ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-3">
                {draft.showOnWall ? (
                  <Eye className="h-5 w-5 text-emerald-700" />
                ) : (
                  <EyeOff className="h-5 w-5 text-slate-500" />
                )}
                <span>
                  <span className="block font-semibold">
                    {draft.showOnWall ? 'Visible on the donor wall' : 'Hidden from the donor wall'}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {draft.showOnWall
                      ? 'Anyone visiting the homepage can see your card and profile.'
                      : 'Switch on to celebrate your support publicly.'}
                  </span>
                </span>
              </span>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  draft.showOnWall ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                    draft.showOnWall ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="publicName">Name to display</Label>
                <Input
                  id="publicName"
                  value={draft.publicName}
                  maxLength={80}
                  onChange={(e) => update({ publicName: e.target.value })}
                  placeholder="e.g. Grace Foundation"
                />
              </div>
              <div className="space-y-1.5">
                <Label>You are a</Label>
                <Select
                  value={draft.donorType}
                  onValueChange={(value) => update({ donorType: value as TDonorType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DONOR_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {donorTypeLabel(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="publicLocation">Location</Label>
                <Input
                  id="publicLocation"
                  value={draft.publicLocation}
                  maxLength={80}
                  onChange={(e) => update({ publicLocation: e.target.value })}
                  placeholder="e.g. Ikeja, Lagos"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="publicWebsite">Website (optional)</Label>
                <Input
                  id="publicWebsite"
                  value={draft.publicWebsite}
                  maxLength={200}
                  onChange={(e) => update({ publicWebsite: e.target.value })}
                  placeholder="https://"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="publicBio">About you</Label>
                <span className="text-xs text-muted-foreground">
                  {draft.publicBio.length}/{BIO_LIMIT}
                </span>
              </div>
              <Textarea
                id="publicBio"
                rows={4}
                maxLength={BIO_LIMIT}
                value={draft.publicBio}
                onChange={(e) => update({ publicBio: e.target.value })}
                placeholder="Why you support early cancer screening, who you are, what you hope to achieve."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Logo or photo</Label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onPickLogo(e.target.files?.[0])}
                />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                  <ImagePlus className="mr-2 h-4 w-4" />
                  {currentLogo ? 'Replace image' : 'Upload image'}
                </Button>
                {currentLogo ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setLogoBase64(null)
                      setRemoveLogo(true)
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                ) : null}
                <span className="text-xs text-muted-foreground">PNG, JPG or SVG, up to 2 MB</span>
              </div>
            </div>

            <div className="flex justify-end border-t pt-4">
              <Button onClick={onSave} disabled={save.isPending}>
                {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-muted-foreground">Preview on the homepage</p>
          <div className="rounded-3xl bg-[#0b2c5f] p-4">
            <DonorWallCard donor={preview} />
          </div>
          <p className="text-xs text-muted-foreground">
            People helped and amounts come from your funded campaigns and cannot
            be edited.
          </p>
        </div>
      </div>
    </div>
  )
}
