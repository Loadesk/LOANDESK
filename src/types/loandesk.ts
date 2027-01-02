export type UserRole = "advisor" | "owner";

export const PRIME_OWNER_EMAIL = "studywell344@gmail.com";

export const BORROWER_CONSTITUTIONS = [
  "Individual - Salaried",
  "Individual - Self-employed",
  "Proprietorship",
  "Partnership",
  "LLP",
  "Private Limited Company",
  "Public Limited Company",
] as const;

export const LOAN_PRODUCTS = [
  "Personal Loan",
  "Home Loan",
  "Loan Against Property (LAP)",
  "Business Loan",
  "MSME Loan",
  "Working Capital Finance",
  "Cash Credit (CC)",
  "Overdraft (OD)",
  "Machinery and Equipment Finance",
  "Commercial Vehicle Loan",
  "Car and Two-Wheeler Loan",
  "Project Finance",
  "Construction Finance",
  "Education Loan",
  "Gold Loan",
  "Loan Against Securities",
  "Balance Transfer / Loan Takeover",
  "Corporate Term Loan",
  "Consortium Finance",
  "Builder and Real Estate Finance",
] as const;

export const CUSTOMER_PROFILES = [
  "Salaried",
  "Self-employed Professional",
  "Self-employed Business",
  "Company / LLP / Partnership",
  "NRI",
] as const;

export const PROPERTY_TYPES = [
  "Residential",
  "Commercial",
  "Industrial",
  "Plot / Land",
  "Gram Panchayat",
  "Mixed use",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number] | string;

export interface PropertyLtvOverride {
  minLtv: number;
  maxLtv: number;
}

