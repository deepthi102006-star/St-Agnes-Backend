import { initializeApp } from "firebase/app";
import {
  getAuth,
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
    console.log("No user is logged in.");

    const getStudentRecord = httpsCallable(
      functions,
      "getStudentRecord"
    );

    try {
      await getStudentRecord({
        studentId: "BCA-TEST-001",
      });

      console.log(
        "FAILED: Unauthenticated user accessed student records."
      );
    } catch (error) {
      if (error.code === "functions/unauthenticated") {
        console.log(
          "PASSED: Unauthenticated users cannot access student records."
        );
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Unauthenticated security test failed:", error);
  }
}

runTest();