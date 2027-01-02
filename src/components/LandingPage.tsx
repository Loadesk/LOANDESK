import { useState } from "react";
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  FileText,
  Layers,
  Lock,
  MessageCircle,
  Wallet,
} from "lucide-react";
import {
  EmiChartAndTableSection,
  FaqSection,
  LenderMatchingShowcaseSection,
  ManualVsLoanDeskSection,
  RmDirectoryShowcaseSection,
} from "./LandingInteractiveSections";
import { ScrollProgressBar, ScrollReveal } from "./ScrollReveal";

interface LandingPageProps {
  onOpenSignIn: () => void;
  heroImageUrl: string;
}

const FEATURES = [
  {
    index: "01",
    icon: Layers,
    title: "Customer & Loan Pipeline",
    description:
      "Track every borrower file from Lead and Intake through Docs Pending, Logged In, Sanctioned, and Disbursed in one organized workspace.",
  },
  {
    index: "02",
    icon: Building2,
    title: "Smart Lender Matching",
    description:
      "Match borrower profiles against your Lender Master policies for CIBIL, FOIR, LTV, vintage, ticket size, and loan products in seconds.",
  },
  {
    index: "03",
    icon: Calculator,
    title: "Eligibility & ITR Back-Working",
    description:
      "Calculate EMI, FOIR, LTV, balance transfer savings, and balance-sheet / ITR-based loan eligibility including assets, liabilities, and profit.",
  },
  {
    index: "04",
    icon: FileText,
    title: "Multi-Page Loan Report PDF",
    description:
      "Generate crisp, print-ready application reports with your DSA header, co-applicant tabs, existing loans, collateral, and declarations.",
  },
  {
    index: "05",
    icon: MessageCircle,
    title: "Direct WhatsApp Sharing",
    description:
      "Send formatted loan summaries, EMI breakups, and yearly or 12-month repayment schedules straight to clients on WhatsApp.",
  },
  {
    index: "06",
    icon: Wallet,
    title: "Cashflow & Payout Ledger",
    description:
      "Record commission inflows, sub-DSA payouts, and operating expenses with clear visibility into every disbursed file.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "Step 1",
    title: "Capture Borrower & Match Lenders",
    description:
      "Enter applicant details once, check document readiness, calculate eligibility ratios, and shortlist eligible banks and NBFCs instantly.",
  },
  {
    step: "Step 2",
    title: "Build the Offer & Loan Report PDF",
    description:
      "Export a Top-3 Offer Comparison PDF or prefill primary and co-applicant details, collateral, and references into a clean multi-page PDF.",
  },
  {
    step: "Step 3",
    title: "Share Schedules & Close Faster",
    description:
      "Send clients live loan summaries and repayment schedules on WhatsApp while tracking stage updates and payouts through disbursement.",
  },
];

const PLAN_BENEFITS = [
  "Unlimited customer & loan applications",
  "Shared Lender Master & policy-based matching",
  "EMI, FOIR, LTV & ITR eligibility calculators",
  "Top-3 Offer PDF & multi-page Loan Report",
  "Direct WhatsApp loan summary & schedule sharing",
  "Cashflow & Payout ledger + JSON backup export",
];

