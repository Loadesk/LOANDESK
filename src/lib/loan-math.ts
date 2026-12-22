export function parseAmountInput(raw: string): number {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/₹/g, "")
    .replace(/\s+/g, "");
  if (!cleaned) return 0;
  const match = cleaned.match(
    /^([0-9]+(?:\.[0-9]+)?)(cr|crore|crores|l|lakh|lakhs|k|thousand)?$/
  );
  if (match) {
    const num = Number(match[1]);
    if (!Number.isFinite(num)) return 0;
    const unit = match[2];
    if (unit === "cr" || unit === "crore" || unit === "crores") {
      return Math.round(num * 10_000_000);
    }
    if (unit === "l" || unit === "lakh" || unit === "lakhs") {
      return Math.round(num * 100_000);
    }
    if (unit === "k" || unit === "thousand") {
      return Math.round(num * 1_000);
    }
    return Math.round(num);
  }
  const digits = cleaned.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return "₹0";
  const rounded = Math.round(amount);
  return "₹" + rounded.toLocaleString("en-IN");
}

export function amountWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "";
  if (amount >= 10_000_000) {
    return `${(amount / 10_000_000).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  if (amount >= 100_000) {
    return `${(amount / 100_000).toFixed(2).replace(/\.00$/, "")} L`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(1).replace(/\.0$/, "")} K`;
  }
  return `${Math.round(amount)}`;
}

export interface EmiResult {
  emi: number;
  totalPayment: number;
  totalInterest: number;
  principalRatio: number;
}

export function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number
): EmiResult {
  if (principal <= 0 || tenureMonths <= 0) {
    return { emi: 0, totalPayment: 0, totalInterest: 0, principalRatio: 0 };
  }
  if (annualRate <= 0) {
    const emi = principal / tenureMonths;
    return {
      emi,
      totalPayment: principal,
      totalInterest: 0,
      principalRatio: 100,
    };
  }
  const r = annualRate / 12 / 100;
  const factor = Math.pow(1 + r, tenureMonths);
  const emi = (principal * r * factor) / (factor - 1);
  const totalPayment = emi * tenureMonths;
  const totalInterest = Math.max(0, totalPayment - principal);
  const principalRatio = totalPayment > 0 ? (principal / totalPayment) * 100 : 0;
  return { emi, totalPayment, totalInterest, principalRatio };
}

export interface AmortizationRow {
  month: number;
  openingBalance: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

export function buildAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number
): AmortizationRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];
  const { emi } = calculateEMI(principal, annualRate, tenureMonths);
  const r = annualRate / 12 / 100;
  const rows: AmortizationRow[] = [];
  let balance = principal;

  for (let m = 1; m <= tenureMonths; m++) {
    const interestPaid = r > 0 ? balance * r : 0;
    let principalPaid = emi - interestPaid;
    if (m === tenureMonths || principalPaid > balance) {
      principalPaid = balance;
    }
    const closingBalance = Math.max(0, balance - principalPaid);
    rows.push({
      month: m,
      openingBalance: balance,
      emi: principalPaid + interestPaid,
      principalPaid,
      interestPaid,
      closingBalance,
    });
    balance = closingBalance;
    if (balance <= 0) break;
  }
  return rows;
}

export interface EligibilityResult {
  maxAllowedTotalEmi: number;
  availableEmi: number;
  eligibleLoanAmount: number;
  currentFoirPct: number;
}

export function calculateEligibility(
  monthlyIncome: number,
  existingEmi: number,
  maxFoirPct: number,
  annualRate: number,
  tenureMonths: number
): EligibilityResult {
  if (monthlyIncome <= 0 || maxFoirPct <= 0 || tenureMonths <= 0) {
    return {
      maxAllowedTotalEmi: 0,
      availableEmi: 0,
      eligibleLoanAmount: 0,
      currentFoirPct: 0,
    };
  }
  const maxAllowedTotalEmi = (monthlyIncome * maxFoirPct) / 100;
  const availableEmi = Math.max(0, maxAllowedTotalEmi - Math.max(0, existingEmi));
  const currentFoirPct = monthlyIncome > 0 ? (Math.max(0, existingEmi) / monthlyIncome) * 100 : 0;

  if (availableEmi <= 0) {
    return {
      maxAllowedTotalEmi,
      availableEmi: 0,
      eligibleLoanAmount: 0,
      currentFoirPct,
    };
  }

  if (annualRate <= 0) {
    return {
      maxAllowedTotalEmi,
      availableEmi,
      eligibleLoanAmount: availableEmi * tenureMonths,
      currentFoirPct,
    };
  }

  const r = annualRate / 12 / 100;
  const factor = Math.pow(1 + r, tenureMonths);
  const eligibleLoanAmount = (availableEmi * (factor - 1)) / (r * factor);

  return {
    maxAllowedTotalEmi,
    availableEmi,
    eligibleLoanAmount,
    currentFoirPct,
  };
}

