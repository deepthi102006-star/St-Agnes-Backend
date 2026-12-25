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

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

async function login(email, password) {
  await signInWithEmailAndPassword(auth, email, password);
}

try {
  await login(studentEmail, studentPassword);
  console.log("1. Student login successful.");

  const submitComplaint = httpsCallable(functions, "submitComplaint");
  const submitted = await submitComplaint({
    subject: "Classroom projector issue",
    description: "The classroom projector is not working properly.",
    category: "facilities",
  });

  const complaintId = submitted.data.complaintId;
  console.log("2. Complaint submitted:", complaintId);

  const getMyComplaints = httpsCallable(functions, "getMyComplaints");
  const myComplaints = await getMyComplaints({});

  if (!myComplaints.data.complaints.some(
    (item) => item.complaintId === complaintId
  )) {
    throw new Error("Submitted complaint was not found in student records.");
  }
  console.log("3. Student retrieved their own complaint.");

  await auth.signOut();
  await login(
    process.env.TEST_ADMIN_EMAIL,
    process.env.TEST_ADMIN_PASSWORD
  );
  console.log("4. Admin login successful.");

  const listAllComplaints = httpsCallable(functions, "listAllComplaints");
  const allComplaints = await listAllComplaints({});

  if (!allComplaints.data.complaints.some(
    (item) => item.complaintId === complaintId
  )) {
    throw new Error("Admin could not find the submitted complaint.");
  }
  console.log("5. Admin retrieved all complaints.");

  const updateComplaintStatus = httpsCallable(
    functions,
    "updateComplaintStatus"
  );

  await updateComplaintStatus({
    complaintId,
    status: "in_progress",
    adminResponse: "Your complaint is being reviewed.",
  });
  console.log("6. Admin updated complaint status.");

  await auth.signOut();
  await login(studentEmail, studentPassword);

  const updatedComplaints = await getMyComplaints({});
  const updated = updatedComplaints.data.complaints.find(
    (item) => item.complaintId === complaintId
  );

  if (!updated || updated.status !== "in_progress") {
    throw new Error("Updated complaint status was not visible to student.");
  }

  console.log("7. Student verified updated complaint status.");
  console.log("COMPLAINT TEST PASSED");
} catch (error) {
  console.error("COMPLAINT TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
