import {Timestamp} from "firebase-admin/firestore";

export interface CampusAccessModel {
  accessId: string;
  studentUid: string;
  studentId: string;
  tokenHash: string;
  isActive: boolean;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface CampusAccessLogModel {
  logId: string;
  studentUid: string;
  studentId: string;
  accessType: "entry" | "exit";
  recordedAt: Timestamp;
}
