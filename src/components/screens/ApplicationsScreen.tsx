import { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  Download,
  MessageCircle,
  Plus,
  Search,
  Square,
  Trash2,
} from "lucide-react";
import { AmountInput } from "../AmountInput";
import { WhatsAppShareModal } from "../WhatsAppShareModal";
import type { WhatsAppLoanPayload } from "../../lib/whatsapp-share";
import { exportToCSV, formatINR, parseAmountInput } from "../../lib/loan-math";
import { getRequiredDocuments } from "../../lib/document-matrix";
import {
  BORROWER_CONSTITUTIONS,
  LOAN_PRODUCTS,
  type ApplicationStage,
  type Lender,
  type LoanApplication,
} from "../../types/loandesk";

const STAGES: ApplicationStage[] = [
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
  "Sanctioned",
  "Disbursed",
  "Declined",
];

export interface ApplicationDraft {
  id?: string;
  applicantName: string;
  mobile: string;
  pan: string;
  constitution: string;
  loanType: string;
  lenderName: string;
  requestedAmountStr: string;
  sanctionedAmountStr: string;
  interestRateStr: string;
  tenureMonthsStr: string;
  leadSource: string;
  applicationDate: string;
  cibilScoreStr: string;
  monthlyIncomeStr: string;
  stage: ApplicationStage;
  checklist: string[];
  notes: string;
}

export const EMPTY_APPLICATION_DRAFT: ApplicationDraft = {
  applicantName: "",
  mobile: "",
  pan: "",
  constitution: "Individual - Salaried",
  loanType: "Personal Loan",
  lenderName: "",
  requestedAmountStr: "",
  sanctionedAmountStr: "",
  interestRateStr: "",
  tenureMonthsStr: "",
  leadSource: "",
  applicationDate: new Date().toISOString().slice(0, 10),
  cibilScoreStr: "",
  monthlyIncomeStr: "",
  stage: "Lead",
  checklist: [],
  notes: "",
};

