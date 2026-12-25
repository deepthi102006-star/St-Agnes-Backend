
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
import { readFileSync } from "node:fs";

const app = initializeApp({
  projectId: "agnes-mentor-mentee-portal",
  apiKey: "fake-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

async function runTest() {
  try {
    const staffEmail = readFileSync(
      "C:/mentor_mentee_backend/.test-staff-email",
      "utf8"
    ).trim();

    const staffPassword = readFileSync(
      "C:/mentor_mentee_backend/.test-staff-password",
      "utf8"
    ).trim();

    await signInWithEmailAndPassword(auth, staffEmail, staffPassword);
    console.log("Staff login successful.");

    const markAttendance = httpsCallable(functions, "markAttendance");

    try {
      await markAttendance({
        studentId: "BCA-TEST-001",
        uid: "O9nd32mwA5fo1jOL404oE6KJjxwA",
        departmentId: "BCA",
        semester: 4,
        subjectId: "STAFF-SECURITY-TEST",
        date: "2026-12-25",
        status: "present",
      });

      console.log("FAILED: Staff was allowed to mark attendance.");
      process.exitCode = 1;
    } catch (error) {
      if (error.code === "functions/permission-denied") {
        console.log("PASSED: Staff cannot access admin-only attendance.");
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Staff attendance security test failed:", error.message);
    process.exitCode = 1;
  }
}

runTest();
