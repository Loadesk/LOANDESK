import {
  BORROWER_CONSTITUTIONS,
  LOAN_PRODUCTS,
} from "../types/loandesk";

export interface MatrixDocumentItem {
  id: string;
  loanProduct: string;
  constitution: string;
  document: string;
  applicableTo: string;
  category: string;
}

const PROPERTY_SECURITY_PRODUCTS = new Set<string>([
  "Home Loan",
  "Loan Against Property (LAP)",
  "Project Finance",
  "Construction Finance",
  "Builder and Real Estate Finance",
]);

const ASSET_FINANCE_PRODUCTS = new Set<string>([
  "Machinery and Equipment Finance",
  "Commercial Vehicle Loan",
]);

const COLLATERAL_SECURITY_PRODUCTS = new Set<string>([
  "Home Loan",
  "Loan Against Property (LAP)",
  "Machinery and Equipment Finance",
  "Commercial Vehicle Loan",
  "Project Finance",
  "Construction Finance",
  "Gold Loan",
  "Loan Against Securities",
  "Corporate Term Loan",
  "Builder and Real Estate Finance",
]);

const BUSINESS_CONSTITUTIONS = new Set<string>([
  "Proprietorship",
  "Partnership",
  "LLP",
  "Private Limited Company",
  "Public Limited Company",
]);

const INDIVIDUAL_CONSTITUTIONS = new Set<string>([
  "Individual - Salaried",
  "Individual - Self-employed",
]);

const DOC_DEFINITIONS = {
  pan: {
    id: "pan",
    document: "PAN",
    applicableTo: "All borrower types",
    category: "KYC / identity",
  },
  ovd: {
    id: "ovd_kyc",
    document: "Officially valid identity & address proof",
    applicableTo: "All borrower types",
    category: "KYC",
  },
  photo: {
    id: "recent_photo_contact",
    document: "Recent photograph and contact details",
    applicableTo: "Individual",
    category: "KYC",
  },
  bank: {
    id: "bank_statements",
    document: "Bank statements for lender-prescribed period",
    applicableTo: "All borrower types",
    category: "Income / banking",
  },
  track: {
    id: "existing_loan_track",
    document: "Existing loan sanction letters and repayment track",
    applicableTo: "All borrower types",
    category: "Obligations",
  },
  itr: {
    id: "itr_computation",
    document: "ITR acknowledgements and computation",
    applicableTo: "Self-employed / business",
    category: "Income",
  },
  auditedFinancials: {
    id: "audited_financials",
    document: "Audited financial statements with schedules",
    applicableTo: "Business entities",
    category: "Financial",
  },
  gstReturns: {
    id: "gst_returns",
    document: "GST returns and reconciliation with books",
    applicableTo: "GST-registered business",
    category: "Financial",
  },
  businessReg: {
    id: "business_registration",
    document: "Business registration / constitution proof",
    applicableTo: "Business entities",
    category: "Entity",
  },
  propertyTitle: {
    id: "property_title_chain",
    document: "Property title chain and ownership documents",
    applicableTo: "Secured property-backed cases",
    category: "Security",
  },
  valuationLegal: {
    id: "valuation_legal_reports",
    document: "Valuation and legal search reports",
    applicableTo: "Secured property-backed cases",
    category: "Security",
  },
  insuranceAssignment: {
    id: "insurance_assignment",
    document: "Insurance / assignment evidence, if required",
    applicableTo: "Secured / asset finance",
    category: "Security",
  },
  proprietorshipProof: {
    id: "proprietorship_proof",
    document: "Udyam / GST / Shop & Establishment / trade licence, as applicable",
    applicableTo: "Proprietorship",
    category: "Entity",
  },
  partnershipDeed: {
    id: "partnership_deed",
    document: "Partnership deed and amendments; firm PAN; partner KYC",
    applicableTo: "Partnership",
    category: "Entity",
  },
  llpAgreement: {
    id: "llp_agreement",
    document:
      "LLP agreement, incorporation certificate, master data and partner authorisations",
    applicableTo: "LLP",
    category: "Entity",
  },
  companyDocs: {
    id: "company_incorporation_docs",
    document:
      "Certificate of incorporation, MOA/AOA, MCA master data, board resolution and authorised signatory KYC",
    applicableTo: "Company",
    category: "Entity",
  },
  approvedPlans: {
    id: "approved_plans_tax",
    document:
      "Approved plans / permissions, tax receipts, encumbrance and property-specific approvals",
    applicableTo: "Property-backed / project",
    category: "Security",
  },
  supplierQuote: {
    id: "supplier_quotation_invoice",
    document:
      "Supplier quotation, proforma invoice, asset details and margin proof",
    applicableTo: "Asset finance",
    category: "Purpose",
  },
} as const;

export function getRequiredDocuments(
  loanProduct: string,
  constitution: string
): MatrixDocumentItem[] {
  const product = loanProduct || LOAN_PRODUCTS[0];
  const entity = constitution || BORROWER_CONSTITUTIONS[0];
  const list: Array<(typeof DOC_DEFINITIONS)[keyof typeof DOC_DEFINITIONS]> = [
    DOC_DEFINITIONS.pan,
    DOC_DEFINITIONS.ovd,
  ];

  if (INDIVIDUAL_CONSTITUTIONS.has(entity)) {
    list.push(DOC_DEFINITIONS.photo);
  }

  list.push(DOC_DEFINITIONS.bank, DOC_DEFINITIONS.track);

  if (BUSINESS_CONSTITUTIONS.has(entity)) {
    list.push(
      DOC_DEFINITIONS.itr,
      DOC_DEFINITIONS.auditedFinancials,
      DOC_DEFINITIONS.gstReturns,
      DOC_DEFINITIONS.businessReg
    );
  }

  if (COLLATERAL_SECURITY_PRODUCTS.has(product)) {
    list.push(
      DOC_DEFINITIONS.propertyTitle,
      DOC_DEFINITIONS.valuationLegal,
      DOC_DEFINITIONS.insuranceAssignment
    );
  }

  if (entity === "Proprietorship") {
    list.push(DOC_DEFINITIONS.proprietorshipProof);
  } else if (entity === "Partnership") {
    list.push(DOC_DEFINITIONS.partnershipDeed);
  } else if (entity === "LLP") {
    list.push(DOC_DEFINITIONS.llpAgreement);
  } else if (
    entity === "Private Limited Company" ||
    entity === "Public Limited Company"
  ) {
    list.push(DOC_DEFINITIONS.companyDocs);
  }

  if (PROPERTY_SECURITY_PRODUCTS.has(product)) {
    list.push(DOC_DEFINITIONS.approvedPlans);
  } else if (ASSET_FINANCE_PRODUCTS.has(product)) {
    list.push(DOC_DEFINITIONS.supplierQuote);
  }

  return list.map((item) => ({
    id: item.id,
    loanProduct: product,
    constitution: entity,
    document: item.document,
    applicableTo: item.applicableTo,
    category: item.category,
  }));
}
