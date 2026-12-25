
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {DepartmentModel} from "./department.model";

// Get Firestore only when a function is called.
function getDb() {
  return getFirestore();
}

export interface CreateDepartmentInput {
  departmentName: string;
  departmentCode: string;
  hodName?: string;
}

// Create department without overwriting an existing department
export async function createDepartment(
  departmentId: string,
  data: CreateDepartmentInput
): Promise<void> {
  const now = Timestamp.now();

  const department: DepartmentModel = {
    departmentId,
    departmentName: data.departmentName.trim(),
    departmentCode: data.departmentCode.trim().toUpperCase(),
    ...(data.hodName?.trim() ?
      {hodName: data.hodName.trim()} :
      {}),
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  await getDb()
    .collection("departments")
    .doc(departmentId)
    .create(department);
}

// Get department
export async function getDepartment(
  departmentId: string
): Promise<DepartmentModel | null> {
  const doc = await getDb()
    .collection("departments")
    .doc(departmentId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return doc.data() as DepartmentModel;
}

// Get all departments
export async function getAllDepartments(): Promise<DepartmentModel[]> {
  const snapshot = await getDb()
    .collection("departments")
    .get();

  return snapshot.docs.map(
    (doc) => doc.data() as DepartmentModel
  );
}

// Update department status
export async function updateDepartmentStatus(
  departmentId: string,
  isActive: boolean
): Promise<void> {
  await getDb()
    .collection("departments")
    .doc(departmentId)
    .update({
      isActive,
      updatedAt: Timestamp.now(),
    });
}
