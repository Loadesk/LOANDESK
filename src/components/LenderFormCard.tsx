import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AmountInput } from "./AmountInput";
import { parseAmountInput } from "../lib/loan-math";
import {
  CUSTOMER_PROFILES,
  LOAN_PRODUCTS,
  PROPERTY_TYPES,
  type Lender,
  type ProductPolicyOverride,
  type PropertyLtvOverride,
} from "../types/loandesk";

export interface PropertyLtvDraft {
  minLtv: string;
  maxLtv: string;
}

export interface ProductPolicyDraft {
  minRate: string;
  maxRate: string;
  minLtv: string;
  maxLtv: string;
  minFoir: string;
  maxFoir: string;
  propertyLtvs: Record<string, PropertyLtvDraft>;
}

export interface LenderDraft {
  id?: string;
  name: string;
  loanTypes: string[];
  employmentTypes: string[];
  minCibil: string;
  minMonthlyIncome: string;
  minFoir: string;
  maxFoir: string;
  minLtv: string;
  maxLtv: string;
  minLoanAmount: string;
  maxLoanAmount: string;
  minRate: string;
  maxRate: string;
  minTenureMonths: string;
  maxTenureMonths: string;
  coverageAreas: string;
  minVintageMonths: string;
  processingFeeNote: string;
  notes: string;
  productPolicies: Record<string, ProductPolicyDraft>;
  propertyLtvs: Record<string, PropertyLtvDraft>;
  active: boolean;
}

export const EMPTY_LENDER_DRAFT: LenderDraft = {
  name: "",
  loanTypes: [],
  employmentTypes: [],
  minCibil: "",
  minMonthlyIncome: "",
  minFoir: "",
  maxFoir: "",
  minLtv: "",
  maxLtv: "",
  minLoanAmount: "",
  maxLoanAmount: "",
  minRate: "",
  maxRate: "",
  minTenureMonths: "",
  maxTenureMonths: "",
  coverageAreas: "",
  minVintageMonths: "",
  processingFeeNote: "",
  notes: "",
  productPolicies: {},
  propertyLtvs: {},
  active: true,
};

function toPropertyLtvDraftMap(
  map?: Record<string, PropertyLtvOverride>
): Record<string, PropertyLtvDraft> {
  const out: Record<string, PropertyLtvDraft> = {};
  if (!map) return out;
  for (const [k, v] of Object.entries(map)) {
    out[k] = {
      minLtv: v.minLtv > 0 ? String(v.minLtv) : "",
      maxLtv: v.maxLtv > 0 ? String(v.maxLtv) : "",
    };
  }
  return out;
}

export function lenderToDraft(l: Lender): LenderDraft {
  const maxMonths =
    l.maxTenureMonths > 0
      ? l.maxTenureMonths
      : l.maxTenureYears > 0
        ? l.maxTenureYears * 12
        : 0;

  const productPolicies: Record<string, ProductPolicyDraft> = {};
  if (l.productPolicies) {
    for (const [prod, p] of Object.entries(l.productPolicies)) {
      productPolicies[prod] = {
        minRate: p.minRate > 0 ? String(p.minRate) : "",
        maxRate: p.maxRate > 0 ? String(p.maxRate) : "",
        minLtv: p.minLtv > 0 ? String(p.minLtv) : "",
        maxLtv: p.maxLtv > 0 ? String(p.maxLtv) : "",
        minFoir: p.minFoir > 0 ? String(p.minFoir) : "",
        maxFoir: p.maxFoir > 0 ? String(p.maxFoir) : "",
        propertyLtvs: toPropertyLtvDraftMap(p.propertyLtvs),
      };
    }
  }

  return {
    id: l.id,
    name: l.name,
    loanTypes: l.loanTypes || [],
    employmentTypes: l.employmentTypes || [],
    minCibil: l.minCibil > 0 ? String(l.minCibil) : "",
    minMonthlyIncome: l.minMonthlyIncome > 0 ? String(l.minMonthlyIncome) : "",
    minFoir: l.minFoir > 0 ? String(l.minFoir) : "",
    maxFoir: l.maxFoir > 0 ? String(l.maxFoir) : "",
    minLtv: l.minLtv > 0 ? String(l.minLtv) : "",
    maxLtv: l.maxLtv > 0 ? String(l.maxLtv) : "",
    minLoanAmount: l.minLoanAmount > 0 ? String(l.minLoanAmount) : "",
    maxLoanAmount: l.maxLoanAmount > 0 ? String(l.maxLoanAmount) : "",
    minRate: l.minRate > 0 ? String(l.minRate) : "",
    maxRate: l.maxRate > 0 ? String(l.maxRate) : "",
    minTenureMonths: l.minTenureMonths > 0 ? String(l.minTenureMonths) : "",
    maxTenureMonths: maxMonths > 0 ? String(maxMonths) : "",
    coverageAreas: l.coverageAreas || "",
    minVintageMonths: l.minVintageMonths > 0 ? String(l.minVintageMonths) : "",
    processingFeeNote: l.processingFeeNote || "",
    notes: l.notes || "",
    productPolicies,
    propertyLtvs: toPropertyLtvDraftMap(l.propertyLtvs),
    active: l.active,
  };
}

