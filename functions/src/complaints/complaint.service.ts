import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  ComplaintModel,
  ComplaintCategory,
  ComplaintStatus,
} from "./complaint.model";

function getDb() {
  return getFirestore();
}

export interface SubmitComplaintInput {
  subject: string;
  description: string;
  category: ComplaintCategory;
}

export async function createComplaint(
  uid: string,
  data: SubmitComplaintInput
): Promise<string> {
  if (!uid?.trim() || !data.subject?.trim() || !data.description?.trim()) {
    throw new Error("Complaint details are required.");
  }

  const db = getDb();

  const studentSnapshot = await db.collection("students")
    .where("uid", "==", uid)
    .limit(1)
    .get();

  if (studentSnapshot.empty) {
    throw new Error("Student record not found.");
  }

  const student = studentSnapshot.docs[0].data();

  if (student.isActive !== true) {
    throw new Error("Inactive students cannot submit complaints.");
  }

  const complaintRef = db.collection("complaints").doc();
  const now = Timestamp.now();

  const complaint: ComplaintModel = {
    complaintId: complaintRef.id,
    uid,
    studentId: student.studentId,
    subject: data.subject.trim(),
    description: data.description.trim(),
    category: data.category,
    status: "submitted",
    createdAt: now,
    updatedAt: now,
  };

  await complaintRef.create(complaint);

  return complaintRef.id;
}

export async function getMyComplaints(
  uid: string
): Promise<ComplaintModel[]> {
  if (!uid?.trim()) {
    throw new Error("User ID is required.");
  }

  const snapshot = await getDb()
    .collection("complaints")
    .where("uid", "==", uid)
    .get();

  return snapshot.docs
    .map((doc) => doc.data() as ComplaintModel)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export async function getAllComplaints(): Promise<ComplaintModel[]> {
  const snapshot = await getDb()
    .collection("complaints")
    .get();

  return snapshot.docs
    .map((doc) => doc.data() as ComplaintModel)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export async function updateComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  adminResponse?: string
): Promise<void> {
  if (!complaintId?.trim()) {
    throw new Error("Complaint ID is required.");
  }

  const db = getDb();
  const complaintRef = db.collection("complaints").doc(complaintId);
  const complaint = await complaintRef.get();

  if (!complaint.exists) {
    throw new Error("Complaint not found.");
  }

  await complaintRef.update({
    status,
    adminResponse: adminResponse?.trim() || null,
    updatedAt: Timestamp.now(),
  });
}
