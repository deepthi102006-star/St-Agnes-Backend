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

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

async function testDepartmentStatus() {
  try {
    await signInWithEmailAndPassword(
      auth,
      process.env.TEST_ADMIN_EMAIL,
      process.env.TEST_ADMIN_PASSWORD
    );

    console.log("Admin login successful.");

    const setDepartmentStatus = httpsCallable(
      functions,
      "setDepartmentStatus"
    );

    const deactivateResult = await setDepartmentStatus({
      departmentId: "bca",
      isActive: false,
    });

    console.log("Deactivation result:", deactivateResult.data);

    const activateResult = await setDepartmentStatus({
      departmentId: "bca",
      isActive: true,
    });

    console.log("Activation result:", activateResult.data);
  } catch (error) {
    console.error("Test failed:", error.code || error.message);
  }
}

testDepartmentStatus();
