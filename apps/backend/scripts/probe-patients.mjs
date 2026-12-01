import fs from "fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs
    .readFileSync(".dev.vars", "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf("=");
      let value = line.slice(i + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return [line.slice(0, i).trim(), value];
    }),
);

const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
);
const centerId = "c2222222-2222-2222-2222-222222222222";

const { data: assignedRows, error: assignedError } = await supabase
  .from("PatientProfile")
  .select("userId, city, state")
  .eq("assignedCenterId", centerId);
console.log("assigned", assignedError?.message || assignedRows?.length);

const assignedIds = (assignedRows || []).map((row) => row.userId);
const { data: users, error: usersError } = await supabase
  .from("User")
  .select("id, fullName, email, phone")
  .in("id", assignedIds);
console.log("users", usersError?.message || users?.length, users);

const patientIds = (users || []).map((u) => u.id);
const { data: waitlists, error: waitlistError } = await supabase
  .from("Waitlist")
  .select("id, status, patientId, screeningTypeId")
  .in("patientId", patientIds)
  .in("status", ["PENDING", "MATCHED"]);
console.log("waitlists", waitlistError?.message || waitlists?.length);

// Try report insert shape
const now = new Date().toISOString();
const row = {
  id: crypto.randomUUID(),
  appointmentId: null,
  centerId,
  patientId: patientIds[0],
  signedByStaffId: null,
  signedByName: "Test Staff",
  reportCategory: "CERVICAL_CANCER",
  reportTestType: "HPV_TESTING",
  reportSubTest: "ONCOPROTEINS",
  resultOutcome: "NEGATIVE",
  title: "Test",
  sampleType: "swab",
  resultText: "Negative",
  interpretation: "ok",
  advise: "repeat",
  conclusion: null,
  remarks: "remarks",
  disclaimer: "disclaimer",
  accessToken: crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, ""),
  accessTokenExpiresAt: new Date(Date.now() + 90 * 864e5).toISOString(),
  createdAt: now,
  updatedAt: now,
};
const { data: created, error: createError } = await supabase
  .from("ScreeningReport")
  .insert(row)
  .select("*")
  .single();
console.log("create report", createError?.message || created?.id);
if (created?.id) {
  await supabase.from("ScreeningReport").delete().eq("id", created.id);
  console.log("cleaned up test report");
}

// Check center exists
const { data: center } = await supabase
  .from("ServiceCenter")
  .select("id, centerName, email")
  .eq("id", centerId)
  .maybeSingle();
console.log("center", center);
