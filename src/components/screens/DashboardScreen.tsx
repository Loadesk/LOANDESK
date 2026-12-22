import { useMemo } from "react";
import { formatINR } from "../../lib/loan-math";
import type { LoanApplication } from "../../types/loandesk";

interface DashboardScreenProps {
  applications: LoanApplication[];
}

export function DashboardScreen({ applications }: DashboardScreenProps) {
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
    const appliedAmount = applications.reduce(
      (s, a) => s + (a.requestedAmount || 0),
      0
    );

    return { total, inProcess, sanctioned, appliedAmount };
  }, [applications]);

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Applied amount</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(stats.appliedAmount)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Recent applications
        </h2>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="ld-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-sm text-slate-500 py-4">
                    No applications added yet.
                  </td>
                </tr>
              ) : (
                applications.slice(0, 10).map((app) => (
                  <tr key={app.id}>
                    <td className="font-medium text-slate-900">
                      {app.applicantName}
                    </td>
                    <td className="text-slate-700">
                      {app.loanType}
                      {app.lenderName ? ` · ${app.lenderName}` : ""}
                    </td>
                    <td className="font-mono tabular-nums text-slate-900">
                      {formatINR(app.sanctionedAmount || app.requestedAmount)}
                    </td>
                    <td className="text-slate-700 font-medium">{app.stage}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
