
import {Timestamp} from "firebase-admin/firestore";

export type UserRole =
  | "admin"
  | "department"
  | "staff"
  | "student";

export interface UserModel {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
