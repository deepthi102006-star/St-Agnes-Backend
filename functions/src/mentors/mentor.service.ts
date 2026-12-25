import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  MentorAssignmentModel,
  MentorAssignmentStatus,
} from "./mentor.model";
import {StaffModel} from "../staff/staff.model";
import {StudentModel} from "../students/student.model";

function getDb() {
  return getFirestore();
}

export async function assignMentor(
  mentorStaffId: string,
  studentId: string,
  assignedBy: string
): Promise<string> {
  const db = getDb();

  const staffDoc = await db.collection("staff").doc(mentorStaffId).get();
  const studentDoc = await db.collection("students").doc(studentId).get();

  if (!staffDoc.exists) {
    throw new Error("Mentor staff record not found.");
  }

  if (!studentDoc.exists) {
    throw new Error("Student record not found.");
  }

  const mentor = staffDoc.data() as StaffModel;
  const student = studentDoc.data() as StudentModel;

  if (!mentor.isActive) {
    throw new Error("Inactive staff cannot be assigned as mentors.");
  }

  if (!student.isActive) {
    throw new Error("Inactive students cannot receive mentor assignments.");
  }

  if (mentor.departmentId !== student.departmentId) {
    throw new Error("Mentor and student must belong to the same department.");
  }

  const assignmentRef = db.collection("mentorAssignments").doc();
  const now = Timestamp.now();

  const assignment: MentorAssignmentModel = {
    assignmentId: assignmentRef.id,
    mentorUid: mentor.uid,
    mentorStaffId: mentor.staffId,
    mentorName: mentor.name,
    studentUid: student.uid,
    studentId: student.studentId,
    studentName: student.name,
    departmentId: student.departmentId,
    assignedBy,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };

  await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(
      db.collection("mentorAssignments")
        .where("studentId", "==", studentId)
        .where("status", "==", "active")
        .limit(1)
    );

    if (!existing.empty) {
      throw new Error("This student already has an active mentor.");
    }

    transaction.create(assignmentRef, assignment);
  });

  return assignmentRef.id;
}

export async function getStudentMentor(
  studentUid: string
): Promise<MentorAssignmentModel | null> {
  const snapshot = await getDb()
    .collection("mentorAssignments")
    .where("studentUid", "==", studentUid)
    .where("status", "==", "active")
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0].data() as MentorAssignmentModel;
}

export async function getMentorMentees(
  mentorUid: string
): Promise<MentorAssignmentModel[]> {
  const snapshot = await getDb()
    .collection("mentorAssignments")
    .where("mentorUid", "==", mentorUid)
    .where("status", "==", "active")
    .get();

  return snapshot.docs.map(
    (doc) => doc.data() as MentorAssignmentModel
  );
}

export async function updateMentorAssignmentStatus(
  assignmentId: string,
  status: MentorAssignmentStatus
): Promise<void> {
  await getDb()
    .collection("mentorAssignments")
    .doc(assignmentId)
    .update({
      status,
      updatedAt: Timestamp.now(),
    });
}
