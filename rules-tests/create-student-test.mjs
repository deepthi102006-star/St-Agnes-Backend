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

const createAccount = httpsCallable(functions, "createAccount");

const result = await createAccount({
  email: "student.test@example.com",
  password: process.env.TEST_STUDENT_PASSWORD,
  name: "Test Student",
  role: "student",
  departmentId: "bca",
});

console.log("Student account creation:", result.data);
console.log("Student UID:", result.data.uid);

