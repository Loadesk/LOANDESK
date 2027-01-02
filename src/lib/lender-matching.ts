import type {
  DocumentReadiness,
  Lender,
  LenderMatchResult,
  MatchCandidateProfile,
  MatchCriterionCheck,
  MatchStatus,
  PolicyVerificationState,
  PropertyLtvBreakdown,
} from "../types/loandesk";
import { isGujaratCity } from "./gujarat-cities";
import { calculateEligibility, calculateEMI, formatINR } from "./loan-math";

export const SECURED_PROPERTY_PRODUCTS = new Set<string>([
  "Home Loan",
  "Loan Against Property (LAP)",
  "Project Finance",
  "Construction Finance",
  "Builder and Real Estate Finance",
]);

export interface EffectiveLenderPolicy {
  minRate: number;
  maxRate: number;
  rateState: PolicyVerificationState;
  rateSource: string;
  minFoir: number;
  maxFoir: number;
  foirState: PolicyVerificationState;
  foirSource: string;
  minLtv: number;
  maxLtv: number;
  ltvState: PolicyVerificationState;
  ltvSource: string;
  minCibil: number;
  minMonthlyIncome: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number; // Canonical normalized months
  minVintageMonths: number;
  employmentTypes: string[];
  employmentSource: string;
}

const STATUS_RANK: Record<MatchStatus, number> = {
  "Basic Match": 4,
  Conditional: 3,
  "Insufficient Data": 2,
  "Not Matched": 1,
};

function normalizeLocationToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveEffectivePolicy(
  lender: Lender,
  loanType?: string,
  propertyType?: string
): EffectiveLenderPolicy {
  const prodPolicy =
    loanType && lender.productPolicies
      ? lender.productPolicies[loanType]
      : undefined;
  const prodPropLtv =
    propertyType && prodPolicy?.propertyLtvs
      ? prodPolicy.propertyLtvs[propertyType]
      : undefined;
  const lenderPropLtv =
    propertyType && lender.propertyLtvs
      ? lender.propertyLtvs[propertyType]
      : undefined;

  // ROI — field-by-field
  const minRate =
    prodPolicy && prodPolicy.minRate > 0 ? prodPolicy.minRate : lender.minRate || 0;
  const maxRate =
    prodPolicy && prodPolicy.maxRate > 0 ? prodPolicy.maxRate : lender.maxRate || 0;
  const rateFromProduct = Boolean(
    prodPolicy && (prodPolicy.minRate > 0 || prodPolicy.maxRate > 0)
  );
  const rateState: PolicyVerificationState =
    minRate > 0 || maxRate > 0 ? "Verified" : "To Verify";
  const rateSource = rateFromProduct
    ? "Product override"
    : minRate > 0 || maxRate > 0
      ? "Lender base"
      : "Not configured";

  // FOIR — field-by-field
  const minFoir =
    prodPolicy && prodPolicy.minFoir > 0 ? prodPolicy.minFoir : lender.minFoir || 0;
  const maxFoir =
    prodPolicy && prodPolicy.maxFoir > 0 ? prodPolicy.maxFoir : lender.maxFoir || 0;
  const foirFromProduct = Boolean(
    prodPolicy && (prodPolicy.minFoir > 0 || prodPolicy.maxFoir > 0)
  );
  const foirState: PolicyVerificationState =
    maxFoir > 0 ? "Verified" : "To Verify";
  const foirSource = foirFromProduct
    ? "Product override"
    : maxFoir > 0 || minFoir > 0
      ? "Lender base"
      : "Not configured";

  // LTV — field-by-field independent resolution (prevents overriding minLtv with 0 when only maxLtv is set)
  let minLtv = lender.minLtv || 0;
  let minLtvSource = minLtv > 0 ? "Lender base" : "Not configured";
  if (prodPolicy && prodPolicy.minLtv > 0) {
    minLtv = prodPolicy.minLtv;
    minLtvSource = "Product override";
  }
  if (lenderPropLtv && lenderPropLtv.minLtv > 0) {
    minLtv = lenderPropLtv.minLtv;
    minLtvSource = "Property override";
  }
  if (prodPropLtv && prodPropLtv.minLtv > 0) {
    minLtv = prodPropLtv.minLtv;
    minLtvSource = "Product + Property override";
  }

  let maxLtv = lender.maxLtv || 0;
  let maxLtvSource = maxLtv > 0 ? "Lender base" : "Not configured";
  if (prodPolicy && prodPolicy.maxLtv > 0) {
    maxLtv = prodPolicy.maxLtv;
    maxLtvSource = "Product override";
  }
  if (lenderPropLtv && lenderPropLtv.maxLtv > 0) {
    maxLtv = lenderPropLtv.maxLtv;
    maxLtvSource = "Property override";
  }
  if (prodPropLtv && prodPropLtv.maxLtv > 0) {
    maxLtv = prodPropLtv.maxLtv;
    maxLtvSource = "Product + Property override";
  }

  const ltvState: PolicyVerificationState =
    maxLtv > 0 ? "Verified" : minLtv > 0 ? "Indicative" : "To Verify";
  const ltvSource = maxLtv > 0 ? maxLtvSource : minLtvSource;

  // Extended product overrides (backwards compatible with base lender fields)
  const minCibil =
    prodPolicy?.minCibil && prodPolicy.minCibil > 0
      ? prodPolicy.minCibil
      : lender.minCibil || 0;
  const minMonthlyIncome =
    prodPolicy?.minMonthlyIncome && prodPolicy.minMonthlyIncome > 0
      ? prodPolicy.minMonthlyIncome
      : lender.minMonthlyIncome || 0;
  const minLoanAmount =
    prodPolicy?.minLoanAmount && prodPolicy.minLoanAmount > 0
      ? prodPolicy.minLoanAmount
      : lender.minLoanAmount || 0;
  const maxLoanAmount =
    prodPolicy?.maxLoanAmount && prodPolicy.maxLoanAmount > 0
      ? prodPolicy.maxLoanAmount
      : lender.maxLoanAmount || 0;
  const minTenureMonths =
    prodPolicy?.minTenureMonths && prodPolicy.minTenureMonths > 0
      ? prodPolicy.minTenureMonths
      : lender.minTenureMonths || 0;

  // Canonical tenure normalization (months) used across calc, warnings & display
  const maxTenureMonths =
    prodPolicy?.maxTenureMonths && prodPolicy.maxTenureMonths > 0
      ? prodPolicy.maxTenureMonths
      : lender.maxTenureMonths > 0
        ? lender.maxTenureMonths
        : lender.maxTenureYears > 0
          ? lender.maxTenureYears * 12
          : 0;

  const minVintageMonths =
    prodPolicy?.minVintageMonths && prodPolicy.minVintageMonths > 0
      ? prodPolicy.minVintageMonths
      : lender.minVintageMonths || 0;

  const hasProdEmp =
    Array.isArray(prodPolicy?.employmentTypes) &&
    prodPolicy.employmentTypes.length > 0;
  const employmentTypes = hasProdEmp
    ? prodPolicy!.employmentTypes!
    : Array.isArray(lender.employmentTypes)
      ? lender.employmentTypes
      : [];
  const employmentSource = hasProdEmp
    ? "Product override"
    : employmentTypes.length > 0
      ? "Lender base"
      : "Not configured";

  return {
    minRate,
    maxRate,
    rateState,
    rateSource,
    minFoir,
    maxFoir,
    foirState,
    foirSource,
    minLtv,
    maxLtv,
    ltvState,
    ltvSource,
    minCibil,
    minMonthlyIncome,
    minLoanAmount,
    maxLoanAmount,
    minTenureMonths,
    maxTenureMonths,
    minVintageMonths,
    employmentTypes,
    employmentSource,
  };
}

