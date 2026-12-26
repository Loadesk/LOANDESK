import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import {
  PRIME_OWNER_EMAIL,
  type BankRmContact,
  type CashflowEntry,
  type Lender,
  type LoanApplication,
  type ProductPolicyOverride,
  type PropertyLtvOverride,
  type SavedGraphic,
  type UserProfile,
} from "../types/loandesk";

export function isPrimeOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIME_OWNER_EMAIL.toLowerCase();
}

export const isAdminEmail = isPrimeOwnerEmail;

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  initialName?: string;
  initialMobile?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, "users", params.uid);
    const snap = await getDoc(ref);
    const isOwner = isPrimeOwnerEmail(params.email);
    const expectedRole = isOwner ? "owner" : "advisor";

    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (data.role !== expectedRole && !data.blocked) {
        await updateDoc(ref, {
          role: expectedRole,
          updatedAt: serverTimestamp(),
        });
        return { ...data, role: expectedRole };
      }
      return data;
    }

    const initialName = (
      params.initialName ||
      params.displayName ||
      params.email.split("@")[0] ||
      "Advisor"
    ).slice(0, 120);
    await setDoc(ref, {
      userId: params.uid,
      name: initialName,
      email: params.email.slice(0, 160),
      mobile: (params.initialMobile || "").trim().slice(0, 20),
      role: expectedRole,
      blocked: !isOwner,
      approvalStatus: isOwner ? "approved" : "pending",
      appCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  name: string,
  mobile: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      name: name.trim().slice(0, 120) || "Advisor",
      mobile: mobile.trim().slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersForOwner(): Promise<UserProfile[]> {
  const path = "users";
  try {
    const q = query(
      collection(db, "users"),
      orderBy("createdAt", "desc"),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .filter((u) => !isPrimeOwnerEmail(u.email) && u.role !== "owner");
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserBlockedStatus(
  targetUserId: string,
  blocked: boolean
): Promise<void> {
  const path = `users/${targetUserId}`;
  try {
    await updateDoc(doc(db, "users", targetUserId), {
      blocked,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveUserAccess(targetUserId: string): Promise<void> {
  const path = `users/${targetUserId}`;
  try {
    await updateDoc(doc(db, "users", targetUserId), {
      blocked: false,
      approvalStatus: "approved",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setUserDemoStatus(
  targetUserId: string,
  isDemo: boolean
): Promise<void> {
  const path = `users/${targetUserId}`;
  try {
    await updateDoc(doc(db, "users", targetUserId), {
      isDemo,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizePropertyLtvMap(
  raw: unknown
): Record<string, PropertyLtvOverride> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, PropertyLtvOverride> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const rec = v as Record<string, unknown>;
    const minLtv = Math.max(0, Math.min(100, Number(rec.minLtv) || 0));
    const maxLtv = Math.max(0, Math.min(100, Number(rec.maxLtv) || 0));
    if (minLtv > 0 || maxLtv > 0) {
      out[k] = {
        minLtv,
        maxLtv: maxLtv > 0 ? Math.max(maxLtv, minLtv) : 0,
      };
    }
  }
  return out;
}

function sanitizeProductPolicies(
  raw: unknown
): Record<string, ProductPolicyOverride> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, ProductPolicyOverride> = {};
  for (const [prod, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const rec = v as Record<string, unknown>;
    const minRate = Math.max(0, Math.min(50, Number(rec.minRate) || 0));
    const rawMaxRate = Math.max(0, Math.min(50, Number(rec.maxRate) || 0));
    const maxRate = rawMaxRate > 0 ? Math.max(rawMaxRate, minRate) : 0;
    const minLtv = Math.max(0, Math.min(100, Number(rec.minLtv) || 0));
    const rawMaxLtv = Math.max(0, Math.min(100, Number(rec.maxLtv) || 0));
    const maxLtv = rawMaxLtv > 0 ? Math.max(rawMaxLtv, minLtv) : 0;
    const minFoir = Math.max(0, Math.min(200, Number(rec.minFoir) || 0));
    const rawMaxFoir = Math.max(0, Math.min(200, Number(rec.maxFoir) || 0));
    const maxFoir = rawMaxFoir > 0 ? Math.max(rawMaxFoir, minFoir) : 0;
    const propertyLtvs = sanitizePropertyLtvMap(rec.propertyLtvs);

    if (
      minRate > 0 ||
      maxRate > 0 ||
      minLtv > 0 ||
      maxLtv > 0 ||
      minFoir > 0 ||
      maxFoir > 0 ||
      Object.keys(propertyLtvs).length > 0
    ) {
      out[prod] = {
        minRate,
        maxRate,
        minLtv,
        maxLtv,
        minFoir,
        maxFoir,
        ...(Object.keys(propertyLtvs).length > 0 ? { propertyLtvs } : {}),
      };
    }
  }
  return out;
}

function normalizeLender(id: string, raw: Record<string, unknown>): Lender {
  const maxTenureYears = Number(raw.maxTenureYears) || 0;
  const maxTenureMonths =
    Number(raw.maxTenureMonths) || (maxTenureYears > 0 ? maxTenureYears * 12 : 0);
  return {
    id,
    name: String(raw.name || ""),
    loanTypes: Array.isArray(raw.loanTypes) ? raw.loanTypes.map(String) : [],
    minCibil: Number(raw.minCibil) || 0,
    minMonthlyIncome: Number(raw.minMonthlyIncome) || 0,
    minFoir: Number(raw.minFoir) || 0,
    maxFoir: Number(raw.maxFoir) || 0,
    minLtv: Number(raw.minLtv) || 0,
    maxLtv: Number(raw.maxLtv) || 0,
    minLoanAmount: Number(raw.minLoanAmount) || 0,
    maxLoanAmount: Number(raw.maxLoanAmount) || 0,
    minRate: Number(raw.minRate) || 0,
    maxRate: Number(raw.maxRate) || 0,
    minTenureMonths: Number(raw.minTenureMonths) || 0,
    maxTenureMonths,
    maxTenureYears: maxTenureYears || Math.round(maxTenureMonths / 12),
    coverageAreas: String(raw.coverageAreas || ""),
    employmentTypes: Array.isArray(raw.employmentTypes)
      ? raw.employmentTypes.map(String)
      : [],
    minVintageMonths: Number(raw.minVintageMonths) || 0,
    processingFeeNote: String(raw.processingFeeNote || ""),
    notes: String(raw.notes || ""),
    productPolicies: sanitizeProductPolicies(raw.productPolicies),
    propertyLtvs: sanitizePropertyLtvMap(raw.propertyLtvs),
    active: raw.active !== false,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- Shared Lenders Master ---
export async function fetchLenders(): Promise<Lender[]> {
  const path = "lenders";
  try {
    const q = query(collection(db, "lenders"), orderBy("name", "asc"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeLender(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLender(
  lender: Omit<Lender, "id" | "createdAt" | "updatedAt">,
  existingId?: string
): Promise<string> {
  const id =
    existingId ||
    `lender_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `lenders/${id}`;
  const minLoan = Math.max(0, Number(lender.minLoanAmount) || 0);
  const rawMaxLoan = Math.max(0, Number(lender.maxLoanAmount) || 0);
  const maxLoan = rawMaxLoan > 0 ? Math.max(rawMaxLoan, minLoan) : 0;

  const minRate = Math.max(0, Number(lender.minRate) || 0);
  const rawMaxRate = Math.max(0, Number(lender.maxRate) || 0);
  const maxRate = rawMaxRate > 0 ? Math.max(rawMaxRate, minRate) : 0;

  const minTenureMonths = Math.max(0, Number(lender.minTenureMonths) || 0);
  const rawMaxTenureMonths = Math.max(0, Number(lender.maxTenureMonths) || 0);
  const maxTenureMonths =
    rawMaxTenureMonths > 0 ? Math.max(rawMaxTenureMonths, minTenureMonths) : 0;
  const maxTenureYears =
    Number(lender.maxTenureYears) ||
    (maxTenureMonths > 0 ? Math.round((maxTenureMonths / 12) * 10) / 10 : 0);

  const payload = {
    name: lender.name.trim().slice(0, 120),
    loanTypes: lender.loanTypes.slice(0, 25),
    minCibil: Math.max(0, Math.min(900, Number(lender.minCibil) || 0)),
    minMonthlyIncome: Math.max(0, Number(lender.minMonthlyIncome) || 0),
    minFoir: Math.max(0, Math.min(200, Number(lender.minFoir) || 0)),
    maxFoir: Math.max(0, Math.min(200, Number(lender.maxFoir) || 0)),
    minLtv: Math.max(0, Math.min(100, Number(lender.minLtv) || 0)),
    maxLtv: Math.max(0, Math.min(100, Number(lender.maxLtv) || 0)),
    minLoanAmount: minLoan,
    maxLoanAmount: maxLoan,
    minRate,
    maxRate,
    minTenureMonths,
    maxTenureMonths,
    maxTenureYears,
    coverageAreas: (lender.coverageAreas || "").trim().slice(0, 500),
    employmentTypes: lender.employmentTypes.slice(0, 10),
    minVintageMonths: Math.max(0, Number(lender.minVintageMonths) || 0),
    processingFeeNote: (lender.processingFeeNote || "").slice(0, 200),
    notes: (lender.notes || "").slice(0, 2500),
    productPolicies: sanitizeProductPolicies(lender.productPolicies),
    propertyLtvs: sanitizePropertyLtvMap(lender.propertyLtvs),
    active: Boolean(lender.active),
  };

  let isExistingDoc = false;
  try {
    const ref = doc(db, "lenders", id);
    if (existingId) {
      const snap = await getDoc(ref);
      isExistingDoc = snap.exists();
      if (isExistingDoc) {
        const existingData = snap.data() as Record<string, unknown> | undefined;
        await setDoc(ref, {
          ...payload,
          createdAt: existingData?.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      isExistingDoc ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteLender(id: string): Promise<void> {
  const path = `lenders/${id}`;
  try {
    await deleteDoc(doc(db, "lenders", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const CSV_LENDERS_IMPORT_KEY = "ld_csv_lenders_imported_v1";

export const INITIAL_CSV_LENDERS: Array<{
  id: string;
  data: Omit<Lender, "id" | "createdAt" | "updatedAt">;
}> = [
  {
    id: "csv_lender_01",
    data: {
      name: "MOTILAL OSWAL HOME FINANCE",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 70,
      minLtv: 0,
      maxLtv: 90,
      minLoanAmount: 500000,
      maxLoanAmount: 5000000,
      minRate: 9.99,
      maxRate: 12,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas:
        "RAJKOT, GONDAL , MORBI , HADVAD , JAMANAGAR , KHAMBHADIYA , ADDKOT , JASDAN , TANKARA , JETPUR , PADTHRI , DHROAL , KALAVAD , PUVARVA , CHOTILA , KESHOD , MANGROAD , JUNAGADH",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1.5 %",
      notes: "kaccha bill, road side business consider | Totally paperless",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 90 },
        Commercial: { minLtv: 0, maxLtv: 90 },
        "Gram Panchayat": { minLtv: 0, maxLtv: 90 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_02",
    data: {
      name: "HERO FINCORP LTD",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 70,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 2000000,
      maxLoanAmount: 50000000,
      minRate: 10.5,
      maxRate: 12,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT, MORBI , CHOTILA , GONDAL , JASDAN , JAMANAGAR",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes: "9) Warehouse, 10) Hotel, 11) Hostel, 12) Hospital, 13) School",
      productPolicies: {},
      propertyLtvs: {},
      active: true,
    },
  },
  {
    id: "csv_lender_03",
    data: {
      name: "MAS FINANCIAL SERVICES LTD",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 0,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 2500000,
      maxLoanAmount: 50000000,
      minRate: 12,
      maxRate: 15,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas:
        "RAJKOT , JAMNAGAR , BHAVNAGAR , GANDHIGHAM , JUNAGADH",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes:
        "LTV: SORP - upto 75% to 80% | SOCP - up to 70% to 75% | SOIP LTV up to 60% to 65%",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 75, maxLtv: 80 },
        Commercial: { minLtv: 70, maxLtv: 75 },
        Industrial: { minLtv: 60, maxLtv: 65 },
        "Plot / Land": { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_04",
    data: {
      name: "IDFC FIRST BANK",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 70,
      minLtv: 0,
      maxLtv: 65,
      minLoanAmount: 1000000,
      maxLoanAmount: 7500000,
      minRate: 9.99,
      maxRate: 14,
      minTenureMonths: 0,
      maxTenureMonths: 300,
      maxTenureYears: 25,
      coverageAreas: "GUJARAT",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1 % - 2%",
      notes:
        "1. Banking Program: ₹10L-₹75L, up to 25 yrs, max 3 accounts, non-financial co-applicant banking, ABB + EMI add-back in BT + Top-Up. 2. Pure Rental: no business proof, up to 10 tenants, min ₹5,000, Bank 100% / Cash 70%, FOIR up to 70%. 3. GST Program: ₹20L-₹75L, 5 yrs vintage, up to 25 yrs. 4. Drop Line OD: ₹10L-₹75L, up to 25 yrs, Top-Up after 12 MOB. NIP No income Program. LTV: SORP 80%, SOCP 70%, Vacant Residential 60%, Rented Residential 65%, Rented Commercial 60%, Commercial Purchase 80%.",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 60, maxLtv: 80 },
        Commercial: { minLtv: 60, maxLtv: 80 },
        Industrial: { minLtv: 0, maxLtv: 65 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_05",
    data: {
      name: "AXIS BANK LTD",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 60,
      maxFoir: 90,
      minLtv: 40,
      maxLtv: 90,
      minLoanAmount: 0,
      maxLoanAmount: 0,
      minRate: 9.65,
      maxRate: 11,
      minTenureMonths: 0,
      maxTenureMonths: 0,
      maxTenureYears: 0,
      coverageAreas: "Geo Limit 75 KM",
      employmentTypes: ["Self-employed Business", "Salaried"],
      minVintageMonths: 0,
      processingFeeNote: "1% - 2%",
      notes: "LTV: 40% TO 90% | FOIR: 60% TO 90%",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 40, maxLtv: 90 },
        Commercial: { minLtv: 40, maxLtv: 90 },
        Industrial: { minLtv: 40, maxLtv: 90 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_06",
    data: {
      name: "INDUSIND BANK",
      loanTypes: ["Loan Against Property (LAP)", "Home Loan"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 80,
      minLtv: 0,
      maxLtv: 85,
      minLoanAmount: 500000,
      maxLoanAmount: 5000000,
      minRate: 11,
      maxRate: 14,
      minTenureMonths: 0,
      maxTenureMonths: 0,
      maxTenureYears: 0,
      coverageAreas: "50 KM",
      employmentTypes: [],
      minVintageMonths: 0,
      processingFeeNote: "1% - 2%",
      notes: "હાઉસિંગ બોર્ડ તથા આવાસન પ્રોજેક્ટ ની રિસેલ વાળી પ્રોપર્ટી પર લોન કરસુ.",
      productPolicies: {},
      propertyLtvs: {
        "Gram Panchayat": { minLtv: 0, maxLtv: 85 },
        Residential: { minLtv: 0, maxLtv: 85 },
        Commercial: { minLtv: 0, maxLtv: 85 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_07",
    data: {
      name: "SARASWAT CO OPERATIVE BANK",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 150,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 5000000,
      maxLoanAmount: 50000000,
      minRate: 9.75,
      maxRate: 10.75,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "",
      employmentTypes: ["Self-employed Business", "Salaried"],
      minVintageMonths: 0,
      processingFeeNote: "1% - 2%",
      notes:
        "Eligibility Programs: Vanilla Income base 5Cr, Gross Turnover 5Cr, Gross Receipts SEP 5Cr, Banking Surrogate 3Cr, EMI Multiplier 3Cr, Low LTV 3Cr, LRD 5Cr, Salaried 1Cr. 150% FOIR on Net Profit, 100% Depreciation added, Geo Limit 75km from branch, CIBIL 650 (individual) / CMR 7 (commercial). Funding on Residential/Commercial/Industrial Plots, Hospital/Nursing Home, Hotel/Resorts/Restaurant, School/Colleges, PG, Farmhouse Property.",
      productPolicies: {},
      propertyLtvs: {
        Commercial: { minLtv: 0, maxLtv: 80 },
        Industrial: { minLtv: 0, maxLtv: 80 },
        Residential: { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_08",
    data: {
      name: "POONAWALLA FINCORP",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 80,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 5100000,
      maxLoanAmount: 250000000,
      minRate: 9.95,
      maxRate: 12,
      minTenureMonths: 0,
      maxTenureMonths: 180,
      maxTenureYears: 15,
      coverageAreas:
        "Rajkot/Gondal/Morbi/Junagadh/Jamnagar/Gandhidham/Ahmedabad/Surat/Baroda",
      employmentTypes: [],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes:
        "Banking surrogate program Limit is 7.5 Cr with FOIR up to 80% (Divisor of 1.25 only). CC/OD Interest & EMI from other banks not obligated under banking",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 80 },
        Commercial: { minLtv: 0, maxLtv: 80 },
        Industrial: { minLtv: 0, maxLtv: 80 },
        "Plot / Land": { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_09",
    data: {
      name: "SARASWAT BANK",
      loanTypes: [],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 0,
      minLtv: 0,
      maxLtv: 100,
      minLoanAmount: 2500000,
      maxLoanAmount: 30000000,
      minRate: 8.75,
      maxRate: 15,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "UPTO 50 KM",
      employmentTypes: [],
      minVintageMonths: 0,
      processingFeeNote: "1.5 %",
      notes:
        "Program 1: GST Surrogate (Upto 3 Cr; Manufacturing 30% / Trading & Service 25% of Last 12M GST T/O; Last FY PAT positive). Program 2: Financial (Upto 3 Cr). Program 3: HYBRID CGTMSE (Collateral value 50%, CGTMSE part up to 2 Cr).",
      productPolicies: {},
      propertyLtvs: {},
      active: true,
    },
  },
  {
    id: "csv_lender_10",
    data: {
      name: "ANAND RATHI",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 65,
      minLtv: 0,
      maxLtv: 70,
      minLoanAmount: 4000000,
      maxLoanAmount: 45000000,
      minRate: 13,
      maxRate: 13,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT NEAR 50 KM , MORBI , JAMANAGAR",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1% - 1.25%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 70 },
        Commercial: { minLtv: 0, maxLtv: 70 },
        Industrial: { minLtv: 0, maxLtv: 70 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_11",
    data: {
      name: "AXIS FINANCE",
      loanTypes: ["Home Loan"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 75,
      minLtv: 0,
      maxLtv: 90,
      minLoanAmount: 7500000,
      maxLoanAmount: 5000000000,
      minRate: 10.75,
      maxRate: 14.5,
      minTenureMonths: 0,
      maxTenureMonths: 360,
      maxTenureYears: 30,
      coverageAreas:
        "RAJKOT , MORBI , THANGADH , CHOTILA , JASDAN , GONDAL , JETPUR , JUNAGADH , KALAVAD",
      employmentTypes: [],
      minVintageMonths: 0,
      processingFeeNote: "1%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {},
      active: true,
    },
  },
  {
    id: "csv_lender_12",
    data: {
      name: "GODREJ CAPITAL",
      loanTypes: ["Home Loan"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 50,
      minLtv: 0,
      maxLtv: 50,
      minLoanAmount: 500000,
      maxLoanAmount: 5000000,
      minRate: 12,
      maxRate: 18,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT",
      employmentTypes: [],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {},
      active: true,
    },
  },
  {
    id: "csv_lender_13",
    data: {
      name: "EASY HOME FINANCE",
      loanTypes: ["Home Loan", "Loan Against Property (LAP)"],
      minCibil: 650,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 75,
      minLtv: 0,
      maxLtv: 70,
      minLoanAmount: 200000,
      maxLoanAmount: 7500000,
      minRate: 10,
      maxRate: 16,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT , JUNAGADH",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 70 },
        Industrial: { minLtv: 0, maxLtv: 70 },
        "Plot / Land": { minLtv: 0, maxLtv: 70 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_14",
    data: {
      name: "GODREJ FINANCE",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 80,
      minLtv: 0,
      maxLtv: 85,
      minLoanAmount: 5000000,
      maxLoanAmount: 150000000,
      minRate: 9.5,
      maxRate: 11,
      minTenureMonths: 0,
      maxTenureMonths: 360,
      maxTenureYears: 30,
      coverageAreas: "RAJKOT , JUNAGADH",
      employmentTypes: ["Salaried", "Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 85 },
        Commercial: { minLtv: 0, maxLtv: 85 },
        Industrial: { minLtv: 0, maxLtv: 85 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_15",
    data: {
      name: "IDFC FIRST BANK",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 65,
      minLtv: 0,
      maxLtv: 65,
      minLoanAmount: 5000000,
      maxLoanAmount: 100000000,
      minRate: 11,
      maxRate: 13,
      minTenureMonths: 0,
      maxTenureMonths: 180,
      maxTenureYears: 15,
      coverageAreas: "RAJKOT",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 65 },
        Commercial: { minLtv: 0, maxLtv: 65 },
        Industrial: { minLtv: 0, maxLtv: 65 },
        "Plot / Land": { minLtv: 0, maxLtv: 65 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_16",
    data: {
      name: "HERO FINCORP LTD",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 70,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 3000000,
      maxLoanAmount: 50000000,
      minRate: 10.5,
      maxRate: 12.5,
      minTenureMonths: 0,
      maxTenureMonths: 180,
      maxTenureYears: 15,
      coverageAreas: "RAJKOT , JUNAGADH",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 80 },
        Commercial: { minLtv: 0, maxLtv: 80 },
        "Mixed use": { minLtv: 0, maxLtv: 80 },
        Industrial: { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_17",
    data: {
      name: "WONDER HOME FINANCE",
      loanTypes: ["Loan Against Property (LAP)", "Home Loan"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 70,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 500000,
      maxLoanAmount: 7500000,
      minRate: 11.5,
      maxRate: 17,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT , GONDAL , JETPUR , CHOTILA , JASDAN",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 80 },
        "Plot / Land": { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_18",
    data: {
      name: "CITY UNION BANK",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 60,
      minLtv: 0,
      maxLtv: 80,
      minLoanAmount: 3000000,
      maxLoanAmount: 150000000,
      minRate: 9.5,
      maxRate: 14,
      minTenureMonths: 0,
      maxTenureMonths: 180,
      maxTenureYears: 15,
      coverageAreas:
        "Rajkot, shapar, gondal, Junagadh , bhavnagar , SurendraNagar, Porbandar ,jamnagar morbi,gandhidham , bhuj , Madhapur",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "1%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 80 },
        Commercial: { minLtv: 0, maxLtv: 80 },
        Industrial: { minLtv: 0, maxLtv: 80 },
      },
      active: true,
    },
  },
  {
    id: "csv_lender_19",
    data: {
      name: "RATNANNAFIN CAPITAL",
      loanTypes: ["Loan Against Property (LAP)"],
      minCibil: 700,
      minMonthlyIncome: 0,
      minFoir: 0,
      maxFoir: 50,
      minLtv: 0,
      maxLtv: 90,
      minLoanAmount: 500000,
      maxLoanAmount: 75000000,
      minRate: 12.5,
      maxRate: 18,
      minTenureMonths: 0,
      maxTenureMonths: 240,
      maxTenureYears: 20,
      coverageAreas: "RAJKOT",
      employmentTypes: ["Self-employed Business"],
      minVintageMonths: 0,
      processingFeeNote: "2%",
      notes: "",
      productPolicies: {},
      propertyLtvs: {
        Residential: { minLtv: 0, maxLtv: 90 },
        Commercial: { minLtv: 0, maxLtv: 90 },
        Industrial: { minLtv: 0, maxLtv: 90 },
        "Mixed use": { minLtv: 0, maxLtv: 90 },
      },
      active: true,
    },
  },
];

export function getFallbackCsvLenders(): Lender[] {
  return INITIAL_CSV_LENDERS.map((entry) => ({
    id: entry.id,
    ...entry.data,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function importCsvLendersIfMissing(
  existingLenders: Lender[]
): Promise<boolean> {
  const alreadyHasCsv = existingLenders.some((l) =>
    l.id.startsWith("csv_lender_")
  );
  if (alreadyHasCsv) {
    if (typeof window !== "undefined") {
      localStorage.setItem(CSV_LENDERS_IMPORT_KEY, "1");
    }
    return false;
  }
  if (
    typeof window !== "undefined" &&
    localStorage.getItem(CSV_LENDERS_IMPORT_KEY) === "1"
  ) {
    return false;
  }

  for (const entry of INITIAL_CSV_LENDERS) {
    await saveLender(entry.data, entry.id);
  }
  if (typeof window !== "undefined") {
    localStorage.setItem(CSV_LENDERS_IMPORT_KEY, "1");
  }
  return true;
}

function normalizeApplication(
  id: string,
  raw: Record<string, unknown>
): LoanApplication {
  return {
    id,
    userId: String(raw.userId || ""),
    applicantName: String(raw.applicantName || ""),
    mobile: String(raw.mobile || ""),
    pan: String(raw.pan || ""),
    constitution: String(raw.constitution || "Individual - Salaried"),
    loanType: String(raw.loanType || "Personal Loan"),
    lenderName: String(raw.lenderName || ""),
    requestedAmount: Number(raw.requestedAmount) || 0,
    sanctionedAmount: Number(raw.sanctionedAmount) || 0,
    interestRate: Number(raw.interestRate) || 0,
    tenureMonths: Number(raw.tenureMonths) || 0,
    leadSource: String(raw.leadSource || ""),
    applicationDate: String(raw.applicationDate || ""),
    cibilScore: Number(raw.cibilScore) || 0,
    monthlyIncome: Number(raw.monthlyIncome) || 0,
    stage: (raw.stage as LoanApplication["stage"]) || "Lead",
    checklist: Array.isArray(raw.checklist) ? raw.checklist.map(String) : [],
    notes: String(raw.notes || ""),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- Per-User Applications ---
export async function fetchUserApplications(
  uid: string
): Promise<LoanApplication[]> {
  const path = "applications";
  try {
    const q = query(
      collection(db, "applications"),
      where("userId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeApplication(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveApplication(
  uid: string,
  app: Omit<LoanApplication, "id" | "userId" | "createdAt" | "updatedAt">,
  existingId?: string
): Promise<string> {
  const id =
    existingId || `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `applications/${id}`;
  const payload = {
    applicantName: app.applicantName.trim().slice(0, 120),
    mobile: app.mobile.trim().slice(0, 20),
    pan: (app.pan || "").trim().toUpperCase().slice(0, 20),
    constitution: (app.constitution || "Individual - Salaried").slice(0, 80),
    loanType: app.loanType.slice(0, 80),
    lenderName: app.lenderName.slice(0, 120),
    requestedAmount: Number(app.requestedAmount) || 0,
    sanctionedAmount: Number(app.sanctionedAmount) || 0,
    interestRate: Number(app.interestRate) || 0,
    tenureMonths: Number(app.tenureMonths) || 0,
    leadSource: (app.leadSource || "").trim().slice(0, 120),
    applicationDate: (app.applicationDate || "").trim().slice(0, 30),
    cibilScore: Number(app.cibilScore) || 0,
    monthlyIncome: Number(app.monthlyIncome) || 0,
    stage: app.stage,
    checklist: app.checklist.slice(0, 20),
    notes: app.notes.slice(0, 1000),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, "applications", existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "applications", id), {
        ...payload,
        userId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "users", uid), {
        appCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteApplication(uid: string, id: string): Promise<void> {
  const path = `applications/${id}`;
  try {
    await deleteDoc(doc(db, "applications", id));
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    const currentCount = Number(userSnap.data()?.appCount) || 0;
    if (currentCount > 0) {
      await updateDoc(userRef, {
        appCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Per-User Cashflows ---
export async function fetchUserCashflows(uid: string): Promise<CashflowEntry[]> {
  const path = "cashflows";
  try {
    const q = query(
      collection(db, "cashflows"),
      where("userId", "==", uid),
      orderBy("createdAt", "desc"),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CashflowEntry, "id">),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCashflow(
  uid: string,
  flow: Omit<CashflowEntry, "id" | "userId" | "createdAt" | "updatedAt">,
  existingId?: string
): Promise<string> {
  const id =
    existingId || `flow_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `cashflows/${id}`;
  const payload = {
    title: flow.title.trim().slice(0, 160),
    category: flow.category.slice(0, 60),
    kind: flow.kind,
    amount: Number(flow.amount) || 0,
    entryDate: flow.entryDate.slice(0, 30),
    applicationId: flow.applicationId.slice(0, 128),
    notes: flow.notes.slice(0, 500),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, "cashflows", existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "cashflows", id), {
        ...payload,
        userId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteCashflow(id: string): Promise<void> {
  const path = `cashflows/${id}`;
  try {
    await deleteDoc(doc(db, "cashflows", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Per-User Layered SVG Graphics ---
export async function fetchUserGraphics(uid: string): Promise<SavedGraphic[]> {
  const path = "graphics";
  try {
    const q = query(
      collection(db, "graphics"),
      where("userId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedGraphic, "id">),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGraphic(
  uid: string,
  graphic: { title: string; prompt: string; svgContent: string },
  existingId?: string
): Promise<string> {
  const id =
    existingId || `gfx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `graphics/${id}`;
  const payload = {
    title: graphic.title.trim().slice(0, 160) || "Untitled Graphic",
    prompt: graphic.prompt.slice(0, 1000),
    svgContent: graphic.svgContent.slice(0, 400000),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, "graphics", existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "graphics", id), {
        ...payload,
        userId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteGraphic(id: string): Promise<void> {
  const path = `graphics/${id}`;
  try {
    await deleteDoc(doc(db, "graphics", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Per-User Bank RM (Relationship Manager) Directory ---
function normalizeBankRm(
  id: string,
  raw: Record<string, unknown>
): BankRmContact {
  return {
    id,
    userId: String(raw.userId || ""),
    name: String(raw.name || ""),
    bankName: String(raw.bankName || ""),
    designation: String(raw.designation || ""),
    phone: String(raw.phone || ""),
    whatsappNumber: String(raw.whatsappNumber || ""),
    email: String(raw.email || ""),
    city: String(raw.city || ""),
    coverageAreas: String(raw.coverageAreas || ""),
    products: Array.isArray(raw.products)
      ? raw.products.map((p) => String(p).trim()).filter(Boolean).slice(0, 15)
      : [],
    branchName: String(raw.branchName || ""),
    notes: String(raw.notes || ""),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function fetchUserBankRms(uid: string): Promise<BankRmContact[]> {
  const path = "bankRms";
  try {
    const q = query(
      collection(db, "bankRms"),
      where("userId", "==", uid),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeBankRm(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const bankCmp = a.bankName.localeCompare(b.bankName);
        if (bankCmp !== 0) return bankCmp;
        return a.name.localeCompare(b.name);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBankRm(
  uid: string,
  rm: Omit<BankRmContact, "id" | "userId" | "createdAt" | "updatedAt">,
  existingId?: string
): Promise<string> {
  const id =
    existingId || `rm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `bankRms/${id}`;
  const cleanProducts = Array.from(
    new Set(
      rm.products
        .map((p) => p.trim().slice(0, 80))
        .filter(Boolean)
    )
  ).slice(0, 15);

  const payload = {
    name: rm.name.trim().slice(0, 120),
    bankName: rm.bankName.trim().slice(0, 120),
    designation: rm.designation.trim().slice(0, 80),
    phone: rm.phone.trim().slice(0, 20),
    whatsappNumber: rm.whatsappNumber.trim().slice(0, 20),
    email: rm.email.trim().slice(0, 160),
    city: rm.city.trim().slice(0, 80),
    coverageAreas: rm.coverageAreas.trim().slice(0, 300),
    products: cleanProducts,
    branchName: rm.branchName.trim().slice(0, 120),
    notes: rm.notes.trim().slice(0, 1000),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, "bankRms", existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "bankRms", id), {
        ...payload,
        userId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteBankRm(id: string): Promise<void> {
  const path = `bankRms/${id}`;
  try {
    await deleteDoc(doc(db, "bankRms", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
