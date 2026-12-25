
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
import { readFileSync } from "node:fs";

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

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

const staffEmail = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-email", "utf8"
).trim();

const staffPassword = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-password", "utf8"
).trim();

async function login(email, password) {
  if (!email || !password) {
    throw new Error("Test login credentials are missing.");
  }

  await auth.signOut();
  await signInWithEmailAndPassword(auth, email, password);
}

try {
  await login(studentEmail, studentPassword);
  console.log("1. Student login successful.");

  const generateQr = httpsCallable(functions, "generateMyCampusQr");
  const qrResult = await generateQr({});
  const token = qrResult.data.token;

  if (!token || typeof token !== "string") {
    throw new Error("QR token was not generated.");
  }

  console.log("2. Student generated QR token.");

  const recordAccess = httpsCallable(functions, "recordCampusAccess");

  let studentDenied = false;
  try {
    await recordAccess({ token, accessType: "entry" });
  } catch (error) {
    studentDenied = error.code === "functions/permission-denied";
  }

  if (!studentDenied) {
    throw new Error("Student was not denied access-recording permission.");
  }

  console.log("3. Student cannot record campus access.");

  await login(staffEmail, staffPassword);
  console.log("4. Staff login successful.");

  const entry = await recordAccess({ token, accessType: "entry" });

  if (!entry.data.logId) {
    throw new Error("Campus entry log was not created.");
  }

  console.log("5. Staff recorded campus entry.");

  let reuseDenied = false;
  try {
    await recordAccess({ token, accessType: "exit" });
  } catch (error) {
    reuseDenied = error.code === "functions/failed-precondition";
  }

  if (!reuseDenied) {
    throw new Error("Used QR token was not rejected.");
  }

  console.log("6. Reused QR token was rejected.");
  console.log("QR ACCESS TEST PASSED");

} catch (error) {
  console.error("QR ACCESS TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
