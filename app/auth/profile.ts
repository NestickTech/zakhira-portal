import {
  ADMIN_PASSWORD_HASH_STORAGE_KEY,
  ADMIN_PROFILE_STORAGE_KEY,
  DEMO_CREDENTIALS,
} from "./session";

export const PROFILE_UPDATED_EVENT = "zakhira-profile-updated";

export type AdminProfile = {
  fullName: string;
  email: string;
  phone: string;
  avatarDataUrl: string | null;
};

export const DEFAULT_ADMIN_PROFILE: AdminProfile = {
  fullName: "Hamza Hassan",
  email: DEMO_CREDENTIALS.email,
  phone: "+92 300 1234567",
  avatarDataUrl: null,
};

function isAdminProfile(value: unknown): value is AdminProfile {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.fullName === "string" &&
    typeof profile.email === "string" &&
    typeof profile.phone === "string" &&
    (profile.avatarDataUrl === null ||
      (typeof profile.avatarDataUrl === "string" &&
        profile.avatarDataUrl.length <= 550_000 &&
        /^data:image\/(png|jpeg|webp);base64,/.test(profile.avatarDataUrl)))
  );
}

export function readAdminProfile(): AdminProfile {
  const saved = window.localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
  if (saved === null) return DEFAULT_ADMIN_PROFILE;

  const parsed: unknown = JSON.parse(saved);
  if (!isAdminProfile(parsed)) {
    throw new Error("Saved profile data has an invalid format.");
  }
  return parsed;
}

export function saveAdminProfile(profile: AdminProfile) {
  window.localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function derivePasswordHash(password: string, salt: Uint8Array) {
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const key = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBuffer, iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function saveAdminPassword(password: string) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(salt);
  const hash = await derivePasswordHash(password, salt);
  window.localStorage.setItem(ADMIN_PASSWORD_HASH_STORAGE_KEY, `${saltHex}:${hash}`);
}

export async function verifyAdminPassword(password: string) {
  const savedHash = window.localStorage.getItem(ADMIN_PASSWORD_HASH_STORAGE_KEY);
  if (savedHash === null) {
    return password === DEMO_CREDENTIALS.password;
  }

  const [saltHex, expectedHash] = savedHash.split(":");
  if (!saltHex || !/^[a-f0-9]{32}$/i.test(saltHex) || !/^[a-f0-9]{64}$/i.test(expectedHash ?? "")) {
    throw new Error("Saved password data has an invalid format.");
  }
  const salt = new Uint8Array(16);
  for (let index = 0; index < salt.length; index += 1) {
    salt[index] = Number.parseInt(saltHex.slice(index * 2, index * 2 + 2), 16);
  }
  return (await derivePasswordHash(password, salt)) === expectedHash;
}

export async function verifyAdminCredentials(email: string, password: string) {
  const saved = window.localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
  if (saved === null) {
    if (email.trim().toLowerCase() !== DEMO_CREDENTIALS.email) return false;
    return verifyAdminPassword(password);
  }

  const profile: unknown = JSON.parse(saved);
  if (!isAdminProfile(profile)) {
    throw new Error("Saved profile data has an invalid format.");
  }
  if (email.trim().toLowerCase() !== profile.email.trim().toLowerCase()) return false;
  return verifyAdminPassword(password);
}