export function formatBandRange(
  minVal: number,
  maxVal: number,
  suffix = "%"
): string {
  if (minVal <= 0 && maxVal <= 0) return "To verify";
  if (minVal > 0 && maxVal > 0) {
    return minVal === maxVal
      ? `${minVal}${suffix}`
      : `${minVal}${suffix} to ${maxVal}${suffix}`;
  }
  if (maxVal > 0) return `Up to ${maxVal}${suffix}`;
  return `From ${minVal}${suffix}`;
}

export function formatLenderTicket(l: Lender): string {
  if (l.minLoanAmount <= 0 && l.maxLoanAmount <= 0) return "To verify";
  if (l.minLoanAmount > 0 && l.maxLoanAmount > 0) {
    return `${formatINR(l.minLoanAmount)} to ${formatINR(l.maxLoanAmount)}`;
  }
  if (l.maxLoanAmount > 0) return `Up to ${formatINR(l.maxLoanAmount)}`;
  return `From ${formatINR(l.minLoanAmount)}`;
}

export function formatLenderTenure(l: Lender): string {
  const minM = l.minTenureMonths || 0;
  const maxM =
    l.maxTenureMonths > 0
      ? l.maxTenureMonths
      : l.maxTenureYears > 0
        ? l.maxTenureYears * 12
        : 0;
  if (minM <= 0 && maxM <= 0) return "To verify";
  if (minM > 0 && maxM > 0) return `${minM} to ${maxM} months`;
  if (maxM > 0) return `Up to ${maxM} months`;
  return `From ${minM} months`;
}

export function formatLenderRate(l: Lender, loanType?: string): string {
  const eff = resolveEffectivePolicy(l, loanType);
  return formatBandRange(eff.minRate, eff.maxRate, "%");
}

export function formatLenderLtv(
  l: Lender,
  loanType?: string,
  propertyType?: string
): string {
  const eff = resolveEffectivePolicy(l, loanType, propertyType);
  return formatBandRange(eff.minLtv, eff.maxLtv, "%");
}

export function formatLenderFoir(l: Lender, loanType?: string): string {
  const eff = resolveEffectivePolicy(l, loanType);
  return formatBandRange(eff.minFoir, eff.maxFoir, "%");
}

export function describeMatch(lender: Lender, loanType?: string): string {
  const eff = resolveEffectivePolicy(lender, loanType);
  return [
    eff.minCibil > 0 ? `CIBIL ${eff.minCibil}+` : "CIBIL to verify",
    `FOIR ${formatBandRange(eff.minFoir, eff.maxFoir, "%")}`,
    `LTV ${formatBandRange(eff.minLtv, eff.maxLtv, "%")}`,
    `Ticket ${formatLenderTicket(lender)}`,
    `Rate ${formatBandRange(eff.minRate, eff.maxRate, "%")}`,
  ].join(" · ");
}

/**
 * Evaluates document readiness using the 13 customer-side document checkboxes
 * against mandatory/conditional requirements for the selected loan product and profile.
 * Financial eligibility is kept strictly separate from document readiness.
 */
