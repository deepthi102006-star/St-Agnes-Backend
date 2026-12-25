
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {StudentModel} from "./student.model";

// Get Firestore only when a function is called.
function getDb() {
  return getFirestore();
}

export interface CreateStudentInput {
  studentId: string;
  uid: string;
  name: string;
  email: string;
  departmentId: string;
  semester: number;
  section?: string;
  rollNumber: string;
}

// Create student record without duplicate student IDs or Firebase accounts
export async function createStudent(
  data: CreateStudentInput
): Promise<void> {
  const db = getDb();
  const studentRef = db.collection("students").doc(data.studentId);

  await db.runTransaction(async (transaction) => {
    const existingStudent = await transaction.get(
      db.collection("students")
        .where("uid", "==", data.uid)
        .limit(1)
    );

    if (!existingStudent.empty) {
      throw new Error("A student record already exists for this account.");
    }

    const now = Timestamp.now();

    const student: StudentModel = {
      ...data,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      departmentId: data.departmentId.trim(),
      rollNumber: data.rollNumber.trim(),
      ...(data.section?.trim() ?
        {section: data.section.trim()} :
        {}),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    transaction.create(studentRef, student);
  });
}

// Get student by ID
export async function getStudent(
  studentId: string
): Promise<StudentModel | null> {
  const doc = await getDb()
    .collection("students")
    .doc(studentId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return doc.data() as StudentModel;
}

// Get all students
export async function getAllStudents(): Promise<StudentModel[]> {
  const snapshot = await getDb()
    .collection("students")
    .get();

  return snapshot.docs.map(
    (doc) => doc.data() as StudentModel
  );
}

// Update student status
export async function updateStudentStatus(
  studentId: string,
  isActive: boolean
): Promise<void> {
  await getDb()
    .collection("students")
    .doc(studentId)
    .update({
      isActive,
      updatedAt: Timestamp.now(),
    });
}
