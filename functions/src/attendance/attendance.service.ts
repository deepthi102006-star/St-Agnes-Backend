
import {getFirestore, Timestamp} from "firebase-admin/firestore";

import {
  AttendanceModel,
  CreateAttendanceInput,
} from "./attendance.model";

// Attendance calculation result
export interface AttendanceSummary {
  studentId: string;
  subjectId?: string;
  totalClasses: number;
  attendedClasses: number;
  absentClasses: number;
  attendancePercentage: number;
  isBelow75Percent: boolean;
  classesNeededToReach75Percent: number;
}

// Initialize Firestore when needed
function getDb() {
  return getFirestore();
}

// Create an attendance record
export async function createAttendance(
  data: CreateAttendanceInput
): Promise<void> {
  const attendanceId =
    `${data.studentId}_${data.subjectId}_${data.date}`;

  const attendanceRef = getDb()
    .collection("attendance")
    .doc(attendanceId);

  await getDb().runTransaction(async (transaction) => {
    const existing = await transaction.get(attendanceRef);

    if (existing.exists) {
      throw new Error(
        "Attendance already marked for this subject and date."
      );
    }

    const now = Timestamp.now();

    const attendance: AttendanceModel = {
      attendanceId,
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    transaction.set(attendanceRef, attendance);
  });
}

// Get attendance records for a student
export async function getStudentAttendance(
  studentId: string
): Promise<AttendanceModel[]> {
  const snapshot = await getDb()
    .collection("attendance")
    .where("studentId", "==", studentId)
    .get();

  return snapshot.docs.map(
    (doc) => doc.data() as AttendanceModel
  );
}

// Get attendance records for a department and date
export async function getDepartmentAttendanceByDate(
  departmentId: string,
  date: string
): Promise<AttendanceModel[]> {
  const snapshot = await getDb()
    .collection("attendance")
    .where("departmentId", "==", departmentId)
    .where("date", "==", date)
    .get();

  return snapshot.docs.map(
    (doc) => doc.data() as AttendanceModel
  );
}

// Calculate student attendance percentage
export async function calculateStudentAttendance(
  studentId: string,
  subjectId?: string
): Promise<AttendanceSummary> {
  let records = await getStudentAttendance(studentId);

  // Filter by subject when a subject ID is provided
  if (subjectId) {
    records = records.filter(
      (record) => record.subjectId === subjectId
    );
  }

  const totalClasses = records.length;

  // Present and late count as attended
  const attendedClasses = records.filter(
    (record) =>
      record.status === "present" ||
      record.status === "late"
  ).length;

  const absentClasses = records.filter(
    (record) => record.status === "absent"
  ).length;

  const attendancePercentage =
    totalClasses === 0 ?
      0 :
      Number(
        ((attendedClasses / totalClasses) * 100).toFixed(2)
      );

  const isBelow75Percent =
    attendancePercentage < 75;

  // Calculate additional attended classes needed to reach 75%
  const classesNeededToReach75Percent =
    totalClasses === 0 || !isBelow75Percent ?
      0 :
      Math.ceil(
        (0.75 * totalClasses - attendedClasses) / 0.25
      );

  return {
    studentId,
    subjectId,
    totalClasses,
    attendedClasses,
    absentClasses,
    attendancePercentage,
    isBelow75Percent,
    classesNeededToReach75Percent,
  };
}
