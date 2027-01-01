import { useRef, useState } from "react";
import { AmountInput } from "../AmountInput";
import { FoirBackWorking } from "../FoirBackWorking";
import {
  buildAmortizationSchedule,
  calculateAPR,
  calculateBalanceTransfer,
  calculateEligibility,
  calculateEMI,
  calculatePrepayment,
  exportToCSV,
  formatINR,
  parseAmountInput,
} from "../../lib/loan-math";

export function EmiCalculatorScreen() {
  const [principalStr, setPrincipalStr] = useState("");
  const [rateStr, setRateStr] = useState("");
  const [tenureMonthsStr, setTenureMonthsStr] = useState("");
  const [startDate, setStartDate] = useState("");
  const [calcType, setCalcType] = useState<"reducing" | "flat">("reducing");
  const [calculated, setCalculated] = useState<{
    principal: number;
    rate: number;
    months: number;
    startDate: string;
    calcType: "reducing" | "flat";
  } | null>(null);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = parseAmountInput(principalStr);
    const rate = Number(rateStr) || 0;
    const months = Math.round(Number(tenureMonthsStr) || 0);
    if (principal <= 0 || months <= 0) {
      setCalculated(null);
      return;
    }
    setCalculated({ principal, rate, months, startDate, calcType });
  };

  const schedule = (() => {
    if (!calculated) return [];
    if (calculated.calcType === "reducing") {
      return buildAmortizationSchedule(
        calculated.principal,
        calculated.rate,
        calculated.months
      );
    }
    // Flat rate monthly schedule
    const totalInterest =
      (calculated.principal * calculated.rate * (calculated.months / 12)) / 100;
    const monthlyInterest = totalInterest / calculated.months;
    const monthlyPrincipal = calculated.principal / calculated.months;
    const flatEmi = monthlyPrincipal + monthlyInterest;
    let balance = calculated.principal;
    return Array.from({ length: calculated.months }, (_, i) => {
      const opening = balance;
      const closing = Math.max(0, opening - monthlyPrincipal);
      balance = closing;
      return {
        month: i + 1,
        openingBalance: opening,
        emi: flatEmi,
        principalPaid: monthlyPrincipal,
        interestPaid: monthlyInterest,
        closingBalance: closing,
      };
    });
  })();

  const emiSummary = (() => {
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
  })();

  const formatPeriodDate = (monthOffset: number) => {
    if (!calculated?.startDate) return "—";
    const base = new Date(calculated.startDate + "T00:00:00");
    if (Number.isNaN(base.getTime())) return "—";
    base.setMonth(base.getMonth() + monthOffset - 1);
    return base.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const handleExportCsv = () => {
    if (schedule.length === 0) return;
    exportToCSV(
      "amortization-schedule.csv",
      ["Instalment", "Date", "Opening", "EMI", "Interest", "Principal", "Closing"],
      schedule.map((row) => [
        row.month,
        formatPeriodDate(row.month),
        Math.round(row.openingBalance),
        Math.round(row.emi),
        Math.round(row.interestPaid),
        Math.round(row.principalPaid),
        Math.round(row.closingBalance),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          EMI &amp; Amortization Engine
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monthly reducing-balance EMI with optional first-period schedule date.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCalculate}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <AmountInput
            id="emi-principal"
            label="Principal (₹)"
            value={principalStr}
            onChange={setPrincipalStr}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Annual interest rate (%)
            </label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="50"
              value={rateStr}
              onChange={(e) => setRateStr(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Tenure (months)
            </label>
            <input
              type="number"
              min="1"
              max="600"
              value={tenureMonthsStr}
              onChange={(e) => setTenureMonthsStr(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Repayment start date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Calculation type
            </label>
            <select
              value={calcType}
              onChange={(e) =>
                setCalcType(e.target.value as "reducing" | "flat")
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="reducing">Reducing balance (monthly)</option>
              <option value="flat">Flat rate (monthly)</option>
            </select>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
          >
            Calculate EMI
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Amortization schedule
            </h2>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                disabled={schedule.length === 0}
                onClick={handleExportCsv}
                className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3.5 py-1.5 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] disabled:opacity-50 cursor-pointer"
              >
                Export CSV
              </button>
              <button
                type="button"
                disabled={schedule.length === 0}
                onClick={() => window.print()}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Print
              </button>
            </div>
          </div>

          {calculated && (
            <div className="grid grid-cols-3 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <div className="text-[11px] text-slate-500">Monthly EMI</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(emiSummary.emi)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Total Interest</div>
                <div className="text-base font-bold font-mono tabular-nums text-amber-700">
                  {formatINR(emiSummary.totalInterest)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Total Payable</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(emiSummary.totalPayment)}
                </div>
              </div>
            </div>
          )}

          <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-[460px]">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Instalment</th>
                  <th>Date</th>
                  <th className="num">Opening</th>
                  <th className="num">EMI</th>
                  <th className="num">Interest</th>
                  <th className="num">Principal</th>
                  <th className="num">Closing</th>
                </tr>
              </thead>
              <tbody>
                {schedule.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-sm text-slate-500 py-4">
                      No schedule calculated.
                    </td>
                  </tr>
                ) : (
                  schedule.map((row) => (
                    <tr key={row.month}>
                      <td className="font-mono tabular-nums text-slate-800">
                        {row.month}
                      </td>
                      <td className="font-mono tabular-nums text-xs text-slate-600">
                        {formatPeriodDate(row.month)}
                      </td>
                      <td className="num text-slate-700">
                        {formatINR(row.openingBalance)}
                      </td>
                      <td className="num font-medium text-slate-900">
                        {formatINR(row.emi)}
                      </td>
                      <td className="num text-amber-700">
                        {formatINR(row.interestPaid)}
                      </td>
                      <td className="num text-emerald-700">
                        {formatINR(row.principalPaid)}
                      </td>
                      <td className="num text-slate-900">
                        {formatINR(row.closingBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EligibilityAndRatiosScreen() {
  const [subTab, setSubTab] = useState<"foir" | "bt" | "prepay" | "apr">(
    "foir"
  );

  // FOIR Eligibility
  const [incomeStr, setIncomeStr] = useState("");
  const [existingEmiStr, setExistingEmiStr] = useState("");
  const [foirStr, setFoirStr] = useState("");
  const [rateStr, setRateStr] = useState("");
  const [tenureYearsStr, setTenureYearsStr] = useState("");
  const [showBackWorking, setShowBackWorking] = useState(true);
  const [incomeSourceLabel, setIncomeSourceLabel] = useState("");
  const [emiSourceLabel, setEmiSourceLabel] = useState("");
  const bankSectionRef = useRef<HTMLDivElement | null>(null);
  const itrSectionRef = useRef<HTMLDivElement | null>(null);

  const jumpToBackWorking = (target: "bank" | "itr") => {
    setShowBackWorking(true);
    setTimeout(() => {
      const el =
        target === "bank" ? bankSectionRef.current : itrSectionRef.current;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // BT
  const [btPrincipalStr, setBtPrincipalStr] = useState("");
  const [btOldRateStr, setBtOldRateStr] = useState("");
  const [btMonthsStr, setBtMonthsStr] = useState("");
  const [btNewRateStr, setBtNewRateStr] = useState("");
  const [btFeeStr, setBtFeeStr] = useState("");

  // Prepayment
  const [ppPrincipalStr, setPpPrincipalStr] = useState("");
  const [ppRateStr, setPpRateStr] = useState("");
  const [ppMonthsStr, setPpMonthsStr] = useState("");
  const [ppLumpStr, setPpLumpStr] = useState("");
  const [ppExtraStr, setPpExtraStr] = useState("");

  // APR
  const [aprAmountStr, setAprAmountStr] = useState("");
  const [aprRateStr, setAprRateStr] = useState("");
  const [aprMonthsStr, setAprMonthsStr] = useState("");
  const [aprProcStr, setAprProcStr] = useState("");
  const [aprOtherStr, setAprOtherStr] = useState("");

  const elig = calculateEligibility(
    parseAmountInput(incomeStr),
    parseAmountInput(existingEmiStr),
    Number(foirStr) || 0,
    Number(rateStr) || 0,
    (Number(tenureYearsStr) || 0) * 12
  );

  const bt = calculateBalanceTransfer(
    parseAmountInput(btPrincipalStr),
    Number(btOldRateStr) || 0,
    Number(btMonthsStr) || 0,
    Number(btNewRateStr) || 0,
    parseAmountInput(btFeeStr)
  );

  const pp = calculatePrepayment(
    parseAmountInput(ppPrincipalStr),
    Number(ppRateStr) || 0,
    Number(ppMonthsStr) || 0,
    parseAmountInput(ppLumpStr),
    parseAmountInput(ppExtraStr)
  );

  const apr = calculateAPR(
    parseAmountInput(aprAmountStr),
    Number(aprRateStr) || 0,
    Number(aprMonthsStr) || 0,
    parseAmountInput(aprProcStr),
    parseAmountInput(aprOtherStr)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Eligibility &amp; Ratios
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            FOIR borrowing capacity, balance transfer savings, part-prepayment, and effective APR.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: "foir", label: "FOIR Eligibility" },
              { id: "bt", label: "Balance Transfer" },
              { id: "prepay", label: "Part-Prepayment" },
              { id: "apr", label: "Effective APR" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                subTab === t.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "foir" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <AmountInput
                  label="Net Monthly Income (₹)"
                  value={incomeStr}
                  onChange={(val) => {
                    setIncomeStr(val);
                    setIncomeSourceLabel("");
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500">
                    {incomeSourceLabel ||
                      "Derived from Bank Statement Dr./Cr. totals & average"}
                  </span>
                  <button
                    type="button"
                    onClick={() => jumpToBackWorking("bank")}
                    className="font-semibold text-[#20519a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Back-work from Bank Statement ↓
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <AmountInput
                  label="Existing EMIs per month (₹)"
                  value={existingEmiStr}
                  onChange={(val) => {
                    setExistingEmiStr(val);
                    setEmiSourceLabel("");
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500">
                    {emiSourceLabel ||
                      "Derived from Income Tax Return (ITR) loan obligations"}
                  </span>
                  <button
                    type="button"
                    onClick={() => jumpToBackWorking("itr")}
                    className="font-semibold text-[#20519a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Back-work from ITR ↓
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Max FOIR (%)
                  </label>
                  <input
                    type="number"
                    value={foirStr}
                    onChange={(e) => setFoirStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Rate (% p.a.)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={rateStr}
                    onChange={(e) => setRateStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tenure (Years)
                  </label>
                  <input
                    type="number"
                    value={tenureYearsStr}
                    onChange={(e) => setTenureYearsStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">Maximum Eligible Loan</p>
                  <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {formatINR(elig.eligibleLoanAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBackWorking((v) => !v)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showBackWorking
                    ? "Hide Back-Working"
                    : "Show Back-Working"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Allowed EMI</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                    {formatINR(elig.maxAllowedTotalEmi)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Available EMI</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
                    {formatINR(elig.availableEmi)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Current FOIR</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                    {elig.currentFoirPct > 0
                      ? `${elig.currentFoirPct.toFixed(1)}%`
                      : "-"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {showBackWorking && (
            <FoirBackWorking
              currentIncomeStr={incomeStr}
              currentExistingEmiStr={existingEmiStr}
              bankSectionRef={bankSectionRef}
              itrSectionRef={itrSectionRef}
              onApplyNetMonthlyIncome={(amount) => {
                setIncomeStr(
                  amount > 0 ? Math.round(amount).toLocaleString("en-IN") : ""
                );
                setIncomeSourceLabel(
                  `Applied from Bank Statement working (${formatINR(amount)})`
                );
              }}
              onApplyExistingEmis={(amount) => {
                setExistingEmiStr(
                  amount > 0 ? Math.round(amount).toLocaleString("en-IN") : "0"
                );
                setEmiSourceLabel(
                  `Applied from ITR working (${formatINR(amount)})`
                );
              }}
            />
          )}
        </div>
      )}

      {subTab === "bt" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <AmountInput
              label="Outstanding Principal (₹)"
              value={btPrincipalStr}
              onChange={setBtPrincipalStr}
            />
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Current Rate (%)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={btOldRateStr}
                  onChange={(e) => setBtOldRateStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  New Rate (%)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={btNewRateStr}
                  onChange={(e) => setBtNewRateStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Months Left
                </label>
                <input
                  type="number"
                  value={btMonthsStr}
                  onChange={(e) => setBtMonthsStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <AmountInput
              label="Switching / Processing Cost (₹)"
              value={btFeeStr}
              onChange={setBtFeeStr}
            />
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500">Net Lifetime Saving</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-emerald-700">
                  {formatINR(bt.netSaving)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Monthly Reduction</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(bt.monthlySaving)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Old EMI</p>
                <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(bt.oldEmi)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">New EMI</p>
                <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(bt.newEmi)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Break-Even</p>
                <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                  {bt.breakEvenMonths > 0 ? `${bt.breakEvenMonths} mos` : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "prepay" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <AmountInput
              label="Outstanding Principal (₹)"
              value={ppPrincipalStr}
              onChange={setPpPrincipalStr}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Rate (% p.a.)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={ppRateStr}
                  onChange={(e) => setPpRateStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Remaining Months
                </label>
                <input
                  type="number"
                  value={ppMonthsStr}
                  onChange={(e) => setPpMonthsStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <AmountInput
              label="Lump-Sum Prepayment (₹)"
              value={ppLumpStr}
              onChange={setPpLumpStr}
            />
            <AmountInput
              label="Extra Monthly Payment (₹)"
              value={ppExtraStr}
              onChange={setPpExtraStr}
            />
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500">Interest Saved</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-emerald-700">
                  {formatINR(pp.interestSaved)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Months Saved</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {pp.monthsSaved > 0 ? `${pp.monthsSaved} mos` : "-"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "apr" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <AmountInput
              label="Sanctioned Amount (₹)"
              value={aprAmountStr}
              onChange={setAprAmountStr}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nominal Rate (% p.a.)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={aprRateStr}
                  onChange={(e) => setAprRateStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Tenure (Months)
                </label>
                <input
                  type="number"
                  value={aprMonthsStr}
                  onChange={(e) => setAprMonthsStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <AmountInput
              label="Processing Fee (₹)"
              value={aprProcStr}
              onChange={setAprProcStr}
            />
            <AmountInput
              label="Other Charges (₹)"
              value={aprOtherStr}
              onChange={setAprOtherStr}
            />
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500">Effective APR</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#20519a]">
                  {apr.effectiveApr > 0
                    ? `${apr.effectiveApr.toFixed(2)}%`
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Cost of Credit</p>
                <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(apr.totalCostOfCredit)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
