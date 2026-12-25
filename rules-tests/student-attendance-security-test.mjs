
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
    const email = process.env.TEST_STUDENT_EMAIL;
    const password = process.env.TEST_STUDENT_PASSWORD;

    if (!email || !password) {
      throw new Error("Student test credentials are missing.");
    }

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const studentUid = credential.user.uid;
    console.log("Student login successful.");
    console.log("Current student UID retrieved.");

    const getAttendance = httpsCallable(
      functions,
      "getStudentAttendanceRecords"
    );

    const result = await getAttendance({
      studentId: "BCA-TEST-002",
    });

    if (Array.isArray(result.data.records)) {
      console.log(
        "FAILED: Student accessed another student's attendance."
      );
      process.exitCode = 1;
    } else {
      console.log("Unexpected response:", result.data);
      process.exitCode = 1;
    }
  } catch (error) {
    if (error.code === "functions/permission-denied") {
      console.log(
        "PASSED: Student cannot access another student's attendance."
      );
    } else {
      console.error("Student attendance security test failed:", error.message);
      process.exitCode = 1;
    }
  }
}

runTest();
