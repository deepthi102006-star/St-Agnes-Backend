
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  connectAuthEmulator,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import fs from "node:fs";

const app = initializeApp({
  projectId: "agnes-mentor-mentee-portal",
  apiKey: "fake-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

const setAccountStatus = httpsCallable(functions, "setAccountStatus");

const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;
const staffEmail = fs.readFileSync(
  "C:/mentor_mentee_backend/.test-staff-email",
  "utf8"
).trim();
const staffPassword = fs.readFileSync(
  "C:/mentor_mentee_backend/.test-staff-password",
  "utf8"
).trim();

async function adminLogin() {
  await signOut(auth).catch(() => {});
  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
}

async function runTest() {
  if (!adminEmail || !adminPassword || !staffEmail || !staffPassword) {
    throw new Error("Required test account details are missing.");
  }

  let staffUid;
  let deactivated = false;

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      staffEmail,
      staffPassword
    );

    staffUid = credential.user.uid;
    console.log("Staff login successful.");
    console.log("Current staff UID retrieved.");

    await signOut(auth);
    await adminLogin();
    console.log("Admin login successful.");

    await setAccountStatus({ uid: staffUid, isActive: false });
    deactivated = true;
    console.log("Staff account deactivated.");

    await signOut(auth);

    try {
      await signInWithEmailAndPassword(auth, staffEmail, staffPassword);
      console.log("FAILED: Inactive staff could log in.");
    } catch (error) {
      if (error.code === "auth/user-disabled") {
        console.log("PASSED: Inactive staff cannot log in.");
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Inactive staff test failed:", error);
  } finally {
    if (deactivated && staffUid) {
      try {
        await adminLogin();
        await setAccountStatus({ uid: staffUid, isActive: true });
        console.log("Staff account restored to active.");
      } catch (error) {
        console.error("IMPORTANT: Could not reactivate staff:", error.message);
      }
    }
  }
}

runTest();
