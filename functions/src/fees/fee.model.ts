import {Timestamp} from "firebase-admin/firestore";

export type FeeStatus = "pending" | "partially_paid" | "paid" | "overdue";

export interface FeeModel {
  feeId: string;
  studentId: string;
  studentUid: string;
  departmentId: string;
  feeType: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: Timestamp;
  status: FeeStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FeePaymentModel {
  paymentId: string;
  feeId: string;
  studentId: string;
  studentUid: string;
  amount: number;
  paymentMethod: string;
  transactionReference?: string;
  recordedBy: string;
  createdAt: Timestamp;
}
