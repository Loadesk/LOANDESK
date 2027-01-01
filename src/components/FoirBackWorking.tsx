import { useRef, useState } from "react";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import {
  calculateBankStatementIncome,
  calculateItrExistingEmis,
  exportToCSV,
  formatINR,
  parseAmountInput,
  type BankIncomeBasis,
  type ItrObligationRowInput,
} from "../lib/loan-math";

interface BankMonthDraft {
  id: string;
  month: string;
  creditsStr: string;
  debitsStr: string;
}

interface ItrRowDraft {
  id: string;
  label: string;
  mode: "annual" | "balance";
  annualInterestStr: string;
  annualPrincipalStr: string;
  outstandingPrincipalStr: string;
  interestRateStr: string;
  remainingMonthsStr: string;
  totalAssetsStr: string;
  totalLiabilitiesStr: string;
  periodProfitStr: string;
}

interface FoirBackWorkingProps {
  currentIncomeStr: string;
  currentExistingEmiStr: string;
  onApplyNetMonthlyIncome: (amount: number) => void;
  onApplyExistingEmis: (amount: number) => void;
  bankSectionRef?: React.RefObject<HTMLDivElement | null>;
  itrSectionRef?: React.RefObject<HTMLDivElement | null>;
}

const SHORTHAND_UNIT_REGEX =
  /^([0-9]+(?:\.[0-9]+)?)(cr|crore|crores|l|lakh|lakhs|k|thousand)$/;

function CompactAmountCellInput({
  value,
  onChange,
  placeholder = "0 or 2.5L",
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel: string;
}) {
  const handleChange = (raw: string) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/,/g, "")
      .replace(/₹/g, "")
      .replace(/\s+/g, "");
    if (SHORTHAND_UNIT_REGEX.test(cleaned)) {
      const converted = parseAmountInput(cleaned);
      if (converted > 0) {
        onChange(converted.toLocaleString("en-IN"));
        return;
      }
    }
    onChange(raw);
  };

  const handleBlur = () => {
    const converted = parseAmountInput(value);
    if (converted > 0) {
      onChange(converted.toLocaleString("en-IN"));
    }
  };

  return (
    <input
      type="text"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      placeholder={placeholder}
      className="w-full min-w-[118px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
    />
  );
}

function makeDefaultBankMonths(count = 6): BankMonthDraft[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `m-${idx + 1}`,
    month: `Month ${idx + 1}`,
    creditsStr: "",
    debitsStr: "",
  }));
}

function makeDefaultItrRows(): ItrRowDraft[] {
  return [
    {
      id: "itr-1",
      label: "Housing Loan (Sec 24b / 80C)",
      mode: "annual",
      annualInterestStr: "",
      annualPrincipalStr: "",
      outstandingPrincipalStr: "",
      interestRateStr: "9.0",
      remainingMonthsStr: "120",
      totalAssetsStr: "",
      totalLiabilitiesStr: "",
      periodProfitStr: "",
    },
    {
      id: "itr-2",
      label: "Business / Term Loan (P&L)",
      mode: "annual",
      annualInterestStr: "",
      annualPrincipalStr: "",
      outstandingPrincipalStr: "",
      interestRateStr: "11.5",
      remainingMonthsStr: "48",
      totalAssetsStr: "",
      totalLiabilitiesStr: "",
      periodProfitStr: "",
    },
  ];
}

