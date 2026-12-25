
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  ResultModel,
  CreateResultInput,
} from "./result.model";

// Initialize Firestore when needed
function getDb() {
  return getFirestore();
}

// Create a student result
export async function createResult(
  data: CreateResultInput
): Promise<void> {
  if (
    !data.studentId?.trim() ||
    !data.uid?.trim() ||
    !data.departmentId?.trim() ||
    !data.subjectId?.trim() ||
    !data.subjectName?.trim() ||
    !data.academicYear?.trim()
  ) {
    throw new Error("Required result details are missing.");
  }

  if (
    !Number.isInteger(data.semester) ||
    data.semester < 1 ||
    data.semester > 12
  ) {
    throw new Error("Invalid semester.");
  }

  if (
    !Number.isFinite(data.marksObtained) ||
    !Number.isFinite(data.maximumMarks) ||
    data.maximumMarks <= 0 ||
    data.marksObtained < 0 ||
    data.marksObtained > data.maximumMarks
  ) {
    throw new Error("Invalid marks.");
  }

  if (!["internal", "semester"].includes(data.examType)) {
    throw new Error("Invalid exam type.");
  }

  const resultId =
    `${data.studentId}_${data.subjectId}_${data.examType}_${data.academicYear}`
      .replace(/[^a-zA-Z0-9_-]/g, "_");

  const db = getDb();
  const resultRef = db.collection("results").doc(resultId);

  await db.runTransaction(async (transaction) => {
    const existingResult = await transaction.get(resultRef);

    if (existingResult.exists) {
      throw new Error("Result already exists for this exam.");
    }

    const now = Timestamp.now();

    const result: ResultModel = {
      ...data,
      resultId,
      published: false,
      createdAt: now,
      updatedAt: now,
    };

    transaction.set(resultRef, result);
  });
}

// Get published results for one student
export async function getStudentResults(
  studentId: string
): Promise<ResultModel[]> {
  if (!studentId?.trim()) {
    throw new Error("A valid student ID is required.");
  }

  const snapshot = await getDb()
    .collection("results")
    .where("studentId", "==", studentId)
    .where("published", "==", true)
    .get();

  return snapshot.docs.map(
    (document) => document.data() as ResultModel
  );
}

// Get results for a department and semester
export async function getDepartmentResults(
  departmentId: string,
  semester: number
): Promise<ResultModel[]> {
  if (
    !departmentId?.trim() ||
    !Number.isInteger(semester) ||
    semester < 1 ||
    semester > 12
  ) {
    throw new Error("Valid department and semester are required.");
  }

  const snapshot = await getDb()
    .collection("results")
    .where("departmentId", "==", departmentId)
    .where("semester", "==", semester)
    .get();

  return snapshot.docs.map(
    (document) => document.data() as ResultModel
  );
}

// Publish or unpublish a result
export async function updateResultPublication(
  resultId: string,
  published: boolean
): Promise<void> {
  if (!resultId?.trim() || typeof published !== "boolean") {
    throw new Error("Valid result ID and publication status are required.");
  }

  const db = getDb();
  const resultRef = db.collection("results").doc(resultId);

  await db.runTransaction(async (transaction) => {
    const result = await transaction.get(resultRef);

    if (!result.exists) {
      throw new Error("Result not found.");
    }

    transaction.update(resultRef, {
      published,
      updatedAt: Timestamp.now(),
    });
  });
}