function evaluateDocumentReadiness(
  loanType: string,
  employmentType: string,
  heldDocsInput?: string[]
): DocumentReadiness {
  const heldSet = new Set(
    (heldDocsInput || []).map((d) => d.trim().toLowerCase())
  );

  const mandatory: string[] = ["PAN", "Aadhaar", "Bank statements"];
  const conditional: string[] = ["Existing loan statement"];

  const isSalaried = employmentType === "Salaried";
  if (isSalaried) {
    mandatory.push("Salary slips", "Form 16");
  } else {
    mandatory.push("ITR", "Business proof");
    conditional.push("Audited financials", "GST returns");
  }

  if (SECURED_PROPERTY_PRODUCTS.has(loanType)) {
    mandatory.push("Property title deed");
    conditional.push("Approved plan", "Property tax receipt");
  }

  if (loanType === "Balance Transfer / Loan Takeover") {
    if (!mandatory.includes("Existing loan statement")) {
      mandatory.push("Existing loan statement");
      const idx = conditional.indexOf("Existing loan statement");
      if (idx >= 0) conditional.splice(idx, 1);
    }
  }

  const uniqueMandatory = Array.from(new Set(mandatory));
  const uniqueConditional = Array.from(new Set(conditional));
  const allRequired = [...uniqueMandatory, ...uniqueConditional];

  const availableDocs = allRequired.filter((d) => heldSet.has(d.toLowerCase()));
  const missingMandatoryDocs = uniqueMandatory.filter(
    (d) => !heldSet.has(d.toLowerCase())
  );
  const missingConditionalDocs = uniqueConditional.filter(
    (d) => !heldSet.has(d.toLowerCase())
  );

  const stageSummary =
    missingMandatoryDocs.length === 0
      ? missingConditionalDocs.length === 0
        ? "All mapped docs ready"
        : `Login docs ready · ${missingConditionalDocs.length} conditional pending`
      : `${missingMandatoryDocs.length} mandatory doc${
          missingMandatoryDocs.length === 1 ? "" : "s"
        } pending`;

  return {
    requiredCount: allRequired.length,
    availableDocs,
    missingMandatoryDocs,
    missingConditionalDocs,
    loginPendingDocs: missingMandatoryDocs,
    stageSummary,
  };
}

function profileMatchesLender(accepted: string[], candidate: string): boolean {
  if (accepted.includes(candidate)) return true;
  if (
    candidate === "Self-employed Professional" &&
    (accepted.includes("Professional") || accepted.includes("Self-Employed"))
  ) {
    return true;
  }
  if (
    (candidate === "Self-employed Business" ||
      candidate === "Company / LLP / Partnership") &&
    accepted.includes("Self-Employed")
  ) {
    return true;
  }
  return false;
}

