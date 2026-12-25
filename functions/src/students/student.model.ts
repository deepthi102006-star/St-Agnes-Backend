import {Timestamp} from "firebase-admin/firestore";

export interface StudentModel {
  studentId: string;
  uid: string;
  name: string;
  email: string;
  departmentId: string;
  semester: number;
  section?: string;
  rollNumber: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
