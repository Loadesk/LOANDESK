import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  FileText,
  MessageCircle,
  Phone,
  User,
  X,
} from "lucide-react";
import { calculateEMI, formatINR } from "../../lib/loan-math";
import {
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
} from "../../lib/whatsapp-share";
import type { ApplicationStage, LoanApplication } from "../../types/loandesk";

interface DashboardScreenProps {
  applications: LoanApplication[];
}

function getStageColorClasses(stage: ApplicationStage): string {
  switch (stage) {
    case "Disbursed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Sanctioned":
      return "bg-teal-50 text-teal-700 border-teal-200";
    case "Logged In":
      return "bg-blue-50 text-[#20519a] border-blue-200";
    case "Docs Pending":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Declined":
      return "bg-red-50 text-red-700 border-red-200";
    case "Intake":
    case "Lead":
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function formatTenureLabel(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "—";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${months} mo (${yrs} yr ${rem} mo)`;
  if (yrs > 0) return `${months} mo (${yrs} ${yrs === 1 ? "yr" : "yrs"})`;
  return `${months} mo`;
}

export function DashboardScreen({ applications }: DashboardScreenProps) {
  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null);

  useEffect(() => {
    if (!selectedApp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedApp(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedApp]);

  const stats = useMemo(() => {
    const total = applications.length;
    const inProcess = applications.filter(
      (a) =>
        a.stage === "Lead" ||
        a.stage === "Intake" ||
        a.stage === "Docs Pending" ||
        a.stage === "Logged In"
    ).length;
    const sanctioned = applications.filter(
      (a) => a.stage === "Sanctioned" || a.stage === "Disbursed"
    ).length;

    return { total, inProcess, sanctioned };
  }, [applications]);

  const selectedEmi = useMemo(() => {
    if (!selectedApp) return null;
    const principal = selectedApp.sanctionedAmount || selectedApp.requestedAmount;
    if (principal <= 0 || selectedApp.tenureMonths <= 0) return null;
    return calculateEMI(
      principal,
      Math.max(0, selectedApp.interestRate),
      selectedApp.tenureMonths
    );
  }, [selectedApp]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Management Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            A quick view of applications and indicative loan metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] transition-colors cursor-pointer"
        >
          Print dashboard
        </button>
      </div>

      {/* 3 KPI Cards (Applied Amount removed) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total applications</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.total}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">In process</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.inProcess}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Sanctioned (entered status)</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.sanctioned}
          </p>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Recent applications
          </h2>
          {applications.length > 0 && (
            <p className="text-xs text-slate-500">
              Click any row or loan stage to view full applicant details
            </p>
          )}
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="ld-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Loan Stage</th>
                <th className="w-8 no-print" />
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-sm text-slate-500 py-4">
                    No applications added yet.
                  </td>
                </tr>
              ) : (
                applications.slice(0, 10).map((app) => (
                  <tr
                    key={app.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedApp(app)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedApp(app);
                      }
                    }}
                    className="cursor-pointer hover:bg-blue-50/50 transition-colors focus:outline-none focus:bg-blue-50/70"
                  >
                    <td className="font-medium text-slate-900">
                      {app.applicantName}
                      {app.mobile && (
                        <div className="text-[11px] font-mono font-normal text-slate-500">
                          {app.mobile}
                        </div>
                      )}
                    </td>
                    <td className="text-slate-700">
                      {app.loanType}
                      {app.lenderName ? ` · ${app.lenderName}` : ""}
                    </td>
                    <td className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatINR(app.sanctionedAmount || app.requestedAmount)}
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${getStageColorClasses(
                          app.stage
                        )}`}
                      >
                        {app.stage}
                      </span>
                    </td>
                    <td className="text-right text-slate-400 no-print">
                      <ChevronRight className="w-4 h-4 inline-block" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Application Details Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px] no-print"
          onClick={() => setSelectedApp(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedApp.applicantName} application details`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-lg font-bold text-slate-900">
                    <User className="w-4 h-4 text-[#20519a] shrink-0" />
                    {selectedApp.applicantName}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getStageColorClasses(
                      selectedApp.stage
                    )}`}
                  >
                    {selectedApp.stage}
                  </span>
                </div>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{selectedApp.loanType}</span>
                  {selectedApp.lenderName && (
                    <span>· {selectedApp.lenderName}</span>
                  )}
                  {selectedApp.applicationDate && (
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3" />
                      {selectedApp.applicationDate}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Contact Row */}
            {selectedApp.mobile && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Applicant Mobile
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                    {formatWhatsAppPhoneDisplay(selectedApp.mobile) ||
                      selectedApp.mobile}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={sanitizeTelHref(selectedApp.mobile)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#20519a]" />
                    Call
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      selectedApp.mobile,
                      `Hello ${selectedApp.applicantName}, here is an update regarding your ${selectedApp.loanType} application${
                        selectedApp.lenderName
                          ? ` with ${selectedApp.lenderName}`
                          : ""
                      }. Current stage: ${selectedApp.stage}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            )}

            {/* Key Loan Amounts & Terms */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="text-[11px] text-slate-500">Requested Amount</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                  {selectedApp.requestedAmount > 0
                    ? formatINR(selectedApp.requestedAmount)
                    : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="text-[11px] text-slate-500">Sanctioned Amount</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
                  {selectedApp.sanctionedAmount > 0
                    ? formatINR(selectedApp.sanctionedAmount)
                    : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-500">Est. Monthly EMI</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-[#20519a]">
                  {selectedEmi && selectedEmi.emi > 0
                    ? formatINR(selectedEmi.emi)
                    : "—"}
                </div>
              </div>
            </div>

            {/* Full Applicant & Loan Details Grid */}
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Interest Rate</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.interestRate > 0
                      ? `${selectedApp.interestRate}% p.a.`
                      : "—"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Tenure</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatTenureLabel(selectedApp.tenureMonths)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">CIBIL Score</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.cibilScore > 0 ? selectedApp.cibilScore : "—"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Monthly Income</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.monthlyIncome > 0
                      ? formatINR(selectedApp.monthlyIncome)
                      : "—"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">PAN</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.pan || "—"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Constitution</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {selectedApp.constitution || "—"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Lead Source</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {selectedApp.leadSource || "—"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Checklist Items</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.checklist.length} checked
                  </span>
                </div>
              </div>
            </div>

            {/* Checked Documents */}
            {selectedApp.checklist.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Documents Completed ({selectedApp.checklist.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedApp.checklist.map((item) => (
                    <span
                      key={item}
                      className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            {selectedApp.notes && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Notes</span>
                </div>
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedApp.notes}
                </p>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-lg bg-[#20519a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
