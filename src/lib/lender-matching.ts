import type {
  Lender,
  LenderMatchResult,
  MatchCandidateProfile,
} from "../types/loandesk";
import { isGujaratCity } from "./gujarat-cities";
import { calculateEligibility, calculateEMI, formatINR } from "./loan-math";

export interface EffectiveLenderPolicy {
  minRate: number;
  maxRate: number;
  minLtv: number;
  maxLtv: number;
  minFoir: number;
  maxFoir: number;
}

export function resolveEffectivePolicy(
  lender: Lender,
  loanType?: string,
  propertyType?: string
): EffectiveLenderPolicy {
  const prodPolicy =
    loanType && lender.productPolicies ? lender.productPolicies[loanType] : undefined;
  const prodPropLtv =
    propertyType && prodPolicy?.propertyLtvs
      ? prodPolicy.propertyLtvs[propertyType]
      : undefined;
  const lenderPropLtv =
    propertyType && lender.propertyLtvs
      ? lender.propertyLtvs[propertyType]
      : undefined;

  const minRate =
    prodPolicy && prodPolicy.minRate > 0 ? prodPolicy.minRate : lender.minRate;
  const maxRate =
    prodPolicy && prodPolicy.maxRate > 0 ? prodPolicy.maxRate : lender.maxRate;

  const minFoir =
    prodPolicy && prodPolicy.minFoir > 0 ? prodPolicy.minFoir : lender.minFoir;
  const maxFoir =
    prodPolicy && prodPolicy.maxFoir > 0 ? prodPolicy.maxFoir : lender.maxFoir;

  let minLtv = lender.minLtv;
  let maxLtv = lender.maxLtv;
  if (prodPolicy && (prodPolicy.minLtv > 0 || prodPolicy.maxLtv > 0)) {
    minLtv = prodPolicy.minLtv;
    maxLtv = prodPolicy.maxLtv;
  }
  if (lenderPropLtv && (lenderPropLtv.minLtv > 0 || lenderPropLtv.maxLtv > 0)) {
    minLtv = lenderPropLtv.minLtv;
    maxLtv = lenderPropLtv.maxLtv;
  }
  if (prodPropLtv && (prodPropLtv.minLtv > 0 || prodPropLtv.maxLtv > 0)) {
    minLtv = prodPropLtv.minLtv;
    maxLtv = prodPropLtv.maxLtv;
  }

  return { minRate, maxRate, minLtv, maxLtv, minFoir, maxFoir };
}

export function formatBandRange(
  minVal: number,
  maxVal: number,
  suffix = "%"
): string {
  if (minVal <= 0 && maxVal <= 0) return "to verify";
  if (minVal > 0 && maxVal > 0) {
    return minVal === maxVal
      ? `${minVal}${suffix}`
      : `${minVal}${suffix} to ${maxVal}${suffix}`;
  }
  if (maxVal > 0) return `Up to ${maxVal}${suffix}`;
  return `From ${minVal}${suffix}`;
}

export function formatLenderTicket(l: Lender): string {
  if (l.minLoanAmount <= 0 && l.maxLoanAmount <= 0) return "to verify";
  if (l.minLoanAmount > 0 && l.maxLoanAmount > 0) {
    return `${formatINR(l.minLoanAmount)} to ${formatINR(l.maxLoanAmount)}`;
  }
  if (l.maxLoanAmount > 0) return `Up to ${formatINR(l.maxLoanAmount)}`;
  return `From ${formatINR(l.minLoanAmount)}`;
}

