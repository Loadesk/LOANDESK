import { useMemo, useState } from "react";
import { FileDown } from "lucide-react";
import { AmountInput } from "../AmountInput";
import { LoanOfferComparisonModal } from "../LoanOfferComparisonModal";
import {
  EMPTY_LENDER_DRAFT,
  LenderFormCard,
  lenderToDraft,
  type LenderDraft,
} from "../LenderFormCard";
import {
  evaluateLenders,
  formatBandRange,
  formatLenderFoir,
  formatLenderLtv,
  formatLenderRate,
  formatLenderTenure,
  formatLenderTicket,
} from "../../lib/lender-matching";
import { GUJARAT_CITIES } from "../../lib/gujarat-cities";
import { exportToCSV, formatINR, parseAmountInput } from "../../lib/loan-math";
import {
  CUSTOMER_PROFILES,
  LOAN_PRODUCTS,
  PROPERTY_TYPES,
  type EmploymentType,
  type Lender,
  type LenderMatchResult,
  type LoanType,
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
  const [cibilStr, setCibilStr] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [properties, setProperties] = useState<SecurityProperty[]>([
    { id: "prop-1", type: "Residential", valueStr: "" },
  ]);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [lenderDraft, setLenderDraft] = useState<LenderDraft | null>(null);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const [showOfferPdf, setShowOfferPdf] = useState(false);

  const [masterSearch, setMasterSearch] = useState("");
  const [compareProduct, setCompareProduct] = useState<string>("all");
  const [comparePropertyType, setComparePropertyType] = useState<string>("all");

  const monthlyIncome = parseAmountInput(incomeStr);
  const existingEmi = parseAmountInput(existingEmiStr);
  const requestedAmount = parseAmountInput(requestedStr);
  const tenureMonths = Number(tenureMonthsStr) || 0;
  const tenureYears = tenureMonths > 0 ? tenureMonths / 12 : 0;
  const cibilScore = Number(cibilStr) || 0;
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
        existingEmi,
        requestedAmount,
        tenureYears,
        cibilScore,
        vintageMonths: 0,
        city,
        stateName,
        propertyValue: totalPropertyValue,
        properties: parsedProperties,
      },
      lenders
    );
  }, [
    hasSearched,
    loanType,
    employmentType,
    monthlyIncome,
    existingEmi,
    requestedAmount,
    tenureYears,
    cibilScore,
    city,
    stateName,
    totalPropertyValue,
    parsedProperties,
    lenders,
  ]);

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
    const topIds = matches.slice(0, 3).map((m) => m.lender.id);
    setSelectedOfferIds(topIds);
  };

  const filteredMasterLenders = useMemo(() => {
    return lenders.filter((l) => {
      if (compareProduct !== "all" && !l.loanTypes.includes(compareProduct)) {
        return false;
      }
      if (masterSearch.trim()) {
        const q = masterSearch.toLowerCase();
        return (
          l.name.toLowerCase().includes(q) ||
          l.loanTypes.some((t) => t.toLowerCase().includes(q)) ||
          (l.coverageAreas || "").toLowerCase().includes(q) ||
          l.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [lenders, masterSearch, compareProduct]);

  const activeCompareProduct =
    compareProduct === "all" ? undefined : compareProduct;
  const activeCompareProp =
    comparePropertyType === "all" ? undefined : comparePropertyType;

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
        "Lender",
        "Match Status",
        "Eligible Amount",
        "Proposed EMI",
        "Projected FOIR %",
        "ROI Band",
        "LTV Band",
        "FOIR Band",
        "Remarks",
      ],
      matches.map((m) => [
        m.lender.name,
        m.status,
        m.eligibleAmount,
        m.proposedEmi,
        m.projectedFoir,
        m.rateRange,
        m.ltvRange,
        m.foirRange,
        m.reasons.join("; "),
      ])
    );
  };

  const handleExportMaster = () => {
    exportToCSV(
      "lender-master-comparison.csv",
      [
        "Company / Lender",
        "Product View",
        "Property Type View",
        "Loan Amount / Ticket Size",
        "Tenure",
        "ROI / Interest Rate",
        "LTV",
        "FOIR",
        "Min CIBIL",
        "Cities / States",
        "Loan Programs",
      ],
      filteredMasterLenders.map((l) => [
        l.name,
        activeCompareProduct || "Default / All",
        activeCompareProp || "Default / All",
        formatLenderTicket(l),
        formatLenderTenure(l),
        formatLenderRate(l, activeCompareProduct),
        formatLenderLtv(l, activeCompareProduct, activeCompareProp),
        formatLenderFoir(l, activeCompareProduct),
        l.minCibil > 0 ? l.minCibil : "to verify",
        l.coverageAreas || "to verify",
        l.loanTypes.length > 0 ? l.loanTypes.join(", ") : "to verify",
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
          Check every customer against all lenders in the lender master.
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
            label="Loan required (₹)"
            value={requestedStr}
            onChange={setRequestedStr}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Tenure (months)
            </label>
            <input
              type="number"
              min="1"
              max="480"
              value={tenureMonthsStr}
              onChange={(e) => setTenureMonthsStr(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <AmountInput
            id="match-income"
            label="Monthly income (₹)"
            value={incomeStr}
            onChange={setIncomeStr}
          />

          <AmountInput
            id="match-existing"
            label="Existing EMIs per month (₹)"
            value={existingEmiStr}
            onChange={setExistingEmiStr}
          />

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              CIBIL score
            </label>
            <input
              type="number"
              min="300"
              max="900"
              value={cibilStr}
              onChange={(e) => setCibilStr(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              City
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
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Properties offered as security */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-700">
            Properties offered as security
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
          <div className="text-xs font-semibold text-slate-700">
            Documents the customer has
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
            onClick={() => setHasSearched(true)}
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
              Fill in the customer profile and select Find matching lenders.
            </div>
          ) : lenders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              No lenders in the master yet.
            </div>
          ) : (
            (() => {
              const eligibleCount = matches.filter(
                (m) => m.status === "Eligible"
              ).length;
              const conditionalCount = matches.filter(
                (m) => m.status === "Conditional"
              ).length;
              const ineligibleCount = matches.filter(
                (m) => m.status === "Ineligible"
              ).length;

              return (
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Ranked Lender Matches
                      </h3>
                      <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                        {eligibleCount} Eligible
                      </span>
                      <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 font-mono tabular-nums">
                        {conditionalCount} Conditional
                      </span>
                      {ineligibleCount > 0 && (
                        <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 font-mono tabular-nums">
                          {ineligibleCount} Ineligible
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 no-print">
                      {matches.length >= 2 && (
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
                        disabled={selectedOfferMatches.length === 0}
                        onClick={() => setShowOfferPdf(true)}
                        title="Select 1 to 4 lenders to generate a branded comparison PDF"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#183f7e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#133264] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>
                          Offer PDF
                          {selectedOfferMatches.length > 0
                            ? ` (${selectedOfferMatches.length})`
                            : ""}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="ld-table">
                      <thead>
                        <tr>
                          <th className="w-10 text-center no-print">PDF</th>
                          <th>Lender</th>
                          <th>Match</th>
                          <th>ROI</th>
                          <th>LTV</th>
                          <th>FOIR</th>
                          <th>Remarks / Pass-Fail Reasons</th>
                          <th className="text-right no-print">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {matches.map((m) => {
                          const isChecked = selectedOfferIds.includes(
                            m.lender.id
                          );
                          const disableCheck =
                            !isChecked && selectedOfferIds.length >= 4;
                          const badgeClass =
                            m.status === "Eligible"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : m.status === "Conditional"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-red-200 bg-red-50 text-red-700";

                          return (
                            <tr
                              key={m.lender.id}
                              className={isChecked ? "bg-[#f6f9ff]" : ""}
                            >
                              <td className="text-center no-print">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={disableCheck}
                                  onChange={() =>
                                    toggleOfferSelect(m.lender.id)
                                  }
                                  aria-label={`Select ${m.lender.name} for Offer PDF`}
                                  title={
                                    disableCheck
                                      ? "Maximum 4 banks per Offer PDF"
                                      : "Include in Customer Offer Comparison PDF"
                                  }
                                  className="w-4 h-4 accent-[#183f7e] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                                />
                              </td>
                              <td>
                                <div className="font-semibold text-slate-900">
                                  {m.lender.name}
                                </div>
                                {(m.eligibleAmount > 0 ||
                                  m.proposedEmi > 0) && (
                                  <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                                    {m.eligibleAmount > 0
                                      ? `Up to ${formatINR(m.eligibleAmount)}`
                                      : ""}
                                    {m.eligibleAmount > 0 && m.proposedEmi > 0
                                      ? " · "
                                      : ""}
                                    {m.proposedEmi > 0
                                      ? `EMI ${formatINR(m.proposedEmi)}/mo`
                                      : ""}
                                  </div>
                                )}
                              </td>
                              <td>
                                <span
                                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${badgeClass}`}
                                >
                                  {m.status}
                                </span>
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                {m.rateRange}
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                {m.ltvRange}
                              </td>
                              <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                {m.foirRange}
                              </td>
                              <td className="text-xs text-slate-600 leading-relaxed">
                                {m.reasons.join(" · ")}
                              </td>
                              <td className="text-right no-print whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCreateApplicationFromMatch(
                                      m,
                                      requestedAmount || m.eligibleAmount,
                                      cibilScore,
                                      monthlyIncome,
                                      tenureYears ||
                                        m.lender.maxTenureYears ||
                                        20,
                                      loanType
                                    )
                                  }
                                  className="inline-flex items-center justify-center rounded-md border border-[#c7dbfc] bg-[#eef4ff] px-3.5 py-1 text-xs font-semibold text-[#183f7e] hover:bg-[#dfeaff] transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  Apply
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>

      {/* Section 2: Lender master (owner only) matching Image 4 & Image 5 */}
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

      {/* Section 3: Lender comparison */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isOwner ? "3. Lender comparison" : "2. Lender comparison"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Filter by loan product or property type to compare product-specific ROI, LTV, and FOIR rules.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={masterSearch}
            onChange={(e) => setMasterSearch(e.target.value)}
            placeholder="Search lender, city, product, condition"
            className="w-full sm:w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <select
            value={compareProduct}
            onChange={(e) => setCompareProduct(e.target.value)}
            aria-label="Filter comparison by loan product"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="all">All loan products</option>
            {LOAN_PRODUCTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={comparePropertyType}
            onChange={(e) => setComparePropertyType(e.target.value)}
            aria-label="Filter comparison by property type"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="all">All property types</option>
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={filteredMasterLenders.length === 0}
            onClick={handleExportMaster}
            className="rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-4 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] disabled:opacity-50 cursor-pointer"
          >
            Export lenders (Excel CSV)
          </button>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="ld-table">
            <thead>
              <tr>
                <th>Company / Lender</th>
                <th>Loan Amount / Ticket Size</th>
                <th>Tenure</th>
                <th>ROI / Interest Rate</th>
                <th>LTV</th>
                <th>FOIR</th>
                <th>Loan Programs</th>
              </tr>
            </thead>
            <tbody>
              {filteredMasterLenders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-sm text-slate-500 py-5">
                    No lenders available for this filter.
                  </td>
                </tr>
              ) : (
                filteredMasterLenders.map((l) => {
                  const prodPolicyEntries = Object.entries(
                    l.productPolicies || {}
                  );
                  const propLtvEntries = Object.entries(
                    (activeCompareProduct &&
                      l.productPolicies?.[activeCompareProduct]?.propertyLtvs) ||
                      l.propertyLtvs ||
                      {}
                  );

                  return (
                    <tr key={l.id}>
                      <td>
                        <div className="font-bold text-slate-900 uppercase">
                          {l.name}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-emerald-700">
                          {l.active ? "Verified" : "Paused"}
                        </div>
                        {l.coverageAreas && (
                          <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-2 max-w-[240px]">
                            {l.coverageAreas}
                          </div>
                        )}
                        {isOwner && (
                          <div className="mt-2 flex items-center gap-2 no-print">
                            <button
                              type="button"
                              onClick={() => setLenderDraft(lenderToDraft(l))}
                              className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-xs font-medium text-[#20519a] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLender(l.id)}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {formatLenderTicket(l)}
                      </td>
                      <td className="text-slate-700 whitespace-nowrap">
                        {formatLenderTenure(l)}
                      </td>
                      <td className="font-mono tabular-nums text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderRate(l, activeCompareProduct)}
                        </div>
                        {!activeCompareProduct && prodPolicyEntries.length > 0 && (
                          <div className="mt-1 space-y-0.5 text-[11px] font-sans text-slate-500">
                            {prodPolicyEntries.map(([prod, pol]) =>
                              pol.minRate > 0 || pol.maxRate > 0 ? (
                                <div key={prod}>
                                  {prod}: {formatBandRange(pol.minRate, pol.maxRate)}
                                </div>
                              ) : null
                            )}
                          </div>
                        )}
                      </td>
                      <td className="font-mono tabular-nums text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderLtv(
                            l,
                            activeCompareProduct,
                            activeCompareProp
                          )}
                        </div>
                        {!activeCompareProp && propLtvEntries.length > 0 && (
                          <div className="mt-1 space-y-0.5 text-[11px] font-sans text-slate-500">
                            {propLtvEntries.map(([propType, pLtv]) => (
                              <div key={propType}>
                                {propType}:{" "}
                                {formatBandRange(pLtv.minLtv, pLtv.maxLtv)}
                              </div>
                            ))}
                          </div>
                        )}
                        {!activeCompareProduct &&
                          !activeCompareProp &&
                          prodPolicyEntries.length > 0 && (
                            <div className="mt-1 space-y-0.5 text-[11px] font-sans text-slate-500">
                              {prodPolicyEntries.map(([prod, pol]) =>
                                pol.minLtv > 0 || pol.maxLtv > 0 ? (
                                  <div key={prod}>
                                    {prod}:{" "}
                                    {formatBandRange(pol.minLtv, pol.maxLtv)}
                                  </div>
                                ) : null
                              )}
                            </div>
                          )}
                      </td>
                      <td className="font-mono tabular-nums text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderFoir(l, activeCompareProduct)}
                        </div>
                        {!activeCompareProduct && prodPolicyEntries.length > 0 && (
                          <div className="mt-1 space-y-0.5 text-[11px] font-sans text-slate-500">
                            {prodPolicyEntries.map(([prod, pol]) =>
                              pol.minFoir > 0 || pol.maxFoir > 0 ? (
                                <div key={prod}>
                                  {prod}:{" "}
                                  {formatBandRange(pol.minFoir, pol.maxFoir)}
                                </div>
                              ) : null
                            )}
                          </div>
                        )}
                      </td>
                      <td className="text-xs text-slate-700 max-w-xs">
                        <div>
                          {l.loanTypes.length > 0
                            ? l.loanTypes.join(", ")
                            : "to verify"}
                        </div>
                        {l.processingFeeNote && (
                          <div className="mt-1 text-[11px] text-slate-600">
                            Fee: {l.processingFeeNote}
                          </div>
                        )}
                        {l.notes && (
                          <div className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                            {l.notes}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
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
