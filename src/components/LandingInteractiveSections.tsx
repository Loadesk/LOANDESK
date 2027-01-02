import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  buildAmortizationSchedule,
  calculateEMI,
  calculateEligibility,
  formatINR,
} from "../lib/loan-math";
import { ScrollReveal } from "./ScrollReveal";

type MatchStatus =
  | "Basic Match"
  | "Conditional"
  | "Insufficient Data"
  | "Not Matched";

type BorrowerCaseId = "home-salaried" | "lap-business";
type ScheduleView = "yearly" | "monthly";

interface SampleBorrowerCase {
  id: BorrowerCaseId;
  label: string;
  product: string;
  profile: string;
  requestedAmount: number;
  tenureMonths: number;
  monthlyIncome: number;
  existingEmi: number;
  cibil: number;
  city: string;
  propertyLabel: string;
  propertyValue: number;
}

interface SampleLender {
  id: string;
  name: string;
  type: string;
  status: MatchStatus;
  roi: number;
  maxFoirPct: number;
  maxLtvPct: number;
  maxTicket: number;
  minTicket: number;
  note: string;
  audit: string;
}

const BORROWER_CASES: Record<BorrowerCaseId, SampleBorrowerCase> = {
  "home-salaried": {
    id: "home-salaried",
    label: "Home Loan · Salaried",
    product: "Home Loan",
    profile: "Salaried",
    requestedAmount: 4_000_000,
    tenureMonths: 240,
    monthlyIncome: 120_000,
    existingEmi: 0,
    cibil: 780,
    city: "Ahmedabad, Gujarat",
    propertyLabel: "Residential Flat",
    propertyValue: 6_000_000,
  },
  "lap-business": {
    id: "lap-business",
    label: "LAP · Self-Employed",
    product: "Loan Against Property",
    profile: "Self-Employed",
    requestedAmount: 7_500_000,
    tenureMonths: 180,
    monthlyIncome: 250_000,
    existingEmi: 45_000,
    cibil: 735,
    city: "Surat, Gujarat",
    propertyLabel: "Commercial Shop",
    propertyValue: 12_500_000,
  },
};

const LENDERS_BY_CASE: Record<BorrowerCaseId, SampleLender[]> = {
  "home-salaried": [
    {
      id: "hl-bank-a",
      name: "Sample Bank A",
      type: "Private Sector Bank",
      status: "Basic Match",
      roi: 8.75,
      maxFoirPct: 60,
      maxLtvPct: 80,
      maxTicket: 50_000_000,
      minTicket: 500_000,
      note: "Covers full ₹40 L requirement with ₹8 L LTV headroom.",
      audit:
        "CIBIL 780 clears 750 minimum. Confirmed ₹0 existing EMI leaves full 60% FOIR room. Collateral LTV at 80% binds at ₹48,00,000.",
    },
    {
      id: "hl-nbfc-b",
      name: "Sample NBFC B",
      type: "Housing NBFC",
      status: "Conditional",
      roi: 9.45,
      maxFoirPct: 65,
      maxLtvPct: 75,
      maxTicket: 30_000_000,
      minTicket: 500_000,
      note: "Eligible subject to employer category & legal valuation.",
      audit:
        "Higher 65% FOIR cap supports the requested EMI comfortably. Hold marked for final employer listing verification and title search.",
    },
    {
      id: "hl-hfc-c",
      name: "Sample HFC C",
      type: "Housing Finance Co.",
      status: "Insufficient Data",
      roi: 9.15,
      maxFoirPct: 60,
      maxLtvPct: 80,
      maxTicket: 25_000_000,
      minTicket: 300_000,
      note: "Applicant age not entered to verify final tenure ceiling.",
      audit:
        "Income, CIBIL, and collateral satisfy base policy. Add applicant date of birth to confirm full 240-month retirement eligibility.",
    },
    {
      id: "hl-bank-d",
      name: "Sample Bank D",
      type: "Prime Bank Program",
      status: "Not Matched",
      roi: 8.6,
      maxFoirPct: 55,
      maxLtvPct: 75,
      maxTicket: 100_000_000,
      minTicket: 5_000_000,
      note: "Requested ₹40 L is below ₹50 L minimum ticket rule.",
      audit:
        "Rejected strictly on policy rule: this prime program requires a minimum ticket of ₹50,00,000. Review matched retail programs above.",
    },
  ],
  "lap-business": [
    {
      id: "lap-nbfc-a",
      name: "Sample NBFC A",
      type: "Secured MSME NBFC",
      status: "Basic Match",
      roi: 10.25,
      maxFoirPct: 65,
      maxLtvPct: 65,
      maxTicket: 40_000_000,
      minTicket: 1_000_000,
      note: "Matches commercial shop collateral & CIBIL 735 cleanly.",
      audit:
        "Existing EMI ₹45,000 deducted before computing FOIR room. Commercial LTV cap at 65% yields ₹81,25,000, comfortably covering ₹75,00,000.",
    },
    {
      id: "lap-bank-b",
      name: "Sample Bank B",
      type: "Private Sector Bank",
      status: "Conditional",
      roi: 9.85,
      maxFoirPct: 60,
      maxLtvPct: 60,
      maxTicket: 50_000_000,
      minTicket: 1_500_000,
      note: "2-year ITR & GST continuity check pending prior to login.",
      audit:
        "Commercial property LTV at 60% equals ₹75,00,000 exact match. Conditional approval depends on latest 2 years audited ITR & bank ABB.",
    },
    {
      id: "lap-hfc-c",
      name: "Sample HFC C",
      type: "Housing Finance Co.",
      status: "Insufficient Data",
      roi: 10.75,
      maxFoirPct: 60,
      maxLtvPct: 65,
      maxTicket: 30_000_000,
      minTicket: 500_000,
      note: "Business vintage years missing for self-employed rule check.",
      audit:
        "Income and collateral caps cover the ₹75 L request, but business vintage (minimum 3 years) is blank. Enter vintage to finalize status.",
    },
    {
      id: "lap-bank-d",
      name: "Sample Bank D",
      type: "Low-LTV Bank Program",
      status: "Not Matched",
      roi: 9.4,
      maxFoirPct: 55,
      maxLtvPct: 50,
      maxTicket: 75_000_000,
      minTicket: 2_000_000,
      note: "50% commercial LTV caps loan at ₹62.5 L vs ₹75 L requested.",
      audit:
        "Collateral cap of ₹62,50,000 falls short of ₹75,00,000 requirement by ₹12,50,000 under strict commercial property policy.",
    },
  ],
};

