import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {FeeModel, FeePaymentModel, FeeStatus} from "./fee.model";
import {getStudent} from "../students/student.service";

function getDb() {
  return getFirestore();
}

export interface CreateFeeInput {
  studentId: string;
  feeType: string;
  totalAmount: number;
  dueDate: string;
}

function calculateStatus(
  paidAmount: number,
  totalAmount: number,
  dueDate: Timestamp
): FeeStatus {
  if (paidAmount >= totalAmount) return "paid";
  if (dueDate.toMillis() < Date.now()) return "overdue";
  if (paidAmount > 0) return "partially_paid";
  return "pending";
}

export async function createFeeRecord(
  data: CreateFeeInput
): Promise<string> {
  if (!data.studentId || !data.feeType?.trim()) {
    throw new Error("Student ID and fee type are required.");
  }

  if (
    typeof data.totalAmount !== "number" ||
    !Number.isFinite(data.totalAmount) ||
    data.totalAmount <= 0
  ) {
    throw new Error("Fee amount must be greater than zero.");
  }

  const dueDateValue = new Date(data.dueDate);

  if (!data.dueDate || Number.isNaN(dueDateValue.getTime())) {
    throw new Error("A valid due date is required.");
  }

  const student = await getStudent(data.studentId);

  if (!student || !student.isActive) {
    throw new Error("Active student record not found.");
  }

  const db = getDb();
  const feeRef = db.collection("fees").doc();
  const now = Timestamp.now();
  const dueDate = Timestamp.fromDate(dueDateValue);

  const fee: FeeModel = {
    feeId: feeRef.id,
    studentId: student.studentId,
    studentUid: student.uid,
    departmentId: student.departmentId,
    feeType: data.feeType.trim(),
    totalAmount: data.totalAmount,
    paidAmount: 0,
    balanceAmount: data.totalAmount,
    dueDate,
    status: calculateStatus(0, data.totalAmount, dueDate),
    createdAt: now,
    updatedAt: now,
  };

  await feeRef.set(fee);
  return feeRef.id;
}

export async function getStudentFees(
  studentUid: string
): Promise<FeeModel[]> {
  if (!studentUid) {
    throw new Error("Student login is required.");
  }

  const snapshot = await getDb()
    .collection("fees")
    .where("studentUid", "==", studentUid)
    .get();

  return snapshot.docs.map((doc) => doc.data() as FeeModel);
}

export async function getAllFees(): Promise<FeeModel[]> {
  const snapshot = await getDb().collection("fees").get();

  return snapshot.docs.map((doc) => doc.data() as FeeModel);
}

export async function recordFeePayment(
  feeId: string,
  amount: number,
  paymentMethod: string,
  transactionReference: string | undefined,
  recordedBy: string
): Promise<string> {
  if (!feeId || !recordedBy) {
    throw new Error("Fee ID and recorder are required.");
  }

  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error("Payment amount must be greater than zero.");
  }

  if (!paymentMethod?.trim()) {
    throw new Error("Payment method is required.");
  }

  const db = getDb();
  const feeRef = db.collection("fees").doc(feeId);
  const paymentRef = db.collection("feePayments").doc();
  const now = Timestamp.now();

  await db.runTransaction(async (transaction) => {
    const feeSnapshot = await transaction.get(feeRef);

    if (!feeSnapshot.exists) {
      throw new Error("Fee record not found.");
    }

    const fee = feeSnapshot.data() as FeeModel;

    if (amount > fee.balanceAmount) {
      throw new Error("Payment cannot exceed the remaining balance.");
    }

    const newPaidAmount = fee.paidAmount + amount;
    const newBalance = fee.totalAmount - newPaidAmount;

    transaction.update(feeRef, {
      paidAmount: newPaidAmount,
      balanceAmount: newBalance,
      status: calculateStatus(newPaidAmount, fee.totalAmount, fee.dueDate),
      updatedAt: now,
    });

    const payment: FeePaymentModel = {
      paymentId: paymentRef.id,
      feeId,
      studentId: fee.studentId,
      studentUid: fee.studentUid,
      amount,
      paymentMethod: paymentMethod.trim(),
      transactionReference: transactionReference?.trim() || undefined,
      recordedBy,
      createdAt: now,
    };

    transaction.set(paymentRef, payment);
  });

  return paymentRef.id;
}

export async function getStudentPaymentHistory(
  studentUid: string
): Promise<FeePaymentModel[]> {
  if (!studentUid) {
    throw new Error("Student login is required.");
  }

  const snapshot = await getDb()
    .collection("feePayments")
    .where("studentUid", "==", studentUid)
    .get();

  return snapshot.docs.map((doc) => doc.data() as FeePaymentModel);
}
