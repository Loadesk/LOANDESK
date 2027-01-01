import { useEffect, useMemo, useState, type DragEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  GripVertical,
  LayoutGrid,
  List,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";
import { WhatsAppShareModal } from "../WhatsAppShareModal";
import {
  amountWords,
  calculateEMI,
  exportToCSV,
  formatINR,
} from "../../lib/loan-math";
import { toMillis } from "../../lib/subscription-data";
import { formatWhatsAppPhoneDisplay } from "../../lib/whatsapp-share";
import type { ApplicationStage, LoanApplication } from "../../types/loandesk";

const PIPELINE_STAGES: ApplicationStage[] = [
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
  "Sanctioned",
  "Disbursed",
];

const ALL_STAGES: ApplicationStage[] = [...PIPELINE_STAGES, "Declined"];

const NEXT_STAGE_MAP: Partial<Record<ApplicationStage, ApplicationStage>> = {
  Lead: "Intake",
  Intake: "Docs Pending",
  "Docs Pending": "Logged In",
  "Logged In": "Sanctioned",
  Sanctioned: "Disbursed",
};

const PREV_STAGE_MAP: Partial<Record<ApplicationStage, ApplicationStage>> = {
  Intake: "Lead",
  "Docs Pending": "Intake",
  "Logged In": "Docs Pending",
  Sanctioned: "Logged In",
  Disbursed: "Sanctioned",
};

const ACTIVE_PIPELINE_STAGES = new Set<ApplicationStage>([
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
]);

const FOLLOW_UP_STAGES = new Set<ApplicationStage>([
  "Lead",
  "Intake",
  "Docs Pending",
  "Logged In",
  "Sanctioned",
]);

const FOLLOW_UP_THRESHOLD_DAYS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

interface StageVisual {
  barBg: string;
  headerBorder: string;
  text: string;
  countText: string;
  softBg: string;
  border: string;
  tileBg: string;
  tileBorder: string;
  tileHover: string;
}

const STAGE_STYLES: Record<ApplicationStage, StageVisual> = {
  Lead: {
    barBg: "bg-slate-400",
    headerBorder: "border-t-slate-400",
    text: "text-slate-700",
    countText: "text-slate-900",
    softBg: "bg-slate-100",
    border: "border-slate-200",
    tileBg: "bg-slate-50",
    tileBorder: "border-slate-200",
    tileHover: "hover:border-slate-300",
  },
  Intake: {
    barBg: "bg-indigo-500",
    headerBorder: "border-t-indigo-500",
    text: "text-indigo-700",
    countText: "text-indigo-700",
    softBg: "bg-indigo-50",
    border: "border-indigo-200",
    tileBg: "bg-indigo-50/70",
    tileBorder: "border-indigo-200",
    tileHover: "hover:border-indigo-300",
  },
  "Docs Pending": {
    barBg: "bg-amber-500",
    headerBorder: "border-t-amber-500",
    text: "text-amber-700",
    countText: "text-amber-700",
    softBg: "bg-amber-50",
    border: "border-amber-200",
    tileBg: "bg-amber-50",
    tileBorder: "border-amber-200",
    tileHover: "hover:border-amber-300",
  },
  "Logged In": {
    barBg: "bg-[#20519a]",
    headerBorder: "border-t-[#20519a]",
    text: "text-[#20519a]",
    countText: "text-[#183f7e]",
    softBg: "bg-blue-50",
    border: "border-blue-200",
    tileBg: "bg-blue-50/80",
    tileBorder: "border-blue-200",
    tileHover: "hover:border-blue-300",
  },
  Sanctioned: {
    barBg: "bg-[#183f7e]",
    headerBorder: "border-t-[#183f7e]",
    text: "text-[#183f7e]",
    countText: "text-[#183f7e]",
    softBg: "bg-blue-50",
    border: "border-blue-200",
    tileBg: "bg-blue-50/90",
    tileBorder: "border-blue-200",
    tileHover: "hover:border-[#183f7e]/50",
  },
  Disbursed: {
    barBg: "bg-emerald-600",
    headerBorder: "border-t-emerald-600",
    text: "text-emerald-700",
    countText: "text-emerald-700",
    softBg: "bg-emerald-50",
    border: "border-emerald-200",
    tileBg: "bg-emerald-50",
    tileBorder: "border-emerald-200",
    tileHover: "hover:border-emerald-300",
  },
  Declined: {
    barBg: "bg-red-500",
    headerBorder: "border-t-red-500",
    text: "text-red-700",
    countText: "text-red-700",
    softBg: "bg-red-50",
    border: "border-red-200",
    tileBg: "bg-red-50",
    tileBorder: "border-red-200",
    tileHover: "hover:border-red-300",
  },
};

type ViewMode = "board" | "queue";
type AttentionFilter =
  | "all"
  | "active"
  | "followup"
  | "unassigned"
  | "no_docs";
type SortField = "aging" | "amount" | "applicant";

interface EnrichedApp {
  app: LoanApplication;
  value: number;
  daysSinceUpdate: number | null;
  lastUpdatedMs: number;
  needsFollowUp: boolean;
  locked: boolean;
}

function getEffectiveValue(app: LoanApplication): number {
  return app.sanctionedAmount > 0 ? app.sanctionedAmount : app.requestedAmount;
}

function getLastActivityMs(app: LoanApplication): number {
  const updatedMs = toMillis(app.updatedAt);
  if (updatedMs > 0) return updatedMs;
  const appDateMs = app.applicationDate ? toMillis(app.applicationDate) : 0;
  if (appDateMs > 0) return appDateMs;
  return toMillis(app.createdAt);
}

function formatAgeLabel(days: number | null, isClosed: boolean): string {
  if (days === null) return "Date unset";
  if (isClosed) return days === 0 ? "Updated today" : `${days}d ago`;
  if (days === 0) return "Today";
  if (days === 1) return "1d in queue";
  return `${days}d in queue`;
}

function formatTenureLabel(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "—";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${months} mo (${yrs}y ${rem}m)`;
  if (yrs > 0) return `${months} mo (${yrs} ${yrs === 1 ? "yr" : "yrs"})`;
  return `${months} mo`;
}

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function formatCompactINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "-";
  const words = amountWords(amount);
  return words ? `₹${words}` : formatINR(amount);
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
  const [viewMode, setViewMode] = useState<ViewMode>("queue");
  const [searchQuery, setSearchQuery] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [lenderFilter, setLenderFilter] = useState("all");
  const [attentionFilter, setAttentionFilter] =
    useState<AttentionFilter>("all");
  const [focusedStage, setFocusedStage] = useState<ApplicationStage | null>(
    null
  );
  const [sortField, setSortField] = useState<SortField>("aging");

  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ApplicationStage | null>(
    null
  );

  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [shareApp, setShareApp] = useState<LoanApplication | null>(null);

  const nowMs = Date.now();

  const enrichedApps = useMemo<EnrichedApp[]>(() => {
    return applications.map((app) => {
      const value = getEffectiveValue(app);
      const lastUpdatedMs = getLastActivityMs(app);
      const daysSinceUpdate =
        lastUpdatedMs > 0
          ? Math.max(0, Math.floor((nowMs - lastUpdatedMs) / DAY_MS))
          : null;
      const needsFollowUp =
        FOLLOW_UP_STAGES.has(app.stage) &&
        daysSinceUpdate !== null &&
        daysSinceUpdate >= FOLLOW_UP_THRESHOLD_DAYS;
      const locked = app.stage === "Disbursed" && !isOwner;
      return {
        app,
        value,
        daysSinceUpdate,
        lastUpdatedMs,
        needsFollowUp,
        locked,
      };
    });
  }, [applications, isOwner, nowMs]);

  const selectedEnriched = useMemo(
    () =>
      selectedAppId
        ? enrichedApps.find((item) => item.app.id === selectedAppId) ?? null
        : null,
    [enrichedApps, selectedAppId]
  );

  useEffect(() => {
    if (!selectedEnriched) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedAppId(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedEnriched]);

  const productOptions = useMemo(
    () =>
      Array.from(
        new Set(applications.map((a) => a.loanType).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [applications]
  );

  const lenderOptions = useMemo(
    () =>
      Array.from(
        new Set(applications.map((a) => a.lenderName.trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [applications]
  );

  const hasUnassignedLenders = useMemo(
    () => applications.some((a) => !a.lenderName.trim()),
    [applications]
  );

  // Portfolio-level velocity metrics (independent of stage focus)
  const metrics = useMemo(() => {
    let convertedCount = 0;
    let followUpCount = 0;

    for (const item of enrichedApps) {
      const st = item.app.stage;
      if (st === "Sanctioned" || st === "Disbursed") {
        convertedCount += 1;
      }
      if (item.needsFollowUp) {
        followUpCount += 1;
      }
    }

    const totalCount = enrichedApps.length;
    const conversionRate =
      totalCount > 0 ? Math.round((convertedCount / totalCount) * 100) : null;

    return {
      totalCount,
      convertedCount,
      conversionRate,
      followUpCount,
    };
  }, [enrichedApps]);

  // Base filtered list (before focusedStage) so stage funnel counts reflect active filters
  const baseFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedApps.filter((item) => {
      const { app, needsFollowUp } = item;
      if (productFilter !== "all" && app.loanType !== productFilter) {
        return false;
      }
      if (lenderFilter === "__unassigned__") {
        if (app.lenderName.trim()) return false;
      } else if (
        lenderFilter !== "all" &&
        app.lenderName.trim() !== lenderFilter
      ) {
        return false;
      }
      if (attentionFilter === "active" && !ACTIVE_PIPELINE_STAGES.has(app.stage)) {
        return false;
      }
      if (attentionFilter === "followup" && !needsFollowUp) {
        return false;
      }
      if (attentionFilter === "unassigned" && app.lenderName.trim()) {
        return false;
      }
      if (attentionFilter === "no_docs" && app.checklist.length > 0) {
        return false;
      }
      if (q) {
        const haystack = [
          app.applicantName,
          app.mobile,
          app.loanType,
          app.lenderName,
          app.leadSource,
          app.stage,
          app.pan,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    enrichedApps,
    searchQuery,
    productFilter,
    lenderFilter,
    attentionFilter,
  ]);

  const stageStats = useMemo(() => {
    const map = new Map<
      ApplicationStage,
      { stage: ApplicationStage; count: number; totalValue: number; items: EnrichedApp[] }
    >();
    for (const s of ALL_STAGES) {
      map.set(s, { stage: s, count: 0, totalValue: 0, items: [] });
    }
    for (const item of baseFiltered) {
      const entry = map.get(item.app.stage);
      if (entry) {
        entry.count += 1;
        entry.totalValue += item.value;
        entry.items.push(item);
      }
    }
    return ALL_STAGES.map((s) => map.get(s)!);
  }, [baseFiltered]);

  const visibleApps = useMemo(() => {
    const list = focusedStage
      ? baseFiltered.filter((item) => item.app.stage === focusedStage)
      : baseFiltered;

    return [...list].sort((a, b) => {
      if (sortField === "amount") {
        return b.value - a.value;
      }
      if (sortField === "applicant") {
        return a.app.applicantName.localeCompare(b.app.applicantName);
      }
      // Default: attention / aging priority (active follow-up first, then oldest in stage)
      const aClosed = a.app.stage === "Disbursed" || a.app.stage === "Declined";
      const bClosed = b.app.stage === "Disbursed" || b.app.stage === "Declined";
      if (a.needsFollowUp !== b.needsFollowUp) {
        return a.needsFollowUp ? -1 : 1;
      }
      if (aClosed !== bClosed) {
        return aClosed ? 1 : -1;
      }
      return (b.daysSinceUpdate ?? -1) - (a.daysSinceUpdate ?? -1);
    });
  }, [baseFiltered, focusedStage, sortField]);

  const visibleBoardStages = focusedStage ? [focusedStage] : ALL_STAGES;

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    productFilter !== "all" ||
    lenderFilter !== "all" ||
    attentionFilter !== "all" ||
    focusedStage !== null;

  const clearAllFilters = () => {
    setSearchQuery("");
    setProductFilter("all");
    setLenderFilter("all");
    setAttentionFilter("all");
    setFocusedStage(null);
  };

  const handleMoveStage = async (
    item: EnrichedApp,
    nextStage: ApplicationStage
  ) => {
    if (item.app.stage === nextStage) return;
    if (item.locked) {
      setActionError(
        "Disbursed applications are locked. Only the workspace owner can change their stage."
      );
      return;
    }
    setActionError(null);
    setBusyIds((prev) => {
      const next = new Set(prev);
      next.add(item.app.id);
      return next;
    });
    try {
      await onChangeStage(item.app, nextStage);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not update the application stage. Please try again.";
      setActionError(msg);
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(item.app.id);
        return next;
      });
    }
  };

  const handleDragStart = (
    e: DragEvent<HTMLDivElement>,
    item: EnrichedApp
  ) => {
    if (item.locked) {
      e.preventDefault();
      return;
    }
    setDraggedAppId(item.app.id);
    e.dataTransfer.setData("text/plain", item.app.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedAppId(null);
    setDragOverStage(null);
  };

  const handleColumnDragOver = (
    e: DragEvent<HTMLDivElement>,
    stage: ApplicationStage
  ) => {
    if (!draggedAppId) return;
    const draggedItem = enrichedApps.find((x) => x.app.id === draggedAppId);
    if (!draggedItem || draggedItem.app.stage === stage) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleColumnDrop = async (
    e: DragEvent<HTMLDivElement>,
    targetStage: ApplicationStage
  ) => {
    e.preventDefault();
    const id = draggedAppId || e.dataTransfer.getData("text/plain");
    setDraggedAppId(null);
    setDragOverStage(null);
    if (!id) return;
    const item = enrichedApps.find((x) => x.app.id === id);
    if (!item || item.app.stage === targetStage) return;
    await handleMoveStage(item, targetStage);
  };

  const handleExportCsv = () => {
    exportToCSV(
      `workflow-pipeline-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Applicant",
        "Mobile",
        "Product",
        "Lender",
        "Stage",
        "Days Since Update",
        "Needs Follow-Up",
        "Requested Amount (INR)",
        "Sanctioned Amount (INR)",
        "Interest Rate (%)",
        "Tenure (Months)",
        "CIBIL",
        "Checklist Count",
        "Lead Source",
        "Application Date",
      ],
      visibleApps.map(({ app, daysSinceUpdate, needsFollowUp }) => [
        app.applicantName,
        app.mobile,
        app.loanType,
        app.lenderName || "Unassigned",
        app.stage,
        daysSinceUpdate ?? "",
        needsFollowUp ? "Yes" : "No",
        app.requestedAmount,
        app.sanctionedAmount,
        app.interestRate,
        app.tenureMonths,
        app.cibilScore || "",
        app.checklist.length,
        app.leadSource || "",
        app.applicationDate || "",
      ])
    );
  };

  const selectedEmi = useMemo(() => {
    if (!selectedEnriched) return null;
    const { app, value } = selectedEnriched;
    if (value <= 0 || app.tenureMonths <= 0) return null;
    return calculateEMI(value, Math.max(0, app.interestRate), app.tenureMonths);
  }, [selectedEnriched]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Workflow Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Move every loan file cleanly from Lead through Disbursed with live
            WhatsApp updates.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleApps.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0"
            role="tablist"
            aria-label="Workflow view mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "board"}
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === "board"
                  ? "bg-white text-[#20519a] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "queue"}
              onClick={() => setViewMode("queue")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === "queue"
                  ? "bg-white text-[#20519a] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Queue</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline error notice */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="text-red-600 hover:text-red-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 7 Large Interactive Stage Counter Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {stageStats.map((st) => {
          const active = focusedStage === st.stage;
          const style = STAGE_STYLES[st.stage];
          return (
            <button
              key={st.stage}
              type="button"
              onClick={() =>
                setFocusedStage((prev) =>
                  prev === st.stage ? null : st.stage
                )
              }
              aria-pressed={active}
              className={`rounded-xl border px-3 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                active
                  ? "bg-[#183f7e] border-[#183f7e] text-white shadow-sm"
                  : `${style.tileBg} ${style.tileBorder} ${style.tileHover}`
              }`}
            >
              <div
                className={`text-3xl leading-none font-bold font-mono tabular-nums ${
                  active ? "text-white" : style.countText
                }`}
              >
                {st.count > 0 ? st.count : "-"}
              </div>
              <div
                className={`mt-2 text-xs font-semibold truncate ${
                  active ? "text-white/95" : style.text
                }`}
              >
                {st.stage}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar (compact below tiles in board mode; below table in queue mode) */}
      {viewMode === "board" && (
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search applicant, mobile, lender, source..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <select
            aria-label="Filter by loan product"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All products</option>
            {productOptions.map((prod) => (
              <option key={prod} value={prod}>
                {prod}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by lender"
            value={lenderFilter}
            onChange={(e) => setLenderFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All lenders</option>
            {hasUnassignedLenders && (
              <option value="__unassigned__">Unassigned lender</option>
            )}
            {lenderOptions.map((lender) => (
              <option key={lender} value={lender}>
                {lender}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by attention status"
            value={attentionFilter}
            onChange={(e) =>
              setAttentionFilter(e.target.value as AttentionFilter)
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All files</option>
            <option value="active">Active pipeline only</option>
            <option value="followup">
              Follow-up ({FOLLOW_UP_THRESHOLD_DAYS}+ days)
            </option>
            <option value="unassigned">Missing lender</option>
            <option value="no_docs">Checklist pending</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {/* Main Content Area: Empty State / Board View / Queue View */}
      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            No loan files in your pipeline yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add applications from the Applications tab to track stage progress,
            drag files between stages, monitor follow-ups, and share updates on
            WhatsApp.
          </p>
        </div>
      ) : visibleApps.length === 0 && viewMode === "queue" ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            No applications match these filters
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search or switching back to all pipeline stages.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : viewMode === "board" ? (
        /* Horizontal Kanban Board with Drag-and-Drop */
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div
            className={`flex gap-3.5 ${
              focusedStage ? "max-w-3xl" : "min-w-max"
            }`}
          >
            {visibleBoardStages.map((stage) => {
              const stat = stageStats.find((s) => s.stage === stage)!;
              const style = STAGE_STYLES[stage];
              const isDropTarget = dragOverStage === stage;
              const colItems = [...stat.items].sort((a, b) => {
                if (a.needsFollowUp !== b.needsFollowUp) {
                  return a.needsFollowUp ? -1 : 1;
                }
                return (b.daysSinceUpdate ?? -1) - (a.daysSinceUpdate ?? -1);
              });

              return (
                <div
                  key={stage}
                  onDragOver={(e) => handleColumnDragOver(e, stage)}
                  onDragLeave={(e) => {
                    if (
                      dragOverStage === stage &&
                      !e.currentTarget.contains(e.relatedTarget as Node | null)
                    ) {
                      setDragOverStage(null);
                    }
                  }}
                  onDrop={(e) => handleColumnDrop(e, stage)}
                  className={`flex flex-col rounded-xl border border-t-2 ${
                    style.headerBorder
                  } transition-colors ${
                    focusedStage ? "w-full" : "w-[292px] shrink-0"
                  } ${
                    isDropTarget
                      ? "bg-[#eef4ff]/70 border-[#20519a] border-dashed"
                      : "bg-slate-100/75 border-slate-200"
                  }`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200/80">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className={`text-xs font-bold ${style.text}`}>
                          {stage}
                        </h2>
                        <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-500">
                          {colItems.length > 0 ? colItems.length : "-"}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-700 shrink-0">
                      {formatCompactINR(stat.totalValue)}
                    </span>
                  </div>

                  {/* Column Cards */}
                  <div className="p-2.5 space-y-2.5 flex-1 min-h-[160px]">
                    {colItems.length === 0 ? (
                      <div className="h-full min-h-[120px] flex items-center justify-center rounded-lg border border-dashed border-slate-300/80 px-3 text-center">
                        <p className="text-[11px] text-slate-400">
                          {isDropTarget
                            ? `Drop to move to ${stage}`
                            : hasActiveFilters
                              ? "No matching cases"
                              : `Drag a file into ${stage}`}
                        </p>
                      </div>
                    ) : (
                      colItems.map((item) => {
                        const { app, value, daysSinceUpdate, needsFollowUp, locked } =
                          item;
                        const prevStage = PREV_STAGE_MAP[app.stage];
                        const nextStage = NEXT_STAGE_MAP[app.stage];
                        const isBusy = busyIds.has(app.id);
                        const isDragging = draggedAppId === app.id;
                        const isClosed =
                          app.stage === "Disbursed" || app.stage === "Declined";
                        const telHref = sanitizeTelHref(app.mobile);

                        return (
                          <div
                            key={app.id}
                            draggable={!locked && !isBusy}
                            onDragStart={(e) => handleDragStart(e, item)}
                            onDragEnd={handleDragEnd}
                            className={`bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 transition-opacity ${
                              isDragging ? "opacity-45" : "opacity-100"
                            } ${locked ? "" : "hover:border-slate-300"}`}
                          >
                            {/* Title & Amount Row */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-1.5 min-w-0">
                                {!locked && (
                                  <GripVertical
                                    className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5 cursor-grab active:cursor-grabbing"
                                    aria-hidden="true"
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedAppId(app.id)}
                                  className="text-left text-xs font-bold text-slate-900 hover:text-[#20519a] transition-colors truncate cursor-pointer"
                                >
                                  {app.applicantName}
                                </button>
                              </div>
                              <div className="text-xs font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap shrink-0">
                                {formatINR(value)}
                              </div>
                            </div>

                            {/* Metadata line (unboxed, zero pills) */}
                            <div className="text-[11px] text-slate-500 leading-snug space-y-1">
                              <div className="truncate">
                                <span>{app.loanType}</span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span
                                  className={
                                    app.lenderName.trim()
                                      ? "text-slate-600"
                                      : "text-amber-700 font-medium"
                                  }
                                >
                                  {app.lenderName.trim() || "No lender"}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span
                                  className={`font-mono tabular-nums ${
                                    needsFollowUp
                                      ? "text-amber-700 font-semibold"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {needsFollowUp
                                    ? `Follow up · ${daysSinceUpdate}d`
                                    : formatAgeLabel(daysSinceUpdate, isClosed)}
                                </span>
                                <span className="text-slate-300">·</span>
                                <span className="text-slate-500">
                                  {app.checklist.length > 0
                                    ? `${app.checklist.length} docs`
                                    : "Docs pending"}
                                </span>
                                {locked && (
                                  <>
                                    <span className="text-slate-300">·</span>
                                    <span className="inline-flex items-center gap-0.5 text-slate-500 font-medium">
                                      <Lock className="w-2.5 h-2.5" />
                                      Locked
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Stage Controls */}
                            <div className="space-y-1.5">
                              {!locked && (prevStage || nextStage) && (
                                <div className="flex items-center gap-1.5">
                                  {prevStage && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      title={`Move back to ${prevStage}`}
                                      aria-label={`Move ${app.applicantName} back to ${prevStage}`}
                                      onClick={() =>
                                        handleMoveStage(item, prevStage)
                                      }
                                      className="flex-1 min-w-0 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                                    >
                                      <ArrowLeft className="w-3 h-3 shrink-0" />
                                      <span className="truncate">
                                        {prevStage}
                                      </span>
                                    </button>
                                  )}
                                  {nextStage && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      title={`Advance to ${nextStage}`}
                                      aria-label={`Move ${app.applicantName} forward to ${nextStage}`}
                                      onClick={() =>
                                        handleMoveStage(item, nextStage)
                                      }
                                      className="flex-1 min-w-0 inline-flex items-center justify-center gap-1 rounded-md bg-[#eef4ff] border border-[#d6e4ff] px-2 py-1 text-[11px] font-semibold text-[#20519a] hover:bg-[#e0ecff] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                                    >
                                      {isBusy ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <>
                                          <span className="truncate">
                                            {nextStage}
                                          </span>
                                          <ArrowRight className="w-3 h-3 shrink-0" />
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              )}
                              <select
                                aria-label={`Move ${app.applicantName} to stage`}
                                disabled={locked || isBusy}
                                value={app.stage}
                                onChange={(e) =>
                                  handleMoveStage(
                                    item,
                                    e.target.value as ApplicationStage
                                  )
                                }
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 disabled:opacity-60"
                              >
                                {ALL_STAGES.map((s) => (
                                  <option key={s} value={s}>
                                    Move to: {s}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Quick Action Footer */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-2.5">
                                {telHref ? (
                                  <a
                                    href={telHref}
                                    className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#20519a] whitespace-nowrap"
                                  >
                                    <Phone className="w-3 h-3" />
                                    <span>Call</span>
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-slate-300">
                                    <Phone className="w-3 h-3" />
                                    <span>No phone</span>
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setShareApp(app)}
                                  className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedAppId(app.id)}
                                className="inline-flex items-center gap-0.5 font-semibold text-slate-600 hover:text-[#20519a] whitespace-nowrap cursor-pointer"
                              >
                                <span>Details</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Queue Table View matching reference screenshot */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm font-bold text-slate-900">
                Active Pipeline Files · One-Click Stage Updates
              </h2>
              {focusedStage && (
                <button
                  type="button"
                  onClick={() => setFocusedStage(null)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#c7dbfc] bg-[#eef4ff] px-2 py-0.5 text-[11px] font-semibold text-[#183f7e] hover:bg-[#dfeaff] cursor-pointer"
                >
                  <span>{focusedStage}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Change stage dropdown to update status instantly across Dashboard
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Loan Product &amp; Bank</th>
                  <th className="num">Amount</th>
                  <th>Current Stage</th>
                  <th>Move Stage</th>
                  <th className="text-right no-print">Notify</th>
                </tr>
              </thead>
              <tbody>
                {visibleApps.map((item) => {
                  const {
                    app,
                    value,
                    daysSinceUpdate,
                    needsFollowUp,
                    locked,
                  } = item;
                  const prevStage = PREV_STAGE_MAP[app.stage];
                  const nextStage = NEXT_STAGE_MAP[app.stage];
                  const isBusy = busyIds.has(app.id);
                  const style = STAGE_STYLES[app.stage];

                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedAppId(app.id)}
                      className="cursor-pointer"
                    >
                      <td>
                        <div className="font-semibold text-slate-900">
                          {app.applicantName}
                        </div>
                        {needsFollowUp && (
                          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-amber-700 font-medium">
                            Follow up · {daysSinceUpdate}d
                          </div>
                        )}
                      </td>

                      <td className="text-slate-700 whitespace-nowrap">
                        <span>{app.loanType}</span>
                        <span className="mx-1.5 text-slate-400">·</span>
                        <span
                          className={
                            app.lenderName.trim()
                              ? "text-slate-700"
                              : "text-amber-700 font-medium"
                          }
                        >
                          {app.lenderName.trim() || "Unassigned"}
                        </span>
                      </td>

                      <td className="num font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(value)}
                      </td>

                      <td className="whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${style.softBg} ${style.border} ${style.text}`}
                        >
                          {app.stage}
                        </span>
                      </td>

                      <td
                        className="whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {locked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!prevStage || isBusy}
                              title={
                                prevStage
                                  ? `Move back to ${prevStage}`
                                  : "Already at first stage"
                              }
                              aria-label={
                                prevStage
                                  ? `Move ${app.applicantName} back to ${prevStage}`
                                  : "No previous stage"
                              }
                              onClick={() =>
                                prevStage && handleMoveStage(item, prevStage)
                              }
                              className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#183f7e] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <select
                              aria-label={`Change stage for ${app.applicantName}`}
                              disabled={isBusy}
                              value={app.stage}
                              onChange={(e) =>
                                handleMoveStage(
                                  item,
                                  e.target.value as ApplicationStage
                                )
                              }
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:border-slate-300 focus:border-[#20519a] focus:outline-none disabled:opacity-60 cursor-pointer"
                            >
                              {ALL_STAGES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!nextStage || isBusy}
                              title={
                                nextStage
                                  ? `Advance to ${nextStage}`
                                  : "Already at final stage"
                              }
                              aria-label={
                                nextStage
                                  ? `Move ${app.applicantName} forward to ${nextStage}`
                                  : "No next stage"
                              }
                              onClick={() =>
                                nextStage && handleMoveStage(item, nextStage)
                              }
                              className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#183f7e] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#20519a]" />
                              ) : (
                                <ArrowRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </td>

                      <td
                        className="text-right whitespace-nowrap no-print"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setShareApp(app)}
                          className="inline-flex items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          WhatsApp
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar (in Queue mode, kept neatly below the main table) */}
      {viewMode === "queue" && applications.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5 no-print">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search applicant, mobile, lender, source..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
            />
          </div>

          <select
            aria-label="Filter by loan product"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All products</option>
            {productOptions.map((prod) => (
              <option key={prod} value={prod}>
                {prod}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by lender"
            value={lenderFilter}
            onChange={(e) => setLenderFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All lenders</option>
            {hasUnassignedLenders && (
              <option value="__unassigned__">Unassigned lender</option>
            )}
            {lenderOptions.map((lender) => (
              <option key={lender} value={lender}>
                {lender}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by attention status"
            value={attentionFilter}
            onChange={(e) =>
              setAttentionFilter(e.target.value as AttentionFilter)
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All files</option>
            <option value="active">Active pipeline only</option>
            <option value="followup">
              Follow-up ({FOLLOW_UP_THRESHOLD_DAYS}+ days)
            </option>
            <option value="unassigned">Missing lender</option>
            <option value="no_docs">Checklist pending</option>
          </select>

          <select
            aria-label="Sort queue"
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#20519a] focus:outline-none"
          >
            <option value="aging">Sort: Priority / Aging</option>
            <option value="amount">Sort: Highest amount</option>
            <option value="applicant">Sort: Applicant A–Z</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {/* Velocity Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <div className="text-xs text-slate-500">Conversion rate</div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#20519a]">
            {metrics.conversionRate !== null
              ? `${metrics.conversionRate}%`
              : "-"}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            {metrics.totalCount > 0
              ? `${metrics.convertedCount} of ${metrics.totalCount} approved`
              : "-"}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setAttentionFilter((prev) =>
              prev === "followup" ? "all" : "followup"
            )
          }
          className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
            attentionFilter === "followup"
              ? "bg-amber-50 border-amber-300"
              : "bg-white border-slate-200 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>Needs follow-up</span>
            <Clock
              className={`w-3.5 h-3.5 ${
                metrics.followUpCount > 0 ? "text-amber-600" : "text-slate-400"
              }`}
            />
          </div>
          <div
            className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
              metrics.followUpCount > 0 ? "text-amber-700" : "text-slate-900"
            }`}
          >
            {metrics.followUpCount > 0 ? metrics.followUpCount : "-"}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {attentionFilter === "followup"
              ? "Filter active · click to clear"
              : `No update in ${FOLLOW_UP_THRESHOLD_DAYS}+ days`}
          </div>
        </button>
      </div>

      {/* Case Details & Interactive Stage Stepper Modal */}
      {selectedEnriched && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px] no-print ld-modal-backdrop"
          onClick={() => setSelectedAppId(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedEnriched.app.applicantName} workflow details`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5 ld-modal-panel"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#20519a] shrink-0" />
                  <h2 className="text-lg font-bold text-slate-900 truncate">
                    {selectedEnriched.app.applicantName}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>{selectedEnriched.app.loanType}</span>
                  <span className="text-slate-300">·</span>
                  <span>
                    {selectedEnriched.app.lenderName.trim() ||
                      "Unassigned lender"}
                  </span>
                  {selectedEnriched.app.applicationDate && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="w-3 h-3" />
                        {selectedEnriched.app.applicationDate}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                aria-label="Close case details"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Stage Progression Stepper */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Stage progression
                </span>
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {selectedEnriched.locked
                    ? "Locked (Disbursed)"
                    : selectedEnriched.needsFollowUp
                      ? `Follow up · ${selectedEnriched.daysSinceUpdate}d since update`
                      : formatAgeLabel(
                          selectedEnriched.daysSinceUpdate,
                          selectedEnriched.app.stage === "Disbursed" ||
                            selectedEnriched.app.stage === "Declined"
                        )}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {PIPELINE_STAGES.map((stage, idx) => {
                  const currentIdx = PIPELINE_STAGES.indexOf(
                    selectedEnriched.app.stage
                  );
                  const isCurrent = selectedEnriched.app.stage === stage;
                  const isCompleted = currentIdx > idx;
                  const isBusy = busyIds.has(selectedEnriched.app.id);
                  return (
                    <button
                      key={stage}
                      type="button"
                      disabled={selectedEnriched.locked || isBusy}
                      onClick={() => handleMoveStage(selectedEnriched, stage)}
                      className={`rounded-lg border px-2 py-2 text-center transition-colors disabled:opacity-65 cursor-pointer ${
                        isCurrent
                          ? "bg-[#20519a] border-[#20519a] text-white"
                          : isCompleted
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:border-[#20519a] hover:text-[#20519a]"
                      }`}
                    >
                      <div className="text-[10px] font-mono tabular-nums opacity-75">
                        {idx + 1}
                      </div>
                      <div className="text-[11px] font-semibold leading-tight mt-0.5 truncate">
                        {stage}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {PREV_STAGE_MAP[selectedEnriched.app.stage] &&
                    !selectedEnriched.locked && (
                      <button
                        type="button"
                        disabled={busyIds.has(selectedEnriched.app.id)}
                        onClick={() =>
                          handleMoveStage(
                            selectedEnriched,
                            PREV_STAGE_MAP[selectedEnriched.app.stage]!
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>
                          Back to {PREV_STAGE_MAP[selectedEnriched.app.stage]}
                        </span>
                      </button>
                    )}

                  {NEXT_STAGE_MAP[selectedEnriched.app.stage] &&
                    !selectedEnriched.locked && (
                      <button
                        type="button"
                        disabled={busyIds.has(selectedEnriched.app.id)}
                        onClick={() =>
                          handleMoveStage(
                            selectedEnriched,
                            NEXT_STAGE_MAP[selectedEnriched.app.stage]!
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-[#eef4ff] border border-[#d6e4ff] px-2.5 py-1 text-xs font-semibold text-[#20519a] hover:bg-[#e0ecff] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <span>
                          Next: {NEXT_STAGE_MAP[selectedEnriched.app.stage]}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                  {busyIds.has(selectedEnriched.app.id) && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#20519a] font-medium">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Saving stage...
                    </span>
                  )}

                  {selectedEnriched.app.stage === "Declined" ? (
                    <button
                      type="button"
                      disabled={busyIds.has(selectedEnriched.app.id)}
                      onClick={() => handleMoveStage(selectedEnriched, "Lead")}
                      className="text-xs font-semibold text-[#20519a] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Reopen file to Lead
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        selectedEnriched.locked ||
                        busyIds.has(selectedEnriched.app.id)
                      }
                      onClick={() =>
                        handleMoveStage(selectedEnriched, "Declined")
                      }
                      className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      Mark as Declined
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Financial Snapshot */}
            <div className="grid grid-cols-3 gap-3 border-y border-slate-100 py-4">
              <div>
                <div className="text-[11px] text-slate-500">Requested</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                  {selectedEnriched.app.requestedAmount > 0
                    ? formatINR(selectedEnriched.app.requestedAmount)
                    : "—"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Sanctioned</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
                  {selectedEnriched.app.sanctionedAmount > 0
                    ? formatINR(selectedEnriched.app.sanctionedAmount)
                    : "—"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Est. EMI</div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-[#20519a]">
                  {selectedEmi && selectedEmi.emi > 0
                    ? formatINR(selectedEmi.emi)
                    : "—"}
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Mobile</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatWhatsAppPhoneDisplay(selectedEnriched.app.mobile) ||
                    selectedEnriched.app.mobile ||
                    "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Interest Rate</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedEnriched.app.interestRate > 0
                    ? `${selectedEnriched.app.interestRate}% p.a.`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Tenure</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatTenureLabel(selectedEnriched.app.tenureMonths)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">CIBIL Score</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedEnriched.app.cibilScore > 0
                    ? selectedEnriched.app.cibilScore
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Monthly Income</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedEnriched.app.monthlyIncome > 0
                    ? formatINR(selectedEnriched.app.monthlyIncome)
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Lead Source</span>
                <span className="font-semibold text-slate-900 text-right">
                  {selectedEnriched.app.leadSource || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Constitution</span>
                <span className="font-semibold text-slate-900 text-right">
                  {selectedEnriched.app.constitution || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">PAN</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedEnriched.app.pan || "—"}
                </span>
              </div>
            </div>

            {/* Documents Summary */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Checklist ({selectedEnriched.app.checklist.length} checked)
                </span>
              </div>
              {selectedEnriched.app.checklist.length > 0 ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedEnriched.app.checklist.join(" · ")}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  No documents marked checked yet.
                </p>
              )}
            </div>

            {/* Notes */}
            {selectedEnriched.app.notes && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Notes</span>
                </div>
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedEnriched.app.notes}
                </p>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                {sanitizeTelHref(selectedEnriched.app.mobile) && (
                  <a
                    href={sanitizeTelHref(selectedEnriched.app.mobile)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#20519a]" />
                    <span>Call</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedEnriched.app;
                    setSelectedAppId(null);
                    setShareApp(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Share via WhatsApp</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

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
