import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadString,
} from "firebase/storage";

const app = initializeApp({
  projectId: "agnes-mentor-mentee-portal",
  apiKey: "fake-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
  storageBucket: "agnes-mentor-mentee-portal.firebasestorage.app",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const storage = getStorage(app);
connectStorageEmulator(storage, "127.0.0.1", 9199);

async function runTest() {
  const password = process.env.TEST_STUDENT_PASSWORD;

  if (!password) {
    console.error("TEST_STUDENT_PASSWORD is not set.");
    return;
  }

  try {
    await signInWithEmailAndPassword(
      auth,
      "student.test@example.com",
      password
    );

    console.log("Student login successful.");

    const fileRef = ref(
      storage,
      "security-tests/student-test.txt"
    );

    try {
      await uploadString(fileRef, "Student security test");

      console.log("FAILED: Student uploaded a file.");
    } catch (error) {
      if (error.code === "storage/unauthorized") {
        console.log(
          "PASSED: Authenticated student cannot upload files."
        );
      } else {
        console.error("Unexpected Storage error:", error);
      }
    }
  } catch (error) {
    console.error("Student Storage test failed:", error);
  }
}

runTest();