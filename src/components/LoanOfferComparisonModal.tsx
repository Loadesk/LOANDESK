import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDown,
  MessageCircle,
  Printer,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { getRequiredDocuments } from "../lib/document-matrix";
import { resolveEffectivePolicy } from "../lib/lender-matching";
import { calculateEMI, formatINR, parseAmountInput } from "../lib/loan-math";
import { generateOfferComparisonPdf } from "../lib/offer-comparison-pdf";
import { buildWhatsAppUrl } from "../lib/whatsapp-share";
import type { LenderMatchResult } from "../types/loandesk";

const BRANDING_STORAGE_KEY = "loandesk_offer_branding_v1";

interface AdvisoryBranding {
  firmName: string;
  advisorName: string;
  phone: string;
  email: string;
  officeCity: string;
}

const DEFAULT_BRANDING: AdvisoryBranding = {
  firmName: "Loan Advisory Services",
  advisorName: "",
  phone: "",
  email: "",
  officeCity: "Gujarat",
};

function loadBranding(): AdvisoryBranding {
  try {
    const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BRANDING };
    const parsed = JSON.parse(raw) as Partial<AdvisoryBranding>;
    return {
      firmName: typeof parsed.firmName === "string" ? parsed.firmName : DEFAULT_BRANDING.firmName,
      advisorName: typeof parsed.advisorName === "string" ? parsed.advisorName : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      officeCity: typeof parsed.officeCity === "string" ? parsed.officeCity : DEFAULT_BRANDING.officeCity,
    };
  } catch {
    return { ...DEFAULT_BRANDING };
  }
}

function saveBranding(b: AdvisoryBranding) {
  try {
    localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(b));
  } catch {
    // Ignore storage quota errors
  }
}

function mapEmploymentToConstitution(employmentType: string): string {
  switch (employmentType) {
    case "Salaried":
      return "Individual - Salaried";
    case "Self-employed Professional":
      return "Individual - Self-employed";
    case "Self-employed Business":
      return "Proprietorship";
    case "Company / LLP / Partnership":
      return "Private Limited Company";
    case "NRI":
      return "Individual - Salaried";
    default:
      return "Individual - Salaried";
  }
}

function formatTenureCompact(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "As per bank";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${months} Mo (${yrs}y ${rem}m)`;
  if (yrs > 0) return `${months} Mo (${yrs} ${yrs === 1 ? "Yr" : "Yrs"})`;
  return `${months} Mo`;
}

function formatTenureShort(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "—";
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${yrs}y ${rem}m`;
  if (yrs > 0) return `${yrs} ${yrs === 1 ? "Yr" : "Yrs"}`;
  return `${months} Mo`;
}

