import { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  Download,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatDateShort,
  PLAN_FEATURES,
  SUBSCRIPTION_PLANS,
  type SubscriptionAccessInfo,
} from "../../lib/subscription-data";
import type {
  BillingSettings,
  PaidSubscriptionPlan,
  SubscriptionPaymentMethod,
  SubscriptionRecord,
  SubscriptionRequest,
  UserProfile,
} from "../../types/loandesk";

interface SubscriptionScreenProps {
  profile: UserProfile;
  subscription: SubscriptionRecord | null;
  access: SubscriptionAccessInfo;
  requests: SubscriptionRequest[];
  billingSettings: BillingSettings;
  isPaywall?: boolean;
  onSubmitRequest: (params: {
    plan: PaidSubscriptionPlan;
    paymentMethod: SubscriptionPaymentMethod;
    paymentReference: string;
  }) => Promise<void>;
  onOpenBackup?: () => void;
}

export function SubscriptionScreen({
  profile,
  subscription,
  access,
  requests,
  billingSettings,
  isPaywall = false,
  onSubmitRequest,
  onOpenBackup,
}: SubscriptionScreenProps) {
  const [selectedPlan, setSelectedPlan] = useState<PaidSubscriptionPlan>("yearly");
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<SubscriptionPaymentMethod>("UPI");
  const [paymentRef, setPaymentRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const pendingRequest = requests.find((r) => r.status === "pending");
  const planDef = SUBSCRIPTION_PLANS[selectedPlan];
  const hasPaymentInstructions = Boolean(
    billingSettings.upiId.trim() || billingSettings.bankDetails.trim()
  );
  const upiIdTrim = billingSettings.upiId.trim();
  const upiPayHref = upiIdTrim
    ? `upi://pay?pa=${encodeURIComponent(upiIdTrim)}&pn=${encodeURIComponent(
        billingSettings.businessName.trim() || "Loan Desk"
      )}&am=${encodeURIComponent(String(planDef.priceInr))}&cu=INR&tn=${encodeURIComponent(
        `Loan Desk ${planDef.name}`
      )}`
    : "";

  useEffect(() => {
    if (!paymentModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPaymentModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paymentModalOpen]);

  const handleSelectPlanAndOpenPayment = (planId: PaidSubscriptionPlan) => {
    setSelectedPlan(planId);
    setError("");
    setNotice("");
    setPaymentModalOpen(true);
  };

  const handleCopyUpi = async () => {
    if (!upiIdTrim) return;
    try {
      await navigator.clipboard.writeText(upiIdTrim);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      try {
        const el = document.createElement("textarea");
        el.value = upiIdTrim;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 1800);
      } catch {
        // Ignore if copy is blocked
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const refTrim = paymentRef.trim();
    if (!refTrim) {
      setError("Please enter your UPI UTR / transaction reference or payment note.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitRequest({
        plan: selectedPlan,
        paymentMethod,
        paymentReference: refTrim,
      });
      setPaymentRef("");
      setNotice(
        `Request for ${planDef.name} (₹${planDef.priceInr.toLocaleString("en-IN")}) submitted. Your plan will activate once the workspace owner verifies your payment.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit subscription request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const expiryText =
    access.expiresAtMs > 0 ? formatDateShort(subscription?.expiresAt) : "—";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isPaywall ? "Activate Your Loan Desk Subscription" : "Subscription & Billing"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isPaywall
              ? "Your access period has ended. Choose a Monthly or Yearly plan below to continue managing loan applications, lender matching, and PDF reports."
              : "Simple transparent pricing for Loan Desk advisors. Choose Monthly (₹999/mo) or save ₹1,989 with the Yearly plan (₹9,999/yr)."}
          </p>
        </div>

        {onOpenBackup && isPaywall && (
          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export My Backup
          </button>
        )}
      </div>

      {/* Current Plan Summary */}
      <div
        className={`rounded-xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          isPaywall
            ? "border-amber-300 bg-amber-50/70"
            : access.isActivePaid
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-blue-200 bg-blue-50/50"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isPaywall
                ? "bg-amber-100 text-amber-800"
                : access.isActivePaid
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-blue-100 text-[#20519a]"
            }`}
          >
            {isPaywall ? (
              <Lock className="w-5 h-5" />
            ) : access.isActivePaid ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Clock className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              {access.planLabel}{" "}
              <span
                className={`ml-1.5 text-xs font-semibold ${
                  access.isActivePaid
                    ? "text-emerald-700"
                    : access.isTrial
                      ? "text-[#20519a]"
                      : "text-amber-800"
                }`}
              >
                · {access.statusLabel}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Account: {profile.email}
              {expiryText !== "—" && (
                <>
                  {" · "}
                  {access.hasAccess ? "Valid until" : "Ended on"}{" "}
                  <strong className="font-mono text-slate-900">{expiryText}</strong>
                </>
              )}
              {access.hasAccess && !access.isOwnerBypass && (
                <>
                  {" · "}
                  <strong className="font-mono text-slate-900">
                    {access.daysRemaining} day{access.daysRemaining === 1 ? "" : "s"} left
                  </strong>
                </>
              )}
            </p>
          </div>
        </div>

        {pendingRequest && (
          <div className="rounded-lg border border-blue-200 bg-white px-3.5 py-2 text-xs text-slate-700">
            Pending approval:{" "}
            <strong className="text-[#183661]">
              {pendingRequest.plan === "yearly" ? "Yearly (₹9,999)" : "Monthly (₹999)"}
            </strong>{" "}
            · Ref{" "}
            <span className="font-mono text-slate-900">
              {pendingRequest.paymentReference}
            </span>
          </div>
        )}
      </div>

      {/* Pricing Cards: Monthly ₹999 vs Yearly ₹9,999 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(["monthly", "yearly"] as const).map((planId) => {
          const def = SUBSCRIPTION_PLANS[planId];
          const isSelected = selectedPlan === planId;
          const isYearly = planId === "yearly";
          return (
            <button
              key={planId}
              type="button"
              onClick={() => handleSelectPlanAndOpenPayment(planId)}
              className={`text-left rounded-xl border-2 p-6 transition-all cursor-pointer relative ${
                isSelected
                  ? "border-[#20519a] bg-white shadow-sm ring-2 ring-[#20519a]/10"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{def.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{def.description}</p>
                </div>
                {def.badge && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                    <Sparkles className="w-3 h-3" />
                    {def.badge}
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900">
                  ₹{def.priceInr.toLocaleString("en-IN")}
                </span>
                <span className="text-sm font-medium text-slate-500">
                  {def.periodLabel}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-600 font-medium">
                {isYearly
                  ? "Equivalent to ₹833/month · billed ₹9,999 annually (365 days)"
                  : "Billed ₹999 every 30 days · cancel or upgrade anytime"}
              </p>

              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                {PLAN_FEATURES.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-slate-700"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div
                className={`mt-5 w-full rounded-lg px-4 py-2 text-center text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-[#20519a] text-white"
                    : "border border-slate-300 bg-slate-50 text-slate-700"
                }`}
              >
                {isSelected
                  ? `Pay for ${def.name} (₹${def.priceInr.toLocaleString("en-IN")})`
                  : `Choose ${def.name}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Checkout / Payment Reference Request Section */}
      {!access.isOwnerBypass && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Payment Instructions */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#20519a]" />
              <h3 className="text-sm font-bold text-slate-900">
                Payment Instructions
              </h3>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Amount Payable
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#183661]">
                ₹{planDef.priceInr.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-slate-600">
                {planDef.name} · {planDef.billingCycleDays} days access
              </div>
            </div>

            {hasPaymentInstructions ? (
              <div className="space-y-3 text-xs">
                {billingSettings.businessName && (
                  <div>
                    <div className="text-slate-500">Payee / Business Name</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {billingSettings.businessName}
                    </div>
                  </div>
                )}

                {billingSettings.upiId && (
                  <div>
                    <div className="text-slate-500">UPI ID</div>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <span className="font-mono font-semibold text-slate-900 break-all">
                        {billingSettings.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedUpi ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}

                {billingSettings.bankDetails && (
                  <div>
                    <div className="text-slate-500">Bank Transfer Details</div>
                    <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-800 rounded-lg border border-slate-200 bg-slate-50 p-3">
                      {billingSettings.bankDetails}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                Complete your payment directly with the Loan Desk administrator
                and submit your transaction reference or payment note on the
                right to activate your plan.
              </p>
            )}

            {(billingSettings.supportPhone || billingSettings.supportEmail) && (
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-slate-700">Billing Support</div>
                {billingSettings.supportPhone && (
                  <div className="font-mono">{billingSettings.supportPhone}</div>
                )}
                {billingSettings.supportEmail && (
                  <div>{billingSettings.supportEmail}</div>
                )}
              </div>
            )}
          </div>

          {/* Submit Request Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Submit Payment Reference to Activate / Renew
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                After transferring ₹{planDef.priceInr.toLocaleString("en-IN")},
                enter your UTR / reference number below. Your subscription will be
                verified and activated by the workspace owner.
              </p>
            </div>

            {notice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed">
                {notice}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed flex items-start justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError("")}
                  className="text-red-500 hover:text-red-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selected Plan
                </label>
                <select
                  value={selectedPlan}
                  onChange={(e) =>
                    setSelectedPlan(e.target.value as PaidSubscriptionPlan)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                >
                  <option value="monthly">Monthly Plan — ₹999 / 30 days</option>
                  <option value="yearly">
                    Yearly Plan — ₹9,999 / 365 days (Save ₹1,989)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as SubscriptionPaymentMethod)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer (NEFT/IMPS/RTGS)</option>
                  <option value="Card / Other">Card / Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI UTR / Transaction Reference ID
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. 435612349876 or NEFT ref"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                Renewing an active plan adds {planDef.billingCycleDays} days on top
                of your current expiry date.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#20519a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {submitting
                  ? "Submitting..."
                  : `Submit ₹${planDef.priceInr.toLocaleString("en-IN")} Request`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Request & Payment History */}
      {requests.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Subscription Request History
          </h3>
          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Plan</th>
                  <th className="num">Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Admin Note</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono tabular-nums text-slate-700">
                      {formatDateShort(r.createdAt)}
                    </td>
                    <td className="font-medium text-slate-900 capitalize">
                      {r.plan} ({r.billingCycleDays}d)
                    </td>
                    <td className="num text-slate-900">
                      ₹{r.amountInr.toLocaleString("en-IN")}
                    </td>
                    <td className="text-slate-700">{r.paymentMethod}</td>
                    <td className="font-mono text-xs text-slate-800">
                      {r.paymentReference}
                    </td>
                    <td>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          r.status === "approved"
                            ? "text-emerald-700"
                            : r.status === "rejected"
                              ? "text-red-700"
                              : "text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="text-xs text-slate-600">
                      {r.adminNote || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Payment Details Modal opened directly on clicking Monthly / Yearly plan */}
      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          onClick={() => setPaymentModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Payment details"
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#20519a]" />
                  <span>{planDef.name} — Payment Details</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  ₹{planDef.priceInr.toLocaleString("en-IN")} for{" "}
                  {planDef.billingCycleDays} days access
                  {selectedPlan === "yearly" ? " (Save ₹1,989)" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Close payment details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Plan Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {(["monthly", "yearly"] as const).map((pid) => {
                const p = SUBSCRIPTION_PLANS[pid];
                const active = selectedPlan === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setSelectedPlan(pid);
                      setError("");
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-[#183661] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {p.name} · ₹{p.priceInr.toLocaleString("en-IN")}
                  </button>
                );
              })}
            </div>

            {access.isOwnerBypass && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-[#183661] leading-relaxed">
                <strong>Owner Preview:</strong> Your workspace owner account
                already has full access. Advisors see these exact payment
                details and submit their UTR below. You can update UPI or bank
                details in <strong>Owner dashboard → Billing Settings</strong>.
              </div>
            )}

            {/* Amount + Instructions */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Amount Payable
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-[#183661]">
                    ₹{planDef.priceInr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-xs text-slate-600">
                    {planDef.name} · {planDef.billingCycleDays} days access
                  </div>
                </div>

                {upiPayHref && (
                  <a
                    href={upiPayHref}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] transition-colors whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Pay via UPI App
                  </a>
                )}
              </div>

              {hasPaymentInstructions ? (
                <div className="space-y-3 text-xs border-t border-slate-200 pt-3">
                  {billingSettings.businessName && (
                    <div>
                      <div className="text-slate-500">Payee / Business Name</div>
                      <div className="font-semibold text-slate-900 mt-0.5 text-sm">
                        {billingSettings.businessName}
                      </div>
                    </div>
                  )}

                  {billingSettings.upiId && (
                    <div>
                      <div className="text-slate-500">UPI ID</div>
                      <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <span className="font-mono font-semibold text-slate-900 break-all">
                          {billingSettings.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedUpi ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  )}

                  {billingSettings.bankDetails && (
                    <div>
                      <div className="text-slate-500">Bank Transfer Details</div>
                      <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-800 rounded-lg border border-slate-200 bg-white p-3">
                        {billingSettings.bankDetails}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                  Complete your payment directly with the Loan Desk
                  administrator and submit your transaction reference or payment
                  note below to activate your plan.
                </p>
              )}

              {(billingSettings.supportPhone || billingSettings.supportEmail) && (
                <div className="pt-2.5 border-t border-slate-200 text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-semibold text-slate-700">
                    Billing Support:
                  </span>
                  {billingSettings.supportPhone && (
                    <span className="font-mono">
                      {billingSettings.supportPhone}
                    </span>
                  )}
                  {billingSettings.supportEmail && (
                    <span>{billingSettings.supportEmail}</span>
                  )}
                </div>
              )}
            </div>

            {/* Submit Reference Form inside modal */}
            {!access.isOwnerBypass ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {notice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed">
                    {notice}
                  </div>
                )}

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed flex items-start justify-between gap-2">
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={() => setError("")}
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(
                          e.target.value as SubscriptionPaymentMethod
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">
                        Bank Transfer (NEFT/IMPS/RTGS)
                      </option>
                      <option value="Card / Other">Card / Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      UPI UTR / Transaction Reference ID
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="e.g. 435612349876 or NEFT ref"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#20519a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting
                      ? "Submitting..."
                      : `Submit ₹${planDef.priceInr.toLocaleString("en-IN")} Request`}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="rounded-lg bg-[#20519a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
