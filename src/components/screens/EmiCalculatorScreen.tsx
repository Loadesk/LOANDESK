import { useMemo, useState } from "react";
import { Info, Printer } from "lucide-react";
import { AmountInput } from "../AmountInput";
import {
  buildAmortizationSchedule,
  calculateEMI,
  formatINR,
  parseAmountInput,
} from "../../lib/loan-math";

type CalcType = "reducing" | "flat";
type ScheduleView = "yearly" | "monthly";

interface MonthlyRow {
  month: number;
  year: number;
  openingBalance: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

interface YearlyRow {
  year: number;
  startMonth: number;
  endMonth: number;
  openingBalance: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  closingBalance: number;
  cumulativePrincipalPct: number;
}

interface CalculatedLoan {
  principal: number;
  rate: number;
  months: number;
  startDate: string;
  calcType: CalcType;
}

function formatDurationMonths(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "-";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${yrs}y ${rem}m`;
  if (yrs > 0) return `${yrs} ${yrs === 1 ? "yr" : "yrs"}`;
  return `${rem} ${rem === 1 ? "mo" : "mos"}`;
}

function kpiValueClass(text: string): string {
  if (text.length >= 13) return "text-[13px] tracking-tight";
  if (text.length >= 11) return "text-[14px] tracking-tight";
  return "text-base";
}

function solveEffectiveReducingRate(
  principal: number,
  flatEmi: number,
  months: number
): number {
  if (principal <= 0 || flatEmi <= 0 || months <= 0) return 0;
  if (flatEmi * months <= principal * 1.00001) return 0;
  let low = 0;
  let high = 0.25;
  for (let i = 0; i < 64; i++) {
    const mid = (low + high) / 2;
    const pv =
      mid === 0
        ? flatEmi * months
        : (flatEmi * (1 - Math.pow(1 + mid, -months))) / mid;
    if (pv > principal) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 12 * 100;
}

export function EmiCalculatorScreen() {
  const [principalStr, setPrincipalStr] = useState("");
  const [rateStr, setRateStr] = useState("");
  const [tenureMonthsStr, setTenureMonthsStr] = useState("");
  const [startDate, setStartDate] = useState("");
  const [calcType, setCalcType] = useState<CalcType>("reducing");
  const [calculated, setCalculated] = useState<CalculatedLoan | null>(null);

  const [scheduleView, setScheduleView] = useState<ScheduleView>("yearly");
  const [selectedYearFilter, setSelectedYearFilter] = useState<number | "all">(
    "all"
  );
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = parseAmountInput(principalStr);
    const rate = Math.max(0, Number(rateStr) || 0);
    const months = Math.round(Number(tenureMonthsStr) || 0);
    if (principal <= 0 || months <= 0) {
      setCalculated(null);
      return;
    }
    setCalculated({ principal, rate, months, startDate, calcType });
    setSelectedYearFilter("all");
    setHoveredYear(null);
  };

  const schedule = useMemo<MonthlyRow[]>(() => {
    if (!calculated) return [];
    if (calculated.calcType === "reducing") {
      return buildAmortizationSchedule(
        calculated.principal,
        calculated.rate,
        calculated.months
      ).map((row) => ({
        ...row,
        year: Math.ceil(row.month / 12),
      }));
    }

    const totalInterest =
      (calculated.principal * calculated.rate * (calculated.months / 12)) / 100;
    const monthlyInterest = totalInterest / calculated.months;
    const monthlyPrincipal = calculated.principal / calculated.months;
    const flatEmi = monthlyPrincipal + monthlyInterest;
    let balance = calculated.principal;
    return Array.from({ length: calculated.months }, (_, i) => {
      const opening = balance;
      const pPaid =
        i === calculated.months - 1
          ? opening
          : Math.min(opening, monthlyPrincipal);
      const closing = Math.max(0, opening - pPaid);
      balance = closing;
      return {
        month: i + 1,
        year: Math.ceil((i + 1) / 12),
        openingBalance: opening,
        emi: flatEmi,
        principalPaid: pPaid,
        interestPaid: monthlyInterest,
        closingBalance: closing,
      };
    });
  }, [calculated]);

  const emiSummary = useMemo(() => {
    if (!calculated) return { emi: 0, totalInterest: 0, totalPayment: 0 };
    if (calculated.calcType === "reducing") {
      return calculateEMI(
        calculated.principal,
        calculated.rate,
        calculated.months
      );
    }
    const totalInterest =
      (calculated.principal * calculated.rate * (calculated.months / 12)) / 100;
    const totalPayment = calculated.principal + totalInterest;
    return {
      emi: totalPayment / calculated.months,
      totalInterest,
      totalPayment,
    };
  }, [calculated]);

  const yearlyRows = useMemo<YearlyRow[]>(() => {
    if (!calculated || schedule.length === 0) return [];
    const grouped = new Map<number, MonthlyRow[]>();
    for (const row of schedule) {
      const list = grouped.get(row.year) ?? [];
      list.push(row);
      grouped.set(row.year, list);
    }
    let cumulativePrincipal = 0;
    return Array.from(grouped.entries()).map(([year, slice]) => {
      const principalPaid = slice.reduce((s, r) => s + r.principalPaid, 0);
      const interestPaid = slice.reduce((s, r) => s + r.interestPaid, 0);
      const totalPaid = principalPaid + interestPaid;
      cumulativePrincipal += principalPaid;
      const cumulativePrincipalPct =
        calculated.principal > 0
          ? Math.min(100, (cumulativePrincipal / calculated.principal) * 100)
          : 0;
      return {
        year,
        startMonth: slice[0].month,
        endMonth: slice[slice.length - 1].month,
        openingBalance: slice[0].openingBalance,
        principalPaid,
        interestPaid,
        totalPaid,
        closingBalance: slice[slice.length - 1].closingBalance,
        cumulativePrincipalPct,
      };
    });
  }, [calculated, schedule]);

  const activeMonthlyRows = useMemo(() => {
    if (selectedYearFilter === "all") return schedule;
    return schedule.filter((r) => r.year === selectedYearFilter);
  }, [schedule, selectedYearFilter]);

  const formatPeriodDate = (monthOffset: number, short = false) => {
    if (!calculated?.startDate) return "-";
    const base = new Date(calculated.startDate + "T00:00:00");
    if (Number.isNaN(base.getTime())) return "-";
    base.setMonth(base.getMonth() + monthOffset - 1);
    return short
      ? base.toLocaleDateString("en-IN", { month: "short", year: "numeric" })
      : base.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  const principalSharePct =
    calculated && emiSummary.totalPayment > 0
      ? (calculated.principal / emiSummary.totalPayment) * 100
      : 0;
  const interestSharePct =
    calculated && emiSummary.totalPayment > 0
      ? (emiSummary.totalInterest / emiSummary.totalPayment) * 100
      : 0;

  const flatComparison = useMemo(() => {
    if (!calculated || calculated.calcType !== "flat") return null;
    const reducing = calculateEMI(
      calculated.principal,
      calculated.rate,
      calculated.months
    );
    const effectiveReducingApr = solveEffectiveReducingRate(
      calculated.principal,
      emiSummary.emi,
      calculated.months
    );
    return {
      reducingEmi: reducing.emi,
      extraInterestVsReducing: emiSummary.totalInterest - reducing.totalInterest,
      effectiveReducingApr,
    };
  }, [calculated, emiSummary]);

  const maxYearPaid = useMemo(() => {
    if (yearlyRows.length === 0) return 1;
    return Math.max(...yearlyRows.map((y) => y.totalPaid), 1);
  }, [yearlyRows]);

  const activeYearRow = useMemo(() => {
    if (yearlyRows.length === 0) return null;
    if (hoveredYear !== null) {
      return yearlyRows.find((y) => y.year === hoveredYear) ?? yearlyRows[0];
    }
    return yearlyRows[0];
  }, [yearlyRows, hoveredYear]);

  // Donut SVG geometry
  const donutSize = 156;
  const donutStroke = 20;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const principalDash = (principalSharePct / 100) * donutCircumference;
  const interestDash = (interestSharePct / 100) * donutCircumference;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          EMI &amp; Amortization Engine
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monthly reducing-balance and flat-rate EMI calculator with visual breakup and repayment schedule.
        </p>
      </div>

      {/* Top row: Original Loan Parameters form + perfectly aligned KPIs & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Original Loan Parameters Form */}
        <form
          onSubmit={handleCalculate}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 ld-stagger-1"
        >
          <div className="space-y-4">
            <AmountInput
              id="emi-principal"
              label="Principal (₹)"
              value={principalStr}
              onChange={setPrincipalStr}
            />

            <div className="space-y-1">
              <label
                htmlFor="emi-rate"
                className="block text-xs font-semibold text-slate-700"
              >
                Annual interest rate (%)
              </label>
              <input
                id="emi-rate"
                type="number"
                step="any"
                min="0.5"
                max="100"
                placeholder="e.g. 11.56"
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="emi-tenure"
                className="block text-xs font-semibold text-slate-700"
              >
                Tenure (months)
              </label>
              <input
                id="emi-tenure"
                type="number"
                min="1"
                max="600"
                value={tenureMonthsStr}
                onChange={(e) => setTenureMonthsStr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="emi-start-date"
                className="block text-xs font-semibold text-slate-700"
              >
                Repayment start date
              </label>
              <input
                id="emi-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="emi-calc-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Calculation type
              </label>
              <select
                id="emi-calc-type"
                value={calcType}
                onChange={(e) => setCalcType(e.target.value as CalcType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
              >
                <option value="reducing">Reducing balance (monthly)</option>
                <option value="flat">Flat rate (monthly)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#20519a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a4380] transition-colors cursor-pointer"
          >
            Calculate EMI
          </button>
        </form>

        {/* Right: Equal-height KPI Strip + Aligned Charts Card */}
        <div className="lg:col-span-8 flex flex-col gap-4 min-w-0 ld-stagger-2">
          {/* 4-Card Aligned KPI Strip */}
          {(() => {
            const emiText = calculated ? formatINR(emiSummary.emi) : "-";
            const interestText = calculated
              ? formatINR(emiSummary.totalInterest)
              : "-";
            const totalText = calculated
              ? formatINR(emiSummary.totalPayment)
              : "-";
            const payoffText = calculated
              ? calculated.startDate
                ? formatPeriodDate(calculated.months, true)
                : formatDurationMonths(calculated.months)
              : "-";

            return (
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0 ld-card-interactive">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Monthly EMI
                  </div>
                  <div
                    className={`mt-2 font-bold font-mono tabular-nums text-[#20519a] leading-snug whitespace-nowrap ${kpiValueClass(
                      emiText
                    )}`}
                  >
                    {emiText}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 leading-snug">
                    {calculated
                      ? calculated.calcType === "flat"
                        ? "Flat rate"
                        : "Reducing balance"
                      : "-"}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0 ld-card-interactive">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Total Interest
                  </div>
                  <div
                    className={`mt-2 font-bold font-mono tabular-nums text-amber-700 leading-snug whitespace-nowrap ${kpiValueClass(
                      interestText
                    )}`}
                  >
                    {interestText}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 leading-snug">
                    {calculated && emiSummary.totalPayment > 0
                      ? `${interestSharePct.toFixed(1)}% of payable`
                      : "-"}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0 ld-card-interactive">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Total Payable
                  </div>
                  <div
                    className={`mt-2 font-bold font-mono tabular-nums text-slate-900 leading-snug whitespace-nowrap ${kpiValueClass(
                      totalText
                    )}`}
                  >
                    {totalText}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 leading-snug">
                    {calculated
                      ? `Principal ${formatINR(calculated.principal)}`
                      : "-"}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between min-w-0 ld-card-interactive">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {calculated?.startDate ? "Payoff Date" : "Payoff Tenure"}
                  </div>
                  <div
                    className={`mt-2 font-bold font-mono tabular-nums text-slate-900 leading-snug whitespace-nowrap ${kpiValueClass(
                      payoffText
                    )}`}
                  >
                    {payoffText}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 leading-snug">
                    {calculated ? `${calculated.months} instalments` : "-"}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Optional Flat Rate Comparison Callout */}
          {flatComparison && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-900 leading-relaxed">
                <span className="font-semibold">Effective Reducing APR:</span>{" "}
                <span className="font-mono tabular-nums font-bold">
                  {flatComparison.effectiveReducingApr > 0
                    ? `${flatComparison.effectiveReducingApr.toFixed(2)}% p.a.`
                    : "-"}
                </span>{" "}
                — at {calculated?.rate}% reducing balance, EMI would be{" "}
                <span className="font-mono tabular-nums font-semibold">
                  {formatINR(flatComparison.reducingEmi)}
                </span>
                {flatComparison.extraInterestVsReducing > 0
                  ? ` (interest lower by ${formatINR(
                      flatComparison.extraInterestVsReducing
                    )}).`
                  : "."}
              </p>
            </div>
          )}

          {/* Aligned Charts Card — stretches flush with form height */}
          <div className="flex-1 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-center min-w-0">
            {!calculated ? (
              <div className="py-12 text-center space-y-1">
                <div className="text-sm font-semibold text-slate-800">
                  No schedule calculated yet
                </div>
                <p className="text-xs text-slate-500">
                  Enter Principal, Interest Rate, and Tenure on the left, then click{" "}
                  <span className="font-semibold text-slate-700">Calculate EMI</span>.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch h-full">
                {/* Left chart: Principal vs Interest Donut */}
                <div className="md:col-span-5 flex flex-col justify-between gap-4 min-w-0 md:border-r md:border-slate-100 md:pr-6">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Principal vs Interest Split
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Share of total repayment
                    </p>
                  </div>

                  <div className="flex-1 flex items-center justify-center py-2">
                    <div className="relative flex items-center justify-center">
                      <svg
                        width={donutSize}
                        height={donutSize}
                        viewBox={`0 0 ${donutSize} ${donutSize}`}
                        className="-rotate-90"
                        role="img"
                        aria-label="Principal and interest split donut chart"
                      >
                        <circle
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutRadius}
                          fill="none"
                          stroke="#f1f5f9"
                          strokeWidth={donutStroke}
                        />
                        <circle
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutRadius}
                          fill="none"
                          stroke="#20519a"
                          strokeWidth={donutStroke}
                          strokeDasharray={`${principalDash} ${donutCircumference}`}
                          strokeLinecap="butt"
                          className="transition-all duration-500 ease-out"
                        />
                        <circle
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutRadius}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth={donutStroke}
                          strokeDasharray={`${interestDash} ${donutCircumference}`}
                          strokeDashoffset={-principalDash}
                          strokeLinecap="butt"
                          className="transition-all duration-500 ease-out"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Principal
                        </span>
                        <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                          {principalSharePct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#20519a] shrink-0" />
                        Principal
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(calculated.principal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" />
                        Interest
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-amber-700 whitespace-nowrap">
                        {formatINR(emiSummary.totalInterest)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right chart: Year-by-Year Stacked Bar Chart */}
                <div className="md:col-span-7 flex flex-col justify-between gap-4 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Year-by-Year Repayment Mix
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Hover to inspect, click a bar to view monthly rows
                      </p>
                    </div>
                    {activeYearRow && (
                      <div className="text-[11px] font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2 py-1 whitespace-nowrap">
                        <span className="font-bold text-slate-900">
                          Y{activeYearRow.year}
                        </span>{" "}
                        · P{" "}
                        <span className="text-[#20519a] font-semibold">
                          {formatINR(activeYearRow.principalPaid)}
                        </span>{" "}
                        · I{" "}
                        <span className="text-amber-700 font-semibold">
                          {formatINR(activeYearRow.interestPaid)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-end overflow-x-auto min-w-0">
                    <div
                      className="flex items-end gap-1.5 h-[176px] pt-2 border-b border-slate-200"
                      style={{
                        minWidth:
                          yearlyRows.length > 16
                            ? `${yearlyRows.length * 22}px`
                            : "100%",
                      }}
                    >
                      {yearlyRows.map((yr) => {
                        const heightPct = Math.max(
                          6,
                          (yr.totalPaid / maxYearPaid) * 100
                        );
                        const pPct =
                          yr.totalPaid > 0
                            ? (yr.principalPaid / yr.totalPaid) * 100
                            : 0;
                        const iPct =
                          yr.totalPaid > 0
                            ? (yr.interestPaid / yr.totalPaid) * 100
                            : 0;
                        const isActive = activeYearRow?.year === yr.year;

                        return (
                          <button
                            key={yr.year}
                            type="button"
                            onMouseEnter={() => setHoveredYear(yr.year)}
                            onFocus={() => setHoveredYear(yr.year)}
                            onClick={() => {
                              setSelectedYearFilter(yr.year);
                              setScheduleView("monthly");
                            }}
                            title={`Year ${yr.year}: Principal ${formatINR(
                              yr.principalPaid
                            )}, Interest ${formatINR(
                              yr.interestPaid
                            )}, Closing ${formatINR(yr.closingBalance)}`}
                            className={`flex-1 min-w-[14px] h-full flex flex-col justify-end items-center cursor-pointer focus:outline-none ${
                              isActive
                                ? "opacity-100"
                                : "opacity-80 hover:opacity-100"
                            }`}
                          >
                            <div
                              className={`w-full max-w-[28px] rounded-t-sm overflow-hidden flex flex-col-reverse transition-all duration-200 ${
                                isActive
                                  ? "ring-1 ring-[#20519a] ring-offset-1"
                                  : ""
                              }`}
                              style={{ height: `${heightPct}%` }}
                            >
                              <div
                                className="w-full bg-[#20519a]"
                                style={{ height: `${pPct}%` }}
                              />
                              <div
                                className="w-full bg-amber-500"
                                style={{ height: `${iPct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="flex items-center gap-1.5 mt-1.5"
                      style={{
                        minWidth:
                          yearlyRows.length > 16
                            ? `${yearlyRows.length * 22}px`
                            : "100%",
                      }}
                    >
                      {yearlyRows.map((yr) => {
                        const showLabel =
                          yearlyRows.length <= 12 ||
                          yr.year === 1 ||
                          yr.year === yearlyRows.length ||
                          yr.year % 5 === 0;
                        return (
                          <div
                            key={yr.year}
                            className="flex-1 min-w-[14px] text-center text-[10px] font-mono tabular-nums text-slate-400"
                          >
                            {showLabel ? `Y${yr.year}` : ""}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Baseline legend matching donut footer height */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#20519a]" />
                        Principal
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                        Interest
                      </span>
                    </div>
                    {activeYearRow && (
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        Closing Bal: {formatINR(activeYearRow.closingBalance)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-width Amortization Schedule Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 ld-stagger-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-bold text-slate-900">
              Amortization schedule
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {!calculated
                ? "-"
                : scheduleView === "yearly"
                  ? `${yearlyRows.length} ${
                      yearlyRows.length === 1 ? "year" : "years"
                    }`
                  : `${activeMonthlyRows.length} of ${schedule.length} months`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {scheduleView === "monthly" && yearlyRows.length > 1 && (
              <select
                value={selectedYearFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedYearFilter(val === "all" ? "all" : Number(val));
                }}
                aria-label="Filter by year"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15 cursor-pointer"
              >
                <option value="all">All years ({yearlyRows.length})</option>
                {yearlyRows.map((yr) => (
                  <option key={yr.year} value={yr.year}>
                    Year {yr.year} (M{yr.startMonth}–M{yr.endMonth})
                  </option>
                ))}
              </select>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setScheduleView("yearly")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  scheduleView === "yearly"
                    ? "bg-white text-[#20519a] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Yearly
              </button>
              <button
                type="button"
                onClick={() => setScheduleView("monthly")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  scheduleView === "monthly"
                    ? "bg-white text-[#20519a] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Monthly
              </button>
            </div>

            <button
              type="button"
              disabled={schedule.length === 0}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-auto max-h-[500px]">
          {scheduleView === "yearly" ? (
            <table className="ld-table ld-table-aligned">
              <thead>
                <tr>
                  <th className="w-[10%] whitespace-nowrap">Year</th>
                  <th className="w-[16%] whitespace-nowrap">Period</th>
                  <th className="num w-[13%] whitespace-nowrap">Opening</th>
                  <th className="num w-[13%] whitespace-nowrap">Principal</th>
                  <th className="num w-[12%] whitespace-nowrap">Interest</th>
                  <th className="num w-[13%] whitespace-nowrap">Total Paid</th>
                  <th className="num w-[13%] whitespace-nowrap">Closing</th>
                  <th className="col-right w-[10%] whitespace-nowrap">Paid %</th>
                </tr>
              </thead>
              <tbody>
                {yearlyRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-sm text-slate-500 py-8 text-center">
                      No schedule calculated.
                    </td>
                  </tr>
                ) : (
                  yearlyRows.map((row) => (
                    <tr
                      key={row.year}
                      onClick={() => {
                        setSelectedYearFilter(row.year);
                        setScheduleView("monthly");
                      }}
                      title={`Click to view monthly rows for Year ${row.year}`}
                      className="cursor-pointer"
                    >
                      <td className="font-semibold text-slate-900 whitespace-nowrap">
                        Year {row.year}
                      </td>
                      <td className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {calculated?.startDate
                          ? `${formatPeriodDate(
                              row.startMonth,
                              true
                            )} – ${formatPeriodDate(row.endMonth, true)}`
                          : `M${row.startMonth}–M${row.endMonth}`}
                      </td>
                      <td className="num text-slate-700 whitespace-nowrap">
                        {formatINR(row.openingBalance)}
                      </td>
                      <td className="num text-[#20519a] font-medium whitespace-nowrap">
                        {formatINR(row.principalPaid)}
                      </td>
                      <td className="num text-amber-700 whitespace-nowrap">
                        {formatINR(row.interestPaid)}
                      </td>
                      <td className="num font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(row.totalPaid)}
                      </td>
                      <td className="num text-slate-800 whitespace-nowrap">
                        {formatINR(row.closingBalance)}
                      </td>
                      <td className="num whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                            <div
                              className="h-full rounded-full bg-[#20519a]"
                              style={{ width: `${row.cumulativePrincipalPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono tabular-nums text-slate-700 w-9 text-right">
                            {row.cumulativePrincipalPct.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {yearlyRows.length > 0 && calculated && (
                <tfoot>
                  <tr className="bg-slate-50 font-semibold text-slate-900">
                    <td colSpan={3} className="text-xs uppercase tracking-wide text-slate-600 whitespace-nowrap">
                      Total ({calculated.months} months)
                    </td>
                    <td className="num text-[#20519a] whitespace-nowrap">
                      {formatINR(calculated.principal)}
                    </td>
                    <td className="num text-amber-700 whitespace-nowrap">
                      {formatINR(emiSummary.totalInterest)}
                    </td>
                    <td className="num whitespace-nowrap">
                      {formatINR(emiSummary.totalPayment)}
                    </td>
                    <td className="num text-slate-500 whitespace-nowrap">-</td>
                    <td className="num text-emerald-700 whitespace-nowrap">
                      100%
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          ) : (
            <table className="ld-table ld-table-aligned">
              <thead>
                <tr>
                  <th className="w-[8%] whitespace-nowrap">#</th>
                  <th className="w-[15%] whitespace-nowrap">Date</th>
                  <th className="num w-[16%] whitespace-nowrap">Opening</th>
                  <th className="num w-[15%] whitespace-nowrap">EMI</th>
                  <th className="num w-[15%] whitespace-nowrap">Principal</th>
                  <th className="num w-[15%] whitespace-nowrap">Interest</th>
                  <th className="num w-[16%] whitespace-nowrap">Closing</th>
                </tr>
              </thead>
              <tbody>
                {activeMonthlyRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-sm text-slate-500 py-8 text-center">
                      No schedule calculated.
                    </td>
                  </tr>
                ) : (
                  activeMonthlyRows.map((row) => (
                    <tr key={row.month}>
                      <td className="font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {row.month}
                      </td>
                      <td className="font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatPeriodDate(row.month)}
                      </td>
                      <td className="num text-slate-700 whitespace-nowrap">
                        {formatINR(row.openingBalance)}
                      </td>
                      <td className="num font-medium text-slate-900 whitespace-nowrap">
                        {formatINR(row.emi)}
                      </td>
                      <td className="num text-[#20519a] whitespace-nowrap">
                        {formatINR(row.principalPaid)}
                      </td>
                      <td className="num text-amber-700 whitespace-nowrap">
                        {formatINR(row.interestPaid)}
                      </td>
                      <td className="num text-slate-900 whitespace-nowrap">
                        {formatINR(row.closingBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {activeMonthlyRows.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-50 font-semibold text-slate-900">
                    <td colSpan={3} className="text-xs uppercase tracking-wide text-slate-600 whitespace-nowrap">
                      {selectedYearFilter === "all"
                        ? `Total (${activeMonthlyRows.length} months)`
                        : `Year ${selectedYearFilter} total`}
                    </td>
                    <td className="num whitespace-nowrap">
                      {formatINR(
                        activeMonthlyRows.reduce((s, r) => s + r.emi, 0)
                      )}
                    </td>
                    <td className="num text-[#20519a] whitespace-nowrap">
                      {formatINR(
                        activeMonthlyRows.reduce((s, r) => s + r.principalPaid, 0)
                      )}
                    </td>
                    <td className="num text-amber-700 whitespace-nowrap">
                      {formatINR(
                        activeMonthlyRows.reduce((s, r) => s + r.interestPaid, 0)
                      )}
                    </td>
                    <td className="num text-slate-700 whitespace-nowrap">
                      {formatINR(
                        activeMonthlyRows[activeMonthlyRows.length - 1]
                          ?.closingBalance ?? 0
                      )}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
