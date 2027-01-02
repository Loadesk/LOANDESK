import { jsPDF } from "jspdf";

export interface OfferPdfColumn {
  lenderName: string;
  status: string;
  badges: string[];
  isTopPick: boolean;
  amount: number;
  rate: number;
  tenureShort: string;
  emi: number;
  ltvLabel: string;
  foirLabel: string;
  feeNote: string;
  totalInterest: number;
  totalRepayment: number;
  highlight: string;
  internalRemarks?: string;
}

export interface OfferComparisonPdfPayload {
  firmName: string;
  brandingSubtitle: string;
  advisorName: string;
  dateText: string;
  applicantName: string;
  loanType: string;
  requestedAmount: number;
  tenureCompact: string;
  locationDisplay: string;
  employmentType: string;
  propertyDisplay: string;
  columns: OfferPdfColumn[];
  recommendation: string;
  docs: string[];
  hideInternalRemarks: boolean;
}

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 10;
const CONTENT_W = PAGE_W - MARGIN * 2; // 190mm

const NAVY: [number, number, number] = [24, 63, 126];
const BLUE_SOFT: [number, number, number] = [238, 244, 255];
const BLUE_ROW: [number, number, number] = [246, 249, 255];
const BLUE_BORDER: [number, number, number] = [199, 219, 252];
const SLATE_50: [number, number, number] = [248, 250, 252];
const SLATE_200: [number, number, number] = [226, 232, 240];
const SLATE_300: [number, number, number] = [203, 213, 225];
const SLATE_500: [number, number, number] = [100, 116, 139];
const SLATE_700: [number, number, number] = [51, 65, 85];
const SLATE_900: [number, number, number] = [15, 23, 42];
const EMERALD: [number, number, number] = [5, 150, 105];
const WHITE: [number, number, number] = [255, 255, 255];
const BLUE_TEXT_LIGHT: [number, number, number] = [219, 234, 254];

/**
 * Standard Helvetica in jsPDF supports WinAnsi/Latin-1 only.
 * Normalize rupee signs, dashes, bullets, and smart quotes so glyphs never break.
 */
function sanitizePdfText(raw: string): string {
  return (raw || "")
    .replace(/\u20B9/g, "Rs. ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7/g, "|")
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

function formatPdfINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "-";
  return `Rs. ${Math.round(amount).toLocaleString("en-IN")}`;
}

function safeFileSlug(raw: string, fallback: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug || fallback;
}

function drawRoundedHeader(
  doc: jsPDF,
  y: number,
  payload: OfferComparisonPdfPayload
): number {
  const headerH = payload.brandingSubtitle ? 20 : 16;
  doc.setFillColor(...NAVY);
  doc.roundedRect(MARGIN, y, CONTENT_W, headerH, 2.2, 2.2, "F");

  const firm = sanitizePdfText(payload.firmName || "Loan Advisory Services").toUpperCase();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.setTextColor(...WHITE);
  doc.text(firm, MARGIN + 5, y + 7.5, { maxWidth: 112 });

  if (payload.brandingSubtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...BLUE_TEXT_LIGHT);
    doc.text(sanitizePdfText(payload.brandingSubtitle), MARGIN + 5, y + 13.5, {
      maxWidth: 115,
    });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...WHITE);
  doc.text("LOAN OFFER COMPARISON SHEET", PAGE_W - MARGIN - 5, y + 7.5, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...BLUE_TEXT_LIGHT);
  doc.text(sanitizePdfText(payload.dateText), PAGE_W - MARGIN - 5, y + 13.5, {
    align: "right",
  });

  return y + headerH + 4;
}

