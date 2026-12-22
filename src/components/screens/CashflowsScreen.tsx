import { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { AmountInput } from "../AmountInput";
import { exportToCSV, formatINR, parseAmountInput } from "../../lib/loan-math";
import type { CashflowEntry } from "../../types/loandesk";

interface CashflowsScreenProps {
  cashflows: CashflowEntry[];
  onSave: (
    data: Omit<CashflowEntry, "id" | "userId" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function CashflowsScreen({
  cashflows,
  onSave,
  onDelete,
}: CashflowsScreenProps) {
  const [filter, setFilter] = useState<"all" | "inflow" | "outflow">("all");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Payout / Commission");
  const [kind, setKind] = useState<"inflow" | "outflow">("inflow");
  const [amountStr, setAmountStr] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const totals = useMemo(() => {
    const inflow = cashflows
      .filter((c) => c.kind === "inflow")
      .reduce((s, c) => s + c.amount, 0);
    const outflow = cashflows
      .filter((c) => c.kind === "outflow")
      .reduce((s, c) => s + c.amount, 0);
    return { inflow, outflow, net: inflow - outflow };
  }, [cashflows]);

  const filtered = cashflows.filter((c) =>
    filter === "all" ? true : c.kind === filter
  );

  const resetForm = () => {
    setTitle("");
    setCategory("Payout / Commission");
    setKind("inflow");
    setAmountStr("");
    setEntryDate("");
    setNotes("");
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !entryDate.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        category,
        kind,
        amount: parseAmountInput(amountStr),
        entryDate,
        applicationId: "",
        notes: notes.trim(),
      });
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      "loan-desk-cashflows.csv",
      ["Date", "Title", "Category", "Type", "Amount", "Notes"],
      filtered.map((c) => [
        c.entryDate,
        c.title,
        c.category,
        c.kind,
        c.amount,
        c.notes,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Cashflow &amp; Payout
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor lender commissions, subvention payouts, and advisory expenses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Inflows</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatINR(totals.inflow)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Outflows</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-700">
            {formatINR(totals.outflow)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Net Cashflow</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(totals.net)}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Description *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. HDFC Home Loan Payout"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Flow Type
              </label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as "inflow" | "outflow")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="inflow">Inflow (Credit)</option>
                <option value="outflow">Outflow (Debit)</option>
              </select>
            </div>

            <AmountInput
              label="Amount"
              value={amountStr}
              onChange={setAmountStr}
              placeholder="e.g. 42500"
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option>Payout / Commission</option>
                <option>Processing Fee</option>
                <option>Legal / Valuation</option>
                <option>Sub-broker Share</option>
                <option>Operating Expense</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Date *
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional reference or UTR"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : "Save Entry"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(["all", "inflow", "outflow"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  filter === tab
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No cashflow entries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th className="num">Amount</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono tabular-nums text-xs text-slate-600">
                      {c.entryDate}
                    </td>
                    <td>
                      <div className="font-medium text-slate-900">{c.title}</div>
                      {c.notes && (
                        <div className="text-xs text-slate-500">{c.notes}</div>
                      )}
                    </td>
                    <td className="text-xs text-slate-600">{c.category}</td>
                    <td>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          c.kind === "inflow" ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {c.kind}
                      </span>
                    </td>
                    <td className="num font-medium text-slate-900">
                      {formatINR(c.amount)}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(c.id)}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete ${c.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
