import {createHash, randomBytes} from "crypto";
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  CampusAccessModel,
  CampusAccessLogModel,
} from "./campus-access.model";

function getDb() {
  return getFirestore();
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function generateStudentQrToken(
  studentUid: string
): Promise<{ token: string; expiresAt: Timestamp }> {
  if (!studentUid) {
    throw new Error("Student login is required.");
  }

  const db = getDb();

  const studentSnapshot = await db
    .collection("students")
    .where("uid", "==", studentUid)
    .limit(1)
    .get();

  if (studentSnapshot.empty) {
    throw new Error("Student record not found.");
  }

  const student = studentSnapshot.docs[0].data();

  if (student.isActive !== true) {
    throw new Error("Student account is inactive.");
  }

  const token = randomBytes(32).toString("hex");
  const now = Timestamp.now();
  const expiresAt = Timestamp.fromMillis(
    now.toMillis() + 5 * 60 * 1000
  );

  const accessRef = db.collection("campusAccess").doc();
  const access: CampusAccessModel = {
    accessId: accessRef.id,
    studentUid,
    studentId: student.studentId,
    tokenHash: hashToken(token),
    isActive: true,
    createdAt: now,
    expiresAt,
  };

  await db.runTransaction(async (transaction) => {
    const previousTokens = await transaction.get(
      db.collection("campusAccess")
        .where("studentUid", "==", studentUid)
        .where("isActive", "==", true)
    );

    previousTokens.docs.forEach((doc) => {
      transaction.update(doc.ref, {isActive: false});
    });

    transaction.create(accessRef, access);
  });

  return {token, expiresAt};
}

export async function recordCampusAccess(
  token: string,
  accessType: "entry" | "exit"
): Promise<string> {
  if (!token || !["entry", "exit"].includes(accessType)) {
    throw new Error("A valid QR token and access type are required.");
  }

  const db = getDb();
  const tokenHash = hashToken(token);

  const accessSnapshot = await db
    .collection("campusAccess")
    .where("tokenHash", "==", tokenHash)
    .where("isActive", "==", true)
    .limit(1)
    .get();

  if (accessSnapshot.empty) {
    throw new Error("QR token is invalid or expired.");
  }

  const accessDoc = accessSnapshot.docs[0];
  const access = accessDoc.data() as CampusAccessModel;

  if (access.expiresAt.toMillis() <= Date.now()) {
    await accessDoc.ref.update({isActive: false});
    throw new Error("QR token has expired.");
  }

  const studentSnapshot = await db
    .collection("students")
    .doc(access.studentId)
    .get();

  if (!studentSnapshot.exists || studentSnapshot.data()?.isActive !== true) {
    throw new Error("Student account is inactive or unavailable.");
  }

  const logRef = db.collection("campusAccessLogs").doc();
  const log: CampusAccessLogModel = {
    logId: logRef.id,
    studentUid: access.studentUid,
    studentId: access.studentId,
    accessType,
    recordedAt: Timestamp.now(),
  };

  await db.runTransaction(async (transaction) => {
    const latestAccess = await transaction.get(accessDoc.ref);

    if (
      !latestAccess.exists ||
      latestAccess.data()?.isActive !== true ||
      latestAccess.data()?.expiresAt.toMillis() <= Date.now()
    ) {
      throw new Error("QR token is no longer valid.");
    }

    transaction.create(logRef, log);
    transaction.update(accessDoc.ref, {isActive: false});
  });

  return logRef.id;
}
