import { Fragment, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Layers,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import {
  EMPTY_LENDER_DRAFT,
  LenderFormCard,
  lenderToDraft,
  type LenderDraft,
} from "../LenderFormCard";
import {
  GUJARAT_CITIES,
  isGujaratCity,
  parseCoverageAreas,
} from "../../lib/gujarat-cities";
import {
  formatBandRange,
  formatLenderFoir,
  formatLenderLtv,
  formatLenderRate,
  formatLenderTenure,
  formatLenderTicket,
  resolveEffectivePolicy,
} from "../../lib/lender-matching";
import { amountWords, exportToCSV, formatINR } from "../../lib/loan-math";
import { LOAN_PRODUCTS, type Lender } from "../../types/loandesk";

interface LendersMasterScreenProps {
  lenders: Lender[];
  isOwner: boolean;
  onSave: (
    data: Omit<Lender, "id" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  embedded?: boolean;
  title?: string;
  subtitle?: string;
  showAddButton?: boolean;
}

type StatusFilter = "all" | "active" | "paused";

function formatCompactAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "-";
  const words = amountWords(amount);
  return words ? `₹${words.replace(/\s+/g, "")}` : formatINR(amount);
}

function formatCompactTicket(l: Lender): string {
  if (l.minLoanAmount <= 0 && l.maxLoanAmount <= 0) return "-";
  if (l.minLoanAmount > 0 && l.maxLoanAmount > 0) {
    if (l.minLoanAmount === l.maxLoanAmount) {
      return formatCompactAmount(l.minLoanAmount);
    }
    return `${formatCompactAmount(l.minLoanAmount)} – ${formatCompactAmount(l.maxLoanAmount)}`;
  }
  if (l.maxLoanAmount > 0) return `Up to ${formatCompactAmount(l.maxLoanAmount)}`;
  return `From ${formatCompactAmount(l.minLoanAmount)}`;
}

function getMaxTenureMonths(l: Lender): number {
  return (
    l.maxTenureMonths ||
    (l.maxTenureYears > 0 ? Math.round(l.maxTenureYears * 12) : 0)
  );
}

function formatCompactTenure(l: Lender): string {
  const minM = l.minTenureMonths || 0;
  const maxM = getMaxTenureMonths(l);
  if (minM <= 0 && maxM <= 0) return "-";
  if (minM > 0 && maxM > 0) {
    return minM === maxM ? `${minM} mo` : `${minM}–${maxM} mo`;
  }
  if (maxM > 0) return `Up to ${maxM} mo`;
  return `From ${minM} mo`;
}

function formatCompactBand(minVal: number, maxVal: number): string {
  if (minVal <= 0 && maxVal <= 0) return "-";
  if (minVal > 0 && maxVal > 0) {
    return minVal === maxVal ? `${minVal}%` : `${minVal}%–${maxVal}%`;
  }
  if (maxVal > 0) return `≤ ${maxVal}%`;
  return `≥ ${minVal}%`;
}

function formatCoverageSummary(raw: string): string {
  const areas = parseCoverageAreas(raw);
  if (areas.length === 0) return "-";
  if (areas.length === 1) return areas[0];
  return `${areas[0]} +${areas.length - 1}`;
}

function lenderMatchesCity(l: Lender, cityQuery: string): boolean {
  const q = cityQuery.trim().toLowerCase();
  if (!q) return true;
  const areas = parseCoverageAreas(l.coverageAreas || "");
  if (areas.length === 0) return false;
  const lowerRaw = (l.coverageAreas || "").toLowerCase();
  if (lowerRaw.includes(q)) return true;
  if (lowerRaw.includes("pan india") || lowerRaw.includes("all india")) {
    return true;
  }
  if (
    (lowerRaw.includes("all gujarat") || lowerRaw.includes("gujarat")) &&
    isGujaratCity(cityQuery.trim())
  ) {
    return true;
  }
  return false;
}

function toLenderSavePayload(
  l: Lender,
  overrides?: Partial<Omit<Lender, "id" | "createdAt" | "updatedAt">>
): Omit<Lender, "id" | "createdAt" | "updatedAt"> {
  return {
    name: l.name,
    loanTypes: l.loanTypes,
    minCibil: l.minCibil,
    minMonthlyIncome: l.minMonthlyIncome,
    minFoir: l.minFoir,
    maxFoir: l.maxFoir,
    minLtv: l.minLtv,
    maxLtv: l.maxLtv,
    minLoanAmount: l.minLoanAmount,
    maxLoanAmount: l.maxLoanAmount,
    minRate: l.minRate,
    maxRate: l.maxRate,
    minTenureMonths: l.minTenureMonths,
    maxTenureMonths: l.maxTenureMonths,
    maxTenureYears: l.maxTenureYears,
    coverageAreas: l.coverageAreas,
    employmentTypes: l.employmentTypes,
    minVintageMonths: l.minVintageMonths,
    processingFeeNote: l.processingFeeNote,
    notes: l.notes,
    productPolicies: l.productPolicies || {},
    propertyLtvs: l.propertyLtvs || {},
    active: l.active,
    ...overrides,
  };
}

export function LendersMasterScreen({
  lenders,
  isOwner,
  onSave,
  onDelete,
  embedded = false,
  title,
  subtitle,
  showAddButton = true,
}: LendersMasterScreenProps) {
  const [draft, setDraft] = useState<LenderDraft | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterProduct, setFilterProduct] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [cityFilter, setCityFilter] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const activeProd = filterProduct === "all" ? undefined : filterProduct;

  const summary = useMemo(() => {
    const total = lenders.length;
    const productsSet = new Set<string>();

    for (const l of lenders) {
      for (const p of l.loanTypes) {
        if (p) productsSet.add(p);
      }
    }

    return {
      total,
      productsCovered: productsSet.size,
    };
  }, [lenders]);

  const visibleLenders = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const filtered = lenders.filter((l) => {
      if (statusFilter === "active" && !l.active) return false;
      if (statusFilter === "paused" && l.active) return false;
      if (activeProd && !l.loanTypes.includes(activeProd)) return false;
      if (cityFilter.trim() && !lenderMatchesCity(l, cityFilter)) return false;

      if (needle) {
        const haystack = [
          l.name,
          l.coverageAreas || "",
          l.loanTypes.join(" "),
          l.processingFeeNote || "",
          l.notes || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [lenders, searchQuery, statusFilter, activeProd, cityFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterProduct !== "all" ||
    statusFilter !== "all" ||
    Boolean(cityFilter.trim());

  const clearFilters = () => {
    setSearchQuery("");
    setFilterProduct("all");
    setStatusFilter("all");
    setCityFilter("");
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded =
    visibleLenders.length > 0 &&
    visibleLenders.every((l) => expandedIds.has(l.id));

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(visibleLenders.map((l) => l.id)));
    }
  };

  const handleToggleActive = async (l: Lender) => {
    if (!isOwner || busyId) return;
    setActionError("");
    setBusyId(l.id);
    try {
      await onSave(toLenderSavePayload(l, { active: !l.active }), l.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update lender status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = (l: Lender) => {
    const cloned = lenderToDraft(l);
    setDraft({
      ...cloned,
      id: undefined,
      name: `${l.name} (Copy)`,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleConfirmDelete = async (id: string) => {
    if (!isOwner || busyId) return;
    setActionError("");
    setBusyId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete lender."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportToCSV(
      `lender-master-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Company / Lender",
        "Status",
        "Ticket Size",
        "Tenure",
        "ROI",
        "LTV",
        "FOIR",
        "Min CIBIL",
        "Coverage Areas",
        "Loan Programs",
        "Processing Fee",
        "Notes",
      ],
      visibleLenders.map((l) => [
        l.name,
        l.active ? "Verified" : "Paused",
        formatLenderTicket(l) === "to verify" ? "-" : formatLenderTicket(l),
        formatLenderTenure(l) === "to verify" ? "-" : formatLenderTenure(l),
        formatLenderRate(l, activeProd) === "to verify"
          ? "-"
          : formatLenderRate(l, activeProd),
        formatLenderLtv(l, activeProd) === "to verify"
          ? "-"
          : formatLenderLtv(l, activeProd),
        formatLenderFoir(l, activeProd) === "to verify"
          ? "-"
          : formatLenderFoir(l, activeProd),
        l.minCibil > 0 ? `${l.minCibil}+` : "-",
        l.coverageAreas || "-",
        l.loanTypes.length > 0 ? l.loanTypes.join(", ") : "-",
        l.processingFeeNote || "-",
        l.notes || "-",
      ])
    );
  };

  const totalColumns = isOwner ? 11 : 10;

  return (
    <div className="space-y-5">
      {/* Header with inline compact KPIs aligned beside Add lender */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          {embedded ? (
            <h2 className="text-base font-bold text-slate-900">
              {title || "Lender comparison"}
            </h2>
          ) : (
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {title || "Lender Master"}
            </h1>
          )}
          <p className={embedded ? "mt-0.5 text-xs text-slate-500" : "mt-1 text-sm text-slate-500"}>
            {subtitle ||
              (isOwner
                ? "Manage bank & NBFC eligibility rules, Gujarat city coverage, and product-wise policies."
                : "Shared lender policy matrix maintained by the prime owner.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2 whitespace-nowrap">
            <Building2 className="w-3.5 h-3.5 text-[#20519a] shrink-0" />
            <span className="text-[11px] font-medium text-slate-600">
              Total Lenders
            </span>
            <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
              {summary.total > 0 ? summary.total : "-"}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2 whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-[11px] font-medium text-slate-600">
              Products Covered
            </span>
            <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
              {summary.productsCovered > 0 ? summary.productsCovered : "-"}
            </span>
          </div>

          <button
            type="button"
            disabled={visibleLenders.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {isOwner && showAddButton && (
            <button
              type="button"
              onClick={() => setDraft({ ...EMPTY_LENDER_DRAFT })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183f7e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#133264] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add lender</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline error notice */}
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 flex items-center justify-between gap-2"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="text-red-700 font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Add / Edit Form */}
      {isOwner && draft && (
        <div className="ld-page-enter">
          <LenderFormCard
            draft={draft}
            onChange={setDraft}
            onSubmit={async (data, existingId) => {
              await onSave(data, existingId);
              setDraft(null);
            }}
            onCancel={() => setDraft(null)}
          />
        </div>
      )}

      {/* Filter Toolbar: Loan Products & City on top, full-width Search below */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={filterProduct}
            onChange={(e) => setFilterProduct(e.target.value)}
            aria-label="Filter lender master by loan product"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#20519a] focus:outline-none"
          >
            <option value="all">All loan products</option>
            {LOAN_PRODUCTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <div className="relative">
            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              list="ld-master-gujarat-cities"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="City filter..."
              aria-label="Filter lenders by city coverage"
              className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none"
            />
            <datalist id="ld-master-gujarat-cities">
              {GUJARAT_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lender, city, product, fee or notes..."
            aria-label="Search lenders"
            className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Verified" },
                { id: "paused", label: "Paused" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? "bg-[#eef4ff] text-[#183f7e] border border-[#c7dbfc]"
                    : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              Showing{" "}
              <strong className="text-slate-900">
                {visibleLenders.length}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-900">{lenders.length}</strong>
            </span>
            {visibleLenders.length > 0 && (
              <button
                type="button"
                onClick={toggleExpandAll}
                className="font-semibold text-[#20519a] hover:underline cursor-pointer whitespace-nowrap"
              >
                {allExpanded ? "Collapse all" : "Expand all"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Aligned Lender Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {visibleLenders.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              {lenders.length === 0
                ? "No lenders added yet"
                : "No lenders match your filters"}
            </p>
            <p className="text-xs text-slate-500">
              {lenders.length === 0
                ? isOwner
                  ? "Click Add lender to create your first bank or NBFC policy."
                  : "Once the owner adds lenders, they will appear here."
                : "Try adjusting your search, city, product, or status filters."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-1 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ld-table ld-table-aligned min-w-[980px]">
              <thead>
                <tr>
                  <th className="w-9 col-center" aria-label="Expand details" />
                  <th className="min-w-[210px]">Company / Lender</th>
                  <th className="num min-w-[130px]">Ticket Size</th>
                  <th className="num w-28">Tenure</th>
                  <th className="num w-28">ROI</th>
                  <th className="num w-24">LTV</th>
                  <th className="num w-24">FOIR</th>
                  <th className="num w-20">CIBIL</th>
                  <th className="min-w-[155px]">Programs</th>
                  <th className="w-24 col-center">Status</th>
                  {isOwner && (
                    <th className="col-right w-40 no-print">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleLenders.map((l) => {
                  const isExpanded = expandedIds.has(l.id);
                  const eff = resolveEffectivePolicy(l, activeProd);
                  const prodPolicyEntries = Object.entries(
                    l.productPolicies || {}
                  );
                  const propLtvEntries = Object.entries(
                    (activeProd &&
                      l.productPolicies?.[activeProd]?.propertyLtvs) ||
                      l.propertyLtvs ||
                      {}
                  );
                  const areas = parseCoverageAreas(l.coverageAreas || "");
                  const isBusy = busyId === l.id;
                  const isConfirmingDelete = confirmDeleteId === l.id;

                  return (
                    <Fragment key={l.id}>
                      <tr
                        onClick={() => toggleExpand(l.id)}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? "bg-[#f6f9ff]" : ""
                        }`}
                      >
                        <td className="col-center text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 inline-block text-[#20519a]" />
                          ) : (
                            <ChevronRight className="w-4 h-4 inline-block" />
                          )}
                        </td>

                        <td>
                          <div className="font-bold text-[13px] text-slate-900 uppercase leading-snug truncate max-w-[240px]">
                            {l.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 truncate max-w-[240px]">
                            {formatCoverageSummary(l.coverageAreas || "")}
                            {prodPolicyEntries.length > 0 && (
                              <span className="text-[#20519a] font-medium">
                                {" "}
                                · {prodPolicyEntries.length} rule
                                {prodPolicyEntries.length === 1 ? "" : "s"}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="num text-xs font-medium text-slate-800 whitespace-nowrap">
                          {formatCompactTicket(l)}
                        </td>

                        <td className="num text-xs text-slate-700 whitespace-nowrap">
                          {formatCompactTenure(l)}
                        </td>

                        <td className="num text-xs font-semibold text-[#183f7e] whitespace-nowrap">
                          {formatCompactBand(eff.minRate, eff.maxRate)}
                        </td>

                        <td className="num text-xs text-slate-800 whitespace-nowrap">
                          {formatCompactBand(eff.minLtv, eff.maxLtv)}
                        </td>

                        <td className="num text-xs text-slate-800 whitespace-nowrap">
                          {formatCompactBand(eff.minFoir, eff.maxFoir)}
                        </td>

                        <td className="num text-xs text-slate-800 whitespace-nowrap">
                          {l.minCibil > 0 ? `${l.minCibil}+` : "-"}
                        </td>

                        <td className="text-xs text-slate-700">
                          {l.loanTypes.length === 0 ? (
                            <span className="text-slate-400">-</span>
                          ) : (
                            <div
                              className="truncate max-w-[180px]"
                              title={l.loanTypes.join(", ")}
                            >
                              <span className="font-medium text-slate-800">
                                {l.loanTypes[0]}
                              </span>
                              {l.loanTypes.length > 1 && (
                                <span className="ml-1 text-[11px] font-mono tabular-nums text-slate-500">
                                  +{l.loanTypes.length - 1}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td
                          className="col-center whitespace-nowrap"
                          onClick={(e) => {
                            if (isOwner) e.stopPropagation();
                          }}
                        >
                          {isOwner ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleActive(l)}
                              title={`Click to mark as ${l.active ? "Paused" : "Verified"}`}
                              className={`inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                l.active
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                              }`}
                            >
                              {l.active ? "Verified" : "Paused"}
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                l.active
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  : "bg-amber-50 border-amber-200 text-amber-700"
                              }`}
                            >
                              {l.active ? "Verified" : "Paused"}
                            </span>
                          )}
                        </td>

                        {isOwner && (
                          <td
                            className="col-right whitespace-nowrap no-print"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isConfirmingDelete ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleConfirmDelete(l.id)}
                                  className="rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraft(lenderToDraft(l));
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "smooth",
                                    });
                                  }}
                                  aria-label={`Edit ${l.name}`}
                                  title="Edit lender"
                                  className="inline-flex items-center gap-1 rounded-md border border-[#c7dbfc] bg-[#eef4ff] px-2.5 py-1 text-[11px] font-semibold text-[#183f7e] hover:bg-[#dfeaff] cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicate(l)}
                                  aria-label={`Duplicate ${l.name}`}
                                  title="Duplicate lender rules"
                                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(l.id)}
                                  aria-label={`Delete ${l.name}`}
                                  title="Delete lender"
                                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>

                      {/* Expanded Policy Breakdown Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/75 hover:bg-slate-50/75">
                          <td colSpan={totalColumns} className="p-0!">
                            <div className="px-5 py-4 space-y-4 border-b border-slate-200 ld-page-enter">
                              {/* Full Key Specs */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                <div>
                                  <div className="text-[11px] text-slate-500">
                                    Full Ticket Size
                                  </div>
                                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                                    {formatLenderTicket(l) === "to verify"
                                      ? "-"
                                      : formatLenderTicket(l)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">
                                    Full Tenure Range
                                  </div>
                                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                                    {formatLenderTenure(l) === "to verify"
                                      ? "-"
                                      : formatLenderTenure(l)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">
                                    Min Monthly Income
                                  </div>
                                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                                    {formatINR(l.minMonthlyIncome)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">
                                    Processing Fee
                                  </div>
                                  <div className="mt-0.5 font-semibold text-slate-900">
                                    {l.processingFeeNote || "-"}
                                  </div>
                                </div>
                              </div>

                              {/* Loan Programs & Coverage Chips */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Supported Loan Programs ({l.loanTypes.length})
                                  </div>
                                  {l.loanTypes.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                      {l.loanTypes.map((prod) => (
                                        <span
                                          key={prod}
                                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                        >
                                          {prod}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-xs text-slate-400">
                                      -
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Coverage Areas ({areas.length})
                                  </div>
                                  {areas.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                      {areas.map((area) => (
                                        <span
                                          key={area}
                                          className="rounded-md border border-[#d6e4ff] bg-[#eef4ff] px-2 py-0.5 text-[11px] font-medium text-[#183f7e]"
                                        >
                                          {area}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-xs text-slate-400">
                                      -
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Product-Wise Policy Overrides Table */}
                              {prodPolicyEntries.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Product-Wise Policy Rules
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
                                    <table className="w-full text-xs border-collapse">
                                      <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                          <th className="px-3 py-2 text-left font-semibold">
                                            Product
                                          </th>
                                          <th className="px-3 py-2 text-right font-semibold">
                                            ROI
                                          </th>
                                          <th className="px-3 py-2 text-right font-semibold">
                                            LTV
                                          </th>
                                          <th className="px-3 py-2 text-right font-semibold">
                                            FOIR
                                          </th>
                                          <th className="px-3 py-2 text-left font-semibold">
                                            Property LTVs
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {prodPolicyEntries.map(([prod, pol]) => {
                                          const pLtvs = Object.entries(
                                            pol.propertyLtvs || {}
                                          );
                                          return (
                                            <tr key={prod}>
                                              <td className="px-3 py-2 font-medium text-slate-900 whitespace-nowrap">
                                                {prod}
                                              </td>
                                              <td className="px-3 py-2 text-right font-mono tabular-nums text-[#183f7e] whitespace-nowrap">
                                                {formatCompactBand(
                                                  pol.minRate,
                                                  pol.maxRate
                                                )}
                                              </td>
                                              <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                                {formatCompactBand(
                                                  pol.minLtv,
                                                  pol.maxLtv
                                                )}
                                              </td>
                                              <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                                {formatCompactBand(
                                                  pol.minFoir,
                                                  pol.maxFoir
                                                )}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600">
                                                {pLtvs.length > 0
                                                  ? pLtvs
                                                      .map(
                                                        ([pt, r]) =>
                                                          `${pt}: ${
                                                            formatBandRange(
                                                              r.minLtv,
                                                              r.maxLtv
                                                            ) === "to verify"
                                                              ? "-"
                                                              : formatBandRange(
                                                                  r.minLtv,
                                                                  r.maxLtv
                                                                )
                                                          }`
                                                      )
                                                      .join(" · ")
                                                  : "-"}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {/* Base Property LTV Overrides */}
                              {propLtvEntries.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Property-Wise LTV Caps
                                    {activeProd ? ` (${activeProd})` : ""}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {propLtvEntries.map(([pt, r]) => (
                                      <div
                                        key={pt}
                                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                                      >
                                        <span className="text-slate-600">
                                          {pt}:{" "}
                                        </span>
                                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                                          {formatCompactBand(
                                            r.minLtv,
                                            r.maxLtv
                                          )}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Underwriting Notes */}
                              {l.notes && (
                                <div className="space-y-1">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Underwriting Notes
                                  </div>
                                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                    {l.notes}
                                  </p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