export interface ProductPolicyOverride {
  minRate: number;
  maxRate: number;
  minLtv: number;
  maxLtv: number;
  minFoir: number;
  maxFoir: number;
  minCibil?: number;
  minMonthlyIncome?: number;
  minLoanAmount?: number;
  maxLoanAmount?: number;
  minTenureMonths?: number;
  maxTenureMonths?: number;
  minVintageMonths?: number;
  employmentTypes?: string[];
  propertyLtvs?: Record<string, PropertyLtvOverride>;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  blocked: boolean;
  approvalStatus?: "pending" | "approved";
  isDemo?: boolean;
  appCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActiveSession {
  userId: string;
  deviceId: string;
  sessionToken: string;
  deviceLabel: string;
  signedInAt?: unknown;
  updatedAt?: unknown;
}

export type LoanType = (typeof LOAN_PRODUCTS)[number] | string;

export type EmploymentType = (typeof CUSTOMER_PROFILES)[number] | string;

export type ApplicationStage =
  | "Lead"
  | "Intake"
  | "Docs Pending"
  | "Logged In"
  | "Sanctioned"
  | "Disbursed"
  | "Declined";

export const RM_PRODUCT_OPTIONS = [
  "Home Loan",
  "LAP",
  "Business Loan",
  "Used Car",
  "Personal Loan",
  "MSME Loan",
  "Balance Transfer",
  "New Car",
  "Commercial Vehicle",
  "Working Capital",
  "Construction Finance",
  "Machinery Finance",
  "Education Loan",
  "Gold Loan",
] as const;

export interface BankRmContact {
  id: string;
  userId: string;
  name: string;
  bankName: string;
  designation: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  city: string;
  coverageAreas: string;
  products: string[];
  branchName: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Lender {
  id: string;
  name: string;
  loanTypes: string[];
  minCibil: number;
  minMonthlyIncome: number;
  minFoir: number;
  maxFoir: number;
  minLtv: number;
  maxLtv: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  minRate: number;
  maxRate: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  maxTenureYears: number;
  coverageAreas: string;
  employmentTypes: string[];
  minVintageMonths: number;
  processingFeeNote: string;
  notes: string;
  productPolicies: Record<string, ProductPolicyOverride>;
  propertyLtvs: Record<string, PropertyLtvOverride>;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoanApplication {
  id: string;
  userId: string;
  applicantName: string;
  mobile: string;
  pan: string;
  constitution: string;
  loanType: string;
  lenderName: string;
  requestedAmount: number;
  sanctionedAmount: number;
  interestRate: number;
  tenureMonths: number;
  leadSource: string;
  applicationDate: string;
  cibilScore: number;
  monthlyIncome: number;
  stage: ApplicationStage;
  checklist: string[];
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CashflowEntry {
  id: string;
  userId: string;
  title: string;
  category: string;
  kind: "inflow" | "outflow";
  amount: number;
  entryDate: string;
  applicationId: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedGraphic {
  id: string;
  userId: string;
  title: string;
  prompt: string;
  svgContent: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchCandidateProperty {
  type: string;
  value: number;
}

export type MatchStatus =
  | "Basic Match"
  | "Conditional"
  | "Insufficient Data"
  | "Not Matched";

export type CriterionOutcome =
  | "Passed"
  | "Failed"
  | "Conditional"
  | "Not Provided"
  | "Not Configured"
  | "To Verify"
  | "Not Applicable";

export type PolicyVerificationState =
  | "Verified"
  | "Indicative"
  | "Not Configured"
  | "To Verify";

export interface MatchCriterionCheck {
  code: string;
  criterion: string;
  outcome: CriterionOutcome;
  detail: string;
  source?: string;
}

export interface PropertyLtvBreakdown {
  type: string;
  value: number;
  minLtv: number;
  maxLtv: number;
  capAmount: number;
  source: string;
  state: PolicyVerificationState;
}

export interface DocumentReadiness {
  requiredCount: number;
  availableDocs: string[];
  missingMandatoryDocs: string[];
  missingConditionalDocs: string[];
  loginPendingDocs: string[];
  stageSummary: string;
}

export interface MatchCandidateProfile {
  loanType: LoanType;
  employmentType: EmploymentType;
  monthlyIncome: number;
  monthlyIncomeProvided?: boolean;
  existingEmi: number;
  existingEmiConfirmed?: boolean;
  requestedAmount: number;
  requestedAmountProvided?: boolean;
  tenureYears: number;
  tenureProvided?: boolean;
  cibilScore: number;
  cibilProvided?: boolean;
  vintageMonths: number;
  vintageProvided?: boolean;
  city?: string;
  stateName?: string;
  propertyValue?: number;
  properties?: MatchCandidateProperty[];
  documentsHeld?: string[];
}

export interface LenderMatchResult {
  lender: Lender;
  status: MatchStatus;
  score: number;
  rank: number;
  eligibleAmount: number;
  incomeEligibleAmount: number;
  ltvEligibleAmount: number | null;
  ticketEligibleAmount: number | null;
  tenureEligibleMonths: number | null;
  limitingFactor: string;
  availableEmi: number;
  assumedRateUsed: number | null;
  assumedFoirUsed: number | null;
  proposedEmi: number;
  proposedEmiBasis: "Requested Amount" | "Indicative Eligible Amount" | "Not Assessed";
  projectedFoir: number | null;
  rateRange: string;
  rateState: PolicyVerificationState;
  ltvRange: string;
  ltvState: PolicyVerificationState;
  foirRange: string;
  foirState: PolicyVerificationState;
  propertyBreakdowns: PropertyLtvBreakdown[];
  checks: MatchCriterionCheck[];
  reasonCodes: string[];
  reasons: string[];
  missingInputs: string[];
  toVerifyItems: string[];
  assumptions: string[];
  documentReadiness: DocumentReadiness;
  policySummary: string;
  rankExplanation: string;
}

export interface DocumentAnalysisField {
  label: string;
  value: string;
  category: string;
}

export interface DocumentAnalysisResult {
  documentTitle: string;
  documentType: string;
  summary: string;
  keyPoints: string[];
  extractedFields: DocumentAnalysisField[];
  verificationNotes: string[];
}

export type SubscriptionPlan = "trial" | "monthly" | "yearly";
export type PaidSubscriptionPlan = "monthly" | "yearly";
export type SubscriptionStatus = "trial" | "active" | "expired" | "cancelled";
export type SubscriptionPaymentMethod = "UPI" | "Bank Transfer" | "Card / Other";
export type SubscriptionRequestStatus = "pending" | "approved" | "rejected";

export interface SubscriptionRecord {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  amountInr: number;
  startedAt: unknown;
  expiresAt: unknown;
  lastPaymentRef: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  plan: PaidSubscriptionPlan;
  amountInr: number;
  billingCycleDays: number;
  paymentMethod: SubscriptionPaymentMethod;
  paymentReference: string;
  status: SubscriptionRequestStatus;
  adminNote: string;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BillingSettings {
  businessName: string;
  upiId: string;
  bankDetails: string;
  supportEmail: string;
  supportPhone: string;
  updatedAt?: unknown;
}

export type NavTabId =
  | "owner"
  | "dashboard"
  | "applications"
  | "matching"
  | "emi"
  | "eligibility"
  | "checklist"
  | "appraisal"
  | "workflow"
  | "data"
  | "lenders"
  | "bank-rms"
  | "loan-report"
  | "subscription";