export function formatLenderTenure(l: Lender): string {
  const minM = l.minTenureMonths || 0;
  const maxM =
    l.maxTenureMonths || (l.maxTenureYears > 0 ? l.maxTenureYears * 12 : 0);
  if (minM <= 0 && maxM <= 0) return "to verify";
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

export function describeMatch(lender: Lender): string {
  return [
    lender.minCibil > 0 ? `CIBIL ${lender.minCibil}+` : "CIBIL to verify",
    `FOIR ${formatLenderFoir(lender)}`,
    `LTV ${formatLenderLtv(lender)}`,
    `Ticket ${formatLenderTicket(lender)}`,
    `Rate ${formatLenderRate(lender)}`,
  ].join(" · ");
}

export function evaluateLenders(
  profile: MatchCandidateProfile,
  lenders: Lender[]
): LenderMatchResult[] {
  const primaryPropType =
    profile.properties?.find((p) => p.value > 0)?.type ||
    profile.properties?.[0]?.type;

  const results: LenderMatchResult[] = lenders
    .filter((l) => l.active)
    .map((lender) => {
      const reasons: string[] = [];
      let hardFail = false;
      let softPenalty = 0;

      const eff = resolveEffectivePolicy(
        lender,
        profile.loanType,
        primaryPropType
      );

      if (
        lender.loanTypes.length > 0 &&
        !lender.loanTypes.includes(profile.loanType)
      ) {
        hardFail = true;
        reasons.push(`Does not offer ${profile.loanType}`);
      } else if (lender.loanTypes.length === 0) {
        softPenalty += 5;
        reasons.push("Loan products to verify");
      }

      const profileMatchesLender = (
        accepted: string[],
        candidate: string
      ): boolean => {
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
      };

      if (
        lender.employmentTypes.length > 0 &&
        !profileMatchesLender(lender.employmentTypes, profile.employmentType)
      ) {
        hardFail = true;
        reasons.push(`Excludes ${profile.employmentType} profile`);
      }

      if (
        lender.minCibil > 0 &&
        profile.cibilScore > 0 &&
        profile.cibilScore < lender.minCibil
      ) {
        const diff = lender.minCibil - profile.cibilScore;
        if (diff <= 20) {
          softPenalty += 15;
          reasons.push(`CIBIL ${diff} pts below norm (${lender.minCibil}+)`);
        } else {
          hardFail = true;
          reasons.push(`CIBIL below ${lender.minCibil}`);
        }
      } else if (lender.minCibil === 0) {
        reasons.push("CIBIL norm to verify");
      }

      if (
        lender.minMonthlyIncome > 0 &&
        profile.monthlyIncome > 0 &&
        profile.monthlyIncome < lender.minMonthlyIncome
      ) {
        hardFail = true;
        reasons.push(
          `Monthly income below ${formatINR(lender.minMonthlyIncome)}`
        );
      }

      if (
        lender.minVintageMonths > 0 &&
        profile.vintageMonths > 0 &&
        profile.vintageMonths < lender.minVintageMonths
      ) {
        softPenalty += 10;
        reasons.push(`Vintage below ${lender.minVintageMonths} mos`);
      }

      const cov = (lender.coverageAreas || "").trim().toLowerCase();
      if (cov && cov !== "pan india" && (profile.city || profile.stateName)) {
        const areas = cov
          .split(/[,/]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const cCity = (profile.city || "").trim().toLowerCase();
        const cState = (profile.stateName || "").trim().toLowerCase();
        const cityInGujarat = cCity ? isGujaratCity(cCity) : false;
        const matchesArea = areas.some((a) => {
          if (a === "all gujarat" || a === "gujarat") {
            return cState.includes("gujarat") || cityInGujarat;
          }
          return (
            (cCity && a.includes(cCity)) ||
            (cState && a.includes(cState)) ||
            (cCity && cCity.includes(a)) ||
            (cState && cState.includes(a))
          );
        });
        if (!matchesArea) {
          softPenalty += 15;
          reasons.push(
            `Coverage (${lender.coverageAreas}) to verify for ${profile.city || profile.stateName}`
          );
        }
      }

      const maxMonths =
        lender.maxTenureMonths > 0
          ? lender.maxTenureMonths
          : lender.maxTenureYears > 0
            ? lender.maxTenureYears * 12
            : 240;
      const minMonths = lender.minTenureMonths || 0;
      const requestedMonths =
        profile.tenureYears > 0
          ? Math.round(profile.tenureYears * 12)
          : maxMonths;

      if (minMonths > 0 && requestedMonths < minMonths) {
        softPenalty += 10;
        reasons.push(`Tenure below min ${minMonths} months`);
      }
      if (
        lender.maxTenureMonths > 0 &&
        requestedMonths > lender.maxTenureMonths
      ) {
        softPenalty += 10;
        reasons.push(`Tenure capped at ${lender.maxTenureMonths} months`);
      }

      const tenureMonths = Math.min(Math.max(12, requestedMonths), maxMonths);
      const effectiveFoir = eff.maxFoir > 0 ? eff.maxFoir : 60;
      const midRate =
        eff.minRate > 0 && eff.maxRate > 0
          ? (eff.minRate + eff.maxRate) / 2
          : eff.minRate || eff.maxRate || 10.5;

      const elig = calculateEligibility(
        profile.monthlyIncome,
        profile.existingEmi,
        effectiveFoir,
        midRate,
        tenureMonths
      );

      let cappedEligible =
        lender.maxLoanAmount > 0
          ? Math.min(elig.eligibleLoanAmount, lender.maxLoanAmount)
          : elig.eligibleLoanAmount;

      // Property-type-wise LTV calculation across offered properties
      const valuedProps = (profile.properties || []).filter((p) => p.value > 0);
      if (valuedProps.length > 0) {
        let totalLtvCap = 0;
        let hasLtvCap = false;
        const propBreakdown: string[] = [];

        for (const prop of valuedProps) {
          const propPolicy = resolveEffectivePolicy(
            lender,
            profile.loanType,
            prop.type
          );
          if (propPolicy.maxLtv > 0) {
            hasLtvCap = true;
            const cap = (prop.value * propPolicy.maxLtv) / 100;
            totalLtvCap += cap;
            propBreakdown.push(`${prop.type} ${propPolicy.maxLtv}%`);
          }
        }

        if (hasLtvCap && totalLtvCap > 0) {
          if (profile.requestedAmount > totalLtvCap) {
            softPenalty += 15;
            reasons.push(
              `LTV (${propBreakdown.join(" + ")}) caps amount at ${formatINR(totalLtvCap)}`
            );
          }
          cappedEligible =
            cappedEligible > 0
              ? Math.min(cappedEligible, totalLtvCap)
              : totalLtvCap;
        }
      } else if (
        profile.propertyValue &&
        profile.propertyValue > 0 &&
        eff.maxLtv > 0
      ) {
        const ltvCap = (profile.propertyValue * eff.maxLtv) / 100;
        if (profile.requestedAmount > ltvCap) {
          softPenalty += 15;
          reasons.push(
            `LTV (${eff.maxLtv}%) caps amount at ${formatINR(ltvCap)}`
          );
        }
        cappedEligible =
          cappedEligible > 0 ? Math.min(cappedEligible, ltvCap) : ltvCap;
      }

      const requested =
        profile.requestedAmount > 0 ? profile.requestedAmount : cappedEligible;
      const targetAmount =
        lender.maxLoanAmount > 0
          ? Math.min(requested, lender.maxLoanAmount)
          : requested;
      const proposedEmi = calculateEMI(targetAmount, midRate, tenureMonths).emi;
      const projectedFoir =
        profile.monthlyIncome > 0
          ? ((profile.existingEmi + proposedEmi) / profile.monthlyIncome) * 100
          : 0;

      if (profile.requestedAmount > 0) {
        if (
          lender.minLoanAmount > 0 &&
          profile.requestedAmount < lender.minLoanAmount
        ) {
          hardFail = true;
          reasons.push(`Below min ticket ${formatINR(lender.minLoanAmount)}`);
        } else if (
          lender.maxLoanAmount > 0 &&
          profile.requestedAmount > lender.maxLoanAmount
        ) {
          softPenalty += 20;
          reasons.push(`Exceeds max ticket ${formatINR(lender.maxLoanAmount)}`);
        }

        if (
          profile.monthlyIncome > 0 &&
          cappedEligible < profile.requestedAmount
        ) {
          const shortfallPct =
            ((profile.requestedAmount - cappedEligible) /
              profile.requestedAmount) *
            100;
          if (shortfallPct > 25) {
            hardFail = true;
            reasons.push(
              `FOIR eligible amount (${formatINR(cappedEligible)}) short by >25%`
            );
          } else {
            softPenalty += 15;
            reasons.push(`FOIR caps amount at ${formatINR(cappedEligible)}`);
          }
        }
      }

      let status: LenderMatchResult["status"] = "Eligible";
      if (hardFail) status = "Ineligible";
      else if (softPenalty > 0) status = "Conditional";

      if (reasons.length === 0) {
        reasons.push(
          `Meets ${profile.loanType} ROI, FOIR, LTV, and CIBIL criteria`
        );
      }

      const baseRate = eff.minRate > 0 ? eff.minRate : 12;
      const rateAdvantage = Math.max(0, 20 - baseRate);
      const score =
        (status === "Eligible" ? 100 : status === "Conditional" ? 65 : 15) +
        rateAdvantage -
        softPenalty;

      return {
        lender,
        status,
        score,
        eligibleAmount: Math.max(0, Math.round(cappedEligible)),
        proposedEmi: Math.round(proposedEmi),
        projectedFoir: Math.round(projectedFoir * 10) / 10,
        rateRange: formatBandRange(eff.minRate, eff.maxRate, "%"),
        ltvRange: formatBandRange(eff.minLtv, eff.maxLtv, "%"),
        foirRange: formatBandRange(eff.minFoir, eff.maxFoir, "%"),
        reasons,
        policySummary: describeMatch(lender),
      };
    });

  return results.sort((a, b) => b.score - a.score);
}
