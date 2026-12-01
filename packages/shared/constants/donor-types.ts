/** Kinds of donors shown on the homepage donor wall. */
export const DONOR_TYPES = [
  "INDIVIDUAL",
  "CORPORATE",
  "CHURCH",
  "MOSQUE",
  "NGO",
  "FOUNDATION",
  "GOVERNMENT",
  "OTHER",
] as const

export type TDonorType = (typeof DONOR_TYPES)[number]

export const DONOR_TYPE_LABEL: Record<TDonorType, string> = {
  INDIVIDUAL: "Individual",
  CORPORATE: "Company",
  CHURCH: "Church",
  MOSQUE: "Mosque",
  NGO: "NGO",
  FOUNDATION: "Foundation",
  GOVERNMENT: "Government",
  OTHER: "Organisation",
}

export function donorTypeLabel(type?: string | null) {
  return DONOR_TYPE_LABEL[(type as TDonorType) || "OTHER"] || "Organisation"
}
