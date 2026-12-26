
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const projectId = "agnes-mentor-mentee-portal";

const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: "127.0.0.1",
    port: 8080,
    rules: readFileSync("../firestore.rules", "utf8"),
  },
});

try {
  // Create sample data for testing.
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    await setDoc(doc(db, "users/studentA"), {
      uid: "studentA",
      name: "Test Student A",
      role: "student",
    });

    await setDoc(doc(db, "users/studentB"), {
      uid: "studentB",
      name: "Test Student B",
      role: "student",
    });

    await setDoc(doc(db, "departments/bca"), {
      departmentName: "BCA",
    });
  });

  const studentDb = testEnv
    .authenticatedContext("studentA", { role: "student" })
    .firestore();

  const adminDb = testEnv
    .authenticatedContext("adminA", { role: "admin" })
    .firestore();

  const unauthenticatedDb = testEnv
    .unauthenticatedContext()
    .firestore();

  console.log("Test 1: Student can read own profile");
  await assertSucceeds(
    getDoc(doc(studentDb, "users/studentA"))
  );
  console.log("PASSED");

  console.log("Test 2: Student cannot read another profile");
  await assertFails(
    getDoc(doc(studentDb, "users/studentB"))
  );
  console.log("PASSED");

  console.log("Test 3: Student cannot read departments");
  await assertFails(
    getDoc(doc(studentDb, "departments/bca"))
  );
  console.log("PASSED");

  console.log("Test 4: Admin can read departments");
  await assertSucceeds(
    getDoc(doc(adminDb, "departments/bca"))
  );
  console.log("PASSED");

  console.log("Test 5: Unauthenticated user cannot read profile");
  await assertFails(
    getDoc(doc(unauthenticatedDb, "users/studentA"))
  );
  console.log("PASSED");

  console.log("Test 6: Student cannot create user profiles");
  await assertFails(
    setDoc(doc(studentDb, "users/newStudent"), {
      uid: "newStudent",
      role: "student",
    })
  );
  console.log("PASSED");

  console.log("Test 7: Student cannot update own name");
  await assertFails(
    updateDoc(doc(studentDb, "users/studentA"), {
      name: "Changed Name",
    })
  );
  console.log("PASSED");

  console.log("Test 8: Student cannot change own role to admin");
  await assertFails(
    updateDoc(doc(studentDb, "users/studentA"), {
      role: "admin",
    })
  );
  console.log("PASSED");

  console.log("Test 9: Admin cannot directly update user profiles");
  await assertFails(
    updateDoc(doc(adminDb, "users/studentA"), {
      name: "Admin Changed Name",
    })
  );
  console.log("PASSED");

  console.log("All nine security tests passed!");
} finally {
  await testEnv.cleanup();
}


