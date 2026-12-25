
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  connectAuthEmulator,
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

async function runShortageTest() {
  try {
    const adminPassword = process.env.TEST_ADMIN_PASSWORD;
    const studentPassword = process.env.TEST_STUDENT_PASSWORD;

    if (!adminPassword || !studentPassword) {
      throw new Error("Test passwords are missing.");
    }

    // 1. Admin login
    await signInWithEmailAndPassword(
      auth,
      "admin.test@example.com",
      adminPassword
    );

    console.log("1. Admin login successful.");

    const suffix = Date.now().toString();
    const email = `attendance.shortage.${suffix}@example.com`;
    const studentId = `BCA-SHORTAGE-${suffix}`;

    // 2. Create student account
    const createAccount = httpsCallable(functions, "createAccount");

    const accountResult = await createAccount({
      email,
      password: studentPassword,
      name: "Attendance Shortage Test Student",
      role: "student",
      departmentId: "BCA",
    });

    const uid = accountResult.data.uid;

    console.log("2. Student account created:", uid);

    // 3. Create student record
    const addStudent = httpsCallable(functions, "addStudent");

    await addStudent({
      studentId,
      uid,
      name: "Attendance Shortage Test Student",
      email,
      departmentId: "BCA",
      semester: 4,
      section: "A",
      rollNumber: studentId,
    });

    console.log("3. Student record created:", studentId);

    // 4. Add four attendance records
    const markAttendance = httpsCallable(functions, "markAttendance");

    const records = [
      { date: "2026-12-20", status: "present" },
      { date: "2026-12-21", status: "present" },
      { date: "2026-12-22", status: "absent" },
      { date: "2026-12-23", status: "absent" },
    ];

    for (const record of records) {
      await markAttendance({
        studentId,
        subjectId: "SHORTAGE-TEST-SUBJECT",
        date: record.date,
        status: record.status,
      });

      console.log("Attendance added:", record);
    }

    // 5. Calculate attendance summary
    const getSummary = httpsCallable(
      functions,
      "getStudentAttendanceSummary"
    );

    const result = await getSummary({
      studentId,
      subjectId: "SHORTAGE-TEST-SUBJECT",
    });

    console.log("\nFINAL ATTENDANCE SUMMARY:");
    console.log(result.data);

    const summary = result.data.summary;

    if (
      summary.totalClasses === 4 &&
      summary.attendedClasses === 2 &&
      summary.absentClasses === 2 &&
      summary.attendancePercentage === 50 &&
      summary.isBelow75Percent === true &&
      summary.classesNeededToReach75Percent === 4
    ) {
      console.log("\nSUCCESS: 75% shortage calculation is correct!");
    } else {
      console.log("\nCHECK FAILED: Expected values did not match.");
    }

  } catch (error) {
    console.error("Shortage test failed:", error);
  }
}

await runShortageTest();
