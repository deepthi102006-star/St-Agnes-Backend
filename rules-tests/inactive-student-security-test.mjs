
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
const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

async function adminLogin() {
  await signOut(auth).catch(() => {});
  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
}

async function runTest() {
  if (!adminEmail || !adminPassword || !studentEmail || !studentPassword) {
    throw new Error("Test account environment variables are missing.");
  }

  let studentUid;
  let deactivated = false;

  try {
    // Get the current student's actual UID.
    const studentCredential = await signInWithEmailAndPassword(
      auth,
      studentEmail,
      studentPassword
    );

    studentUid = studentCredential.user.uid;
    console.log("Student login successful.");
    console.log("Current student UID retrieved.");

    await signOut(auth);

    // Admin deactivates this student.
    await adminLogin();
    console.log("Admin login successful.");

    await setAccountStatus({
      uid: studentUid,
      isActive: false,
    });

    deactivated = true;
    console.log("Student account deactivated.");

    // Verify the student cannot log in.
    await signOut(auth);

    try {
      await signInWithEmailAndPassword(
        auth,
        studentEmail,
        studentPassword
      );

      console.log("FAILED: Inactive student could log in.");
    } catch (error) {
      if (error.code === "auth/user-disabled") {
        console.log("PASSED: Inactive student cannot log in.");
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("Inactive student test failed:", error);
  } finally {
    // Always try to restore the account if deactivation succeeded.
    if (deactivated && studentUid) {
      try {
        await adminLogin();

        await setAccountStatus({
          uid: studentUid,
          isActive: true,
        });

        console.log("Student account restored to active.");
      } catch (error) {
        console.error(
          "IMPORTANT: Could not reactivate student account:",
          error.message
        );
      }
    }
  }
}

runTest();
