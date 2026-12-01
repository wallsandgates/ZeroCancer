import { zValidator } from "@hono/zod-validator";
import { updateDonorWallProfileSchema } from "@zerocancer/shared";
import type {
  TDonorWallEntry,
  TErrorResponse,
} from "@zerocancer/shared/types";
import { Hono } from "hono";
import { env } from "hono/adapter";
import { uploadBase64ImageToCloudinary } from "../lib/cloudinary-signed-upload";
import { getSupabaseClient, type SupabaseClient } from "../lib/supabase";
import { TEnvs, THonoApp } from "../lib/types";
import { authMiddleware } from "../middleware/auth.middleware";

/**
 * Homepage donor wall. Donors appear only after opting in from their
 * dashboard, and only with the name, logo and summary they chose.
 */
export const donorWallApp = new Hono<THonoApp>();

const PROFILE_COLUMNS =
  'id, userId, organizationName, showOnWall, publicName, donorType, publicBio, publicLogoUrl, publicLocation, publicWebsite, user:User!DonorProfile_userId_fkey(fullName, createdAt)';

type DonorProfileRow = {
  id: string;
  userId: string;
  organizationName: string | null;
  showOnWall: boolean;
  publicName: string | null;
  donorType: string | null;
  publicBio: string | null;
  publicLogoUrl: string | null;
  publicLocation: string | null;
  publicWebsite: string | null;
  user: { fullName: string | null; createdAt: string } | null;
};

/** Builds wall entries with totals from each donor's funded campaigns. */
async function buildEntries(
  supabase: SupabaseClient,
  profiles: DonorProfileRow[]
): Promise<TDonorWallEntry[]> {
  if (!profiles.length) return [];
  const userIds = profiles.map((profile) => profile.userId);

  const { data: campaigns, error } = await supabase
    .from("DonationCampaign")
    .select("id, donorId, totalAmount, targetStates")
    .in("donorId", userIds)
    .neq("status", "DELETED");
  if (error) throw error;
  const fundedCampaigns = (campaigns || []).filter(
    (campaign: { totalAmount: number }) => Number(campaign.totalAmount) > 0
  );
  const campaignIds = fundedCampaigns.map((campaign: { id: string }) => campaign.id);

  const [{ data: allocations, error: allocationError }, { data: links, error: linkError }] =
    await Promise.all([
      campaignIds.length
        ? supabase
            .from("DonationAllocation")
            .select("campaignId, patientId, appointment:Appointment(status)")
            .in("campaignId", campaignIds)
        : Promise.resolve({ data: [], error: null }),
      campaignIds.length
        ? supabase
            .from("_DonationCampaignScreeningTypes")
            .select("A, screeningType:ScreeningType!B(name)")
            .in("A", campaignIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (allocationError) throw allocationError;
  if (linkError) throw linkError;

  return profiles.map((profile) => {
    const own = fundedCampaigns.filter(
      (campaign: { donorId: string }) => campaign.donorId === profile.userId
    );
    const ownIds = new Set(own.map((campaign: { id: string }) => campaign.id));
    const ownAllocations = (allocations || []).filter((allocation: any) =>
      ownIds.has(allocation.campaignId)
    );
    const serviceCounts = new Map<string, number>();
    for (const link of links || []) {
      const name = (link as any).screeningType?.name;
      if (name && ownIds.has((link as any).A)) {
        serviceCounts.set(name, (serviceCounts.get(name) || 0) + 1);
      }
    }
    const regions = new Set<string>();
    for (const campaign of own as any[]) {
      const states = Array.isArray(campaign.targetStates)
        ? campaign.targetStates
        : (() => {
            try {
              return JSON.parse(campaign.targetStates || "[]");
            } catch {
              return [];
            }
          })();
      for (const state of states) if (state) regions.add(String(state));
    }

    return {
      id: profile.id,
      name:
        profile.publicName?.trim() ||
        profile.organizationName?.trim() ||
        profile.user?.fullName ||
        "ZeroCancer donor",
      donorType: profile.donorType || "INDIVIDUAL",
      bio: profile.publicBio || null,
      logoUrl: profile.publicLogoUrl || null,
      location: profile.publicLocation || null,
      website: profile.publicWebsite || null,
      memberSince: profile.user?.createdAt || new Date().toISOString(),
      totalDonated: own.reduce(
        (sum: number, campaign: { totalAmount: number }) =>
          sum + (Number(campaign.totalAmount) || 0),
        0
      ),
      peopleHelped: new Set(ownAllocations.map((allocation: any) => allocation.patientId)).size,
      screeningsCompleted: ownAllocations.filter(
        (allocation: any) => allocation.appointment?.status === "COMPLETED"
      ).length,
      campaignsFunded: own.length,
      supportedServices: [...serviceCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name]) => name),
      regions: [...regions].sort(),
    };
  });
}

// GET /api/v1/donor-wall — public list of donors who opted in
donorWallApp.get("/", async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data, error } = await supabase
      .from("DonorProfile")
      .select(PROFILE_COLUMNS)
      .eq("showOnWall", true);
    if (error) throw error;
    const donors = await buildEntries(supabase, (data || []) as any);
    donors.sort((a, b) => b.totalDonated - a.totalDonated || a.name.localeCompare(b.name));
    return c.json({ ok: true, data: { donors } });
  } catch (error) {
    console.error("Donor wall list error:", error);
    return c.json<TErrorResponse>({ ok: false, error: "Failed to load donors" }, 500);
  }
});

