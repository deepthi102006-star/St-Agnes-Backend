import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import fs from "node:fs";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth(app);

connectAuthEmulator(auth, "http://127.0.0.1:9099");

async function setupAdmin() {
  try {
    const password = fs
      .readFileSync("../.test-admin-password", "utf8")
      .trim();

    await signInWithEmailAndPassword(
      auth,
      "admin.test@example.com",
      password
    );

    console.log("Test account signed in.");

    const token = await auth.currentUser.getIdTokenResult(true);

    console.log("Current role:", token.claims.role ?? "not assigned");
  } catch (error) {
    console.error("Setup check failed:", error.code || error.message);
  }
}

setupAdmin();