function drawCustomerSummary(
  doc: jsPDF,
  y: number,
  payload: OfferComparisonPdfPayload
): number {
  const barH = 6.5;
  const rowH = 11.5;
  const totalH = barH + rowH * 2;
  const colW = CONTENT_W / 4;

  doc.setFillColor(...BLUE_SOFT);
  doc.setDrawColor(...SLATE_300);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN, y, CONTENT_W, barH, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text("Customer Summary", MARGIN + 3.5, y + 4.4);

  const cells: Array<{ label: string; value: string }> = [
    { label: "APPLICANT", value: payload.applicantName || "Valued Client" },
    { label: "LOAN PRODUCT", value: payload.loanType },
    {
      label: "REQUESTED AMOUNT",
      value:
        payload.requestedAmount > 0
          ? formatPdfINR(payload.requestedAmount)
          : "-",
    },
    { label: "TENURE", value: payload.tenureCompact },
    { label: "CITY / LOCATION", value: payload.locationDisplay || "-" },
    { label: "PROFILE", value: payload.employmentType },
    { label: "PROPERTY SECURITY", value: payload.propertyDisplay || "-" },
    {
      label: "PREPARED BY",
      value: payload.advisorName || payload.firmName || "Advisor",
    },
  ];

  const gridY = y + barH;
  doc.setFillColor(...WHITE);
  doc.rect(MARGIN, gridY, CONTENT_W, rowH * 2, "FD");

  // Internal borders
  doc.setDrawColor(...SLATE_200);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, gridY + rowH, MARGIN + CONTENT_W, gridY + rowH);
  for (let c = 1; c < 4; c++) {
    const cx = MARGIN + colW * c;
    doc.line(cx, gridY, cx, gridY + rowH * 2);
  }

  cells.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    const cx = MARGIN + c * colW + 3;
    const cy = gridY + r * rowH;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.setTextColor(...SLATE_500);
    doc.text(cell.label, cx, cy + 4);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...SLATE_900);
    const lines = doc.splitTextToSize(sanitizePdfText(cell.value), colW - 6) as string[];
    doc.text(lines[0] || "-", cx, cy + 8.6);
  });

  // Outer crisp border
  doc.setDrawColor(...SLATE_300);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN, y, CONTENT_W, totalH, "S");

  return y + totalH + 4.5;
}

