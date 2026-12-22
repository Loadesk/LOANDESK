import { jsPDF } from "jspdf";

export interface PartnerDirectorRow {
  name: string;
  beneficialOwner: boolean;
  shareholdingPct: string;
  dob: string;
  pan: string;
  mobile: string;
}

export interface BankAccountDetail {
  bankName: string;
  branch: string;
  customerId: string;
  accountNumber: string;
  accountType: "Savings" | "Current" | "CC/OD" | "";
  yearOpened: string;
}

export interface ExistingLoanRow {
  institutionName: string;
  sinceMmYy: string;
  loanType: string;
  loanAmount: string;
  tenureMonths: string;
  status: "Closed" | "Current" | "Overdue" | "";
}

export interface PersonalReferenceDetail {
  name: string;
  relationship: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  std: string;
  phone: string;
  mobile: string;
}

export interface LoanReportData {
  // Header
  formVersion: string;
  lenderName: string;
  applicationDate: string;
  applNo: string;

  // Applicant Details
  occupation:
    | "Salaried"
    | "Business"
    | "Self employed professional"
    | "Retired"
    | "Housewife"
    | "Student"
    | "Other"
    | "";
  sepProfession:
    | "Doctor"
    | "CA / CS"
    | "Consultant"
    | "Architect"
    | "Lawyer"
    | "Other"
    | "";
  businessCompanyType:
    | "Proprietorship"
    | "Partnership"
    | "Pvt. Ltd"
    | "Public Ltd"
    | "Ltd. Liability Co"
    | "Other"
    | "";
  businessNature:
    | "Manufacturer"
    | "Agriculturist"
    | "Service Provider"
    | "Trade/Distributor"
    | "Retailers"
    | "Other"
    | "";
  salariedCompanyType:
    | "Pvt Ltd"
    | "Partnership"
    | "Proprietor"
    | "Public Ltd"
    | "PSU"
    | "Govt"
    | "MNC"
    | "Other"
    | "";
  designation: string;
  gstinAvailable: "Yes" | "No" | "";
  gstinNo: string;
  gstinEffectiveDate: string;
  applicantRole: "Applicant" | "Co-applicant" | "Guarantor" | "";
  relationshipWithApplicant: string;
  preferredCommunication: "Whatsapp" | "SMS" | "E Mail" | "";
  zedAvailable: "Yes" | "No" | "";
  zedCategory: "Bronze" | "Silver" | "Gold" | "NA" | "";
  zedCertificateNo: string;

  // Personal Details
  title: "Mr." | "Ms." | "Dr." | "";
  applicantName: string;
  fathersName: string;
  spouseName: string;
  mothersName: string;
  dob: string;
  gender: "Male" | "Female" | "";
  maritalStatus: "Married" | "Single" | "";
  noOfDependents: string;
  education: "U G" | "Graduate" | "P G & above" | "Others" | "";
  mobile: string;
  religion: string;
  socialCategory: "SC" | "ST" | "OBC" | "Others" | "";
  pan: string;
  drivingLicenseNo: string;
  drivingLicenseExp: string;
  passportNo: string;
  passportExp: string;
  aadhaarNo: string;
  ckycNo: string;
  voterIdNo: string;
  upiId: string;
  differentlyAbled: "Yes" | "No" | "";
  impairmentType: string;
  impairmentPercentage: string;
  udidNumber: string;
  email: string;

  // Address Details
  presentResidenceType: "Owned" | "Parents" | "Co. Provided" | "Rented" | "";
  presentMonthlyRent: string;
  presentAddress: string;
  presentLandmark: string;
  presentCity: string;
  presentState: string;
  presentPincode: string;
  presentStd: string;
  presentTel: string;
  yearsAtCurrentResidence: string;
  yearsInCity: string;

  employerName: string;
  officeAddress: string;
  officeCity: string;
  officeState: string;
  officePin: string;
  officeStd: string;
  officePhone: string;
  officeExt: string;
  totalYearsInService: string;
  yearsInCurrentJob: string;
  preferredMailingAddress: "Residence" | "Office" | "";
  officialEmailId: string;

  permanentSameAsPresent: boolean;
  permanentResidenceType: "Owned" | "Parents" | "Rented" | "";
  permanentMonthlyRent: string;
  permanentAddress: string;
  permanentLandmark: string;
  permanentCity: string;
  permanentState: string;
  permanentPincode: string;
  permanentStd: string;
  permanentTel: string;

  // Company Details (Firm)
  companyName: string;
  companyAddress: string;
  companyCity: string;
  companyState: string;
  companyPin: string;
  companyStd: string;
  companyPhone: string;
  companyExt: string;
  yearOfIncorporation: string;
  cinNo: string;
  companyPan: string;
  companyGstinAvailable: "Yes" | "No" | "";
  companyGstinNo: string;
  companyGstinEffectiveDate: string;
  companyOfficialEmail: string;

  // Partners / Directors
  partnersDirectors: PartnerDirectorRow[];

  // Income & Bank Details
  annualIncome: string;
  otherAnnualIncome: string;
  otherIncomeSources: string[]; // Rental, Agricultural, Others
  bank1: BankAccountDetail;
  bank2: BankAccountDetail;
  assetsOwned: string[]; // Car, Shares, Mutual Fund, Agri land, Property

  // Existing Loans
  existingLoans: ExistingLoanRow[];
  pendingLitigation: "Yes" | "No" | "";
  pendingLitigationDetails: string;

  // Requested Loan Details
  requestedLoanAmount: string;
  requestedTenureMonths: string;
  endUse:
    | "Business"
    | "Education"
    | "Marriage"
    | "Asset Acquisition"
    | "Debt Consolidation"
    | "Others"
    | "";
  endUseOtherSpecify: string;

  // Collateral Offered
  collateralTypes: string[]; // Property, Vehicle, Shares & Securities, Insurance, Others, None
  collateralOtherSpecify: string;
  propertyOwner1: string;
  propertyOwner2: string;
  propertyAddress: string;
  propertyPin: string;
  propertyType: "Residential" | "Commercial" | "";
  propertyClassification:
    | "Flat"
    | "Row House"
    | "Bungalow"
    | "Shop"
    | "Office"
    | "";
  propertyAreaSqft: string;
  propertyMarketValue: string;

  vehicleMakeModel: string;
  vehicleManufactureYear: string;
  vehicleMarketValue: string;
  vehicleRegistrationNo: string;

  securitiesTypes: string[]; // Shares, Mutual Fund Units, Govt. Bonds, Others
  securitiesMarketValue: string;

  insuranceName: string;
  insuranceScheme: string;
  insuranceSurrenderValue: string;

  // Personal References
  reference1: PersonalReferenceDetail;
  reference2: PersonalReferenceDetail;

  // Declaration
  applicationFeesRs: string;
  applicantSignaturePlace: string;
  applicantSignatureDate: string;

  // Co-Applicants
  coApplicants: CoApplicantData[];
}

export interface CoApplicantData {
  id: string;
  relationshipWithApplicant: string;

  // Personal Details
  title: "Mr." | "Ms." | "Dr." | "";
  applicantName: string;
  fathersName: string;
  spouseName: string;
  mothersName: string;
  dob: string;
  gender: "Male" | "Female" | "";
  maritalStatus: "Married" | "Single" | "";
  noOfDependents: string;
  education: "U G" | "Graduate" | "P G & above" | "Others" | "";
  mobile: string;
  religion: string;
  socialCategory: "SC" | "ST" | "OBC" | "Others" | "";
  pan: string;
  drivingLicenseNo: string;
  drivingLicenseExp: string;
  passportNo: string;
  passportExp: string;
  aadhaarNo: string;
  ckycNo: string;
  voterIdNo: string;
  upiId: string;
  differentlyAbled: "Yes" | "No" | "";
  impairmentType: string;
  impairmentPercentage: string;
  udidNumber: string;
  email: string;

