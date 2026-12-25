import {Timestamp} from "firebase-admin/firestore";

export interface DepartmentModel {
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  hodName?: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
