import {Timestamp} from "firebase-admin/firestore";

export interface StaffModel {
  staffId: string;
  uid: string;
  name: string;
  email: string;
  departmentId: string;
  designation: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
