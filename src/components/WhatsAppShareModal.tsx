import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, X } from "lucide-react";
import { calculateEMI, formatINR } from "../lib/loan-math";
import {
  buildWhatsAppUrl,
  formatLoanWhatsAppMessage,
  formatWhatsAppPhoneDisplay,
  type ShareScheduleMode,
  type WhatsAppLoanPayload,
} from "../lib/whatsapp-share";

interface WhatsAppShareModalProps {
  open: boolean;
  onClose: () => void;
  initialPayload: WhatsAppLoanPayload | null;
}

const MODE_OPTIONS: Array<{ id: ShareScheduleMode; label: string }> = [
  { id: "summary", label: "Summary Only" },
  { id: "yearly", label: "Yearly Schedule" },
  { id: "monthly12", label: "First 12 Months" },
];

export function WhatsAppShareModal({
  open,
  onClose,
  initialPayload,
}: WhatsAppShareModalProps) {
  const [phone, setPhone] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [rateStr, setRateStr] = useState("");
  const [tenureStr, setTenureStr] = useState("");
  const [mode, setMode] = useState<ShareScheduleMode>("yearly");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !initialPayload) return;
    const baseAmount =
      initialPayload.sanctionedAmount && initialPayload.sanctionedAmount > 0
        ? initialPayload.sanctionedAmount
        : initialPayload.requestedAmount;
    setPhone(initialPayload.mobile || "");
    setAmountStr(baseAmount > 0 ? String(Math.round(baseAmount)) : "");
    setRateStr(
      initialPayload.interestRate > 0 ? String(initialPayload.interestRate) : ""
    );
    setTenureStr(
      initialPayload.tenureMonths > 0 ? String(initialPayload.tenureMonths) : ""
    );
    setMode(
      baseAmount > 0 && initialPayload.tenureMonths > 0 ? "yearly" : "summary"
    );
    setCopied(false);
  }, [open, initialPayload]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const parsedAmount = Math.max(0, Number(amountStr) || 0);
  const parsedRate = Math.max(0, Number(rateStr) || 0);
  const parsedTenure = Math.max(0, Math.round(Number(tenureStr) || 0));

  const emiStats = useMemo(() => {
    if (parsedAmount <= 0 || parsedTenure <= 0) return null;
    return calculateEMI(parsedAmount, parsedRate, parsedTenure);
  }, [parsedAmount, parsedRate, parsedTenure]);

  const effectivePayload = useMemo<WhatsAppLoanPayload | null>(() => {
    if (!initialPayload) return null;
    const usingSanctioned = Boolean(
      initialPayload.sanctionedAmount && initialPayload.sanctionedAmount > 0
    );
    return {
      ...initialPayload,
      mobile: phone,
      requestedAmount: usingSanctioned
        ? initialPayload.requestedAmount
        : parsedAmount,
      sanctionedAmount: usingSanctioned ? parsedAmount : undefined,
      interestRate: parsedRate,
      tenureMonths: parsedTenure,
    };
  }, [initialPayload, phone, parsedAmount, parsedRate, parsedTenure]);

  const message = useMemo(() => {
    if (!effectivePayload) return "";
    return formatLoanWhatsAppMessage(effectivePayload, mode);
  }, [effectivePayload, mode]);

  const waUrl = useMemo(
    () => buildWhatsAppUrl(phone, message),
    [phone, message]
  );

  const formattedPhone = formatWhatsAppPhoneDisplay(phone);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = message;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (!open || !initialPayload) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-share-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-emerald-600 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="wa-share-title" className="text-base font-bold truncate">
                Share via WhatsApp
              </h2>
              <p className="text-xs text-emerald-50 truncate">
                {initialPayload.applicantName || "Client Loan Summary"}
                {initialPayload.loanType ? ` · ${initialPayload.loanType}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WhatsApp share dialog"
            className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Editable share parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                WhatsApp Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
              <p className="mt-1 text-[10px] text-slate-500 truncate">
                {formattedPhone
                  ? `Sending to ${formattedPhone}`
                  : "Optional (+91 auto-added for 10 digits)"}
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Loan Amount (₹)
              </label>
              <input
                type="number"
                min={0}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="2500000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 font-mono tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                ROI (% p.a.)
              </label>
              <input
                type="number"
                min={0}
                step="0.05"
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                placeholder="9.5"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 font-mono tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Tenure (Months)
              </label>
              <input
                type="number"
                min={0}
                value={tenureStr}
                onChange={(e) => setTenureStr(e.target.value)}
                placeholder="120"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 font-mono tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>

          {/* Live EMI summary strip */}
          {emiStats && emiStats.emi > 0 && (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  Monthly EMI
                </div>
                <div className="text-sm font-bold font-mono tabular-nums text-emerald-950">
                  {formatINR(emiStats.emi)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  Total Interest
                </div>
                <div className="text-sm font-bold font-mono tabular-nums text-emerald-950">
                  {formatINR(emiStats.totalInterest)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  Total Payable
                </div>
                <div className="text-sm font-bold font-mono tabular-nums text-emerald-950">
                  {formatINR(emiStats.totalPayment)}
                </div>
              </div>
            </div>
          )}

          {/* Mode toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Message Content
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === opt.id
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hint when rate missing for schedules */}
          {mode !== "summary" && parsedRate === 0 && parsedAmount > 0 && parsedTenure > 0 && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
              Enter an Interest Rate (% p.a.) above to calculate exact interest
              and principal breakup.
            </p>
          )}

          {/* Live message preview */}
          <div className="rounded-xl border border-slate-200 bg-[#e9f7ed]/60 p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-2">
              WhatsApp Message Preview
            </div>
            <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-800 max-h-60 overflow-y-auto bg-white rounded-lg border border-emerald-100 p-3 shadow-xs">
              {message}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Message
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Send on WhatsApp
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
