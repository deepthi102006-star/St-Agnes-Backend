"use strict";
Object.defineProperty(exports, "__esModule", {value: true});
exports.setResultPublication = exports.listDepartmentResults = exports.getMyResults = exports.addResult = exports.getStudentAttendanceSummary = exports.getDepartmentAttendance = exports.getStudentAttendanceRecords = exports.markAttendance = exports.setStaffStatus = exports.listStaff = exports.getStaffRecord = exports.addStaff = exports.setStudentStatus = exports.listStudents = exports.getStudentRecord = exports.addStudent = exports.setDepartmentStatus = exports.listDepartments = exports.addDepartment = exports.setAccountStatus = exports.createAccount = void 0;
const app_1 = require("firebase-admin/app");
const firebase_functions_1 = require("firebase-functions");
const https_1 = require("firebase-functions/v2/https");
const auth_service_1 = require("./authentication/auth.service");
const user_service_1 = require("./users/user.service");
const department_service_1 = require("./departments/department.service");
const student_service_1 = require("./students/student.service");
const staff_service_1 = require("./staff/staff.service");
const attendance_service_1 = require("./attendance/attendance.service");
const result_service_1 = require("./results/result.service");
const notification_service_1 = require("./notifications/notification.service");
const complaint_service_1 = require("./complaints/complaint.service");
const feedback_service_1 = require("./feedback/feedback.service");
const fee_service_1 = require("./fees/fee.service");
const campus_access_service_1 = require("./campus-access/campus-access.service");
(0, app_1.initializeApp)();
(0, firebase_functions_1.setGlobalOptions)({
  maxInstances: 10,
});
// ------------------------------------------
// COMMON SECURITY HELPERS
// ------------------------------------------
function verifyAdmin(request) {
  if (!request.auth) {
    throw new https_1.HttpsError("unauthenticated", "Please log in first.");
  }
  if (request.auth.token.role !== "admin") {
    throw new https_1.HttpsError("permission-denied", "Only admins can perform this action.");
  }
}
function verifySignedIn(request) {
  if (!request.auth) {
    throw new https_1.HttpsError("unauthenticated", "Please log in first.");
  }
}
function verifyStudentAccess(request, student) {
  verifySignedIn(request);
  const role = request.auth.token.role;
  if (role === "admin") {
    return;
  }
  if (role !== "student" ||
        student.uid !== request.auth.uid) {
    throw new https_1.HttpsError("permission-denied", "You can only access your own records.");
  }
}
function verifyStaffAccess(request, staff) {
  verifySignedIn(request);
  const role = request.auth.token.role;
  if (role === "admin") {
    return;
  }
  if (role !== "staff" ||
        staff.uid !== request.auth.uid) {
    throw new https_1.HttpsError("permission-denied", "You can only access your own staff record.");
  }
}
// ------------------------------------------
// 1. CREATE ACCOUNT
// ------------------------------------------
exports.createAccount = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {email, password, name, role: rawRole, departmentId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  const allowedRoles = [
    "student",
    "staff",
    "department",
  ];
  if (typeof email !== "string" ||
        typeof password !== "string" ||
        typeof name !== "string" ||
        typeof rawRole !== "string" ||
        !email.trim() ||
        !password ||
        !name.trim() ||
        !allowedRoles.includes(rawRole)) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid account details.");
  }
  if (departmentId !== undefined &&
        typeof departmentId !== "string") {
    throw new https_1.HttpsError("invalid-argument", "Invalid department ID.");
  }
  let uid;
  try {
    const user = await (0, auth_service_1.createAuthUser)(email.trim(), password, name.trim());
    uid = user.uid;
    await (0, user_service_1.createUserProfile)(uid, Object.assign({email: email.trim(), name: name.trim(), role: rawRole}, ((departmentId === null || departmentId === void 0 ? void 0 : departmentId.trim()) ?
      {departmentId: departmentId.trim()} :
      {})));
    return {
      success: true,
      uid,
      message: "Account created successfully.",
    };
  } catch (error) {
    if (uid) {
      try {
        await (0, auth_service_1.deleteAuthUser)(uid);
      } catch (cleanupError) {
        console.error("Account cleanup failed:", cleanupError);
      }
    }
    console.error("Account creation failed:", error);
    throw new https_1.HttpsError("internal", error instanceof Error ?
      error.message :
      "Account creation failed.");
  }
});
// ------------------------------------------
// 2. UPDATE ACCOUNT STATUS
// ------------------------------------------
exports.setAccountStatus = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {uid, isActive} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof uid !== "string" ||
        !uid.trim() ||
        typeof isActive !== "boolean") {
    throw new https_1.HttpsError("invalid-argument", "Valid UID and account status are required.");
  }
  try {
    await (0, user_service_1.updateUserStatus)(uid.trim(), isActive);
    await (0, auth_service_1.updateAuthUserStatus)(uid.trim(), isActive);
    return {
      success: true,
      uid: uid.trim(),
      isActive,
      message: "Account status updated successfully.",
    };
  } catch (error) {
    console.error("Account status update failed:", error);
    throw new https_1.HttpsError("internal", "Unable to update account status.");
  }
});
// ------------------------------------------
// 3. ADD DEPARTMENT
// ------------------------------------------
exports.addDepartment = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {departmentId, departmentName, departmentCode, hodName} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof departmentId !== "string" ||
        typeof departmentName !== "string" ||
        typeof departmentCode !== "string" ||
        !departmentId.trim() ||
        !departmentName.trim() ||
        !departmentCode.trim() ||
        (hodName !== undefined &&
            typeof hodName !== "string")) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid department details.");
  }
  try {
    await (0, department_service_1.createDepartment)(departmentId.trim(), Object.assign({departmentName: departmentName.trim(), departmentCode: departmentCode.trim()}, ((hodName === null || hodName === void 0 ? void 0 : hodName.trim()) ?
      {hodName: hodName.trim()} :
      {})));
    return {
      success: true,
      departmentId: departmentId.trim(),
      message: "Department added successfully.",
    };
  } catch (error) {
    console.error("Department creation failed:", error);
    throw new https_1.HttpsError("already-exists", "Department could not be created. Check whether it already exists.");
  }
});
// ------------------------------------------
// 4. LIST DEPARTMENTS
// ------------------------------------------
exports.listDepartments = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);
  const departments = await (0, department_service_1.getAllDepartments)();
  return {
    success: true,
    departments,
  };
});
// ------------------------------------------
// 5. UPDATE DEPARTMENT STATUS
// ------------------------------------------
exports.setDepartmentStatus = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {departmentId, isActive} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof departmentId !== "string" ||
        !departmentId.trim() ||
        typeof isActive !== "boolean") {
    throw new https_1.HttpsError("invalid-argument", "Valid department ID and status are required.");
  }
  try {
    await (0, department_service_1.updateDepartmentStatus)(departmentId.trim(), isActive);
    return {
      success: true,
      departmentId: departmentId.trim(),
      isActive,
      message: "Department status updated.",
    };
  } catch (error) {
    console.error("Department status update failed:", error);
    throw new https_1.HttpsError("not-found", "Department not found or could not be updated.");
  }
});
// ------------------------------------------
// 6. ADD STUDENT
// ------------------------------------------
exports.addStudent = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {studentId, uid, name, email, departmentId, semester, section, rollNumber} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        typeof uid !== "string" ||
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof departmentId !== "string" ||
        typeof semester !== "number" ||
        typeof rollNumber !== "string" ||
        !studentId.trim() ||
        !uid.trim() ||
        !name.trim() ||
        !email.trim() ||
        !departmentId.trim() ||
        !Number.isInteger(semester) ||
        semester < 1 ||
        semester > 8 ||
        !rollNumber.trim() ||
        (section !== undefined &&
            typeof section !== "string")) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid student details.");
  }
  try {
    const department = await (0, department_service_1.getDepartment)(departmentId.trim());
    if (!department || !department.isActive) {
      throw new https_1.HttpsError("failed-precondition", "Active department not found.");
    }
    await (0, user_service_1.validateUserAccount)(uid.trim(), "student", email.trim());
    await (0, student_service_1.createStudent)(Object.assign(Object.assign({studentId: studentId.trim(), uid: uid.trim(), name: name.trim(), email: email.trim(), departmentId: departmentId.trim(), semester}, ((section === null || section === void 0 ? void 0 : section.trim()) ?
      {section: section.trim()} :
      {})), {rollNumber: rollNumber.trim()}));
    return {
      success: true,
      studentId: studentId.trim(),
      message: "Student added successfully.",
    };
  } catch (error) {
    if (error instanceof https_1.HttpsError) {
      throw error;
    }
    console.error("Student creation failed:", error);
    throw new https_1.HttpsError("failed-precondition", error instanceof Error ?
      error.message :
      "Student could not be created.");
  }
});
// ------------------------------------------
// 7. GET STUDENT RECORD
// ------------------------------------------
exports.getStudentRecord = (0, https_1.onCall)(async (request) => {
  let _a;
  verifySignedIn(request);
  const {studentId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        !studentId.trim()) {
    throw new https_1.HttpsError("invalid-argument", "Student ID is required.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student || !student.isActive) {
    throw new https_1.HttpsError("not-found", "Active student record not found.");
  }
  verifyStudentAccess(request, student);
  return {
    success: true,
    student,
  };
});
// ------------------------------------------
// 8. LIST STUDENTS
// ------------------------------------------
exports.listStudents = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);
  const students = await (0, student_service_1.getAllStudents)();
  return {
    success: true,
    students,
  };
});
// ------------------------------------------
// 9. UPDATE STUDENT STATUS
// ------------------------------------------
exports.setStudentStatus = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {studentId, isActive} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        !studentId.trim() ||
        typeof isActive !== "boolean") {
    throw new https_1.HttpsError("invalid-argument", "Valid student ID and status are required.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student) {
    throw new https_1.HttpsError("not-found", "Student not found.");
  }
  try {
    await (0, student_service_1.updateStudentStatus)(studentId.trim(), isActive);
    await (0, user_service_1.updateUserStatus)(student.uid, isActive);
    await (0, auth_service_1.updateAuthUserStatus)(student.uid, isActive);
    return {
      success: true,
      studentId: studentId.trim(),
      isActive,
      message: "Student status updated.",
    };
  } catch (error) {
    console.error("Student status update failed:", error);
    throw new https_1.HttpsError("internal", "Unable to update student status.");
  }
});
// ------------------------------------------
// 10. ADD STAFF
// ------------------------------------------
exports.addStaff = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {staffId, uid, name, email, departmentId, designation} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof staffId !== "string" ||
        typeof uid !== "string" ||
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof departmentId !== "string" ||
        typeof designation !== "string" ||
        !staffId.trim() ||
        !uid.trim() ||
        !name.trim() ||
        !email.trim() ||
        !departmentId.trim() ||
        !designation.trim()) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid staff details.");
  }
  try {
    const department = await (0, department_service_1.getDepartment)(departmentId.trim());
    if (!department || !department.isActive) {
      throw new https_1.HttpsError("failed-precondition", "Active department not found.");
    }
    await (0, user_service_1.validateUserAccount)(uid.trim(), "staff", email.trim());
    await (0, staff_service_1.createStaff)({
      staffId: staffId.trim(),
      uid: uid.trim(),
      name: name.trim(),
      email: email.trim(),
      departmentId: departmentId.trim(),
      designation: designation.trim(),
    });
    return {
      success: true,
      staffId: staffId.trim(),
      message: "Staff member added successfully.",
    };
  } catch (error) {
    if (error instanceof https_1.HttpsError) {
      throw error;
    }
    console.error("Staff creation failed:", error);
    throw new https_1.HttpsError("failed-precondition", error instanceof Error ?
      error.message :
      "Staff could not be created.");
  }
});
// ------------------------------------------
// 11. GET STAFF RECORD
// ------------------------------------------
exports.getStaffRecord = (0, https_1.onCall)(async (request) => {
  let _a;
  verifySignedIn(request);
  const {staffId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof staffId !== "string" ||
        !staffId.trim()) {
    throw new https_1.HttpsError("invalid-argument", "Staff ID is required.");
  }
  const staff = await (0, staff_service_1.getStaff)(staffId.trim());
  if (!staff || !staff.isActive) {
    throw new https_1.HttpsError("not-found", "Active staff record not found.");
  }
  verifyStaffAccess(request, staff);
  return {
    success: true,
    staff,
  };
});
// ------------------------------------------
// 12. LIST STAFF
// ------------------------------------------
exports.listStaff = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);
  const staff = await (0, staff_service_1.getAllStaff)();
  return {
    success: true,
    staff,
  };
});
// ------------------------------------------
// 13. UPDATE STAFF STATUS
// ------------------------------------------
exports.setStaffStatus = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {staffId, isActive} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof staffId !== "string" ||
        !staffId.trim() ||
        typeof isActive !== "boolean") {
    throw new https_1.HttpsError("invalid-argument", "Valid staff ID and status are required.");
  }
  const staff = await (0, staff_service_1.getStaff)(staffId.trim());
  if (!staff) {
    throw new https_1.HttpsError("not-found", "Staff member not found.");
  }
  try {
    await (0, staff_service_1.updateStaffStatus)(staffId.trim(), isActive);
    await (0, user_service_1.updateUserStatus)(staff.uid, isActive);
    await (0, auth_service_1.updateAuthUserStatus)(staff.uid, isActive);
    return {
      success: true,
      staffId: staffId.trim(),
      isActive,
      message: "Staff status updated.",
    };
  } catch (error) {
    console.error("Staff status update failed:", error);
    throw new https_1.HttpsError("internal", "Unable to update staff status.");
  }
});
// ------------------------------------------
// 14. MARK ATTENDANCE
// ------------------------------------------
exports.markAttendance = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {studentId, subjectId, date, status} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        typeof subjectId !== "string" ||
        typeof date !== "string" ||
        !studentId.trim() ||
        !subjectId.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !["present", "absent", "late"].includes(status)) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid attendance details.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student || !student.isActive) {
    throw new https_1.HttpsError("not-found", "Active student not found.");
  }
  try {
    await (0, attendance_service_1.createAttendance)({
      studentId: student.studentId,
      uid: student.uid,
      departmentId: student.departmentId,
      semester: student.semester,
      subjectId: subjectId.trim(),
      date,
      status,
      markedBy: request.auth.uid,
    });
    return {
      success: true,
      studentId: student.studentId,
      message: "Attendance marked successfully.",
    };
  } catch (error) {
    console.error("Attendance creation failed:", error);
    throw new https_1.HttpsError("already-exists", "Attendance could not be marked. Check whether it already exists.");
  }
});
// ------------------------------------------
// 15. GET STUDENT ATTENDANCE RECORDS
// ------------------------------------------
exports.getStudentAttendanceRecords = (0, https_1.onCall)(async (request) => {
  let _a;
  verifySignedIn(request);
  const {studentId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        !studentId.trim()) {
    throw new https_1.HttpsError("invalid-argument", "Student ID is required.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student || !student.isActive) {
    throw new https_1.HttpsError("not-found", "Active student not found.");
  }
  verifyStudentAccess(request, student);
  const records = await (0, attendance_service_1.getStudentAttendance)(student.studentId);
  return {
    success: true,
    records,
  };
});
// ------------------------------------------
// 16. GET DEPARTMENT ATTENDANCE
// ------------------------------------------
exports.getDepartmentAttendance = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {departmentId, date} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof departmentId !== "string" ||
        typeof date !== "string" ||
        !departmentId.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new https_1.HttpsError("invalid-argument", "Valid department ID and date are required.");
  }
  const records = await (0, attendance_service_1.getDepartmentAttendanceByDate)(departmentId.trim(), date);
  return {
    success: true,
    records,
  };
});
// ------------------------------------------
// 17. GET STUDENT ATTENDANCE SUMMARY
// ------------------------------------------
exports.getStudentAttendanceSummary = (0, https_1.onCall)(async (request) => {
  let _a;
  verifySignedIn(request);
  const {studentId, subjectId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        !studentId.trim() ||
        (subjectId !== undefined &&
            typeof subjectId !== "string")) {
    throw new https_1.HttpsError("invalid-argument", "Valid student ID is required.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student || !student.isActive) {
    throw new https_1.HttpsError("not-found", "Active student not found.");
  }
  verifyStudentAccess(request, student);
  const summary = await (0, attendance_service_1.calculateStudentAttendance)(student.studentId, (subjectId === null || subjectId === void 0 ? void 0 : subjectId.trim()) || undefined);
  return {
    success: true,
    summary,
  };
});
// ------------------------------------------
// 18. ADD RESULT
// ------------------------------------------
exports.addResult = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {studentId, subjectId, subjectName, examType, marksObtained, maximumMarks, grade, academicYear} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        typeof subjectId !== "string" ||
        typeof subjectName !== "string" ||
        typeof examType !== "string" ||
        typeof marksObtained !== "number" ||
        typeof maximumMarks !== "number" ||
        typeof grade !== "string" ||
        typeof academicYear !== "string" ||
        !studentId.trim() ||
        !subjectId.trim() ||
        !subjectName.trim() ||
        !grade.trim() ||
        !academicYear.trim() ||
        !["internal", "semester"].includes(examType) ||
        !Number.isFinite(marksObtained) ||
        !Number.isFinite(maximumMarks) ||
        maximumMarks <= 0 ||
        marksObtained < 0 ||
        marksObtained > maximumMarks) {
    throw new https_1.HttpsError("invalid-argument", "Please provide valid result details.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student || !student.isActive) {
    throw new https_1.HttpsError("not-found", "Active student record not found.");
  }
  try {
    await (0, result_service_1.createResult)({
      studentId: student.studentId,
      uid: student.uid,
      departmentId: student.departmentId,
      semester: student.semester,
      subjectId: subjectId.trim(),
      subjectName: subjectName.trim(),
      examType: examType,
      marksObtained,
      maximumMarks,
      grade: grade.trim(),
      academicYear: academicYear.trim(),
    });
    return {
      success: true,
      studentId: student.studentId,
      message: "Result created successfully.",
    };
  } catch (error) {
    console.error("Result creation failed:", error);
    if (error instanceof Error &&
            error.message.includes("already exists")) {
      throw new https_1.HttpsError("already-exists", error.message);
    }
    throw new https_1.HttpsError("internal", "Result could not be created.");
  }
});
// ------------------------------------------
// 19. GET MY PUBLISHED RESULTS
// ------------------------------------------
exports.getMyResults = (0, https_1.onCall)(async (request) => {
  let _a;
  verifySignedIn(request);
  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError("permission-denied", "Only students can access this function.");
  }
  const {studentId} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof studentId !== "string" ||
        !studentId.trim()) {
    throw new https_1.HttpsError("invalid-argument", "Student ID is required.");
  }
  const student = await (0, student_service_1.getStudent)(studentId.trim());
  if (!student ||
        !student.isActive ||
        student.uid !== request.auth.uid) {
    throw new https_1.HttpsError("permission-denied", "You can only access your own results.");
  }
  const results = await (0, result_service_1.getStudentResults)(student.studentId);
  return {
    success: true,
    results,
  };
});
// ------------------------------------------
// 20. LIST DEPARTMENT RESULTS
// ------------------------------------------
exports.listDepartmentResults = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {departmentId, semester} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof departmentId !== "string" ||
        !departmentId.trim() ||
        typeof semester !== "number" ||
        !Number.isInteger(semester) ||
        semester < 1 ||
        semester > 8) {
    throw new https_1.HttpsError("invalid-argument", "Valid department ID and semester are required.");
  }
  const results = await (0, result_service_1.getDepartmentResults)(departmentId.trim(), semester);
  return {
    success: true,
    results,
  };
});
// ------------------------------------------
// 21. PUBLISH OR UNPUBLISH RESULT
// ------------------------------------------
exports.setResultPublication = (0, https_1.onCall)(async (request) => {
  let _a;
  verifyAdmin(request);
  const {resultId, published} = (_a = request.data) !== null && _a !== void 0 ? _a : {};
  if (typeof resultId !== "string" ||
        !resultId.trim() ||
        typeof published !== "boolean") {
    throw new https_1.HttpsError("invalid-argument", "Valid result ID and publication status are required.");
  }
  try {
    await (0, result_service_1.updateResultPublication)(resultId.trim(), published);
    return {
      success: true,
      resultId: resultId.trim(),
      published,
      message: published ?
        "Result published successfully." :
        "Result unpublished successfully.",
    };
  } catch (error) {
    console.error("Result publication update failed:", error);
    throw new https_1.HttpsError("not-found", "Result not found or could not be updated.");
  }
});

