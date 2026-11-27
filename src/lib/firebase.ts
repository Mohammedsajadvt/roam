import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";
import { getAuth, Auth } from "firebase/auth";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { FirebaseRuntimeConfig } from "./types";

const RUNTIME_CONFIG_KEY = "roam_india_firebase_config_v1";

export const DEFAULT_FIREBASE_PROJECT_ID = "roam-1b5ac";

export function getEnvFirebaseConfig(): FirebaseRuntimeConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
    authDomain:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
      `${DEFAULT_FIREBASE_PROJECT_ID}.firebaseapp.com`,
    projectId:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID,
    storageBucket:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
      `${DEFAULT_FIREBASE_PROJECT_ID}.firebasestorage.app`,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  };
}

export function getStoredRuntimeConfig(): FirebaseRuntimeConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseRuntimeConfig>;
    if (!parsed.apiKey || !parsed.appId) return null;
    return {
      apiKey: parsed.apiKey,
      authDomain:
        parsed.authDomain ||
        `${parsed.projectId || DEFAULT_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: parsed.projectId || DEFAULT_FIREBASE_PROJECT_ID,
      storageBucket:
        parsed.storageBucket ||
        `${parsed.projectId || DEFAULT_FIREBASE_PROJECT_ID}.firebasestorage.app`,
      messagingSenderId: parsed.messagingSenderId || "",
      appId: parsed.appId,
    };
  } catch {
    return null;
  }
}

export function saveStoredRuntimeConfig(cfg: FirebaseRuntimeConfig | null): void {
  if (typeof window === "undefined") return;
  if (!cfg) {
    window.localStorage.removeItem(RUNTIME_CONFIG_KEY);
  } else {
    window.localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(cfg));
  }
}

export function getActiveFirebaseConfig(): FirebaseRuntimeConfig {
  const envCfg = getEnvFirebaseConfig();
  if (envCfg.apiKey && envCfg.appId) return envCfg;
  const stored = getStoredRuntimeConfig();
  if (stored) return stored;
  return envCfg;
}

export function isFirebaseConfigured(): boolean {
  const cfg = getActiveFirebaseConfig();
  return isValidConfig(cfg);
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const v = val.trim().toLowerCase();
  return (
    v === "" ||
    v.startsWith("your_") ||
    v.includes("placeholder") ||
    v === "undefined"
  );
}

function isValidConfig(cfg: FirebaseRuntimeConfig): boolean {
  return (
    !isPlaceholder(cfg.apiKey) &&
    !isPlaceholder(cfg.projectId) &&
    !isPlaceholder(cfg.appId)
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseServices(): {
  app: FirebaseApp | null;
  db: Firestore | null;
  auth: Auth | null;
  configured: boolean;
  projectId: string;
} {
  const cfg = getActiveFirebaseConfig();
  if (!isValidConfig(cfg)) {
    return {
      app: null,
      db: null,
      auth: null,
      configured: false,
      projectId: cfg.projectId || DEFAULT_FIREBASE_PROJECT_ID,
    };
  }

  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    }
    if (!cachedDb) {
      cachedDb = getFirestore(cachedApp);
    }
    if (!cachedAuth) {
      cachedAuth = getAuth(cachedApp);
    }
    return {
      app: cachedApp,
      db: cachedDb,
      auth: cachedAuth,
      configured: true,
      projectId: cfg.projectId,
    };
  } catch {
    return {
      app: null,
      db: null,
      auth: null,
      configured: false,
      projectId: cfg.projectId || DEFAULT_FIREBASE_PROJECT_ID,
    };
  }
}

export function resetFirebaseCache(): void {
  cachedApp = null;
  cachedDb = null;
  cachedAuth = null;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a vehicle image to Firebase Storage (returning its HTTPS download URL)
 * when Firebase Storage is configured, and falls back to a compressed JPEG Data URL
 * so the image link always saves cleanly in Firestore.
 */
export async function uploadVehicleImage(file: File): Promise<{
  url: string;
  via: "firebase_storage" | "inline_compressed";
}> {
  const { app, configured } = getFirebaseServices();
  if (configured && app) {
    try {
      const storage = getStorage(app);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storageRef = ref(storage, `vehicles/${Date.now()}-${safeName}`);
      await uploadBytes(storageRef, file, {
        contentType: file.type || "image/jpeg",
      });
      const url = await getDownloadURL(storageRef);
      return { url, via: "firebase_storage" };
    } catch {
      // If Firebase Storage bucket/rules aren't enabled yet, fall through cleanly
    }
  }
  const url = await compressImageToDataUrl(file);
  return { url, via: "inline_compressed" };
}
