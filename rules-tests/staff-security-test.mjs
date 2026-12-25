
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

async function runStaffSecurityTest() {
  try {
    const password = process.env.TEST_STAFF_PASSWORD;

    if (!password) {
      throw new Error("TEST_STAFF_PASSWORD is not set.");
    }

    await signInWithEmailAndPassword(
      auth,
      process.env.TEST_STAFF_EMAIL,
      password
    );

    console.log("Staff login successful.");

    const listStudents = httpsCallable(
      functions,
      "listStudents"
    );

    try {
      await listStudents();

      console.log("FAILED: Staff was allowed to list students.");
    } catch (error) {
      if (error.code === "functions/permission-denied") {
        console.log("PASSED: Staff cannot access admin-only student list.");
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Staff security test failed:", error);
  }
}

await runStaffSecurityTest();
