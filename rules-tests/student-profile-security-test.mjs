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

const functions = getFunctions(app);
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

async function runTest() {
  try {
    const password = process.env.TEST_STUDENT_PASSWORD;

    if (!password) {
      throw new Error("TEST_STUDENT_PASSWORD is not set.");
    }

    await signInWithEmailAndPassword(
      auth,
      "student.test@example.com",
      password
    );

    console.log("Student login successful.");

    const getStudentRecord = httpsCallable(
      functions,
      "getStudentRecord"
    );

    try {
      await getStudentRecord({
        studentId: "BCA-TEST-002",
      });

      console.log(
        "FAILED: Student accessed another student's profile."
      );
    } catch (error) {
      if (error.code === "functions/permission-denied") {
        console.log(
          "PASSED: Student cannot access another student's profile."
        );
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Student profile security test failed:", error);
  }
}

runTest();
