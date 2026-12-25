import {Timestamp} from "firebase-admin/firestore";

export type AcademicRiskLevel = "low" | "medium" | "high";

export interface StudentRiskModel {
  studentId: string;
  uid: string;
  departmentId: string;
  semester: number;
  attendancePercentage: number;
  totalClasses: number;
  attendedClasses: number;
  riskLevel: AcademicRiskLevel;
  reasons: string[];
  calculatedAt: Timestamp;
}
