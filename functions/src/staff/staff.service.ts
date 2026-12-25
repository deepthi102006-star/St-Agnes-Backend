
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {StaffModel} from "./staff.model";

// Get Firestore only when a function is called.
function getDb() {
  return getFirestore();
}

export interface CreateStaffInput {
  staffId: string;
  uid: string;
  name: string;
  email: string;
  departmentId: string;
  designation: string;
}

// Create staff record without duplicate staff IDs or Firebase accounts
export async function createStaff(
  data: CreateStaffInput
): Promise<void> {
  const db = getDb();
  const staffRef = db.collection("staff").doc(data.staffId);

  await db.runTransaction(async (transaction) => {
    const existingStaff = await transaction.get(
      db.collection("staff")
        .where("uid", "==", data.uid)
        .limit(1)
    );

    if (!existingStaff.empty) {
      throw new Error("A staff record already exists for this account.");
    }

    const now = Timestamp.now();

    const staff: StaffModel = {
      ...data,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      departmentId: data.departmentId.trim(),
      designation: data.designation.trim(),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    transaction.create(staffRef, staff);
  });
}

// Get staff by ID
export async function getStaff(
  staffId: string
): Promise<StaffModel | null> {
  const doc = await getDb().collection("staff").doc(staffId).get();

  if (!doc.exists) {
    return null;
  }

  return doc.data() as StaffModel;
}

// Get all staff
export async function getAllStaff(): Promise<StaffModel[]> {
  const snapshot = await getDb().collection("staff").get();

  return snapshot.docs.map(
    (doc) => doc.data() as StaffModel
  );
}

// Update staff status
export async function updateStaffStatus(
  staffId: string,
  isActive: boolean
): Promise<void> {
  await getDb().collection("staff").doc(staffId).update({
    isActive,
    updatedAt: Timestamp.now(),
  });
}
