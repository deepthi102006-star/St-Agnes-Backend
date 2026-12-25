import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "agnes-mentor-mentee-portal.firebaseapp.com",
  projectId: "agnes-mentor-mentee-portal",
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

async function testNotifications() {
  try {
    await signInWithEmailAndPassword(
      auth,
      process.env.TEST_ADMIN_EMAIL,
      process.env.TEST_ADMIN_PASSWORD
    );

    console.log("1. Admin login successful.");

    const createNotification = httpsCallable(
      functions,
      "createNotificationForUser"
    );

    const created = await createNotification({
      uid: auth.currentUser.uid,
      title: "Notification Test",
      message: "Testing the notification backend.",
      type: "general",
    });

    const notificationId = created.data.notificationId;
    console.log("2. Notification created:", notificationId);

    const getNotifications = httpsCallable(
      functions,
      "getMyNotifications"
    );

    const result = await getNotifications({});
    const found = result.data.notifications.some(
      (item) => item.notificationId === notificationId
    );

    if (!found) {
      throw new Error("Created notification was not found.");
    }

    console.log("3. Notification retrieved successfully.");

    const markAsRead = httpsCallable(
      functions,
      "markMyNotificationAsRead"
    );

    await markAsRead({ notificationId });

    const updated = await getNotifications({});
    const notification = updated.data.notifications.find(
      (item) => item.notificationId === notificationId
    );

    if (!notification || notification.isRead !== true) {
      throw new Error("Notification read status was not updated.");
    }

    console.log("4. Notification marked as read successfully.");
    console.log("NOTIFICATION TEST PASSED");
  } catch (error) {
    console.error("NOTIFICATION TEST FAILED:", error.code || error.message);
    process.exitCode = 1;
  }
}

testNotifications();
