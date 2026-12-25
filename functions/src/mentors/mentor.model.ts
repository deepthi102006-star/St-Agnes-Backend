import {Timestamp} from "firebase-admin/firestore";

export type MentorAssignmentStatus = "active" | "removed";

export interface MentorAssignmentModel {
  assignmentId: string;
  mentorUid: string;
  mentorStaffId: string;
  mentorName: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  departmentId: string;
  assignedBy: string;
  status: MentorAssignmentStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
