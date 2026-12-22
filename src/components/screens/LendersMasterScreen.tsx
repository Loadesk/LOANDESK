import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  EMPTY_LENDER_DRAFT,
  LenderFormCard,
  lenderToDraft,
  type LenderDraft,
} from "../LenderFormCard";
import {
  formatBandRange,
  formatLenderFoir,
  formatLenderLtv,
  formatLenderRate,
  formatLenderTenure,
  formatLenderTicket,
} from "../../lib/lender-matching";
import { LOAN_PRODUCTS, PROPERTY_TYPES, type Lender } from "../../types/loandesk";

interface LendersMasterScreenProps {
  lenders: Lender[];
  isOwner: boolean;
  onSave: (
    data: Omit<Lender, "id" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function LendersMasterScreen({
  lenders,
  isOwner,
  onSave,
  onDelete,
}: LendersMasterScreenProps) {
  const [draft, setDraft] = useState<LenderDraft | null>(null);
  const [searchName, setSearchName] = useState("");
  const [filterProduct, setFilterProduct] = useState("all");
  const [filterPropertyType, setFilterPropertyType] = useState("all");

  const activeProd = filterProduct === "all" ? undefined : filterProduct;
  const activeProp =
    filterPropertyType === "all" ? undefined : filterPropertyType;
  const needle = searchName.trim().toLowerCase();
  const visibleLenders = lenders.filter((l) => {
    if (needle && !l.name.toLowerCase().includes(needle)) {
      return false;
    }
    if (activeProd && !l.loanTypes.includes(activeProd)) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Lender Master
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isOwner
              ? "Only your prime owner account can add, edit or delete lenders. Every user sees this list and matches customers against it."
              : "Shared lender policy matrix maintained by the prime owner."}
          </p>
        </div>

        {isOwner && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...EMPTY_LENDER_DRAFT })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] border border-[#d6e4ff] px-3.5 py-2 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add lender</span>
            </button>
          </div>
        )}
      </div>

      {isOwner && draft && (
        <LenderFormCard
          draft={draft}
          onChange={setDraft}
          onSubmit={async (data, existingId) => {
            await onSave(data, existingId);
            setDraft(null);
          }}
          onCancel={() => setDraft(null)}
        />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
          placeholder="Search Company / Lender name..."
          aria-label="Search Company or Lender name"
          className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400"
        />

        <select
          value={filterProduct}
          onChange={(e) => setFilterProduct(e.target.value)}
          aria-label="Filter lender master by loan product"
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
          value={filterPropertyType}
          onChange={(e) => setFilterPropertyType(e.target.value)}
          aria-label="Filter lender master by property type"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
        >
          <option value="all">All property types</option>
          {PROPERTY_TYPES.map((pt) => (
            <option key={pt} value={pt}>
              {pt}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {visibleLenders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No lenders added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Company / Lender</th>
                  <th>Loan Amount / Ticket Size</th>
                  <th>Tenure</th>
                  <th>ROI / Interest Rate</th>
                  <th>LTV</th>
                  <th>FOIR</th>
                  <th>CIBIL</th>
                  <th>Loan Programs</th>
                  {isOwner && <th className="text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleLenders.map((l) => {
                  const prodPolicyEntries = Object.entries(
                    l.productPolicies || {}
                  );
                  const propLtvEntries = Object.entries(
                    (activeProd &&
                      l.productPolicies?.[activeProd]?.propertyLtvs) ||
                      l.propertyLtvs ||
                      {}
                  );

                  return (
                    <tr key={l.id}>
                      <td>
                        <div className="font-bold text-slate-900 uppercase">
                          {l.name}
                        </div>
                        <div className="text-xs font-semibold text-emerald-700 mt-0.5">
                          {l.active ? "Verified" : "Paused"}
                          {l.coverageAreas ? ` · ${l.coverageAreas}` : ""}
                        </div>
                        {l.processingFeeNote && (
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Fee: {l.processingFeeNote}
                          </div>
                        )}
                      </td>
                      <td className="font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                        {formatLenderTicket(l)}
                      </td>
                      <td className="text-xs text-slate-700 whitespace-nowrap">
                        {formatLenderTenure(l)}
                      </td>
                      <td className="font-mono tabular-nums text-xs text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderRate(l, activeProd)}
                        </div>
                        {!activeProd && prodPolicyEntries.length > 0 && (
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
                      <td className="font-mono tabular-nums text-xs text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderLtv(l, activeProd, activeProp)}
                        </div>
                        {!activeProp && propLtvEntries.length > 0 && (
                          <div className="mt-1 space-y-0.5 text-[11px] font-sans text-slate-500">
                            {propLtvEntries.map(([propType, pLtv]) => (
                              <div key={propType}>
                                {propType}:{" "}
                                {formatBandRange(pLtv.minLtv, pLtv.maxLtv)}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="font-mono tabular-nums text-xs text-slate-700">
                        <div className="whitespace-nowrap">
                          {formatLenderFoir(l, activeProd)}
                        </div>
                        {!activeProd && prodPolicyEntries.length > 0 && (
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
                      <td className="font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {l.minCibil > 0 ? `${l.minCibil}+` : "to verify"}
                      </td>
                      <td className="text-xs text-slate-700 max-w-xs">
                        <div>
                          {l.loanTypes.length > 0
                            ? l.loanTypes.join(", ")
                            : "to verify"}
                        </div>
                        {l.notes && (
                          <div className="mt-1 text-[11px] text-slate-500 line-clamp-3">
                            {l.notes}
                          </div>
                        )}
                      </td>
                      {isOwner && (
                        <td className="text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => setDraft(lenderToDraft(l))}
                            className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-xs font-medium text-[#20519a] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(l.id)}
                            aria-label={`Delete ${l.name}`}
                            className="text-slate-400 hover:text-red-600 cursor-pointer align-middle"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      )}
                    </tr>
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