  // Address Details
  presentResidenceType: "Owned" | "Parents" | "Co. Provided" | "Rented" | "";
  presentMonthlyRent: string;
  presentAddress: string;
  presentLandmark: string;
  presentCity: string;
  presentState: string;
  presentPincode: string;
  presentStd: string;
  presentTel: string;
  yearsAtCurrentResidence: string;
  yearsInCity: string;

  employerName: string;
  officeAddress: string;
  officeCity: string;
  officeState: string;
  officePin: string;
  officeStd: string;
  officePhone: string;
  officeExt: string;
  totalYearsInService: string;
  yearsInCurrentJob: string;
  preferredMailingAddress: "Residence" | "Office" | "";
  officialEmailId: string;

  permanentSameAsPresent: boolean;
  permanentResidenceType: "Owned" | "Parents" | "Rented" | "";
  permanentMonthlyRent: string;
  permanentAddress: string;
  permanentLandmark: string;
  permanentCity: string;
  permanentState: string;
  permanentPincode: string;
  permanentStd: string;
  permanentTel: string;

  // Requested Loan Details
  requestedLoanAmount: string;
  requestedTenureMonths: string;
  endUse:
    | "Business"
    | "Education"
    | "Marriage"
    | "Asset Acquisition"
    | "Debt Consolidation"
    | "Others"
    | "";
  endUseOtherSpecify: string;
}

export function createEmptyCoApplicant(index = 1): CoApplicantData {
  return {
    id: `coapp-${Date.now()}-${index}`,
    relationshipWithApplicant: "",

    title: "",
    applicantName: "",
    fathersName: "",
    spouseName: "",
    mothersName: "",
    dob: "",
    gender: "",
    maritalStatus: "",
    noOfDependents: "",
    education: "",
    mobile: "",
    religion: "",
    socialCategory: "",
    pan: "",
    drivingLicenseNo: "",
    drivingLicenseExp: "",
    passportNo: "",
    passportExp: "",
    aadhaarNo: "",
    ckycNo: "",
    voterIdNo: "",
    upiId: "",
    differentlyAbled: "",
    impairmentType: "",
    impairmentPercentage: "",
    udidNumber: "",
    email: "",

    presentResidenceType: "",
    presentMonthlyRent: "",
    presentAddress: "",
    presentLandmark: "",
    presentCity: "",
    presentState: "",
    presentPincode: "",
    presentStd: "",
    presentTel: "",
    yearsAtCurrentResidence: "",
    yearsInCity: "",

    employerName: "",
    officeAddress: "",
    officeCity: "",
    officeState: "",
    officePin: "",
    officeStd: "",
    officePhone: "",
    officeExt: "",
    totalYearsInService: "",
    yearsInCurrentJob: "",
    preferredMailingAddress: "",
    officialEmailId: "",

    permanentSameAsPresent: false,
    permanentResidenceType: "",
    permanentMonthlyRent: "",
    permanentAddress: "",
    permanentLandmark: "",
    permanentCity: "",
    permanentState: "",
    permanentPincode: "",
    permanentStd: "",
    permanentTel: "",

    requestedLoanAmount: "",
    requestedTenureMonths: "",
    endUse: "",
    endUseOtherSpecify: "",
  };
}

export const EMPTY_BANK_DETAIL: BankAccountDetail = {
  bankName: "",
  branch: "",
  customerId: "",
  accountNumber: "",
  accountType: "",
  yearOpened: "",
};

export const EMPTY_REFERENCE: PersonalReferenceDetail = {
  name: "",
  relationship: "",
  address: "",
  city: "",
  state: "",
  pin: "",
  std: "",
  phone: "",
  mobile: "",
};

export const EMPTY_PARTNER_ROW: PartnerDirectorRow = {
  name: "",
  beneficialOwner: false,
  shareholdingPct: "",
  dob: "",
  pan: "",
  mobile: "",
};

export const EMPTY_EXISTING_LOAN_ROW: ExistingLoanRow = {
  institutionName: "",
  sinceMmYy: "",
  loanType: "",
  loanAmount: "",
  tenureMonths: "",
  status: "",
};

export function createEmptyLoanReport(): LoanReportData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    formVersion: "Ver 1.6/09-2026",
    lenderName: "",
    applicationDate: today,
    applNo: "",

    occupation: "",
    sepProfession: "",
    businessCompanyType: "",
    businessNature: "",
    salariedCompanyType: "",
    designation: "",
    gstinAvailable: "",
    gstinNo: "",
    gstinEffectiveDate: "",
    applicantRole: "Applicant",
    relationshipWithApplicant: "",
    preferredCommunication: "",
    zedAvailable: "",
    zedCategory: "",
    zedCertificateNo: "",

    title: "",
    applicantName: "",
    fathersName: "",
    spouseName: "",
    mothersName: "",
    dob: "",
    gender: "",
    maritalStatus: "",
    noOfDependents: "",
    education: "",
    mobile: "",
    religion: "",
    socialCategory: "",
    pan: "",
    drivingLicenseNo: "",
    drivingLicenseExp: "",
    passportNo: "",
    passportExp: "",
    aadhaarNo: "",
    ckycNo: "",
    voterIdNo: "",
    upiId: "",
    differentlyAbled: "",
    impairmentType: "",
    impairmentPercentage: "",
    udidNumber: "",
    email: "",

    presentResidenceType: "",
    presentMonthlyRent: "",
    presentAddress: "",
    presentLandmark: "",
    presentCity: "",
    presentState: "",
    presentPincode: "",
    presentStd: "",
    presentTel: "",
    yearsAtCurrentResidence: "",
    yearsInCity: "",

    employerName: "",
    officeAddress: "",
    officeCity: "",
    officeState: "",
    officePin: "",
    officeStd: "",
    officePhone: "",
    officeExt: "",
    totalYearsInService: "",
    yearsInCurrentJob: "",
    preferredMailingAddress: "",
    officialEmailId: "",

    permanentSameAsPresent: false,
    permanentResidenceType: "",
    permanentMonthlyRent: "",
    permanentAddress: "",
    permanentLandmark: "",
    permanentCity: "",
    permanentState: "",
    permanentPincode: "",
    permanentStd: "",
    permanentTel: "",

    companyName: "",
    companyAddress: "",
    companyCity: "",
    companyState: "",
    companyPin: "",
    companyStd: "",
    companyPhone: "",
    companyExt: "",
    yearOfIncorporation: "",
    cinNo: "",
    companyPan: "",
    companyGstinAvailable: "",
    companyGstinNo: "",
    companyGstinEffectiveDate: "",
    companyOfficialEmail: "",

    partnersDirectors: [
      { ...EMPTY_PARTNER_ROW },
      { ...EMPTY_PARTNER_ROW },
      { ...EMPTY_PARTNER_ROW },
    ],

    annualIncome: "",
    otherAnnualIncome: "",
    otherIncomeSources: [],
    bank1: { ...EMPTY_BANK_DETAIL },
    bank2: { ...EMPTY_BANK_DETAIL },
    assetsOwned: [],

    existingLoans: [
      { ...EMPTY_EXISTING_LOAN_ROW },
      { ...EMPTY_EXISTING_LOAN_ROW },
      { ...EMPTY_EXISTING_LOAN_ROW },
    ],
    pendingLitigation: "",
    pendingLitigationDetails: "",

    requestedLoanAmount: "",
    requestedTenureMonths: "",
    endUse: "",
    endUseOtherSpecify: "",

    collateralTypes: [],
    collateralOtherSpecify: "",
    propertyOwner1: "",
    propertyOwner2: "",
    propertyAddress: "",
    propertyPin: "",
    propertyType: "",
    propertyClassification: "",
    propertyAreaSqft: "",
    propertyMarketValue: "",

    vehicleMakeModel: "",
    vehicleManufactureYear: "",
    vehicleMarketValue: "",
    vehicleRegistrationNo: "",

    securitiesTypes: [],
    securitiesMarketValue: "",

    insuranceName: "",
    insuranceScheme: "",
    insuranceSurrenderValue: "",

    reference1: { ...EMPTY_REFERENCE },
    reference2: { ...EMPTY_REFERENCE },

    applicationFeesRs: "",
    applicantSignaturePlace: "",
    applicantSignatureDate: today,
    coApplicants: [],
  };
}

