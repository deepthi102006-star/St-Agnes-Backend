import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  connectAuthEmulator,
  signOut,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";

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

async function runSecurityTest() {
  try {
    const adminPassword = process.env.TEST_ADMIN_PASSWORD;
    const studentPassword = process.env.TEST_STUDENT_PASSWORD;

    if (!adminPassword || !studentPassword) {
      throw new Error("Test passwords are missing.");
    }

    await signInWithEmailAndPassword(
      auth,
      "admin.test@example.com",
      adminPassword
    );

    console.log("1. Admin login successful.");

    const createTestStudent = async (label) => {
      const suffix = `${Date.now()}-${label}`;
      const email = `result.security.${suffix}@example.com`;
      const studentId = `BCA-SEC-${suffix}`;

      const account = await httpsCallable(functions, "createAccount")({
        email,
        password: studentPassword,
        name: `Security Test ${label}`,
        role: "student",
        departmentId: "bca",
      });

      await httpsCallable(functions, "addStudent")({
        studentId,
        uid: account.data.uid,
        name: `Security Test ${label}`,
        email,
        departmentId: "bca",
        semester: 4,
        section: "A",
        rollNumber: studentId,
      });

      return studentId;
    };

    const targetStudentId = await createTestStudent("Target");
    console.log("2. Target student created.");

    const attackerStudentId = await createTestStudent("Attacker");
    console.log("3. Attacker student created.");

    await signOut(auth);

    const attackerEmail = `result.security.${attackerStudentId
      .replace("BCA-SEC-", "")
      }@example.com`;

    await signInWithEmailAndPassword(
      auth,
      attackerEmail,
      studentPassword
    );

    console.log("4. Attacker student login successful.");

    const getMyResults = httpsCallable(functions, "getMyResults");

    try {
      await getMyResults({ studentId: targetStudentId });

      throw new Error(
        "SECURITY FAILURE: Student accessed another student's results."
      );
    } catch (error) {
      if (error.message.startsWith("SECURITY FAILURE")) {
        throw error;
      }

      if (error.code !== "functions/permission-denied") {
        throw error;
      }

      console.log("5. Access to another student's results was denied.");
    }

    console.log("--------------------------------");
    console.log("STUDENT RESULTS SECURITY TEST PASSED");
    console.log("--------------------------------");
  } catch (error) {
    console.error("STUDENT RESULTS SECURITY TEST FAILED:", error);
  } finally {
    await signOut(auth).catch(() => {});
  }
}

runSecurityTest();
