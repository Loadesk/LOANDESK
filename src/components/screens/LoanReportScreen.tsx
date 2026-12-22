import { useState, type ReactNode } from "react";
import {
  Download,
  Eye,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AmountInput } from "../AmountInput";
import { WhatsAppShareModal } from "../WhatsAppShareModal";
import { parseAmountInput } from "../../lib/loan-math";
import type { WhatsAppLoanPayload } from "../../lib/whatsapp-share";
import {
  createEmptyCoApplicant,
  createEmptyLoanReport,
  EMPTY_EXISTING_LOAN_ROW,
  EMPTY_PARTNER_ROW,
  generateLoanReportPdf,
  type BankAccountDetail,
  type CoApplicantData,
  type LoanReportData,
  type PersonalReferenceDetail,
} from "../../lib/loan-report-pdf";
import { LoanReportCoApplicantTab } from "./LoanReportCoApplicantTab";
import type { LoanApplication } from "../../types/loandesk";

interface LoanReportScreenProps {
  applications: LoanApplication[];
}

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15";

const labelCls = "block text-xs font-semibold text-slate-700 mb-1";

function toggleArrayItem(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

function SectionCard({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="bg-white rounded-xl border border-slate-200 overflow-hidden"
    >
      <div className="bg-[#183661] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold tracking-wider uppercase text-white">
          {title}
        </h2>
        {subtitle && (
          <span className="text-[11px] text-slate-200">{subtitle}</span>
        )}
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </section>
  );
}

function RadioChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T | "";
  onChange: (next: T | "") => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(active ? "" : opt)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CheckboxChips({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: readonly string[];
  selected: string[];
  onToggle: (item: string) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "border-[#20519a] bg-[#eef4ff] text-[#20519a]"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {active ? "✓ " : ""}
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LoanReportScreen({
  applications,
}: LoanReportScreenProps) {
  const [report, setReport] = useState<LoanReportData>(() =>
    createEmptyLoanReport()
  );
  const [selectedAppId, setSelectedAppId] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  const [activeApplicantTab, setActiveApplicantTab] = useState<string>("primary");

  const setField = <K extends keyof LoanReportData>(
    key: K,
    value: LoanReportData[K]
  ) => {
    setReport((prev) => ({ ...prev, [key]: value }));
  };

  const handlePrefillApplication = (appId: string) => {
    setSelectedAppId(appId);
    const app = applications.find((a) => a.id === appId);
    if (!app) return;

    let occupation: LoanReportData["occupation"] = "";
    let businessCompanyType: LoanReportData["businessCompanyType"] = "";
    if (app.constitution === "Individual - Salaried") occupation = "Salaried";
    else if (app.constitution === "Individual - Self-employed")
      occupation = "Self employed professional";
    else if (app.constitution === "Proprietorship") {
      occupation = "Business";
      businessCompanyType = "Proprietorship";
    } else if (
      app.constitution === "Partnership" ||
      app.constitution === "LLP"
    ) {
      occupation = "Business";
      businessCompanyType =
        app.constitution === "LLP" ? "Ltd. Liability Co" : "Partnership";
    } else if (app.constitution === "Private Limited Company") {
      occupation = "Business";
      businessCompanyType = "Pvt. Ltd";
    } else if (app.constitution === "Public Limited Company") {
      occupation = "Business";
      businessCompanyType = "Public Ltd";
    }

    const annualIncome =
      app.monthlyIncome > 0
        ? (app.monthlyIncome * 12).toLocaleString("en-IN")
        : "";
    const reqAmt =
      app.requestedAmount > 0
        ? app.requestedAmount.toLocaleString("en-IN")
        : "";

    setReport((prev) => ({
      ...prev,
      applicationDate: app.applicationDate || prev.applicationDate,
      applicantName: app.applicantName || prev.applicantName,
      mobile: app.mobile || prev.mobile,
      pan: app.pan || prev.pan,
      occupation: occupation || prev.occupation,
      businessCompanyType: businessCompanyType || prev.businessCompanyType,
      annualIncome: annualIncome || prev.annualIncome,
      requestedLoanAmount: reqAmt || prev.requestedLoanAmount,
      requestedTenureMonths:
        app.tenureMonths > 0
          ? String(app.tenureMonths)
          : prev.requestedTenureMonths,
    }));
  };

  const updateBank = (
    which: "bank1" | "bank2",
    patch: Partial<BankAccountDetail>
  ) => {
    setReport((prev) => ({
      ...prev,
      [which]: { ...prev[which], ...patch },
    }));
  };

  const updateRef = (
    which: "reference1" | "reference2",
    patch: Partial<PersonalReferenceDetail>
  ) => {
    setReport((prev) => ({
      ...prev,
      [which]: { ...prev[which], ...patch },
    }));
  };

  const handleDownloadPdf = () => {
    generateLoanReportPdf(report);
  };

  const handleReset = () => {
    setSelectedAppId("");
    setActiveApplicantTab("primary");
    setReport(createEmptyLoanReport());
  };

  const handleAddCoApplicant = () => {
    const nextIndex = report.coApplicants.length + 1;
    const newCo = createEmptyCoApplicant(nextIndex);
    setReport((prev) => ({
      ...prev,
      coApplicants: [...prev.coApplicants, newCo],
    }));
    setActiveApplicantTab(newCo.id);
    setShowPreview(false);
  };

  const handleUpdateCoApplicant = (
    id: string,
    patch: Partial<CoApplicantData>
  ) => {
    setReport((prev) => ({
      ...prev,
      coApplicants: prev.coApplicants.map((co) =>
        co.id === id ? { ...co, ...patch } : co
      ),
    }));
  };

  const handleRemoveCoApplicant = (id: string) => {
    setReport((prev) => {
      const next = prev.coApplicants.filter((co) => co.id !== id);
      if (activeApplicantTab === id) {
        setActiveApplicantTab("primary");
      }
      return { ...prev, coApplicants: next };
    });
  };

  const activeCoIndex = report.coApplicants.findIndex(
    (c) => c.id === activeApplicantTab
  );
  const activeCoApplicant =
    activeCoIndex >= 0 ? report.coApplicants[activeCoIndex] : null;
  const totalPdfPages = 3 + report.coApplicants.length;

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Loan Report</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Enter full borrower, co-applicant, firm, income, loan, collateral,
              and reference details to generate a formatted {totalPdfPages}-page
              PDF application report.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {showPreview ? (
                <>
                  <Pencil className="w-4 h-4" />
                  Edit Form
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Preview Layout
                </>
              )}
            </button>
            {showPreview && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setShowWhatsApp(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              Share via WhatsApp
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Generate PDF
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <div className="max-w-xl">
            <label className={labelCls}>
              Prefill from Saved Customer Application
            </label>
            <select
              value={selectedAppId}
              onChange={(e) => handlePrefillApplication(e.target.value)}
              className={inputCls}
            >
              <option value="">-- Select customer application (optional) --</option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.applicantName} · {app.loanType} · ₹
                  {app.requestedAmount.toLocaleString("en-IN")}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!showPreview && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveApplicantTab("primary")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeApplicantTab === "primary"
                    ? "border-[#183661] bg-[#183661] text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Primary Applicant
              </button>

              {report.coApplicants.map((co, idx) => {
                const isActive = activeApplicantTab === co.id;
                const displayName = co.applicantName.trim();
                return (
                  <button
                    key={co.id}
                    type="button"
                    onClick={() => setActiveApplicantTab(co.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? "border-[#183661] bg-[#183661] text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    Co-Applicant {idx + 1}
                    {displayName ? ` · ${displayName}` : ""}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleAddCoApplicant}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#20519a] bg-[#eef4ff] px-3 py-1.5 text-xs font-semibold text-[#20519a] hover:bg-[#e2ecff] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Co-Applicant
              </button>
            </div>

            {activeApplicantTab === "primary" && (
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  ["sec-header", "Form Header"],
                  ["sec-applicant", "Applicant Details"],
                  ["sec-personal", "Personal Details"],
                  ["sec-address", "Address Details"],
                  ["sec-company", "Company & Partners"],
                  ["sec-income", "Income & Banks"],
                  ["sec-loans", "Existing & Requested Loan"],
                  ["sec-collateral", "Collateral"],
                  ["sec-reference", "References & Declaration"],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={`#${href}`}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 hover:bg-[#eef4ff] hover:text-[#20519a] font-medium"
                  >
                    {label}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showPreview ? (
        <LoanReportPreview report={report} />
      ) : activeCoApplicant ? (
        <LoanReportCoApplicantTab
          index={activeCoIndex}
          coApplicant={activeCoApplicant}
          primaryReport={report}
          onChange={(patch) =>
            handleUpdateCoApplicant(activeCoApplicant.id, patch)
          }
          onRemove={() => handleRemoveCoApplicant(activeCoApplicant.id)}
        />
      ) : (
        <div className="space-y-5">
          {/* Header Meta */}
          <SectionCard
            id="sec-header"
            title="Application Form Header"
            subtitle="Page 1 Header & Slip"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>DSAs Name</label>
                <input
                  type="text"
                  value={report.lenderName}
                  onChange={(e) => setField("lenderName", e.target.value)}
                  placeholder="e.g. ABC FINANCIAL SERVICES"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Application No. (Appl No)</label>
                <input
                  type="text"
                  value={report.applNo}
                  onChange={(e) => setField("applNo", e.target.value)}
                  placeholder="e.g. 20853031"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Application Date</label>
                <input
                  type="date"
                  value={report.applicationDate}
                  onChange={(e) => setField("applicationDate", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Form Version</label>
                <input
                  type="text"
                  value={report.formVersion}
                  onChange={(e) => setField("formVersion", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </SectionCard>

          {/* Page 1: Applicant Details */}
          <SectionCard
            id="sec-applicant"
            title="Applicant Details"
            subtitle="Page 1"
          >
            <RadioChips
              label="Occupation"
              options={[
                "Salaried",
                "Business",
                "Self employed professional",
                "Retired",
                "Housewife",
                "Student",
                "Other",
              ]}
              value={report.occupation}
              onChange={(v) => setField("occupation", v)}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <RadioChips
                label="If Self employed professional"
                options={[
                  "Doctor",
                  "CA / CS",
                  "Consultant",
                  "Architect",
                  "Lawyer",
                  "Other",
                ]}
                value={report.sepProfession}
                onChange={(v) => setField("sepProfession", v)}
              />
              <RadioChips
                label="If Business — Type of company"
                options={[
                  "Proprietorship",
                  "Partnership",
                  "Pvt. Ltd",
                  "Public Ltd",
                  "Ltd. Liability Co",
                  "Other",
                ]}
                value={report.businessCompanyType}
                onChange={(v) => setField("businessCompanyType", v)}
              />
              <RadioChips
                label="If Business — Nature of business"
                options={[
                  "Manufacturer",
                  "Agriculturist",
                  "Service Provider",
                  "Trade/Distributor",
                  "Retailers",
                  "Other",
                ]}
                value={report.businessNature}
                onChange={(v) => setField("businessNature", v)}
              />
              <RadioChips
                label="If Salaried — Type of company"
                options={[
                  "Pvt Ltd",
                  "Partnership",
                  "Proprietor",
                  "Public Ltd",
                  "PSU",
                  "Govt",
                  "MNC",
                  "Other",
                ]}
                value={report.salariedCompanyType}
                onChange={(v) => setField("salariedCompanyType", v)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Designation</label>
                <input
                  type="text"
                  value={report.designation}
                  onChange={(e) => setField("designation", e.target.value)}
                  className={inputCls}
                />
              </div>
              <RadioChips
                label="GSTIN available"
                options={["Yes", "No"]}
                value={report.gstinAvailable}
                onChange={(v) => setField("gstinAvailable", v)}
              />
              <div>
                <label className={labelCls}>GSTIN No.</label>
                <input
                  type="text"
                  value={report.gstinNo}
                  onChange={(e) => setField("gstinNo", e.target.value)}
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelCls}>Effective Date</label>
                <input
                  type="date"
                  value={report.gstinEffectiveDate}
                  onChange={(e) =>
                    setField("gstinEffectiveDate", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <RadioChips
                label="Please tell us about yourself"
                options={["Applicant", "Co-applicant", "Guarantor"]}
                value={report.applicantRole}
                onChange={(v) => setField("applicantRole", v)}
              />
              <div>
                <label className={labelCls}>Relationship with Applicant</label>
                <input
                  type="text"
                  value={report.relationshipWithApplicant}
                  onChange={(e) =>
                    setField("relationshipWithApplicant", e.target.value)
                  }
                  placeholder="Self / Spouse / Partner"
                  className={inputCls}
                />
              </div>
              <RadioChips
                label="Preferred mode of Communication"
                options={["Whatsapp", "SMS", "E Mail"]}
                value={report.preferredCommunication}
                onChange={(v) => setField("preferredCommunication", v)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <RadioChips
                label="ZED Certificate Available"
                options={["Yes", "No"]}
                value={report.zedAvailable}
                onChange={(v) => setField("zedAvailable", v)}
              />
              <RadioChips
                label="ZED Category"
                options={["Bronze", "Silver", "Gold", "NA"]}
                value={report.zedCategory}
                onChange={(v) => setField("zedCategory", v)}
              />
              <div>
                <label className={labelCls}>ZED Certificate No.</label>
                <input
                  type="text"
                  value={report.zedCertificateNo}
                  onChange={(e) =>
                    setField("zedCertificateNo", e.target.value)
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </SectionCard>

          {/* Page 1: Personal Details */}
          <SectionCard
            id="sec-personal"
            title="Personal Details (In case Applicant is an Individual)"
            subtitle="Page 1"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <RadioChips
                label="Title"
                options={["Mr.", "Ms.", "Dr."]}
                value={report.title}
                onChange={(v) => setField("title", v)}
              />
              <div className="sm:col-span-3">
                <label className={labelCls}>Applicant Name</label>
                <input
                  type="text"
                  value={report.applicantName}
                  onChange={(e) => setField("applicantName", e.target.value)}
                  placeholder="FULL NAME IN CAPITAL LETTERS"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Father's Name</label>
                <input
                  type="text"
                  value={report.fathersName}
                  onChange={(e) => setField("fathersName", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Spouse Name</label>
                <input
                  type="text"
                  value={report.spouseName}
                  onChange={(e) => setField("spouseName", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Mother's Name</label>
                <input
                  type="text"
                  value={report.mothersName}
                  onChange={(e) => setField("mothersName", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Date of Birth</label>
                <input
                  type="date"
                  value={report.dob}
                  onChange={(e) => setField("dob", e.target.value)}
                  className={inputCls}
                />
              </div>
              <RadioChips
                label="Gender"
                options={["Male", "Female"]}
                value={report.gender}
                onChange={(v) => setField("gender", v)}
              />
              <RadioChips
                label="Marital Status"
                options={["Married", "Single"]}
                value={report.maritalStatus}
                onChange={(v) => setField("maritalStatus", v)}
              />
              <div>
                <label className={labelCls}>No. of dependents</label>
                <input
                  type="number"
                  min={0}
                  value={report.noOfDependents}
                  onChange={(e) => setField("noOfDependents", e.target.value)}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <RadioChips
                label="Education"
                options={["U G", "Graduate", "P G & above", "Others"]}
                value={report.education}
                onChange={(v) => setField("education", v)}
              />
              <div>
                <label className={labelCls}>Mobile</label>
                <input
                  type="tel"
                  value={report.mobile}
                  onChange={(e) => setField("mobile", e.target.value)}
                  placeholder="10-digit mobile number"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>PAN</label>
                <input
                  type="text"
                  maxLength={10}
                  value={report.pan}
                  onChange={(e) => setField("pan", e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Religion</label>
                <input
                  type="text"
                  value={report.religion}
                  onChange={(e) => setField("religion", e.target.value)}
                  className={inputCls}
                />
              </div>
              <RadioChips
                label="Category"
                options={["SC", "ST", "OBC", "Others"]}
                value={report.socialCategory}
                onChange={(v) => setField("socialCategory", v)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Driving License No.</label>
                <input
                  type="text"
                  value={report.drivingLicenseNo}
                  onChange={(e) =>
                    setField("drivingLicenseNo", e.target.value)
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Driving License Exp. Date</label>
                <input
                  type="date"
                  value={report.drivingLicenseExp}
                  onChange={(e) =>
                    setField("drivingLicenseExp", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Passport No.</label>
                <input
                  type="text"
                  value={report.passportNo}
                  onChange={(e) => setField("passportNo", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Passport Exp. Date</label>
                <input
                  type="date"
                  value={report.passportExp}
                  onChange={(e) => setField("passportExp", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>(Optional) Aadhaar Card No</label>
                <input
                  type="text"
                  value={report.aadhaarNo}
                  onChange={(e) => setField("aadhaarNo", e.target.value)}
                  placeholder="XXXX XXXX 1234"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>CKYC No.</label>
                <input
                  type="text"
                  value={report.ckycNo}
                  onChange={(e) => setField("ckycNo", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Voter ID No.</label>
                <input
                  type="text"
                  value={report.voterIdNo}
                  onChange={(e) => setField("voterIdNo", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>UPI ID / VPA</label>
                <input
                  type="text"
                  value={report.upiId}
                  onChange={(e) => setField("upiId", e.target.value)}
                  placeholder="name@upi"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <RadioChips
                label="Whether Differently Abled"
                options={["Yes", "No"]}
                value={report.differentlyAbled}
                onChange={(v) => setField("differentlyAbled", v)}
              />
              <div>
                <label className={labelCls}>If yes, Type of Impairment</label>
                <input
                  type="text"
                  value={report.impairmentType}
                  onChange={(e) => setField("impairmentType", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Percentage of Impairment</label>
                <input
                  type="text"
                  value={report.impairmentPercentage}
                  onChange={(e) =>
                    setField("impairmentPercentage", e.target.value)
                  }
                  placeholder="e.g. 40%"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>UDID Number</label>
                <input
                  type="text"
                  value={report.udidNumber}
                  onChange={(e) => setField("udidNumber", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Personal Email</label>
                <input
                  type="email"
                  value={report.email}
                  onChange={(e) => setField("email", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </SectionCard>

          {/* Page 1 & 2 top: Address Details */}
          <SectionCard
            id="sec-address"
            title="Address Details (In case Applicant is an Individual)"
            subtitle="Page 1"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Present Residence Address
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <RadioChips
                label="Present Residence"
                options={["Owned", "Parents", "Co. Provided", "Rented"]}
                value={report.presentResidenceType}
                onChange={(v) => setField("presentResidenceType", v)}
              />
              <AmountInput
                label="Monthly Rent (Rs.)"
                value={report.presentMonthlyRent}
                onChange={(v) => setField("presentMonthlyRent", v)}
                placeholder="e.g. 18,000"
                hint=""
              />
            </div>

            <div>
              <label className={labelCls}>Present Address (Residence)</label>
              <textarea
                rows={2}
                value={report.presentAddress}
                onChange={(e) => setField("presentAddress", e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2">
                <label className={labelCls}>Landmark</label>
                <input
                  type="text"
                  value={report.presentLandmark}
                  onChange={(e) => setField("presentLandmark", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input
                  type="text"
                  value={report.presentCity}
                  onChange={(e) => setField("presentCity", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>State</label>
                <input
                  type="text"
                  value={report.presentState}
                  onChange={(e) => setField("presentState", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Pincode</label>
                <input
                  type="text"
                  maxLength={6}
                  value={report.presentPincode}
                  onChange={(e) => setField("presentPincode", e.target.value)}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>STD / Tel.</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={report.presentStd}
                    onChange={(e) => setField("presentStd", e.target.value)}
                    placeholder="STD"
                    className={`${inputCls} font-mono`}
                  />
                  <input
                    type="text"
                    value={report.presentTel}
                    onChange={(e) => setField("presentTel", e.target.value)}
                    placeholder="Tel."
                    className={`${inputCls} col-span-2 font-mono`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Years at current Residence</label>
                <input
                  type="text"
                  value={report.yearsAtCurrentResidence}
                  onChange={(e) =>
                    setField("yearsAtCurrentResidence", e.target.value)
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Years in City</label>
                <input
                  type="text"
                  value={report.yearsInCity}
                  onChange={(e) => setField("yearsInCity", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Business / Employer Address
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Business / Employer's Name</label>
                  <input
                    type="text"
                    value={report.employerName}
                    onChange={(e) => setField("employerName", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Official Email ID</label>
                  <input
                    type="email"
                    value={report.officialEmailId}
                    onChange={(e) =>
                      setField("officialEmailId", e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Office / Business Address</label>
                <textarea
                  rows={2}
                  value={report.officeAddress}
                  onChange={(e) => setField("officeAddress", e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <div>
                  <label className={labelCls}>City</label>
                  <input
                    type="text"
                    value={report.officeCity}
                    onChange={(e) => setField("officeCity", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>State</label>
                  <input
                    type="text"
                    value={report.officeState}
                    onChange={(e) => setField("officeState", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pin</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={report.officePin}
                    onChange={(e) => setField("officePin", e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>STD</label>
                  <input
                    type="text"
                    value={report.officeStd}
                    onChange={(e) => setField("officeStd", e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input
                    type="text"
                    value={report.officePhone}
                    onChange={(e) => setField("officePhone", e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Ext.</label>
                  <input
                    type="text"
                    value={report.officeExt}
                    onChange={(e) => setField("officeExt", e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>
                    Total years in Service / Business
                  </label>
                  <input
                    type="text"
                    value={report.totalYearsInService}
                    onChange={(e) =>
                      setField("totalYearsInService", e.target.value)
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    No. of years in current job / Business
                  </label>
                  <input
                    type="text"
                    value={report.yearsInCurrentJob}
                    onChange={(e) =>
                      setField("yearsInCurrentJob", e.target.value)
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <RadioChips
                  label="Preferred mailing address"
                  options={["Residence", "Office"]}
                  value={report.preferredMailingAddress}
                  onChange={(v) => setField("preferredMailingAddress", v)}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Permanent Address
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={report.permanentSameAsPresent}
                    onChange={(e) =>
                      setField("permanentSameAsPresent", e.target.checked)
                    }
                    className="rounded border-slate-300 text-[#20519a]"
                  />
                  Permanent address is same as residence address
                </label>
              </div>

              {!report.permanentSameAsPresent && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <RadioChips
                      label="Permanent Residence"
                      options={["Owned", "Parents", "Rented"]}
                      value={report.permanentResidenceType}
                      onChange={(v) => setField("permanentResidenceType", v)}
                    />
                    <AmountInput
                      label="Monthly Rent (Rs.)"
                      value={report.permanentMonthlyRent}
                      onChange={(v) => setField("permanentMonthlyRent", v)}
                      hint=""
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      Permanent Address (Residence)
                    </label>
                    <textarea
                      rows={2}
                      value={report.permanentAddress}
                      onChange={(e) =>
                        setField("permanentAddress", e.target.value)
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                    <div className="lg:col-span-2">
                      <label className={labelCls}>Landmark</label>
                      <input
                        type="text"
                        value={report.permanentLandmark}
                        onChange={(e) =>
                          setField("permanentLandmark", e.target.value)
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>City</label>
                      <input
                        type="text"
                        value={report.permanentCity}
                        onChange={(e) =>
                          setField("permanentCity", e.target.value)
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>State</label>
                      <input
                        type="text"
                        value={report.permanentState}
                        onChange={(e) =>
                          setField("permanentState", e.target.value)
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Pincode</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={report.permanentPincode}
                        onChange={(e) =>
                          setField("permanentPincode", e.target.value)
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Permanent STD / Tel.</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          value={report.permanentStd}
                          onChange={(e) =>
                            setField("permanentStd", e.target.value)
                          }
                          placeholder="STD"
                          className={`${inputCls} font-mono`}
                        />
                        <input
                          type="text"
                          value={report.permanentTel}
                          onChange={(e) =>
                            setField("permanentTel", e.target.value)
                          }
                          placeholder="Tel."
                          className={`${inputCls} col-span-2 font-mono`}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </SectionCard>

          {/* Page 2: Company Details & Partners */}
          <SectionCard
            id="sec-company"
            title="Company Details (Incase Applicant is a Firm) & Partners / Directors"
            subtitle="Page 2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Company Name</label>
                <input
                  type="text"
                  value={report.companyName}
                  onChange={(e) => setField("companyName", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Official E-mail ID</label>
                <input
                  type="email"
                  value={report.companyOfficialEmail}
                  onChange={(e) =>
                    setField("companyOfficialEmail", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Company Address</label>
              <textarea
                rows={2}
                value={report.companyAddress}
                onChange={(e) => setField("companyAddress", e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-4">
              <div className="lg:col-span-2">
                <label className={labelCls}>City</label>
                <input
                  type="text"
                  value={report.companyCity}
                  onChange={(e) => setField("companyCity", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>State</label>
                <input
                  type="text"
                  value={report.companyState}
                  onChange={(e) => setField("companyState", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Pin</label>
                <input
                  type="text"
                  value={report.companyPin}
                  onChange={(e) => setField("companyPin", e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>STD / Phone</label>
                <input
                  type="text"
                  value={report.companyPhone}
                  onChange={(e) => setField("companyPhone", e.target.value)}
                  placeholder="Phone"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Ext. / Year Inc.</label>
                <input
                  type="text"
                  value={report.yearOfIncorporation}
                  onChange={(e) =>
                    setField("yearOfIncorporation", e.target.value)
                  }
                  placeholder="YYYY"
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className={labelCls}>CIN no.</label>
                <input
                  type="text"
                  value={report.cinNo}
                  onChange={(e) => setField("cinNo", e.target.value)}
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelCls}>Company PAN</label>
                <input
                  type="text"
                  maxLength={10}
                  value={report.companyPan}
                  onChange={(e) =>
                    setField("companyPan", e.target.value.toUpperCase())
                  }
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
              <RadioChips
                label="GSTIN available"
                options={["Yes", "No"]}
                value={report.companyGstinAvailable}
                onChange={(v) => setField("companyGstinAvailable", v)}
              />
              <div>
                <label className={labelCls}>Company GSTIN No.</label>
                <input
                  type="text"
                  value={report.companyGstinNo}
                  onChange={(e) => setField("companyGstinNo", e.target.value)}
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelCls}>Effective date</label>
                <input
                  type="date"
                  value={report.companyGstinEffectiveDate}
                  onChange={(e) =>
                    setField("companyGstinEffectiveDate", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Partners / Directors Details (Partnership / Pvt. Ltd. / Public
                  Ltd.)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setField("partnersDirectors", [
                      ...report.partnersDirectors,
                      { ...EMPTY_PARTNER_ROW },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Row
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="ld-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Beneficial Owner</th>
                      <th>Shareholding %</th>
                      <th>Date of Birth</th>
                      <th>PAN</th>
                      <th>Mobile No.</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {report.partnersDirectors.map((row, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = { ...row, name: e.target.value };
                              setField("partnersDirectors", next);
                            }}
                            className={inputCls}
                          />
                        </td>
                        <td className="text-center">
                          <input
                            type="checkbox"
                            checked={row.beneficialOwner}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = {
                                ...row,
                                beneficialOwner: e.target.checked,
                              };
                              setField("partnersDirectors", next);
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={row.shareholdingPct}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = {
                                ...row,
                                shareholdingPct: e.target.value,
                              };
                              setField("partnersDirectors", next);
                            }}
                            placeholder="%"
                            className={`${inputCls} font-mono w-24`}
                          />
                        </td>
                        <td>
                          <input
                            type="date"
                            value={row.dob}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = { ...row, dob: e.target.value };
                              setField("partnersDirectors", next);
                            }}
                            className={inputCls}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            maxLength={10}
                            value={row.pan}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = {
                                ...row,
                                pan: e.target.value.toUpperCase(),
                              };
                              setField("partnersDirectors", next);
                            }}
                            className={`${inputCls} font-mono uppercase w-32`}
                          />
                        </td>
                        <td>
                          <input
                            type="tel"
                            value={row.mobile}
                            onChange={(e) => {
                              const next = [...report.partnersDirectors];
                              next[idx] = { ...row, mobile: e.target.value };
                              setField("partnersDirectors", next);
                            }}
                            className={`${inputCls} font-mono w-32`}
                          />
                        </td>
                        <td>
                          {report.partnersDirectors.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setField(
                                  "partnersDirectors",
                                  report.partnersDirectors.filter(
                                    (_, i) => i !== idx
                                  )
                                )
                              }
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </SectionCard>

          {/* Page 2: Income & Bank Details */}
          <SectionCard id="sec-income" title="Income Details & Bank Accounts" subtitle="Page 2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AmountInput
                label="Annual Salary / Business Income Rs."
                value={report.annualIncome}
                onChange={(v) => setField("annualIncome", v)}
                hint=""
              />
              <AmountInput
                label="Other Annual Income Rs."
                value={report.otherAnnualIncome}
                onChange={(v) => setField("otherAnnualIncome", v)}
                hint=""
              />
              <CheckboxChips
                label="Other Annual Income Sources"
                options={["Rental", "Agricultural", "Others"]}
                selected={report.otherIncomeSources}
                onToggle={(item) =>
                  setField(
                    "otherIncomeSources",
                    toggleArrayItem(report.otherIncomeSources, item)
                  )
                }
              />
            </div>

            {(["bank1", "bank2"] as const).map((bankKey, idx) => {
              const bank = report[bankKey];
              return (
                <div
                  key={bankKey}
                  className="pt-3 border-t border-slate-100 space-y-3"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    {idx + 1}. Bank Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                    <div className="lg:col-span-2">
                      <label className={labelCls}>Name of the Bank</label>
                      <input
                        type="text"
                        value={bank.bankName}
                        onChange={(e) =>
                          updateBank(bankKey, { bankName: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Branch</label>
                      <input
                        type="text"
                        value={bank.branch}
                        onChange={(e) =>
                          updateBank(bankKey, { branch: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Customer ID</label>
                      <input
                        type="text"
                        value={bank.customerId}
                        onChange={(e) =>
                          updateBank(bankKey, { customerId: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Account Number</label>
                      <input
                        type="text"
                        value={bank.accountNumber}
                        onChange={(e) =>
                          updateBank(bankKey, { accountNumber: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Year Opened</label>
                      <input
                        type="text"
                        maxLength={4}
                        value={bank.yearOpened}
                        onChange={(e) =>
                          updateBank(bankKey, { yearOpened: e.target.value })
                        }
                        placeholder="YYYY"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                  <RadioChips
                    label="Type of Account"
                    options={["Savings", "Current", "CC/OD"]}
                    value={bank.accountType}
                    onChange={(v) => updateBank(bankKey, { accountType: v })}
                  />
                </div>
              );
            })}

            <div className="pt-3 border-t border-slate-100">
              <CheckboxChips
                label="Assets Owned"
                options={["Car", "Shares", "Mutual Fund", "Agri land", "Property"]}
                selected={report.assetsOwned}
                onToggle={(item) =>
                  setField(
                    "assetsOwned",
                    toggleArrayItem(report.assetsOwned, item)
                  )
                }
              />
            </div>
          </SectionCard>

          {/* Page 2: Existing Loan Details & Requested Loan Details */}
          <SectionCard
            id="sec-loans"
            title="Existing Loan Details & Requested Loan Details"
            subtitle="Page 2"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Existing Loan Details
              </h3>
              <button
                type="button"
                onClick={() =>
                  setField("existingLoans", [
                    ...report.existingLoans,
                    { ...EMPTY_EXISTING_LOAN_ROW },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="ld-table">
                <thead>
                  <tr>
                    <th>Sr.</th>
                    <th>Name of Institution</th>
                    <th>Since MM/YY</th>
                    <th>Loan Type</th>
                    <th>Loan Amount (Rs.)</th>
                    <th>Tenure (Months)</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {report.existingLoans.map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-mono text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.institutionName}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = {
                              ...row,
                              institutionName: e.target.value,
                            };
                            setField("existingLoans", next);
                          }}
                          className={inputCls}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.sinceMmYy}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = { ...row, sinceMmYy: e.target.value };
                            setField("existingLoans", next);
                          }}
                          placeholder="MM/YY"
                          className={`${inputCls} font-mono w-24`}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.loanType}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = { ...row, loanType: e.target.value };
                            setField("existingLoans", next);
                          }}
                          className={inputCls}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.loanAmount}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = { ...row, loanAmount: e.target.value };
                            setField("existingLoans", next);
                          }}
                          className={`${inputCls} font-mono w-32`}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={row.tenureMonths}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = {
                              ...row,
                              tenureMonths: e.target.value,
                            };
                            setField("existingLoans", next);
                          }}
                          className={`${inputCls} font-mono w-24`}
                        />
                      </td>
                      <td>
                        <select
                          value={row.status}
                          onChange={(e) => {
                            const next = [...report.existingLoans];
                            next[idx] = {
                              ...row,
                              status: e.target.value as
                                | "Closed"
                                | "Current"
                                | "Overdue"
                                | "",
                            };
                            setField("existingLoans", next);
                          }}
                          className={inputCls}
                        >
                          <option value="">Select</option>
                          <option value="Closed">Closed</option>
                          <option value="Current">Current</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      </td>
                      <td>
                        {report.existingLoans.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setField(
                                "existingLoans",
                                report.existingLoans.filter(
                                  (_, i) => i !== idx
                                )
                              )
                            }
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <RadioChips
                label="Pending litigation filed by other financiers / bank"
                options={["Yes", "No"]}
                value={report.pendingLitigation}
                onChange={(v) => setField("pendingLitigation", v)}
              />
              <div className="sm:col-span-2">
                <label className={labelCls}>If yes, give details</label>
                <input
                  type="text"
                  value={report.pendingLitigationDetails}
                  onChange={(e) =>
                    setField("pendingLitigationDetails", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Requested Loan Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AmountInput
                  label="Loan Amount Rs."
                  value={report.requestedLoanAmount}
                  onChange={(v) => setField("requestedLoanAmount", v)}
                  hint=""
                />
                <div>
                  <label className={labelCls}>Tenure (Months)</label>
                  <input
                    type="number"
                    min={1}
                    value={report.requestedTenureMonths}
                    onChange={(e) =>
                      setField("requestedTenureMonths", e.target.value)
                    }
                    placeholder="e.g. 60"
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RadioChips
                  label="End Use"
                  options={[
                    "Business",
                    "Education",
                    "Marriage",
                    "Asset Acquisition",
                    "Debt Consolidation",
                    "Others",
                  ]}
                  value={report.endUse}
                  onChange={(v) => setField("endUse", v)}
                />
                {report.endUse === "Others" && (
                  <div>
                    <label className={labelCls}>Specify End Use</label>
                    <input
                      type="text"
                      value={report.endUseOtherSpecify}
                      onChange={(e) =>
                        setField("endUseOtherSpecify", e.target.value)
                      }
                      className={inputCls}
                    />
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Page 3: Collateral Offered */}
          <SectionCard
            id="sec-collateral"
            title="Collateral Offered"
            subtitle="Page 2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CheckboxChips
                label="Collateral Type"
                options={[
                  "Property",
                  "Vehicle",
                  "Shares & Securities",
                  "Insurance",
                  "Others",
                  "None",
                ]}
                selected={report.collateralTypes}
                onToggle={(item) =>
                  setField(
                    "collateralTypes",
                    toggleArrayItem(report.collateralTypes, item)
                  )
                }
              />
              {report.collateralTypes.includes("Others") && (
                <div>
                  <label className={labelCls}>Specify Other Collateral</label>
                  <input
                    type="text"
                    value={report.collateralOtherSpecify}
                    onChange={(e) =>
                      setField("collateralOtherSpecify", e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Property Collateral
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Property Owner 1)</label>
                  <input
                    type="text"
                    value={report.propertyOwner1}
                    onChange={(e) => setField("propertyOwner1", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Property Owner 2)</label>
                  <input
                    type="text"
                    value={report.propertyOwner2}
                    onChange={(e) => setField("propertyOwner2", e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-3">
                  <label className={labelCls}>Property Address</label>
                  <textarea
                    rows={2}
                    value={report.propertyAddress}
                    onChange={(e) =>
                      setField("propertyAddress", e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pin code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={report.propertyPin}
                    onChange={(e) => setField("propertyPin", e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RadioChips
                  label="Type of Property"
                  options={["Residential", "Commercial"]}
                  value={report.propertyType}
                  onChange={(v) => setField("propertyType", v)}
                />
                <RadioChips
                  label="Classification of Property"
                  options={["Flat", "Row House", "Bungalow", "Shop", "Office"]}
                  value={report.propertyClassification}
                  onChange={(v) => setField("propertyClassification", v)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Area of Property (Sq.ft.)</label>
                  <input
                    type="text"
                    value={report.propertyAreaSqft}
                    onChange={(e) =>
                      setField("propertyAreaSqft", e.target.value)
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <AmountInput
                  label="Property Current Market Value : Rs."
                  value={report.propertyMarketValue}
                  onChange={(v) => setField("propertyMarketValue", v)}
                  hint=""
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Vehicle Collateral
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={labelCls}>Vehicle : Make / Model</label>
                  <input
                    type="text"
                    value={report.vehicleMakeModel}
                    onChange={(e) =>
                      setField("vehicleMakeModel", e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Year of Manufacture</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={report.vehicleManufactureYear}
                    onChange={(e) =>
                      setField("vehicleManufactureYear", e.target.value)
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <AmountInput
                  label="Current Market Value : Rs."
                  value={report.vehicleMarketValue}
                  onChange={(v) => setField("vehicleMarketValue", v)}
                  hint=""
                />
                <div>
                  <label className={labelCls}>Registration No.</label>
                  <input
                    type="text"
                    value={report.vehicleRegistrationNo}
                    onChange={(e) =>
                      setField("vehicleRegistrationNo", e.target.value)
                    }
                    className={`${inputCls} font-mono uppercase`}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CheckboxChips
                label="Shares & Securities"
                options={[
                  "Shares",
                  "Mutual Fund Units",
                  "Govt. Bonds",
                  "Others",
                ]}
                selected={report.securitiesTypes}
                onToggle={(item) =>
                  setField(
                    "securitiesTypes",
                    toggleArrayItem(report.securitiesTypes, item)
                  )
                }
              />
              <AmountInput
                label="Securities Current Market Value : Rs."
                value={report.securitiesMarketValue}
                onChange={(v) => setField("securitiesMarketValue", v)}
                hint=""
              />
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Insurance Name</label>
                <input
                  type="text"
                  value={report.insuranceName}
                  onChange={(e) => setField("insuranceName", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Scheme</label>
                <input
                  type="text"
                  value={report.insuranceScheme}
                  onChange={(e) => setField("insuranceScheme", e.target.value)}
                  className={inputCls}
                />
              </div>
              <AmountInput
                label="Surrender Value : Rs."
                value={report.insuranceSurrenderValue}
                onChange={(v) => setField("insuranceSurrenderValue", v)}
                hint=""
              />
            </div>
          </SectionCard>

          {/* Page 3: Personal References & Declaration */}
          <SectionCard
            id="sec-reference"
            title="Personal Reference & Declaration"
            subtitle="Page 3"
          >
            <p className="text-xs text-slate-600">
              Name and address of references living in the same city. One
              reference, mandatorily, to be a relative, not residing with the
              applicant.
            </p>

            {(["reference1", "reference2"] as const).map((refKey, idx) => {
              const ref = report[refKey];
              return (
                <div
                  key={refKey}
                  className="pt-3 border-t border-slate-100 space-y-3"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Reference ({idx + 1})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Name</label>
                      <input
                        type="text"
                        value={ref.name}
                        onChange={(e) =>
                          updateRef(refKey, { name: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        Relationship with applicant
                      </label>
                      <input
                        type="text"
                        value={ref.relationship}
                        onChange={(e) =>
                          updateRef(refKey, { relationship: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Residential Address</label>
                    <input
                      type="text"
                      value={ref.address}
                      onChange={(e) =>
                        updateRef(refKey, { address: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div>
                      <label className={labelCls}>City</label>
                      <input
                        type="text"
                        value={ref.city}
                        onChange={(e) =>
                          updateRef(refKey, { city: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>State</label>
                      <input
                        type="text"
                        value={ref.state}
                        onChange={(e) =>
                          updateRef(refKey, { state: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Pin</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={ref.pin}
                        onChange={(e) =>
                          updateRef(refKey, { pin: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>STD</label>
                      <input
                        type="text"
                        value={ref.std}
                        onChange={(e) =>
                          updateRef(refKey, { std: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Phone</label>
                      <input
                        type="text"
                        value={ref.phone}
                        onChange={(e) =>
                          updateRef(refKey, { phone: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Mobile</label>
                      <input
                        type="tel"
                        value={ref.mobile}
                        onChange={(e) =>
                          updateRef(refKey, { mobile: e.target.value })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <AmountInput
                label="Application fees Rs. (inclusive of taxes)"
                value={report.applicationFeesRs}
                onChange={(v) => setField("applicationFeesRs", v)}
                placeholder="e.g. 2,500"
                hint=""
              />
              <div>
                <label className={labelCls}>Declaration Place</label>
                <input
                  type="text"
                  value={report.applicantSignaturePlace}
                  onChange={(e) =>
                    setField("applicantSignaturePlace", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Declaration Date</label>
                <input
                  type="date"
                  value={report.applicantSignatureDate}
                  onChange={(e) =>
                    setField("applicantSignatureDate", e.target.value)
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                All 9 declaration clauses and the bottom tear-off
                acknowledgement slip are automatically included on Page 3 of the
                generated PDF.
              </p>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                Generate {totalPdfPages}-Page PDF
              </button>
            </div>
          </SectionCard>
        </div>
      )}

      <WhatsAppShareModal
        open={showWhatsApp}
        onClose={() => setShowWhatsApp(false)}
        initialPayload={(() => {
          const matchedApp = applications.find((a) => a.id === selectedAppId);
          const payload: WhatsAppLoanPayload = {
            applicantName: report.applicantName || matchedApp?.applicantName || "",
            mobile: report.mobile || matchedApp?.mobile || "",
            loanType: matchedApp?.loanType || "",
            lenderName: report.lenderName || matchedApp?.lenderName || "",
            stage: matchedApp?.stage,
            applicationDate:
              report.applicationDate || matchedApp?.applicationDate || "",
            requestedAmount:
              parseAmountInput(report.requestedLoanAmount) ||
              matchedApp?.requestedAmount ||
              0,
            sanctionedAmount: matchedApp?.sanctionedAmount || undefined,
            interestRate: matchedApp?.interestRate || 0,
            tenureMonths:
              Number(report.requestedTenureMonths.replace(/\D/g, "")) ||
              matchedApp?.tenureMonths ||
              0,
            coApplicants: report.coApplicants
              .map((c) => c.applicantName.trim())
              .filter(Boolean),
            endUse:
              report.endUse === "Others"
                ? [report.endUse, report.endUseOtherSpecify]
                    .filter(Boolean)
                    .join(" - ")
                : report.endUse,
            notes: matchedApp?.notes,
          };
          return payload;
        })()}
      />
    </div>
  );
}

// ============================================================================
// Structured 3-Page HTML Preview (for on-screen review & browser print)
// ============================================================================

function PreviewCheck({
  checked,
  label,
}: {
  checked: boolean;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 mr-2.5">
      <span
        className={`inline-flex items-center justify-center w-3.5 h-3.5 border text-[9px] font-bold ${
          checked
            ? "border-[#183661] bg-[#183661] text-white"
            : "border-slate-400 bg-white text-transparent"
        }`}
      >
        ✓
      </span>
      <span className={checked ? "font-bold text-[#183661]" : "text-slate-700"}>
        {label}
      </span>
    </span>
  );
}

function PreviewField({
  label,
  value,
  className = "",
}: {
  label: string;
  value?: string;
  className?: string;
}) {
  return (
    <div className={`border border-slate-300 px-2 py-1 ${className}`}>
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="text-xs font-semibold text-slate-900 min-h-4 uppercase">
        {value?.trim() || "—"}
      </div>
    </div>
  );
}

function LoanReportPreview({ report }: { report: LoanReportData }) {
  const lenderUpper = report.lenderName.trim().toUpperCase();
  const entityName = lenderUpper || "the Lender / Financial Institution";
  const permAddress = report.permanentSameAsPresent
    ? report.presentAddress
    : report.permanentAddress;
  const permResType = report.permanentSameAsPresent
    ? report.presentResidenceType
    : report.permanentResidenceType;
  const permCity = report.permanentSameAsPresent
    ? report.presentCity
    : report.permanentCity;
  const permState = report.permanentSameAsPresent
    ? report.presentState
    : report.permanentState;
  const permPin = report.permanentSameAsPresent
    ? report.presentPincode
    : report.permanentPincode;
  const permLandmark = report.permanentSameAsPresent
    ? report.presentLandmark
    : report.permanentLandmark;

  return (
    <div className="space-y-6">
      {/* Page 1 */}
      <div className="print-sheet bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] text-slate-500">{report.formVersion}</div>
            <div className="border-2 border-[#183661] px-4 py-1 text-base font-bold text-[#183661] tracking-wide inline-block">
              LOAN APPLICATION FORM
            </div>
            <div className="text-[11px] text-slate-600">
              Application Date:{" "}
              <span className="font-semibold text-slate-900">
                {report.applicationDate || "—"}
              </span>{" "}
              · Appl No:{" "}
              <span className="font-mono font-bold text-slate-900">
                {report.applNo || "—"}
              </span>
            </div>
          </div>
          <div className="border border-[#183661] bg-slate-50 px-4 py-2 text-center min-w-52">
            <div className="text-sm font-bold text-[#183661]">
              {lenderUpper || "LOAN APPLICATION"}
            </div>
            <div className="text-[10px] text-slate-500">
              DSAs NAME
            </div>
          </div>
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Applicant Details
        </div>
        <div className="border border-slate-300 divide-y divide-slate-300">
          <div className="px-2 py-1.5">
            <span className="font-semibold text-slate-600 mr-2">
              Occupation:
            </span>
            {[
              "Salaried",
              "Business",
              "Self employed professional",
              "Retired",
              "Housewife",
              "Student",
              "Other",
            ].map((o) => (
              <PreviewCheck
                key={o}
                checked={report.occupation === o}
                label={o}
              />
            ))}
          </div>
          <div className="px-2 py-1.5">
            <span className="font-semibold text-slate-600 mr-2">Role:</span>
            {["Applicant", "Co-applicant", "Guarantor"].map((r) => (
              <PreviewCheck
                key={r}
                checked={report.applicantRole === r}
                label={r}
              />
            ))}
            <span className="ml-3 text-slate-600">
              Relationship:{" "}
              <strong className="text-slate-900">
                {report.relationshipWithApplicant || "—"}
              </strong>
            </span>
          </div>
          <div className="px-2 py-1.5">
            <span className="font-semibold text-slate-600 mr-2">
              GSTIN Available:
            </span>
            {["Yes", "No"].map((g) => (
              <PreviewCheck
                key={g}
                checked={report.gstinAvailable === g}
                label={g}
              />
            ))}
            <span className="ml-2 text-slate-600">
              GSTIN No:{" "}
              <strong className="font-mono text-slate-900">
                {report.gstinNo || "—"}
              </strong>
            </span>
            <span className="ml-4 font-semibold text-slate-600 mr-2">
              ZED:
            </span>
            {["Yes", "No"].map((z) => (
              <PreviewCheck
                key={z}
                checked={report.zedAvailable === z}
                label={z}
              />
            ))}
          </div>
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase flex justify-between">
          <span>Personal Details (In case Applicant is an Individual)</span>
          <span>Title: {report.title || "—"}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Applicant Name"
            value={[report.title, report.applicantName].filter(Boolean).join(" ")}
            className="col-span-2"
          />
          <PreviewField label="Father's Name" value={report.fathersName} />
          <PreviewField label="Spouse Name" value={report.spouseName} />
          <PreviewField label="Mother's Name" value={report.mothersName} />
          <PreviewField label="Date of Birth" value={report.dob} />
          <PreviewField
            label="Gender / Marital"
            value={[report.gender, report.maritalStatus]
              .filter(Boolean)
              .join(" / ")}
          />
          <PreviewField label="Dependents" value={report.noOfDependents} />
          <PreviewField label="Education" value={report.education} />
          <PreviewField label="Mobile" value={report.mobile} />
          <PreviewField label="PAN" value={report.pan} />
          <PreviewField label="Category" value={report.socialCategory} />
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Address Details (In case Applicant is an Individual)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Present Residence"
            value={report.presentResidenceType}
          />
          <PreviewField
            label="Present Address"
            value={report.presentAddress}
            className="col-span-3"
          />
          <PreviewField label="City" value={report.presentCity} />
          <PreviewField label="State" value={report.presentState} />
          <PreviewField label="Pincode" value={report.presentPincode} />
          <PreviewField label="Employer / Business" value={report.employerName} />
          <PreviewField
            label="Permanent Residence"
            value={permResType}
          />
          <PreviewField
            label="Permanent Address"
            value={permAddress}
            className="col-span-3"
          />
          <PreviewField label="Permanent Landmark" value={permLandmark} />
          <PreviewField label="City" value={permCity} />
          <PreviewField label="State" value={permState} />
          <PreviewField label="Pincode" value={permPin} />
        </div>
      </div>

      {/* Page 2 */}
      <div className="print-sheet bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-xs">
        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Company Details (Incase Applicant is a Firm)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Company Name"
            value={report.companyName}
            className="col-span-2"
          />
          <PreviewField label="CIN no." value={report.cinNo} />
          <PreviewField label="PAN" value={report.companyPan} />
          <PreviewField
            label="Company Address"
            value={report.companyAddress}
            className="col-span-4"
          />
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Income Details & Requested Loan Details
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Annual Income Rs."
            value={report.annualIncome}
          />
          <PreviewField
            label="Other Annual Income Rs."
            value={report.otherAnnualIncome}
          />
          <PreviewField
            label="Requested Loan Amount Rs."
            value={report.requestedLoanAmount}
          />
          <PreviewField
            label="Tenure (Months) & End Use"
            value={[report.requestedTenureMonths, report.endUse]
              .filter(Boolean)
              .join(" mos · ")}
          />
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Collateral Offered
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Collateral Types"
            value={report.collateralTypes.join(", ")}
            className="col-span-2"
          />
          <PreviewField
            label="Property Value Rs."
            value={report.propertyMarketValue}
          />
          <PreviewField
            label="Vehicle Value Rs."
            value={report.vehicleMarketValue}
          />
        </div>
      </div>

      {/* Page 3 */}
      <div className="print-sheet bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-xs">
        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Personal References
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <PreviewField
            label="Reference (1)"
            value={[report.reference1.name, report.reference1.mobile]
              .filter(Boolean)
              .join(" · ")}
            className="col-span-2"
          />
          <PreviewField
            label="Reference (2)"
            value={[report.reference2.name, report.reference2.mobile]
              .filter(Boolean)
              .join(" · ")}
            className="col-span-2"
          />
        </div>

        <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
          Declaration
        </div>
        <p className="text-[11px] text-slate-700 leading-relaxed">
          I/We declare that I/we am/are citizen(s) of India and all information
          given in this application form is true and complete, authorize{" "}
          <strong>{entityName}</strong> to conduct credit checks, and confirm
          application fees of Rs.{" "}
          <strong>{report.applicationFeesRs || "____"}</strong> (inclusive of
          taxes).
        </p>
        <div className="border-t border-dashed border-slate-400 pt-3 flex items-center justify-between">
          <div className="bg-[#183661] text-white px-4 py-2 font-bold">
            {lenderUpper || "LOAN APPLICATION"} — ACKNOWLEDGEMENT
          </div>
          <div className="text-right">
            <div className="font-mono font-bold text-slate-900">
              {report.applNo || "—"}
            </div>
            <div className="text-sm font-bold text-amber-700">
              Loan Application Form
            </div>
          </div>
        </div>
      </div>

      {/* Co-Applicant Preview Pages */}
      {report.coApplicants.map((co, idx) => {
        const coPermAddress = co.permanentSameAsPresent
          ? co.presentAddress
          : co.permanentAddress;
        const coPermResType = co.permanentSameAsPresent
          ? co.presentResidenceType
          : co.permanentResidenceType;
        const coPermCity = co.permanentSameAsPresent
          ? co.presentCity
          : co.permanentCity;
        const coPermState = co.permanentSameAsPresent
          ? co.presentState
          : co.permanentState;
        const coPermPin = co.permanentSameAsPresent
          ? co.presentPincode
          : co.permanentPincode;
        return (
          <div
            key={co.id}
            className="print-sheet bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-xs"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] text-slate-500">
                  {report.formVersion} · Page {4 + idx}
                </div>
                <div className="border-2 border-[#183661] px-4 py-1 text-base font-bold text-[#183661] tracking-wide inline-block">
                  CO-APPLICANT {idx + 1} OF {report.coApplicants.length}
                </div>
                <div className="text-[11px] text-slate-600">
                  Appl No:{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {report.applNo || "—"}
                  </span>{" "}
                  · Relationship:{" "}
                  <span className="font-semibold text-slate-900">
                    {co.relationshipWithApplicant || "—"}
                  </span>
                </div>
              </div>
              <div className="border border-[#183661] bg-slate-50 px-4 py-2 text-center min-w-52">
                <div className="text-sm font-bold text-[#183661]">
                  {lenderUpper || "LOAN APPLICATION"}
                </div>
                <div className="text-[10px] text-slate-500">DSAs NAME</div>
              </div>
            </div>

            <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase flex justify-between">
              <span>Personal Details — Co-Applicant {idx + 1}</span>
              <span>Title: {co.title || "—"}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4">
              <PreviewField
                label="Co-Applicant Name"
                value={[co.title, co.applicantName].filter(Boolean).join(" ")}
                className="col-span-2"
              />
              <PreviewField label="Father's Name" value={co.fathersName} />
              <PreviewField label="Spouse Name" value={co.spouseName} />
              <PreviewField label="Mother's Name" value={co.mothersName} />
              <PreviewField label="Date of Birth" value={co.dob} />
              <PreviewField
                label="Gender / Marital"
                value={[co.gender, co.maritalStatus].filter(Boolean).join(" / ")}
              />
              <PreviewField label="Dependents" value={co.noOfDependents} />
              <PreviewField label="Education" value={co.education} />
              <PreviewField label="Mobile" value={co.mobile} />
              <PreviewField label="PAN" value={co.pan} />
              <PreviewField label="Category" value={co.socialCategory} />
            </div>

            <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
              Address Details — Co-Applicant {idx + 1}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4">
              <PreviewField
                label="Present Residence"
                value={co.presentResidenceType}
              />
              <PreviewField
                label="Present Address"
                value={co.presentAddress}
                className="col-span-3"
              />
              <PreviewField label="City" value={co.presentCity} />
              <PreviewField label="State" value={co.presentState} />
              <PreviewField label="Pincode" value={co.presentPincode} />
              <PreviewField label="Employer / Business" value={co.employerName} />
              <PreviewField label="Permanent Residence" value={coPermResType} />
              <PreviewField
                label="Permanent Address"
                value={coPermAddress}
                className="col-span-3"
              />
              <PreviewField label="Permanent City" value={coPermCity} />
              <PreviewField label="Permanent State" value={coPermState} />
              <PreviewField label="Permanent Pin" value={coPermPin} />
              <PreviewField label="Official Email" value={co.officialEmailId} />
            </div>

            <div className="bg-[#183661] text-white font-bold px-2.5 py-1 uppercase">
              Requested Loan Details — Co-Applicant {idx + 1}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3">
              <PreviewField
                label="Loan Amount Rs."
                value={co.requestedLoanAmount}
              />
              <PreviewField
                label="Tenure (Months)"
                value={co.requestedTenureMonths}
              />
              <PreviewField
                label="End Use"
                value={
                  co.endUse === "Others"
                    ? [co.endUse, co.endUseOtherSpecify]
                        .filter(Boolean)
                        .join(" - ")
                    : co.endUse
                }
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
