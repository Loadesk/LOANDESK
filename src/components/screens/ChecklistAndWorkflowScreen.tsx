import { useMemo, useState } from "react";
import { CheckSquare, Download, MessageCircle, Square } from "lucide-react";
import { WhatsAppShareModal } from "../WhatsAppShareModal";
import { exportToCSV, formatINR } from "../../lib/loan-math";
import { getRequiredDocuments } from "../../lib/document-matrix";
import {
  BORROWER_CONSTITUTIONS,
  LOAN_PRODUCTS,
  type ApplicationStage,
  type LoanApplication,
} from "../../types/loandesk";

const ALL_STAGES: ApplicationStage[] = [
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
  "Sanctioned",
  "Disbursed",
  "Declined",
];

export function DocumentChecklistScreen() {
  const [loanProduct, setLoanProduct] = useState<string>(LOAN_PRODUCTS[0]);
  const [constitution, setConstitution] = useState<string>(
    BORROWER_CONSTITUTIONS[0]
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const matrixDocs = useMemo(
    () => getRequiredDocuments(loanProduct, constitution),
    [loanProduct, constitution]
  );

  const categories = useMemo(
    () => Array.from(new Set(matrixDocs.map((d) => d.category))),
    [matrixDocs]
  );

  const visibleDocs = useMemo(
    () =>
      categoryFilter === "all"
        ? matrixDocs
        : matrixDocs.filter((d) => d.category === categoryFilter),
    [matrixDocs, categoryFilter]
  );

  const collectedCount = matrixDocs.filter((d) =>
    checkedIds.includes(d.id)
  ).length;

  const handleToggle = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    exportToCSV(
      `document-checklist-${loanProduct
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}.csv`,
      [
        "Loan product",
        "Borrower constitution",
        "Document",
        "Applicable to",
        "Category",
        "Collected",
      ],
      matrixDocs.map((doc) => [
        doc.loanProduct,
        doc.constitution,
        doc.document,
        doc.applicableTo,
        doc.category,
        checkedIds.includes(doc.id) ? "Yes" : "Pending",
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Document Checklist
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Criteria-based document checklist driven by Loan product and
            Borrower constitution.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Print checklist
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Loan product
            </label>
            <select
              value={loanProduct}
              onChange={(e) => {
                setLoanProduct(e.target.value);
                setCategoryFilter("all");
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {LOAN_PRODUCTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Borrower constitution
            </label>
            <select
              value={constitution}
              onChange={(e) => {
                setConstitution(e.target.value);
                setCategoryFilter("all");
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {BORROWER_CONSTITUTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-900">
              {collectedCount}/{matrixDocs.length} documents collected
            </span>
            <span className="mx-2 text-slate-300">·</span>
            <span>{loanProduct}</span>
            <span className="mx-2 text-slate-300">·</span>
            <span>{constitution}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <select
              aria-label="Filter documents by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="all">All categories ({matrixDocs.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setCheckedIds(matrixDocs.map((d) => d.id))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Mark all collected
            </button>
            <button
              type="button"
              onClick={() => setCheckedIds([])}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="ld-table">
            <thead>
              <tr>
                <th className="w-16">Status</th>
                <th>Document</th>
                <th>Applicable to</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {visibleDocs.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    onClick={() => handleToggle(item.id)}
                    className={`cursor-pointer ${
                      checked ? "bg-emerald-50/40" : ""
                    }`}
                  >
                    <td>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(item.id);
                        }}
                        aria-label={`Mark ${item.document}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </td>
                    <td className="font-medium text-slate-900">
                      {item.document}
                    </td>
                    <td className="text-xs text-slate-600">
                      {item.applicableTo}
                    </td>
                    <td className="text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.category}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface WorkflowTrackerScreenProps {
  applications: LoanApplication[];
  isOwner: boolean;
  onChangeStage: (
    app: LoanApplication,
    nextStage: ApplicationStage
  ) => Promise<void>;
}

export function WorkflowTrackerScreen({
  applications,
  isOwner,
  onChangeStage,
}: WorkflowTrackerScreenProps) {
  const [shareApp, setShareApp] = useState<LoanApplication | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Workflow Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor every loan file across stages from Intake to Disbursed.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ALL_STAGES.map((stage) => {
          const items = applications.filter((a) => a.stage === stage);
          return (
            <div
              key={stage}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-bold text-slate-900">{stage}</h2>
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-500">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No cases in {stage}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {items.map((app) => {
                    const locked = app.stage === "Disbursed" && !isOwner;
                    return (
                      <div
                        key={app.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900">
                              {app.applicantName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {app.loanType} · {app.lenderName || "Unassigned"}
                            </div>
                          </div>
                          <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                            {formatINR(
                              app.sanctionedAmount || app.requestedAmount
                            )}
                          </div>
                        </div>

                        <select
                          disabled={locked}
                          value={app.stage}
                          onChange={(e) =>
                            onChangeStage(
                              app,
                              e.target.value as ApplicationStage
                            )
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 disabled:opacity-60"
                        >
                          {ALL_STAGES.map((s) => (
                            <option key={s} value={s}>
                              Move to: {s}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setShareApp(app)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Share via WhatsApp
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <WhatsAppShareModal
        open={Boolean(shareApp)}
        onClose={() => setShareApp(null)}
        initialPayload={
          shareApp
            ? {
                applicantName: shareApp.applicantName,
                mobile: shareApp.mobile,
                loanType: shareApp.loanType,
                lenderName: shareApp.lenderName,
                stage: shareApp.stage,
                applicationDate: shareApp.applicationDate,
                requestedAmount: shareApp.requestedAmount,
                sanctionedAmount: shareApp.sanctionedAmount || undefined,
                interestRate: shareApp.interestRate,
                tenureMonths: shareApp.tenureMonths,
                notes: shareApp.notes,
              }
            : null
        }
      />
    </div>
  );
}
