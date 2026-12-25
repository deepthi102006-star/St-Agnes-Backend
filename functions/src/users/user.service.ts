
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {getAuth} from "firebase-admin/auth";
import {UserModel, UserRole} from "./user.model";

// Get Firestore only when a function is called.
function getDb() {
  return getFirestore();
}

export interface CreateUserInput {
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
}

// Create user profile in Firestore
export async function createUserProfile(
  uid: string,
  data: CreateUserInput
): Promise<void> {
  const now = Timestamp.now();

  const userData: UserModel = {
    uid,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    role: data.role,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    ...(data.departmentId ?
      {departmentId: data.departmentId.trim()} :
      {}),
  };

  const userRef = getDb().collection("users").doc(uid);

  await userRef.create(userData);

  try {
    await getAuth().setCustomUserClaims(uid, {
      role: data.role,
    });
  } catch (error) {
    try {
      await userRef.delete();
    } catch (cleanupError) {
      console.error("User profile cleanup failed:", cleanupError);
    }

    throw error;
  }
}

// Get user profile
export async function getUserProfile(
  uid: string
): Promise<UserModel | null> {
  const doc = await getDb().collection("users").doc(uid).get();

  if (!doc.exists) {
    return null;
  }

  return doc.data() as UserModel;
}

// Validate an existing account before creating a student or staff record.
export async function validateUserAccount(
  uid: string,
  expectedRole: UserRole,
  email: string
): Promise<UserModel> {
  const profile = await getUserProfile(uid);

  if (!profile) {
    throw new Error("User profile does not exist.");
  }

  if (profile.role !== expectedRole) {
    throw new Error("User does not have the required role.");
  }

  if (!profile.isActive) {
    throw new Error("User account is inactive.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (profile.email.toLowerCase() !== normalizedEmail) {
    throw new Error("Email does not match the registered profile.");
  }

  const authUser = await getAuth().getUser(uid);

  if (authUser.disabled) {
    throw new Error("Authentication account is disabled.");
  }

  if (
    !authUser.email ||
    authUser.email.trim().toLowerCase() !== normalizedEmail
  ) {
    throw new Error("Email does not match the authentication account.");
  }

  return profile;
}

// Update user account status
export async function updateUserStatus(
  uid: string,
  isActive: boolean
): Promise<void> {
  await getDb().collection("users").doc(uid).update({
    isActive,
    updatedAt: Timestamp.now(),
  });
}