function drawComparisonTable(
  doc: jsPDF,
  y: number,
  payload: OfferComparisonPdfPayload
): number {
  const cols = payload.columns;
  const labelW = cols.length >= 4 ? 42 : 48;
  const dataW = (CONTENT_W - labelW) / Math.max(1, cols.length);

  // Header row height (accommodates lender name + optional badge pill)
  const hasBadges = cols.some((c) => c.badges.length > 0);
  const nameLinesByCol = cols.map(
    (c) =>
      doc.splitTextToSize(sanitizePdfText(c.lenderName), dataW - 4) as string[]
  );
  const maxNameLines = Math.max(1, ...nameLinesByCol.map((l) => l.length));
  const headerH = Math.max(13, maxNameLines * 4 + (hasBadges ? 8 : 5));

  // Label header cell
  doc.setFillColor(...SLATE_50);
  doc.setDrawColor(...SLATE_300);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN, y, labelW, headerH, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...SLATE_700);
  doc.text("Comparison Criteria", MARGIN + 3, y + headerH - 3.5);

  // Bank header cells
  cols.forEach((col, i) => {
    const x = MARGIN + labelW + i * dataW;
    doc.setFillColor(...(col.isTopPick ? BLUE_SOFT : SLATE_50));
    doc.setDrawColor(...SLATE_300);
    doc.rect(x, y, dataW, headerH, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(...SLATE_900);
    const lines = nameLinesByCol[i].slice(0, 2);
    const nameTop = y + 4.8;
    lines.forEach((ln, li) => {
      doc.text(ln, x + dataW / 2, nameTop + li * 3.8, { align: "center" });
    });

    if (col.badges.length > 0) {
      const badgeText = sanitizePdfText(col.badges[0]);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.8);
      const pillW = Math.min(dataW - 4, doc.getTextWidth(badgeText) + 5);
      const pillH = 4;
      const pillX = x + (dataW - pillW) / 2;
      const pillY = y + headerH - 5.6;
      const isBestRateOrEmi =
        badgeText.includes("ROI") || badgeText.includes("EMI");
      doc.setFillColor(...(isBestRateOrEmi ? EMERALD : NAVY));
      doc.roundedRect(pillX, pillY, pillW, pillH, 1.8, 1.8, "F");
      doc.setTextColor(...WHITE);
      doc.text(badgeText, x + dataW / 2, pillY + 2.8, { align: "center" });
    }
  });

  let currY = y + headerH;

  interface TableRowSpec {
    label: string;
    values: string[];
    bold?: boolean;
    accentColor?: [number, number, number];
    minHeight?: number;
    fontSize?: number;
  }

  const rows: TableRowSpec[] = [
    {
      label: "Match Status",
      values: cols.map((c) => c.status),
      bold: true,
      fontSize: 7.4,
    },
    {
      label: "Max Eligible / Offered",
      values: cols.map((c) => (c.amount > 0 ? formatPdfINR(c.amount) : "To verify")),
      bold: true,
    },
    {
      label: "Indicative ROI (p.a.)",
      values: cols.map((c) => (c.rate > 0 ? `${c.rate}%` : "To verify")),
      bold: true,
      accentColor: NAVY,
    },
    {
      label: "Estimated Monthly EMI",
      values: cols.map((c) => (c.emi > 0 ? `${formatPdfINR(c.emi)}/mo` : "-")),
      bold: true,
    },
    {
      label: "Tenure Considered",
      values: cols.map((c) => sanitizePdfText(c.tenureShort)),
    },
    {
      label: "Max LTV / FOIR",
      values: cols.map((c) => sanitizePdfText(`${c.ltvLabel} / ${c.foirLabel}`)),
    },
    {
      label: "Processing Fee",
      values: cols.map((c) => sanitizePdfText(c.feeNote || "As per bank norms")),
    },
    {
      label: "Total Interest Payable",
      values: cols.map((c) =>
        c.totalInterest > 0 ? formatPdfINR(c.totalInterest) : "-"
      ),
    },
    {
      label: "Total Repayment",
      values: cols.map((c) =>
        c.totalRepayment > 0 ? formatPdfINR(c.totalRepayment) : "-"
      ),
      bold: true,
    },
    {
      label: "Key Highlights",
      values: cols.map((c) => {
        const base = sanitizePdfText(c.highlight || "");
        if (!payload.hideInternalRemarks && c.internalRemarks) {
          const rem = sanitizePdfText(c.internalRemarks);
          return base ? `${base}\n${rem}` : rem;
        }
        return base || "-";
      }),
      minHeight: 11,
      fontSize: 6.9,
    },
  ];

  for (const row of rows) {
    const fSize = row.fontSize || 7.6;
    doc.setFont("helvetica", row.bold ? "bold" : "normal");
    doc.setFontSize(fSize);

    const wrappedPerCol = row.values.map((val) => {
      const paragraphs = val.split("\n");
      const out: string[] = [];
      for (const p of paragraphs) {
        const split = doc.splitTextToSize(p, dataW - 4.5) as string[];
        out.push(...split);
      }
      return out.slice(0, 5);
    });
    const maxLines = Math.max(1, ...wrappedPerCol.map((l) => l.length));
    const lineStep = fSize <= 7 ? 3.2 : 3.6;
    const rowH = Math.max(row.minHeight || 7.6, maxLines * lineStep + 3.8);

    // Label cell
    doc.setFillColor(...SLATE_50);
    doc.setDrawColor(...SLATE_300);
    doc.setLineWidth(0.22);
    doc.rect(MARGIN, currY, labelW, rowH, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...SLATE_700);
    doc.text(row.label, MARGIN + 3, currY + 4.9, { maxWidth: labelW - 5 });

    // Data cells
    cols.forEach((col, i) => {
      const x = MARGIN + labelW + i * dataW;
      doc.setFillColor(...(col.isTopPick ? BLUE_ROW : WHITE));
      doc.setDrawColor(...SLATE_300);
      doc.rect(x, currY, dataW, rowH, "FD");

      doc.setFont("helvetica", row.bold ? "bold" : "normal");
      doc.setFontSize(fSize);
      doc.setTextColor(...(row.accentColor || SLATE_900));

      const lines = wrappedPerCol[i];
      const blockH = lines.length * lineStep;
      const startY = currY + (rowH - blockH) / 2 + lineStep * 0.78;
      lines.forEach((ln, li) => {
        doc.text(ln, x + dataW / 2, startY + li * lineStep, { align: "center" });
      });
    });

    currY += rowH;
  }

  return currY + 4.5;
}

