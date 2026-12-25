import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  StudentRiskModel,
  AcademicRiskLevel,
} from "./risk.model";

export async function generateStudentRiskReports():
  Promise<StudentRiskModel[]> {
  const db = getFirestore();

  const [studentsSnapshot, attendanceSnapshot] = await Promise.all([
    db.collection("students")
      .where("isActive", "==", true)
      .get(),
    db.collection("attendance").get(),
  ]);

  const attendanceByStudent = new Map<string, {
    totalClasses: number;
    attendedClasses: number;
  }>();

  for (const doc of attendanceSnapshot.docs) {
    const record = doc.data();
    const studentId = record.studentId as string;

    if (!studentId) continue;

    const current = attendanceByStudent.get(studentId) ?? {
      totalClasses: 0,
      attendedClasses: 0,
    };

    current.totalClasses++;

    if (record.status === "present" || record.status === "late") {
      current.attendedClasses++;
    }

    attendanceByStudent.set(studentId, current);
  }

  const reports: StudentRiskModel[] = [];

  for (const doc of studentsSnapshot.docs) {
    const student = doc.data();
    const studentId = student.studentId || doc.id;

    const attendance = attendanceByStudent.get(studentId) ?? {
      totalClasses: 0,
      attendedClasses: 0,
    };

    const attendancePercentage =
      attendance.totalClasses === 0 ?
        0 :
        Number(
          (
            (attendance.attendedClasses / attendance.totalClasses) * 100
          ).toFixed(2)
        );

    const reasons: string[] = [];
    let riskLevel: AcademicRiskLevel;

    if (attendance.totalClasses === 0) {
      riskLevel = "medium";
      reasons.push("No attendance records are available yet.");
    } else if (attendancePercentage < 75) {
      riskLevel = "high";
      reasons.push("Attendance is below the 75% requirement.");
    } else if (attendancePercentage < 85) {
      riskLevel = "medium";
      reasons.push("Attendance is close to the 75% requirement.");
    } else {
      riskLevel = "low";
      reasons.push("Attendance is currently at a satisfactory level.");
    }

    reports.push({
      studentId,
      uid: student.uid,
      departmentId: student.departmentId,
      semester: student.semester,
      attendancePercentage,
      totalClasses: attendance.totalClasses,
      attendedClasses: attendance.attendedClasses,
      riskLevel,
      reasons,
      calculatedAt: Timestamp.now(),
    });
  }

  return reports;
}
