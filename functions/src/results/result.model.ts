import {Timestamp} from "firebase-admin/firestore";

export interface ResultModel {
  resultId: string;
  studentId: string;
  uid: string;
  departmentId: string;
  semester: number;
  subjectId: string;
  subjectName: string;
  examType: "internal" | "semester";
  marksObtained: number;
  maximumMarks: number;
  grade: string;
  academicYear: string;
  published: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateResultInput {
  studentId: string;
  uid: string;
  departmentId: string;
  semester: number;
  subjectId: string;
  subjectName: string;
  examType: "internal" | "semester";
  marksObtained: number;
  maximumMarks: number;
  grade: string;
  academicYear: string;
}
