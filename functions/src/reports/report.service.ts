import {getFirestore} from "firebase-admin/firestore";

export interface AdminReport {
  totalStudents: number;
  activeStudents: number;
  totalStaff: number;
  activeStaff: number;
  totalAttendanceRecords: number;
  presentRecords: number;
  absentRecords: number;
  lateRecords: number;
  attendancePercentage: number;
  totalResults: number;
  publishedResults: number;
  unpublishedResults: number;
}

export async function generateAdminReport(): Promise<AdminReport> {
  const db = getFirestore();

  const [
    studentsSnapshot,
    staffSnapshot,
    attendanceSnapshot,
    resultsSnapshot,
  ] = await Promise.all([
    db.collection("students").get(),
    db.collection("staff").get(),
    db.collection("attendance").get(),
    db.collection("results").get(),
  ]);

  const totalStudents = studentsSnapshot.size;
  const activeStudents = studentsSnapshot.docs.filter(
    (doc) => doc.data().isActive === true
  ).length;

  const totalStaff = staffSnapshot.size;
  const activeStaff = staffSnapshot.docs.filter(
    (doc) => doc.data().isActive === true
  ).length;

  const attendanceRecords = attendanceSnapshot.docs.map(
    (doc) => doc.data()
  );

  const presentRecords = attendanceRecords.filter(
    (record) => record.status === "present"
  ).length;

  const lateRecords = attendanceRecords.filter(
    (record) => record.status === "late"
  ).length;

  const absentRecords = attendanceRecords.filter(
    (record) => record.status === "absent"
  ).length;

  const totalAttendanceRecords = attendanceRecords.length;
  const attendedRecords = presentRecords + lateRecords;

  const attendancePercentage =
    totalAttendanceRecords === 0 ?
      0 :
      Number(
        ((attendedRecords / totalAttendanceRecords) * 100).toFixed(2)
      );

  const totalResults = resultsSnapshot.size;
  const publishedResults = resultsSnapshot.docs.filter(
    (doc) => doc.data().published === true
  ).length;

  return {
    totalStudents,
    activeStudents,
    totalStaff,
    activeStaff,
    totalAttendanceRecords,
    presentRecords,
    absentRecords,
    lateRecords,
    attendancePercentage,
    totalResults,
    publishedResults,
    unpublishedResults: totalResults - publishedResults,
  };
}