// ------------------------------------------
// 22. GET MY NOTIFICATIONS
// ------------------------------------------
exports.getMyNotifications = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  try {
    const notifications = await (0, notification_service_1.getUserNotifications)(
      request.auth.uid
    );

    return {
      success: true,
      notifications,
    };
  } catch (error) {
    console.error("Notification retrieval failed:", error);
    throw new https_1.HttpsError(
      "internal",
      "Unable to retrieve notifications."
    );
  }
});

// ------------------------------------------
// 23. MARK MY NOTIFICATION AS READ
// ------------------------------------------
exports.markMyNotificationAsRead = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  const {notificationId} = request.data ?? {};

  if (typeof notificationId !== "string" || !notificationId.trim()) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "A valid notification ID is required."
    );
  }

  try {
    await (0, notification_service_1.markNotificationAsRead)(
      notificationId.trim(),
      request.auth.uid
    );

    return {
      success: true,
      notificationId: notificationId.trim(),
      message: "Notification marked as read.",
    };
  } catch (error) {
    console.error("Notification update failed:", error);
    throw new https_1.HttpsError(
      "not-found",
      "Notification not found or access denied."
    );
  }
});
// # sourceMappingURL=index.js.map


// ------------------------------------------
// 24. CREATE NOTIFICATION FOR A USER (ADMIN ONLY)
// ------------------------------------------
exports.createNotificationForUser = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  const {uid, title, message, type, relatedId} = request.data ?? {};

  const allowedTypes = [
    "attendance_warning",
    "attendance_update",
    "result_published",
    "general",
  ];

  if (
    typeof uid !== "string" || !uid.trim() ||
        typeof title !== "string" || !title.trim() ||
        typeof message !== "string" || !message.trim() ||
        !allowedTypes.includes(type)
  ) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Valid user ID, title, message, and notification type are required."
    );
  }

  if (relatedId !== undefined && typeof relatedId !== "string") {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Related ID must be a string."
    );
  }

  try {
    const notificationId = await (0, notification_service_1.createNotification)({
      uid: uid.trim(),
      title: title.trim(),
      message: message.trim(),
      type,
      ...(relatedId ? {relatedId: relatedId.trim()} : {}),
    });

    return {
      success: true,
      notificationId,
      message: "Notification created successfully.",
    };
  } catch (error) {
    console.error("Notification creation failed:", error);
    throw new https_1.HttpsError(
      "internal",
      "Unable to create notification."
    );
  }
});


