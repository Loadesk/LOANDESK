import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Clock,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  IndianRupee,
  LayoutGrid,
  ListChecks,
  Loader2,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  exportTutorialVideo,
  type ExportProgress,
} from "../../lib/tutorial-exporter";
import {
  BackgroundMusicEngine,
  MUSIC_TRACKS,
  type MusicTrackId,
} from "../../lib/tutorial-music";
import {
  formatFullScript,
  REEL_HOOK_SCRIPTS,
  TUTORIAL_SCENES,
  type TutorialLanguage,
  type TutorialScene,
} from "../../lib/tutorial-scenes";

function SceneVisualPreview({
  scene,
  lang,
}: {
  scene: TutorialScene;
  lang: TutorialLanguage;
}) {
  const gu = lang === "gu";

  switch (scene.visualKey) {
    case "hook":
      return (
        <div className="space-y-3">
          <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs">
            <div className="text-[11px] font-semibold text-blue-200 uppercase tracking-wider mb-2.5">
              {gu ? "જૂની રીત વિરુદ્ધ લોન ડેસ્ક" : "Old Way vs Loan Desk"}
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-red-500/15 border border-red-300/25 p-3 space-y-1.5">
                <div className="font-bold text-red-200">
                  {gu ? "જૂની રીત" : "Before"}
                </div>
                <div className="flex items-center gap-1.5 text-red-100/90">
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "અસ્તવ્યસ્ત એક્સેલ શીટ" : "Scattered Excel"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-red-100/90">
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "ખોટા બેંક લોગિન" : "Wrong logins"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-red-100/90">
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "ભૂલાઈ જતાં પેઆઉટ" : "Missed payouts"}</span>
                </div>
              </div>
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-300/30 p-3 space-y-1.5">
                <div className="font-bold text-emerald-200">
                  {gu ? "લોન ડેસ્ક" : "Loan Desk"}
                </div>
                <div className="flex items-center gap-1.5 text-emerald-50">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "એક સ્માર્ટ CRM" : "One cloud CRM"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-50">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "તાત્કાલિક બેંક મેચ" : "Instant bank match"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-50">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{gu ? "બેંક-રેડી PDF" : "Bank-ready PDFs"}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { k: "12", v: gu ? "સંપૂર્ણ વિભાગો" : "App Sections" },
              { k: gu ? "7 દિવસ" : "7 Days", v: gu ? "મફત ટ્રાયલ" : "Free Trial" },
              { k: "₹999", v: gu ? "પ્રતિ મહિનો" : "Per Month" },
            ].map((item) => (
              <div
                key={item.k}
                className="rounded-lg bg-white/10 border border-white/15 py-2.5 px-2"
              >
                <div className="text-base font-extrabold font-mono text-white">
                  {item.k}
                </div>
                <div className="text-[10px] text-blue-200 mt-0.5">{item.v}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case "dashboard":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <LayoutGrid className="w-3.5 h-3.5" />
              {gu ? "ડેશબોર્ડ" : "Dashboard"}
            </span>
            <span className="text-blue-200 font-mono text-[10px]">
              {gu ? "લાઇવ પાઇપલાઇન" : "LIVE PIPELINE"}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: gu ? "ચાલુ ફાઇલો" : "Active Files", value: "24", accent: "text-[#20519a]" },
                { label: gu ? "માંગેલી રકમ" : "Requested Volume", value: "₹4.82 Cr", accent: "text-slate-900" },
                { label: gu ? "મંજૂર રકમ" : "Sanctioned", value: "₹2.15 Cr", accent: "text-emerald-700" },
                { label: gu ? "ડિસ્બર્સલ" : "Disbursed", value: "₹1.48 Cr", accent: "text-emerald-700" },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                >
                  <div className="text-[10px] text-slate-500">{kpi.label}</div>
                  <div className={`text-base font-bold font-mono tabular-nums ${kpi.accent}`}>
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              {[
                { stage: gu ? "લોગિન થયેલ" : "Logged In", pct: 72, color: "bg-[#20519a]" },
                { stage: gu ? "મંજૂર થયેલ" : "Sanctioned", pct: 54, color: "bg-emerald-600" },
                { stage: gu ? "ડોક્યુમેન્ટ બાકી" : "Docs Pending", pct: 36, color: "bg-amber-500" },
              ].map((bar) => (
                <div key={bar.stage} className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-medium text-slate-600">
                    <span>{bar.stage}</span>
                    <span className="font-mono">{bar.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar.color} transition-all duration-700`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "applications":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span>{gu ? "ગ્રાહક અને અરજીઓ" : "Customer & Application"}</span>
            <span className="rounded bg-white/15 px-2 py-0.5 text-[10px]">
              {gu ? "ખાનગી CRM" : "Private CRM"}
            </span>
          </div>
          <div className="p-3.5 space-y-2">
            {[
              {
                name: gu ? "પટેલ એન્જિનિયરિંગ વર્ક્સ" : "Patel Engineering Works",
                type: "LAP · ₹75L",
                cibil: "768",
                stage: gu ? "મંજૂર" : "Sanctioned",
                cls: "text-emerald-700 bg-emerald-50 border-emerald-200",
              },
              {
                name: gu ? "રાકેશ એમ. શાહ" : "Rakesh M. Shah",
                type: gu ? "હોમ લોન · ₹42L" : "Home Loan · ₹42L",
                cibil: "742",
                stage: gu ? "લોગિન" : "Logged In",
                cls: "text-[#20519a] bg-blue-50 border-blue-200",
              },
              {
                name: gu ? "શ્રીજી ટ્રેડર્સ" : "Shreeji Traders",
                type: gu ? "બિઝનેસ લોન · ₹18L" : "Business Loan · ₹18L",
                cibil: "715",
                stage: gu ? "ડોક્યુમેન્ટ બાકી" : "Docs Pending",
                cls: "text-amber-700 bg-amber-50 border-amber-200",
              },
            ].map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {row.name}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {row.type} · {gu ? "સિબિલ" : "CIBIL"}{" "}
                    <span className="font-mono font-semibold text-slate-700">
                      {row.cibil}
                    </span>
                  </div>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 ${row.cls}`}
                >
                  {row.stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case "matching":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-300" />
              {gu ? "લેન્ડર મેચિંગ" : "Lender Matching"}
            </span>
            <span className="font-mono text-[10px] text-emerald-300">
              {gu ? "3 મેચ મળ્યા" : "3 MATCHES"}
            </span>
          </div>
          <div className="p-3.5 space-y-2">
            {[
              {
                bank: gu ? "HDFC બેંક" : "HDFC Bank",
                status: gu ? "પાત્ર" : "Eligible",
                rate: "8.75% – 9.25%",
                score: "96/100",
                note: gu
                  ? "સિબિલ, FOIR 54% અને LTV 75% પાસ"
                  : "CIBIL, FOIR 54% & LTV 75% pass",
                cls: "border-emerald-200 bg-emerald-50/70",
                badge: "text-emerald-700",
              },
              {
                bank: gu ? "ICICI બેંક" : "ICICI Bank",
                status: gu ? "પાત્ર" : "Eligible",
                rate: "8.90% – 9.50%",
                score: "92/100",
                note: gu
                  ? "આવક અને ધંધાના વર્ષના નિયમ મુજબ"
                  : "Income & vintage criteria met",
                cls: "border-emerald-200 bg-emerald-50/40",
                badge: "text-emerald-700",
              },
              {
                bank: gu ? "HDB ફાઇનાન્શિયલ" : "HDB Financial Services",
                status: gu ? "શરતી" : "Conditional",
                rate: "10.50% – 12.25%",
                score: "78/100",
                note: gu
                  ? "પ્રોપર્ટી વેલ્યુએશન ચકાસણી જરૂરી"
                  : "Property valuation confirmation needed",
                cls: "border-amber-200 bg-amber-50/60",
                badge: "text-amber-700",
              },
            ].map((m) => (
              <div
                key={m.bank}
                className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${m.cls}`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    {m.bank}{" "}
                    <span className={`ml-1 text-[10px] font-semibold ${m.badge}`}>
                      · {m.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-600">{m.note}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-mono font-bold text-[#183661]">
                    {m.score}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {m.rate}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "emi":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5" />
            {gu ? "EMI ગણતરી" : "EMI Calculation"}
          </div>
          <div className="p-4 space-y-3">
            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider font-bold text-[#20519a]">
                {gu
                  ? "માસિક EMI (₹50L · 9% વ્યાજ · 15 વર્ષ)"
                  : "Monthly EMI (₹50L · 9% p.a. · 15 Years)"}
              </div>
              <div className="text-2xl font-extrabold font-mono text-[#183661] mt-0.5">
                {gu ? "₹50,713 / મહિને" : "₹50,713 / mo"}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="text-[10px] text-slate-500">
                  {gu ? "મૂળ રકમ" : "Principal"}
                </div>
                <div className="font-mono font-bold text-slate-900">₹50,00,000</div>
              </div>
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5">
                <div className="text-[10px] text-amber-700">
                  {gu ? "કુલ વ્યાજ" : "Total Interest"}
                </div>
                <div className="font-mono font-bold text-amber-800">₹41,28,383</div>
              </div>
            </div>
            <div className="space-y-1 text-[11px] text-slate-600">
              <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-3 py-1.5">
                <span>{gu ? "10 વર્ષની મુદત" : "10 Years Tenure"}</span>
                <span className="font-mono font-bold text-slate-900">
                  {gu ? "₹63,338/મહિને" : "₹63,338/mo"}
                </span>
              </div>
              <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-3 py-1.5">
                <span>{gu ? "20 વર્ષની મુદત" : "20 Years Tenure"}</span>
                <span className="font-mono font-bold text-slate-900">
                  {gu ? "₹44,986/મહિને" : "₹44,986/mo"}
                </span>
              </div>
            </div>
          </div>
        </div>
      );

    case "eligibility":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            {gu ? "પાત્રતા અને રેશિયો" : "Eligibility & Ratios"}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                <div className="text-[10px] text-emerald-700 font-medium">
                  {gu ? "અંદાજિત FOIR" : "Projected FOIR"}
                </div>
                <div className="text-lg font-extrabold font-mono text-emerald-800">
                  52.4% ✓
                </div>
              </div>
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-2.5">
                <div className="text-[10px] text-[#20519a] font-medium">
                  {gu ? "મહત્તમ LTV માર્જિન" : "Max LTV Margin"}
                </div>
                <div className="text-lg font-extrabold font-mono text-[#183661]">
                  75.0%
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                {gu
                  ? "ITR બેક-વર્કિંગ · બેલેન્સ શીટ EMI"
                  : "ITR Back-Working · Balance Sheet EMI"}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="bg-white rounded border border-slate-200 py-2 px-1">
                  <div className="text-[9px] text-slate-500">
                    {gu ? "કુલ મિલકત" : "Total Assets"}
                  </div>
                  <div className="font-mono font-bold text-slate-900">₹1.80 Cr</div>
                </div>
                <div className="bg-white rounded border border-slate-200 py-2 px-1">
                  <div className="text-[9px] text-slate-500">
                    {gu ? "જવાબદારી" : "Liabilities"}
                  </div>
                  <div className="font-mono font-bold text-slate-900">₹68 L</div>
                </div>
                <div className="bg-white rounded border border-slate-200 py-2 px-1">
                  <div className="text-[9px] text-slate-500">
                    {gu ? "નફો" : "Period Profit"}
                  </div>
                  <div className="font-mono font-bold text-emerald-700">₹24.5 L</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case "checklist":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="w-3.5 h-3.5" />
              {gu ? "ડોક્યુમેન્ટ ચેકલિસ્ટ" : "Document Checklist"}
            </span>
            <span className="font-mono text-[10px] text-emerald-300">
              {gu ? "4/4 તૈયાર" : "4/4 READY"}
            </span>
          </div>
          <div className="p-4 space-y-2 text-[11px]">
            {(gu
              ? [
                  "PAN અને આધાર કાર્ડ (અરજદાર + સહ-અરજદાર)",
                  "છેલ્લા 3 વર્ષના ITR અને કોમ્પ્યુટેશન",
                  "ઓડિટેડ બેલેન્સ શીટ અને નફા-નુકસાન ખાતું",
                  "12 મહિનાનું બેંક સ્ટેટમેન્ટ (PDF)",
                ]
              : [
                  "PAN & Aadhaar Card (Applicant + Co-Applicant)",
                  "Last 3 Years ITR with Computation",
                  "Audited Balance Sheet & P&L Statement",
                  "12 Months Bank Statement (PDF)",
                ]
            ).map((docItem) => (
              <div
                key={docItem}
                className="flex items-center gap-2 rounded-lg bg-emerald-50/70 border border-emerald-200 px-3 py-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-slate-800 font-medium truncate">{docItem}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case "appraisal":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {gu ? "કેશફ્લો અને પેઆઉટ" : "Cashflow & Payout"}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                <div className="text-[10px] text-emerald-700">
                  {gu ? "આવક" : "Inflow"}
                </div>
                <div className="text-sm font-bold font-mono text-emerald-800">
                  ₹1,45,000
                </div>
              </div>
              <div className="rounded-lg bg-red-50 border border-red-200 p-2">
                <div className="text-[10px] text-red-700">
                  {gu ? "ખર્ચ" : "Outflow"}
                </div>
                <div className="text-sm font-bold font-mono text-red-800">
                  ₹38,500
                </div>
              </div>
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-2">
                <div className="text-[10px] text-[#20519a]">
                  {gu ? "ચોખ્ખો નફો" : "Net Profit"}
                </div>
                <div className="text-sm font-bold font-mono text-[#183661]">
                  ₹1,06,500
                </div>
              </div>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                <span className="font-medium text-slate-800">
                  {gu ? "HDFC હોમ લોન કમિશન" : "HDFC Home Loan Commission"}
                </span>
                <span className="font-mono font-bold text-emerald-700">
                  + ₹62,000
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                <span className="font-medium text-slate-800">
                  {gu ? "LAP સબ-DSA ચુકવણી" : "LAP Sub-DSA Payout Split"}
                </span>
                <span className="font-mono font-bold text-red-600">
                  - ₹25,000
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-slate-800">
                  {gu ? "બિઝનેસ લોન બેંક પેઆઉટ" : "Business Loan Bank Payout"}
                </span>
                <span className="font-mono font-bold text-emerald-700">
                  + ₹83,000
                </span>
              </div>
            </div>
          </div>
        </div>
      );

    case "workflow":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {gu ? "વર્કફ્લો ટ્રેકર" : "Workflow Tracker"}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center text-[11px] font-semibold">
              {[
                { name: gu ? "લીડ" : "Lead", count: "4", cls: "bg-slate-100 text-slate-700 border-slate-200" },
                { name: gu ? "ઇનટેક" : "Intake", count: "3", cls: "bg-blue-50 text-[#20519a] border-blue-200" },
                { name: gu ? "ડોક્યુમેન્ટ બાકી" : "Docs Pending", count: "5", cls: "bg-amber-50 text-amber-700 border-amber-200" },
                { name: gu ? "લોગિન" : "Logged In", count: "6", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
                { name: gu ? "મંજૂર" : "Sanctioned", count: "6", cls: "bg-[#20519a] text-white border-[#20519a]" },
                { name: gu ? "ડિસ્બર્સ" : "Disbursed", count: "9", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
              ].map((st) => (
                <div
                  key={st.name}
                  className={`rounded-lg p-2.5 border ${st.cls}`}
                >
                  <div className="text-base font-extrabold font-mono">{st.count}</div>
                  <div className="text-[10px] mt-0.5">{st.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "report":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              {gu ? "લોન રિપોર્ટ · PDF" : "Loan Report · PDF"}
            </span>
            <span className="rounded bg-emerald-500/20 text-emerald-200 px-2 py-0.5 text-[10px] font-semibold">
              {gu ? "ખાલી જગ્યા વગર" : "NO BLANK SPACE"}
            </span>
          </div>
          <div className="p-4 space-y-2.5">
            <div className="rounded-lg border-2 border-[#183661] p-2.5 flex items-center justify-between">
              <div>
                <div className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">
                  {gu ? "DSA નું નામ" : "DSAs Name"}
                </div>
                <div className="text-xs font-extrabold text-[#183661]">
                  {gu ? "તમારી ફાઇનાન્સ એડવાઇઝરી" : "YOUR FINANCE ADVISORY"}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[9px] text-slate-500">
                  {gu ? "અરજી નં." : "Appl No."}
                </div>
                <div className="font-mono text-xs font-bold text-slate-900">
                  LD-2026-042
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
              <span className="rounded bg-[#20519a] text-white px-2 py-1">
                {gu ? "અરજદાર ફોર્મ" : "Applicant Form"}
              </span>
              <span className="rounded bg-blue-50 text-[#20519a] border border-blue-200 px-2 py-1">
                {gu ? "સહ-અરજદાર 1" : "Co-Applicant 1"}
              </span>
              <span className="rounded bg-blue-50 text-[#20519a] border border-blue-200 px-2 py-1">
                {gu ? "સહ-અરજદાર 2" : "Co-Applicant 2"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-600">
              <div className="rounded bg-slate-50 border border-slate-200 px-2 py-1.5 font-medium">
                {gu ? "અંગત વિગત" : "Personal Details"}
              </div>
              <div className="rounded bg-slate-50 border border-slate-200 px-2 py-1.5 font-medium">
                {gu ? "સરનામું" : "Address Details"}
              </div>
              <div className="rounded bg-slate-50 border border-slate-200 px-2 py-1.5 font-medium">
                {gu ? "માંગેલી લોન" : "Requested Loan"}
              </div>
            </div>
          </div>
        </div>
      );

    case "lenders":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            {gu ? "લેન્ડર માસ્ટર" : "Lender Master"}
          </div>
          <div className="p-4 space-y-2.5">
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {gu
                  ? "કંપની કે બેંકનું નામ સર્ચ કરો..."
                  : "Search company / lender name..."}
              </span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              {[
                {
                  name: gu ? "HDFC બેંક" : "HDFC Bank",
                  info: gu
                    ? "ઓછામાં ઓછો સિબિલ 700 · FOIR 65%"
                    : "Min CIBIL 700 · Max FOIR 65%",
                },
                {
                  name: gu ? "ICICI બેંક" : "ICICI Bank",
                  info: gu
                    ? "ઓછામાં ઓછો સિબિલ 700 · LTV 80%"
                    : "Min CIBIL 700 · LTV up to 80%",
                },
                {
                  name: gu ? "બજાજ ફિનસર્વ" : "Bajaj Finserv",
                  info: gu
                    ? "LAP / બિઝનેસ લોન · ઝડપી મંજૂરી"
                    : "LAP / BL · Fast sanction",
                },
              ].map((l) => (
                <div
                  key={l.name}
                  className="flex justify-between items-center rounded border border-slate-200 px-2.5 py-1.5"
                >
                  <span className="font-bold text-slate-900">{l.name}</span>
                  <span className="text-[10px] text-slate-500">{l.info}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "data":
      return (
        <div className="rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#183661] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            {gu ? "ડેટા અને બેકઅપ" : "Data & Export"}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 space-y-1">
                <div className="font-bold text-[#183661]">
                  {gu ? "બેકઅપ એક્સપોર્ટ" : "Export Backup"}
                </div>
                <div className="text-[10px] text-slate-600">
                  {gu
                    ? "અરજીઓ, કેશફ્લો અને બેંક યાદી (.json)"
                    : "Applications, Cashflows & Lenders (.json)"}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                <div className="font-bold text-slate-900">
                  {gu ? "બેકઅપ રિસ્ટોર" : "Import Backup"}
                </div>
                <div className="text-[10px] text-slate-600">
                  {gu
                    ? "ગમે ત્યારે 1 ક્લિકમાં રિસ્ટોર કરો"
                    : "1-click workspace restore anytime"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {gu
                ? "તમારા બિઝનેસ રેકોર્ડ હંમેશા તમારા જ રહે છે"
                : "Your business records always belong to you"}
            </div>
          </div>
        </div>
      );

    case "pricing":
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 border border-white/20 p-4 text-white">
              <div className="text-xs font-semibold text-blue-200">
                {gu ? "માસિક પ્લાન" : "Monthly Plan"}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold font-mono">₹999</span>
                <span className="text-xs text-blue-200">
                  {gu ? "/ મહિનો" : "/ month"}
                </span>
              </div>
              <div className="mt-2 text-[11px] text-blue-100">
                {gu ? "30 દિવસ સંપૂર્ણ ઉપયોગ" : "30 days full access"}
              </div>
            </div>
            <div className="rounded-xl bg-white text-slate-900 border-2 border-emerald-400 p-4 shadow-xl ld-anim-pulse">
              <div className="inline-flex items-center gap-1 rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-bold mb-1">
                <Sparkles className="w-3 h-3" />
                {gu ? "₹1,989 બચાવો" : "Save ₹1,989"}
              </div>
              <div className="text-xs font-semibold text-slate-600">
                {gu ? "વાર્ષિક પ્લાન" : "Yearly Plan"}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold font-mono text-[#183661]">
                  ₹9,999
                </span>
                <span className="text-xs text-slate-500">
                  {gu ? "/ વર્ષ" : "/ year"}
                </span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-emerald-700">
                {gu
                  ? "ફક્ત ₹833/મહિનો · 365 દિવસ"
                  : "Just ₹833/mo · 365 days"}
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-emerald-500/20 border border-emerald-300/40 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-100 flex items-center justify-center gap-2">
            <IndianRupee className="w-4 h-4 shrink-0" />
            <span>
              {gu
                ? "7 દિવસનું મફત ટ્રાયલ આજે જ શરૂ કરો!"
                : "Start Your 7-Day Free Trial Today!"}
            </span>
          </div>
        </div>
      );
  }
}

export function TutorialStudioScreen() {
  const [lang, setLang] = useState<TutorialLanguage>("en");
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceName, setVoiceName] = useState<"Kore" | "Puck" | "Charon">("Kore");
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>("uplift");
  const [musicVolume, setMusicVolume] = useState(0.16);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const [audioProgressPct, setAudioProgressPct] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [cinemaFullscreen, setCinemaFullscreen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<
    "storyboard" | "reel" | "guide"
  >("storyboard");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState("");
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<BackgroundMusicEngine | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioUrlCacheRef = useRef<Map<string, string>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const scene = TUTORIAL_SCENES[sceneIndex];
  const sceneDurationMs = Math.round((scene.durationSec * 1000) / speed);

  const totalSec = useMemo(
    () => TUTORIAL_SCENES.reduce((sum, s) => sum + s.durationSec, 0),
    []
  );

  const stopAudio = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setAudioLoading(false);
    setAudioActive(false);
    musicRef.current?.duck(false);
  }, []);

  const fetchSceneAudioBlob = useCallback(
    async (
      target: TutorialScene,
      targetLang: TutorialLanguage,
      targetVoice: string,
      signal?: AbortSignal
    ): Promise<Blob> => {
      const cacheKey = `${targetLang}:${targetVoice}:${target.id}`;
      const cached = audioBlobCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const text = targetLang === "gu" ? target.voiceoverGu : target.voiceoverEn;
      const resp = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang: targetLang, voice: targetVoice }),
        signal,
      });

      if (!resp.ok) {
        let msg = "Could not load studio voiceover audio.";
        try {
          const data = (await resp.json()) as { error?: string };
          if (data?.error) msg = data.error;
        } catch {
          // keep default message
        }
        throw new Error(msg);
      }

      const blob = await resp.blob();
      audioBlobCacheRef.current.set(cacheKey, blob);
      return blob;
    },
    []
  );

  const fetchSceneAudioUrl = useCallback(
    async (
      target: TutorialScene,
      targetLang: TutorialLanguage,
      targetVoice: string,
      signal?: AbortSignal
    ): Promise<string> => {
      const cacheKey = `${targetLang}:${targetVoice}:${target.id}`;
      const cachedUrl = audioUrlCacheRef.current.get(cacheKey);
      if (cachedUrl) return cachedUrl;
      const blob = await fetchSceneAudioBlob(target, targetLang, targetVoice, signal);
      const url = URL.createObjectURL(blob);
      audioUrlCacheRef.current.set(cacheKey, url);
      return url;
    },
    [fetchSceneAudioBlob]
  );

  // Clean up music, audio, export, and object URLs on unmount
  useEffect(() => {
    const urlCache = audioUrlCacheRef.current;
    return () => {
      stopAudio();
      exportAbortRef.current?.abort();
      musicRef.current?.dispose();
      musicRef.current = null;
      urlCache.forEach((url) => URL.revokeObjectURL(url));
      urlCache.clear();
    };
  }, [stopAudio]);

  // Background music lifecycle synced with isPlaying + selected track
  useEffect(() => {
    if (!musicRef.current) {
      musicRef.current = new BackgroundMusicEngine();
    }
    if (isPlaying && !exportProgress && musicTrack !== "off") {
      musicRef.current.start(musicTrack, musicVolume);
    } else {
      musicRef.current.fadeOut();
    }
  }, [isPlaying, musicTrack, exportProgress, musicVolume]);

  useEffect(() => {
    musicRef.current?.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    musicRef.current?.duck(audioActive);
  }, [audioActive]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Play real studio Gujarati/English voiceover via /api/tts when playing
  useEffect(() => {
    stopAudio();
    if (!isPlaying || !voiceOn || exportProgress) {
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setAudioLoading(true);
    setVoiceNotice("");
    setAudioProgressPct(0);

    fetchSceneAudioUrl(scene, lang, voiceName, controller.signal)
      .then((url) => {
        if (controller.signal.aborted) return;

        // Pre-fetch next scene silently for seamless playback
        const nextScene = TUTORIAL_SCENES[sceneIndex + 1];
        if (nextScene) {
          fetchSceneAudioUrl(nextScene, lang, voiceName).catch(() => {
            // best effort
          });
        }

        const audio = new Audio(url);
        audio.playbackRate = speed;
        audioRef.current = audio;

        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration)) {
            setAudioProgressPct(
              Math.min(100, (audio.currentTime / audio.duration) * 100)
            );
          }
        };

        audio.onended = () => {
          setAudioActive(false);
          setAudioProgressPct(100);
          if (sceneIndex < TUTORIAL_SCENES.length - 1) {
            setSceneIndex((idx) => idx + 1);
            setElapsedMs(0);
            setAudioProgressPct(0);
          } else {
            setIsPlaying(false);
          }
        };

        audio.onerror = () => {
          setAudioActive(false);
          setAudioLoading(false);
          setVoiceNotice(
            "Audio playback failed on this scene. Continuing with subtitles."
          );
        };

        setAudioLoading(false);
        setAudioActive(true);
        audio.play().catch(() => {
          setAudioActive(false);
          setVoiceNotice(
            "Browser blocked autoplay—click Play Demo again to hear the audio."
          );
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setAudioLoading(false);
        setAudioActive(false);
        setVoiceNotice(
          err instanceof Error
            ? `${err.message} Showing subtitles in the meantime.`
            : "Could not load voiceover audio. Showing subtitles in the meantime."
        );
      });

    return () => {
      controller.abort();
    };
  }, [
    isPlaying,
    voiceOn,
    exportProgress,
    scene,
    lang,
    voiceName,
    sceneIndex,
    speed,
    fetchSceneAudioUrl,
    stopAudio,
  ]);

  // Fallback silent timer when muted or when studio audio isn't driving progression
  useEffect(() => {
    if (!isPlaying || audioActive || audioLoading || exportProgress) return;
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + tickMs;
        if (next >= sceneDurationMs) {
          if (sceneIndex < TUTORIAL_SCENES.length - 1) {
            setSceneIndex((idx) => idx + 1);
            setAudioProgressPct(0);
            return 0;
          }
          setIsPlaying(false);
          return sceneDurationMs;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, audioActive, audioLoading, exportProgress, sceneDurationMs, sceneIndex]);

  useEffect(() => {
    const onFs = () => setCinemaFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const goToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(TUTORIAL_SCENES.length - 1, idx));
    setSceneIndex(clamped);
    setElapsedMs(0);
    setAudioProgressPct(0);
  };

  const togglePlay = () => {
    if (
      !isPlaying &&
      sceneIndex === TUTORIAL_SCENES.length - 1 &&
      (elapsedMs >= sceneDurationMs || audioProgressPct >= 100)
    ) {
      setSceneIndex(0);
      setElapsedMs(0);
      setAudioProgressPct(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setSceneIndex(0);
    setElapsedMs(0);
    setAudioProgressPct(0);
    setIsPlaying(true);
  };

  const handleDownloadSceneWav = async () => {
    try {
      setVoiceNotice("");
      setAudioLoading(true);
      const url = await fetchSceneAudioUrl(scene, lang, voiceName);
      const link = document.createElement("a");
      link.href = url;
      link.download = `loandesk-scene-${scene.order}-${scene.id}-${lang}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setVoiceNotice(
        err instanceof Error ? err.message : "Could not download audio file."
      );
    } finally {
      setAudioLoading(false);
    }
  };

  const handleDownloadVideo = async () => {
    setIsPlaying(false);
    stopAudio();
    musicRef.current?.fadeOut();
    setVoiceNotice("");

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      await exportTutorialVideo({
        lang,
        voiceName,
        voiceOn,
        musicTrack,
        musicVolume,
        fetchSceneBlob: (sc) =>
          fetchSceneAudioBlob(sc, lang, voiceName, controller.signal),
        onProgress: (p) => setExportProgress(p),
        signal: controller.signal,
      });
      window.setTimeout(() => setExportProgress(null), 2200);
    } catch (err) {
      setExportProgress(null);
      if (!controller.signal.aborted) {
        setVoiceNotice(
          err instanceof Error
            ? err.message
            : "Video export failed. Try Chrome/Edge or Record View."
        );
      }
    } finally {
      exportAbortRef.current = null;
    }
  };

  const handleDownloadScript = () => {
    const blob = new Blob([formatFullScript(lang)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LoanDesk-Tutorial-Script-${lang === "gu" ? "Gujarati" : "English"}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleCinemaFullscreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
      setCinemaFullscreen(false);
      return;
    }
    if (!stageRef.current) return;
    try {
      await stageRef.current.requestFullscreen();
      setCinemaFullscreen(true);
    } catch {
      setCinemaFullscreen((prev) => !prev);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedId(key);
        window.setTimeout(() => setCopiedId(null), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const sceneProgressPct = audioActive
    ? audioProgressPct
    : Math.min(100, (elapsedMs / sceneDurationMs) * 100);
  const completedSecBefore = TUTORIAL_SCENES.slice(0, sceneIndex).reduce(
    (s, item) => s + item.durationSec,
    0
  );
  const currentOverallSec = Math.min(
    totalSec,
    completedSecBefore + (sceneProgressPct / 100) * scene.durationSec
  );

  const fmtClock = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  };

  const title = lang === "gu" ? scene.titleGu : scene.titleEn;
  const badge = lang === "gu" ? scene.badgeGu : scene.badgeEn;
  const subtitle = lang === "gu" ? scene.subtitleGu : scene.subtitleEn;
  const bullets = lang === "gu" ? scene.bulletsGu : scene.bulletsEn;
  const voiceover = lang === "gu" ? scene.voiceoverGu : scene.voiceoverEn;

  return (
    <div className="space-y-6 ld-studio-font">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Film className="w-6 h-6 text-[#20519a]" />
            Demo &amp; Tutorial Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete <strong>13-scene</strong> walkthrough covering every Loan Desk
            section with <strong>background music</strong>,{" "}
            <strong>animations</strong>, <strong>English &amp; ગુજરાતી voiceover</strong>,
            and one-click <strong>Video Download</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => {
                setLang("en");
                setVoiceNotice("");
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === "en"
                  ? "bg-[#183661] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                setLang("gu");
                setVoiceNotice("");
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === "gu"
                  ? "bg-[#183661] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ગુજરાતી
            </button>
          </div>

          <button
            type="button"
            disabled={Boolean(exportProgress)}
            onClick={handleDownloadVideo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer whitespace-nowrap"
          >
            {exportProgress ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download Video (.webm)
          </button>

          <button
            type="button"
            onClick={handleDownloadScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Script (.txt)
          </button>
        </div>
      </div>

      {/* Video Export Progress Banner */}
      {exportProgress && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-900">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>{exportProgress.message}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-emerald-800">
                {exportProgress.pct}%
              </span>
              {exportProgress.pct < 100 && (
                <button
                  type="button"
                  onClick={() => exportAbortRef.current?.abort()}
                  className="rounded border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          <div className="h-2 rounded-full bg-emerald-200/70 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${exportProgress.pct}%` }}
            />
          </div>
          <p className="text-[11px] text-emerald-800">
            Keep this tab open while recording completes—your HD `.webm` video
            (with animations, background music, and {lang === "gu" ? "Gujarati" : "English"}{" "}
            narration) will download automatically.
          </p>
        </div>
      )}

      {voiceNotice && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 flex items-start justify-between gap-2">
          <span>{voiceNotice}</span>
          <button
            type="button"
            onClick={() => setVoiceNotice("")}
            className="text-amber-700 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cinema Presentation Player */}
      <div
        ref={stageRef}
        className={`rounded-2xl overflow-hidden shadow-xl border border-slate-800 bg-[#0b1b34] flex flex-col ${
          cinemaFullscreen ? "fixed inset-0 z-50 rounded-none border-0" : ""
        }`}
      >
        {/* Top Stage Bar */}
        <div className="px-5 py-3 bg-[#09162b] border-b border-white/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-bold text-white tracking-tight">
              {lang === "gu" ? "લોન ડેસ્ક" : "Loan Desk"}
            </span>
            <span className="text-blue-200/60">·</span>
            <span className="text-emerald-300 font-semibold truncate">
              {lang === "gu" ? scene.sectionLabelGu : scene.sectionLabel}
            </span>
            <span className="text-blue-200/60 hidden sm:inline">·</span>
            <span className="text-blue-200/90 hidden sm:inline font-mono text-[11px]">
              {scene.order}/{TUTORIAL_SCENES.length} · {scene.timestamp}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isPlaying && (
              <div className="hidden sm:flex items-end gap-0.5 h-3.5" aria-hidden>
                <span className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq" />
                <span
                  className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq"
                  style={{ animationDelay: "0.18s" }}
                />
                <span
                  className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq"
                  style={{ animationDelay: "0.34s" }}
                />
              </div>
            )}
            <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-blue-100">
              {lang === "gu" ? "ગુજરાતી ડેમો" : "English Demo"}
            </span>
            <button
              type="button"
              onClick={toggleCinemaFullscreen}
              className="inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
              title="Full-screen recording mode"
            >
              {cinemaFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Exit
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Record View
                </>
              )}
            </button>
          </div>
        </div>

        {/* Animated 16:9 Stage Content */}
        <div className="relative overflow-hidden flex-1 bg-gradient-to-br from-[#0e2242] via-[#183661] to-[#1f4d91] p-6 md:p-10 flex items-center justify-center min-h-[390px] lg:min-h-[440px]">
          {/* Animated Ambient Glowing Orbs */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl ld-anim-orb"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -right-12 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl ld-anim-orb-slow"
          />

          <div
            key={`${scene.id}-${lang}`}
            className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center"
          >
            {/* Left Copy Column (Staggered Animations) */}
            <div className="lg:col-span-6 text-white space-y-4">
              <div className="ld-anim-up inline-flex items-center gap-1.5 rounded-md bg-white/15 border border-white/20 px-2.5 py-1 text-[11px] font-bold tracking-wide text-blue-100">
                {badge}
              </div>

              <h2 className="ld-anim-up-d1 text-2xl md:text-3xl font-extrabold leading-tight tracking-tight text-white">
                {title}
              </h2>

              <p className="ld-anim-up-d2 text-sm md:text-[15px] text-blue-100/95 leading-relaxed">
                {subtitle}
              </p>

              <ul className="ld-anim-up-d3 space-y-2 pt-1">
                {bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2.5 text-xs md:text-sm text-white/95"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Interactive Visual Preview */}
            <div className="lg:col-span-6 ld-anim-card">
              <SceneVisualPreview scene={scene} lang={lang} />
            </div>
          </div>
        </div>

        {/* Live Subtitle Strip */}
        <div className="bg-[#09162b] border-t border-white/10 px-5 md:px-8 py-3 text-center">
          <p className="text-xs md:text-sm text-amber-100/95 leading-relaxed max-w-4xl mx-auto">
            “{voiceover}”
          </p>
        </div>

        {/* Segmented Timeline Progress Bar */}
        <div className="bg-[#09162b] px-5 pt-1">
          <div className="flex gap-1 h-1.5">
            {TUTORIAL_SCENES.map((s, idx) => {
              const fill =
                idx < sceneIndex ? 100 : idx === sceneIndex ? sceneProgressPct : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToScene(idx)}
                  title={`${s.order}. ${lang === "gu" ? s.sectionLabelGu : s.sectionLabel}`}
                  className="flex-1 bg-white/15 rounded-full overflow-hidden cursor-pointer hover:bg-white/25"
                >
                  <div
                    className="h-full bg-emerald-400 transition-[width] duration-100"
                    style={{ width: `${fill}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback + Voice + Background Music Controls */}
        <div className="bg-[#09162b] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={Boolean(exportProgress)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play Demo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => goToScene(sceneIndex - 1)}
              disabled={sceneIndex === 0}
              className="rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 p-1.5 cursor-pointer"
              aria-label="Previous scene"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goToScene(sceneIndex + 1)}
              disabled={sceneIndex === TUTORIAL_SCENES.length - 1}
              className="rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 p-1.5 cursor-pointer"
              aria-label="Next scene"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 cursor-pointer"
              aria-label="Restart demo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span className="ml-1 font-mono text-xs text-blue-100 tabular-nums">
              {fmtClock(currentOverallSec)} / {fmtClock(totalSec)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {audioLoading && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200 px-2 py-1 rounded bg-white/10">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {lang === "gu" ? "Loading Gujarati voice..." : "Loading voice..."}
              </span>
            )}

            {/* Background Music Selector + Volume */}
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2 py-1">
              <Music className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <select
                value={musicTrack}
                onChange={(e) => setMusicTrack(e.target.value as MusicTrackId)}
                aria-label="Background music track"
                className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
              >
                {MUSIC_TRACKS.map((t) => (
                  <option key={t.id} value={t.id} className="text-slate-900">
                    {t.label}
                  </option>
                ))}
              </select>
              {musicTrack !== "off" && (
                <input
                  type="range"
                  min={0.04}
                  max={0.35}
                  step={0.01}
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  aria-label="Background music volume"
                  className="w-14 accent-emerald-400 cursor-pointer"
                />
              )}
            </div>

            {/* Voiceover Toggle */}
            <button
              type="button"
              onClick={() => {
                if (voiceOn) stopAudio();
                setVoiceOn((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              {voiceOn ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                  Voice
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                  Muted
                </>
              )}
            </button>

            <select
              value={voiceName}
              onChange={(e) =>
                setVoiceName(e.target.value as "Kore" | "Puck" | "Charon")
              }
              aria-label="Narrator voice"
              className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-xs text-white cursor-pointer"
            >
              <option value="Kore" className="text-slate-900">
                Female (Kore)
              </option>
              <option value="Puck" className="text-slate-900">
                Male (Puck)
              </option>
              <option value="Charon" className="text-slate-900">
                Deep (Charon)
              </option>
            </select>

            <button
              type="button"
              onClick={handleDownloadSceneWav}
              disabled={audioLoading}
              title="Download current scene narration (.wav)"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">.wav</span>
            </button>

            <select
              value={speed}
              onChange={(e) =>
                setSpeed(Number(e.target.value) as 0.75 | 1 | 1.25)
              }
              aria-label="Playback speed"
              className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-xs font-mono text-white cursor-pointer"
            >
              <option value={0.75} className="text-slate-900">
                0.75×
              </option>
              <option value={1} className="text-slate-900">
                1.0×
              </option>
              <option value={1.25} className="text-slate-900">
                1.25×
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
        {(
          [
            {
              id: "storyboard",
              label: `All ${TUTORIAL_SCENES.length} App Sections & Script`,
            },
            { id: "reel", label: "45s WhatsApp / Reel Script" },
            { id: "guide", label: "Download & MP4 Tips" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              activeSubTab === tab.id
                ? "bg-[#183661] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: All 13 App Sections Storyboard */}
      {activeSubTab === "storyboard" && (
        <div className="space-y-3">
          {TUTORIAL_SCENES.map((item, idx) => {
            const isCurrent = idx === sceneIndex;
            return (
              <div
                key={item.id}
                className={`rounded-xl border bg-white p-4 transition-colors ${
                  isCurrent
                    ? "border-[#20519a] ring-1 ring-[#20519a]/20"
                    : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => goToScene(idx)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#edf3ff] text-xs font-bold font-mono text-[#20519a]">
                      {item.order}
                    </span>
                    <span className="text-xs font-bold text-[#20519a] bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
                      {lang === "gu" ? item.sectionLabelGu : item.sectionLabel}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {lang === "gu" ? item.titleGu : item.titleEn}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      ({item.timestamp})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        item.id,
                        lang === "gu" ? item.voiceoverGu : item.voiceoverEn
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3 h-3" />
                        Copy line
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      English Voiceover
                    </div>
                    <p className="text-slate-700">{item.voiceoverEn}</p>
                  </div>
                  <div className="rounded-lg bg-blue-50/50 border border-blue-200/80 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#20519a] mb-1">
                      ગુજરાતી Voiceover
                    </div>
                    <p className="text-slate-800">{item.voiceoverGu}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: 45s Reel Script */}
      {activeSubTab === "reel" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(["en", "gu"] as const).map((code) => (
            <div
              key={code}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {code === "en"
                    ? "45s Reel / WhatsApp Status (English)"
                    : "45s Reel / WhatsApp Status (ગુજરાતી)"}
                </h3>
                <button
                  type="button"
                  onClick={() => copyText(`reel_${code}`, REEL_HOOK_SCRIPTS[code])}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedId === `reel_${code}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs leading-relaxed text-slate-800 font-sans">
                {REEL_HOOK_SCRIPTS[code]}
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Download & MP4 Tips */}
      {activeSubTab === "guide" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Download Options &amp; Sharing on WhatsApp / YouTube
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Click <strong>Download Video (.webm)</strong> at the top to generate
              the complete HD video with animations, background music, subtitles,
              and voiceover directly in your browser.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
            <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">
                1. One-Click HD Download (.webm)
              </div>
              <p className="text-slate-600">
                Select <strong>English</strong> or <strong>ગુજરાતી</strong>, pick
                your background music track and voice, then click{" "}
                <strong>Download Video (.webm)</strong>. All 13 sections render
                automatically with audio mixed in.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">
                2. Need MP4 for WhatsApp Status?
              </div>
              <p className="text-slate-600">
                Open the downloaded <code>.webm</code> file in{" "}
                <strong>CapCut</strong>, <strong>Canva</strong>, or{" "}
                <strong>CloudConvert</strong> to convert it to <strong>MP4</strong>{" "}
                in seconds and add your contact number / logo at the end.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
