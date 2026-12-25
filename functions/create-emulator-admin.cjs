
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

const projectId = "agnes-mentor-mentee-portal";

async function createEmulatorAdmin() {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST ||
      !process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("Firebase Auth and Firestore emulator hosts must be set.");
  }

  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!email || !password || password.length < 6) {
    throw new Error("Provide a test admin email and a password of at least 6 characters.");
  }

  initializeApp({ projectId });

  const auth = getAuth();
  const db = getFirestore();

  let user;

  try {
    user = await auth.getUserByEmail(email);
    console.log("Test admin account already exists.");
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;

    user = await auth.createUser({
      email,
      password,
      displayName: "Local Test Admin",
      emailVerified: true,
    });

    console.log("Test admin account created.");
  }

  await auth.setCustomUserClaims(user.uid, { role: "admin" });

  const now = Timestamp.now();

  await db.collection("users").doc(user.uid).set({
    uid: user.uid,
    name: "Local Test Admin",
    email,
    role: "admin",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });

  console.log("Admin role and Firestore profile configured.");
  console.log("Test admin UID:", user.uid);
}

createEmulatorAdmin().catch((error) => {
  console.error("Admin setup failed:", error);
  process.exitCode = 1;
});