// ------------------------------------------
// 25. SUBMIT COMPLAINT (STUDENT)
// ------------------------------------------
exports.submitComplaint = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only students can submit complaints."
    );
  }

  const {subject, description, category} = request.data ?? {};

  const allowedCategories = ["academic", "facilities", "fees", "other"];

  if (
    typeof subject !== "string" || !subject.trim() ||
        typeof description !== "string" || !description.trim() ||
        !allowedCategories.includes(category)
  ) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Valid subject, description, and category are required."
    );
  }

  try {
    const complaintId = await complaint_service_1.createComplaint(
      request.auth.uid,
      {subject, description, category}
    );

    return {
      success: true,
      complaintId,
      message: "Complaint submitted successfully.",
    };
  } catch (error) {
    console.error("Complaint submission failed:", error);
    throw new https_1.HttpsError(
      "failed-precondition",
      error.message || "Unable to submit complaint."
    );
  }
});

// ------------------------------------------
// 26. GET MY COMPLAINTS (STUDENT)
// ------------------------------------------
exports.getMyComplaints = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only students can access this function."
    );
  }

  try {
    const complaints = await complaint_service_1.getMyComplaints(
      request.auth.uid
    );

    return {success: true, complaints};
  } catch (error) {
    console.error("Complaint retrieval failed:", error);
    throw new https_1.HttpsError(
      "internal",
      "Unable to retrieve complaints."
    );
  }
});

