import {
  buildAmortizationSchedule,
  calculateEMI,
  formatINR,
} from "./loan-math";

export type ShareScheduleMode = "summary" | "yearly" | "monthly12";

export interface WhatsAppLoanPayload {
  applicantName: string;
  mobile: string;
  loanType?: string;
  lenderName?: string;
  stage?: string;
  applicationDate?: string;
  requestedAmount: number;
  sanctionedAmount?: number;
  interestRate: number;
  tenureMonths: number;
  coApplicants?: string[];
  endUse?: string;
  notes?: string;
}

export function normalizeWhatsAppPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function formatWhatsAppPhoneDisplay(raw: string): string {
  const normalized = normalizeWhatsAppPhone(raw);
  if (!normalized) return "";
  if (normalized.length === 12 && normalized.startsWith("91")) {
    return `+91 ${normalized.slice(2, 7)} ${normalized.slice(7)}`;
  }
  return `+${normalized}`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  if (normalized) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

interface YearlyScheduleRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

function buildYearlySummary(
  principal: number,
  annualRate: number,
  tenureMonths: number
): YearlyScheduleRow[] {
  const rows = buildAmortizationSchedule(principal, annualRate, tenureMonths);
  const years: YearlyScheduleRow[] = [];

  for (let i = 0; i < rows.length; i += 12) {
    const slice = rows.slice(i, i + 12);
    const principalPaid = slice.reduce((sum, r) => sum + r.principalPaid, 0);
    const interestPaid = slice.reduce((sum, r) => sum + r.interestPaid, 0);
    const closingBalance = slice[slice.length - 1]?.closingBalance ?? 0;
    years.push({
      year: Math.floor(i / 12) + 1,
      principalPaid,
      interestPaid,
      closingBalance,
    });
  }

  return years;
}

function formatTenure(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "—";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) {
    return `${months} months (${yrs} yr ${rem} mo)`;
  }
  if (yrs > 0) {
    return `${months} months (${yrs} ${yrs === 1 ? "year" : "years"})`;
  }
  return `${months} months`;
}

export function formatLoanWhatsAppMessage(
  input: WhatsAppLoanPayload,
  mode: ShareScheduleMode
): string {
  const activeAmount =
    input.sanctionedAmount && input.sanctionedAmount > 0
      ? input.sanctionedAmount
      : input.requestedAmount;

  const hasValidEmi = activeAmount > 0 && input.tenureMonths > 0;
  const emiResult = hasValidEmi
    ? calculateEMI(activeAmount, Math.max(0, input.interestRate), input.tenureMonths)
    : null;

  const lines: string[] = [];
  const name = input.applicantName.trim() || "Client";

  lines.push(`Hello ${name},`);
  lines.push("");
  lines.push("*Loan Summary — Loan Desk*");
  lines.push("------------------------");

  if (input.loanType?.trim()) {
    lines.push(`• *Loan Type:* ${input.loanType.trim()}`);
  }
  if (input.endUse?.trim()) {
    lines.push(`• *End Use:* ${input.endUse.trim()}`);
  }
  if (input.lenderName?.trim()) {
    lines.push(`• *DSA / Lender:* ${input.lenderName.trim()}`);
  }
  if (input.stage?.trim()) {
    lines.push(`• *Current Stage:* ${input.stage.trim()}`);
  }
  if (input.applicationDate?.trim()) {
    lines.push(`• *Date:* ${input.applicationDate.trim()}`);
  }
  if (input.coApplicants && input.coApplicants.length > 0) {
    lines.push(`• *Co-Applicant(s):* ${input.coApplicants.join(", ")}`);
  }

  if (input.requestedAmount > 0) {
    lines.push(`• *Requested Amount:* ${formatINR(input.requestedAmount)}`);
  }
  if (input.sanctionedAmount && input.sanctionedAmount > 0) {
    lines.push(`• *Sanctioned Amount:* ${formatINR(input.sanctionedAmount)}`);
  }
  if (input.interestRate > 0) {
    lines.push(`• *Interest Rate:* ${input.interestRate}% p.a.`);
  }
  if (input.tenureMonths > 0) {
    lines.push(`• *Tenure:* ${formatTenure(input.tenureMonths)}`);
  }

  if (emiResult && emiResult.emi > 0) {
    lines.push("");
    lines.push("*Estimated Repayment*");
    lines.push(`• *Monthly EMI:* ${formatINR(emiResult.emi)}`);
    if (input.interestRate > 0) {
      lines.push(`• *Total Interest:* ${formatINR(emiResult.totalInterest)}`);
    }
    lines.push(`• *Total Payable:* ${formatINR(emiResult.totalPayment)}`);
  }

  if (mode === "yearly" && hasValidEmi && input.tenureMonths > 0) {
    const yearly = buildYearlySummary(
      activeAmount,
      Math.max(0, input.interestRate),
      input.tenureMonths
    );
    if (yearly.length > 0) {
      lines.push("");
      lines.push("*Yearly Repayment Schedule*");
      lines.push("Yr | Principal | Interest | Balance");
      for (const row of yearly) {
        lines.push(
          `Y${row.year} | ${formatINR(row.principalPaid)} | ${formatINR(
            row.interestPaid
          )} | ${formatINR(row.closingBalance)}`
        );
      }
    }
  } else if (mode === "monthly12" && hasValidEmi && input.tenureMonths > 0) {
    const monthly = buildAmortizationSchedule(
      activeAmount,
      Math.max(0, input.interestRate),
      input.tenureMonths
    ).slice(0, 12);
    if (monthly.length > 0) {
      lines.push("");
      lines.push("*First 12 Months EMI Schedule*");
      lines.push("Mo | Principal | Interest | Balance");
      for (const row of monthly) {
        lines.push(
          `M${row.month} | ${formatINR(row.principalPaid)} | ${formatINR(
            row.interestPaid
          )} | ${formatINR(row.closingBalance)}`
        );
      }
      if (input.tenureMonths > 12) {
        lines.push(
          `_(Showing first 12 of ${input.tenureMonths} months)_`
        );
      }
    }
  }

  if (input.notes?.trim()) {
    lines.push("");
    lines.push(`*Note:* ${input.notes.trim()}`);
  }

  lines.push("");
  lines.push(
    "_Shared via Loan Desk. Final terms are subject to lender sanction._"
  );

  return lines.join("\n");
}
