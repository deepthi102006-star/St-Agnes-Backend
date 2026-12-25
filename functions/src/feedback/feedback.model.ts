import {Timestamp} from "firebase-admin/firestore";

export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export interface FeedbackModel {
  feedbackId: string;
  studentUid: string;
  studentId: string;
  mentorUid: string;
  mentorStaffId: string;
  rating: FeedbackRating;
  comments: string;
  isAnonymous: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
