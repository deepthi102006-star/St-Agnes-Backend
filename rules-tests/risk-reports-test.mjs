
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import { readFileSync } from "node:fs";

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

const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = readFileSync(
  "C:/mentor_mentee_backend/.test-admin-password",
  "utf8"
).trim();

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

const generateReports = httpsCallable(
  functions,
  "generateStudentRiskReports"
);

try {
  if (!adminEmail || !studentEmail || !studentPassword) {
    throw new Error("Test credentials are missing.");
  }

  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
  console.log("1. Admin login successful.");

  const response = await generateReports({});

  if (!response.data.success || !Array.isArray(response.data.reports)) {
    throw new Error("Risk reports were not returned correctly.");
  }

  console.log("2. Admin generated risk reports.");
  console.log("Total students:", response.data.totalStudents);
  console.log("Reports returned:", response.data.reports.length);

  await auth.signOut();

  await signInWithEmailAndPassword(auth, studentEmail, studentPassword);
  console.log("3. Student login successful.");

  let studentDenied = false;

  try {
    await generateReports({});
  } catch (error) {
    studentDenied = error.code === "functions/permission-denied";
  }

  if (!studentDenied) {
    throw new Error("Student was incorrectly allowed to generate risk reports.");
  }

  console.log("4. Student access correctly denied.");
  console.log("RISK REPORTS TEST PASSED");

} catch (error) {
  console.error("RISK REPORTS TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
