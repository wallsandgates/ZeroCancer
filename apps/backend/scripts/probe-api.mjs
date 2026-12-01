import fs from "fs";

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

const base = "https://zerocancer.daunderlord.workers.dev/api/v1";

const loginRes = await fetch(`${base}/auth/login?actor=center`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "center2@zerocancer.org",
    password: env.CENTER2_PASSWORD || "TempCenter2026!",
  }),
});
const loginBody = await loginRes.json();
console.log("login", loginRes.status, loginBody?.ok, loginBody?.error || loginBody?.data?.user?.email);

const token = loginBody?.data?.token;
if (!token) process.exit(1);

const patientsRes = await fetch(`${base}/center/patients?page=1&pageSize=20`, {
  headers: { Authorization: `Bearer ${token}` },
});
const patientsBody = await patientsRes.text();
console.log("patients", patientsRes.status, patientsBody.slice(0, 500));

const eligibleRes = await fetch(`${base}/screening-reports/eligible-appointments`, {
  headers: { Authorization: `Bearer ${token}` },
});
const eligibleBody = await eligibleRes.text();
console.log("eligible", eligibleRes.status, eligibleBody.slice(0, 500));

const createRes = await fetch(`${base}/screening-reports`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    patientId: "e7ca9194-6032-4844-b62d-e3ea7135476f",
    reportCategory: "CERVICAL_CANCER",
    reportTestType: "HPV_TESTING",
    reportSubTest: "ONCOPROTEINS",
    resultOutcome: "NEGATIVE",
    title: "Test",
    sampleType: "swab",
    resultText: "Negative",
    interpretation: "ok",
    advise: "repeat",
    remarks: "remarks",
    disclaimer: "disclaimer",
    signedByName: "Dr Test",
  }),
});
const createBody = await createRes.text();
console.log("create", createRes.status, createBody.slice(0, 800));