// ------------------------------------------
// 27. LIST ALL COMPLAINTS (ADMIN ONLY)
// ------------------------------------------
exports.listAllComplaints = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  try {
    const complaints = await complaint_service_1.getAllComplaints();
    return {success: true, complaints};
  } catch (error) {
    console.error("Complaint listing failed:", error);
    throw new https_1.HttpsError(
      "internal",
      "Unable to list complaints."
    );
  }
});

// ------------------------------------------
// 28. UPDATE COMPLAINT STATUS (ADMIN ONLY)
// ------------------------------------------
exports.updateComplaintStatus = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  const {complaintId, status, adminResponse} = request.data ?? {};

  const allowedStatuses = [
    "submitted",
    "in_progress",
    "resolved",
    "rejected",
  ];

  if (
    typeof complaintId !== "string" || !complaintId.trim() ||
        !allowedStatuses.includes(status) ||
        (adminResponse !== undefined && typeof adminResponse !== "string")
  ) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Valid complaint ID, status, and response are required."
    );
  }

  try {
    await complaint_service_1.updateComplaintStatus(
      complaintId.trim(),
      status,
      adminResponse
    );

    return {
      success: true,
      message: "Complaint status updated successfully.",
    };
  } catch (error) {
    console.error("Complaint status update failed:", error);
    throw new https_1.HttpsError(
      "not-found",
      error.message || "Unable to update complaint."
    );
  }
});

