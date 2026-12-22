import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import type {
  BillingSettings,
  PaidSubscriptionPlan,
  SubscriptionPaymentMethod,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionRequest,
  SubscriptionStatus,
} from "../types/loandesk";

export const TRIAL_DAYS = 7;

export interface PlanDefinition {
  id: PaidSubscriptionPlan;
  name: string;
  priceInr: number;
  billingCycleDays: number;
  periodLabel: string;
  equivMonthlyInr: number;
  savingsInr: number;
  badge?: string;
  description: string;
}

export const SUBSCRIPTION_PLANS: Record<PaidSubscriptionPlan, PlanDefinition> = {
  monthly: {
    id: "monthly",
    name: "Monthly Plan",
    priceInr: 999,
    billingCycleDays: 30,
    periodLabel: "/ month",
    equivMonthlyInr: 999,
    savingsInr: 0,
    description: "Flexible monthly access with full Loan Desk features.",
  },
  yearly: {
    id: "yearly",
    name: "Yearly Plan",
    priceInr: 9999,
    billingCycleDays: 365,
    periodLabel: "/ year",
    equivMonthlyInr: 833,
    savingsInr: 1989,
    badge: "Best Value · Save ₹1,989",
    description: "Full annual access — get 2 months free compared to monthly billing.",
  },
};

export const PLAN_FEATURES: string[] = [
  "Unlimited Customer & Loan Applications",
  "Smart Lender Matching across Master Policies",
  "EMI Calculator, FOIR, LTV & ITR Back-Working",
  "Document Checklist & Stage Workflow Tracker",
  "Cashflow & Payout Ledger",
  "Multi-page Loan Report PDF Generator with Co-Applicants",
  "Cloud Sync & JSON Backup Export / Restore",
];