export function evaluateLenders(
  profile: MatchCandidateProfile,
  lenders: Lender[]
): LenderMatchResult[] {
  const isSecuredPropertyLoan = SECURED_PROPERTY_PRODUCTS.has(profile.loanType);
  const valuedProps = (profile.properties || []).filter((p) => p.value > 0);
  const fallbackPropValue =
    valuedProps.length === 0 && (profile.propertyValue || 0) > 0
      ? profile.propertyValue || 0
      : 0;
  const totalOfferedPropertyValue =
    valuedProps.reduce((sum, p) => sum + p.value, 0) + fallbackPropValue;

  const primaryPropType =
    valuedProps[0]?.type || profile.properties?.[0]?.type || undefined;

  // Distinguish Not Provided vs Explicit Zero cleanly
  const requestedProvided =
    profile.requestedAmountProvided !== undefined
      ? profile.requestedAmountProvided && profile.requestedAmount > 0
      : profile.requestedAmount > 0;
  const tenureProvided =
    profile.tenureProvided !== undefined
      ? profile.tenureProvided && profile.tenureYears > 0
      : profile.tenureYears > 0;
  const incomeProvided =
    profile.monthlyIncomeProvided !== undefined
      ? profile.monthlyIncomeProvided && profile.monthlyIncome > 0
      : profile.monthlyIncome > 0;
  const existingEmiConfirmed =
    profile.existingEmiConfirmed !== undefined
      ? profile.existingEmiConfirmed
      : profile.existingEmi > 0;
  const cibilProvided =
    profile.cibilProvided !== undefined
      ? profile.cibilProvided && profile.cibilScore > 0
      : profile.cibilScore > 0;
  const vintageProvided =
    profile.vintageProvided !== undefined
      ? profile.vintageProvided
      : profile.vintageMonths > 0;

  const normCity = normalizeLocationToken(profile.city || "");
  const normState = normalizeLocationToken(profile.stateName || "");
  const hasLocationInput = Boolean(normCity || normState);

  // Common customer-level missing mandatory inputs
  const baseMissingInputs: string[] = [];
  if (!requestedProvided) baseMissingInputs.push("Loan required (₹)");
  if (!tenureProvided) baseMissingInputs.push("Tenure (months)");
  if (!incomeProvided) baseMissingInputs.push("Monthly income (₹)");
  if (!existingEmiConfirmed) {
    baseMissingInputs.push("Existing EMI (enter amount or confirm ₹0)");
  }
  if (!cibilProvided) baseMissingInputs.push("CIBIL score (300–900)");
  else if (profile.cibilScore < 300 || profile.cibilScore > 900) {
    baseMissingInputs.push("Valid CIBIL score (300–900)");
  }
  if (!hasLocationInput) baseMissingInputs.push("City / State");
  if (isSecuredPropertyLoan && totalOfferedPropertyValue <= 0) {
    baseMissingInputs.push("Property value (₹) for secured loan");
  }

  const documentReadiness = evaluateDocumentReadiness(
    profile.loanType,
    profile.employmentType,
    profile.documentsHeld
  );

  const results: LenderMatchResult[] = lenders
    .filter((l) => l.active)
    .map((lender) => {
      const checks: MatchCriterionCheck[] = [];
      const reasonCodes: string[] = [];
      const missingInputs = [...baseMissingInputs];
      const toVerifyItems: string[] = [];
      const assumptions: string[] = [];

      let hardFail = false;
      let hasConditional = false;
      let hasMaterialUnverifiedPolicy = false;
      let softPenalty = 0;

      const eff = resolveEffectivePolicy(
        lender,
        profile.loanType,
        primaryPropType
      );

      // 1. Loan product fit
      if (lender.loanTypes.length === 0) {
        hasMaterialUnverifiedPolicy = true;
        toVerifyItems.push("Loan products offered");
        reasonCodes.push("PRODUCT_TO_VERIFY");
        checks.push({
          code: "PRODUCT_TO_VERIFY",
          criterion: "Loan product",
          outcome: "To Verify",
          detail: "Lender product list is not configured",
        });
      } else if (!lender.loanTypes.includes(profile.loanType)) {
        hardFail = true;
        reasonCodes.push("PRODUCT_NOT_OFFERED");
        checks.push({
          code: "PRODUCT_NOT_OFFERED",
          criterion: "Loan product",
          outcome: "Failed",
          detail: `Does not offer ${profile.loanType}`,
        });
      } else {
        checks.push({
          code: "PRODUCT_MATCH",
          criterion: "Loan product",
          outcome: "Passed",
          detail: `Offers ${profile.loanType}`,
        });
      }

      // 2. Borrower profile fit (no silent "accepts all" when unconfigured)
      if (eff.employmentTypes.length === 0) {
        hasConditional = true;
        softPenalty += 5;
        toVerifyItems.push("Accepted customer profiles");
        reasonCodes.push("PROFILE_TO_VERIFY");
        checks.push({
          code: "PROFILE_TO_VERIFY",
          criterion: "Customer profile",
          outcome: "To Verify",
          detail: "Accepted borrower profiles not configured on lender",
          source: eff.employmentSource,
        });
      } else if (
        !profileMatchesLender(eff.employmentTypes, profile.employmentType)
      ) {
        hardFail = true;
        reasonCodes.push("PROFILE_EXCLUDED");
        checks.push({
          code: "PROFILE_EXCLUDED",
          criterion: "Customer profile",
          outcome: "Failed",
          detail: `Excludes ${profile.employmentType} profile`,
          source: eff.employmentSource,
        });
      } else {
        checks.push({
          code: "PROFILE_MATCH",
          criterion: "Customer profile",
          outcome: "Passed",
          detail: `Accepts ${profile.employmentType}`,
          source: eff.employmentSource,
        });
      }

      // 3. CIBIL score check
      if (eff.minCibil <= 0) {
        toVerifyItems.push("Minimum CIBIL norm");
        hasConditional = true;
        softPenalty += 5;
        reasonCodes.push("CIBIL_POLICY_TO_VERIFY");
        checks.push({
          code: "CIBIL_POLICY_TO_VERIFY",
          criterion: "CIBIL score",
          outcome: "Not Configured",
          detail: "Minimum CIBIL norm not configured (verify with lender)",
        });
      } else if (
        !cibilProvided ||
        profile.cibilScore < 300 ||
        profile.cibilScore > 900
      ) {
        reasonCodes.push("CIBIL_NOT_PROVIDED");
        checks.push({
          code: "CIBIL_NOT_PROVIDED",
          criterion: "CIBIL score",
          outcome: "Not Provided",
          detail: `Customer CIBIL required to check ${eff.minCibil}+ norm`,
        });
      } else if (profile.cibilScore < eff.minCibil) {
        const diff = eff.minCibil - profile.cibilScore;
        if (diff <= 20) {
          hasConditional = true;
          softPenalty += 15;
          reasonCodes.push("CIBIL_MINOR_GAP");
          checks.push({
            code: "CIBIL_MINOR_GAP",
            criterion: "CIBIL score",
            outcome: "Conditional",
            detail: `CIBIL ${profile.cibilScore} is ${diff} pts below norm (${eff.minCibil}+)`,
          });
        } else {
          hardFail = true;
          reasonCodes.push("CIBIL_BELOW_CUTOFF");
          checks.push({
            code: "CIBIL_BELOW_CUTOFF",
            criterion: "CIBIL score",
            outcome: "Failed",
            detail: `CIBIL ${profile.cibilScore} is below cutoff ${eff.minCibil}`,
          });
        }
      } else {
        checks.push({
          code: "CIBIL_PASS",
          criterion: "CIBIL score",
          outcome: "Passed",
          detail: `CIBIL ${profile.cibilScore} meets ${eff.minCibil}+ norm`,
        });
      }

      // 4. Minimum monthly income check
      if (eff.minMonthlyIncome <= 0) {
        checks.push({
          code: "MIN_INCOME_NOT_CONFIGURED",
          criterion: "Minimum income",
          outcome: "Not Configured",
          detail: "Minimum monthly income cutoff not specified",
        });
      } else if (!incomeProvided) {
        reasonCodes.push("INCOME_NOT_PROVIDED");
        checks.push({
          code: "INCOME_NOT_PROVIDED",
          criterion: "Minimum income",
          outcome: "Not Provided",
          detail: `Monthly income needed (norm ${formatINR(eff.minMonthlyIncome)})`,
        });
      } else if (profile.monthlyIncome < eff.minMonthlyIncome) {
        hardFail = true;
        reasonCodes.push("MIN_INCOME_FAILED");
        checks.push({
          code: "MIN_INCOME_FAILED",
          criterion: "Minimum income",
          outcome: "Failed",
          detail: `Monthly income ${formatINR(profile.monthlyIncome)} below ${formatINR(eff.minMonthlyIncome)}`,
        });
      } else {
        checks.push({
          code: "MIN_INCOME_PASS",
          criterion: "Minimum income",
          outcome: "Passed",
          detail: `Meets min income ${formatINR(eff.minMonthlyIncome)}`,
        });
      }

      // 5. Vintage check (now active from UI!)
      if (eff.minVintageMonths <= 0) {
        checks.push({
          code: "VINTAGE_NOT_CONFIGURED",
          criterion: "Vintage",
          outcome: "Not Configured",
          detail: "No minimum vintage requirement configured",
        });
      } else if (!vintageProvided) {
        missingInputs.push("Employment / business vintage (months)");
        reasonCodes.push("VINTAGE_NOT_PROVIDED");
        checks.push({
          code: "VINTAGE_NOT_PROVIDED",
          criterion: "Vintage",
          outcome: "Not Provided",
          detail: `Vintage required to check ${eff.minVintageMonths} mos norm`,
        });
      } else if (profile.vintageMonths < eff.minVintageMonths) {
        hasConditional = true;
        softPenalty += 10;
        reasonCodes.push("VINTAGE_BELOW_NORM");
        checks.push({
          code: "VINTAGE_BELOW_NORM",
          criterion: "Vintage",
          outcome: "Conditional",
          detail: `Vintage ${profile.vintageMonths} mos below norm (${eff.minVintageMonths} mos)`,
        });
      } else {
        checks.push({
          code: "VINTAGE_PASS",
          criterion: "Vintage",
          outcome: "Passed",
          detail: `Vintage ${profile.vintageMonths} mos meets ${eff.minVintageMonths} mos norm`,
        });
      }

      // 6. Controlled / exact location matching (no substring false positives!)
      const rawCoverage = (lender.coverageAreas || "").trim();
      const normCoverage = normalizeLocationToken(rawCoverage);
      if (!rawCoverage) {
        hasConditional = true;
        softPenalty += 5;
        toVerifyItems.push("Serviceable locations");
        reasonCodes.push("LOCATION_POLICY_TO_VERIFY");
        checks.push({
          code: "LOCATION_POLICY_TO_VERIFY",
          criterion: "Location coverage",
          outcome: "To Verify",
          detail: "Serviceable location list not configured",
        });
      } else if (
        normCoverage === "pan india" ||
        normCoverage === "all india"
      ) {
        checks.push({
          code: "LOCATION_PASS_PAN_INDIA",
          criterion: "Location coverage",
          outcome: "Passed",
          detail: "Pan India coverage",
        });
      } else if (!hasLocationInput) {
        reasonCodes.push("LOCATION_NOT_PROVIDED");
        checks.push({
          code: "LOCATION_NOT_PROVIDED",
          criterion: "Location coverage",
          outcome: "Not Provided",
          detail: `City / State required to verify coverage (${rawCoverage})`,
        });
      } else {
        const tokens = rawCoverage
          .split(/[,/]+/)
          .map(normalizeLocationToken)
          .filter(Boolean);
        const cityIsGujarat = normCity ? isGujaratCity(normCity) : false;

        let matchedToken = "";
        for (const token of tokens) {
          if (token === "all gujarat" || token === "gujarat") {
            if (normState === "gujarat" || cityIsGujarat) {
              matchedToken = "Gujarat";
              break;
            }
          } else if (
            (normCity && token === normCity) ||
            (normState && token === normState)
          ) {
            matchedToken = token;
            break;
          }
        }

        if (matchedToken) {
          checks.push({
            code: "LOCATION_PASS",
            criterion: "Location coverage",
            outcome: "Passed",
            detail: `Matched exact location coverage (${matchedToken})`,
          });
        } else {
          hasConditional = true;
          softPenalty += 15;
          toVerifyItems.push(
            `Location coverage for ${profile.city || profile.stateName}`
          );
          reasonCodes.push("LOCATION_TO_VERIFY");
          checks.push({
            code: "LOCATION_TO_VERIFY",
            criterion: "Location coverage",
            outcome: "To Verify",
            detail: `${profile.city || profile.stateName} not in configured list (${rawCoverage})`,
          });
        }
      }

      // 7. Normalized tenure check (never silently substitutes lender max when blank!)
      const requestedMonths = tenureProvided
        ? Math.round(profile.tenureYears * 12)
        : 0;
      const tenureEligibleMonths =
        requestedMonths > 0
          ? eff.maxTenureMonths > 0
            ? Math.min(requestedMonths, eff.maxTenureMonths)
            : requestedMonths
          : null;

      if (!tenureProvided) {
        reasonCodes.push("TENURE_NOT_PROVIDED");
        checks.push({
          code: "TENURE_NOT_PROVIDED",
          criterion: "Tenure",
          outcome: "Not Provided",
          detail: "Customer tenure not entered",
        });
      } else {
        if (eff.minTenureMonths > 0 && requestedMonths < eff.minTenureMonths) {
          hasConditional = true;
          softPenalty += 10;
          reasonCodes.push("TENURE_BELOW_MIN");
          checks.push({
            code: "TENURE_BELOW_MIN",
            criterion: "Tenure",
            outcome: "Conditional",
            detail: `Requested ${requestedMonths} mos below min ${eff.minTenureMonths} mos`,
          });
        } else if (
          eff.maxTenureMonths > 0 &&
          requestedMonths > eff.maxTenureMonths
        ) {
          hasConditional = true;
          softPenalty += 10;
          reasonCodes.push("TENURE_CAPPED");
          checks.push({
            code: "TENURE_CAPPED",
            criterion: "Tenure",
            outcome: "Conditional",
            detail: `Requested ${requestedMonths} mos capped at ${eff.maxTenureMonths} mos`,
          });
        } else if (eff.minTenureMonths === 0 && eff.maxTenureMonths === 0) {
          toVerifyItems.push("Tenure limit");
          checks.push({
            code: "TENURE_TO_VERIFY",
            criterion: "Tenure",
            outcome: "Not Configured",
            detail: `Using requested ${requestedMonths} mos (lender limit not configured)`,
          });
        } else {
          checks.push({
            code: "TENURE_PASS",
            criterion: "Tenure",
            outcome: "Passed",
            detail: `${requestedMonths} mos within allowed limit${
              eff.maxTenureMonths > 0 ? ` (max ${eff.maxTenureMonths} mos)` : ""
            }`,
          });
        }
      }

      // 8. ROI & FOIR Policy Verification — explicit assumptions only when estimating
      let assumedRateUsed: number | null = null;
      let rateForCalc = 0;
      if (eff.minRate > 0 && eff.maxRate > 0) {
        rateForCalc = (eff.minRate + eff.maxRate) / 2;
      } else if (eff.minRate > 0 || eff.maxRate > 0) {
        rateForCalc = eff.minRate || eff.maxRate;
      } else {
        hasMaterialUnverifiedPolicy = true;
        toVerifyItems.push("ROI band");
        assumedRateUsed = 10.5;
        rateForCalc = assumedRateUsed;
        assumptions.push(
          "Assumed 10.5% indicative ROI because lender rate is not configured"
        );
        reasonCodes.push("ROI_TO_VERIFY");
        checks.push({
          code: "ROI_TO_VERIFY",
          criterion: "ROI policy",
          outcome: "To Verify",
          detail: "ROI not configured — indicative 10.5% assumption used",
        });
      }

      let assumedFoirUsed: number | null = null;
      let foirForCalc = 0;
      if (eff.maxFoir > 0) {
        foirForCalc = eff.maxFoir;
      } else {
        hasMaterialUnverifiedPolicy = true;
        toVerifyItems.push("Maximum FOIR %");
        assumedFoirUsed = 60;
        foirForCalc = assumedFoirUsed;
        assumptions.push(
          "Assumed 60% indicative FOIR because lender max FOIR is not configured"
        );
        reasonCodes.push("FOIR_POLICY_TO_VERIFY");
        checks.push({
          code: "FOIR_POLICY_TO_VERIFY",
          criterion: "FOIR policy",
          outcome: "To Verify",
          detail: "Max FOIR not configured — indicative 60% assumption used",
        });
      }

      // 9. INDEPENDENT Calculation A — Income / FOIR Eligibility
      const safeExistingEmi = existingEmiConfirmed
        ? Math.max(0, profile.existingEmi)
        : 0;
      const calcMonths = tenureEligibleMonths ? Math.max(12, tenureEligibleMonths) : 0;

      const elig =
        incomeProvided && calcMonths > 0
          ? calculateEligibility(
              profile.monthlyIncome,
              safeExistingEmi,
              foirForCalc,
              rateForCalc,
              calcMonths
            )
          : {
              maxAllowedTotalEmi: 0,
              availableEmi: 0,
              eligibleLoanAmount: 0,
              currentFoirPct: 0,
            };

      const incomeEligibleAmount = Math.max(
        0,
        Math.round(elig.eligibleLoanAmount)
      );

      // 10. INDEPENDENT Calculation B — Collateral / Property-wise LTV Eligibility
      const propertyBreakdowns: PropertyLtvBreakdown[] = [];
      let ltvEligibleAmount: number | null = null;
      let ltvAnyUnconfigured = false;

      if (valuedProps.length > 0) {
        let sumCap = 0;
        let hasAnyCap = false;
        for (const prop of valuedProps) {
          const propPolicy = resolveEffectivePolicy(
            lender,
            profile.loanType,
            prop.type
          );
          if (propPolicy.maxLtv > 0) {
            hasAnyCap = true;
            const cap = Math.round((prop.value * propPolicy.maxLtv) / 100);
            sumCap += cap;
            propertyBreakdowns.push({
              type: prop.type,
              value: prop.value,
              minLtv: propPolicy.minLtv,
              maxLtv: propPolicy.maxLtv,
              capAmount: cap,
              source: propPolicy.ltvSource,
              state: "Verified",
            });
          } else {
            ltvAnyUnconfigured = true;
            propertyBreakdowns.push({
              type: prop.type,
              value: prop.value,
              minLtv: propPolicy.minLtv,
              maxLtv: 0,
              capAmount: 0,
              source: "Not configured",
              state: "To Verify",
            });
          }
        }
        if (hasAnyCap) ltvEligibleAmount = sumCap;
      } else if (fallbackPropValue > 0) {
        if (eff.maxLtv > 0) {
          const cap = Math.round((fallbackPropValue * eff.maxLtv) / 100);
          ltvEligibleAmount = cap;
          propertyBreakdowns.push({
            type: primaryPropType || "Property",
            value: fallbackPropValue,
            minLtv: eff.minLtv,
            maxLtv: eff.maxLtv,
            capAmount: cap,
            source: eff.ltvSource,
            state: "Verified",
          });
        } else {
          ltvAnyUnconfigured = true;
          propertyBreakdowns.push({
            type: primaryPropType || "Property",
            value: fallbackPropValue,
            minLtv: eff.minLtv,
            maxLtv: 0,
            capAmount: 0,
            source: "Not configured",
            state: "To Verify",
          });
        }
      }

      // Evaluate LTV criterion strictly against ltvEligibleAmount (never mixed with FOIR!)
      if (isSecuredPropertyLoan || totalOfferedPropertyValue > 0) {
        if (totalOfferedPropertyValue <= 0) {
          reasonCodes.push("PROPERTY_VALUE_NOT_PROVIDED");
          checks.push({
            code: "PROPERTY_VALUE_NOT_PROVIDED",
            criterion: "Collateral / LTV",
            outcome: "Not Provided",
            detail: "Property value required for secured loan LTV check",
          });
        } else if (ltvAnyUnconfigured && ltvEligibleAmount === null) {
          hasMaterialUnverifiedPolicy = true;
          toVerifyItems.push("Maximum LTV %");
          reasonCodes.push("LTV_POLICY_TO_VERIFY");
          checks.push({
            code: "LTV_POLICY_TO_VERIFY",
            criterion: "Collateral / LTV",
            outcome: "To Verify",
            detail: "Lender max LTV not configured for offered property type",
          });
        } else if (ltvEligibleAmount !== null) {
          const ltvLabel = propertyBreakdowns
            .filter((b) => b.maxLtv > 0)
            .map((b) => `${b.type} ${b.maxLtv}%`)
            .join(" + ");

          if (ltvAnyUnconfigured) {
            hasConditional = true;
            toVerifyItems.push("LTV for unconfigured collateral property");
          }

          if (requestedProvided && profile.requestedAmount > ltvEligibleAmount) {
            hasConditional = true;
            softPenalty += 15;
            reasonCodes.push("LTV_CAP_EXCEEDED");
            checks.push({
              code: "LTV_CAP_EXCEEDED",
              criterion: "Collateral / LTV",
              outcome: "Conditional",
              detail: `Requested ${formatINR(profile.requestedAmount)} exceeds LTV cap ${formatINR(
                ltvEligibleAmount
              )} (${ltvLabel})`,
              source: eff.ltvSource,
            });
          } else if (requestedProvided) {
            checks.push({
              code: "LTV_PASS",
              criterion: "Collateral / LTV",
              outcome: "Passed",
              detail: `Within LTV cap ${formatINR(ltvEligibleAmount)} (${ltvLabel})${
                eff.minLtv > 0 ? ` · Floor ${eff.minLtv}% display-only` : ""
              }`,
              source: eff.ltvSource,
            });
          } else {
            checks.push({
              code: "LTV_CAP_INFO",
              criterion: "Collateral / LTV",
              outcome: "Not Provided",
              detail: `LTV cap ${formatINR(ltvEligibleAmount)} (${ltvLabel}); requested amount missing`,
              source: eff.ltvSource,
            });
          }
        }
      } else {
        checks.push({
          code: "LTV_NOT_APPLICABLE",
          criterion: "Collateral / LTV",
          outcome: "Not Applicable",
          detail: "No collateral value provided / unsecured product",
        });
      }

      // 11. INDEPENDENT Calculation C — Ticket Size Eligibility
      const ticketEligibleAmount: number | null =
        eff.maxLoanAmount > 0 ? eff.maxLoanAmount : null;

      if (requestedProvided) {
        if (
          eff.minLoanAmount > 0 &&
          profile.requestedAmount < eff.minLoanAmount
        ) {
          hardFail = true;
          reasonCodes.push("TICKET_BELOW_MIN");
          checks.push({
            code: "TICKET_BELOW_MIN",
            criterion: "Ticket size",
            outcome: "Failed",
            detail: `Requested ${formatINR(profile.requestedAmount)} below min ticket ${formatINR(eff.minLoanAmount)}`,
          });
        } else if (
          eff.maxLoanAmount > 0 &&
          profile.requestedAmount > eff.maxLoanAmount
        ) {
          hasConditional = true;
          softPenalty += 20;
          reasonCodes.push("TICKET_ABOVE_MAX");
          checks.push({
            code: "TICKET_ABOVE_MAX",
            criterion: "Ticket size",
            outcome: "Conditional",
            detail: `Requested ${formatINR(profile.requestedAmount)} exceeds max ticket ${formatINR(eff.maxLoanAmount)}`,
          });
        } else if (eff.minLoanAmount === 0 && eff.maxLoanAmount === 0) {
          toVerifyItems.push("Loan ticket limits");
          checks.push({
            code: "TICKET_NOT_CONFIGURED",
            criterion: "Ticket size",
            outcome: "Not Configured",
            detail: "Ticket min/max limits not configured",
          });
        } else {
          checks.push({
            code: "TICKET_PASS",
            criterion: "Ticket size",
            outcome: "Passed",
            detail: `Within lender ticket range (${formatLenderTicket(lender)})`,
          });
        }
      }

      // 12. INDEPENDENT FOIR Shortfall Check — strictly against incomeEligibleAmount!
      if (requestedProvided && incomeProvided && calcMonths > 0) {
        if (incomeEligibleAmount < profile.requestedAmount) {
          const shortfallPct =
            ((profile.requestedAmount - incomeEligibleAmount) /
              profile.requestedAmount) *
            100;
          if (shortfallPct > 25) {
            hardFail = true;
            reasonCodes.push("FOIR_SHORTFALL_MAJOR");
            checks.push({
              code: "FOIR_SHORTFALL_MAJOR",
              criterion: "FOIR / Income capacity",
              outcome: "Failed",
              detail: `Income eligible ${formatINR(incomeEligibleAmount)} short of request by ${shortfallPct.toFixed(
                1
              )}% (>25% limit)`,
              source: eff.foirSource,
            });
          } else {
            hasConditional = true;
            softPenalty += 15;
            reasonCodes.push("FOIR_SHORTFALL_MINOR");
            checks.push({
              code: "FOIR_SHORTFALL_MINOR",
              criterion: "FOIR / Income capacity",
              outcome: "Conditional",
              detail: `Income / FOIR caps amount at ${formatINR(
                incomeEligibleAmount
              )} (${shortfallPct.toFixed(1)}% shortfall)`,
              source: eff.foirSource,
            });
          }
        } else {
          checks.push({
            code: "FOIR_PASS",
            criterion: "FOIR / Income capacity",
            outcome: "Passed",
            detail: `Income supports ${formatINR(incomeEligibleAmount)}${
              assumedFoirUsed ? " (assumed 60% FOIR)" : ""
            }`,
            source: eff.foirSource,
          });
        }
      }

      // 13. Combine Independent Caps → Final Indicative Eligible Amount + Limiting Factor
      const capCandidates: Array<{ label: string; amount: number }> = [];
      if (incomeProvided && calcMonths > 0) {
        capCandidates.push({
          label: "Income / FOIR",
          amount: incomeEligibleAmount,
        });
      }
      if (ltvEligibleAmount !== null) {
        capCandidates.push({ label: "LTV Cap", amount: ltvEligibleAmount });
      }
      if (ticketEligibleAmount !== null) {
        capCandidates.push({
          label: "Max Ticket",
          amount: ticketEligibleAmount,
        });
      }

      let finalEligibleAmount = 0;
      let limitingFactor = "Not Assessed";
      if (capCandidates.length > 0) {
        const minCap = capCandidates.reduce((best, curr) =>
          curr.amount < best.amount ? curr : best
        );
        finalEligibleAmount = Math.max(0, Math.round(minCap.amount));
        limitingFactor = minCap.label;
      }

      // Proposed EMI & Projected FOIR (explicitly states basis)
      let proposedEmi = 0;
      let proposedEmiBasis: LenderMatchResult["proposedEmiBasis"] =
        "Not Assessed";
      let projectedFoir: number | null = null;

      if (calcMonths > 0 && rateForCalc > 0) {
        let emiTarget = 0;
        if (requestedProvided) {
          emiTarget = profile.requestedAmount;
          proposedEmiBasis = "Requested Amount";
        } else if (finalEligibleAmount > 0) {
          emiTarget = finalEligibleAmount;
          proposedEmiBasis = "Indicative Eligible Amount";
        }
        if (emiTarget > 0) {
          proposedEmi = Math.round(
            calculateEMI(emiTarget, rateForCalc, calcMonths).emi
          );
          if (incomeProvided) {
            projectedFoir =
              Math.round(
                ((safeExistingEmi + proposedEmi) / profile.monthlyIncome) *
                  1000
              ) / 10;
          }
        }
      }

      // 14. Document readiness remark (separate from credit eligibility)
      checks.push({
        code:
          documentReadiness.missingMandatoryDocs.length === 0
            ? "DOCS_READY"
            : "DOCS_PENDING",
        criterion: "Documents",
        outcome:
          documentReadiness.missingMandatoryDocs.length === 0
            ? "Passed"
            : "Conditional",
        detail: documentReadiness.stageSummary,
      });

      // 15. Final 4-Status Assignment (never emits false positive Basic Match!)
      let status: MatchStatus = "Basic Match";
      if (hardFail) {
        status = "Not Matched";
      } else if (missingInputs.length > 0 || hasMaterialUnverifiedPolicy) {
        status = "Insufficient Data";
      } else if (hasConditional || toVerifyItems.length > 0) {
        status = "Conditional";
      }

      // Build truthful criterion-derived reasons (no generic "meets all criteria" if skipped!)
      const reasons: string[] = [];
      if (status === "Not Matched") {
        checks
          .filter((c) => c.outcome === "Failed")
          .forEach((c) => reasons.push(c.detail));
      } else if (status === "Insufficient Data") {
        if (missingInputs.length > 0) {
          reasons.push(`Missing inputs: ${missingInputs.join(", ")}`);
        }
        if (toVerifyItems.length > 0) {
          reasons.push(`Policy to verify: ${toVerifyItems.join(", ")}`);
        }
      } else if (status === "Conditional") {
        checks
          .filter((c) => c.outcome === "Conditional" || c.outcome === "To Verify")
          .filter((c) => c.code !== "DOCS_PENDING")
          .forEach((c) => reasons.push(c.detail));
        if (reasons.length === 0 && toVerifyItems.length > 0) {
          reasons.push(`To verify: ${toVerifyItems.join(", ")}`);
        }
      } else {
        const passedLabels = checks
          .filter(
            (c) =>
              c.outcome === "Passed" &&
              c.code !== "DOCS_READY"
          )
          .map((c) => c.criterion);
        reasons.push(`All evaluated checks passed (${passedLabels.join(", ")})`);
      }

      if (
        documentReadiness.missingMandatoryDocs.length > 0 &&
        status !== "Not Matched"
      ) {
        reasons.push(
          `${documentReadiness.missingMandatoryDocs.length} mandatory doc${
            documentReadiness.missingMandatoryDocs.length === 1 ? "" : "s"
          } pending`
        );
      }

      // Multi-property LTV display matches actual calculation!
      const ltvRange =
        propertyBreakdowns.length > 1
          ? propertyBreakdowns
              .map((b) =>
                b.maxLtv > 0 ? `${b.type} ${b.maxLtv}%` : `${b.type} To verify`
              )
              .join(" + ")
          : propertyBreakdowns.length === 1 && propertyBreakdowns[0].maxLtv > 0
            ? formatBandRange(
                propertyBreakdowns[0].minLtv,
                propertyBreakdowns[0].maxLtv,
                "%"
              )
            : formatBandRange(eff.minLtv, eff.maxLtv, "%");

      // Secondary suitability score (used ONLY inside the same status band!)
      const baseRateForScore = eff.minRate > 0 ? eff.minRate : 12;
      const rateAdvantage = Math.max(0, 20 - baseRateForScore);
      const coverageBonus =
        requestedProvided && finalEligibleAmount >= profile.requestedAmount
          ? 5
          : 0;
      const score =
        Math.round((rateAdvantage + coverageBonus - softPenalty) * 100) / 100;

      const rankExplanation =
        status === "Basic Match"
          ? `Band 1 (Basic Match) · ${
              eff.minRate > 0 ? `ROI from ${eff.minRate}%` : "ROI verified"
            }`
          : status === "Conditional"
            ? `Band 2 (Conditional) · ${softPenalty > 0 ? `Exception penalty -${softPenalty}` : "Verification pending"}`
            : status === "Insufficient Data"
              ? `Band 3 (Insufficient Data) · ${missingInputs.length} input / ${toVerifyItems.length} policy item(s) missing`
              : `Band 4 (Not Matched) · Mandatory criterion failed`;

      return {
        lender,
        status,
        score,
        rank: 0, // assigned after status-first sorting
        eligibleAmount: finalEligibleAmount,
        incomeEligibleAmount,
        ltvEligibleAmount,
        ticketEligibleAmount,
        tenureEligibleMonths,
        limitingFactor,
        availableEmi: Math.round(elig.availableEmi),
        assumedRateUsed,
        assumedFoirUsed,
        proposedEmi,
        proposedEmiBasis,
        projectedFoir,
        rateRange: formatBandRange(eff.minRate, eff.maxRate, "%"),
        rateState: eff.rateState,
        ltvRange,
        ltvState:
          propertyBreakdowns.length > 0
            ? ltvAnyUnconfigured
              ? "To Verify"
              : "Verified"
            : eff.ltvState,
        foirRange: formatBandRange(eff.minFoir, eff.maxFoir, "%"),
        foirState: eff.foirState,
        propertyBreakdowns,
        checks,
        reasonCodes: Array.from(new Set(reasonCodes)),
        reasons,
        missingInputs,
        toVerifyItems,
        assumptions,
        documentReadiness,
        policySummary: describeMatch(lender, profile.loanType),
        rankExplanation,
      };
    });

  // Strict status-first sort: Basic Match -> Conditional -> Insufficient Data -> Not Matched
  // Numeric score breaks ties ONLY within the same status group.
  results.sort((a, b) => {
    const statusDiff = STATUS_RANK[b.status] - STATUS_RANK[a.status];
    if (statusDiff !== 0) return statusDiff;
    if (b.score !== a.score) return b.score - a.score;
    return a.lender.name.localeCompare(b.lender.name);
  });

  return results.map((r, idx) => ({ ...r, rank: idx + 1 }));
}