// ------------------------------------------
// MENTOR ASSIGNMENT FUNCTIONS
// ------------------------------------------
const mentor_service_1 = require("./mentors/mentor.service");

exports.assignMentor = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  const {mentorStaffId, studentId} = request.data || {};

  if (
    typeof mentorStaffId !== "string" ||
        !mentorStaffId.trim() ||
        typeof studentId !== "string" ||
        !studentId.trim()
  ) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Mentor staff ID and student ID are required."
    );
  }

  try {
    const assignmentId = await mentor_service_1.assignMentor(
      mentorStaffId.trim(),
      studentId.trim(),
      request.auth.uid
    );

    return {
      success: true,
      assignmentId,
      message: "Mentor assigned successfully.",
    };
  } catch (error) {
    throw new https_1.HttpsError(
      "failed-precondition",
      error.message || "Unable to assign mentor."
    );
  }
});

exports.getMyMentor = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only students can view their assigned mentor."
    );
  }

  const mentor = await mentor_service_1.getStudentMentor(
    request.auth.uid
  );

  return {
    success: true,
    mentor,
  };
});

exports.getMyMentees = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "staff") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only staff can view their assigned students."
    );
  }

  const mentees = await mentor_service_1.getMentorMentees(
    request.auth.uid
  );

  return {
    success: true,
    mentees,
  };
});

