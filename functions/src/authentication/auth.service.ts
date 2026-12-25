
import {getAuth} from "firebase-admin/auth";

// Create a user account
export async function createAuthUser(
  email: string,
  password: string,
  name: string
) {
  if (!email.trim() || !email.includes("@")) {
    throw new Error("Please provide a valid email address.");
  }

  if (password.length < 6) {
    throw new Error("Password must contain at least 6 characters.");
  }

  if (!name.trim()) {
    throw new Error("Name is required.");
  }

  return await getAuth().createUser({
    email: email.trim(),
    password,
    displayName: name.trim(),
    emailVerified: false,
    disabled: false,
  });
}

// Get user account
export async function getAuthUser(uid: string) {
  return await getAuth().getUser(uid);
}

// Disable or enable user account
export async function updateAuthUserStatus(
  uid: string,
  isActive: boolean
) {
  return await getAuth().updateUser(uid, {
    disabled: !isActive,
  });
}

// Delete user account
export async function deleteAuthUser(uid: string) {
  return await getAuth().deleteUser(uid);
}