interface ApplicationsScreenProps {
  applications: LoanApplication[];
  lenders: Lender[];
  isOwner: boolean;
  initialDraft: ApplicationDraft | null;
  onClearInitialDraft: () => void;
  onSave: (
    data: Omit<LoanApplication, "id" | "userId" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ApplicationsScreen({
  applications,
  lenders,
  isOwner,
  initialDraft,
  onClearInitialDraft,
  onSave,
  onDelete,
}: ApplicationsScreenProps) {
  const [stageFilter, setStageFilter] = useState<"All" | ApplicationStage>("All");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<ApplicationDraft>(
    initialDraft ?? { ...EMPTY_APPLICATION_DRAFT }
  );
  const [saving, setSaving] = useState(false);
  const [sharePayload, setSharePayload] = useState<WhatsAppLoanPayload | null>(
    null
  );

  useEffect(() => {
    if (initialDraft) {
      setDraft(initialDraft);
    }
  }, [initialDraft]);

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      if (stageFilter !== "All" && a.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.applicantName.toLowerCase().includes(q) ||
          a.lenderName.toLowerCase().includes(q) ||
          a.loanType.toLowerCase().includes(q) ||
          (a.pan || "").toLowerCase().includes(q) ||
          a.mobile.includes(q)
        );
      }
      return true;
    });
  }, [applications, stageFilter, search]);

  const openForEdit = (app: LoanApplication) => {
    setDraft({
      id: app.id,
      applicantName: app.applicantName,
      mobile: app.mobile,
      pan: app.pan || "",
      constitution: app.constitution || "Individual - Salaried",
      loanType: app.loanType,
      lenderName: app.lenderName,
      requestedAmountStr: app.requestedAmount ? String(app.requestedAmount) : "",
      sanctionedAmountStr: app.sanctionedAmount ? String(app.sanctionedAmount) : "",
      interestRateStr: app.interestRate ? String(app.interestRate) : "",
      tenureMonthsStr: app.tenureMonths ? String(app.tenureMonths) : "",
      leadSource: app.leadSource || "",
      applicationDate:
        app.applicationDate || new Date().toISOString().slice(0, 10),
      cibilScoreStr: app.cibilScore ? String(app.cibilScore) : "",
      monthlyIncomeStr: app.monthlyIncome ? String(app.monthlyIncome) : "",
      stage: app.stage,
      checklist: app.checklist || [],
      notes: app.notes || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setDraft({
      ...EMPTY_APPLICATION_DRAFT,
      applicationDate: new Date().toISOString().slice(0, 10),
    });
    onClearInitialDraft();
  };

  const requiredDocs = useMemo(
    () => getRequiredDocuments(draft.loanType, draft.constitution),
    [draft.loanType, draft.constitution]
  );

  const requiredDocIds = useMemo(
    () => new Set(requiredDocs.map((d) => d.id)),
    [requiredDocs]
  );

  const checkedRequiredCount = useMemo(
    () => draft.checklist.filter((id) => requiredDocIds.has(id)).length,
    [draft.checklist, requiredDocIds]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.applicantName.trim()) return;
    setSaving(true);
    try {
      const validChecklist = draft.checklist.filter((id) =>
        requiredDocIds.has(id)
      );
      await onSave(
        {
          applicantName: draft.applicantName.trim(),
          mobile: draft.mobile.trim(),
          pan: draft.pan.trim().toUpperCase(),
          constitution: draft.constitution,
          loanType: draft.loanType,
          lenderName: draft.lenderName.trim(),
          requestedAmount: parseAmountInput(draft.requestedAmountStr),
          sanctionedAmount: parseAmountInput(draft.sanctionedAmountStr),
          interestRate: Number(draft.interestRateStr) || 0,
          tenureMonths: Number(draft.tenureMonthsStr) || 0,
          leadSource: draft.leadSource.trim(),
          applicationDate: draft.applicationDate,
          cibilScore: Number(draft.cibilScoreStr) || 0,
          monthlyIncome: parseAmountInput(draft.monthlyIncomeStr),
          stage: draft.stage,
          checklist: validChecklist,
          notes: draft.notes.trim(),
        },
        draft.id
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const toggleChecklist = (id: string) => {
    const exists = draft.checklist.includes(id);
    const next = exists
      ? draft.checklist.filter((c) => c !== id)
      : [...draft.checklist, id];
    setDraft({ ...draft, checklist: next });
  };

  const handleExport = () => {
    exportToCSV(
      "loan-applications.csv",
      [
        "Applicant / Entity",
        "Mobile",
        "PAN",
        "Constitution",
        "Loan Product",
        "Lender",
        "Status",
        "Requested",
        "Sanctioned",
        "Tenure (Months)",
        "Lead Source / RM",
        "Date",
      ],
      filtered.map((a) => [
        a.applicantName,
        a.mobile,
        a.pan,
        a.constitution,
        a.loanType,
        a.lenderName,
        a.stage,
        a.requestedAmount,
        a.sanctionedAmount,
        a.tenureMonths,
        a.leadSource,
        a.applicationDate,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Customer &amp; Loan Application
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Capture a lead and create an application record.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3.5 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {draft.id && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Lead</span>
            </button>
          )}
        </div>
      </div>

      {/* Borrower & Loan Details Form matching reference screenshot */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="text-base font-bold text-slate-900">
              {draft.id
                ? "Edit Borrower & Loan Details"
                : "Borrower & Loan Details Form"}
            </h2>
            <p className="text-xs text-slate-500">
              Fields marked * are required · Auto-saved to your private cloud
              account
            </p>
          </div>
          {draft.id && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#20519a] hover:underline cursor-pointer shrink-0"
            >
              Switch to new record
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Row 1 */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Applicant / Entity name *
            </label>
            <input
              type="text"
              required
              value={draft.applicantName}
              onChange={(e) =>
                setDraft({ ...draft, applicantName: e.target.value })
              }
              placeholder="Full legal name"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Mobile number
            </label>
            <input
              type="tel"
              value={draft.mobile}
              onChange={(e) => setDraft({ ...draft, mobile: e.target.value })}
              placeholder="10-digit mobile"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              PAN (masked or full)
            </label>
            <input
              type="text"
              value={draft.pan}
              onChange={(e) =>
                setDraft({ ...draft, pan: e.target.value.toUpperCase() })
              }
              placeholder="ABCDE1234F"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Application date
            </label>
            <input
              type="date"
              value={draft.applicationDate}
              onChange={(e) =>
                setDraft({ ...draft, applicationDate: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          {/* Row 2 */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Loan product
            </label>
            <select
              value={draft.loanType}
              onChange={(e) => setDraft({ ...draft, loanType: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            >
              {LOAN_PRODUCTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Borrower constitution
            </label>
            <select
              value={draft.constitution}
              onChange={(e) =>
                setDraft({ ...draft, constitution: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            >
              {BORROWER_CONSTITUTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Preferred Lender
            </label>
            <input
              list="lender-suggestions"
              value={draft.lenderName}
              onChange={(e) =>
                setDraft({ ...draft, lenderName: e.target.value })
              }
              placeholder="Select or type lender"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
            <datalist id="lender-suggestions">
              {lenders.map((l) => (
                <option key={l.id} value={l.name} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Lead source / RM
            </label>
            <input
              type="text"
              value={draft.leadSource}
              onChange={(e) =>
                setDraft({ ...draft, leadSource: e.target.value })
              }
              placeholder="Referral / RM name"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          {/* Row 3 */}
          <AmountInput
            compact
            label="Requested amount (₹)"
            value={draft.requestedAmountStr}
            placeholder="e.g. 75,00,000 or 75L"
            onChange={(v) => setDraft({ ...draft, requestedAmountStr: v })}
          />

          <AmountInput
            compact
            label="Sanctioned amount (₹)"
            value={draft.sanctionedAmountStr}
            placeholder="e.g. 75,00,000 or 75L"
            onChange={(v) => setDraft({ ...draft, sanctionedAmountStr: v })}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Interest rate (% p.a.)
            </label>
            <input
              type="number"
              step="0.05"
              placeholder="e.g. 9.10"
              value={draft.interestRateStr}
              onChange={(e) =>
                setDraft({ ...draft, interestRateStr: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Proposed tenure (months)
            </label>
            <input
              type="number"
              min="0"
              max="600"
              placeholder="e.g. 180"
              value={draft.tenureMonthsStr}
              onChange={(e) =>
                setDraft({ ...draft, tenureMonthsStr: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          {/* Row 4 */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              CIBIL Score
            </label>
            <input
              type="number"
              min="300"
              max="900"
              placeholder="e.g. 768"
              value={draft.cibilScoreStr}
              onChange={(e) =>
                setDraft({ ...draft, cibilScoreStr: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <AmountInput
            compact
            label="Monthly income (₹)"
            value={draft.monthlyIncomeStr}
            placeholder="e.g. 3,85,000"
            onChange={(v) => setDraft({ ...draft, monthlyIncomeStr: v })}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Workflow Stage
            </label>
            <select
              value={draft.stage}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  stage: e.target.value as ApplicationStage,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate">
              Remarks / Underwriting note
            </label>
            <input
              type="text"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Valuation & legal verified"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>
        </div>

        {/* Action Bar Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 no-print">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#183f7e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#133264] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving
                ? "Saving..."
                : draft.id
                  ? "Update application"
                  : "Save application"}
            </button>
            <button
              type="button"
              onClick={() =>
                setSharePayload({
                  applicantName: draft.applicantName.trim() || "Applicant",
                  mobile: draft.mobile,
                  loanType: draft.loanType,
                  lenderName: draft.lenderName,
                  stage: draft.stage,
                  applicationDate: draft.applicationDate,
                  requestedAmount: parseAmountInput(draft.requestedAmountStr),
                  sanctionedAmount:
                    parseAmountInput(draft.sanctionedAmountStr) || undefined,
                  interestRate: Number(draft.interestRateStr) || 0,
                  tenureMonths: Math.round(Number(draft.tenureMonthsStr) || 0),
                  notes: draft.notes,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Summary</span>
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {draft.id ? "Cancel" : "Clear form"}
            </button>
          </div>

          <div className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
            Checklist attached: {checkedRequiredCount} / {requiredDocs.length}{" "}
            docs verified
          </div>
        </div>

        {/* Required Documents Checklist Table */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Required documents for {draft.loanType} · {draft.constitution} (
                {checkedRequiredCount}/{requiredDocs.length})
              </p>
              <p className="text-[11px] text-slate-500">
                Automatically updated from the loan product and borrower
                constitution criteria.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    checklist: requiredDocs.map((d) => d.id),
                  })
                }
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, checklist: [] })}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th className="w-10">Collected</th>
                  <th>Document</th>
                  <th>Category</th>
                  <th>Applicable to</th>
                </tr>
              </thead>
              <tbody>
                {requiredDocs.map((item) => {
                  const checked = draft.checklist.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleChecklist(item.id)}
                      className={`cursor-pointer transition-colors ${
                        checked ? "bg-[#f5f9ff]" : ""
                      }`}
                    >
                      <td>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleChecklist(item.id);
                          }}
                          aria-label={`Toggle ${item.document}`}
                          className="inline-flex items-center justify-center text-[#20519a] cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#20519a]" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </td>
                      <td className="font-medium text-slate-900 text-xs">
                        {item.document}
                      </td>
                      <td className="text-xs text-slate-700 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="text-xs text-slate-500">
                        {item.applicableTo}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </form>

      {/* Saved Applications List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(["All", ...STAGES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStageFilter(s)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  stageFilter === s
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicant, PAN, lender..."
              className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No applications recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Applicant / Entity</th>
                  <th>Constitution &amp; Product</th>
                  <th>Lender &amp; RM</th>
                  <th>Status</th>
                  <th className="num">Requested</th>
                  <th className="num">Sanctioned</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => {
                  const locked = app.stage === "Disbursed" && !isOwner;
                  return (
                    <tr key={app.id}>
                      <td>
                        <div className="font-semibold text-slate-900">
                          {app.applicantName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {app.mobile || "—"}
                          {app.pan ? ` · ${app.pan}` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="text-slate-900">{app.loanType}</div>
                        <div className="text-xs text-slate-500">
                          {app.constitution || "Individual - Salaried"}
                        </div>
                      </td>
                      <td>
                        <div className="text-slate-900">
                          {app.lenderName || "Unassigned"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {app.leadSource || app.applicationDate || "—"}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`text-xs font-semibold ${
                            app.stage === "Disbursed"
                              ? "text-emerald-700"
                              : app.stage === "Sanctioned"
                                ? "text-[#20519a]"
                                : app.stage === "Declined"
                                  ? "text-red-700"
                                  : "text-slate-700"
                          }`}
                        >
                          {app.stage}
                        </span>
                      </td>
                      <td className="num text-slate-900">
                        {formatINR(app.requestedAmount)}
                      </td>
                      <td className="num font-medium text-slate-900">
                        {app.sanctionedAmount > 0
                          ? formatINR(app.sanctionedAmount)
                          : "—"}
                      </td>
                      <td className="text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSharePayload({
                              applicantName: app.applicantName,
                              mobile: app.mobile,
                              loanType: app.loanType,
                              lenderName: app.lenderName,
                              stage: app.stage,
                              applicationDate: app.applicationDate,
                              requestedAmount: app.requestedAmount,
                              sanctionedAmount:
                                app.sanctionedAmount || undefined,
                              interestRate: app.interestRate,
                              tenureMonths: app.tenureMonths,
                              notes: app.notes,
                            })
                          }
                          aria-label={`Share ${app.applicantName} on WhatsApp`}
                          title="Share via WhatsApp"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline align-middle cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </button>
                        {!locked ? (
                          <button
                            type="button"
                            onClick={() => openForEdit(app)}
                            className="text-xs font-semibold text-[#20519a] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Locked</span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDelete(app.id)}
                          aria-label={`Delete ${app.applicantName}`}
                          className="text-slate-400 hover:text-red-600 align-middle cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <WhatsAppShareModal
        open={Boolean(sharePayload)}
        onClose={() => setSharePayload(null)}
        initialPayload={sharePayload}
      />
    </div>
  );
}
