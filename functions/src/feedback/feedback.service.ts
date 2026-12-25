
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  FeedbackModel,
  FeedbackRating,
} from "./feedback.model";
import {getStudentMentor} from "../mentors/mentor.service";

function getDb() {
  return getFirestore();
}

export interface SubmitFeedbackInput {
  rating: FeedbackRating;
  comments: string;
  isAnonymous: boolean;
}

export interface MentorFeedbackView {
  feedbackId: string;
  rating: FeedbackRating;
  comments: string;
  isAnonymous: boolean;
  studentId?: string;
  studentUid?: string;
  createdAt: Timestamp;
}

export async function submitMentorFeedback(
  studentUid: string,
  data: SubmitFeedbackInput
): Promise<string> {
  if (!studentUid) {
    throw new Error("Student login is required.");
  }

  if (
    !Number.isInteger(data.rating) ||
    data.rating < 1 ||
    data.rating > 5
  ) {
    throw new Error("Rating must be between 1 and 5.");
  }

  if (
    typeof data.comments !== "string" ||
    data.comments.trim().length > 1000
  ) {
    throw new Error("Comments must be 1000 characters or fewer.");
  }

  if (typeof data.isAnonymous !== "boolean") {
    throw new Error("Anonymous selection must be true or false.");
  }

  const assignment = await getStudentMentor(studentUid);

  if (!assignment) {
    throw new Error("You do not have an active mentor.");
  }

  const db = getDb();
  const feedbackRef = db.collection("mentorFeedback").doc();
  const now = Timestamp.now();

  const feedback: FeedbackModel = {
    feedbackId: feedbackRef.id,
    studentUid,
    studentId: assignment.studentId,
    mentorUid: assignment.mentorUid,
    mentorStaffId: assignment.mentorStaffId,
    rating: data.rating,
    comments: data.comments.trim(),
    isAnonymous: data.isAnonymous,
    createdAt: now,
    updatedAt: now,
  };

  await feedbackRef.set(feedback);

  return feedbackRef.id;
}

export async function getMentorFeedback(
  mentorUid: string
): Promise<MentorFeedbackView[]> {
  if (!mentorUid) {
    throw new Error("Mentor login is required.");
  }

  const snapshot = await getDb()
    .collection("mentorFeedback")
    .where("mentorUid", "==", mentorUid)
    .get();

  return snapshot.docs.map((doc) => {
    const feedback = doc.data() as FeedbackModel;

    const view: MentorFeedbackView = {
      feedbackId: feedback.feedbackId,
      rating: feedback.rating,
      comments: feedback.comments,
      isAnonymous: feedback.isAnonymous,
      createdAt: feedback.createdAt,
    };

    if (!feedback.isAnonymous) {
      view.studentId = feedback.studentId;
      view.studentUid = feedback.studentUid;
    }

    return view;
  });
}