export interface BalanceTransferResult {
  oldEmi: number;
  newEmi: number;
  monthlySaving: number;
  grossInterestSaving: number;
  netSaving: number;
  breakEvenMonths: number;
}

export function calculateBalanceTransfer(
  outstandingPrincipal: number,
  oldAnnualRate: number,
  remainingMonths: number,
  newAnnualRate: number,
  processingCost: number
): BalanceTransferResult {
  if (outstandingPrincipal <= 0 || remainingMonths <= 0) {
    return {
      oldEmi: 0,
      newEmi: 0,
      monthlySaving: 0,
      grossInterestSaving: 0,
      netSaving: 0,
      breakEvenMonths: 0,
    };
  }
  const oldCalc = calculateEMI(outstandingPrincipal, oldAnnualRate, remainingMonths);
  const newCalc = calculateEMI(outstandingPrincipal, newAnnualRate, remainingMonths);
  const monthlySaving = oldCalc.emi - newCalc.emi;
  const grossInterestSaving = oldCalc.totalInterest - newCalc.totalInterest;
  const netSaving = grossInterestSaving - Math.max(0, processingCost);
  const breakEvenMonths =
    monthlySaving > 0 && processingCost > 0
      ? Math.ceil(processingCost / monthlySaving)
      : 0;

  return {
    oldEmi: oldCalc.emi,
    newEmi: newCalc.emi,
    monthlySaving,
    grossInterestSaving,
    netSaving,
    breakEvenMonths,
  };
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface PrepaymentResult {
  regularTotalInterest: number;
  revisedTotalInterest: number;
  interestSaved: number;
  originalMonths: number;
  revisedMonths: number;
  monthsSaved: number;
  emi: number;
}

export function calculatePrepayment(
  outstandingPrincipal: number,
  annualRate: number,
  remainingMonths: number,
  lumpSumPrepayment: number,
  monthlyExtraPayment: number
): PrepaymentResult {
  if (outstandingPrincipal <= 0 || remainingMonths <= 0) {
    return {
      regularTotalInterest: 0,
      revisedTotalInterest: 0,
      interestSaved: 0,
      originalMonths: 0,
      revisedMonths: 0,
      monthsSaved: 0,
      emi: 0,
    };
  }

  const base = calculateEMI(outstandingPrincipal, annualRate, remainingMonths);
  const r = annualRate / 12 / 100;
  let balance = Math.max(0, outstandingPrincipal - Math.max(0, lumpSumPrepayment));
  let revisedTotalInterest = 0;
  let revisedMonths = 0;
  const maxIter = remainingMonths + 12;

  while (balance > 0.01 && revisedMonths < maxIter) {
    revisedMonths++;
    const interest = r > 0 ? balance * r : 0;
    revisedTotalInterest += interest;
    const totalPay = base.emi + Math.max(0, monthlyExtraPayment);
    const principalPaid = totalPay - interest;
    if (principalPaid <= 0) {
      revisedMonths = remainingMonths;
      break;
    }
    if (principalPaid >= balance) {
      balance = 0;
    } else {
      balance -= principalPaid;
    }
  }

  const interestSaved = Math.max(0, base.totalInterest - revisedTotalInterest);
  const monthsSaved = Math.max(0, remainingMonths - revisedMonths);

  return {
    regularTotalInterest: base.totalInterest,
    revisedTotalInterest,
    interestSaved,
    originalMonths: remainingMonths,
    revisedMonths,
    monthsSaved,
    emi: base.emi,
  };
}

export interface AprResult {
  emi: number;
  totalUpfrontFees: number;
  netDisbursed: number;
  totalInterest: number;
  totalCostOfCredit: number;
  effectiveApr: number;
}

export function calculateAPR(
  loanAmount: number,
  nominalAnnualRate: number,
  tenureMonths: number,
  processingFeeAmount: number,
  otherChargesAmount: number
): AprResult {
  if (loanAmount <= 0 || tenureMonths <= 0) {
    return {
      emi: 0,
      totalUpfrontFees: 0,
      netDisbursed: 0,
      totalInterest: 0,
      totalCostOfCredit: 0,
      effectiveApr: 0,
    };
  }

  const { emi, totalInterest } = calculateEMI(
    loanAmount,
    nominalAnnualRate,
    tenureMonths
  );
  const totalUpfrontFees =
    Math.max(0, processingFeeAmount) + Math.max(0, otherChargesAmount);
  const netDisbursed = Math.max(1, loanAmount - totalUpfrontFees);
  const totalCostOfCredit = totalInterest + totalUpfrontFees;

  // Solve monthly IRR via Newton-Raphson / binary search so PV(emi, r_eff, n) = netDisbursed
  let low = 0;
  let high = 0.25; // up to 300% APR
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (mid === 0) {
      low = mid;
      continue;
    }
    const pv = (emi * (1 - Math.pow(1 + mid, -tenureMonths))) / mid;
    if (pv > netDisbursed) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const effectiveApr = ((low + high) / 2) * 12 * 100;

  return {
    emi,
    totalUpfrontFees,
    netDisbursed,
    totalInterest,
    totalCostOfCredit,
    effectiveApr,
  };
}

export interface BankStatementMonthEntry {
  id: string;
  month: string;
  credits: number;
  debits: number;
}

export type BankIncomeBasis =
  | "net_surplus"
  | "credit_margin"
  | "dr_cr_average";

export interface BankStatementIncomeResult {
  monthsCount: number;
  totalCredits: number;
  totalDebits: number;
  netTotal: number;
  combinedTotal: number;
  avgMonthlyCredits: number;
  avgMonthlyDebits: number;
  avgMonthlyNet: number;
  avgMonthlyCombined: number;
  derivedNetMonthlyIncome: number;
}

export function calculateBankStatementIncome(
  entries: Array<{ credits: number; debits: number }>,
  options?: {
    overrideMonthsCount?: number;
    basis?: BankIncomeBasis;
    creditMarginPct?: number;
  }
): BankStatementIncomeResult {
  const validRows = entries.filter(
    (e) =>
      (Number.isFinite(e.credits) && e.credits > 0) ||
      (Number.isFinite(e.debits) && e.debits > 0)
  );
  const rawMonths =
    options?.overrideMonthsCount && options.overrideMonthsCount > 0
      ? options.overrideMonthsCount
      : validRows.length || entries.length;
  const monthsCount = Math.max(1, Math.round(rawMonths));

  const totalCredits = entries.reduce(
    (sum, r) => sum + Math.max(0, Number(r.credits) || 0),
    0
  );
  const totalDebits = entries.reduce(
    (sum, r) => sum + Math.max(0, Number(r.debits) || 0),
    0
  );
  const netTotal = totalCredits - totalDebits;
  const combinedTotal = totalCredits + totalDebits;

  const avgMonthlyCredits = totalCredits / monthsCount;
  const avgMonthlyDebits = totalDebits / monthsCount;
  const avgMonthlyNet = netTotal / monthsCount;
  const avgMonthlyCombined = combinedTotal / (2 * monthsCount);

  const basis = options?.basis ?? "net_surplus";
  const marginPct = Math.max(0, Math.min(100, options?.creditMarginPct ?? 100));

  let derivedRaw = 0;
  if (basis === "net_surplus") {
    derivedRaw = Math.max(0, avgMonthlyNet);
  } else if (basis === "credit_margin") {
    derivedRaw = Math.max(0, (avgMonthlyCredits * marginPct) / 100);
  } else {
    derivedRaw = Math.max(0, avgMonthlyCombined);
  }

  return {
    monthsCount,
    totalCredits,
    totalDebits,
    netTotal,
    combinedTotal,
    avgMonthlyCredits,
    avgMonthlyDebits,
    avgMonthlyNet,
    avgMonthlyCombined,
    derivedNetMonthlyIncome: Math.round(derivedRaw),
  };
}

export interface ItrObligationRowInput {
  id: string;
  label: string;
  mode: "annual" | "balance";
  annualInterest: number;
  annualPrincipal: number;
  outstandingPrincipal: number;
  interestRate: number;
  remainingMonths: number;
  totalAssets?: number;
  totalLiabilities?: number;
  periodProfit?: number;
}

export interface ItrObligationRowResult {
  id: string;
  label: string;
  mode: "annual" | "balance";
  annualOutflow: number;
  monthlyEmi: number;
  totalAssets: number;
  totalLiabilities: number;
  periodProfit: number;
  netWorth: number;
  debtToAssetPct: number;
  profitCoverageRatio: number;
  surplusAfterAnnualOutflow: number;
}

export interface ItrExistingEmiResult {
  rows: ItrObligationRowResult[];
  totalAnnualInterest: number;
  totalAnnualPrincipal: number;
  totalAnnualOutflow: number;
  derivedMonthlyEmi: number;
  hasBalanceSheetRows: boolean;
  totalAssetsSum: number;
  totalLiabilitiesSum: number;
  totalPeriodProfitSum: number;
  totalNetWorthSum: number;
}

export function calculateItrExistingEmis(
  items: ItrObligationRowInput[]
): ItrExistingEmiResult {
  let totalAnnualInterest = 0;
  let totalAnnualPrincipal = 0;
  let totalAnnualOutflow = 0;
  let totalMonthlyEmi = 0;
  let hasBalanceSheetRows = false;
  let totalAssetsSum = 0;
  let totalLiabilitiesSum = 0;
  let totalPeriodProfitSum = 0;

  const rows: ItrObligationRowResult[] = items.map((item) => {
    if (item.mode === "balance") {
      hasBalanceSheetRows = true;
      const principal = Math.max(0, Number(item.outstandingPrincipal) || 0);
      const rate = Math.max(0, Number(item.interestRate) || 0);
      const months = Math.max(0, Math.round(Number(item.remainingMonths) || 0));
      const totalAssets = Math.max(0, Number(item.totalAssets) || 0);
      const totalLiabilities = Math.max(0, Number(item.totalLiabilities) || 0);
      const periodProfit = Number(item.periodProfit) || 0;
      const netWorth = totalAssets - totalLiabilities;
      const debtToAssetPct =
        totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;

      const { emi } = calculateEMI(principal, rate, months);
      const annualOutflow = emi * 12;
      const profitCoverageRatio =
        annualOutflow > 0 ? periodProfit / annualOutflow : 0;
      const surplusAfterAnnualOutflow = periodProfit - annualOutflow;

      totalAnnualOutflow += annualOutflow;
      totalMonthlyEmi += emi;
      totalAssetsSum += totalAssets;
      totalLiabilitiesSum += totalLiabilities;
      totalPeriodProfitSum += periodProfit;

      return {
        id: item.id,
        label: item.label || "Loan Obligation",
        mode: "balance",
        annualOutflow,
        monthlyEmi: emi,
        totalAssets,
        totalLiabilities,
        periodProfit,
        netWorth,
        debtToAssetPct,
        profitCoverageRatio,
        surplusAfterAnnualOutflow,
      };
    }

    const interest = Math.max(0, Number(item.annualInterest) || 0);
    const principal = Math.max(0, Number(item.annualPrincipal) || 0);
    const annualOutflow = interest + principal;
    const monthlyEmi = annualOutflow / 12;
    totalAnnualInterest += interest;
    totalAnnualPrincipal += principal;
    totalAnnualOutflow += annualOutflow;
    totalMonthlyEmi += monthlyEmi;

    return {
      id: item.id,
      label: item.label || "ITR Loan Entry",
      mode: "annual",
      annualOutflow,
      monthlyEmi,
      totalAssets: 0,
      totalLiabilities: 0,
      periodProfit: 0,
      netWorth: 0,
      debtToAssetPct: 0,
      profitCoverageRatio: 0,
      surplusAfterAnnualOutflow: 0,
    };
  });

  return {
    rows,
    totalAnnualInterest,
    totalAnnualPrincipal,
    totalAnnualOutflow,
    derivedMonthlyEmi: Math.round(totalMonthlyEmi),
    hasBalanceSheetRows,
    totalAssetsSum,
    totalLiabilitiesSum,
    totalPeriodProfitSum,
    totalNetWorthSum: totalAssetsSum - totalLiabilitiesSum,
  };
}