export function LandingPage({ onOpenSignIn, heroImageUrl }: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Top Navigation (Original Layout + Smooth Scroll Progress Bar) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-[#183661] shrink-0 whitespace-nowrap"
          >
            <div className="w-8 h-8 rounded-lg bg-[#183661] text-white flex items-center justify-center font-bold text-sm tracking-tight">
              LD
            </div>
            <span className="text-lg font-bold tracking-tight">Loan Desk</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#lender-matching"
              className="hover:text-[#183661] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lender Match
            </a>
            <a
              href="#features"
              className="hover:text-[#183661] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#emi-calculator"
              className="hover:text-[#183661] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              EMI Chart
            </a>
            <a
              href="#rm-directory"
              className="hover:text-[#183661] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              RM Directory
            </a>
            <a
              href="#plans"
              className="hover:text-[#183661] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Plans
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenSignIn}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183661] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Web App Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <ScrollProgressBar />
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section (Original Layout & Original Photo) */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6 ld-anim-up">
              <p className="text-xs font-semibold tracking-wider text-[#20519a]">
                Loan Advisory &amp; DSA Workspace
              </p>

              <h1
                className="text-4xl sm:text-5xl font-bold text-[#183661] tracking-tight leading-[1.1]"
                style={{ textWrap: "balance" }}
              >
                Run your entire loan desk from one clean workspace.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Built for DSAs and loan advisors to manage customer pipelines,
                match lenders, calculate eligibility, generate multi-page PDF
                loan reports, and share repayment schedules on WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#20519a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#183661] transition-colors cursor-pointer shadow-sm"
                >
                  <span>Web App Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#lender-matching"
                  className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-semibold text-slate-700 hover:text-[#183661] hover:underline underline-offset-4 transition-colors"
                >
                  See Lender Matching
                </a>
              </div>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Home Loans</span>
                <span aria-hidden="true">·</span>
                <span>LAP</span>
                <span aria-hidden="true">·</span>
                <span>Business &amp; MSME Loans</span>
                <span aria-hidden="true">·</span>
                <span>Personal Loans</span>
                <span aria-hidden="true">·</span>
                <span>Balance Transfer</span>
              </div>
            </div>

            <div className="lg:col-span-7 ld-anim-up-d1">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-lg">
                {heroImgError ? (
                  <div className="w-full aspect-[16/7] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#183661] to-[#20519a] text-white">
                    <p className="text-xl font-bold tracking-tight">
                      Loan Desk
                    </p>
                    <p className="text-sm text-blue-100/85 mt-2 max-w-xs">
                      Integrated Loan Processing &amp; Documentation Suite
                    </p>
                  </div>
                ) : (
                  <img
                    src={heroImageUrl}
                    alt="Loan Desk Management Dashboard overview with pipeline stages and loan product breakdown"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-auto block"
                  />
                )}
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 px-0.5">
                <span>Sample dashboard figures for illustration</span>
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <Lock className="w-3 h-3" />
                  Invite-only access
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Smart Lender Matching Section */}
        <LenderMatchingShowcaseSection onOpenSignIn={onOpenSignIn} />

        {/* Original Core Features Grid (Enhanced with smooth staggered scroll reveals) */}
        <section
          id="features"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20 scroll-mt-16"
        >
          <ScrollReveal>
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
                Everything inside the Web App
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: "balance" }}
              >
                Practical tools built for daily loan processing.
              </h2>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-slate-200 bg-white">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <ScrollReveal
                  key={feat.index}
                  delayMs={idx * 55}
                  yOffset={18}
                  className="p-6 sm:p-7 border-r border-b border-slate-200 space-y-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono tabular-nums font-medium text-slate-400">
                      {feat.index}
                    </span>
                    <Icon className="w-5 h-5 text-[#20519a]" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feat.description}
                  </p>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* EMI Calculation Chart & Schedule Table */}
        <EmiChartAndTableSection />

        {/* Bank RM Directory Sample Section */}
        <RmDirectoryShowcaseSection onOpenSignIn={onOpenSignIn} />

        {/* Manual Desk vs Loan Desk Comparison */}
        <ManualVsLoanDeskSection />

        {/* Original Workflow Band */}
        <section id="workflow" className="bg-[#183661] text-white scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
            <ScrollReveal>
              <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold tracking-wider text-blue-200 mb-2">
                    How it works
                  </p>
                  <h2
                    className="text-2xl sm:text-3xl font-bold tracking-tight"
                    style={{ textWrap: "balance" }}
                  >
                    From first inquiry to final payout in three clear steps.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#183661] hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
                >
                  <span>Open Web App Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-white/15">
              {WORKFLOW_STEPS.map((item, idx) => (
                <ScrollReveal
                  key={item.step}
                  delayMs={idx * 90}
                  yOffset={18}
                  className="space-y-2.5"
                >
                  <p className="text-xs font-mono text-blue-200">{item.step}</p>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-blue-100/85 leading-relaxed">
                    {item.description}
                  </p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Original Plans Section */}
        <section
          id="plans"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20 scroll-mt-16"
        >
          <ScrollReveal>
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-wider text-[#20519a] mb-2">
                Subscription plans
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: "balance" }}
              >
                Simple pricing for active loan advisors.
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Approved accounts begin with a 3-day free trial. New
                registrations are reviewed by the workspace owner before access
                is enabled.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            <ScrollReveal delayMs={40}>
              <div className="h-full bg-white border border-slate-200 rounded-xl p-7 flex flex-col">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">
                    Monthly Plan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Flexible month-to-month access
                  </p>
                </div>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                    ₹999
                  </span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600 flex-1">
                  {PLAN_BENEFITS.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#20519a] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="mt-7 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Web App Sign In
                </button>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={120}>
              <div className="h-full bg-white border border-[#20519a] rounded-xl p-7 flex flex-col shadow-sm">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      Yearly Plan
                    </h3>
                    <span className="text-xs font-semibold text-emerald-700">
                      Save ₹1,989
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Equivalent to ₹833 / month · 2 months free
                  </p>
                </div>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums text-[#183661]">
                    ₹9,999
                  </span>
                  <span className="text-sm text-slate-500">/ year</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600 flex-1">
                  {PLAN_BENEFITS.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="mt-7 w-full rounded-lg bg-[#20519a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#183661] transition-colors cursor-pointer"
                >
                  Web App Sign In
                </button>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <FaqSection />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-slate-700 font-semibold">
            <span>Loan Desk</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-normal text-slate-500">
              Integrated Loan Processing &amp; Documentation Suite
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#lender-matching" className="hover:text-slate-900">
              Lender Match
            </a>
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#emi-calculator" className="hover:text-slate-900">
              EMI Chart
            </a>
            <a href="#rm-directory" className="hover:text-slate-900">
              RM Directory
            </a>
            <a href="#plans" className="hover:text-slate-900">
              Plans
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="font-semibold text-[#20519a] hover:underline cursor-pointer"
            >
              Web App Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
