
import {getFirestore, FieldValue} from "firebase-admin/firestore";
import {
  CreateNotificationInput,
  NotificationModel,
} from "./notification.model";

// Get Firestore only when a function is called.
function getDb() {
  return getFirestore();
}

export async function createNotification(
  data: CreateNotificationInput
): Promise<string> {
  if (
    !data.uid?.trim() ||
    !data.title?.trim() ||
    !data.message?.trim()
  ) {
    throw new Error("Notification details are required.");
  }

  const db = getDb();
  const notificationRef = db.collection("notifications").doc();

  await notificationRef.set({
    notificationId: notificationRef.id,
    uid: data.uid,
    title: data.title.trim(),
    message: data.message.trim(),
    type: data.type,
    relatedId: data.relatedId ?? null,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return notificationRef.id;
}

export async function getUserNotifications(
  uid: string
): Promise<NotificationModel[]> {
  if (!uid?.trim()) {
    throw new Error("User ID is required.");
  }

  const db = getDb();

  const snapshot = await db
    .collection("notifications")
    .where("uid", "==", uid)
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => {
    return doc.data() as NotificationModel;
  });
}

export async function markNotificationAsRead(
  notificationId: string,
  uid: string
): Promise<void> {
  if (!notificationId?.trim() || !uid?.trim()) {
    throw new Error("Notification ID and user ID are required.");
  }

  const db = getDb();

  const notificationRef = db
    .collection("notifications")
    .doc(notificationId);

  await db.runTransaction(async (transaction) => {
    const notification = await transaction.get(notificationRef);

    if (!notification.exists || notification.data()?.uid !== uid) {
      throw new Error("Notification not found or access denied.");
    }

    transaction.update(notificationRef, {
      isRead: true,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