exports.removeMentorAssignment = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  const {assignmentId} = request.data || {};

  if (
    typeof assignmentId !== "string" ||
        !assignmentId.trim()
  ) {
    throw new https_1.HttpsError(
      "invalid-argument",
      "Assignment ID is required."
    );
  }

  try {
    await mentor_service_1.updateMentorAssignmentStatus(
      assignmentId.trim(),
      "removed"
    );

    return {
      success: true,
      message: "Mentor assignment removed successfully.",
    };
  } catch (error) {
    throw new https_1.HttpsError(
      "not-found",
      error.message || "Unable to remove mentor assignment."
    );
  }
});

// ------------------------------------------
// 29. SUBMIT MENTOR FEEDBACK (STUDENT)
// ------------------------------------------
exports.submitMentorFeedback = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only students can submit mentor feedback."
    );
  }

  const {rating, comments, isAnonymous} = request.data || {};

  try {
    const feedbackId = await feedback_service_1.submitMentorFeedback(
      request.auth.uid,
      {rating, comments, isAnonymous}
    );

    return {
      success: true,
      feedbackId,
      message: "Mentor feedback submitted successfully.",
    };
  } catch (error) {
    console.error("Feedback submission failed:", error);
    throw new https_1.HttpsError(
      "failed-precondition",
      error instanceof Error ? error.message : "Feedback submission failed."
    );
  }
});

