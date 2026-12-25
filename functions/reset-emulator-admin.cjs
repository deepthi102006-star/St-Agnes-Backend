const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

initializeApp({
  projectId: "agnes-mentor-mentee-portal",
});

async function resetPassword() {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error("Auth Emulator is not enabled. Stopping for safety.");
  }

  const email = "admin.test@example.com";
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!password || password.length < 6) {
    throw new Error("A password of at least 6 characters is required.");
  }

  const auth = getAuth();
  const user = await auth.getUserByEmail(email);

  await auth.updateUser(user.uid, { password });

  console.log("Local test admin password reset successfully.");
}

resetPassword().catch((error) => {
  console.error("Password reset failed:", error.message);
  process.exitCode = 1;
});