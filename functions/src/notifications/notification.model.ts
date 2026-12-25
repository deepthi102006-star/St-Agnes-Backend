export type NotificationType =
  | "attendance_warning"
  | "attendance_update"
  | "result_published"
  | "general";

export interface NotificationModel {
  notificationId: string;
  uid: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedId?: string;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface CreateNotificationInput {
  uid: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId?: string;
}
