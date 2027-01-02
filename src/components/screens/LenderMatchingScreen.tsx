import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, FileDown } from "lucide-react";
import { AmountInput } from "../AmountInput";
import { LoanOfferComparisonModal } from "../LoanOfferComparisonModal";
import {
  EMPTY_LENDER_DRAFT,
  LenderFormCard,
  type LenderDraft,
} from "../LenderFormCard";
import { LendersMasterScreen } from "./LendersMasterScreen";
import {
  evaluateLenders,
  SECURED_PROPERTY_PRODUCTS,
} from "../../lib/lender-matching";
import { GUJARAT_CITIES } from "../../lib/gujarat-cities";
import { exportToCSV, formatINR, parseAmountInput } from "../../lib/loan-math";
import {
  CUSTOMER_PROFILES,
  LOAN_PRODUCTS,
  PROPERTY_TYPES,
  type CriterionOutcome,
  type EmploymentType,
  type Lender,
  type LenderMatchResult,
  type LoanType,
  type MatchStatus,
} from "../../types/loandesk";

const CUSTOMER_DOCS = [
  "PAN",
  "Aadhaar",
  "Salary slips",
  "Form 16",
  "ITR",
  "Audited financials",
  "GST returns",
  "Bank statements",
  "Business proof",
  "Property title deed",
  "Approved plan",
  "Property tax receipt",
  "Existing loan statement",
];

interface SecurityProperty {
  id: string;
  type: string;
  valueStr: string;
}

