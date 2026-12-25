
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

const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

const staffEmail = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-email",
  "utf8"
).trim();

const staffPassword = readFileSync(
  "C:/mentor_mentee_backend/.test-staff-password",
  "utf8"
).trim();

async function login(email, password) {
  if (!email || !password) {
    throw new Error("Required test login details are missing.");
  }

  await auth.signOut();
  await signInWithEmailAndPassword(auth, email, password);
}

let assignmentId;

try {
  await login(adminEmail, adminPassword);
  console.log("1. Admin login successful.");

  const assignMentor = httpsCallable(functions, "assignMentor");

  const assigned = await assignMentor({
    mentorStaffId: "STAFF-TEST-554087cf",
    studentId: "BCA-TEST-001",
  });

  assignmentId = assigned.data.assignmentId;
  console.log("2. Mentor assigned.");

  await login(studentEmail, studentPassword);
  console.log("3. Student login successful.");

  const submitFeedback = httpsCallable(
    functions,
    "submitMentorFeedback"
  );

  await submitFeedback({
    rating: 5,
    comments: "Anonymous feedback test.",
    isAnonymous: true,
  });

  await submitFeedback({
    rating: 4,
    comments: "Named feedback test.",
    isAnonymous: false,
  });

  console.log("4. Student submitted both feedback entries.");

  await login(staffEmail, staffPassword);

  const getFeedback = httpsCallable(
    functions,
    "getMyMentorFeedback"
  );

  const result = await getFeedback({});
  const feedback = result.data.feedback;

  const anonymous = feedback.find(
    (item) => item.comments === "Anonymous feedback test."
  );

  const named = feedback.find(
    (item) => item.comments === "Named feedback test."
  );

  if (!anonymous || !named) {
    throw new Error("Feedback entries were not returned.");
  }

  if (
    anonymous.studentUid !== undefined ||
    anonymous.studentId !== undefined
  ) {
    throw new Error("Anonymous feedback exposed student identity.");
  }

  if (!named.studentUid || !named.studentId) {
    throw new Error("Named feedback did not include student identity.");
  }

  console.log("5. Staff retrieved both feedback entries.");
  console.log("6. Anonymous feedback identity is hidden.");
  console.log("7. Named feedback identity is visible.");

  await login(adminEmail, adminPassword);

  const removeMentor = httpsCallable(
    functions,
    "removeMentorAssignment"
  );

  await removeMentor({ assignmentId });

  console.log("8. Test mentor assignment removed.");
  console.log("FEEDBACK TEST PASSED");

} catch (error) {
  console.error("FEEDBACK TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
