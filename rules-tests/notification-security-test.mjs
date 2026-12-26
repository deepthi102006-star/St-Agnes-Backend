
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  signOut,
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

async function testStudentNotificationSecurity() {
  const studentEmail = `notification.security.${Date.now()}@example.com`;
  const studentPassword = "LocalTestStudent123!";

  try {
    await signInWithEmailAndPassword(
      auth,
      process.env.TEST_ADMIN_EMAIL,
      process.env.TEST_ADMIN_PASSWORD
    );

    console.log("1. Admin login successful.");

    const createAccount = httpsCallable(functions, "createAccount");

    await createAccount({
      email: studentEmail,
      password: studentPassword,
      name: "Notification Security Student",
      role: "student",
      departmentId: "bca",
    });

    console.log("2. Temporary student account created.");

    await signOut(auth);

    await signInWithEmailAndPassword(
      auth,
      studentEmail,
      studentPassword
    );

    console.log("3. Student login successful.");

    const createNotification = httpsCallable(
      functions,
      "createNotificationForUser"
    );

    try {
      await createNotification({
        uid: auth.currentUser.uid,
        title: "Security Test",
        message: "Student should not create this.",
        type: "general",
      });

      throw new Error("SECURITY FAILURE: Student created a notification.");
    } catch (error) {
      if (error.code !== "functions/permission-denied") {
        throw error;
      }

      console.log("4. Student notification creation was rejected.");
      console.log("PASSED: Students cannot create notifications.");
    }
  } catch (error) {
    console.error("SECURITY TEST FAILED:", error.code || error.message);
    process.exitCode = 1;
  }
}

testStudentNotificationSecurity();

