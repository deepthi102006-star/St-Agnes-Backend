
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";

const projectId = "agnes-mentor-mentee-portal";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: `${projectId}.firebaseapp.com`,
  projectId,
});

const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

const functions = getFunctions(app, "us-central1");
connectFunctionsEmulator(functions, "127.0.0.1", 5001);

const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;

const studentEmail = process.env.TEST_STUDENT_EMAIL;
const studentPassword = process.env.TEST_STUDENT_PASSWORD;

async function login(email, password) {
  if (!email || !password) {
    throw new Error("Required test login details are missing.");
  }

  await auth.signOut();
  await signInWithEmailAndPassword(auth, email, password);
}

try {
  await login(adminEmail, adminPassword);
  console.log("1. Admin login successful.");

  const createFee = httpsCallable(functions, "createFee");

  const created = await createFee({
    studentId: "BCA-TEST-001",
    feeType: "Semester Fee",
    totalAmount: 10000,
    dueDate: "2027-01-31",
  });

  const feeId = created.data.feeId;
  console.log("2. Fee record created:", feeId);

  const listAllFees = httpsCallable(functions, "listAllFees");
  const adminFees = await listAllFees({});

  if (!adminFees.data.fees.some((fee) => fee.feeId === feeId)) {
    throw new Error("Admin could not retrieve the fee.");
  }

  console.log("3. Admin retrieved fee record.");

  const recordPayment = httpsCallable(functions, "recordFeePayment");

  const payment = await recordPayment({
    feeId,
    amount: 4000,
    paymentMethod: "test",
    transactionReference: "TEST-PAYMENT-001",
  });

  console.log("4. Payment recorded:", payment.data.paymentId);

  await login(studentEmail, studentPassword);
  console.log("5. Student login successful.");

  const getMyFees = httpsCallable(functions, "getMyFees");
  const studentFees = await getMyFees({});

  const studentFee = studentFees.data.fees.find(
    (fee) => fee.feeId === feeId
  );

  if (!studentFee) {
    throw new Error("Student could not retrieve their fee.");
  }

  if (
    studentFee.paidAmount !== 4000 ||
    studentFee.balanceAmount !== 6000 ||
    studentFee.status !== "partially_paid"
  ) {
    throw new Error("Fee balance or payment status is incorrect.");
  }

  console.log("6. Student sees correct fee balance.");

  const getHistory = httpsCallable(
    functions,
    "getMyFeePaymentHistory"
  );

  const history = await getHistory({});

  if (
    !history.data.payments.some(
      (item) => item.paymentId === payment.data.paymentId
    )
  ) {
    throw new Error("Student payment history is incorrect.");
  }

  console.log("7. Student retrieved payment history.");
  console.log("FEE TEST PASSED");

} catch (error) {
  console.error("FEE TEST FAILED:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exitCode = 1;
}
