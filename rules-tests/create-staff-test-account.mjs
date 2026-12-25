import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  connectAuthEmulator,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import { writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const projectId = "agnes-mentor-mentee-portal";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: `${projectId}.firebaseapp.com`,
  projectId,
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

async function main() {
  const adminPassword = process.env.TEST_ADMIN_PASSWORD;
  const staffPassword = process.env.TEST_STUDENT_PASSWORD;

  if (!adminPassword || !staffPassword) {
    throw new Error("Required test passwords are missing.");
  }

  await signInWithEmailAndPassword(
    auth,
    process.env.TEST_ADMIN_EMAIL,
    adminPassword
  );

  console.log("Admin login successful.");

  const suffix = randomUUID().slice(0, 8);
  const email = `staff.test.${suffix}@example.com`;
  const staffId = `STAFF-TEST-${suffix}`;

  const account = await httpsCallable(functions, "createAccount")({
    email,
    password: staffPassword,
    name: "Security Test Staff",
    role: "staff",
    departmentId: "BCA",
  });

  await httpsCallable(functions, "addStaff")({
    staffId,
    uid: account.data.uid,
    name: "Security Test Staff",
    email,
    departmentId: "BCA",
    designation: "Lecturer",
  });

  writeFileSync(
    "C:/mentor_mentee_backend/.test-staff-password",
    staffPassword,
    { mode: 0o600 }
  );

  writeFileSync(
    "C:/mentor_mentee_backend/.test-staff-email",
    email,
    { mode: 0o600 }
  );

  console.log("Staff test account created successfully.");
  console.log("Staff ID:", staffId);
  console.log("Staff email:", email);
  console.log("Password saved locally, not displayed.");
}

main().catch((error) => {
  console.error("Staff test account creation failed:", error);
  process.exitCode = 1;
});