function formatTodayDate(): string {
  return new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDefaultRate(match: LenderMatchResult, loanType: string, propertyType?: string): number {
  const eff = resolveEffectivePolicy(match.lender, loanType, propertyType);
  if (eff.minRate > 0 && eff.maxRate > 0) {
    return Math.round(((eff.minRate + eff.maxRate) / 2) * 100) / 100;
  }
  return eff.minRate || eff.maxRate || 10.5;
}

function getDefaultHighlight(match: LenderMatchResult): string {
  if (match.status === "Basic Match") {
    const note = match.lender.notes?.trim();
    if (note && note.length <= 75) return note;
    return "Strong profile fit · All mandatory criteria passed";
  }
  if (match.status === "Conditional") {
    return "Subject to lender policy exception & final verification";
  }
  if (match.status === "Insufficient Data") {
    return "Complete missing data / policy checks before login";
  }
  return "Indicative comparison · Mandatory criterion not met";
}

interface BankOverride {
  amountStr: string;
  rateStr: string;
  feeNote: string;
  highlight: string;
}

interface ComputedOfferColumn {
  match: LenderMatchResult;
  amount: number;
  rate: number;
  tenureMonths: number;
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  ltvLabel: string;
  foirLabel: string;
  feeNote: string;
  highlight: string;
  badges: string[];
  isTopPick: boolean;
}

export interface LoanOfferComparisonModalProps {
  open: boolean;
  onClose: () => void;
  selectedMatches: LenderMatchResult[];
  loanType: string;
  employmentType: string;
  requestedAmount: number;
  tenureMonths: number;
  city: string;
  stateName: string;
  properties: Array<{ type: string; value: number }>;
  checkedDocs: string[];
}

export function LoanOfferComparisonModal({
  open,
  onClose,
  selectedMatches,
  loanType,
  employmentType,
  requestedAmount,
  tenureMonths,
  city,
  stateName,
  properties,
  checkedDocs,
}: LoanOfferComparisonModalProps) {
  const [branding, setBranding] = useState<AdvisoryBranding>(() => loadBranding());
  const [applicantName, setApplicantName] = useState("");
  const [applicantMobile, setApplicantMobile] = useState("");
  const [hideInternalRemarks, setHideInternalRemarks] = useState(true);
  const [customRecommendation, setCustomRecommendation] = useState("");
  const [recommendationDirty, setRecommendationDirty] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [copied, setCopied] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, BankOverride>>({});
  const [isPrinting, setIsPrinting] = useState(false);
  const [pdfState, setPdfState] = useState<"idle" | "saved" | "error">("idle");

  const primaryProp = properties.find((p) => p.value > 0) || properties[0];
  const totalPropValue = properties.reduce((sum, p) => sum + (p.value || 0), 0);

  // Initialize per-bank overrides when modal opens or selected lenders change
  useEffect(() => {
    if (!open) return;
    setOverrides((prev) => {
      const next: Record<string, BankOverride> = {};
      for (const m of selectedMatches) {
        const existing = prev[m.lender.id];
        if (existing) {
          next[m.lender.id] = existing;
          continue;
        }
        const defaultAmt =
          m.eligibleAmount > 0
            ? m.eligibleAmount
            : requestedAmount > 0
              ? requestedAmount
              : 0;
        const defaultRate = getDefaultRate(m, loanType, primaryProp?.type);
        next[m.lender.id] = {
          amountStr: defaultAmt > 0 ? defaultAmt.toLocaleString("en-IN") : "",
          rateStr: defaultRate > 0 ? String(defaultRate) : "",
          feeNote: m.lender.processingFeeNote?.trim() || "As per bank norms",
          highlight: getDefaultHighlight(m),
        };
      }
      return next;
    });
  }, [open, selectedMatches, loanType, primaryProp?.type, requestedAmount]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setRecommendationDirty(false);
      setCopied(false);
      setPdfState("idle");
      document.body.classList.remove("offer-pdf-printing");
      setIsPrinting(false);
    }
  }, [open]);

  // Persist branding preferences to localStorage
  useEffect(() => {
    saveBranding(branding);
  }, [branding]);

  const effectiveTenureMonths = useMemo(() => {
    if (tenureMonths > 0) return tenureMonths;
    const first = selectedMatches[0]?.lender;
    const firstMax =
      first && first.maxTenureMonths > 0
        ? first.maxTenureMonths
        : first && first.maxTenureYears > 0
          ? Math.round(first.maxTenureYears * 12)
          : 0;
    if (firstMax > 0) return Math.min(firstMax, 180);
    return 180;
  }, [tenureMonths, selectedMatches]);

  const columns = useMemo<ComputedOfferColumn[]>(() => {
    const raw = selectedMatches.map((m) => {
      const ov = overrides[m.lender.id];
      const amount = ov
        ? parseAmountInput(ov.amountStr)
        : m.eligibleAmount > 0
          ? m.eligibleAmount
          : requestedAmount;
      const rate = ov
        ? Math.max(0, Number(ov.rateStr) || 0)
        : getDefaultRate(m, loanType, primaryProp?.type);
      const maxLenderMonths =
        m.lender.maxTenureMonths > 0
          ? m.lender.maxTenureMonths
          : m.lender.maxTenureYears > 0
            ? Math.round(m.lender.maxTenureYears * 12)
            : effectiveTenureMonths;
      const colTenure = Math.min(effectiveTenureMonths, maxLenderMonths || effectiveTenureMonths);

      const emiResult =
        amount > 0 && colTenure > 0
          ? calculateEMI(amount, rate, colTenure)
          : { emi: 0, totalInterest: 0, totalPayment: 0 };

      const eff = resolveEffectivePolicy(m.lender, loanType, primaryProp?.type);
      const ltvLabel =
        eff.maxLtv > 0
          ? `${eff.maxLtv}%`
          : m.ltvRange.toLowerCase() !== "to verify"
            ? m.ltvRange
            : "To verify";
      const foirLabel =
        eff.maxFoir > 0
          ? `${eff.maxFoir}%`
          : m.foirRange.toLowerCase() !== "to verify"
            ? m.foirRange
            : "To verify";

      const feeNote = ov?.feeNote?.trim() || "As per bank norms";
      const highlight = ov?.highlight?.trim() || getDefaultHighlight(m);

      return {
        match: m,
        amount,
        rate,
        tenureMonths: colTenure,
        emi: Math.round(emiResult.emi),
        totalInterest: Math.round(emiResult.totalInterest),
        totalRepayment: Math.round(emiResult.totalPayment),
        ltvLabel,
        foirLabel,
        feeNote,
        highlight,
        badges: [] as string[],
        isTopPick: false,
      };
    });

    if (raw.length >= 2) {
      const validRates = raw.filter((c) => c.rate > 0);
      const minRate =
        validRates.length > 0 ? Math.min(...validRates.map((c) => c.rate)) : 0;

      const validEmis = raw.filter((c) => c.emi > 0);
      const minEmi =
        validEmis.length > 0 ? Math.min(...validEmis.map((c) => c.emi)) : 0;

      const validAmounts = raw.filter((c) => c.amount > 0);
      const maxAmt =
        validAmounts.length > 0
          ? Math.max(...validAmounts.map((c) => c.amount))
          : 0;
      const minAmt =
        validAmounts.length > 0
          ? Math.min(...validAmounts.map((c) => c.amount))
          : 0;

      for (const col of raw) {
        const isLowestRate = minRate > 0 && col.rate === minRate;
        const isLowestEmi = minEmi > 0 && col.emi === minEmi;
        const isHighestAmt = maxAmt > 0 && maxAmt > minAmt && col.amount === maxAmt;

        if (isLowestRate && isLowestEmi) {
          col.badges.push("Lowest ROI & EMI");
          col.isTopPick = true;
        } else if (isLowestRate) {
          col.badges.push("Lowest ROI");
          col.isTopPick = true;
        } else if (isLowestEmi) {
          col.badges.push("Lowest EMI");
        }
        if (isHighestAmt && !col.isTopPick) {
          col.badges.push("Highest Eligibility");
        }
      }
      if (!raw.some((c) => c.isTopPick) && raw[0]) {
        raw[0].isTopPick = true;
      }
    } else if (raw[0]) {
      raw[0].isTopPick = true;
    }

    return raw;
  }, [selectedMatches, overrides, loanType, primaryProp?.type, requestedAmount, effectiveTenureMonths]);

  // Auto-generate helpful recommendation text unless advisor edited it manually
  const autoRecommendation = useMemo(() => {
    if (columns.length === 0) return "";
    const top = columns.find((c) => c.isTopPick) || columns[0];
    const highestAmt = [...columns].sort((a, b) => b.amount - a.amount)[0];
    if (columns.length === 1) {
      return `Recommended: ${top.match.lender.name} at indicative ${top.rate}% p.a.${
        top.emi > 0 ? ` (est. EMI ${formatINR(top.emi)}/mo)` : ""
      }.`;
    }
    if (highestAmt && highestAmt.match.lender.id !== top.match.lender.id && highestAmt.amount > top.amount) {
      return `Recommended: ${top.match.lender.name} for the lowest rate (${top.rate}% p.a.) and long-term interest savings. Consider ${highestAmt.match.lender.name} if you need higher loan eligibility (up to ${formatINR(highestAmt.amount)}).`;
    }
    return `Recommended: ${top.match.lender.name} for the best overall rate (${top.rate}% p.a.)${
      top.emi > 0 ? ` and lowest EMI (${formatINR(top.emi)}/mo)` : ""
    } across the compared options.`;
  }, [columns]);

  const effectiveRecommendation = recommendationDirty
    ? customRecommendation
    : autoRecommendation;

  // Reuse existing document matrix for clean 2-column checklist
  const requiredDocsList = useMemo(() => {
    const constitution = mapEmploymentToConstitution(employmentType);
    const docs = getRequiredDocuments(loanType, constitution);
    return docs.slice(0, 8).map((d) => d.document);
  }, [loanType, employmentType]);

  const displayDocs = useMemo(() => {
    if (requiredDocsList.length > 0) return requiredDocsList;
    if (checkedDocs.length > 0) return checkedDocs.slice(0, 8);
    return [
      "PAN & Aadhaar Card",
      "Bank Statements (6–12 months)",
      "Income Proof / ITR & Financials",
      "Existing Loan Statements",
    ];
  }, [requiredDocsList, checkedDocs]);

  const whatsappMessage = useMemo(() => {
    const lines: string[] = [];
    const greetingName = applicantName.trim() || "Client";
    lines.push(`Hello ${greetingName},`);
    lines.push("");
    lines.push(`*Loan Offer Comparison — ${branding.firmName.trim() || "Loan Advisory"}*`);
    lines.push(`Product: ${loanType}`);
    if (requestedAmount > 0) lines.push(`Requested: ${formatINR(requestedAmount)}`);
    lines.push(`Tenure: ${formatTenureCompact(effectiveTenureMonths)}`);
    lines.push("------------------------");

    columns.forEach((col, i) => {
      const badge = col.badges.length > 0 ? ` (${col.badges.join(", ")})` : "";
      lines.push(`*${i + 1}. ${col.match.lender.name}${badge}*`);
      if (col.amount > 0) lines.push(`• Eligible: ${formatINR(col.amount)}`);
      lines.push(`• Rate: ${col.rate}% p.a.`);
      if (col.emi > 0) lines.push(`• Est. EMI: ${formatINR(col.emi)}/mo`);
      lines.push(`• LTV / FOIR: ${col.ltvLabel} / ${col.foirLabel}`);
      lines.push(`• Fee: ${col.feeNote}`);
      lines.push("");
    });

    if (effectiveRecommendation.trim()) {
      lines.push(`*Advisor Note:* ${effectiveRecommendation.trim()}`);
      lines.push("");
    }

    const contactParts = [branding.advisorName, branding.phone].filter((s) => s.trim());
    if (contactParts.length > 0) {
      lines.push(`Regards, ${contactParts.join(" · ")}`);
    }
    lines.push("_Indicative comparison subject to final bank credit, legal & technical appraisal._");
    return lines.join("\n");
  }, [
    applicantName,
    branding,
    loanType,
    requestedAmount,
    effectiveTenureMonths,
    columns,
    effectiveRecommendation,
  ]);

  const whatsappHref = useMemo(
    () => buildWhatsAppUrl(applicantMobile, whatsappMessage),
    [applicantMobile, whatsappMessage]
  );

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted iframes
    }
  };

  const handleDownloadPdf = () => {
    try {
      generateOfferComparisonPdf({
        firmName: branding.firmName.trim() || "Loan Advisory Services",
        brandingSubtitle,
        advisorName: branding.advisorName.trim(),
        dateText: formatTodayDate(),
        applicantName: applicantName.trim(),
        loanType,
        requestedAmount,
        tenureCompact: formatTenureCompact(effectiveTenureMonths),
        locationDisplay,
        employmentType,
        propertyDisplay,
        columns: columns.map((col) => ({
          lenderName: col.match.lender.name,
          status: col.match.status,
          badges: col.badges,
          isTopPick: col.isTopPick,
          amount: col.amount,
          rate: col.rate,
          tenureShort: formatTenureShort(col.tenureMonths),
          emi: col.emi,
          ltvLabel: col.ltvLabel,
          foirLabel: col.foirLabel,
          feeNote: col.feeNote,
          totalInterest: col.totalInterest,
          totalRepayment: col.totalRepayment,
          highlight: col.highlight,
          internalRemarks: col.match.reasons.join(" · "),
        })),
        recommendation: effectiveRecommendation.trim(),
        docs: displayDocs,
        hideInternalRemarks,
      });
      setPdfState("saved");
      setTimeout(() => setPdfState("idle"), 2500);
    } catch {
      setPdfState("error");
      setTimeout(() => setPdfState("idle"), 3000);
    }
  };

  const handlePrintPdf = () => {
    setIsPrinting(true);
    document.body.classList.add("offer-pdf-printing");

    const cleanup = () => {
      document.body.classList.remove("offer-pdf-printing");
      setIsPrinting(false);
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          window.print();
        } catch {
          cleanup();
        }
      });
    });
  };

  const updateOverride = (lenderId: string, patch: Partial<BankOverride>) => {
    setOverrides((prev) => ({
      ...prev,
      [lenderId]: {
        ...(prev[lenderId] || {
          amountStr: "",
          rateStr: "",
          feeNote: "",
          highlight: "",
        }),
        ...patch,
      },
    }));
  };

  if (!open || selectedMatches.length === 0) return null;

  const locationDisplay = [city.trim(), stateName.trim()]
    .filter(Boolean)
    .join(", ") || "—";
  const propertyDisplay =
    totalPropValue > 0
      ? `${primaryProp?.type || "Property"} (${formatINR(totalPropValue)})`
      : primaryProp?.type || "—";

  const brandingSubtitle = [
    branding.officeCity.trim(),
    branding.phone.trim(),
    branding.email.trim(),
  ]
    .filter(Boolean)
    .join("  |  ");

  // Reusable A4 Sheet JSX (used both in live modal preview AND in the clean print portal)
  const renderOfferSheet = (forPrint: boolean) => (
    <div
      className={`bg-white text-slate-900 ${
        forPrint
          ? "w-full p-0"
          : "rounded-xl border border-slate-200 shadow-lg p-5 sm:p-7"
      }`}
    >
      {/* Top Navy Header Band */}
      <div className="rounded-lg bg-[#183f7e] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-lg sm:text-xl font-bold tracking-tight uppercase leading-tight">
            {branding.firmName.trim() || "Loan Advisory Services"}
          </div>
          {brandingSubtitle && (
            <div className="mt-1 text-[11px] text-blue-100 leading-snug">
              {brandingSubtitle}
            </div>
          )}
        </div>
        <div className="text-left sm:text-right shrink-0">
          <div className="text-xs sm:text-sm font-bold tracking-wide uppercase">
            Loan Offer Comparison Sheet
          </div>
          <div className="mt-0.5 text-[11px] text-blue-100 font-mono tabular-nums">
            {formatTodayDate()}
          </div>
        </div>
      </div>

      {/* Customer Summary Card */}
      <div className="mt-4 rounded-lg border border-slate-300 overflow-hidden">
        <div className="bg-[#eef4ff] border-b border-slate-300 px-3.5 py-1.5 text-xs font-bold text-[#183f7e]">
          Customer Summary
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x-0 sm:divide-x divide-slate-200 text-xs">
          <div className="px-3 py-2 border-b border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Applicant
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {applicantName.trim() || "Valued Client"}
            </div>
          </div>
          <div className="px-3 py-2 border-b border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Loan Product
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {loanType}
            </div>
          </div>
          <div className="px-3 py-2 border-b border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Requested Amount
            </div>
            <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
              {requestedAmount > 0 ? formatINR(requestedAmount) : "—"}
            </div>
          </div>
          <div className="px-3 py-2 border-b border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Tenure
            </div>
            <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
              {formatTenureCompact(effectiveTenureMonths)}
            </div>
          </div>

          <div className="px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              City / Location
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {locationDisplay}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Profile
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {employmentType}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Property Security
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {propertyDisplay}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Prepared By
            </div>
            <div className="mt-0.5 font-semibold text-slate-900 truncate">
              {branding.advisorName.trim() || branding.firmName.trim() || "Advisor"}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Bank Comparison Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr>
              <th className="w-[24%] border border-slate-300 bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-600 align-bottom">
                Comparison Criteria
              </th>
              {columns.map((col) => (
                <th
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2.5 text-center align-top ${
                    col.isTopPick ? "bg-[#eef4ff]" : "bg-slate-50"
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    {col.match.lender.name}
                  </div>
                  {col.badges.length > 0 && (
                    <div className="mt-1 flex flex-wrap justify-center gap-1">
                      {col.badges.map((b) => (
                        <span
                          key={b}
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold leading-tight whitespace-nowrap ${
                            b.includes("ROI") || b.includes("EMI")
                              ? "bg-emerald-600 text-white"
                              : "bg-[#20519a] text-white"
                          }`}
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Match Status
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-semibold text-slate-800 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.match.status}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Max Eligible / Offered
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums font-semibold text-slate-900 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.amount > 0 ? formatINR(col.amount) : "To verify"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Indicative ROI (p.a.)
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums font-bold text-[#183f7e] ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.rate > 0 ? `${col.rate}%` : "To verify"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Estimated Monthly EMI
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums font-bold text-slate-900 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.emi > 0 ? `${formatINR(col.emi)}/mo` : "—"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Tenure Considered
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums text-slate-800 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {formatTenureShort(col.tenureMonths)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Max LTV / FOIR
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums text-slate-800 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.ltvLabel} / {col.foirLabel}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Processing Fee
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center text-slate-800 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.feeNote}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Total Interest Payable
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums text-slate-800 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.totalInterest > 0 ? formatINR(col.totalInterest) : "—"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2 font-semibold text-slate-700">
                Total Repayment
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2 text-center font-mono tabular-nums font-semibold text-slate-900 ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  {col.totalRepayment > 0 ? formatINR(col.totalRepayment) : "—"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50/70 px-3 py-2.5 font-semibold text-slate-700 align-top">
                Key Highlights
              </td>
              {columns.map((col) => (
                <td
                  key={col.match.lender.id}
                  className={`border border-slate-300 px-3 py-2.5 text-center text-[11px] leading-snug text-slate-700 align-top ${
                    col.isTopPick ? "bg-[#f6f9ff]" : ""
                  }`}
                >
                  <div>{col.highlight}</div>
                  {!hideInternalRemarks && col.match.reasons.length > 0 && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-200 text-[10px] text-slate-500">
                      {col.match.reasons.join(" · ")}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Advisor Recommendation Box */}
      {effectiveRecommendation.trim() && (
        <div className="mt-4 rounded-lg border border-[#c7dbfc] bg-[#eef4ff] px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#183f7e]">
            Advisor Recommendation
          </div>
          <p className="mt-1 text-xs text-slate-800 leading-relaxed">
            {effectiveRecommendation}
          </p>
        </div>
      )}

      {/* Documents Required 2-Column Checklist */}
      <div className="mt-4 rounded-lg border border-slate-300 overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-800">
          Documents Required ({loanType})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 px-4 py-3 text-[11px] text-slate-800">
          {displayDocs.map((doc) => (
            <div key={doc} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-snug">{doc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Disclaimer */}
      <div className="mt-4 pt-2.5 border-t border-slate-200 flex items-start justify-between gap-4 text-[10px] text-slate-500 leading-snug">
        <span>
          <strong>Disclaimer:</strong> Indicative comparison based on profile
          provided. Final sanction, ROI, and loan amount are subject to bank
          credit, legal, and technical appraisal.
        </span>
        <span className="font-mono whitespace-nowrap shrink-0">Page 1 of 1</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Screen Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-3 sm:p-5 no-print ld-modal-backdrop"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Loan Offer Comparison PDF Builder"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl bg-slate-100 border border-slate-200 shadow-2xl overflow-hidden ld-modal-panel"
        >
          {/* Modal Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border-b border-slate-200 px-5 py-3.5 shrink-0">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Customer Loan Offer Sheet ({columns.length}{" "}
                {columns.length === 1 ? "Bank" : "Banks"})
              </h2>
              <p className="text-xs text-slate-500">
                Customize details below and click Download PDF to save a crisp
                1-page A4 proposal.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowControls((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showControls ? "Hide controls" : "Edit details"}</span>
                {showControls ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handlePrintPdf}
                disabled={isPrinting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors ${
                  pdfState === "saved"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : pdfState === "error"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-[#183f7e] hover:bg-[#133264]"
                }`}
              >
                {pdfState === "saved" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                <span>
                  {pdfState === "saved"
                    ? "PDF Downloaded"
                    : pdfState === "error"
                      ? "Retry PDF"
                      : "Download PDF"}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close offer sheet modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Workspace Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {showControls && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="e.g. Ramesh K. Patel"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Customer Mobile (for WhatsApp)
                    </label>
                    <input
                      type="tel"
                      value={applicantMobile}
                      onChange={(e) => setApplicantMobile(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Your Firm Name (saved)
                    </label>
                    <input
                      type="text"
                      value={branding.firmName}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, firmName: e.target.value }))
                      }
                      placeholder="e.g. Patel Financial Advisory"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Advisor Name (saved)
                    </label>
                    <input
                      type="text"
                      value={branding.advisorName}
                      onChange={(e) =>
                        setBranding((b) => ({
                          ...b,
                          advisorName: e.target.value,
                        }))
                      }
                      placeholder="e.g. Hiren Mehta"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Firm City (saved)
                    </label>
                    <input
                      type="text"
                      value={branding.officeCity}
                      onChange={(e) =>
                        setBranding((b) => ({
                          ...b,
                          officeCity: e.target.value,
                        }))
                      }
                      placeholder="e.g. Rajkot, Gujarat"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Firm Phone (saved)
                    </label>
                    <input
                      type="tel"
                      value={branding.phone}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, phone: e.target.value }))
                      }
                      placeholder="+91 98250 12345"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Firm Email (saved)
                    </label>
                    <input
                      type="email"
                      value={branding.email}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, email: e.target.value }))
                      }
                      placeholder="advisory@example.com"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={hideInternalRemarks}
                        onChange={(e) =>
                          setHideInternalRemarks(e.target.checked)
                        }
                        className="accent-[#183f7e]"
                      />
                      <span>Hide internal remarks</span>
                    </label>
                  </div>
                </div>

                {/* Per-Bank Quick Adjustments */}
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Adjust Offer Terms Per Bank (Optional)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {selectedMatches.map((m) => {
                      const ov = overrides[m.lender.id] || {
                        amountStr: "",
                        rateStr: "",
                        feeNote: "",
                        highlight: "",
                      };
                      return (
                        <div
                          key={m.lender.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                        >
                          <div className="text-xs font-bold text-[#183f7e] truncate">
                            {m.lender.name}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={ov.amountStr}
                              onChange={(e) =>
                                updateOverride(m.lender.id, {
                                  amountStr: e.target.value,
                                })
                              }
                              placeholder="Amount ₹"
                              aria-label={`${m.lender.name} offered amount`}
                              className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono tabular-nums"
                            />
                            <input
                              type="number"
                              step="0.05"
                              value={ov.rateStr}
                              onChange={(e) =>
                                updateOverride(m.lender.id, {
                                  rateStr: e.target.value,
                                })
                              }
                              placeholder="ROI %"
                              aria-label={`${m.lender.name} interest rate`}
                              className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono tabular-nums"
                            />
                          </div>
                          <input
                            type="text"
                            value={ov.feeNote}
                            onChange={(e) =>
                              updateOverride(m.lender.id, {
                                feeNote: e.target.value,
                              })
                            }
                            placeholder="Processing fee"
                            aria-label={`${m.lender.name} processing fee`}
                            className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                          />
                          <input
                            type="text"
                            value={ov.highlight}
                            onChange={(e) =>
                              updateOverride(m.lender.id, {
                                highlight: e.target.value,
                              })
                            }
                            placeholder="Key highlight for client"
                            aria-label={`${m.lender.name} highlight`}
                            className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Advisor Recommendation Editor */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Advisor Recommendation Note
                    </label>
                    {recommendationDirty && (
                      <button
                        type="button"
                        onClick={() => setRecommendationDirty(false)}
                        className="text-[11px] font-semibold text-[#20519a] hover:underline cursor-pointer"
                      >
                        Reset to auto
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={effectiveRecommendation}
                    onChange={(e) => {
                      setRecommendationDirty(true);
                      setCustomRecommendation(e.target.value);
                    }}
                    placeholder="Short recommendation shown below the comparison table"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            )}

            {/* Live A4 Preview */}
            <div className="max-w-[820px] mx-auto">
              {renderOfferSheet(false)}
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated A4 Print Portal (only visible while printing the Offer PDF) */}
      {isPrinting &&
        createPortal(
          <div id="ld-offer-pdf-portal" className="hidden print:block bg-white">
            {renderOfferSheet(true)}
          </div>,
          document.body
        )}
    </>
  );
}