export function FoirBackWorking({
  currentIncomeStr,
  currentExistingEmiStr,
  onApplyNetMonthlyIncome,
  onApplyExistingEmis,
  bankSectionRef,
  itrSectionRef,
}: FoirBackWorkingProps) {
  // --- Bank Statement Back-Working State ---
  const [bankEntryMode, setBankEntryMode] = useState<"monthly" | "totals">(
    "monthly"
  );
  const [bankMonths, setBankMonths] = useState<BankMonthDraft[]>(() =>
    makeDefaultBankMonths(6)
  );
  const [totalCreditsInput, setTotalCreditsInput] = useState("");
  const [totalDebitsInput, setTotalDebitsInput] = useState("");
  const [periodMonthsStr, setPeriodMonthsStr] = useState("6");
  const [incomeBasis, setIncomeBasis] =
    useState<BankIncomeBasis>("net_surplus");
  const [creditMarginPctStr, setCreditMarginPctStr] = useState("100");
  const [bankExtracting, setBankExtracting] = useState(false);
  const [bankExtractNote, setBankExtractNote] = useState("");
  const [bankExtractError, setBankExtractError] = useState("");
  const bankFileInputRef = useRef<HTMLInputElement | null>(null);

  // --- ITR Back-Working State ---
  const [itrRows, setItrRows] = useState<ItrRowDraft[]>(() =>
    makeDefaultItrRows()
  );
  const [itrExtracting, setItrExtracting] = useState(false);
  const [itrExtractNote, setItrExtractNote] = useState("");
  const [itrExtractError, setItrExtractError] = useState("");
  const itrFileInputRef = useRef<HTMLInputElement | null>(null);

  // --- Bank Statement Calculations ---
  const parsedBankEntries =
    bankEntryMode === "monthly"
      ? bankMonths.map((row) => ({
          id: row.id,
          month: row.month,
          credits: parseAmountInput(row.creditsStr),
          debits: parseAmountInput(row.debitsStr),
        }))
      : [
          {
            id: "totals",
            month: "Period Total",
            credits: parseAmountInput(totalCreditsInput),
            debits: parseAmountInput(totalDebitsInput),
          },
        ];

  const overrideMonthsCount =
    bankEntryMode === "totals"
      ? Math.max(1, Math.round(Number(periodMonthsStr) || 1))
      : undefined;

  const bankResult = calculateBankStatementIncome(parsedBankEntries, {
    overrideMonthsCount,
    basis: incomeBasis,
    creditMarginPct: Number(creditMarginPctStr) || 0,
  });

  // --- ITR Existing EMIs Calculations ---
  const parsedItrInputs: ItrObligationRowInput[] = itrRows.map((row) => ({
    id: row.id,
    label: row.label,
    mode: row.mode,
    annualInterest: parseAmountInput(row.annualInterestStr),
    annualPrincipal: parseAmountInput(row.annualPrincipalStr),
    outstandingPrincipal: parseAmountInput(row.outstandingPrincipalStr),
    interestRate: Number(row.interestRateStr) || 0,
    remainingMonths: Number(row.remainingMonthsStr) || 0,
    totalAssets: parseAmountInput(row.totalAssetsStr),
    totalLiabilities: parseAmountInput(row.totalLiabilitiesStr),
    periodProfit: parseAmountInput(row.periodProfitStr),
  }));

  const itrResult = calculateItrExistingEmis(parsedItrInputs);

  const currentFoirIncome = parseAmountInput(currentIncomeStr);
  const currentFoirExistingEmi = parseAmountInput(currentExistingEmiStr);

  // --- Bank Statement Handlers ---
  const handleAddBankMonth = () => {
    setBankMonths((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}-${prev.length + 1}`,
        month: `Month ${prev.length + 1}`,
        creditsStr: "",
        debitsStr: "",
      },
    ]);
  };

  const handleSetMonthPreset = (count: number) => {
    setBankEntryMode("monthly");
    setBankMonths((prev) => {
      const next: BankMonthDraft[] = [];
      for (let i = 0; i < count; i++) {
        next.push(
          prev[i] ?? {
            id: `m-${Date.now()}-${i + 1}`,
            month: `Month ${i + 1}`,
            creditsStr: "",
            debitsStr: "",
          }
        );
      }
      return next;
    });
  };

  const handleBankFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBankExtracting(true);
    setBankExtractError("");
    setBankExtractNote("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", "bank_statement");
      const res = await fetch("/api/foir-backwork-extract", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not extract bank statement.");
      }
      const extracted = json.data as {
        accountTitle?: string;
        months?: Array<{ month?: string; credits?: number; debits?: number }>;
        notes?: string;
      };
      const rows = Array.isArray(extracted.months) ? extracted.months : [];
      if (rows.length === 0) {
        setBankExtractError(
          "No monthly Cr./Dr. totals were found in this file. Enter figures manually below."
        );
        return;
      }
      setBankEntryMode("monthly");
      setBankMonths(
        rows.map((m, idx) => ({
          id: `ext-m-${Date.now()}-${idx}`,
          month: String(m.month || `Month ${idx + 1}`),
          creditsStr:
            Number(m.credits) > 0
              ? Math.round(Number(m.credits)).toLocaleString("en-IN")
              : "",
          debitsStr:
            Number(m.debits) > 0
              ? Math.round(Number(m.debits)).toLocaleString("en-IN")
              : "",
        }))
      );
      setBankExtractNote(
        [extracted.accountTitle, extracted.notes].filter(Boolean).join(" · ") ||
          `Extracted ${rows.length} month(s) from ${file.name}.`
      );
    } catch (err) {
      setBankExtractError(
        err instanceof Error ? err.message : "Bank statement extraction failed."
      );
    } finally {
      setBankExtracting(false);
    }
  };

  const handleExportBankCsv = () => {
    const rows: Array<Array<string | number>> =
      bankEntryMode === "monthly"
        ? parsedBankEntries.map((r) => [
            r.month,
            Math.round(r.credits),
            Math.round(r.debits),
            Math.round(r.credits - r.debits),
          ])
        : [
            [
              `Period Total (${bankResult.monthsCount} months)`,
              Math.round(bankResult.totalCredits),
              Math.round(bankResult.totalDebits),
              Math.round(bankResult.netTotal),
            ],
          ];
    rows.push([
      `TOTAL (${bankResult.monthsCount} months)`,
      Math.round(bankResult.totalCredits),
      Math.round(bankResult.totalDebits),
      Math.round(bankResult.netTotal),
    ]);
    rows.push([
      "MONTHLY AVERAGE",
      Math.round(bankResult.avgMonthlyCredits),
      Math.round(bankResult.avgMonthlyDebits),
      Math.round(bankResult.avgMonthlyNet),
    ]);
    rows.push([
      "DERIVED NET MONTHLY INCOME",
      "",
      "",
      bankResult.derivedNetMonthlyIncome,
    ]);
    exportToCSV(
      "bank-statement-net-income-working.csv",
      ["Month / Summary", "Cr. Entries (INR)", "Dr. Entries (INR)", "Net (Cr - Dr)"],
      rows
    );
  };

  // --- ITR Handlers ---
  const handleAddItrRow = () => {
    setItrRows((prev) => [
      ...prev,
      {
        id: `itr-${Date.now()}-${prev.length + 1}`,
        label: `Existing Loan ${prev.length + 1}`,
        mode: "annual",
        annualInterestStr: "",
        annualPrincipalStr: "",
        outstandingPrincipalStr: "",
        interestRateStr: "10.5",
        remainingMonthsStr: "60",
        totalAssetsStr: "",
        totalLiabilitiesStr: "",
        periodProfitStr: "",
      },
    ]);
  };

  const handleItrFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setItrExtracting(true);
    setItrExtractError("");
    setItrExtractNote("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", "itr");
      const res = await fetch("/api/foir-backwork-extract", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not extract ITR figures.");
      }
      const extracted = json.data as {
        assessmentYear?: string;
        obligations?: Array<{
          label?: string;
          annualInterest?: number;
          annualPrincipal?: number;
          outstandingPrincipal?: number;
        }>;
        notes?: string;
      };
      const items = Array.isArray(extracted.obligations)
        ? extracted.obligations
        : [];
      if (items.length === 0) {
        setItrExtractError(
          "No loan interest or balance items were found in this ITR file. Enter figures manually below."
        );
        return;
      }
      setItrRows(
        items.map((item, idx) => {
          const hasAnnual =
            (Number(item.annualInterest) || 0) > 0 ||
            (Number(item.annualPrincipal) || 0) > 0;
          return {
            id: `ext-itr-${Date.now()}-${idx}`,
            label: String(item.label || `ITR Loan ${idx + 1}`),
            mode: hasAnnual ? "annual" : "balance",
            annualInterestStr:
              Number(item.annualInterest) > 0
                ? Math.round(Number(item.annualInterest)).toLocaleString("en-IN")
                : "",
            annualPrincipalStr:
              Number(item.annualPrincipal) > 0
                ? Math.round(Number(item.annualPrincipal)).toLocaleString("en-IN")
                : "",
            outstandingPrincipalStr:
              Number(item.outstandingPrincipal) > 0
                ? Math.round(Number(item.outstandingPrincipal)).toLocaleString(
                    "en-IN"
                  )
                : "",
            interestRateStr: "10.5",
            remainingMonthsStr: "60",
            totalAssetsStr: "",
            totalLiabilitiesStr: "",
            periodProfitStr: "",
          };
        })
      );
      setItrExtractNote(
        [extracted.assessmentYear, extracted.notes]
          .filter(Boolean)
          .join(" · ") || `Extracted ${items.length} loan entry/entries from ${file.name}.`
      );
    } catch (err) {
      setItrExtractError(
        err instanceof Error ? err.message : "ITR extraction failed."
      );
    } finally {
      setItrExtracting(false);
    }
  };

  const handleExportItrCsv = () => {
    const rows: Array<Array<string | number>> = itrRows.map((draft, idx) => {
      const resRow = itrResult.rows[idx];
      return [
        draft.label || "ITR Loan Entry",
        draft.mode === "annual" ? "Annual ITR / 12" : "Balance Sheet EMI",
        parseAmountInput(draft.annualInterestStr),
        parseAmountInput(draft.annualPrincipalStr),
        parseAmountInput(draft.outstandingPrincipalStr),
        parseAmountInput(draft.totalAssetsStr),
        parseAmountInput(draft.totalLiabilitiesStr),
        parseAmountInput(draft.periodProfitStr),
        Math.round(resRow?.netWorth ?? 0),
        Math.round(resRow?.annualOutflow ?? 0),
        Math.round(resRow?.monthlyEmi ?? 0),
      ];
    });
    rows.push([
      "TOTAL EXISTING EMIS",
      "",
      Math.round(itrResult.totalAnnualInterest),
      Math.round(itrResult.totalAnnualPrincipal),
      "",
      Math.round(itrResult.totalAssetsSum),
      Math.round(itrResult.totalLiabilitiesSum),
      Math.round(itrResult.totalPeriodProfitSum),
      Math.round(itrResult.totalNetWorthSum),
      Math.round(itrResult.totalAnnualOutflow),
      itrResult.derivedMonthlyEmi,
    ]);
    exportToCSV(
      "itr-existing-emis-working.csv",
      [
        "ITR Head / Loan",
        "Basis",
        "Annual Interest (INR)",
        "Annual Principal (INR)",
        "Outstanding Balance (INR)",
        "Total Assets (INR)",
        "Total Liabilities (INR)",
        "Profit of Period (INR)",
        "Net Worth (INR)",
        "Annual Outflow (INR)",
        "Monthly EMI (INR)",
      ],
      rows
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Bank Statement Back-Working -> Net Monthly Income */}
      <section
        ref={bankSectionRef}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Bank Statement Back-Working · Net Monthly Income
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Compute Total Cr., Total Dr., and monthly averages across bank
              statement entries, then apply directly to Net Monthly Income.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setBankEntryMode("monthly")}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  bankEntryMode === "monthly"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Month-wise
              </button>
              <button
                type="button"
                onClick={() => setBankEntryMode("totals")}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  bankEntryMode === "totals"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Statement Totals
              </button>
            </div>

            <input
              ref={bankFileInputRef}
              type="file"
              accept=".pdf,.xlsx,.docx,.csv,.txt"
              onChange={handleBankFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={bankExtracting}
              onClick={() => bankFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {bankExtracting ? "Reading statement..." : "Upload Statement"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportBankCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3 py-1.5 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {bankExtractNote && (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {bankExtractNote}
          </p>
        )}
        {bankExtractError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {bankExtractError}
          </p>
        )}

        {bankEntryMode === "monthly" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Quick rows:</span>
                {[3, 6, 12].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleSetMonthPreset(n)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      bankMonths.length === n
                        ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {n} Months
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddBankMonth}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Month</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="ld-table">
                <thead>
                  <tr>
                    <th>Month / Period</th>
                    <th className="num">Cr. Entries (₹)</th>
                    <th className="num">Dr. Entries (₹)</th>
                    <th className="num">Net (Cr. − Dr.)</th>
                    <th className="w-16 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bankMonths.map((row, idx) => {
                    const cr = parseAmountInput(row.creditsStr);
                    const dr = parseAmountInput(row.debitsStr);
                    const net = cr - dr;
                    return (
                      <tr key={row.id}>
                        <td>
                          <input
                            type="text"
                            aria-label={`Month label ${idx + 1}`}
                            value={row.month}
                            onChange={(e) =>
                              setBankMonths((prev) =>
                                prev.map((m) =>
                                  m.id === row.id
                                    ? { ...m, month: e.target.value }
                                    : m
                                )
                              )
                            }
                            className="w-full min-w-[120px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                          />
                        </td>
                        <td className="num">
                          <CompactAmountCellInput
                            ariaLabel={`${row.month} Credit entries`}
                            value={row.creditsStr}
                            onChange={(val) =>
                              setBankMonths((prev) =>
                                prev.map((m) =>
                                  m.id === row.id
                                    ? { ...m, creditsStr: val }
                                    : m
                                )
                              )
                            }
                          />
                        </td>
                        <td className="num">
                          <CompactAmountCellInput
                            ariaLabel={`${row.month} Debit entries`}
                            value={row.debitsStr}
                            onChange={(val) =>
                              setBankMonths((prev) =>
                                prev.map((m) =>
                                  m.id === row.id ? { ...m, debitsStr: val } : m
                                )
                              )
                            }
                          />
                        </td>
                        <td
                          className={`num font-medium ${
                            net < 0
                              ? "text-red-700"
                              : net > 0
                                ? "text-emerald-700"
                                : "text-slate-500"
                          }`}
                        >
                          {net < 0
                            ? `-${formatINR(Math.abs(net))}`
                            : formatINR(net)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            disabled={bankMonths.length <= 1}
                            onClick={() =>
                              setBankMonths((prev) =>
                                prev.filter((m) => m.id !== row.id)
                              )
                            }
                            aria-label={`Remove ${row.month}`}
                            className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-semibold text-slate-900">
                    <td>Total ({bankResult.monthsCount} active mos)</td>
                    <td className="num">
                      {formatINR(bankResult.totalCredits)}
                    </td>
                    <td className="num">{formatINR(bankResult.totalDebits)}</td>
                    <td className="num">
                      {bankResult.netTotal < 0
                        ? `-${formatINR(Math.abs(bankResult.netTotal))}`
                        : formatINR(bankResult.netTotal)}
                    </td>
                    <td />
                  </tr>
                  <tr className="bg-slate-50/70 font-semibold text-[#20519a]">
                    <td>Monthly Average (÷ {bankResult.monthsCount})</td>
                    <td className="num">
                      {formatINR(bankResult.avgMonthlyCredits)}
                    </td>
                    <td className="num">
                      {formatINR(bankResult.avgMonthlyDebits)}
                    </td>
                    <td className="num">
                      {bankResult.avgMonthlyNet < 0
                        ? `-${formatINR(Math.abs(bankResult.avgMonthlyNet))}`
                        : formatINR(bankResult.avgMonthlyNet)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Total Cr. Entries (₹)
              </label>
              <CompactAmountCellInput
                ariaLabel="Total Credit entries"
                value={totalCreditsInput}
                onChange={setTotalCreditsInput}
                placeholder="e.g. 24L or 24,00,000"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Total Dr. Entries (₹)
              </label>
              <CompactAmountCellInput
                ariaLabel="Total Debit entries"
                value={totalDebitsInput}
                onChange={setTotalDebitsInput}
                placeholder="e.g. 16L or 16,00,000"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Statement Period (Months)
              </label>
              <input
                type="number"
                min="1"
                max="36"
                value={periodMonthsStr}
                onChange={(e) => setPeriodMonthsStr(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>
        )}

        {/* Formula Basis & Summary Strip */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5 space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Net Monthly Income Calculation Basis
              </label>
              <select
                value={incomeBasis}
                onChange={(e) =>
                  setIncomeBasis(e.target.value as BankIncomeBasis)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="net_surplus">
                  Net Banking Surplus Average (Avg Cr. − Avg Dr.)
                </option>
                <option value="credit_margin">
                  Average Monthly Credits × Margin (%)
                </option>
                <option value="dr_cr_average">
                  Combined Dr. &amp; Cr. Average ((Avg Cr. + Avg Dr.) ÷ 2)
                </option>
              </select>
            </div>

            {incomeBasis === "credit_margin" && (
              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Margin (%)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={creditMarginPctStr}
                  onChange={(e) => setCreditMarginPctStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            )}

            <div
              className={`${
                incomeBasis === "credit_margin"
                  ? "md:col-span-5"
                  : "md:col-span-7"
              } flex flex-wrap items-center justify-end gap-3`}
            >
              <div className="text-xs text-slate-500">
                {currentFoirIncome > 0
                  ? `Current FOIR input: ${formatINR(currentFoirIncome)}`
                  : "FOIR Net Monthly Income not set yet"}
              </div>
              <button
                type="button"
                disabled={bankResult.derivedNetMonthlyIncome <= 0}
                onClick={() =>
                  onApplyNetMonthlyIncome(bankResult.derivedNetMonthlyIncome)
                }
                className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply {formatINR(bankResult.derivedNetMonthlyIncome)} to Net
                Monthly Income
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500">Total Cr. Entries</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatINR(bankResult.totalCredits)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Total Dr. Entries</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatINR(bankResult.totalDebits)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Avg Monthly Cr.</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatINR(bankResult.avgMonthlyCredits)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Avg Monthly Dr.</p>
              <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatINR(bankResult.avgMonthlyDebits)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">
                Derived Net Monthly Income
              </p>
              <p className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
                {formatINR(bankResult.derivedNetMonthlyIncome)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Income Tax Return (ITR) Back-Working -> Existing EMIs */}
      <section
        ref={itrSectionRef}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ITR Back-Working · Existing EMIs per month
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Back-work monthly loan obligations from ITR interest &amp;
              repayment schedules (Annual Outflow ÷ 12) or Balance Sheet closing
              loan balances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={itrFileInputRef}
              type="file"
              accept=".pdf,.xlsx,.docx,.csv,.txt"
              onChange={handleItrFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={itrExtracting}
              onClick={() => itrFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {itrExtracting ? "Reading ITR..." : "Upload ITR / Financials"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleAddItrRow}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Loan Entry</span>
            </button>

            <button
              type="button"
              onClick={handleExportItrCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3 py-1.5 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {itrExtractNote && (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {itrExtractNote}
          </p>
        )}
        {itrExtractError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {itrExtractError}
          </p>
        )}

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="ld-table">
            <thead>
              <tr>
                <th>ITR Head / Existing Loan</th>
                <th>Working Basis</th>
                <th className="num">ITR / Balance Inputs (₹)</th>
                <th className="num">Annual Outflow</th>
                <th className="num">Monthly EMI</th>
                <th className="w-16 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {itrRows.map((row, idx) => {
                const computed = itrResult.rows[idx];
                return (
                  <tr key={row.id}>
                    <td>
                      <input
                        type="text"
                        aria-label={`ITR loan label ${idx + 1}`}
                        value={row.label}
                        onChange={(e) =>
                          setItrRows((prev) =>
                            prev.map((r) =>
                              r.id === row.id
                                ? { ...r, label: e.target.value }
                                : r
                            )
                          )
                        }
                        placeholder="e.g. Housing Loan Sec 24b"
                        className="w-full min-w-[170px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      />
                    </td>
                    <td>
                      <select
                        aria-label={`Working basis for ${row.label}`}
                        value={row.mode}
                        onChange={(e) =>
                          setItrRows((prev) =>
                            prev.map((r) =>
                              r.id === row.id
                                ? {
                                    ...r,
                                    mode: e.target.value as
                                      | "annual"
                                      | "balance",
                                  }
                                : r
                            )
                          )
                        }
                        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                      >
                        <option value="annual">Annual ITR ÷ 12</option>
                        <option value="balance">Balance Sheet EMI</option>
                      </select>
                    </td>
                    <td>
                      {row.mode === "annual" ? (
                        <div className="grid grid-cols-2 gap-2 min-w-[250px]">
                          <div>
                            <div className="text-[10px] text-slate-500 mb-0.5 text-right">
                              Annual Interest (₹/yr)
                            </div>
                            <CompactAmountCellInput
                              ariaLabel={`${row.label} annual interest`}
                              value={row.annualInterestStr}
                              onChange={(val) =>
                                setItrRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id
                                      ? { ...r, annualInterestStr: val }
                                      : r
                                  )
                                )
                              }
                            />
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500 mb-0.5 text-right">
                              Annual Principal (₹/yr)
                            </div>
                            <CompactAmountCellInput
                              ariaLabel={`${row.label} annual principal`}
                              value={row.annualPrincipalStr}
                              onChange={(val) =>
                                setItrRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id
                                      ? { ...r, annualPrincipalStr: val }
                                      : r
                                  )
                                )
                              }
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 min-w-[390px]">
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <div className="text-[10px] text-slate-500 mb-0.5 text-right">
                                Loan Balance (₹)
                              </div>
                              <CompactAmountCellInput
                                ariaLabel={`${row.label} loan balance`}
                                value={row.outstandingPrincipalStr}
                                onChange={(val) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? { ...r, outstandingPrincipalStr: val }
                                        : r
                                    )
                                  )
                                }
                              />
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-500 mb-0.5 text-right">
                                Rate (%)
                              </div>
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="40"
                                aria-label={`${row.label} rate`}
                                value={row.interestRateStr}
                                onChange={(e) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? { ...r, interestRateStr: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-right text-xs font-mono tabular-nums"
                              />
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-500 mb-0.5 text-right">
                                Months Left
                              </div>
                              <input
                                type="number"
                                min="1"
                                max="360"
                                aria-label={`${row.label} remaining months`}
                                value={row.remainingMonthsStr}
                                onChange={(e) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            remainingMonthsStr: e.target.value,
                                          }
                                        : r
                                    )
                                  )
                                }
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-right text-xs font-mono tabular-nums"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-100">
                            <div>
                              <div className="text-[10px] font-medium text-slate-600 mb-0.5 text-right">
                                Total Assets (₹)
                              </div>
                              <CompactAmountCellInput
                                ariaLabel={`${row.label} total assets`}
                                value={row.totalAssetsStr}
                                onChange={(val) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? { ...r, totalAssetsStr: val }
                                        : r
                                    )
                                  )
                                }
                              />
                            </div>
                            <div>
                              <div className="text-[10px] font-medium text-slate-600 mb-0.5 text-right">
                                Total Liabilities (₹)
                              </div>
                              <CompactAmountCellInput
                                ariaLabel={`${row.label} total liabilities`}
                                value={row.totalLiabilitiesStr}
                                onChange={(val) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? { ...r, totalLiabilitiesStr: val }
                                        : r
                                    )
                                  )
                                }
                              />
                            </div>
                            <div>
                              <div className="text-[10px] font-medium text-slate-600 mb-0.5 text-right">
                                Profit of Period (₹)
                              </div>
                              <CompactAmountCellInput
                                ariaLabel={`${row.label} profit of period`}
                                value={row.periodProfitStr}
                                onChange={(val) =>
                                  setItrRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? { ...r, periodProfitStr: val }
                                        : r
                                    )
                                  )
                                }
                              />
                            </div>
                          </div>

                          {(computed?.totalAssets > 0 ||
                            computed?.totalLiabilities > 0 ||
                            computed?.periodProfit !== 0) && (
                            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[10px] text-slate-600 bg-slate-50 rounded-md px-2 py-1">
                              <span>
                                Net Worth:{" "}
                                <strong
                                  className={`font-mono tabular-nums ${
                                    (computed?.netWorth ?? 0) < 0
                                      ? "text-red-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  {(computed?.netWorth ?? 0) < 0
                                    ? `-${formatINR(Math.abs(computed?.netWorth ?? 0))}`
                                    : formatINR(computed?.netWorth ?? 0)}
                                </strong>
                              </span>
                              <span>
                                Debt/Asset:{" "}
                                <strong className="font-mono tabular-nums text-slate-900">
                                  {(computed?.debtToAssetPct ?? 0) > 0
                                    ? `${(computed?.debtToAssetPct ?? 0).toFixed(1)}%`
                                    : "-"}
                                </strong>
                              </span>
                              <span>
                                Profit Cover:{" "}
                                <strong
                                  className={`font-mono tabular-nums ${
                                    (computed?.profitCoverageRatio ?? 0) >= 1.25
                                      ? "text-emerald-700"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {(computed?.annualOutflow ?? 0) > 0
                                    ? `${(computed?.profitCoverageRatio ?? 0).toFixed(2)}x`
                                    : "—"}
                                </strong>
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="num text-slate-700">
                      {formatINR(computed?.annualOutflow ?? 0)}
                    </td>
                    <td className="num font-semibold text-slate-900">
                      {formatINR(computed?.monthlyEmi ?? 0)}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        disabled={itrRows.length <= 1}
                        onClick={() =>
                          setItrRows((prev) =>
                            prev.filter((r) => r.id !== row.id)
                          )
                        }
                        aria-label={`Remove ${row.label}`}
                        className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-semibold text-slate-900">
                <td colSpan={3}>Total Existing Loan Obligations from ITR</td>
                <td className="num">
                  {formatINR(itrResult.totalAnnualOutflow)}
                </td>
                <td className="num text-[#20519a]">
                  {formatINR(itrResult.derivedMonthlyEmi)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          {itrResult.hasBalanceSheetRows && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-3 border-b border-slate-100">
              <div>
                <p className="text-[11px] text-slate-500">Total Assets</p>
                <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(itrResult.totalAssetsSum)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Total Liabilities</p>
                <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(itrResult.totalLiabilitiesSum)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">
                  Net Worth (Assets − Liabilities)
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold font-mono tabular-nums ${
                    itrResult.totalNetWorthSum < 0
                      ? "text-red-700"
                      : "text-emerald-700"
                  }`}
                >
                  {itrResult.totalNetWorthSum < 0
                    ? `-${formatINR(Math.abs(itrResult.totalNetWorthSum))}`
                    : formatINR(itrResult.totalNetWorthSum)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">
                  Profit of Period
                </p>
                <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-[#20519a]">
                  {formatINR(itrResult.totalPeriodProfitSum)}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <span className="text-slate-500">ITR Annual Interest: </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatINR(itrResult.totalAnnualInterest)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">ITR Annual Principal: </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatINR(itrResult.totalAnnualPrincipal)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Derived Monthly EMI: </span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  {formatINR(itrResult.derivedMonthlyEmi)}
                </span>
              </div>
            </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              {currentFoirExistingEmi > 0
                ? `Current FOIR input: ${formatINR(currentFoirExistingEmi)}`
                : "FOIR Existing EMIs not set yet"}
            </span>
            <button
              type="button"
              onClick={() => onApplyExistingEmis(itrResult.derivedMonthlyEmi)}
              className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply {formatINR(itrResult.derivedMonthlyEmi)} to Existing EMIs
            </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