// ============================================================================
// Vector 3-Page A4 PDF Generator (matches scanned Loan Application Form)
// ============================================================================

const PAGE_W = 210;
const MARGIN = 10;
const CONTENT_W = PAGE_W - MARGIN * 2; // 190mm

const NAVY: [number, number, number] = [24, 54, 97];
const BORDER_COLOR: [number, number, number] = [148, 163, 184];
const BOX_BG: [number, number, number] = [248, 250, 252];
const TEXT_DARK: [number, number, number] = [15, 23, 42];
const TEXT_MUTED: [number, number, number] = [71, 85, 105];

function val(raw: string | undefined, uppercase = true): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  return uppercase ? trimmed.toUpperCase() : trimmed;
}

function drawSectionBar(
  doc: jsPDF,
  y: number,
  title: string,
  rightText?: string
): number {
  const h = 5.4;
  doc.setFillColor(...NAVY);
  doc.rect(MARGIN, y, CONTENT_W, h, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.3);
  doc.setTextColor(255, 255, 255);
  doc.text(title, MARGIN + 2.2, y + 3.8);
  if (rightText) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(rightText, MARGIN + CONTENT_W - 2.2, y + 3.8, { align: "right" });
  }
  doc.setTextColor(...TEXT_DARK);
  return y + h;
}

function drawCheckbox(
  doc: jsPDF,
  x: number,
  yTop: number,
  checked: boolean,
  label: string,
  fontSize = 6.8
): number {
  const box = 2.7;
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.25);
  doc.setFillColor(255, 255, 255);
  doc.rect(x, yTop, box, box, "FD");
  if (checked) {
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.45);
    doc.line(x + 0.5, yTop + 1.4, x + 1.15, yTop + 2.15);
    doc.line(x + 1.15, yTop + 2.15, x + 2.25, yTop + 0.55);
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.25);
  }
  doc.setFont("helvetica", checked ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(...(checked ? NAVY : TEXT_DARK));
  doc.text(label, x + box + 1.2, yTop + 2.25);
  const labelW = doc.getTextWidth(label);
  return x + box + 1.2 + labelW + 2.8;
}

function drawCheckboxGroupRow(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  options: readonly string[],
  selected: string | string[],
  extraRightLabel?: string,
  extraRightValue?: string
): number {
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.2);
  doc.rect(x, y, w, h);

  let cx = x + 1.6;
  if (label) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label, cx, y + h / 2 + 1);
    cx += doc.getTextWidth(label) + 2.5;
  }

  const selectedSet = new Set(
    Array.isArray(selected) ? selected : selected ? [selected] : []
  );

  for (const opt of options) {
    cx = drawCheckbox(doc, cx, y + (h - 2.7) / 2, selectedSet.has(opt), opt, 6.7);
  }

  if (extraRightLabel) {
    const startX = Math.max(cx + 2, x + w * 0.62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(extraRightLabel, startX, y + h / 2 + 1);
    const valX = startX + doc.getTextWidth(extraRightLabel) + 2;
    const valW = x + w - valX - 1.5;
    if (valW > 6) {
      doc.setFillColor(...BOX_BG);
      doc.rect(valX, y + 0.9, valW, h - 1.8, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      doc.setTextColor(...TEXT_DARK);
      doc.text(val(extraRightValue), valX + 1.2, y + h / 2 + 1, {
        maxWidth: valW - 2,
      });
    }
  }
  return y + h;
}

function drawLabeledFieldCell(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  opts?: { uppercase?: boolean; multiline?: boolean }
) {
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.2);
  doc.rect(x, y, w, h);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(label, x + 1.4, y + 2.5);

  const text = val(value, opts?.uppercase ?? true);
  if (text) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXT_DARK);
    if (opts?.multiline) {
      const lines = doc.splitTextToSize(text, w - 3) as string[];
      doc.text(lines.slice(0, 2), x + 1.4, y + 5.3);
    } else {
      doc.text(text, x + 1.4, y + h - 1.2, { maxWidth: w - 2.6 });
    }
  }
}

function drawPageFooter(doc: jsPDF, pageNum: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(String(pageNum), PAGE_W / 2, 292, { align: "center" });
}

