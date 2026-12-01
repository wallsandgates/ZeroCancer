import { z } from "zod";
import { DONOR_TYPES } from "../constants/donor-types";

/** What a donor can say about themselves on the homepage donor wall. */
export const updateDonorWallProfileSchema = z.object({
  showOnWall: z.boolean(),
  publicName: z.string().trim().min(2).max(80).optional().or(z.literal("")),
  donorType: z.enum(DONOR_TYPES).optional(),
  publicBio: z.string().trim().max(400).optional().or(z.literal("")),
  publicLocation: z.string().trim().max(80).optional().or(z.literal("")),
  publicWebsite: z
    .string()
    .trim()
    .max(200)
    .url()
    .refine((value) => value.startsWith("https://") || value.startsWith("http://"), {
      message: "Website must start with http:// or https://",
    })
    .optional()
    .or(z.literal("")),
  /** New logo/photo as a data URL; omit to keep the current one. */
  logoBase64: z.string().max(4_000_000).optional(),
  removeLogo: z.boolean().optional(),
});

export type TUpdateDonorWallProfile = z.infer<typeof updateDonorWallProfileSchema>;
