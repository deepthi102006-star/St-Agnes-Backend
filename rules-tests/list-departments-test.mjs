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

async function testListDepartments() {
  try {
    await signInWithEmailAndPassword(
      auth,
      process.env.TEST_ADMIN_EMAIL,
      process.env.TEST_ADMIN_PASSWORD
    );

    console.log("Admin login successful.");

    const listDepartments = httpsCallable(functions, "listDepartments");
    const result = await listDepartments({});

    console.log("Department list:", result.data);
    console.log("LIST DEPARTMENTS TEST PASSED");
  } catch (error) {
    console.error("TEST FAILED:", error.code || error.message);
  }
}

testListDepartments();