export function generateLoanReportPdf(data: LoanReportData): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const versionText = data.formVersion.trim() || "Ver 1.6/09-2026";
  const applNoText = val(data.applNo) || "—";
  const lenderUpper = val(data.lenderName);

  // =========================================================================
  // PAGE 1
  // =========================================================================
  let y = 9;

  // Header
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(versionText, MARGIN, y + 2);

  // Title box left
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN, y + 3.5, 78, 7.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...NAVY);
  doc.text("LOAN APPLICATION FORM", MARGIN + 39, y + 8.5, { align: "center" });

  // Application Date & Appl No
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Application Date:", MARGIN, y + 14.3);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(val(data.applicationDate) || "DD / MM / YYYY", MARGIN + 24, y + 14.3);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Appl No:", MARGIN, y + 18.8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(applNoText, MARGIN + 14, y + 18.8);

  // Right header box: Lender Name & Appl No
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.35);
  doc.setFillColor(241, 245, 249);
  doc.rect(PAGE_W - MARGIN - 66, y + 1.5, 66, 11.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY);
  doc.text(
    lenderUpper || "LOAN APPLICATION",
    PAGE_W - MARGIN - 33,
    y + 7.2,
    { align: "center", maxWidth: 62 }
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("DSAs NAME", PAGE_W - MARGIN - 33, y + 11.2, {
    align: "center",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    data.applNo.trim() ? applNoText : "APPL NO: __________",
    PAGE_W - MARGIN - 33,
    y + 18.5,
    { align: "center" }
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("FILL ALL FIELDS IN CAPITAL LETTERS ONLY", MARGIN, y + 22.8);

  y = y + 24.5;

  // APPLICANT DETAILS
  y = drawSectionBar(doc, y, "APPLICANT DETAILS");
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.6,
    "Occupation :",
    [
      "Salaried",
      "Business",
      "Self employed professional",
      "Retired",
      "Housewife",
      "Student",
      "Other",
    ],
    data.occupation
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.5,
    "If Self employed professional :",
    ["Doctor", "CA / CS", "Consultant", "Architect", "Lawyer", "Other"],
    data.sepProfession
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.5,
    "If Business - Type of company :",
    [
      "Proprietorship",
      "Partnership",
      "Pvt. Ltd",
      "Public Ltd",
      "Ltd. Liability Co",
      "Other",
    ],
    data.businessCompanyType
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.5,
    "If Business - Nature of business :",
    [
      "Manufacturer",
      "Agriculturist",
      "Service Provider",
      "Trade/Distributor",
      "Retailers",
      "Other",
    ],
    data.businessNature
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.5,
    "If Salaried - Type of company :",
    [
      "Pvt Ltd",
      "Partnership",
      "Proprietor",
      "Public Ltd",
      "PSU",
      "Govt",
      "MNC",
      "Other",
    ],
    data.salariedCompanyType
  );

  // Designation + GSTIN
  drawLabeledFieldCell(doc, MARGIN, y, 56, 6.2, "Designation", data.designation);
  drawCheckboxGroupRow(
    doc,
    MARGIN + 56,
    y,
    CONTENT_W - 56,
    6.2,
    "GSTIN available :",
    ["Yes", "No"],
    data.gstinAvailable,
    "GSTIN No. / Effective date:",
    [val(data.gstinNo), val(data.gstinEffectiveDate)].filter(Boolean).join(" | ")
  );
  y += 6.2;

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "Please tell us about yourself :",
    ["Applicant", "Co-applicant", "Guarantor"],
    data.applicantRole,
    "Relationship with Applicant:",
    data.relationshipWithApplicant
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.6,
    "Preferred mode of Communication :",
    ["Whatsapp", "SMS", "E Mail"],
    data.preferredCommunication
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "ZED Certificate Available :",
    ["Yes", "No"],
    data.zedAvailable,
    "ZED Category / Cert. No.:",
    [data.zedCategory, val(data.zedCertificateNo)].filter(Boolean).join(" - ")
  );

  y += 2;

  // PERSONAL DETAILS
  y = drawSectionBar(
    doc,
    y,
    "PERSONAL DETAILS (In case Applicant is an Individual)",
    `Title:  ${data.title || "Mr. / Ms. / Dr."}`
  );

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.5,
    "Applicant Name",
    [data.title, data.applicantName].filter(Boolean).join(" ")
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W / 2,
    6.5,
    "Father's Name",
    data.fathersName
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + CONTENT_W / 2,
    y,
    CONTENT_W / 2,
    6.5,
    "Spouse Name",
    data.spouseName
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    80,
    6.5,
    "Mother's Name",
    data.mothersName
  );
  drawLabeledFieldCell(doc, MARGIN + 80, y, 42, 6.5, "Date of Birth", data.dob);
  drawLabeledFieldCell(
    doc,
    MARGIN + 122,
    y,
    38,
    6.5,
    "Gender / Marital Status",
    [data.gender, data.maritalStatus].filter(Boolean).join(" / ")
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 160,
    y,
    30,
    6.5,
    "No. of dependents",
    data.noOfDependents
  );
  y += 6.5;

  drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    118,
    6.5,
    "Education :",
    ["U G", "Graduate", "P G & above", "Others"],
    data.education
  );
  drawLabeledFieldCell(doc, MARGIN + 118, y, 72, 6.5, "Mobile", data.mobile);
  y += 6.5;

  drawLabeledFieldCell(doc, MARGIN, y, 40, 6.5, "Religion", data.religion);
  drawCheckboxGroupRow(
    doc,
    MARGIN + 40,
    y,
    92,
    6.5,
    "Category :",
    ["SC", "ST", "OBC", "Others"],
    data.socialCategory
  );
  drawLabeledFieldCell(doc, MARGIN + 132, y, 58, 6.5, "PAN", data.pan);
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    64,
    6.5,
    "Driving License No.",
    data.drivingLicenseNo
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 64,
    y,
    31,
    6.5,
    "Exp. Date",
    data.drivingLicenseExp
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 95,
    y,
    64,
    6.5,
    "Passport No.",
    data.passportNo
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 159,
    y,
    31,
    6.5,
    "Exp. Date",
    data.passportExp
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    95,
    6.5,
    "(Optional) Aadhaar Card No",
    data.aadhaarNo
  );
  drawLabeledFieldCell(doc, MARGIN + 95, y, 95, 6.5, "CKYC No.", data.ckycNo);
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    95,
    6.5,
    "Voter ID No.",
    data.voterIdNo
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 95,
    y,
    95,
    6.5,
    "UPI ID / VPA",
    data.upiId,
    { uppercase: false }
  );
  y += 6.5;

  drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    68,
    6.5,
    "Differently Abled :",
    ["Yes", "No"],
    data.differentlyAbled
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 68,
    y,
    78,
    6.5,
    "If yes, Type of Impairment",
    data.impairmentType
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 146,
    y,
    44,
    6.5,
    "% of Impairment",
    data.impairmentPercentage
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    85,
    6.5,
    "UDID Number",
    data.udidNumber
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 85,
    y,
    105,
    6.5,
    "Email",
    data.email,
    { uppercase: false }
  );
  y += 6.5;

  y += 2;

  // ADDRESS DETAILS
  y = drawSectionBar(
    doc,
    y,
    "ADDRESS DETAILS (In case Applicant is an Individual)"
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "Present Residence :",
    ["Owned", "Parents", "Co. Provided", "Rented"],
    data.presentResidenceType,
    "Monthly Rent (Rs.):",
    data.presentMonthlyRent
  );

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    9.2,
    "Present Address (Residence)",
    data.presentAddress,
    { multiline: true }
  );
  y += 9.2;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    100,
    6.5,
    "Landmark",
    data.presentLandmark
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 100,
    y,
    90,
    6.5,
    "City",
    data.presentCity
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    70,
    6.5,
    "State",
    data.presentState
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 70,
    y,
    36,
    6.5,
    "Pincode",
    data.presentPincode
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 106,
    y,
    42,
    6.5,
    "STD / Tel.",
    [data.presentStd, data.presentTel].filter(Boolean).join(" - ")
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 148,
    y,
    42,
    6.5,
    "Years at current (Res / City)",
    [data.yearsAtCurrentResidence, data.yearsInCity].filter(Boolean).join(" / ")
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.5,
    "Business / Employer's Name",
    data.employerName
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    9.2,
    "Office / Business Address",
    data.officeAddress,
    { multiline: true }
  );
  y += 9.2;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    65,
    6.5,
    "City",
    data.officeCity
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 65,
    y,
    55,
    6.5,
    "State",
    data.officeState
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 120,
    y,
    25,
    6.5,
    "Pin",
    data.officePin
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 145,
    y,
    45,
    6.5,
    "STD / Phone / Ext.",
    [data.officeStd, data.officePhone, data.officeExt]
      .filter(Boolean)
      .join(" / ")
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    50,
    6.5,
    "Total yrs in Service/Biz",
    data.totalYearsInService
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 50,
    y,
    52,
    6.5,
    "Yrs in current job/Biz",
    data.yearsInCurrentJob
  );
  drawCheckboxGroupRow(
    doc,
    MARGIN + 102,
    y,
    88,
    6.5,
    "Mailing address:",
    ["Residence", "Office"],
    data.preferredMailingAddress
  );
  y += 6.5;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.5,
    "Official Email ID",
    data.officialEmailId,
    { uppercase: false }
  );
  y += 6.5;

  const permResType = data.permanentSameAsPresent
    ? data.presentResidenceType
    : data.permanentResidenceType;
  const permRent = data.permanentSameAsPresent
    ? data.presentMonthlyRent
    : data.permanentMonthlyRent;
  const permAddr = data.permanentSameAsPresent
    ? data.presentAddress
    : data.permanentAddress;
  const permLandmark = data.permanentSameAsPresent
    ? data.presentLandmark
    : data.permanentLandmark;
  const permCity = data.permanentSameAsPresent
    ? data.presentCity
    : data.permanentCity;
  const permState = data.permanentSameAsPresent
    ? data.presentState
    : data.permanentState;
  const permPin = data.permanentSameAsPresent
    ? data.presentPincode
    : data.permanentPincode;
  const permStd = data.permanentSameAsPresent
    ? data.presentStd
    : data.permanentStd;
  const permTel = data.permanentSameAsPresent
    ? data.presentTel
    : data.permanentTel;

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.6,
    "Permanent address same as residence address:",
    ["Yes"],
    data.permanentSameAsPresent ? "Yes" : ""
  );
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "Permanent Residence :",
    ["Owned", "Parents", "Rented"],
    permResType,
    "Monthly Rent (Rs.):",
    permRent
  );
  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    9.2,
    "Permanent Address (Residence)",
    permAddr,
    { multiline: true }
  );
  y += 9.2;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    105,
    6.4,
    "Permanent Landmark",
    permLandmark
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 105,
    y,
    85,
    6.4,
    "City",
    permCity
  );
  y += 6.4;

  drawLabeledFieldCell(doc, MARGIN, y, 75, 6.4, "State", permState);
  drawLabeledFieldCell(doc, MARGIN + 75, y, 40, 6.4, "Pincode", permPin);
  drawLabeledFieldCell(
    doc,
    MARGIN + 115,
    y,
    30,
    6.4,
    "Permanent STD",
    permStd
  );
  drawLabeledFieldCell(doc, MARGIN + 145, y, 45, 6.4, "Tel.", permTel);
  y += 6.4;

  drawPageFooter(doc, 1);

  // =========================================================================
  // PAGE 2
  // =========================================================================
  doc.addPage();
  y = 9;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(versionText, MARGIN, y + 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    data.applNo.trim() ? `APPL NO: ${applNoText}` : "APPL NO: __________",
    PAGE_W - MARGIN,
    y + 2,
    { align: "right" }
  );
  y += 5;

  // COMPANY DETAILS (FIRM)
  y = drawSectionBar(doc, y, "COMPANY DETAILS (Incase Applicant is a Firm)");
  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.2,
    "Company Name",
    data.companyName
  );
  y += 6.2;
  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    8.5,
    "Company Address",
    data.companyAddress,
    { multiline: true }
  );
  y += 8.5;

  drawLabeledFieldCell(doc, MARGIN, y, 70, 6.2, "City", data.companyCity);
  drawLabeledFieldCell(
    doc,
    MARGIN + 70,
    y,
    70,
    6.2,
    "State",
    data.companyState
  );
  drawLabeledFieldCell(doc, MARGIN + 140, y, 50, 6.2, "Pin", data.companyPin);
  y += 6.2;

  drawLabeledFieldCell(doc, MARGIN, y, 30, 6.2, "STD", data.companyStd);
  drawLabeledFieldCell(
    doc,
    MARGIN + 30,
    y,
    65,
    6.2,
    "Phone",
    data.companyPhone
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 95,
    y,
    40,
    6.2,
    "Ext.",
    data.companyExt
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 135,
    y,
    55,
    6.2,
    "Year of Incorporation",
    data.yearOfIncorporation
  );
  y += 6.2;

  drawLabeledFieldCell(doc, MARGIN, y, 95, 6.2, "CIN no.", data.cinNo);
  drawLabeledFieldCell(doc, MARGIN + 95, y, 95, 6.2, "PAN", data.companyPan);
  y += 6.2;

  drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.0,
    "GSTIN available :",
    ["Yes", "No"],
    data.companyGstinAvailable,
    "GSTIN No. / Effective date:",
    [val(data.companyGstinNo), val(data.companyGstinEffectiveDate)]
      .filter(Boolean)
      .join(" | ")
  );
  y += 6.0;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.2,
    "Official E-mail ID",
    data.companyOfficialEmail,
    { uppercase: false }
  );
  y += 8.2;

  // PARTNERS / DIRECTORS DETAILS
  y = drawSectionBar(
    doc,
    y,
    "Partners / Directors Details (for Partnership / Private Ltd. Co. / Public Ltd. Co.)"
  );
  const pdCols = [52, 34, 28, 22, 28, 26]; // sum = 190
  const pdHeaders = [
    "Name",
    "Beneficial Owner",
    "Shareholding %",
    "Date of Birth",
    "PAN",
    "Mobile No.",
  ];
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(...BORDER_COLOR);
  let cx = MARGIN;
  for (let i = 0; i < pdCols.length; i++) {
    doc.rect(cx, y, pdCols[i], 6.0, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.4);
    doc.setTextColor(...TEXT_DARK);
    doc.text(pdHeaders[i], cx + pdCols[i] / 2, y + 4.1, { align: "center" });
    cx += pdCols[i];
  }
  y += 6.0;

  const partnerRows = [...data.partnersDirectors];
  while (partnerRows.length < 4) partnerRows.push({ ...EMPTY_PARTNER_ROW });
  for (const row of partnerRows.slice(0, 5)) {
    cx = MARGIN;
    const vals = [
      val(row.name),
      row.name || row.beneficialOwner ? (row.beneficialOwner ? "YES" : "NO") : "",
      val(row.shareholdingPct),
      val(row.dob),
      val(row.pan),
      val(row.mobile),
    ];
    for (let i = 0; i < pdCols.length; i++) {
      doc.setDrawColor(...BORDER_COLOR);
      doc.rect(cx, y, pdCols[i], 5.6);
      if (vals[i]) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(...TEXT_DARK);
        doc.text(vals[i], cx + 1.5, y + 3.9, { maxWidth: pdCols[i] - 3 });
      }
      cx += pdCols[i];
    }
    y += 5.6;
  }

  y += 2;

  // INCOME DETAILS
  y = drawSectionBar(doc, y, "INCOME DETAILS");
  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W / 2,
    6.2,
    "Annual Salary / Business Income Rs.",
    data.annualIncome
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + CONTENT_W / 2,
    y,
    CONTENT_W / 2,
    6.2,
    "Other Annual Income Rs.",
    data.otherAnnualIncome
  );
  y += 6.2;

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.6,
    "Other Income Source :",
    ["Rental", "Agricultural", "Others"],
    data.otherIncomeSources
  );

  // Bank 1 & Bank 2
  const banks: Array<[string, BankAccountDetail]> = [
    ["1. Bank details - Name of the Bank", data.bank1],
    ["2. Bank details - Name of the Bank", data.bank2],
  ];
  for (const [titleLabel, bank] of banks) {
    drawLabeledFieldCell(
      doc,
      MARGIN,
      y,
      115,
      6.0,
      titleLabel,
      bank.bankName
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 115,
      y,
      75,
      6.0,
      "Branch",
      bank.branch
    );
    y += 6.0;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      y,
      60,
      6.0,
      "Customer ID",
      bank.customerId
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 60,
      y,
      68,
      6.0,
      "Account Number",
      bank.accountNumber
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 128,
      y,
      40,
      6.0,
      "Type of Account",
      bank.accountType
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 168,
      y,
      22,
      6.0,
      "Year opened",
      bank.yearOpened
    );
    y += 6.0;
  }

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "ASSETS OWNED :",
    ["Car", "Shares", "Mutual Fund", "Agri land", "Property"],
    data.assetsOwned
  );

  y += 2;

  // EXISTING LOAN DETAILS
  y = drawSectionBar(doc, y, "EXISTING LOAN DETAILS");
  const elCols = [12, 54, 22, 30, 26, 22, 24]; // sum = 190
  const elHeaders = [
    "Sr.No.",
    "Name of Institution",
    "Since MM/YY",
    "Loan Type",
    "Loan Amount (Rs.)",
    "Tenure (Mos)",
    "Status",
  ];
  cx = MARGIN;
  for (let i = 0; i < elCols.length; i++) {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(...BORDER_COLOR);
    doc.rect(cx, y, elCols[i], 6.0, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.3);
    doc.setTextColor(...TEXT_DARK);
    doc.text(elHeaders[i], cx + elCols[i] / 2, y + 4.1, { align: "center" });
    cx += elCols[i];
  }
  y += 6.0;

  const loanRows = [...data.existingLoans];
  while (loanRows.length < 3) loanRows.push({ ...EMPTY_EXISTING_LOAN_ROW });
  loanRows.slice(0, 4).forEach((row, idx) => {
    cx = MARGIN;
    const vals = [
      String(idx + 1),
      val(row.institutionName),
      val(row.sinceMmYy),
      val(row.loanType),
      val(row.loanAmount),
      val(row.tenureMonths),
      val(row.status),
    ];
    for (let i = 0; i < elCols.length; i++) {
      doc.setDrawColor(...BORDER_COLOR);
      doc.rect(cx, y, elCols[i], 5.6);
      if (vals[i]) {
        doc.setFont("helvetica", i === 0 ? "normal" : "bold");
        doc.setFontSize(6.7);
        doc.setTextColor(...TEXT_DARK);
        doc.text(vals[i], i === 0 ? cx + elCols[i] / 2 : cx + 1.4, y + 3.9, {
          align: i === 0 ? "center" : "left",
          maxWidth: elCols[i] - 2.4,
        });
      }
      cx += elCols[i];
    }
    y += 5.6;
  });

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.2,
    "Details of pending litigation filed by financiers / bank :",
    ["Yes", "No"],
    data.pendingLitigation,
    "If yes, details:",
    data.pendingLitigationDetails
  );

  y += 2;

  // REQUESTED LOAN DETAILS
  y = drawSectionBar(doc, y, "REQUESTED LOAN DETAILS");
  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    115,
    6.4,
    "Loan Amount Rs.",
    data.requestedLoanAmount
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 115,
    y,
    75,
    6.4,
    "Tenure (Months)",
    data.requestedTenureMonths
  );
  y += 6.4;

  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    6.4,
    "End Use :",
    [
      "Business",
      "Education",
      "Marriage",
      "Asset Acquisition",
      "Debt Consolidation",
      "Others",
    ],
    data.endUse,
    data.endUse === "Others" ? "Specify:" : undefined,
    data.endUse === "Others" ? data.endUseOtherSpecify : undefined
  );

  y += 2.5;

  // COLLATERAL OFFERED (kept on Page 2 so Page 2 fills cleanly with no blank gap)
  y = drawSectionBar(doc, y, "COLLATERAL OFFERED");
  y = drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    5.8,
    "Collateral :",
    [
      "Property",
      "Vehicle",
      "Shares & Securities",
      "Insurance",
      "Others",
      "None",
    ],
    data.collateralTypes,
    data.collateralTypes.includes("Others") ? "Specify:" : undefined,
    data.collateralTypes.includes("Others")
      ? data.collateralOtherSpecify
      : undefined
  );

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    CONTENT_W / 2,
    6.0,
    "Property Owner 1)",
    data.propertyOwner1
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + CONTENT_W / 2,
    y,
    CONTENT_W / 2,
    6.0,
    "Property Owner 2)",
    data.propertyOwner2
  );
  y += 6.0;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    145,
    8.2,
    "Property Address",
    data.propertyAddress,
    { multiline: true }
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 145,
    y,
    45,
    8.2,
    "Pin code",
    data.propertyPin
  );
  y += 8.2;

  drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    72,
    5.8,
    "Type of Property :",
    ["Residential", "Commercial"],
    data.propertyType
  );
  drawCheckboxGroupRow(
    doc,
    MARGIN + 72,
    y,
    118,
    5.8,
    "Classification :",
    ["Flat", "Row House", "Bungalow", "Shop", "Office"],
    data.propertyClassification
  );
  y += 5.8;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    95,
    6.0,
    "Area of Property (Sq.ft.)",
    data.propertyAreaSqft
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 95,
    y,
    95,
    6.0,
    "Current Market Value : Rs.",
    data.propertyMarketValue
  );
  y += 6.0;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    125,
    6.0,
    "Vehicle : Make / Model",
    data.vehicleMakeModel
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 125,
    y,
    65,
    6.0,
    "Year of Manufacture",
    data.vehicleManufactureYear
  );
  y += 6.0;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    95,
    6.0,
    "Vehicle Current Market Value : Rs.",
    data.vehicleMarketValue
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 95,
    y,
    95,
    6.0,
    "Registration No.",
    data.vehicleRegistrationNo
  );
  y += 6.0;

  drawCheckboxGroupRow(
    doc,
    MARGIN,
    y,
    125,
    5.8,
    "Shares & Securities :",
    ["Shares", "Mutual Fund Units", "Govt. Bonds", "Others"],
    data.securitiesTypes
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 125,
    y,
    65,
    5.8,
    "Current Market Value : Rs.",
    data.securitiesMarketValue
  );
  y += 5.8;

  drawLabeledFieldCell(
    doc,
    MARGIN,
    y,
    80,
    6.0,
    "Insurance : Insurance Name",
    data.insuranceName
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 80,
    y,
    60,
    6.0,
    "Scheme",
    data.insuranceScheme
  );
  drawLabeledFieldCell(
    doc,
    MARGIN + 140,
    y,
    50,
    6.0,
    "Surrender Value : Rs.",
    data.insuranceSurrenderValue
  );
  y += 6.0;

  drawPageFooter(doc, 2);

  // =========================================================================
  // PAGE 3
  // =========================================================================
  doc.addPage();
  y = 9;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(versionText, MARGIN, y + 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    data.applNo.trim() ? `APPL NO: ${applNoText}` : "APPL NO: __________",
    PAGE_W - MARGIN,
    y + 2,
    { align: "right" }
  );
  y += 6;

  // PERSONAL REFERENCE
  y = drawSectionBar(doc, y, "PERSONAL REFERENCE");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(
    "(Name and address of references living in the same city. One reference, mandatorily, to be a relative, not residing with the applicant)",
    MARGIN + 1.5,
    y + 4.2
  );
  y += 6.0;

  const refs: Array<[string, PersonalReferenceDetail]> = [
    ["(1)", data.reference1],
    ["(2)", data.reference2],
  ];
  for (const [idxLabel, ref] of refs) {
    drawLabeledFieldCell(
      doc,
      MARGIN,
      y,
      115,
      8.0,
      `${idxLabel} Name`,
      ref.name
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 115,
      y,
      75,
      8.0,
      "Relationship with applicant",
      ref.relationship
    );
    y += 8.0;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      y,
      CONTENT_W,
      11.5,
      "Residential Address",
      ref.address,
      { multiline: true }
    );
    y += 11.5;

    drawLabeledFieldCell(doc, MARGIN, y, 52, 8.0, "City", ref.city);
    drawLabeledFieldCell(doc, MARGIN + 52, y, 42, 8.0, "State", ref.state);
    drawLabeledFieldCell(doc, MARGIN + 94, y, 22, 8.0, "Pin", ref.pin);
    drawLabeledFieldCell(
      doc,
      MARGIN + 116,
      y,
      36,
      8.0,
      "STD / Phone",
      [ref.std, ref.phone].filter(Boolean).join(" - ")
    );
    drawLabeledFieldCell(doc, MARGIN + 152, y, 38, 8.0, "Mobile", ref.mobile);
    y += 10.6;
  }

  y += 2.5;

  // DECLARATION (crisp, readable sizing; flows directly into signature & slip with no dead void)
  y = drawSectionBar(doc, y, "DECLARATION");
  const entityName = lenderUpper || "the Lender / Financial Institution";
  const feesDisplay = val(data.applicationFeesRs) || "__________";
  const clauses = [
    `1. I/We declare that I/we am/are citizen(s) of India and all the particulars and information given in this application form are true, correct and complete and no material information has been withheld or suppressed.`,
    `2. I/We shall advise ${entityName} in writing of any change in my/our residential or employment / business address.`,
    `3. I/We confirm that the funds shall be used for the stated purpose and will not be used for speculative or anti-social purpose.`,
    `4. I/We authorize ${entityName} to conduct such credit checks as it considers necessary in its sole discretion, to make any enquiries with other finance companies / registered credit bureau / other institutions regarding my application and to release information in its records for credit appraisal / sharing. ${entityName} reserves the right to retain photographs and documents submitted with this application.`,
    `5. I/We understand that the sanction of this loan is at the sole discretion of ${entityName} and upon executing necessary security(ies) and formalities. I/We agree that my/our loan shall be governed by applicable rules in force from time to time.`,
    `6. Payment: No cash/bearer cheque has been collected from me/us upfront towards processing of the loan application. All payments shall be made in favour of ${entityName} only.`,
    `7. I/We will not be entitled to avail of any benefits/discounts/free gifts or any other benefit, which is not documented in the loan agreement.`,
    `8. I/We confirm that I/We have no insolvency proceedings against me/us nor have I/We ever been adjudicated insolvent.`,
    `9. Application fees for my/our application is Rs. ${feesDisplay} (inclusive of taxes). I/We am/are aware that the application fees plus taxes as applicable collected from me/us are non-refundable under any circumstances.`,
  ];

  y += 5.0;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.4);
  doc.setTextColor(...TEXT_DARK);
  for (const clause of clauses) {
    const lines = doc.splitTextToSize(clause, CONTENT_W - 4) as string[];
    doc.text(lines, MARGIN + 2, y);
    y += lines.length * 4.2 + 2.6;
  }

  // Signature Strip (directly follows Declaration — no excess blank space)
  y = Math.min(y + 14, 240);
  doc.setDrawColor(...BORDER_COLOR);
  doc.line(MARGIN, y + 9, MARGIN + 58, y + 9);
  doc.line(MARGIN + 70, y + 9, MARGIN + 122, y + 9);
  doc.line(MARGIN + 134, y + 9, MARGIN + CONTENT_W, y + 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Applicant / Co-Applicant Signature", MARGIN, y + 13.4);
  doc.text(
    `Place: ${val(data.applicantSignaturePlace) || "______________"}`,
    MARGIN + 70,
    y + 13.4
  );
  doc.text(
    `Date: ${val(data.applicantSignatureDate) || "______________"}`,
    MARGIN + 134,
    y + 13.4
  );

  // Tear Here Line (directly below Signature)
  const tearY = Math.min(y + 24, 258);
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(MARGIN, tearY, MARGIN + CONTENT_W, tearY);
  doc.setLineDashPattern([], 0);
  doc.setFillColor(255, 255, 255);
  doc.rect(PAGE_W / 2 - 12, tearY - 2, 24, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("TEAR HERE", PAGE_W / 2, tearY + 0.9, { align: "center" });

  // Bottom Acknowledgement Slip
  const stubY = tearY + 5;
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN, stubY, CONTENT_W, 24);
  doc.setFillColor(...NAVY);
  doc.rect(MARGIN, stubY, 68, 24, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(lenderUpper || "LOAN APPLICATION", MARGIN + 34, stubY + 10.5, {
    align: "center",
    maxWidth: 62,
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.text("ACKNOWLEDGEMENT SLIP", MARGIN + 34, stubY + 16.0, {
    align: "center",
  });

  // Slip details in center
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.0);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Applicant:", MARGIN + 73, stubY + 7.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(val(data.applicantName) || "—", MARGIN + 91, stubY + 7.5, {
    maxWidth: 52,
  });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Amount (Rs.):", MARGIN + 73, stubY + 13.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(val(data.requestedLoanAmount) || "—", MARGIN + 94, stubY + 13.5, {
    maxWidth: 48,
  });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...TEXT_MUTED);
  doc.text("Date:", MARGIN + 73, stubY + 19.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...TEXT_DARK);
  doc.text(val(data.applicationDate) || "—", MARGIN + 83, stubY + 19.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...TEXT_DARK);
  doc.text(applNoText, PAGE_W - MARGIN - 3, stubY + 9.0, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.setTextColor(180, 83, 9);
  doc.text("Loan Application Form", PAGE_W - MARGIN - 3, stubY + 18.0, {
    align: "right",
  });

  drawPageFooter(doc, 3);

  // =========================================================================
  // ADDITIONAL PAGES: CO-APPLICANTS (Personal, Address, Requested Loan)
  // =========================================================================
  const coApplicants = data.coApplicants ?? [];
  coApplicants.forEach((co, index) => {
    doc.addPage();
    let cy = 9;

    // Co-Applicant Page Header
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(versionText, MARGIN, cy + 2);

    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.4);
    doc.rect(MARGIN, cy + 3.5, 96, 7.2);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...NAVY);
    doc.text(
      `CO-APPLICANT ${index + 1} OF ${coApplicants.length}`,
      MARGIN + 48,
      cy + 8.4,
      { align: "center" }
    );

    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.35);
    doc.setFillColor(241, 245, 249);
    doc.rect(PAGE_W - MARGIN - 66, cy + 1.5, 66, 11.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(...NAVY);
    doc.text(
      lenderUpper || "LOAN APPLICATION",
      PAGE_W - MARGIN - 33,
      cy + 7.2,
      { align: "center", maxWidth: 62 }
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text("DSAs NAME", PAGE_W - MARGIN - 33, cy + 11.2, {
      align: "center",
    });

    cy += 15;
    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      62,
      7.0,
      "Appl No",
      data.applNo || "—"
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 62,
      cy,
      CONTENT_W - 62,
      7.0,
      "Relationship with Primary Applicant",
      co.relationshipWithApplicant
    );
    cy += 10.0;

    // PERSONAL DETAILS
    cy = drawSectionBar(
      doc,
      cy,
      `PERSONAL DETAILS — CO-APPLICANT ${index + 1}`,
      `Title:  ${co.title || "Mr. / Ms. / Dr."}`
    );

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.9,
      "Co-Applicant Name",
      [co.title, co.applicantName].filter(Boolean).join(" ")
    );
    cy += 6.9;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W / 2,
      6.9,
      "Father's Name",
      co.fathersName
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + CONTENT_W / 2,
      cy,
      CONTENT_W / 2,
      6.9,
      "Spouse Name",
      co.spouseName
    );
    cy += 6.9;

    drawLabeledFieldCell(doc, MARGIN, cy, 80, 6.9, "Mother's Name", co.mothersName);
    drawLabeledFieldCell(doc, MARGIN + 80, cy, 42, 6.9, "Date of Birth", co.dob);
    drawLabeledFieldCell(
      doc,
      MARGIN + 122,
      cy,
      38,
      6.9,
      "Gender / Marital Status",
      [co.gender, co.maritalStatus].filter(Boolean).join(" / ")
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 160,
      cy,
      30,
      6.9,
      "No. of dependents",
      co.noOfDependents
    );
    cy += 6.9;

    drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      118,
      6.9,
      "Education :",
      ["U G", "Graduate", "P G & above", "Others"],
      co.education
    );
    drawLabeledFieldCell(doc, MARGIN + 118, cy, 72, 6.9, "Mobile", co.mobile);
    cy += 6.9;

    drawLabeledFieldCell(doc, MARGIN, cy, 40, 6.9, "Religion", co.religion);
    drawCheckboxGroupRow(
      doc,
      MARGIN + 40,
      cy,
      92,
      6.9,
      "Category :",
      ["SC", "ST", "OBC", "Others"],
      co.socialCategory
    );
    drawLabeledFieldCell(doc, MARGIN + 132, cy, 58, 6.9, "PAN", co.pan);
    cy += 6.9;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      64,
      6.9,
      "Driving License No.",
      co.drivingLicenseNo
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 64,
      cy,
      31,
      6.9,
      "Exp. Date",
      co.drivingLicenseExp
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 95,
      cy,
      64,
      6.9,
      "Passport No.",
      co.passportNo
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 159,
      cy,
      31,
      6.9,
      "Exp. Date",
      co.passportExp
    );
    cy += 6.9;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      95,
      6.9,
      "(Optional) Aadhaar Card No",
      co.aadhaarNo
    );
    drawLabeledFieldCell(doc, MARGIN + 95, cy, 95, 6.9, "CKYC No.", co.ckycNo);
    cy += 6.9;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      95,
      6.9,
      "Voter ID No.",
      co.voterIdNo
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 95,
      cy,
      95,
      6.9,
      "UPI ID / VPA",
      co.upiId,
      { uppercase: false }
    );
    cy += 6.9;

    drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      68,
      6.9,
      "Differently Abled :",
      ["Yes", "No"],
      co.differentlyAbled
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 68,
      cy,
      78,
      6.9,
      "If yes, Type of Impairment",
      co.impairmentType
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 146,
      cy,
      44,
      6.9,
      "% of Impairment",
      co.impairmentPercentage
    );
    cy += 6.9;

    drawLabeledFieldCell(doc, MARGIN, cy, 85, 6.9, "UDID Number", co.udidNumber);
    drawLabeledFieldCell(doc, MARGIN + 85, cy, 105, 6.9, "Email", co.email, {
      uppercase: false,
    });
    cy += 10.4;

    // ADDRESS DETAILS
    cy = drawSectionBar(
      doc,
      cy,
      `ADDRESS DETAILS — CO-APPLICANT ${index + 1}`
    );
    cy = drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.5,
      "Present Residence :",
      ["Owned", "Parents", "Co. Provided", "Rented"],
      co.presentResidenceType,
      "Monthly Rent (Rs.):",
      co.presentMonthlyRent
    );
    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      10.0,
      "Present Address (Residence)",
      co.presentAddress,
      { multiline: true }
    );
    cy += 10.0;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      100,
      6.8,
      "Landmark",
      co.presentLandmark
    );
    drawLabeledFieldCell(doc, MARGIN + 100, cy, 90, 6.8, "City", co.presentCity);
    cy += 6.8;

    drawLabeledFieldCell(doc, MARGIN, cy, 70, 6.8, "State", co.presentState);
    drawLabeledFieldCell(doc, MARGIN + 70, cy, 36, 6.8, "Pincode", co.presentPincode);
    drawLabeledFieldCell(
      doc,
      MARGIN + 106,
      cy,
      42,
      6.8,
      "STD / Tel.",
      [co.presentStd, co.presentTel].filter(Boolean).join(" - ")
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 148,
      cy,
      42,
      6.8,
      "Years at current (Res / City)",
      [co.yearsAtCurrentResidence, co.yearsInCity].filter(Boolean).join(" / ")
    );
    cy += 6.8;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.8,
      "Business / Employer's Name",
      co.employerName
    );
    cy += 6.8;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      10.0,
      "Office / Business Address",
      co.officeAddress,
      { multiline: true }
    );
    cy += 10.0;

    drawLabeledFieldCell(doc, MARGIN, cy, 65, 6.8, "City", co.officeCity);
    drawLabeledFieldCell(doc, MARGIN + 65, cy, 55, 6.8, "State", co.officeState);
    drawLabeledFieldCell(doc, MARGIN + 120, cy, 25, 6.8, "Pin", co.officePin);
    drawLabeledFieldCell(
      doc,
      MARGIN + 145,
      cy,
      45,
      6.8,
      "STD / Phone / Ext.",
      [co.officeStd, co.officePhone, co.officeExt].filter(Boolean).join(" / ")
    );
    cy += 6.8;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      50,
      6.8,
      "Total yrs in Service/Biz",
      co.totalYearsInService
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 50,
      cy,
      52,
      6.8,
      "Yrs in current job/Biz",
      co.yearsInCurrentJob
    );
    drawCheckboxGroupRow(
      doc,
      MARGIN + 102,
      cy,
      88,
      6.8,
      "Mailing address:",
      ["Residence", "Office"],
      co.preferredMailingAddress
    );
    cy += 6.8;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.8,
      "Official Email ID",
      co.officialEmailId,
      { uppercase: false }
    );
    cy += 6.8;

    const coPermResType = co.permanentSameAsPresent
      ? co.presentResidenceType
      : co.permanentResidenceType;
    const coPermRent = co.permanentSameAsPresent
      ? co.presentMonthlyRent
      : co.permanentMonthlyRent;
    const coPermAddr = co.permanentSameAsPresent
      ? co.presentAddress
      : co.permanentAddress;
    const coPermLandmark = co.permanentSameAsPresent
      ? co.presentLandmark
      : co.permanentLandmark;
    const coPermCity = co.permanentSameAsPresent
      ? co.presentCity
      : co.permanentCity;
    const coPermState = co.permanentSameAsPresent
      ? co.presentState
      : co.permanentState;
    const coPermPin = co.permanentSameAsPresent
      ? co.presentPincode
      : co.permanentPincode;
    const coPermStd = co.permanentSameAsPresent
      ? co.presentStd
      : co.permanentStd;
    const coPermTel = co.permanentSameAsPresent
      ? co.presentTel
      : co.permanentTel;

    cy = drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.2,
      "Permanent address same as residence address:",
      ["Yes"],
      co.permanentSameAsPresent ? "Yes" : ""
    );
    cy = drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      6.5,
      "Permanent Residence :",
      ["Owned", "Parents", "Rented"],
      coPermResType,
      "Monthly Rent (Rs.):",
      coPermRent
    );
    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      10.0,
      "Permanent Address (Residence)",
      coPermAddr,
      { multiline: true }
    );
    cy += 10.0;

    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      105,
      6.8,
      "Permanent Landmark",
      coPermLandmark
    );
    drawLabeledFieldCell(doc, MARGIN + 105, cy, 85, 6.8, "City", coPermCity);
    cy += 6.8;

    drawLabeledFieldCell(doc, MARGIN, cy, 75, 6.8, "State", coPermState);
    drawLabeledFieldCell(doc, MARGIN + 75, cy, 40, 6.8, "Pincode", coPermPin);
    drawLabeledFieldCell(
      doc,
      MARGIN + 115,
      cy,
      30,
      6.8,
      "Permanent STD",
      coPermStd
    );
    drawLabeledFieldCell(doc, MARGIN + 145, cy, 45, 6.8, "Tel.", coPermTel);
    cy += 10.3;

    // REQUESTED LOAN DETAILS
    cy = drawSectionBar(
      doc,
      cy,
      `REQUESTED LOAN DETAILS — CO-APPLICANT ${index + 1}`
    );
    drawLabeledFieldCell(
      doc,
      MARGIN,
      cy,
      115,
      7.6,
      "Loan Amount Rs.",
      co.requestedLoanAmount
    );
    drawLabeledFieldCell(
      doc,
      MARGIN + 115,
      cy,
      75,
      7.6,
      "Tenure (Months)",
      co.requestedTenureMonths
    );
    cy += 7.6;

    cy = drawCheckboxGroupRow(
      doc,
      MARGIN,
      cy,
      CONTENT_W,
      7.6,
      "End Use :",
      [
        "Business",
        "Education",
        "Marriage",
        "Asset Acquisition",
        "Debt Consolidation",
        "Others",
      ],
      co.endUse,
      co.endUse === "Others" ? "Specify:" : undefined,
      co.endUse === "Others" ? co.endUseOtherSpecify : undefined
    );

    // Signature strip
    const sigY = cy + 22;
    doc.setDrawColor(...BORDER_COLOR);
    doc.line(MARGIN, sigY, MARGIN + 62, sigY);
    doc.line(MARGIN + 74, sigY, MARGIN + 126, sigY);
    doc.line(MARGIN + 138, sigY, MARGIN + CONTENT_W, sigY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`Co-Applicant ${index + 1} Signature`, MARGIN, sigY + 3.8);
    doc.text(
      `Place: ${val(data.applicantSignaturePlace) || "______________"}`,
      MARGIN + 74,
      sigY + 3.8
    );
    doc.text(
      `Date: ${val(data.applicantSignatureDate) || "______________"}`,
      MARGIN + 138,
      sigY + 3.8
    );

    drawPageFooter(doc, 4 + index);
  });

  const safeName = (data.applicantName.trim() || data.companyName.trim() || "applicant")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const safeAppl = (data.applNo.trim() || "draft")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  doc.save(`loan-application-report-${safeName}-${safeAppl}.pdf`);
}
