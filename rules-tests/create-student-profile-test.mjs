import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

await signInWithEmailAndPassword(
  auth,
  process.env.TEST_ADMIN_EMAIL,
  process.env.TEST_ADMIN_PASSWORD
);

const addStudent = httpsCallable(functions, "addStudent");

const result = await addStudent({
  studentId: "BCA-TEST-001",
  uid:"G8NKt5XZeheRppHPylBuwSPdYHsG",
  name: "Test Student",
  email: "student.test@example.com",
  departmentId: "bca",
  semester: 4,
  section: "A",
  rollNumber: "TEST001",
});

console.log("Student profile creation:", result.data);

