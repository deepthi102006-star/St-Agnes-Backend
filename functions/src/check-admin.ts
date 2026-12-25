import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";

initializeApp();

async function checkAdmins() {
  const db = getFirestore();

  const snapshot = await db
    .collection("users")
    .where("role", "==", "admin")
    .get();

  if (snapshot.empty) {
    console.log("No admin profiles found.");
  } else {
    console.log(`Found ${snapshot.size} admin profile(s):`);

    snapshot.forEach((doc) => {
      const data = doc.data();

      console.log({
        uid: doc.id,
        name: data.name,
        email: data.email,
        isActive: data.isActive,
      });
    });
  }
}

checkAdmins()
  .catch((error) => {
    console.error("Admin check failed:", error);
    process.exitCode = 1;
  });
