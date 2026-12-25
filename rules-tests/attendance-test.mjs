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

async function runAttendanceTest() {
  try {
    const password = process.env.TEST_ADMIN_PASSWORD;

    if (!password) {
      throw new Error("TEST_ADMIN_PASSWORD is not set.");
    }

    await signInWithEmailAndPassword(
      auth,
      "admin.test@example.com",
      password
    );

    console.log("Admin login successful.");

    const getAttendance = httpsCallable(
      functions,
      "getStudentAttendanceRecords"
    );

    const records = await getAttendance({
      studentId: "BCA-TEST-001",
    });

    console.log("Student attendance records:", records.data);

    const getSummary = httpsCallable(
      functions,
      "getStudentAttendanceSummary"
    );

    const summary = await getSummary({
      studentId: "BCA-TEST-001",
    });

    console.log("Attendance summary:", summary.data);
  } catch (error) {
    console.error("Attendance summary test failed:", error);
  }
}

await runAttendanceTest();