// ------------------------------------------
// 30. GET MY MENTOR FEEDBACK (STAFF)
// ------------------------------------------
exports.getMyMentorFeedback = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "staff") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only staff can view their mentor feedback."
    );
  }

  try {
    const feedback = await feedback_service_1.getMentorFeedback(
      request.auth.uid
    );

    return {success: true, feedback};
  } catch (error) {
    console.error("Feedback retrieval failed:", error);
    throw new https_1.HttpsError(
      "internal",
      "Unable to retrieve mentor feedback."
    );
  }
});

// ------------------------------------------
// 31. CREATE FEE RECORD (ADMIN)
// ------------------------------------------
exports.createFee = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  try {
    const feeId = await fee_service_1.createFeeRecord(request.data || {});
    return {success: true, feeId, message: "Fee record created."};
  } catch (error) {
    throw new https_1.HttpsError(
      "failed-precondition",
      error instanceof Error ? error.message : "Unable to create fee."
    );
  }
});

// ------------------------------------------
// 32. GET MY FEES (STUDENT)
// ------------------------------------------
exports.getMyFees = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError("permission-denied", "Students only.");
  }

  try {
    const fees = await fee_service_1.getStudentFees(request.auth.uid);
    return {success: true, fees};
  } catch (error) {
    throw new https_1.HttpsError("internal", "Unable to retrieve fees.");
  }
});

