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

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;
const staffEmail = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-email", "utf8"
).trim();
const staffPassword = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-password", "utf8"
).trim();

async function login(email, password) {
  await auth.signOut();
  await signInWithEmailAndPassword(auth, email, password);
}

async function expectDenied(label, action) {
  try {
    await action();
    throw new Error(`FAILED: ${label} was allowed.`);
  } catch (error) {
    if (error.message.startsWith("FAILED:")) throw error;
    if (error.code !== "functions/permission-denied") throw error;
    console.log(`PASSED: ${label} was denied.`);
  }
}

try {
  await login(studentEmail, studentPassword);
  console.log("Student login successful.");

  await expectDenied(
    "Student assigning a mentor",
    () => httpsCallable(functions, "assignMentor")({
      mentorStaffId: "STAFF-TEST-fa111fe3",
      studentId: "BCA-TEST-001",
    })
  );

  await expectDenied(
    "Student removing a mentor assignment",
    () => httpsCallable(functions, "removeMentorAssignment")({
      assignmentId: "test-assignment-id",
    })
  );

  await login(staffEmail, staffPassword);
  console.log("Staff login successful.");

  await expectDenied(
    "Staff assigning a mentor",
    () => httpsCallable(functions, "assignMentor")({
      mentorStaffId: "STAFF-TEST-fa111fe3",
      studentId: "BCA-TEST-001",
    })
  );

  await expectDenied(
    "Staff removing a mentor assignment",
    () => httpsCallable(functions, "removeMentorAssignment")({
      assignmentId: "test-assignment-id",
    })
  );

  console.log("MENTOR SECURITY TEST PASSED");
} catch (error) {
  console.error("MENTOR SECURITY TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