const STATUS_COLOR: Record<MatchStatus, string> = {
  "Basic Match": "text-emerald-700 font-semibold",
  Conditional: "text-amber-700 font-semibold",
  "Insufficient Data": "text-slate-600 font-semibold",
  "Not Matched": "text-rose-700 font-semibold",
};

interface SampleRm {
  id: string;
  name: string;
  designation: string;
  bankName: string;
  city: string;
  branchName: string;
  coverageAreas: string;
  products: string[];
  phoneMasked: string;
  emailMasked: string;
}

const SAMPLE_RMS: SampleRm[] = [
  {
    id: "rm-1",
    name: "Rajesh Kulkarni (Sample)",
    designation: "Senior Relationship Manager",
    bankName: "Sample Bank A",
    city: "Ahmedabad",
    branchName: "SG Highway Branch",
    coverageAreas: "Bopal, Prahlad Nagar, Satellite",
    products: ["Home Loan", "LAP"],
    phoneMasked: "+91 98XXX XX210",
    emailMasked: "rm.ahd1@example-bank.com",
  },
  {
    id: "rm-2",
    name: "Sneha Nair (Sample)",
    designation: "Area Sales Manager",
    bankName: "Sample NBFC B",
    city: "Surat",
    branchName: "Ring Road Hub",
    coverageAreas: "Vesu, Adajan, Varachha",
    products: ["LAP", "Business Loan"],
    phoneMasked: "+91 99XXX XX418",
    emailMasked: "rm.srt2@example-nbfc.com",
  },
  {
    id: "rm-3",
    name: "Vikram Desai (Sample)",
    designation: "Relationship Manager",
    bankName: "Sample HFC C",
    city: "Vadodara",
    branchName: "Alkapuri Branch",
    coverageAreas: "Gotri, Akota, Manjalpur",
    products: ["Home Loan", "Balance Transfer"],
    phoneMasked: "+91 97XXX XX805",
    emailMasked: "rm.brd3@example-hfc.com",
  },
  {
    id: "rm-4",
    name: "Karan Jadeja (Sample)",
    designation: "Auto & Retail Manager",
    bankName: "Sample Bank D",
    city: "Rajkot",
    branchName: "Yagnik Road Branch",
    coverageAreas: "Kalawad Road, University Road",
    products: ["Used Car", "Business Loan"],
    phoneMasked: "+91 96XXX XX532",
    emailMasked: "rm.rjk4@example-bank.com",
  },
  {
    id: "rm-5",
    name: "Meera Bhatt (Sample)",
    designation: "Cluster Sales Manager",
    bankName: "Sample Bank A",
    city: "Gandhinagar",
    branchName: "Infocity Branch",
    coverageAreas: "Kudasan, Sargasan, GIFT City",
    products: ["Home Loan", "LAP", "Balance Transfer"],
    phoneMasked: "+91 98XXX XX674",
    emailMasked: "rm.gnr5@example-bank.com",
  },
];