interface LenderMatchingScreenProps {
  lenders: Lender[];
  isOwner: boolean;
  onCreateApplicationFromMatch: (
    match: LenderMatchResult,
    requested: number,
    cibil: number,
    income: number,
    tenureYears: number,
    loanType: LoanType
  ) => void;
  onSaveLender: (
    data: Omit<Lender, "id" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDeleteLender: (id: string) => Promise<void>;
}

const STATUS_BADGE_CLASSES: Record<MatchStatus, string> = {
  "Basic Match": "border-emerald-200 bg-emerald-50 text-emerald-700",
  Conditional: "border-amber-200 bg-amber-50 text-amber-800",
  "Insufficient Data": "border-slate-300 bg-slate-100 text-slate-700",
  "Not Matched": "border-red-200 bg-red-50 text-red-700",
};

const OUTCOME_BADGE_CLASSES: Record<CriterionOutcome, string> = {
  Passed: "text-emerald-700 bg-emerald-50 border-emerald-200",
  Failed: "text-red-700 bg-red-50 border-red-200",
  Conditional: "text-amber-800 bg-amber-50 border-amber-200",
  "Not Provided": "text-slate-700 bg-slate-100 border-slate-300",
  "Not Configured": "text-slate-600 bg-slate-50 border-slate-200",
  "To Verify": "text-amber-800 bg-amber-50 border-amber-200",
  "Not Applicable": "text-slate-400 bg-slate-50 border-slate-200",
};

export function LenderMatchingScreen({
  lenders,
  isOwner,
  onCreateApplicationFromMatch,
  onSaveLender,
  onDeleteLender,
}: LenderMatchingScreenProps) {
  const [loanType, setLoanType] = useState<LoanType>("Personal Loan");
  const [employmentType, setEmploymentType] =
    useState<EmploymentType>("Salaried");
  const [requestedStr, setRequestedStr] = useState("");
  const [tenureMonthsStr, setTenureMonthsStr] = useState("");
  const [incomeStr, setIncomeStr] = useState("");
  const [existingEmiStr, setExistingEmiStr] = useState("");
  const [noExistingEmi, setNoExistingEmi] = useState(false);
  const [cibilStr, setCibilStr] = useState("");
  const [vintageStr, setVintageStr] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [properties, setProperties] = useState<SecurityProperty[]>([
    { id: "prop-1", type: "Residential", valueStr: "" },
  ]);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [statusFilter, setStatusFilter] = useState<MatchStatus | "all">("all");
  const [expandedLenderId, setExpandedLenderId] = useState<string | null>(null);

  const [lenderDraft, setLenderDraft] = useState<LenderDraft | null>(null);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const [showOfferPdf, setShowOfferPdf] = useState(false);

  const monthlyIncome = parseAmountInput(incomeStr);
  const existingEmiRaw = existingEmiStr.trim();
  const existingEmi = noExistingEmi ? 0 : parseAmountInput(existingEmiStr);
  const existingEmiConfirmed = noExistingEmi || existingEmiRaw !== "";
  const requestedAmount = parseAmountInput(requestedStr);
  const tenureMonths = Number(tenureMonthsStr) || 0;
  const tenureYears = tenureMonths > 0 ? tenureMonths / 12 : 0;
  const cibilScore = Number(cibilStr) || 0;
  const vintageMonths = Math.max(0, Math.round(Number(vintageStr) || 0));
  const vintageProvided = vintageStr.trim() !== "";
  const isSecuredProduct = SECURED_PROPERTY_PRODUCTS.has(loanType);

  const parsedProperties = useMemo(
    () =>
      properties.map((p) => ({
        type: p.type,
        value: parseAmountInput(p.valueStr),
      })),
    [properties]
  );
  const totalPropertyValue = parsedProperties.reduce((s, p) => s + p.value, 0);

  const matches = useMemo(() => {
    if (!hasSearched) return [];
    return evaluateLenders(
      {
        loanType,
        employmentType,
        monthlyIncome,
        monthlyIncomeProvided: incomeStr.trim() !== "" && monthlyIncome > 0,
        existingEmi,
        existingEmiConfirmed,
        requestedAmount,
        requestedAmountProvided:
          requestedStr.trim() !== "" && requestedAmount > 0,
        tenureYears,
        tenureProvided: tenureMonthsStr.trim() !== "" && tenureMonths > 0,
        cibilScore,
        cibilProvided: cibilStr.trim() !== "" && cibilScore > 0,
        vintageMonths,
        vintageProvided,
        city,
        stateName,
        propertyValue: totalPropertyValue,
        properties: parsedProperties,
        documentsHeld: checkedDocs,
      },
      lenders
    );
  }, [
    hasSearched,
    loanType,
    employmentType,
    monthlyIncome,
    incomeStr,
    existingEmi,
    existingEmiConfirmed,
    requestedAmount,
    requestedStr,
    tenureYears,
    tenureMonthsStr,
    tenureMonths,
    cibilScore,
    cibilStr,
    vintageMonths,
    vintageProvided,
    city,
    stateName,
    totalPropertyValue,
    parsedProperties,
    checkedDocs,
    lenders,
  ]);

  const statusCounts = useMemo(() => {
    const counts: Record<MatchStatus, number> = {
      "Basic Match": 0,
      Conditional: 0,
      "Insufficient Data": 0,
      "Not Matched": 0,
    };
    matches.forEach((m) => {
      counts[m.status] += 1;
    });
    return counts;
  }, [matches]);

  const visibleMatches = useMemo(() => {
    if (statusFilter === "all") return matches;
    return matches.filter((m) => m.status === statusFilter);
  }, [matches, statusFilter]);

  const selectedOfferMatches = useMemo(() => {
    if (selectedOfferIds.length === 0) return [];
    const byId = new Map(matches.map((m) => [m.lender.id, m]));
    return selectedOfferIds
      .map((id) => byId.get(id))
      .filter((m): m is LenderMatchResult => Boolean(m));
  }, [matches, selectedOfferIds]);

  const toggleOfferSelect = (lenderId: string) => {
    setSelectedOfferIds((prev) => {
      if (prev.includes(lenderId)) return prev.filter((id) => id !== lenderId);
      if (prev.length >= 4) return prev;
      return [...prev, lenderId];
    });
  };

  const handleSelectTopThree = () => {
    const topIds = visibleMatches.slice(0, 3).map((m) => m.lender.id);
    setSelectedOfferIds(topIds);
  };

  const toggleDoc = (docName: string) => {
    setCheckedDocs((prev) =>
      prev.includes(docName)
        ? prev.filter((d) => d !== docName)
        : [...prev, docName]
    );
  };

  const handleExportMatches = () => {
    if (matches.length === 0) return;
    exportToCSV(
      `lender-match-${loanType.toLowerCase().replace(/\s+/g, "-")}.csv`,
      [
        "Rank",
        "Lender",
        "Match Status",
        "Limiting Factor",
        "Income Eligible",
        "LTV Cap",
        "Max Ticket Cap",
        "Tenure Eligible (mo)",
        "Final Indicative Eligible",
        "Proposed EMI",
        "EMI Basis",
        "Projected FOIR %",
        "ROI Band",
        "ROI State",
        "LTV Band",
        "FOIR Band",
        "Docs Ready",
        "Missing Mandatory Docs",
        "Reason Codes",
        "Missing Inputs",
        "To Verify",
        "Assumptions",
        "Remarks",
      ],
      matches.map((m) => [
        m.rank,
        m.lender.name,
        m.status,
        m.limitingFactor,
        m.incomeEligibleAmount,
        m.ltvEligibleAmount ?? "N/A",
        m.ticketEligibleAmount ?? "Not configured",
        m.tenureEligibleMonths ?? "N/A",
        m.eligibleAmount,
        m.proposedEmi,
        m.proposedEmiBasis,
        m.projectedFoir ?? "N/A",
        m.rateRange,
        m.rateState,
        m.ltvRange,
        m.foirRange,
        `${m.documentReadiness.availableDocs.length}/${m.documentReadiness.requiredCount}`,
        m.documentReadiness.missingMandatoryDocs.join("; "),
        m.reasonCodes.join("; "),
        m.missingInputs.join("; "),
        m.toVerifyItems.join("; "),
        m.assumptions.join("; "),
        m.reasons.join("; "),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Lender Matching
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Validate customer inputs, separate FOIR/LTV/ticket eligibility, check documents, and rank active lenders by match status.
        </p>
      </div>

      {/* Section 1: Customer Profile */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900">
          1. Customer profile
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Loan product
            </label>
            <select
              value={loanType}
              onChange={(e) => setLoanType(e.target.value as LoanType)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {LOAN_PRODUCTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Customer profile
            </label>
            <select
              value={employmentType}
              onChange={(e) =>
                setEmploymentType(e.target.value as EmploymentType)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {CUSTOMER_PROFILES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <AmountInput
            id="match-requested"
            label="Loan required (₹) *"
            value={requestedStr}
            onChange={setRequestedStr}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Tenure (months) *
            </label>
            <input
              type="number"
              min="1"
              max="480"
              value={tenureMonthsStr}
              onChange={(e) => setTenureMonthsStr(e.target.value)}
              placeholder="e.g. 180"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <AmountInput
            id="match-income"
            label="Monthly income (₹) *"
            value={incomeStr}
            onChange={setIncomeStr}
          />

          <div className="space-y-1.5">
            <AmountInput
              id="match-existing"
              label="Existing EMIs per month (₹) *"
              value={noExistingEmi ? "0" : existingEmiStr}
              onChange={(val) => {
                setNoExistingEmi(false);
                setExistingEmiStr(val);
              }}
              placeholder="Enter amount or confirm ₹0 below"
              hint=""
            />
            <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noExistingEmi}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setNoExistingEmi(checked);
                  if (checked) setExistingEmiStr("0");
                  else setExistingEmiStr("");
                }}
                className="accent-[#20519a]"
              />
              <span>No existing EMIs (explicitly confirm ₹0)</span>
            </label>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              CIBIL score (300–900) *
            </label>
            <input
              type="number"
              min="300"
              max="900"
              value={cibilStr}
              onChange={(e) => setCibilStr(e.target.value)}
              placeholder="e.g. 750"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              {employmentType === "Salaried"
                ? "Employment vintage (months)"
                : "Business / practice vintage (months)"}
            </label>
            <input
              type="number"
              min="0"
              max="600"
              value={vintageStr}
              onChange={(e) => setVintageStr(e.target.value)}
              placeholder="e.g. 36"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              City *
            </label>
            <input
              type="text"
              list="ld-match-gujarat-cities"
              placeholder="Select or type city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <datalist id="ld-match-gujarat-cities">
              {GUJARAT_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              State
            </label>
            <input
              type="text"
              placeholder="e.g. Gujarat"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Properties offered as security */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Properties offered as security{" "}
              {isSecuredProduct && (
                <span className="text-rose-700 font-semibold">
                  * (Required for {loanType})
                </span>
              )}
            </div>
            {totalPropertyValue > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                Combined value: {formatINR(totalPropertyValue)}
              </span>
            )}
          </div>

          {properties.map((prop, idx) => (
            <div
              key={prop.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
            >
              <div className="md:col-span-5 space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Property {idx + 1} type
                </label>
                <select
                  value={prop.type}
                  onChange={(e) =>
                    setProperties((prev) =>
                      prev.map((p) =>
                        p.id === prop.id ? { ...p, type: e.target.value } : p
                      )
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <AmountInput
                  label={`Property ${idx + 1} value (₹)`}
                  value={prop.valueStr}
                  onChange={(val) =>
                    setProperties((prev) =>
                      prev.map((p) =>
                        p.id === prop.id ? { ...p, valueStr: val } : p
                      )
                    )
                  }
                />
              </div>

              <div className="md:col-span-2 md:pt-5">
                <button
                  type="button"
                  disabled={properties.length === 1}
                  onClick={() =>
                    setProperties((prev) =>
                      prev.filter((p) => p.id !== prop.id)
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setProperties((prev) => [
                ...prev,
                {
                  id: `prop-${Date.now()}`,
                  type: "Residential",
                  valueStr: "",
                },
              ])
            }
            className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3.5 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] cursor-pointer"
          >
            Add another property
          </button>
        </div>

        {/* Documents the customer has */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Documents the customer has{" "}
              <span className="font-normal text-slate-500">
                (connected to document readiness)
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setCheckedDocs([...CUSTOMER_DOCS])}
                className="font-semibold text-[#20519a] hover:underline cursor-pointer"
              >
                Select all
              </button>
              {checkedDocs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckedDocs([])}
                  className="font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear ({checkedDocs.length})
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {CUSTOMER_DOCS.map((docName) => {
              const checked = checkedDocs.includes(docName);
              return (
                <label
                  key={docName}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer select-none ${
                    checked
                      ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDoc(docName)}
                    className="accent-[#20519a]"
                  />
                  <span>{docName}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 no-print">
          <button
            type="button"
            onClick={() => {
              setHasSearched(true);
              setStatusFilter("all");
              setExpandedLenderId(null);
            }}
            className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
          >
            Find matching lenders
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Print result
          </button>
          <button
            type="button"
            disabled={matches.length === 0}
            onClick={handleExportMatches}
            className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] disabled:opacity-50 cursor-pointer"
          >
            Export result (Excel CSV)
          </button>
        </div>

        {/* Matching Result */}
        <div className="pt-2">
          {!hasSearched ? (
            <div className="rounded-xl border border-[#dbe7ff] bg-[#f4f8ff] px-4 py-3 text-sm text-slate-700">
              Fill in the customer profile (fields marked * are required for a verified match) and select{" "}
              <strong>Find matching lenders</strong>.
            </div>
          ) : lenders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              No lenders in the master yet.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Ranked Lender Matches
                  </h3>
                  {(
                    [
                      "Basic Match",
                      "Conditional",
                      "Insufficient Data",
                      "Not Matched",
                    ] as MatchStatus[]
                  ).map((st) => {
                    const count = statusCounts[st];
                    const active = statusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(active ? "all" : st)}
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold font-mono tabular-nums cursor-pointer transition-opacity ${
                          STATUS_BADGE_CLASSES[st]
                        } ${active ? "ring-1 ring-slate-900/30" : count === 0 ? "opacity-50" : "hover:opacity-90"}`}
                      >
                        {count} {st}
                      </button>
                    );
                  })}
                  {statusFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Show all
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  {visibleMatches.length >= 2 && (
                    <button
                      type="button"
                      onClick={handleSelectTopThree}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Select Top 3
                    </button>
                  )}
                  {selectedOfferMatches.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedOfferIds([])}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={visibleMatches.length === 0}
                    onClick={() => {
                      if (selectedOfferMatches.length === 0) {
                        const topIds = visibleMatches
                          .slice(0, 3)
                          .map((m) => m.lender.id);
                        setSelectedOfferIds(topIds);
                      }
                      setShowOfferPdf(true);
                    }}
                    title="Generate a branded comparison PDF for selected lenders (or top 3 automatically)"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#183f7e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#133264] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>
                      Offer PDF
                      {selectedOfferMatches.length > 0
                        ? ` (${selectedOfferMatches.length})`
                        : visibleMatches.length > 0
                          ? ` (Top ${Math.min(3, visibleMatches.length)})`
                          : ""}
                    </span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="ld-table ld-table-aligned">
                  <thead>
                    <tr>
                      <th className="w-10 col-center no-print">PDF</th>
                      <th className="w-10 col-center">#</th>
                      <th>Lender</th>
                      <th>Status</th>
                      <th className="whitespace-nowrap">ROI</th>
                      <th className="whitespace-nowrap">LTV</th>
                      <th className="whitespace-nowrap">FOIR</th>
                      <th className="whitespace-nowrap">Docs</th>
                      <th>Key Reasons / Remarks</th>
                      <th className="col-right no-print">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMatches.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="text-sm text-slate-500 py-8 text-center"
                        >
                          No lenders in this status group.
                        </td>
                      </tr>
                    ) : (
                      visibleMatches.map((m) => {
                        const isChecked = selectedOfferIds.includes(m.lender.id);
                        const disableCheck =
                          !isChecked && selectedOfferIds.length >= 4;
                        const isExpanded = expandedLenderId === m.lender.id;

                        return (
                          <Fragment key={m.lender.id}>
                            <tr
                              className={
                                isChecked
                                  ? "bg-[#f6f9ff]"
                                  : isExpanded
                                    ? "bg-slate-50/70"
                                    : ""
                              }
                            >
                              <td className="col-center no-print">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={disableCheck}
                                  onChange={() => toggleOfferSelect(m.lender.id)}
                                  aria-label={`Select ${m.lender.name} for Offer PDF`}
                                  className="w-4 h-4 accent-[#183f7e] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                                />
                              </td>
                              <td className="col-center font-mono tabular-nums text-xs text-slate-500">
                                {m.rank}
                              </td>
                              <td>
                                <div className="font-semibold text-slate-900">
                                  {m.lender.name}
                                </div>
                                <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                                  {m.eligibleAmount > 0
                                    ? `Up to ${formatINR(m.eligibleAmount)}`
                                    : "Eligible: -"}
                                  {m.limitingFactor !== "Not Assessed" &&
                                    ` (${m.limitingFactor})`}
                                </div>
                                {m.proposedEmi > 0 && (
                                  <div className="text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                                    EMI {formatINR(m.proposedEmi)}/mo
                                    {m.projectedFoir !== null
                                      ? ` · FOIR ${m.projectedFoir}%`
                                      : ""}
                                  </div>
                                )}
                              </td>
                              <td>
                                <span
                                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_BADGE_CLASSES[m.status]}`}
                                >
                                  {m.status}
                                </span>
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                <div>{m.rateRange}</div>
                                {m.rateState !== "Verified" && (
                                  <div className="text-[10px] font-sans text-amber-700">
                                    {m.rateState}
                                  </div>
                                )}
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                <div>{m.ltvRange}</div>
                                {m.ltvState !== "Verified" && (
                                  <div className="text-[10px] font-sans text-amber-700">
                                    {m.ltvState}
                                  </div>
                                )}
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                <div>{m.foirRange}</div>
                                {m.foirState !== "Verified" && (
                                  <div className="text-[10px] font-sans text-amber-700">
                                    {m.foirState}
                                  </div>
                                )}
                              </td>
                              <td className="whitespace-nowrap">
                                <div className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                                  {m.documentReadiness.availableDocs.length}/
                                  {m.documentReadiness.requiredCount}
                                </div>
                                <div
                                  className={`text-[10px] ${
                                    m.documentReadiness.missingMandatoryDocs
                                      .length === 0
                                      ? "text-emerald-700"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {m.documentReadiness.missingMandatoryDocs
                                    .length === 0
                                    ? "Login ready"
                                    : `${m.documentReadiness.missingMandatoryDocs.length} req. pending`}
                                </div>
                              </td>
                              <td className="text-xs text-slate-600 leading-relaxed min-w-[200px]">
                                {m.reasons.join(" · ")}
                              </td>
                              <td className="col-right no-print whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedLenderId(
                                        isExpanded ? null : m.lender.id
                                      )
                                    }
                                    aria-label={
                                      isExpanded
                                        ? `Hide details for ${m.lender.name}`
                                        : `View details for ${m.lender.name}`
                                    }
                                    className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onCreateApplicationFromMatch(
                                        m,
                                        requestedAmount || m.eligibleAmount,
                                        cibilScore,
                                        monthlyIncome,
                                        tenureYears ||
                                          (m.tenureEligibleMonths
                                            ? m.tenureEligibleMonths / 12
                                            : m.lender.maxTenureYears || 20),
                                        loanType
                                      )
                                    }
                                    className="inline-flex items-center justify-center rounded-md border border-[#c7dbfc] bg-[#eef4ff] px-3 py-1 text-xs font-semibold text-[#183f7e] hover:bg-[#dfeaff] transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    Apply
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expandable Auditable Calculation & Rule Breakdown */}
                            {isExpanded && (
                              <tr className="bg-slate-50/80">
                                <td colSpan={10} className="p-4">
                                  <div className="space-y-4">
                                    {/* Independent caps + EMI math */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          Income / FOIR Cap
                                        </div>
                                        <div className="mt-1 text-xs font-bold font-mono tabular-nums text-slate-900">
                                          {m.incomeEligibleAmount > 0
                                            ? formatINR(m.incomeEligibleAmount)
                                            : "-"}
                                        </div>
                                      </div>
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          Collateral LTV Cap
                                        </div>
                                        <div className="mt-1 text-xs font-bold font-mono tabular-nums text-slate-900">
                                          {m.ltvEligibleAmount !== null
                                            ? formatINR(m.ltvEligibleAmount)
                                            : "-"}
                                        </div>
                                      </div>
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          Max Ticket Cap
                                        </div>
                                        <div className="mt-1 text-xs font-bold font-mono tabular-nums text-slate-900">
                                          {m.ticketEligibleAmount !== null
                                            ? formatINR(m.ticketEligibleAmount)
                                            : "-"}
                                        </div>
                                      </div>
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          Eligible Tenure
                                        </div>
                                        <div className="mt-1 text-xs font-bold font-mono tabular-nums text-slate-900">
                                          {m.tenureEligibleMonths !== null
                                            ? `${m.tenureEligibleMonths} mo`
                                            : "-"}
                                        </div>
                                      </div>
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          Available EMI
                                        </div>
                                        <div className="mt-1 text-xs font-bold font-mono tabular-nums text-slate-900">
                                          {m.availableEmi > 0
                                            ? formatINR(m.availableEmi)
                                            : "-"}
                                        </div>
                                      </div>
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                                          EMI Basis
                                        </div>
                                        <div className="mt-1 text-[11px] font-semibold text-slate-800">
                                          {m.proposedEmiBasis}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Property-wise LTV breakdown (for multi-property clarity) */}
                                    {m.propertyBreakdowns.length > 0 && (
                                      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                                        <div className="text-[11px] font-bold text-slate-800">
                                          Property-Wise Collateral / LTV Breakdown
                                        </div>
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-xs">
                                            <thead>
                                              <tr className="text-left text-[11px] text-slate-500 border-b border-slate-100">
                                                <th className="py-1 pr-3 font-semibold">
                                                  Property Type
                                                </th>
                                                <th className="py-1 px-3 text-right font-semibold">
                                                  Value
                                                </th>
                                                <th className="py-1 px-3 text-right font-semibold">
                                                  LTV Cap %
                                                </th>
                                                <th className="py-1 px-3 text-right font-semibold">
                                                  Max Loan Cap
                                                </th>
                                                <th className="py-1 pl-3 font-semibold">
                                                  Policy Source
                                                </th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {m.propertyBreakdowns.map(
                                                (b, i) => (
                                                  <tr
                                                    key={`${b.type}-${i}`}
                                                    className="border-b border-slate-50 last:border-b-0"
                                                  >
                                                    <td className="py-1.5 pr-3 font-medium text-slate-800">
                                                      {b.type}
                                                    </td>
                                                    <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                                      {formatINR(b.value)}
                                                    </td>
                                                    <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                                      {b.maxLtv > 0
                                                        ? `${b.maxLtv}%`
                                                        : "To verify"}
                                                    </td>
                                                    <td className="py-1.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                                                      {b.capAmount > 0
                                                        ? formatINR(b.capAmount)
                                                        : "-"}
                                                    </td>
                                                    <td className="py-1.5 pl-3 text-slate-500">
                                                      {b.source}
                                                    </td>
                                                  </tr>
                                                )
                                              )}
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>
                                    )}

                                    {/* Criterion-level outcomes */}
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                                        <div className="text-[11px] font-bold text-slate-800">
                                          Criterion-by-Criterion Evaluation
                                        </div>
                                        <div className="space-y-1.5">
                                          {m.checks.map((c) => (
                                            <div
                                              key={c.code}
                                              className="flex items-start justify-between gap-2 text-xs border-b border-slate-50 pb-1.5 last:border-b-0 last:pb-0"
                                            >
                                              <div className="min-w-0">
                                                <span className="font-semibold text-slate-800">
                                                  {c.criterion}:{" "}
                                                </span>
                                                <span className="text-slate-600">
                                                  {c.detail}
                                                </span>
                                              </div>
                                              <span
                                                className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${OUTCOME_BADGE_CLASSES[c.outcome]}`}
                                              >
                                                {c.outcome}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>

                                      <div className="space-y-3">
                                        {/* Document readiness */}
                                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
                                          <div className="text-[11px] font-bold text-slate-800">
                                            Document Readiness (
                                            {m.documentReadiness.stageSummary})
                                          </div>
                                          <div>
                                            <span className="font-semibold text-emerald-700">
                                              Available:{" "}
                                            </span>
                                            <span className="text-slate-600">
                                              {m.documentReadiness.availableDocs
                                                .length > 0
                                                ? m.documentReadiness.availableDocs.join(
                                                    ", "
                                                  )
                                                : "-"}
                                            </span>
                                          </div>
                                          <div>
                                            <span className="font-semibold text-rose-700">
                                              Missing mandatory:{" "}
                                            </span>
                                            <span className="text-slate-600">
                                              {m.documentReadiness
                                                .missingMandatoryDocs.length > 0
                                                ? m.documentReadiness.missingMandatoryDocs.join(
                                                    ", "
                                                  )
                                                : "None"}
                                            </span>
                                          </div>
                                          <div>
                                            <span className="font-semibold text-amber-700">
                                              Missing conditional:{" "}
                                            </span>
                                            <span className="text-slate-600">
                                              {m.documentReadiness
                                                .missingConditionalDocs.length >
                                              0
                                                ? m.documentReadiness.missingConditionalDocs.join(
                                                    ", "
                                                  )
                                                : "None"}
                                            </span>
                                          </div>
                                        </div>

                                        {/* Assumptions / To Verify / Rank explanation */}
                                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
                                          <div className="text-[11px] font-bold text-slate-800">
                                            Ranking, Assumptions &amp; Gaps
                                          </div>
                                          <div className="text-slate-600">
                                            <span className="font-semibold text-slate-800">
                                              Rank #{m.rank}:{" "}
                                            </span>
                                            {m.rankExplanation}
                                          </div>
                                          {m.assumptions.length > 0 && (
                                            <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                                              <span className="font-semibold">
                                                Assumptions:{" "}
                                              </span>
                                              {m.assumptions.join(" · ")}
                                            </div>
                                          )}
                                          {m.toVerifyItems.length > 0 && (
                                            <div className="text-slate-700">
                                              <span className="font-semibold">
                                                To Verify:{" "}
                                              </span>
                                              {m.toVerifyItems.join(", ")}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Lender master (owner only) */}
      {isOwner && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              2. Lender master (owner only)
            </h2>
            <p className="text-xs text-slate-500">
              Only your owner account can add, edit or delete lenders. Every user sees this list and matches customers against it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setLenderDraft((prev) =>
                  prev && !prev.id ? null : { ...EMPTY_LENDER_DRAFT }
                )
              }
              className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] cursor-pointer"
            >
              Add lender
            </button>
          </div>

          {lenderDraft && (
            <LenderFormCard
              draft={lenderDraft}
              onChange={setLenderDraft}
              onSubmit={async (data, existingId) => {
                await onSaveLender(data, existingId);
                setLenderDraft(null);
              }}
              onCancel={() => setLenderDraft(null)}
            />
          )}
        </div>
      )}

      {/* Section 3: Lender comparison matching Lender Master layout */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <LendersMasterScreen
          lenders={lenders}
          isOwner={isOwner}
          embedded
          showAddButton={false}
          title={isOwner ? "3. Lender comparison" : "2. Lender comparison"}
          subtitle="Filter by loan product, city, or search across all banks and NBFCs. Click any row to view full policy details."
          onSave={onSaveLender}
          onDelete={onDeleteLender}
        />
      </div>

      <LoanOfferComparisonModal
        open={showOfferPdf}
        onClose={() => setShowOfferPdf(false)}
        selectedMatches={selectedOfferMatches}
        loanType={loanType}
        employmentType={employmentType}
        requestedAmount={requestedAmount}
        tenureMonths={tenureMonths}
        city={city}
        stateName={stateName}
        properties={parsedProperties}
        checkedDocs={checkedDocs}
      />
    </div>
  );
}
