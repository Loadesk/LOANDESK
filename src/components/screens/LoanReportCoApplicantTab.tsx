import type { ReactNode } from "react";
import { Copy, Trash2 } from "lucide-react";
import { AmountInput } from "../AmountInput";
import type { CoApplicantData, LoanReportData } from "../../lib/loan-report-pdf";

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15";

const labelCls = "block text-xs font-semibold text-slate-700 mb-1";

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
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

interface LoanReportCoApplicantTabProps {
  index: number;
  coApplicant: CoApplicantData;
  primaryReport: LoanReportData;
  onChange: (patch: Partial<CoApplicantData>) => void;
  onRemove: () => void;
}

export function LoanReportCoApplicantTab({
  index,
  coApplicant,
  primaryReport,
  onChange,
  onRemove,
}: LoanReportCoApplicantTabProps) {
  const handleCopyPrimaryAddress = () => {
    onChange({
      presentResidenceType: primaryReport.presentResidenceType,
      presentMonthlyRent: primaryReport.presentMonthlyRent,
      presentAddress: primaryReport.presentAddress,
      presentLandmark: primaryReport.presentLandmark,
      presentCity: primaryReport.presentCity,
      presentState: primaryReport.presentState,
      presentPincode: primaryReport.presentPincode,
      presentStd: primaryReport.presentStd,
      presentTel: primaryReport.presentTel,
      yearsAtCurrentResidence: primaryReport.yearsAtCurrentResidence,
      yearsInCity: primaryReport.yearsInCity,
      permanentSameAsPresent: primaryReport.permanentSameAsPresent,
      permanentResidenceType: primaryReport.permanentResidenceType,
      permanentMonthlyRent: primaryReport.permanentMonthlyRent,
      permanentAddress: primaryReport.permanentAddress,
      permanentLandmark: primaryReport.permanentLandmark,
      permanentCity: primaryReport.permanentCity,
      permanentState: primaryReport.permanentState,
      permanentPincode: primaryReport.permanentPincode,
      permanentStd: primaryReport.permanentStd,
      permanentTel: primaryReport.permanentTel,
    });
  };

  return (
    <div className="space-y-5">
      {/* Co-Applicant Meta Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1 min-w-[240px] max-w-md">
          <label className={labelCls}>
            Co-Applicant {index + 1} — Relationship with Primary Applicant
          </label>
          <input
            type="text"
            value={coApplicant.relationshipWithApplicant}
            onChange={(e) =>
              onChange({ relationshipWithApplicant: e.target.value })
            }
            placeholder="e.g. Spouse / Father / Mother / Partner / Director"
            className={inputCls}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyPrimaryAddress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Address from Primary
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Co-Applicant
          </button>
        </div>
      </div>

      {/* PERSONAL DETAILS */}
      <SectionCard
        title={`Personal Details — Co-Applicant ${index + 1}`}
        subtitle={`PDF Page ${4 + index}`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <RadioChips
            label="Title"
            options={["Mr.", "Ms.", "Dr."]}
            value={coApplicant.title}
            onChange={(v) => onChange({ title: v })}
          />
          <div className="sm:col-span-3">
            <label className={labelCls}>Co-Applicant Name</label>
            <input
              type="text"
              value={coApplicant.applicantName}
              onChange={(e) => onChange({ applicantName: e.target.value })}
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
              value={coApplicant.fathersName}
              onChange={(e) => onChange({ fathersName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Spouse Name</label>
            <input
              type="text"
              value={coApplicant.spouseName}
              onChange={(e) => onChange({ spouseName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Mother's Name</label>
            <input
              type="text"
              value={coApplicant.mothersName}
              onChange={(e) => onChange({ mothersName: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Date of Birth</label>
            <input
              type="date"
              value={coApplicant.dob}
              onChange={(e) => onChange({ dob: e.target.value })}
              className={inputCls}
            />
          </div>
          <RadioChips
            label="Gender"
            options={["Male", "Female"]}
            value={coApplicant.gender}
            onChange={(v) => onChange({ gender: v })}
          />
          <RadioChips
            label="Marital Status"
            options={["Married", "Single"]}
            value={coApplicant.maritalStatus}
            onChange={(v) => onChange({ maritalStatus: v })}
          />
          <div>
            <label className={labelCls}>No. of dependents</label>
            <input
              type="number"
              min={0}
              value={coApplicant.noOfDependents}
              onChange={(e) => onChange({ noOfDependents: e.target.value })}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <RadioChips
            label="Education"
            options={["U G", "Graduate", "P G & above", "Others"]}
            value={coApplicant.education}
            onChange={(v) => onChange({ education: v })}
          />
          <div>
            <label className={labelCls}>Mobile</label>
            <input
              type="tel"
              value={coApplicant.mobile}
              onChange={(e) => onChange({ mobile: e.target.value })}
              placeholder="10-digit mobile number"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>PAN</label>
            <input
              type="text"
              maxLength={10}
              value={coApplicant.pan}
              onChange={(e) =>
                onChange({ pan: e.target.value.toUpperCase() })
              }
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
              value={coApplicant.religion}
              onChange={(e) => onChange({ religion: e.target.value })}
              className={inputCls}
            />
          </div>
          <RadioChips
            label="Category"
            options={["SC", "ST", "OBC", "Others"]}
            value={coApplicant.socialCategory}
            onChange={(v) => onChange({ socialCategory: v })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Driving License No.</label>
            <input
              type="text"
              value={coApplicant.drivingLicenseNo}
              onChange={(e) => onChange({ drivingLicenseNo: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Driving License Exp. Date</label>
            <input
              type="date"
              value={coApplicant.drivingLicenseExp}
              onChange={(e) => onChange({ drivingLicenseExp: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Passport No.</label>
            <input
              type="text"
              value={coApplicant.passportNo}
              onChange={(e) => onChange({ passportNo: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Passport Exp. Date</label>
            <input
              type="date"
              value={coApplicant.passportExp}
              onChange={(e) => onChange({ passportExp: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>(Optional) Aadhaar Card No</label>
            <input
              type="text"
              value={coApplicant.aadhaarNo}
              onChange={(e) => onChange({ aadhaarNo: e.target.value })}
              placeholder="XXXX XXXX 1234"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>CKYC No.</label>
            <input
              type="text"
              value={coApplicant.ckycNo}
              onChange={(e) => onChange({ ckycNo: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Voter ID No.</label>
            <input
              type="text"
              value={coApplicant.voterIdNo}
              onChange={(e) => onChange({ voterIdNo: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>UPI ID / VPA</label>
            <input
              type="text"
              value={coApplicant.upiId}
              onChange={(e) => onChange({ upiId: e.target.value })}
              placeholder="name@upi"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <RadioChips
            label="Whether Differently Abled"
            options={["Yes", "No"]}
            value={coApplicant.differentlyAbled}
            onChange={(v) => onChange({ differentlyAbled: v })}
          />
          <div>
            <label className={labelCls}>If yes, Type of Impairment</label>
            <input
              type="text"
              value={coApplicant.impairmentType}
              onChange={(e) => onChange({ impairmentType: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Percentage of Impairment</label>
            <input
              type="text"
              value={coApplicant.impairmentPercentage}
              onChange={(e) =>
                onChange({ impairmentPercentage: e.target.value })
              }
              placeholder="e.g. 40%"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>UDID Number</label>
            <input
              type="text"
              value={coApplicant.udidNumber}
              onChange={(e) => onChange({ udidNumber: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Personal Email</label>
            <input
              type="email"
              value={coApplicant.email}
              onChange={(e) => onChange({ email: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </SectionCard>

      {/* ADDRESS DETAILS */}
      <SectionCard
        title={`Address Details — Co-Applicant ${index + 1}`}
        subtitle={`PDF Page ${4 + index}`}
      >
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
          Present Residence Address
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <RadioChips
            label="Present Residence"
            options={["Owned", "Parents", "Co. Provided", "Rented"]}
            value={coApplicant.presentResidenceType}
            onChange={(v) => onChange({ presentResidenceType: v })}
          />
          <AmountInput
            label="Monthly Rent (Rs.)"
            value={coApplicant.presentMonthlyRent}
            onChange={(v) => onChange({ presentMonthlyRent: v })}
            placeholder="e.g. 18,000"
            hint=""
          />
        </div>

        <div>
          <label className={labelCls}>Present Address (Residence)</label>
          <textarea
            rows={2}
            value={coApplicant.presentAddress}
            onChange={(e) => onChange({ presentAddress: e.target.value })}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className={labelCls}>Landmark</label>
            <input
              type="text"
              value={coApplicant.presentLandmark}
              onChange={(e) => onChange({ presentLandmark: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>City</label>
            <input
              type="text"
              value={coApplicant.presentCity}
              onChange={(e) => onChange({ presentCity: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>State</label>
            <input
              type="text"
              value={coApplicant.presentState}
              onChange={(e) => onChange({ presentState: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Pincode</label>
            <input
              type="text"
              maxLength={6}
              value={coApplicant.presentPincode}
              onChange={(e) => onChange({ presentPincode: e.target.value })}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>STD / Tel.</label>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                value={coApplicant.presentStd}
                onChange={(e) => onChange({ presentStd: e.target.value })}
                placeholder="STD"
                className={`${inputCls} font-mono`}
              />
              <input
                type="text"
                value={coApplicant.presentTel}
                onChange={(e) => onChange({ presentTel: e.target.value })}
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
              value={coApplicant.yearsAtCurrentResidence}
              onChange={(e) =>
                onChange({ yearsAtCurrentResidence: e.target.value })
              }
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Years in City</label>
            <input
              type="text"
              value={coApplicant.yearsInCity}
              onChange={(e) => onChange({ yearsInCity: e.target.value })}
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
                value={coApplicant.employerName}
                onChange={(e) => onChange({ employerName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Official Email ID</label>
              <input
                type="email"
                value={coApplicant.officialEmailId}
                onChange={(e) => onChange({ officialEmailId: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Office / Business Address</label>
            <textarea
              rows={2}
              value={coApplicant.officeAddress}
              onChange={(e) => onChange({ officeAddress: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <label className={labelCls}>City</label>
              <input
                type="text"
                value={coApplicant.officeCity}
                onChange={(e) => onChange({ officeCity: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <input
                type="text"
                value={coApplicant.officeState}
                onChange={(e) => onChange({ officeState: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Pin</label>
              <input
                type="text"
                maxLength={6}
                value={coApplicant.officePin}
                onChange={(e) => onChange({ officePin: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>STD</label>
              <input
                type="text"
                value={coApplicant.officeStd}
                onChange={(e) => onChange({ officeStd: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input
                type="text"
                value={coApplicant.officePhone}
                onChange={(e) => onChange({ officePhone: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Ext.</label>
              <input
                type="text"
                value={coApplicant.officeExt}
                onChange={(e) => onChange({ officeExt: e.target.value })}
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
                value={coApplicant.totalYearsInService}
                onChange={(e) =>
                  onChange({ totalYearsInService: e.target.value })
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
                value={coApplicant.yearsInCurrentJob}
                onChange={(e) =>
                  onChange({ yearsInCurrentJob: e.target.value })
                }
                className={`${inputCls} font-mono`}
              />
            </div>
            <RadioChips
              label="Preferred mailing address"
              options={["Residence", "Office"]}
              value={coApplicant.preferredMailingAddress}
              onChange={(v) => onChange({ preferredMailingAddress: v })}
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
                checked={coApplicant.permanentSameAsPresent}
                onChange={(e) =>
                  onChange({ permanentSameAsPresent: e.target.checked })
                }
                className="rounded border-slate-300 text-[#20519a]"
              />
              Permanent address is same as residence address
            </label>
          </div>

          {!coApplicant.permanentSameAsPresent && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RadioChips
                  label="Permanent Residence"
                  options={["Owned", "Parents", "Rented"]}
                  value={coApplicant.permanentResidenceType}
                  onChange={(v) => onChange({ permanentResidenceType: v })}
                />
                <AmountInput
                  label="Monthly Rent (Rs.)"
                  value={coApplicant.permanentMonthlyRent}
                  onChange={(v) => onChange({ permanentMonthlyRent: v })}
                  hint=""
                />
              </div>
              <div>
                <label className={labelCls}>
                  Permanent Address (Residence)
                </label>
                <textarea
                  rows={2}
                  value={coApplicant.permanentAddress}
                  onChange={(e) =>
                    onChange({ permanentAddress: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="lg:col-span-2">
                  <label className={labelCls}>Landmark</label>
                  <input
                    type="text"
                    value={coApplicant.permanentLandmark}
                    onChange={(e) =>
                      onChange({ permanentLandmark: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>City</label>
                  <input
                    type="text"
                    value={coApplicant.permanentCity}
                    onChange={(e) =>
                      onChange({ permanentCity: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>State</label>
                  <input
                    type="text"
                    value={coApplicant.permanentState}
                    onChange={(e) =>
                      onChange({ permanentState: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pincode</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={coApplicant.permanentPincode}
                    onChange={(e) =>
                      onChange({ permanentPincode: e.target.value })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Permanent STD / Tel.</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={coApplicant.permanentStd}
                      onChange={(e) =>
                        onChange({ permanentStd: e.target.value })
                      }
                      placeholder="STD"
                      className={`${inputCls} font-mono`}
                    />
                    <input
                      type="text"
                      value={coApplicant.permanentTel}
                      onChange={(e) =>
                        onChange({ permanentTel: e.target.value })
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

      {/* REQUESTED LOAN DETAILS */}
      <SectionCard
        title={`Requested Loan Details — Co-Applicant ${index + 1}`}
        subtitle={`PDF Page ${4 + index}`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AmountInput
            label="Loan Amount Rs."
            value={coApplicant.requestedLoanAmount}
            onChange={(v) => onChange({ requestedLoanAmount: v })}
            hint=""
          />
          <div>
            <label className={labelCls}>Tenure (Months)</label>
            <input
              type="number"
              min={1}
              value={coApplicant.requestedTenureMonths}
              onChange={(e) =>
                onChange({ requestedTenureMonths: e.target.value })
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
            value={coApplicant.endUse}
            onChange={(v) => onChange({ endUse: v })}
          />
          {coApplicant.endUse === "Others" && (
            <div>
              <label className={labelCls}>Specify End Use</label>
              <input
                type="text"
                value={coApplicant.endUseOtherSpecify}
                onChange={(e) =>
                  onChange({ endUseOtherSpecify: e.target.value })
                }
                className={inputCls}
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
