/**
 * Populate Lagos Test Screening Center with demo patients, waitlists, and appointments.
 * Usage: node scripts/seed-lagos-test-center.mjs
 */
import fs from "fs";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

function loadDevVars() {
  const env = {};
  for (const line of fs.readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i === -1) continue;
    let value = line.slice(i + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[line.slice(0, i).trim()] = value;
  }
  return env;
}

const env = loadDevVars();
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PASSWORD = "ZeroCancer2026!";

const PATIENTS = [
  { email: "ada.okonkwo.lagos@zerocancer.org", fullName: "Ada Okonkwo", gender: "FEMALE", city: "Ikeja", phone: "+2348011001001", dob: "1988-03-12" },
  { email: "funke.adebayo.lagos@zerocancer.org", fullName: "Funke Adebayo", gender: "FEMALE", city: "Surulere", phone: "+2348011001002", dob: "1992-07-21" },
  { email: "chioma.eze.lagos@zerocancer.org", fullName: "Chioma Eze", gender: "FEMALE", city: "Alimosho", phone: "+2348011001003", dob: "1985-11-04" },
  { email: "tunde.balogun.lagos@zerocancer.org", fullName: "Tunde Balogun", gender: "MALE", city: "Ikeja", phone: "+2348011001004", dob: "1979-01-18" },
  { email: "zainab.lawal.lagos@zerocancer.org", fullName: "Zainab Lawal", gender: "FEMALE", city: "Eti-Osa", phone: "+2348011001005", dob: "1996-05-30" },
  { email: "nkechi.okafor.lagos@zerocancer.org", fullName: "Nkechi Okafor", gender: "FEMALE", city: "Ikeja", phone: "+2348011001006", dob: "1990-09-14" },
  { email: "ibrahim.sule.lagos@zerocancer.org", fullName: "Ibrahim Sule", gender: "MALE", city: "Mushin", phone: "+2348011001007", dob: "1983-02-08" },
  { email: "yetunde.fola.lagos@zerocancer.org", fullName: "Yetunde Fola", gender: "FEMALE", city: "Shomolu", phone: "+2348011001008", dob: "1994-12-02" },
];

function pickType(types, terms) {
  return (
    types.find((t) =>
      terms.some((term) => String(t.name || "").toLowerCase().includes(term)),
    ) || types[0]
  );
}

function throwIfError(error, label) {
  if (error) throw new Error(`${label}: ${error.message}`);
}

const hash = await bcrypt.hash(PASSWORD, 10);

const { data: center, error: centerError } = await supabase
  .from("ServiceCenter")
  .select("id, centerName, email")
  .or('email.eq.lagos.test.center@zerocancer.org,centerName.ilike.%Lagos Test%')
  .limit(1)
  .maybeSingle();
throwIfError(centerError, "center");
if (!center) throw new Error("Lagos Test Screening Center not found");

const { data: screeningTypes, error: typeError } = await supabase
  .from("ScreeningType")
  .select("id, name");
throwIfError(typeError, "screeningTypes");
const cervical = pickType(screeningTypes, ["cervical"]);
const breast = pickType(screeningTypes, ["breast"]);
const prostate = pickType(screeningTypes, ["prostate"]);

const created = [];
for (const [index, row] of PATIENTS.entries()) {
  let { data: user } = await supabase
    .from("User")
    .select("id")
    .ilike("email", row.email)
    .maybeSingle();

  if (!user) {
    const inserted = await supabase
      .from("User")
      .insert({
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        passwordHash: hash,
      })
      .select("id")
      .single();
    throwIfError(inserted.error, `create user ${row.email}`);
    user = inserted.data;
  }

  const { data: profile } = await supabase
    .from("PatientProfile")
    .select("id")
    .eq("userId", user.id)
    .maybeSingle();

  if (!profile) {
    const inserted = await supabase.from("PatientProfile").insert({
      userId: user.id,
      gender: row.gender,
      dateOfBirth: new Date(row.dob).toISOString(),
      city: row.city,
      state: "Lagos State",
      assignedCenterId: center.id,
      onboardedByCenterId: center.id,
      emailVerified: new Date().toISOString(),
    });
    throwIfError(inserted.error, `create profile ${row.email}`);
  } else {
    const updated = await supabase
      .from("PatientProfile")
      .update({
        assignedCenterId: center.id,
        onboardedByCenterId: center.id,
        city: row.city,
        state: "Lagos State",
      })
      .eq("userId", user.id);
    throwIfError(updated.error, `update profile ${row.email}`);
  }

  const screening =
    row.gender === "MALE" ? prostate || cervical : index % 2 === 0 ? cervical : breast;
  const { data: waitlist } = await supabase
    .from("Waitlist")
    .select("id")
    .eq("patientId", user.id)
    .eq("screeningTypeId", screening.id)
    .eq("status", "PENDING")
    .maybeSingle();
  if (!waitlist) {
    const inserted = await supabase.from("Waitlist").insert({
      patientId: user.id,
      screeningTypeId: screening.id,
      status: "PENDING",
      enrolledByCenterId: center.id,
    });
    throwIfError(inserted.error, `waitlist ${row.email}`);
  }

  created.push({ email: row.email, name: row.fullName, screening: screening.name });
}

