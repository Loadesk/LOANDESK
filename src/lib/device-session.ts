import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import type { ActiveSession } from "../types/loandesk";

const DEVICE_ID_STORAGE_KEY = "ld_device_id";

function generateSafeToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, "");
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (
      existing &&
      existing.length >= 8 &&
      existing.length <= 128 &&
      /^[a-zA-Z0-9_-]+$/.test(existing)
    ) {
      return existing;
    }
    const created = `ld_${generateSafeToken()}`.slice(0, 120);
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return `ld_${generateSafeToken()}`.slice(0, 120);
  }
}

export function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Web browser";
  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  let os = "Device";
  if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "Mac";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} · ${os}`.slice(0, 80);
}

export interface ClaimSessionResult {
  allowed: true;
  session: ActiveSession;
  replacedDeviceLabel?: string;
}

export async function claimDeviceSession(uid: string): Promise<ClaimSessionResult> {
  const path = `activeSessions/${uid}`;
  const deviceId = getOrCreateDeviceId();
  const deviceLabel = getDeviceLabel();
  const sessionToken = `tok_${generateSafeToken()}`.slice(0, 120);
  const ref = doc(db, "activeSessions", uid);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const current = snap.data() as ActiveSession;
        const isOtherDevice = Boolean(current.deviceId && current.deviceId !== deviceId);

        if (isOtherDevice) {
          const nextSession: ActiveSession = {
            userId: uid,
            deviceId,
            sessionToken,
            deviceLabel,
          };
          tx.update(ref, {
            deviceId,
            sessionToken,
            deviceLabel,
            signedInAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return {
            allowed: true as const,
            session: nextSession,
            replacedDeviceLabel: current.deviceLabel || "Another device",
          };
        }

        tx.update(ref, {
          sessionToken,
          deviceLabel,
          updatedAt: serverTimestamp(),
        });
        return {
          allowed: true as const,
          session: {
            ...current,
            sessionToken,
            deviceLabel,
          },
        };
      }

      const fresh: ActiveSession = {
        userId: uid,
        deviceId,
        sessionToken,
        deviceLabel,
      };
      tx.set(ref, {
        ...fresh,
        signedInAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { allowed: true as const, session: fresh };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function releaseDeviceSession(uid: string): Promise<void> {
  const deviceId = getOrCreateDeviceId();
  const ref = doc(db, "activeSessions", uid);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const current = snap.data() as ActiveSession;
      if (current.deviceId === deviceId) {
        tx.delete(ref);
      }
    });
  } catch {
    // Best-effort release on sign-out so signOut(auth) always completes cleanly
  }
}

export function subscribeToOwnActiveSession(
  uid: string,
  onInvalidated: (reason: "cleared" | "other_device", activeSession?: ActiveSession) => void
): Unsubscribe {
  const localDeviceId = getOrCreateDeviceId();
  const ref = doc(db, "activeSessions", uid);
  let sawOwnDoc = false;

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        if (sawOwnDoc) {
          onInvalidated("cleared");
        }
        return;
      }
      const data = snap.data() as ActiveSession;
      if (data.deviceId === localDeviceId) {
        sawOwnDoc = true;
      } else if (sawOwnDoc || !snap.metadata.fromCache) {
        onInvalidated("other_device", data);
      }
    },
    () => {
      // Ignore transient offline errors on the listener
    }
  );
}

export async function fetchAllActiveSessionsForOwner(): Promise<
  Record<string, ActiveSession>
> {
  const path = "activeSessions";
  try {
    const q = query(collection(db, "activeSessions"), limit(200));
    const snap = await getDocs(q);
    const out: Record<string, ActiveSession> = {};
    for (const d of snap.docs) {
      const data = d.data() as ActiveSession;
      out[data.userId || d.id] = data;
    }
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function forceReleaseDeviceSession(
  targetUserId: string
): Promise<void> {
  const path = `activeSessions/${targetUserId}`;
  try {
    await deleteDoc(doc(db, "activeSessions", targetUserId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