function drawRecommendation(
  doc: jsPDF,
  y: number,
  recommendation: string
): number {
  const clean = sanitizePdfText(recommendation);
  if (!clean) return y;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.7);
  const lines = doc.splitTextToSize(clean, CONTENT_W - 8) as string[];
  const boxH = Math.max(12.5, 8.2 + lines.length * 3.6);

  doc.setFillColor(...BLUE_SOFT);
  doc.setDrawColor(...BLUE_BORDER);
  doc.setLineWidth(0.28);
  doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("ADVISOR RECOMMENDATION", MARGIN + 4, y + 4.8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.7);
  doc.setTextColor(...SLATE_900);
  lines.forEach((ln, i) => {
    doc.text(ln, MARGIN + 4, y + 9 + i * 3.6);
  });

  return y + boxH + 4.5;
}

function drawDocumentsChecklist(
  doc: jsPDF,
  y: number,
  loanType: string,
  docs: string[]
): number {
  const cleanDocs = docs.map(sanitizePdfText).filter(Boolean).slice(0, 8);
  if (cleanDocs.length === 0) return y;

  const barH = 6.5;
  const colW = CONTENT_W / 2;
  const rowsCount = Math.ceil(cleanDocs.length / 2);

  // Measure wrapped heights per row
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  const rowHeights: number[] = [];
  const wrappedDocs = cleanDocs.map(
    (d) => doc.splitTextToSize(d, colW - 10) as string[]
  );
  for (let r = 0; r < rowsCount; r++) {
    const leftLines = wrappedDocs[r * 2]?.length || 1;
    const rightLines = wrappedDocs[r * 2 + 1]?.length || 1;
    rowHeights.push(Math.max(leftLines, rightLines) * 3.2 + 2.6);
  }
  const bodyH = rowHeights.reduce((a, b) => a + b, 0) + 4;

  // Keep cleanly on same page; if overflowing near bottom, start a second page
  if (y + barH + bodyH + 16 > PAGE_H - MARGIN) {
    doc.addPage();
    y = MARGIN + 2;
  }

  doc.setFillColor(...SLATE_50);
  doc.setDrawColor(...SLATE_300);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN, y, CONTENT_W, barH, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...SLATE_900);
  doc.text(
    sanitizePdfText(`Documents Required (${loanType})`),
    MARGIN + 3.5,
    y + 4.4
  );

  doc.setFillColor(...WHITE);
  doc.rect(MARGIN, y + barH, CONTENT_W, bodyH, "FD");

  let currY = y + barH + 3.2;
  for (let r = 0; r < rowsCount; r++) {
    for (let c = 0; c < 2; c++) {
      const idx = r * 2 + c;
      if (idx >= cleanDocs.length) continue;
      const x = MARGIN + c * colW + 4;
      const lines = wrappedDocs[idx];

      // Small emerald checkmark bullet dot
      doc.setFillColor(...EMERALD);
      doc.circle(x + 1.1, currY + 1.6, 1.0, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(...SLATE_900);
      lines.forEach((ln, li) => {
        doc.text(ln, x + 3.8, currY + 2.4 + li * 3.2);
      });
    }
    currY += rowHeights[r];
  }

  return y + barH + bodyH + 4;
}

function drawFooter(doc: jsPDF) {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const lineY = PAGE_H - 14;
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, lineY, PAGE_W - MARGIN, lineY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.setTextColor(...SLATE_500);
    doc.text("Disclaimer:", MARGIN, lineY + 4);

    doc.setFont("helvetica", "normal");
    doc.text(
      "Indicative comparison based on profile provided. Final sanction, ROI, and loan amount are subject to bank credit, legal, and technical appraisal.",
      MARGIN + 13.5,
      lineY + 4,
      { maxWidth: CONTENT_W - 34 }
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN, lineY + 4, {
      align: "right",
    });
  }
}

export function generateOfferComparisonPdf(
  payload: OfferComparisonPdfPayload
): string {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  let y = MARGIN;
  y = drawRoundedHeader(doc, y, payload);
  y = drawCustomerSummary(doc, y, payload);
  y = drawComparisonTable(doc, y, payload);
  y = drawRecommendation(doc, y, payload.recommendation);
  drawDocumentsChecklist(doc, y, payload.loanType, payload.docs);
  drawFooter(doc);

  const clientSlug = safeFileSlug(payload.applicantName, "client");
  const productSlug = safeFileSlug(payload.loanType, "loan-offer");
  const filename = `loan-offer-${productSlug}-${clientSlug}.pdf`;
  doc.save(filename);
  return filename;
}