const RM_FILTERS = [
  "All",
  "Home Loan",
  "LAP",
  "Business Loan",
  "Used Car",
] as const;

const COMPARISON_ROWS = [
  {
    manual: "Lender rules scattered across WhatsApp chats, PDFs, and memory",
    loandesk:
      "One shared Lender Master with product, city, CIBIL, LTV & FOIR rules",
  },
  {
    manual: "Re-typing EMI & eligibility quotes every time a bank rate changes",
    loandesk: "Decimal-accurate EMI, FOIR, LTV, BT & ITR calculators built in",
  },
  {
    manual: "Sending plain text comparisons that confuse borrowers",
    loandesk: "One-click branded A4 Top-3 Offer PDF & multi-page Loan Report",
  },
  {
    manual: "Hunting for RM numbers and branch contacts in old phone logs",
    loandesk: "Searchable Bank RM Directory filtered by bank, city & product",
  },
  {
    manual: "Tracking commission inflows and sub-DSA payouts in loose sheets",
    loandesk: "Structured Cashflow & Payout ledger linked to disbursed cases",
  },
];

const FAQ_ITEMS = [
  {
    q: "How do the 3-day free trial and approval work?",
    a: "New registrations are reviewed and approved by the workspace owner to keep access private and organized. Once approved, accounts begin with a 3-day free trial before moving to the Monthly (₹999) or Yearly (₹9,999) plan.",
  },
  {
    q: "Can all approved team members add and edit lender policies?",
    a: "Yes. Approved users can add new lenders, edit existing policies, duplicate programs, and toggle Verified or Paused status inside the shared Lender Master. Permanent deletion remains restricted to the workspace owner.",
  },
  {
    q: "Which loan products are supported?",
    a: "Loan Desk covers 20 common retail and MSME products including Home Loans, Loan Against Property (LAP), Business & MSME Loans, Personal Loans, Balance Transfer, Top-Up, and Auto Loans—each with matching rules and document checklists.",
  },
  {
    q: "Does the Top-3 Offer PDF work directly without browser pop-up blocks?",
    a: "Yes. Loan Desk generates the A4 Loan Offer Comparison Sheet directly in the browser as a downloadable PDF with clean table formatting, match status labels, advisor notes, and a document checklist.",
  },
  {
    q: "What details can I store inside the Bank RM Directory?",
    a: "You can save each Relationship Manager's name, designation, bank or NBFC, branch, city, coverage areas, handled loan products, notes, and direct Call, WhatsApp, or Email links—searchable by city, product, or lender.",
  },
  {
    q: "Can I keep a local backup of my workspace data?",
    a: "Yes. Loan Desk includes JSON backup export so you can save local snapshots of your customers, applications, lenders, and cashflow ledger whenever required.",
  },
];

function computeLenderMetrics(
  borrower: SampleBorrowerCase,
  lender: SampleLender
) {
  const elig = calculateEligibility(
    borrower.monthlyIncome,
    borrower.existingEmi,
    lender.maxFoirPct,
    lender.roi,
    borrower.tenureMonths
  );
  const incomeCap = Math.round(elig.eligibleLoanAmount);
  const ltvCap = Math.round((borrower.propertyValue * lender.maxLtvPct) / 100);
  const maxEligible = Math.min(incomeCap, ltvCap, lender.maxTicket);
  const emiData = calculateEMI(
    borrower.requestedAmount,
    lender.roi,
    borrower.tenureMonths
  );
  const foirPct =
    ((borrower.existingEmi + emiData.emi) / borrower.monthlyIncome) * 100;
  const ltvPct = (borrower.requestedAmount / borrower.propertyValue) * 100;

  return {
    availableEmi: Math.round(elig.availableEmi),
    incomeCap,
    ltvCap,
    maxEligible,
    emi: Math.round(emiData.emi),
    foirPct,
    ltvPct,
  };
}

