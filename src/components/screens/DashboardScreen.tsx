import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  FolderOpen,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Star,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { calculateEMI, formatINR } from "../../lib/loan-math";
import {
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
} from "../../lib/whatsapp-share";
import type {
  ApplicationStage,
  BankRmContact,
  CashflowEntry,
  Lender,
  LoanApplication,
  NavTabId,
} from "../../types/loandesk";

interface DashboardScreenProps {
  applications: LoanApplication[];
  lenders?: Lender[];
  bankRms?: BankRmContact[];
  cashflows?: CashflowEntry[];
  onNavigate?: (tab: NavTabId) => void;
}

const STAGE_ORDER: ApplicationStage[] = [
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
  "Sanctioned",
  "Disbursed",
  "Declined",
];

const STAGE_BAR_COLORS: Record<ApplicationStage, string> = {
  Lead: "bg-slate-400",
  Intake: "bg-indigo-500",
  "Docs Pending": "bg-amber-500",
  "Logged In": "bg-[#20519a]",
  Sanctioned: "bg-teal-600",
  Disbursed: "bg-emerald-600",
  Declined: "bg-red-500",
};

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
  if (!Number.isFinite(months) || months <= 0) return "-";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${months} mo (${yrs} yr ${rem} mo)`;
  if (yrs > 0) return `${months} mo (${yrs} ${yrs === 1 ? "yr" : "yrs"})`;
  return `${months} mo`;
}

export function DashboardScreen({
  applications,
  lenders = [],
  bankRms = [],
  cashflows = [],
  onNavigate,
}: DashboardScreenProps) {
  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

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
    const docsPending = applications.filter(
      (a) => a.stage === "Docs Pending"
    ).length;
    const conversionPct = total > 0 ? Math.round((sanctioned / total) * 100) : 0;

    return { total, inProcess, sanctioned, docsPending, conversionPct };
  }, [applications]);

  const stageBreakdown = useMemo(() => {
    const counts: Record<ApplicationStage, number> = {
      Lead: 0,
      Intake: 0,
      "Docs Pending": 0,
      "Logged In": 0,
      Sanctioned: 0,
      Disbursed: 0,
      Declined: 0,
    };
    for (const app of applications) {
      if (app.stage in counts) {
        counts[app.stage] += 1;
      }
    }
    return STAGE_ORDER.map((stage) => ({
      stage,
      count: counts[stage],
      pct:
        applications.length > 0
          ? Math.round((counts[stage] / applications.length) * 100)
          : 0,
    }));
  }, [applications]);

  const productMix = useMemo(() => {
    const map = new Map<string, number>();
    for (const app of applications) {
      const key = app.loanType || "Other";
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([product, count]) => ({
        product,
        count,
        pct:
          applications.length > 0
            ? Math.round((count / applications.length) * 100)
            : 0,
      }));
  }, [applications]);

  const deskSnapshot = useMemo(() => {
    const activeLenders = lenders.filter((l) => l.active).length;
    let inflow = 0;
    let outflow = 0;
    for (const c of cashflows) {
      if (c.kind === "inflow") inflow += c.amount;
      else outflow += c.amount;
    }
    return {
      activeLenders,
      rmCount: bankRms.length,
      netCashflow: inflow - outflow,
    };
  }, [lenders, bankRms, cashflows]);

  const filteredRecent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications
      .filter((app) => {
        if (stageFilter !== "all" && app.stage !== stageFilter) return false;
        if (!q) return true;
        return (
          app.applicantName.toLowerCase().includes(q) ||
          app.loanType.toLowerCase().includes(q) ||
          (app.lenderName || "").toLowerCase().includes(q) ||
          (app.mobile || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 10);
  }, [applications, searchQuery, stageFilter]);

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

  const quickActions: Array<{
    tab: NavTabId;
    label: string;
    hint: string;
    icon: typeof Plus;
  }> = [
    {
      tab: "applications",
      label: "New Application",
      hint: "Log borrower & docs",
      icon: Plus,
    },
    {
      tab: "matching",
      label: "Match Lenders",
      hint: "Rank banks & Offer PDF",
      icon: Star,
    },
    {
      tab: "workflow",
      label: "Workflow Tracker",
      hint: "One-click stage moves",
      icon: Clock,
    },
    {
      tab: "bank-rms",
      label: "Bank RM Directory",
      hint: "Call or WhatsApp RMs",
      icon: PhoneCall,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Management Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live overview of your loan pipeline, lender network, and recent borrower files.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Print dashboard
        </button>
      </div>

      {/* 3 Core KPI Cards (Applied Amount removed) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 ld-card-interactive ld-stagger-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Total applications
            </p>
            <FolderOpen className="w-4 h-4 text-[#20519a]" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {stats.total > 0 ? stats.total : "-"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {stats.total > 0
              ? `${productMix.length} active loan product${productMix.length === 1 ? "" : "s"}`
              : "No files logged yet"}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 ld-card-interactive ld-stagger-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">In process</p>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {stats.inProcess > 0 ? stats.inProcess : "-"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {stats.docsPending > 0
              ? `${stats.docsPending} pending documentation`
              : "Lead through Logged In stages"}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 ld-card-interactive ld-stagger-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Sanctioned (entered status)
            </p>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {stats.sanctioned > 0 ? stats.sanctioned : "-"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {stats.total > 0
              ? `${stats.conversionPct}% approval rate`
              : "Conversion ratio: -"}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      {onNavigate && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print ld-stagger-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.tab}
                type="button"
                onClick={() => onNavigate(action.tab)}
                className="group bg-white border border-slate-200 rounded-xl px-4 py-3.5 text-left flex items-center justify-between gap-3 ld-card-interactive cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#eef4ff] text-[#20519a] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#183f7e] group-hover:text-white">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {action.label}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {action.hint}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#20519a] group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {/* Live Pipeline & Product Mix Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 ld-stagger-4">
        {/* Stage Breakdown */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pipeline Stage Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Live breakdown across all active and closed stages
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("workflow")}
                className="text-xs font-semibold text-[#20519a] hover:underline whitespace-nowrap shrink-0 cursor-pointer no-print"
              >
                Open tracker
              </button>
            )}
          </div>

          {/* Stacked Proportion Bar */}
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {stats.total > 0 &&
              stageBreakdown
                .filter((s) => s.count > 0)
                .map((s) => (
                  <div
                    key={s.stage}
                    style={{ width: `${(s.count / stats.total) * 100}%` }}
                    className={`h-full ld-bar-fill ${STAGE_BAR_COLORS[s.stage]}`}
                    title={`${s.stage}: ${s.count}`}
                  />
                ))}
          </div>

          {/* Stage Rows */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 pt-1">
            {stageBreakdown.map((s) => (
              <button
                key={s.stage}
                type="button"
                onClick={() => onNavigate?.("workflow")}
                className="text-left rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 truncate">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${STAGE_BAR_COLORS[s.stage]}`}
                  />
                  <span className="truncate">{s.stage}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                    {s.count > 0 ? s.count : "-"}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {stats.total > 0 && s.count > 0 ? `${s.pct}%` : "-"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Product Mix & Network Snapshot */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Top Loan Products
              </h2>
              <span className="text-[11px] text-slate-500">
                By application count
              </span>
            </div>

            {productMix.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Add applications to see your product mix breakdown.
              </p>
            ) : (
              <div className="space-y-2.5">
                {productMix.map((item) => (
                  <div key={item.product} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700 truncate">
                        {item.product}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold whitespace-nowrap">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(item.pct, 4)}%` }}
                        className="h-full rounded-full bg-[#20519a] ld-bar-fill"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate?.("lenders")}
              className="text-left group cursor-pointer"
            >
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Building2 className="w-3 h-3" />
                <span>Lenders</span>
              </div>
              <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900 group-hover:text-[#20519a]">
                {deskSnapshot.activeLenders > 0
                  ? deskSnapshot.activeLenders
                  : "-"}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("bank-rms")}
              className="text-left group cursor-pointer"
            >
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <PhoneCall className="w-3 h-3" />
                <span>Bank RMs</span>
              </div>
              <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900 group-hover:text-[#20519a]">
                {deskSnapshot.rmCount > 0 ? deskSnapshot.rmCount : "-"}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("appraisal")}
              className="text-left group cursor-pointer"
            >
              <div className="text-[11px] text-slate-500">Net Cashflow</div>
              <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900 group-hover:text-[#20519a] truncate">
                {deskSnapshot.netCashflow < 0
                  ? `-${formatINR(Math.abs(deskSnapshot.netCashflow))}`
                  : formatINR(deskSnapshot.netCashflow)}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Recent applications
            </h2>
            {applications.length > 0 && (
              <p className="text-xs text-slate-500">
                Click any row or loan stage to view full applicant details
              </p>
            )}
          </div>

          {applications.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search applicant..."
                  className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none w-44"
                />
              </div>
              <select
                aria-label="Filter recent applications by stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
              >
                <option value="all">All stages</option>
                {STAGE_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="ld-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Product</th>
                <th className="num">Amount</th>
                <th>Loan Stage</th>
                <th className="w-8 no-print" />
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-sm text-slate-500 py-8 text-center">
                    <div className="space-y-2">
                      <p>No applications added yet.</p>
                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() => onNavigate("applications")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add first application</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : filteredRecent.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-sm text-slate-500 py-6 text-center">
                    No applications match your current filter.
                  </td>
                </tr>
              ) : (
                filteredRecent.map((app) => (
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
                    <td className="num font-medium text-slate-900 whitespace-nowrap">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px] no-print ld-modal-backdrop"
          onClick={() => setSelectedApp(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedApp.applicantName} application details`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5 ld-modal-panel"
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
                    : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="text-[11px] text-slate-500">Sanctioned Amount</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
                  {selectedApp.sanctionedAmount > 0
                    ? formatINR(selectedApp.sanctionedAmount)
                    : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-500">Est. Monthly EMI</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-[#20519a]">
                  {selectedEmi && selectedEmi.emi > 0
                    ? formatINR(selectedEmi.emi)
                    : "-"}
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
                      : "-"}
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
                    {selectedApp.cibilScore > 0 ? selectedApp.cibilScore : "-"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Monthly Income</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.monthlyIncome > 0
                      ? formatINR(selectedApp.monthlyIncome)
                      : "-"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">PAN</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.pan || "-"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Constitution</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {selectedApp.constitution || "-"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Lead Source</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {selectedApp.leadSource || "-"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Checklist Items</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedApp.checklist.length > 0
                      ? `${selectedApp.checklist.length} checked`
                      : "-"}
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