// GET /api/v1/donor-wall/me — the signed-in donor's wall settings
donorWallApp.get("/me", authMiddleware(["donor"]), async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data: profile, error } = await supabase
      .from("DonorProfile")
      .select(PROFILE_COLUMNS)
      .eq("userId", c.get("jwtPayload").id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) {
      return c.json<TErrorResponse>({ ok: false, error: "Donor profile not found" }, 404);
    }
    const [preview] = await buildEntries(supabase, [profile as any]);
    const row = profile as unknown as DonorProfileRow;
    return c.json({
      ok: true,
      data: {
        showOnWall: Boolean(row.showOnWall),
        publicName: row.publicName,
        donorType: row.donorType,
        publicBio: row.publicBio,
        publicLogoUrl: row.publicLogoUrl,
        publicLocation: row.publicLocation,
        publicWebsite: row.publicWebsite,
        preview,
      },
    });
  } catch (error) {
    console.error("Donor wall settings error:", error);
    return c.json<TErrorResponse>({ ok: false, error: "Failed to load your donor wall profile" }, 500);
  }
});

// PUT /api/v1/donor-wall/me — opt in/out and edit the public summary
donorWallApp.put(
  "/me",
  authMiddleware(["donor"]),
  zValidator("json", updateDonorWallProfileSchema, (result, c) => {
    if (!result.success) {
      return c.json<TErrorResponse>({ ok: false, error: result.error }, 400);
    }
  }),
  async (c) => {
    try {
      const body = c.req.valid("json");
      const userId = c.get("jwtPayload").id;
      const updates: Record<string, unknown> = {
        showOnWall: body.showOnWall,
        publicName: body.publicName || null,
        donorType: body.donorType || null,
        publicBio: body.publicBio || null,
        publicLocation: body.publicLocation || null,
        publicWebsite: body.publicWebsite || null,
      };

      if (body.removeLogo) updates.publicLogoUrl = null;
      if (body.logoBase64) {
        const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
          env<TEnvs>(c);
        const uploaded = await uploadBase64ImageToCloudinary({
          cloudName: CLOUDINARY_CLOUD_NAME,
          apiKey: CLOUDINARY_API_KEY,
          apiSecret: CLOUDINARY_API_SECRET,
          fileBase64: body.logoBase64,
          folder: "donor-logos",
          publicId: `donor-logos/${userId}-${Date.now()}`,
        });
        updates.publicLogoUrl = uploaded.secure_url;
      }

      const { error } = await getSupabaseClient(c)
        .from("DonorProfile")
        .update(updates)
        .eq("userId", userId);
      if (error) throw error;
      return c.json({ ok: true, data: { saved: true } });
    } catch (error) {
      console.error("Donor wall update error:", error);
      return c.json<TErrorResponse>(
        { ok: false, error: "Could not save your donor wall profile" },
        500
      );
    }
  }
);

// GET /api/v1/donor-wall/:id — one donor's public profile (opted-in only)
donorWallApp.get("/:id", async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const { data: profile, error } = await supabase
      .from("DonorProfile")
      .select(PROFILE_COLUMNS)
      .eq("id", c.req.param("id"))
      .eq("showOnWall", true)
      .maybeSingle();
    if (error) throw error;
    if (!profile) {
      return c.json<TErrorResponse>({ ok: false, error: "Donor not found" }, 404);
    }
    const [donor] = await buildEntries(supabase, [profile as any]);
    return c.json({ ok: true, data: { donor } });
  } catch (error) {
    console.error("Donor wall profile error:", error);
    return c.json<TErrorResponse>({ ok: false, error: "Failed to load donor" }, 500);
  }
});
