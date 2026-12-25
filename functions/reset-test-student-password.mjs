
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

initializeApp({
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth();

async function main() {
  const user = await auth.getUserByEmail("student.test@example.com");

  const newPassword = process.env.TEST_STUDENT_PASSWORD;

  if (!newPassword) {
    throw new Error(
      "TEST_STUDENT_PASSWORD environment variable is required."
    );
  }

  await auth.updateUser(user.uid, {
    password: newPassword,
  });

  console.log("Student test password reset successfully.");
}

main().catch((error) => {
  console.error("Password reset failed:", error.message);
  process.exitCode = 1;
});
