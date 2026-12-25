import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

const app = initializeApp({
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth(app);

async function main() {
  const email = "admin.test@example.com";
  const password = (await import("node:fs")).readFileSync(
    "../.test-admin-password",
    "utf8"
  ).trim();

  let user;

  try {
    user = await auth.getUserByEmail(email);
    console.log("Existing emulator account found.");
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;

    user = await auth.createUser({
      email,
      password,
      emailVerified: true,
    });
    console.log("Admin test account created.");
  }

  await auth.setCustomUserClaims(user.uid, { role: "admin" });

  console.log("Admin role assigned successfully.");
  console.log("Local admin recovery completed.");
}

main().catch((error) => {
  console.error("Recovery failed:", error.message);
  process.exitCode = 1;
});