const { data: first } = await supabase.from("User").select("id").eq("email", PATIENTS[0].email).maybeSingle();
const { data: second } = await supabase.from("User").select("id").eq("email", PATIENTS[1].email).maybeSingle();
const { data: third } = await supabase.from("User").select("id").eq("email", PATIENTS[3].email).maybeSingle();

const appointments = [
  { patientId: first.id, screeningTypeId: cervical.id, status: "SCHEDULED", when: new Date(Date.now() + 3 * 86400000).toISOString() },
  { patientId: second.id, screeningTypeId: breast.id, status: "COMPLETED", when: new Date(Date.now() - 10 * 86400000).toISOString() },
  { patientId: third.id, screeningTypeId: prostate.id, status: "IN_PROGRESS", when: new Date(Date.now() + 3600000).toISOString() },
];

for (const appt of appointments) {
  const { data: existingAppt } = await supabase
    .from("Appointment")
    .select("id")
    .eq("patientId", appt.patientId)
    .eq("centerId", center.id)
    .eq("screeningTypeId", appt.screeningTypeId)
    .maybeSingle();
  if (!existingAppt) {
    const inserted = await supabase.from("Appointment").insert({
      patientId: appt.patientId,
      centerId: center.id,
      screeningTypeId: appt.screeningTypeId,
      appointmentDateTime: appt.when,
      status: appt.status,
      checkInCode: `LT${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    });
    throwIfError(inserted.error, "appointment");
  }
}

const { data: existingPatient } = await supabase
  .from("User")
  .select("id")
  .eq("email", "test.patient.lagos@zerocancer.org")
  .maybeSingle();

if (existingPatient && cervical) {
  const { data: pending } = await supabase
    .from("CenterEnrollmentRequest")
    .select("id")
    .eq("patientId", existingPatient.id)
    .eq("centerId", center.id)
    .eq("screeningTypeId", cervical.id)
    .eq("status", "PENDING")
    .maybeSingle();
  if (!pending) {
    const request = await supabase
      .from("CenterEnrollmentRequest")
      .insert({
        patientId: existingPatient.id,
        centerId: center.id,
        screeningTypeId: cervical.id,
        status: "PENDING",
        message: "Demo enrollment request from Lagos Test Screening Center",
      })
      .select("id")
      .single();
    throwIfError(request.error, "enrollment request");
    const notification = await supabase
      .from("Notification")
      .insert({
        type: "CENTER_ENROLLMENT_REQUEST",
        title: "Center enrollment request",
        message:
          "Lagos Test Screening Center has requested to enroll you for Cervical Cancer Screening. Review this in your patient portal.",
        data: JSON.stringify({
          requestId: request.data.id,
          centerId: center.id,
          screeningTypeId: cervical.id,
        }),
      })
      .select("id")
      .single();
    throwIfError(notification.error, "notification");
    const recipient = await supabase.from("NotificationRecipient").insert({
      notificationId: notification.data.id,
      userId: existingPatient.id,
    });
    throwIfError(recipient.error, "notification recipient");
  }
}

console.log(
  JSON.stringify(
    {
      center,
      patients: created,
      loginPassword: PASSWORD,
      existingPatientDemo: existingPatient
        ? "test.patient.lagos@zerocancer.org has a pending enrollment request"
        : null,
    },
    null,
    2,
  ),
);