function compactLakhs(amount: number): string {
  if (amount >= 10_000_000) {
    return `${(amount / 10_000_000).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  if (amount >= 100_000) {
    return `${(amount / 100_000).toFixed(1).replace(/\.0$/, "")} L`;
  }
  return formatINR(amount);
}

/* 1. Smart Lender Matching Swipeable Screen Cards */
export function LenderMatchingShowcaseSection({
  onOpenSignIn,
}: {
  onOpenSignIn: () => void;
}) {
  const borrower = BORROWER_CASES["home-salaried"];
  const homeLenders = useMemo(
    () =>
      LENDERS_BY_CASE["home-salaried"].map((lender) => ({
        lender,
        metrics: computeLenderMetrics(borrower, lender),
      })),
    [borrower]
  );

  const bankA = homeLenders[0];
  const topThree = homeLenders.slice(0, 3);

  return (
    <section
      id="lender-matching"
      className="bg-[#f8fafc] border-b border-slate-200 scroll-mt-16 overflow-x-clip"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
                Smart Lender Matching
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#183661] tracking-tight"
                style={{ textWrap: "balance" }}
              >
                Swipe through key matching screens at a glance.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                From borrower policy screening to Top-3 Offer PDF export, see
                how each screen works—card by card.
              </p>
            </div>
            <p className="text-xs text-slate-500 shrink-0">
              Sample screen previews · Swipe or use arrows
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={70}>
          <CardSwipeDeck
            label="Lender Matching screen cards"
            cardCount={4}
            footerNote="Illustrative sample screens built from Loan Desk's live FOIR & LTV math."
            footerCtaLabel="Open Lender Matching"
            onFooterCta={onOpenSignIn}
          >
            {/* Card 1: Ranked Match Screen */}
            <article className="snap-start shrink-0 w-[88%] sm:w-[68%] md:w-[54%] lg:w-[44%] bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#183661] inline-flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#20519a]" />
                  01. Match Results Screen
                </span>
                <span className="text-slate-500 font-mono tabular-nums">
                  Home Loan · ₹40 L
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Four clear policy statuses
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Every bank and NBFC is ranked with transparent status labels
                    instead of guesswork before login.
                  </p>
                  <div className="pt-2 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                    {homeLenders.map(({ lender, metrics }) => (
                      <div
                        key={lender.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {lender.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {lender.roi.toFixed(2)}% p.a.
                            {lender.status === "Not Matched"
                              ? ""
                              : ` · EMI ${formatINR(metrics.emi)}`}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] shrink-0 ${STATUS_COLOR[lender.status]}`}
                        >
                          {lender.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  CIBIL 780 · Income ₹1.2 L/mo · Residential ₹60 L
                </p>
              </div>
            </article>

            {/* Card 2: Eligibility Audit Breakdown */}
            <article className="snap-start shrink-0 w-[88%] sm:w-[68%] md:w-[54%] lg:w-[44%] bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#183661] inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  02. Policy Audit Card
                </span>
                <span className="text-emerald-700 font-semibold">
                  Basic Match
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Exact cap-by-cap breakdown
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Inspect how income headroom, collateral LTV, and ticket caps
                    determine the final eligible loan amount.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-[11px] text-slate-500">
                        Income / FOIR Cap
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {formatINR(bankA.metrics.incomeCap)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-[11px] text-slate-500">
                        Collateral LTV Cap
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums text-[#183661] mt-0.5">
                        {formatINR(bankA.metrics.ltvCap)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-[11px] text-slate-500">
                        Available EMI
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {formatINR(bankA.metrics.availableEmi)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-[11px] text-slate-500">
                        LTV / FOIR Used
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {bankA.metrics.ltvPct.toFixed(0)}% /{" "}
                        {bankA.metrics.foirPct.toFixed(0)}%
                      </p>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Lowest cap binds automatically · Confirmed ₹0 existing EMI
                </p>
              </div>
            </article>

            {/* Card 3: Top-3 Offer Comparison PDF */}
            <article className="snap-start shrink-0 w-[88%] sm:w-[68%] md:w-[54%] lg:w-[44%] bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-[#183661] text-white flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-200" />
                  03. Top-3 Offer PDF
                </span>
                <span className="text-blue-200 font-mono">A4 Export</span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Share branded comparisons in one click
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Download a print-ready A4 comparison sheet for your top 3
                    shortlisted lenders directly—no browser pop-ups required.
                  </p>
                  <div className="pt-2 border-t border-slate-100 space-y-2.5 text-xs">
                    {topThree.map(({ lender, metrics }) => (
                      <div
                        key={lender.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50"
                      >
                        <span className="font-semibold text-slate-900 truncate">
                          {lender.name}
                        </span>
                        <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] shrink-0">
                          <span className="text-[#183661] font-semibold">
                            {lender.roi.toFixed(2)}%
                          </span>
                          <span className="text-slate-600">
                            {formatINR(metrics.emi)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Includes advisor note, fees &amp; 2-column document checklist
                </p>
              </div>
            </article>

            {/* Card 4: Shared Lender Master Controls */}
            <article className="snap-start shrink-0 w-[88%] sm:w-[68%] md:w-[54%] lg:w-[44%] bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#183661] inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#20519a]" />
                  04. Shared Lender Master
                </span>
                <span className="text-slate-500">20 Products</span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Update policies together across your team
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Every approved team member can add lenders, adjust ROI,
                    FOIR &amp; LTV slabs, duplicate schemes, or pause programs.
                  </p>
                  <div className="pt-2 border-t border-slate-100 space-y-2.5 text-xs">
                    {[
                      "Default ROI, LTV & FOIR thresholds",
                      "Product-wise & property-type LTV overrides",
                      "Verified & Paused policy status toggle",
                      "City & state serviceability rules",
                    ].map((point) => (
                      <div key={point} className="flex items-start gap-2 text-slate-700">
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Home · LAP · Business &amp; MSME · Personal · BT
                </p>
              </div>
            </article>
          </CardSwipeDeck>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* 2. EMI Calculation Chart & Schedule Table Section */
export function EmiChartAndTableSection() {
  const [loanAmount, setLoanAmount] = useState<number>(4_000_000);
  const [roiInput, setRoiInput] = useState<string>("8.75");
  const [tenureMonths, setTenureMonths] = useState<number>(240);
  const [scheduleView, setScheduleView] = useState<ScheduleView>("yearly");
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const annualRate = useMemo(() => {
    const val = Number.parseFloat(roiInput);
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(val, 40);
  }, [roiInput]);

  const emiResult = useMemo(
    () => calculateEMI(loanAmount, annualRate, tenureMonths),
    [loanAmount, annualRate, tenureMonths]
  );

  const monthlySchedule = useMemo(
    () => buildAmortizationSchedule(loanAmount, annualRate, tenureMonths),
    [loanAmount, annualRate, tenureMonths]
  );

  const yearlySchedule = useMemo(() => {
    const years: Array<{
      year: number;
      label: string;
      openingBalance: number;
      emiTotal: number;
      principalPaid: number;
      interestPaid: number;
      closingBalance: number;
    }> = [];
    for (let i = 0; i < monthlySchedule.length; i += 12) {
      const slice = monthlySchedule.slice(i, i + 12);
      if (slice.length === 0) continue;
      const yearNum = Math.floor(i / 12) + 1;
      years.push({
        year: yearNum,
        label: `Year ${yearNum}`,
        openingBalance: slice[0].openingBalance,
        emiTotal: slice.reduce((acc, r) => acc + r.emi, 0),
        principalPaid: slice.reduce((acc, r) => acc + r.principalPaid, 0),
        interestPaid: slice.reduce((acc, r) => acc + r.interestPaid, 0),
        closingBalance: slice[slice.length - 1].closingBalance,
      });
    }
    return years;
  }, [monthlySchedule]);

  const maxBarTotal = useMemo(
    () =>
      Math.max(
        1,
        ...yearlySchedule.map((y) => y.principalPaid + y.interestPaid)
      ),
    [yearlySchedule]
  );

  const principalPct = Math.max(0, Math.min(100, emiResult.principalRatio));
  const interestPct = Math.max(0, 100 - principalPct);

  // Donut SVG math (r=64, circumference = 2 * PI * 64)
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const principalStroke = (principalPct / 100) * circumference;
  const interestStroke = circumference - principalStroke;

  const activeBarData =
    hoveredYear !== null
      ? yearlySchedule.find((y) => y.year === hoveredYear) ?? null
      : null;

  const displayedMonths = monthlySchedule.slice(0, 12);

  return (
    <section
      id="emi-calculator"
      className="bg-white border-y border-slate-200 scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <ScrollReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-9">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
                EMI Calculation Chart &amp; Table
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#183661] tracking-tight"
                style={{ textWrap: "balance" }}
              >
                Live repayment breakdown with exact decimal rates.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Adjust loan amount, ROI (supports exact decimals like 11.56%),
                and tenure to preview the principal vs. interest chart and full
                repayment schedule table.
              </p>
            </div>
            <p className="text-xs text-slate-500 shrink-0">
              Powered by Loan Desk live EMI engine
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={70}>
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            {/* Top Controls + Key Readouts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200">
              <div className="lg:col-span-7 p-6 sm:p-7 border-b lg:border-b-0 lg:border-r border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ld-emi-amount"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Loan Amount (₹)
                    </label>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      {[2_500_000, 4_000_000, 7_500_000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setLoanAmount(v)}
                          className={`font-mono tabular-nums cursor-pointer hover:underline ${
                            loanAmount === v
                              ? "text-[#183661] font-semibold"
                              : "text-slate-500"
                          }`}
                        >
                          {compactLakhs(v)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="ld-emi-amount"
                    type="number"
                    min={100_000}
                    step={50_000}
                    value={loanAmount}
                    onChange={(e) =>
                      setLoanAmount(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#20519a] focus:ring-1 focus:ring-[#20519a]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ld-emi-roi"
                    className="text-xs font-semibold text-slate-700 block"
                  >
                    Interest Rate (% p.a.)
                  </label>
                  <input
                    id="ld-emi-roi"
                    type="number"
                    min={0}
                    max={40}
                    step="any"
                    inputMode="decimal"
                    value={roiInput}
                    onChange={(e) => setRoiInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#20519a] focus:ring-1 focus:ring-[#20519a]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ld-emi-tenure"
                    className="text-xs font-semibold text-slate-700 block"
                  >
                    Tenure (months)
                  </label>
                  <input
                    id="ld-emi-tenure"
                    type="number"
                    min={6}
                    max={360}
                    step={6}
                    value={tenureMonths}
                    onChange={(e) =>
                      setTenureMonths(
                        Math.max(
                          1,
                          Math.min(360, Number(e.target.value) || 12)
                        )
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#20519a] focus:ring-1 focus:ring-[#20519a]"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-7 bg-slate-50/75 grid grid-cols-3 gap-3 items-center">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Monthly EMI
                  </p>
                  <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-[#183661] mt-0.5">
                    {formatINR(emiResult.emi)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Total Interest
                  </p>
                  <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#20519a] mt-0.5">
                    {formatINR(emiResult.totalInterest)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Total Payable
                  </p>
                  <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatINR(emiResult.totalPayment)}
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              {/* Principal vs Interest Donut Chart */}
              <div className="lg:col-span-4 p-6 sm:p-7 flex flex-col items-center justify-center gap-5">
                <div className="relative w-44 h-44">
                  <svg
                    viewBox="0 0 160 160"
                    className="w-full h-full -rotate-90"
                    role="img"
                    aria-label={`Principal ${principalPct.toFixed(1)}% vs Interest ${interestPct.toFixed(1)}%`}
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="18"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#183661"
                      strokeWidth="18"
                      strokeDasharray={`${principalStroke} ${circumference}`}
                      strokeDashoffset={0}
                      className="transition-all duration-300"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="18"
                      strokeDasharray={`${interestStroke} ${circumference}`}
                      strokeDashoffset={-principalStroke}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                    <span className="text-[11px] text-slate-500">EMI / mo</span>
                    <span className="text-base font-bold font-mono tabular-nums text-[#183661]">
                      {formatINR(emiResult.emi)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#183661] shrink-0" />
                    <span className="text-slate-600">
                      Principal{" "}
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {principalPct.toFixed(1)}%
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#3b82f6] shrink-0" />
                    <span className="text-slate-600">
                      Interest{" "}
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {interestPct.toFixed(1)}%
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Yearly Principal vs Interest Stacked Bar Chart */}
              <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#183661]">
                      Yearly Principal vs. Interest Split
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hover or tap any year bar to inspect exact payment totals
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-700 min-h-[18px]">
                    {activeBarData ? (
                      <span>
                        <strong className="text-[#183661]">
                          {activeBarData.label}:
                        </strong>{" "}
                        Prin {compactLakhs(activeBarData.principalPaid)} · Int{" "}
                        {compactLakhs(activeBarData.interestPaid)} · Bal{" "}
                        {compactLakhs(activeBarData.closingBalance)}
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {yearlySchedule.length} year schedule ({tenureMonths} mo)
                      </span>
                    )}
                  </div>
                </div>

                <div className="h-48 pt-2 flex items-end gap-1 sm:gap-1.5 overflow-x-auto pb-1">
                  {yearlySchedule.map((y) => {
                    const total = y.principalPaid + y.interestPaid;
                    const totalH = Math.max(8, (total / maxBarTotal) * 100);
                    const prinShare = total > 0 ? (y.principalPaid / total) * 100 : 0;
                    const intShare = Math.max(0, 100 - prinShare);
                    const isHovered = hoveredYear === y.year;
                    return (
                      <button
                        key={y.year}
                        type="button"
                        onMouseEnter={() => setHoveredYear(y.year)}
                        onMouseLeave={() => setHoveredYear(null)}
                        onFocus={() => setHoveredYear(y.year)}
                        onBlur={() => setHoveredYear(null)}
                        aria-label={`${y.label}: Principal ${formatINR(y.principalPaid)}, Interest ${formatINR(y.interestPaid)}`}
                        className="flex-1 min-w-[14px] h-full flex flex-col justify-end items-center gap-1.5 group cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`w-full rounded-t-sm overflow-hidden flex flex-col justify-end transition-opacity ${
                            hoveredYear !== null && !isHovered
                              ? "opacity-45"
                              : "opacity-100"
                          }`}
                          style={{ height: `${totalH}%` }}
                        >
                          <div
                            className="w-full bg-[#3b82f6]"
                            style={{ height: `${intShare}%` }}
                          />
                          <div
                            className="w-full bg-[#183661]"
                            style={{ height: `${prinShare}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 group-hover:text-[#183661]">
                          {y.year}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Repayment Schedule Table */}
            <div>
              <div className="px-5 sm:px-7 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#183661]">
                  Repayment Schedule Table
                </h3>
                <div
                  role="tablist"
                  aria-label="Schedule view"
                  className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                >
                  {(
                    [
                      { id: "yearly", label: "Yearly Summary" },
                      { id: "monthly", label: "First 12 Months" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      role="tab"
                      type="button"
                      aria-selected={scheduleView === opt.id}
                      onClick={() => setScheduleView(opt.id)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        scheduleView === opt.id
                          ? "bg-white text-[#183661] shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                <table className="w-full text-xs sm:text-[13px] border-collapse min-w-[660px]">
                  <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 pl-5 sm:pl-7 pr-3 text-left font-semibold">
                        {scheduleView === "yearly" ? "Year" : "Month"}
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Opening Balance
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Total Paid
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Principal
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Interest
                      </th>
                      <th className="py-2.5 pl-3 pr-5 sm:pr-7 text-right font-semibold">
                        Closing Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scheduleView === "yearly"
                      ? yearlySchedule.map((row) => (
                          <tr
                            key={row.year}
                            className="hover:bg-slate-50 transition-colors"
                          >
                            <td className="py-2.5 pl-5 sm:pl-7 pr-3 font-semibold text-slate-900">
                              {row.label}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                              {formatINR(row.openingBalance)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                              {formatINR(row.emiTotal)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#183661] font-medium">
                              {formatINR(row.principalPaid)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#20519a]">
                              {formatINR(row.interestPaid)}
                            </td>
                            <td className="py-2.5 pl-3 pr-5 sm:pr-7 text-right font-mono tabular-nums text-slate-700">
                              {formatINR(row.closingBalance)}
                            </td>
                          </tr>
                        ))
                      : displayedMonths.map((row) => (
                          <tr
                            key={row.month}
                            className="hover:bg-slate-50 transition-colors"
                          >
                            <td className="py-2.5 pl-5 sm:pl-7 pr-3 font-semibold text-slate-900">
                              Month {row.month}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                              {formatINR(row.openingBalance)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                              {formatINR(row.emi)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#183661] font-medium">
                              {formatINR(row.principalPaid)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#20519a]">
                              {formatINR(row.interestPaid)}
                            </td>
                            <td className="py-2.5 pl-3 pr-5 sm:pr-7 text-right font-mono tabular-nums text-slate-700">
                              {formatINR(row.closingBalance)}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* 3. Bank RM Directory Swipeable Screen Cards */
export function RmDirectoryShowcaseSection({
  onOpenSignIn,
}: {
  onOpenSignIn: () => void;
}) {
  return (
    <section
      id="rm-directory"
      className="bg-[#f8fafc] border-b border-slate-200 scroll-mt-16 overflow-x-clip"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
                Bank RM Directory
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#183661] tracking-tight"
                style={{ textWrap: "balance" }}
              >
                Swipe through branch &amp; RM contact cards.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Keep Relationship Managers organized by city, branch, coverage
                area, and loan product—ready for quick Call, WhatsApp, or Email
                outreach.
              </p>
            </div>
            <p className="text-xs text-slate-500 shrink-0">
              Sample contact cards · Masked details
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={70}>
          <CardSwipeDeck
            label="Bank RM Directory screen cards"
            cardCount={SAMPLE_RMS.length}
            footerNote="Inside the app: filter by bank, city, or product with one-click WhatsApp intros."
            footerCtaLabel="Open RM Directory"
            onFooterCta={onOpenSignIn}
          >
            {SAMPLE_RMS.map((rm, idx) => (
              <article
                key={rm.id}
                className="snap-start shrink-0 w-[85%] sm:w-[60%] md:w-[46%] lg:w-[38%] bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#183661] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#20519a]" />
                    {rm.city}
                  </span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    0{idx + 1} / 0{SAMPLE_RMS.length}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {rm.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rm.designation}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-800">
                        <Building2 className="w-3.5 h-3.5 text-[#20519a] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">{rm.bankName}</p>
                          <p className="text-slate-500">{rm.branchName}</p>
                        </div>
                      </div>
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">
                          Areas:
                        </span>{" "}
                        {rm.coverageAreas}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">
                          Products:
                        </span>{" "}
                        {rm.products.join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
                    <p className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-800">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {rm.phoneMasked}
                    </p>
                    <p className="flex items-center gap-1.5 text-slate-500 truncate">
                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{rm.emailMasked}</span>
                    </p>
                    <div className="pt-2 flex items-center gap-4 text-[11px] font-semibold text-[#20519a]">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> Call
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <MessageCircle className="w-3 h-3" /> WhatsApp
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> Email
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </CardSwipeDeck>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function ManualVsLoanDeskSection() {
  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
      <ScrollReveal>
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
            Why Advisors Switch
          </p>
          <h2
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
            style={{ textWrap: "balance" }}
          >
            Replace scattered spreadsheets with one repeatable process.
          </h2>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-xl overflow-hidden bg-white divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <ScrollReveal delayMs={40} className="p-6 sm:p-8 bg-slate-50/60">
          <h3 className="text-sm font-bold text-slate-700 pb-4 border-b border-slate-200">
            Manual Excel, PDFs &amp; Chat
          </h3>
          <ul className="mt-5 space-y-3.5 text-sm text-slate-600">
            {COMPARISON_ROWS.map((row) => (
              <li key={row.manual} className="flex items-start gap-2.5">
                <X className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>{row.manual}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>

        <ScrollReveal delayMs={120} className="p-6 sm:p-8 bg-white">
          <h3 className="text-sm font-bold text-[#183661] pb-4 border-b border-slate-200">
            With Loan Desk
          </h3>
          <ul className="mt-5 space-y-3.5 text-sm text-slate-800">
            {COMPARISON_ROWS.map((row) => (
              <li key={row.loandesk} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{row.loandesk}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="faq"
      className="bg-white border-t border-slate-200 scroll-mt-16"
    >
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <ScrollReveal>
          <div className="mb-10">
            <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
              Frequently Asked Questions
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              style={{ textWrap: "balance" }}
            >
              Practical answers before you get started.
            </h2>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={60}>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:text-[#183661] transition-colors"
                  >
                    <span className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#20519a]" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-300 ease-out ${
                      isOpen ? "max-h-48 opacity-100 pb-5" : "max-h-0 opacity-0"
                    }`}
                  >
                    <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                      {item.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

interface CardSwipeDeckProps {
  label: string;
  cardCount: number;
  footerNote: string;
  footerCtaLabel: string;
  onFooterCta: () => void;
  children: ReactNode;
}

function CardSwipeDeck({
  label,
  cardCount,
  footerNote,
  footerCtaLabel,
  onFooterCta,
  children,
}: CardSwipeDeckProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    let rafId = 0;
    const syncState = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      setAtStart(el.scrollLeft <= 6);
      setAtEnd(el.scrollLeft >= maxScroll - 6);

      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 20 : el.clientWidth;
      const idx = Math.round(el.scrollLeft / Math.max(1, step));
      setActiveIndex(Math.max(0, Math.min(cardCount - 1, idx)));
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncState);
    };

    syncState();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [cardCount]);

  const scrollToCard = (targetIndex: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(cardCount - 1, targetIndex));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({
        left: card.offsetLeft,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div
        ref={scrollerRef}
        aria-label={label}
        className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>

      {/* Swipe Controls & Progress Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex - 1)}
              disabled={atStart}
              aria-label={`Previous card in ${label}`}
              className="w-9 h-9 rounded-full border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:border-[#183661] hover:text-[#183661] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex + 1)}
              disabled={atEnd}
              aria-label={`Next card in ${label}`}
              className="w-9 h-9 rounded-full border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:border-[#183661] hover:text-[#183661] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5" aria-label="Card position">
            {Array.from({ length: cardCount }).map((_, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToCard(idx)}
                  aria-label={`Go to card ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active
                      ? "w-6 bg-[#183661]"
                      : "w-2 bg-slate-300 hover:bg-slate-400"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="text-slate-500">{footerNote}</span>
          <button
            type="button"
            onClick={onFooterCta}
            className="font-semibold text-[#20519a] hover:text-[#183661] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>{footerCtaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