function parsePropertyLtvDraftMap(
  map: Record<string, PropertyLtvDraft>
): Record<string, PropertyLtvOverride> {
  const out: Record<string, PropertyLtvOverride> = {};
  for (const [k, v] of Object.entries(map)) {
    const minLtv = Number(v.minLtv) || 0;
    const maxLtv = Number(v.maxLtv) || 0;
    if (minLtv > 0 || maxLtv > 0) {
      out[k] = { minLtv, maxLtv };
    }
  }
  return out;
}

interface LenderFormCardProps {
  draft: LenderDraft;
  onChange: (next: LenderDraft) => void;
  onSubmit: (
    data: Omit<Lender, "id" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onCancel: () => void;
}

export function LenderFormCard({
  draft,
  onChange,
  onSubmit,
  onCancel,
}: LenderFormCardProps) {
  const [saving, setSaving] = useState(false);
  const [showProductOverrides, setShowProductOverrides] = useState(
    Object.keys(draft.productPolicies).length > 0
  );
  const [showPropertyLtvs, setShowPropertyLtvs] = useState(
    Object.keys(draft.propertyLtvs).length > 0
  );
  const [expandedProductPropLtv, setExpandedProductPropLtv] = useState<
    Record<string, boolean>
  >({});

  const toggleArr = (list: string[], value: string) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const getProductPolicy = (prod: string): ProductPolicyDraft =>
    draft.productPolicies[prod] || {
      minRate: "",
      maxRate: "",
      minLtv: "",
      maxLtv: "",
      minFoir: "",
      maxFoir: "",
      propertyLtvs: {},
    };

  const updateProductPolicy = (
    prod: string,
    patch: Partial<ProductPolicyDraft>
  ) => {
    const current = getProductPolicy(prod);
    onChange({
      ...draft,
      productPolicies: {
        ...draft.productPolicies,
        [prod]: { ...current, ...patch },
      },
    });
  };

  const updateProductPropertyLtv = (
    prod: string,
    propType: string,
    field: "minLtv" | "maxLtv",
    val: string
  ) => {
    const current = getProductPolicy(prod);
    const existingProp = current.propertyLtvs[propType] || {
      minLtv: "",
      maxLtv: "",
    };
    updateProductPolicy(prod, {
      propertyLtvs: {
        ...current.propertyLtvs,
        [propType]: { ...existingProp, [field]: val },
      },
    });
  };

  const updatePropertyLtv = (
    propType: string,
    field: "minLtv" | "maxLtv",
    val: string
  ) => {
    const current = draft.propertyLtvs[propType] || { minLtv: "", maxLtv: "" };
    onChange({
      ...draft,
      propertyLtvs: {
        ...draft.propertyLtvs,
        [propType]: { ...current, [field]: val },
      },
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setSaving(true);
    try {
      const maxMonths = Number(draft.maxTenureMonths) || 0;
      const productPolicies: Record<string, ProductPolicyOverride> = {};
      for (const prod of draft.loanTypes) {
        const p = draft.productPolicies[prod];
        if (!p) continue;
        const minRate = Number(p.minRate) || 0;
        const maxRate = Number(p.maxRate) || 0;
        const minLtv = Number(p.minLtv) || 0;
        const maxLtv = Number(p.maxLtv) || 0;
        const minFoir = Number(p.minFoir) || 0;
        const maxFoir = Number(p.maxFoir) || 0;
        const propLtvs = parsePropertyLtvDraftMap(p.propertyLtvs || {});
        if (
          minRate > 0 ||
          maxRate > 0 ||
          minLtv > 0 ||
          maxLtv > 0 ||
          minFoir > 0 ||
          maxFoir > 0 ||
          Object.keys(propLtvs).length > 0
        ) {
          productPolicies[prod] = {
            minRate,
            maxRate,
            minLtv,
            maxLtv,
            minFoir,
            maxFoir,
            ...(Object.keys(propLtvs).length > 0 ? { propertyLtvs: propLtvs } : {}),
          };
        }
      }

      await onSubmit(
        {
          name: draft.name.trim(),
          loanTypes: draft.loanTypes,
          employmentTypes: draft.employmentTypes,
          minCibil: Number(draft.minCibil) || 0,
          minMonthlyIncome: parseAmountInput(draft.minMonthlyIncome),
          minFoir: Number(draft.minFoir) || 0,
          maxFoir: Number(draft.maxFoir) || 0,
          minLtv: Number(draft.minLtv) || 0,
          maxLtv: Number(draft.maxLtv) || 0,
          minLoanAmount: parseAmountInput(draft.minLoanAmount),
          maxLoanAmount: parseAmountInput(draft.maxLoanAmount),
          minRate: Number(draft.minRate) || 0,
          maxRate: Number(draft.maxRate) || 0,
          minTenureMonths: Number(draft.minTenureMonths) || 0,
          maxTenureMonths: maxMonths,
          maxTenureYears:
            maxMonths > 0 ? Math.round((maxMonths / 12) * 10) / 10 : 0,
          coverageAreas: draft.coverageAreas.trim(),
          minVintageMonths: Number(draft.minVintageMonths) || 0,
          processingFeeNote: draft.processingFeeNote.trim(),
          notes: draft.notes.trim(),
          productPolicies,
          propertyLtvs: parsePropertyLtvDraftMap(draft.propertyLtvs),
          active: draft.active,
        },
        draft.id
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-base font-bold text-slate-900">
          {draft.id ? "Edit lender" : "New lender"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-700">
          Company / Lender *
        </label>
        <input
          type="text"
          required
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
        <p className="text-[11px] text-slate-500">
          A value left blank shows as &quot;to verify&quot; in matching results.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AmountInput
          label="Minimum loan (₹)"
          value={draft.minLoanAmount}
          onChange={(v) => onChange({ ...draft, minLoanAmount: v })}
        />

        <AmountInput
          label="Maximum loan (₹)"
          value={draft.maxLoanAmount}
          onChange={(v) => onChange({ ...draft, maxLoanAmount: v })}
        />

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Minimum tenure (months)
          </label>
          <input
            type="number"
            min="0"
            max="600"
            value={draft.minTenureMonths}
            onChange={(e) =>
              onChange({ ...draft, minTenureMonths: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Maximum tenure (months)
          </label>
          <input
            type="number"
            min="0"
            max="600"
            value={draft.maxTenureMonths}
            onChange={(e) =>
              onChange({ ...draft, maxTenureMonths: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Lowest ROI (%) — default
          </label>
          <input
            type="number"
            step="0.05"
            min="0"
            max="50"
            value={draft.minRate}
            onChange={(e) => onChange({ ...draft, minRate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Highest ROI (%) — default
          </label>
          <input
            type="number"
            step="0.05"
            min="0"
            max="50"
            value={draft.maxRate}
            onChange={(e) => onChange({ ...draft, maxRate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Minimum LTV (%) — default
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="100"
            value={draft.minLtv}
            onChange={(e) => onChange({ ...draft, minLtv: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Maximum LTV (%) — default
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="100"
            value={draft.maxLtv}
            onChange={(e) => onChange({ ...draft, maxLtv: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Minimum FOIR (%) — default
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="200"
            value={draft.minFoir}
            onChange={(e) => onChange({ ...draft, minFoir: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Maximum FOIR (%) — default
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="200"
            value={draft.maxFoir}
            onChange={(e) => onChange({ ...draft, maxFoir: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Minimum CIBIL score
          </label>
          <input
            type="number"
            min="300"
            max="900"
            value={draft.minCibil}
            onChange={(e) => onChange({ ...draft, minCibil: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>

        <AmountInput
          label="Minimum monthly income (₹)"
          value={draft.minMonthlyIncome}
          onChange={(v) => onChange({ ...draft, minMonthlyIncome: v })}
        />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-700">
          Cities / states covered (comma separated, or Pan India)
        </label>
        <input
          type="text"
          value={draft.coverageAreas}
          onChange={(e) => onChange({ ...draft, coverageAreas: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700">Loan products</div>
        <div className="flex flex-wrap gap-2">
          {LOAN_PRODUCTS.map((product) => {
            const checked = draft.loanTypes.includes(product);
            return (
              <label
                key={product}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer select-none ${
                  checked
                    ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onChange({
                      ...draft,
                      loanTypes: toggleArr(draft.loanTypes, product),
                    })
                  }
                  className="accent-[#20519a]"
                />
                <span>{product}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Property-type LTV % overrides */}
      <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowPropertyLtvs((v) => !v)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div>
            <div className="text-xs font-bold text-slate-900">
              Property-type LTV % rules (optional)
            </div>
            <div className="text-[11px] text-slate-500">
              Set specific Min/Max LTV % for Residential, Commercial, Industrial, or Plot / Land. Blank uses the default LTV.
            </div>
          </div>
          {showPropertyLtvs ? (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showPropertyLtvs && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
            {PROPERTY_TYPES.map((propType) => {
              const row = draft.propertyLtvs[propType] || {
                minLtv: "",
                maxLtv: "",
              };
              return (
                <div
                  key={propType}
                  className="bg-white border border-slate-200 rounded-lg p-3 space-y-2"
                >
                  <div className="text-xs font-semibold text-slate-800">
                    {propType}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-500">
                        Min LTV (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={row.minLtv}
                        onChange={(e) =>
                          updatePropertyLtv(propType, "minLtv", e.target.value)
                        }
                        placeholder="Default"
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-500">
                        Max LTV (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={row.maxLtv}
                        onChange={(e) =>
                          updatePropertyLtv(propType, "maxLtv", e.target.value)
                        }
                        placeholder="Default"
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product-wise ROI, LTV & FOIR overrides */}
      {draft.loanTypes.length > 0 && (
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
          <button
            type="button"
            onClick={() => setShowProductOverrides((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <div className="text-xs font-bold text-slate-900">
                Product-wise ROI, LTV &amp; FOIR criteria (optional)
              </div>
              <div className="text-[11px] text-slate-500">
                Customize Lowest/Highest ROI %, Min/Max LTV %, and Min/Max FOIR % separately for Home Loan, LAP, or any selected product.
              </div>
            </div>
            {showProductOverrides ? (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>

          {showProductOverrides && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              {draft.loanTypes.map((prod) => {
                const p = getProductPolicy(prod);
                const propExpanded = Boolean(expandedProductPropLtv[prod]);
                return (
                  <div
                    key={prod}
                    className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#20519a]">
                        {prod}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProductPropLtv((prev) => ({
                            ...prev,
                            [prod]: !prev[prod],
                          }))
                        }
                        className="text-[11px] font-medium text-slate-600 hover:text-[#20519a] cursor-pointer"
                      >
                        {propExpanded
                          ? "Hide property-type LTV %"
                          : "+ Property-type LTV % for this product"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Lowest ROI (%)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          max="50"
                          value={p.minRate}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              minRate: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Highest ROI (%)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          max="50"
                          value={p.maxRate}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              maxRate: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Min LTV (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          value={p.minLtv}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              minLtv: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Max LTV (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          value={p.maxLtv}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              maxLtv: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Min FOIR (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="200"
                          value={p.minFoir}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              minFoir: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600">
                          Max FOIR (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="200"
                          value={p.maxFoir}
                          onChange={(e) =>
                            updateProductPolicy(prod, {
                              maxFoir: e.target.value,
                            })
                          }
                          placeholder="Default"
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    {propExpanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                        {PROPERTY_TYPES.map((propType) => {
                          const propRow = p.propertyLtvs?.[propType] || {
                            minLtv: "",
                            maxLtv: "",
                          };
                          return (
                            <div
                              key={propType}
                              className="rounded-md border border-slate-200 bg-slate-50 p-2 space-y-1.5"
                            >
                              <div className="text-[11px] font-semibold text-slate-700">
                                {propType}
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  max="100"
                                  value={propRow.minLtv}
                                  onChange={(e) =>
                                    updateProductPropertyLtv(
                                      prod,
                                      propType,
                                      "minLtv",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Min %"
                                  className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono tabular-nums"
                                />
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  max="100"
                                  value={propRow.maxLtv}
                                  onChange={(e) =>
                                    updateProductPropertyLtv(
                                      prod,
                                      propType,
                                      "maxLtv",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Max %"
                                  className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono tabular-nums"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700">
          Borrower profiles accepted
        </div>
        <div className="flex flex-wrap gap-2">
          {CUSTOMER_PROFILES.map((emp) => {
            const checked = draft.employmentTypes.includes(emp);
            return (
              <label
                key={emp}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer select-none ${
                  checked
                    ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onChange({
                      ...draft,
                      employmentTypes: toggleArr(draft.employmentTypes, emp),
                    })
                  }
                  className="accent-[#20519a]"
                />
                <span>{emp}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Processing fee note
          </label>
          <input
            type="text"
            value={draft.processingFeeNote}
            onChange={(e) =>
              onChange({ ...draft, processingFeeNote: e.target.value })
            }
            placeholder="e.g. 0.50% + GST"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Underwriting notes / conditions
          </label>
          <input
            type="text"
            value={draft.notes}
            onChange={(e) => onChange({ ...draft, notes: e.target.value })}
            placeholder="Special policy conditions"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(e) => onChange({ ...draft, active: e.target.checked })}
            className="accent-[#20519a]"
          />
          <span>Verified / Active in matching engine</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : draft.id ? "Update lender" : "Save lender"}
          </button>
        </div>
      </div>
    </form>
  );
}
