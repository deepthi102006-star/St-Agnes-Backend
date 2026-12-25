import {Timestamp} from "firebase-admin/firestore";

export type ComplaintStatus =
  | "submitted"
  | "in_progress"
  | "resolved"
  | "rejected";

export type ComplaintCategory =
  | "academic"
  | "facilities"
  | "fees"
  | "other";

export interface ComplaintModel {
  complaintId: string;
  uid: string;
  studentId: string;
  subject: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  adminResponse?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateComplaintInput {
  uid: string;
  studentId: string;
  subject: string;
  description: string;
  category: ComplaintCategory;
}