// ------------------------------------------
// 33. LIST ALL FEES (ADMIN)
// ------------------------------------------
exports.listAllFees = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  try {
    const fees = await fee_service_1.getAllFees();
    return {success: true, fees};
  } catch (error) {
    throw new https_1.HttpsError("internal", "Unable to list fees.");
  }
});

// ------------------------------------------
// 34. RECORD FEE PAYMENT (ADMIN)
// ------------------------------------------
exports.recordFeePayment = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  const {feeId, amount, paymentMethod, transactionReference} =
        request.data || {};

  try {
    const paymentId = await fee_service_1.recordFeePayment(
      feeId,
      amount,
      paymentMethod,
      transactionReference,
      request.auth.uid
    );

    return {success: true, paymentId, message: "Payment recorded."};
  } catch (error) {
    throw new https_1.HttpsError(
      "failed-precondition",
      error instanceof Error ? error.message : "Unable to record payment."
    );
  }
});

// ------------------------------------------
// 35. GET MY PAYMENT HISTORY (STUDENT)
// ------------------------------------------
exports.getMyFeePaymentHistory = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError("permission-denied", "Students only.");
  }

  try {
    const payments =
            await fee_service_1.getStudentPaymentHistory(request.auth.uid);
    return {success: true, payments};
  } catch (error) {
    throw new https_1.HttpsError("internal", "Unable to retrieve payment history.");
  }
});


// ------------------------------------------
// 36. GENERATE MY CAMPUS QR (STUDENT)
// ------------------------------------------
exports.generateMyCampusQr = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  if (request.auth.token.role !== "student") {
    throw new https_1.HttpsError("permission-denied", "Students only.");
  }

  try {
    const result =
            await campus_access_service_1.generateStudentQrToken(request.auth.uid);

    return {
      success: true,
      token: result.token,
      expiresAt: result.expiresAt,
    };
  } catch (error) {
    throw new https_1.HttpsError(
      "failed-precondition",
      error instanceof Error ? error.message : "Unable to generate QR token."
    );
  }
});

// ------------------------------------------
// 37. RECORD CAMPUS ENTRY / EXIT (ADMIN/STAFF)
// ------------------------------------------
exports.recordCampusAccess = (0, https_1.onCall)(async (request) => {
  verifySignedIn(request);

  const role = request.auth.token.role;

  if (role !== "admin" && role !== "staff") {
    throw new https_1.HttpsError(
      "permission-denied",
      "Only admin or staff can record campus access."
    );
  }

  try {
    const {token, accessType} = request.data || {};

    const logId = await campus_access_service_1.recordCampusAccess(
      token,
      accessType
    );

    return {success: true, logId, message: "Campus access recorded."};
  } catch (error) {
    throw new https_1.HttpsError(
      "failed-precondition",
      error instanceof Error ? error.message : "Unable to record campus access."
    );
  }
});

const report_service_1 = require("./reports/report.service");

// ------------------------------------------
// 38. GET ADMIN REPORT
// ------------------------------------------
exports.getAdminReport = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  try {
    const report =
            await report_service_1.generateAdminReport();

    return {
      success: true,
      report,
    };
  } catch (error) {
    throw new https_1.HttpsError(
      "internal",
      error instanceof Error ? error.message : "Unable to generate admin report."
    );
  }
});

const risk_service_1 = require("./risk-predictor/risk.service");

// ------------------------------------------
// 39. GENERATE STUDENT ACADEMIC RISK REPORTS (ADMIN)
// ------------------------------------------
exports.generateStudentRiskReports = (0, https_1.onCall)(async (request) => {
  verifyAdmin(request);

  try {
    const reports =
            await risk_service_1.generateStudentRiskReports();

    return {
      success: true,
      totalStudents: reports.length,
      reports,
    };
  } catch (error) {
    throw new https_1.HttpsError(
      "internal",
      error instanceof Error ? error.message : "Unable to generate student risk reports."
    );
  }
});
