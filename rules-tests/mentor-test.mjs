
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

const staffEmail = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-email",
  "utf8"
).trim();

const staffPassword = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-password",
  "utf8"
).trim();

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

async function login(email, password) {
  if (!email || !password) {
    throw new Error("Required test login details are missing.");
  }

  await auth.signOut();
  await signInWithEmailAndPassword(auth, email, password);
}

try {
  await login(
    process.env.TEST_ADMIN_EMAIL,
    process.env.TEST_ADMIN_PASSWORD
  );
  console.log("1. Admin login successful.");

  const assignMentor = httpsCallable(functions, "assignMentor");

  const assigned = await assignMentor({
    mentorStaffId: "STAFF-TEST-554087cf",
    studentId: "BCA-TEST-001",
  });

  const assignmentId = assigned.data.assignmentId;
  console.log("2. Mentor assigned:", assignmentId);

  await login(studentEmail, studentPassword);

  const getMyMentor = httpsCallable(functions, "getMyMentor");
  const studentResult = await getMyMentor({});

  if (
    !studentResult.data.mentor ||
    studentResult.data.mentor.assignmentId !== assignmentId
  ) {
    throw new Error("Student could not retrieve their assigned mentor.");
  }

  console.log("3. Student retrieved their assigned mentor.");

  await login(staffEmail, staffPassword);

  const getMyMentees = httpsCallable(functions, "getMyMentees");
  const staffResult = await getMyMentees({});

  if (
    !staffResult.data.mentees.some(
      (item) => item.assignmentId === assignmentId
    )
  ) {
    throw new Error("Staff could not retrieve their assigned student.");
  }

  console.log("4. Staff retrieved their assigned student.");

  await login(
    process.env.TEST_ADMIN_EMAIL,
    process.env.TEST_ADMIN_PASSWORD
  );

  const removeMentorAssignment = httpsCallable(
    functions,
    "removeMentorAssignment"
  );

  await removeMentorAssignment({ assignmentId });
  console.log("5. Admin removed the mentor assignment.");

  await login(studentEmail, studentPassword);

  const finalResult = await getMyMentor({});

  if (finalResult.data.mentor !== null) {
    throw new Error("Removed mentor assignment is still active.");
  }

  console.log("6. Student verified mentor removal.");
  console.log("MENTOR TEST PASSED");
} catch (error) {
  console.error("MENTOR TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
