import {Timestamp} from "firebase-admin/firestore";

export type AttendanceStatus = "present" | "absent" | "late";

export interface AttendanceModel {
  attendanceId: string;
  studentId: string;
  uid: string;
  departmentId: string;
  semester: number;
  subjectId: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateAttendanceInput {
  studentId: string;
  uid: string;
  departmentId: string;
  semester: number;
  subjectId: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
}