export const EMPTY_BILLING_SETTINGS: BillingSettings = {
  businessName: "",
  upiId: "",
  bankDetails: "",
  supportEmail: "",
  supportPhone: "",
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === "object" && ts !== null) {
    if ("toMillis" in ts && typeof (ts as { toMillis: () => number }).toMillis === "function") {
      return (ts as { toMillis: () => number }).toMillis();
    }
    if ("toDate" in ts && typeof (ts as { toDate: () => Date }).toDate === "function") {
      return (ts as { toDate: () => Date }).toDate().getTime();
    }
    if ("seconds" in ts && typeof (ts as { seconds: number }).seconds === "number") {
      return (ts as { seconds: number }).seconds * 1000;
    }
  }
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === "string") {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function formatDateShort(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface SubscriptionAccessInfo {
  hasAccess: boolean;
  isOwnerBypass: boolean;
  isTrial: boolean;
  isActivePaid: boolean;
  isExpired: boolean;
  isCancelled: boolean;
  daysRemaining: number;
  planLabel: string;
  statusLabel: string;
  expiresAtMs: number;
}

export function evaluateSubscriptionAccess(
  sub: SubscriptionRecord | null,
  isOwner: boolean
): SubscriptionAccessInfo {
  if (isOwner) {
    return {
      hasAccess: true,
      isOwnerBypass: true,
      isTrial: false,
      isActivePaid: true,
      isExpired: false,
      isCancelled: false,
      daysRemaining: 9999,
      planLabel: "Owner Access",
      statusLabel: "Active",
      expiresAtMs: 0,
    };
  }

  if (!sub) {
    return {
      hasAccess: false,
      isOwnerBypass: false,
      isTrial: false,
      isActivePaid: false,
      isExpired: true,
      isCancelled: false,
      daysRemaining: 0,
      planLabel: "No Active Plan",
      statusLabel: "Inactive",
      expiresAtMs: 0,
    };
  }

  const now = Date.now();
  const expiresAtMs = toMillis(sub.expiresAt);
  const daysRemaining =
    expiresAtMs > now ? Math.max(1, Math.ceil((expiresAtMs - now) / DAY_MS)) : 0;
  const notExpired = expiresAtMs > now;
  const isCancelled = sub.status === "cancelled";
  const isTrial = sub.plan === "trial" && sub.status === "trial" && notExpired;
  const isActivePaid =
    (sub.plan === "monthly" || sub.plan === "yearly") &&
    sub.status === "active" &&
    notExpired;
  const hasAccess = isTrial || isActivePaid;

  const planLabel =
    sub.plan === "yearly"
      ? "Yearly Plan (₹9,999)"
      : sub.plan === "monthly"
        ? "Monthly Plan (₹999)"
        : "7-Day Free Trial";

  let statusLabel = "Expired";
  if (isActivePaid) statusLabel = "Active";
  else if (isTrial) statusLabel = "Trial Active";
  else if (isCancelled) statusLabel = "Cancelled";

  return {
    hasAccess,
    isOwnerBypass: false,
    isTrial,
    isActivePaid,
    isExpired: !hasAccess && !isCancelled,
    isCancelled,
    daysRemaining,
    planLabel,
    statusLabel,
    expiresAtMs,
  };
}

export async function ensureUserSubscription(
  uid: string
): Promise<SubscriptionRecord> {
  const path = `subscriptions/${uid}`;
  try {
    const ref = doc(db, "subscriptions", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as SubscriptionRecord;
    }

    const trialExpiresAt = Timestamp.fromMillis(Date.now() + TRIAL_DAYS * DAY_MS);
    await setDoc(ref, {
      userId: uid,
      plan: "trial",
      status: "trial",
      amountInr: 0,
      startedAt: serverTimestamp(),
      expiresAt: trialExpiresAt,
      lastPaymentRef: "",
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as SubscriptionRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllSubscriptionsForOwner(): Promise<
  Record<string, SubscriptionRecord>
> {
  const path = "subscriptions";
  try {
    const q = query(collection(db, "subscriptions"), limit(200));
    const snap = await getDocs(q);
    const out: Record<string, SubscriptionRecord> = {};
    for (const d of snap.docs) {
      const data = d.data() as SubscriptionRecord;
      out[data.userId || d.id] = data;
    }
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchBillingSettings(): Promise<BillingSettings> {
  const path = "settings/billing";
  try {
    const snap = await getDoc(doc(db, "settings", "billing"));
    if (!snap.exists()) return { ...EMPTY_BILLING_SETTINGS };
    const data = snap.data() as Partial<BillingSettings>;
    return {
      businessName: String(data.businessName || ""),
      upiId: String(data.upiId || ""),
      bankDetails: String(data.bankDetails || ""),
      supportEmail: String(data.supportEmail || ""),
      supportPhone: String(data.supportPhone || ""),
      updatedAt: data.updatedAt,
    };
  } catch {
    return { ...EMPTY_BILLING_SETTINGS };
  }
}

export async function saveBillingSettings(
  settings: Omit<BillingSettings, "updatedAt">
): Promise<void> {
  const path = "settings/billing";
  try {
    await setDoc(doc(db, "settings", "billing"), {
      businessName: settings.businessName.trim().slice(0, 120),
      upiId: settings.upiId.trim().slice(0, 120),
      bankDetails: settings.bankDetails.trim().slice(0, 600),
      supportEmail: settings.supportEmail.trim().slice(0, 160),
      supportPhone: settings.supportPhone.trim().slice(0, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserSubscriptionRequests(
  uid: string
): Promise<SubscriptionRequest[]> {
  const path = "subscriptionRequests";
  try {
    const q = query(
      collection(db, "subscriptionRequests"),
      where("userId", "==", uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SubscriptionRequest, "id">),
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSubscriptionRequestsForOwner(): Promise<
  SubscriptionRequest[]
> {
  const path = "subscriptionRequests";
  try {
    const q = query(
      collection(db, "subscriptionRequests"),
      orderBy("createdAt", "desc"),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SubscriptionRequest, "id">),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitSubscriptionRequest(params: {
  userId: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  plan: PaidSubscriptionPlan;
  paymentMethod: SubscriptionPaymentMethod;
  paymentReference: string;
}): Promise<string> {
  const planDef = SUBSCRIPTION_PLANS[params.plan];
  const id = `subreq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `subscriptionRequests/${id}`;
  try {
    await setDoc(doc(db, "subscriptionRequests", id), {
      userId: params.userId,
      userName: (params.userName.trim() || "Advisor").slice(0, 120),
      userEmail: params.userEmail.trim().slice(0, 160),
      userMobile: params.userMobile.trim().slice(0, 20),
      plan: planDef.id,
      amountInr: planDef.priceInr,
      billingCycleDays: planDef.billingCycleDays,
      paymentMethod: params.paymentMethod,
      paymentReference: params.paymentReference.trim().slice(0, 120),
      status: "pending",
      adminNote: "",
      reviewedBy: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveSubscriptionRequest(params: {
  request: SubscriptionRequest;
  ownerUid: string;
  adminNote: string;
  existingSub?: SubscriptionRecord | null;
}): Promise<void> {
  const { request, ownerUid, adminNote, existingSub } = params;
  const path = `subscriptionRequests/${request.id}`;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, "subscriptionRequests", request.id);
    const subRef = doc(db, "subscriptions", request.userId);

    const nowMs = Date.now();
    const existingExpMs = existingSub ? toMillis(existingSub.expiresAt) : 0;
    const baseMs =
      existingSub && existingSub.status === "active" && existingExpMs > nowMs
        ? existingExpMs
        : nowMs;
    const nextExpiresAt = Timestamp.fromMillis(
      baseMs + request.billingCycleDays * DAY_MS
    );

    batch.update(reqRef, {
      status: "approved",
      adminNote: adminNote.trim().slice(0, 300),
      reviewedBy: ownerUid,
      updatedAt: serverTimestamp(),
    });

    if (existingSub) {
      batch.update(subRef, {
        plan: request.plan,
        status: "active",
        amountInr: request.amountInr,
        startedAt: serverTimestamp(),
        expiresAt: nextExpiresAt,
        lastPaymentRef: request.paymentReference.slice(0, 120),
        updatedBy: ownerUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(subRef, {
        userId: request.userId,
        plan: request.plan,
        status: "active",
        amountInr: request.amountInr,
        startedAt: serverTimestamp(),
        expiresAt: nextExpiresAt,
        lastPaymentRef: request.paymentReference.slice(0, 120),
        updatedBy: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectSubscriptionRequest(
  requestId: string,
  ownerUid: string,
  adminNote: string
): Promise<void> {
  const path = `subscriptionRequests/${requestId}`;
  try {
    await updateDoc(doc(db, "subscriptionRequests", requestId), {
      status: "rejected",
      adminNote: adminNote.trim().slice(0, 300),
      reviewedBy: ownerUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function ownerSetUserSubscription(params: {
  targetUserId: string;
  ownerUid: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  amountInr: number;
  expiresAtMs: number;
  lastPaymentRef: string;
  existingSub?: SubscriptionRecord | null;
}): Promise<void> {
  const path = `subscriptions/${params.targetUserId}`;
  try {
    const ref = doc(db, "subscriptions", params.targetUserId);
    const common = {
      plan: params.plan,
      status: params.status,
      amountInr: Math.max(0, Number(params.amountInr) || 0),
      startedAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(params.expiresAtMs),
      lastPaymentRef: params.lastPaymentRef.trim().slice(0, 120),
      updatedBy: params.ownerUid,
      updatedAt: serverTimestamp(),
    };
    if (params.existingSub) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        userId: params.targetUserId,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
