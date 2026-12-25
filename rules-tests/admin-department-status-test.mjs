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

async function testAdminLogin() {
  try {
    const result = await signInWithEmailAndPassword(
      auth,
      process.env.TEST_ADMIN_EMAIL,
      process.env.TEST_ADMIN_PASSWORD
    );

    console.log("Admin login successful.");
    console.log("UID:", result.user.uid);

    const token = await result.user.getIdTokenResult(true);
    console.log("Admin role:", token.claims.role);

    const listDepartments = httpsCallable(functions, "listDepartments");
    const response = await listDepartments();

    console.log("Backend function access successful.");
    console.log("Departments:", response.data);
  } catch (error) {
    console.error("Test failed:", error.code || error.message);
  }
}

testAdminLogin();