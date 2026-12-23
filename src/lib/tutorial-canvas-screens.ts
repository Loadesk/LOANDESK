import type { TutorialLanguage, TutorialScene, TutorialVisualKey } from "./tutorial-scenes";

export const VIDEO_WIDTH = 1280;
export const VIDEO_HEIGHT = 720;

const FONT_SANS = '"Plus Jakarta Sans", "Public Sans", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const COLORS = {
  brandDark: "#102849",
  brandMid: "#183661",
  brandBlue: "#20519a",
  brandLight: "#edf3ff",
  brandBorder: "#c7dbff",
  canvasBg: "#f3f6fb",
  white: "#ffffff",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#0f172a",
  textMid: "#334155",
  textMuted: "#64748b",
  textLight: "#94a3b8",
  greenBg: "#ecfdf5",
  greenBorder: "#a7f3d0",
  greenText: "#047857",
  amberBg: "#fffbeb",
  amberBorder: "#fde68a",
  amberText: "#b45309",
  redBg: "#fef2f2",
  redBorder: "#fecaca",
  redText: "#b91c1c",
  indigoBg: "#eef2ff",
  indigoText: "#3730a3",
  emeraldAccent: "#10b981",
};

interface SidebarItem {
  label: string;
  key: TutorialVisualKey | "owner";
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { label: "Dashboard", key: "dashboard" },
  { label: "Customer & Application", key: "applications" },
  { label: "Lender Matching", key: "matching" },
  { label: "EMI Calculation", key: "emi" },
  { label: "Eligibility & Ratios", key: "eligibility" },
  { label: "Document Checklist", key: "checklist" },
  { label: "Cashflow & Payout", key: "appraisal" },
  { label: "Workflow Tracker", key: "workflow" },
  { label: "Loan Report", key: "report" },
  { label: "Lender Master", key: "lenders" },
  { label: "Subscription & Billing", key: "pricing" },
  { label: "Data & Export", key: "data" },
];

// --- Primitive drawing helpers ---

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function card(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill = COLORS.white,
  border = COLORS.border,
  r = 8
) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  opts: {
    size?: number;
    weight?: number;
    color?: string;
    mono?: boolean;
    align?: CanvasTextAlign;
    maxW?: number;
  } = {}
) {
  const {
    size = 11,
    weight = 500,
    color = COLORS.text,
    mono = false,
    align = "left",
    maxW,
  } = opts;
  ctx.font = `${weight} ${size}px ${mono ? FONT_MONO : FONT_SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  if (maxW && maxW > 0) {
    ctx.fillText(str, x, y, maxW);
  } else {
    ctx.fillText(str, x, y);
  }
  ctx.textAlign = "left";
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  str: string,
  maxWidth: number
): string[] {
  const words = str.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function button(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  variant: "primary" | "soft" | "outline" | "emerald" = "primary"
) {
  const styles = {
    primary: { bg: COLORS.brandBlue, fg: "#ffffff", bd: COLORS.brandBlue },
    soft: { bg: COLORS.brandLight, fg: COLORS.brandBlue, bd: COLORS.brandBorder },
    outline: { bg: "#ffffff", fg: COLORS.textMid, bd: COLORS.borderStrong },
    emerald: { bg: "#059669", fg: "#ffffff", bd: "#059669" },
  }[variant];
  card(ctx, x, y, w, h, styles.bg, styles.bd, 6);
  text(ctx, label, x + w / 2, y + h / 2 + 4, {
    size: 10,
    weight: 600,
    color: styles.fg,
    align: "center",
    maxW: w - 10,
  });
}

function badge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  tone: "green" | "blue" | "amber" | "red" | "slate" | "indigo"
) {
  const map = {
    green: { bg: COLORS.greenBg, fg: COLORS.greenText, bd: COLORS.greenBorder },
    blue: { bg: COLORS.brandLight, fg: COLORS.brandBlue, bd: COLORS.brandBorder },
    amber: { bg: COLORS.amberBg, fg: COLORS.amberText, bd: COLORS.amberBorder },
    red: { bg: COLORS.redBg, fg: COLORS.redText, bd: COLORS.redBorder },
    slate: { bg: "#f1f5f9", fg: "#475569", bd: "#e2e8f0" },
    indigo: { bg: COLORS.indigoBg, fg: COLORS.indigoText, bd: "#c7d2fe" },
  }[tone];
  ctx.font = `600 9.5px ${FONT_SANS}`;
  const tw = Math.min(130, ctx.measureText(label).width + 14);
  card(ctx, x, y, tw, 18, map.bg, map.bd, 4);
  text(ctx, label, x + tw / 2, y + 12.5, {
    size: 9,
    weight: 600,
    color: map.fg,
    align: "center",
    maxW: tw - 6,
  });
  return tw;
}

function field(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  label: string,
  value: string,
  opts: { isSelect?: boolean; mono?: boolean; highlight?: boolean; h?: number } = {}
) {
  const { isSelect = false, mono = false, highlight = false, h = 25 } = opts;
  text(ctx, label, x, y + 9, { size: 9.2, weight: 600, color: "#475569", maxW: w });
  card(
    ctx,
    x,
    y + 13,
    w,
    h,
    highlight ? "#f0f7ff" : "#ffffff",
    highlight ? "#20519a" : COLORS.borderStrong,
    5
  );
  if (highlight) {
    ctx.strokeStyle = "rgba(32, 81, 154, 0.25)";
    ctx.lineWidth = 3;
    rrect(ctx, x - 1, y + 12, w + 2, h + 2, 6);
    ctx.stroke();
  }
  text(ctx, value, x + 8, y + 13 + h / 2 + 3.5, {
    size: 9.8,
    weight: 500,
    color: value.startsWith("Select") || value.startsWith("Search") ? COLORS.textLight : COLORS.text,
    mono,
    maxW: isSelect ? w - 24 : w - 14,
  });
  if (isSelect) {
    text(ctx, "▾", x + w - 13, y + 13 + h / 2 + 3, {
      size: 10,
      color: COLORS.textMuted,
      align: "center",
    });
  }
}

function kpiBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  sub?: string,
  valueColor = COLORS.text,
  accentBg = COLORS.white
) {
  card(ctx, x, y, w, h, accentBg, COLORS.border, 8);
  text(ctx, label, x + 14, y + 20, { size: 9.5, weight: 500, color: COLORS.textMuted, maxW: w - 24 });
  text(ctx, value, x + 14, y + (sub ? 44 : 47), {
    size: 19,
    weight: 700,
    color: valueColor,
    mono: true,
    maxW: w - 24,
  });
  if (sub) {
    text(ctx, sub, x + 14, y + h - 10, { size: 8.8, weight: 500, color: COLORS.textLight, maxW: w - 24 });
  }
}

function drawTable(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  cols: Array<{ label: string; width: number; align?: CanvasTextAlign; mono?: boolean }>,
  rows: Array<
    Array<
      | string
      | { text: string; tone: "green" | "blue" | "amber" | "red" | "slate" | "indigo" }
    >
  >,
  opts: { headerH?: number; rowH?: number; highlightRow?: number } = {}
) {
  const headerH = opts.headerH ?? 26;
  const rowH = opts.rowH ?? 30;
  const totalH = headerH + rows.length * rowH;

  card(ctx, x, y, w, totalH, COLORS.white, COLORS.border, 7);

  // Header band
  ctx.save();
  rrect(ctx, x, y, w, totalH, 7);
  ctx.clip();
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(x, y, w, headerH);
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(x, y + headerH - 1, w, 1);

  let cx = x;
  for (const col of cols) {
    const colW = col.width * w;
    const tx =
      col.align === "right" ? cx + colW - 10 : col.align === "center" ? cx + colW / 2 : cx + 10;
    text(ctx, col.label, tx, y + headerH / 2 + 3.5, {
      size: 9.2,
      weight: 700,
      color: "#475569",
      align: col.align ?? "left",
      maxW: colW - 14,
    });
    cx += colW;
  }

  rows.forEach((row, rIdx) => {
    const ry = y + headerH + rIdx * rowH;
    if (opts.highlightRow === rIdx) {
      ctx.fillStyle = "#eef5ff";
      ctx.fillRect(x, ry, w, rowH);
    } else if (rIdx % 2 === 1) {
      ctx.fillStyle = "#fafcff";
      ctx.fillRect(x, ry, w, rowH);
    }
    if (rIdx < rows.length - 1) {
      ctx.fillStyle = "#edf2f7";
      ctx.fillRect(x, ry + rowH - 1, w, 1);
    }
    let rx = x;
    cols.forEach((col, cIdx) => {
      const colW = col.width * w;
      const cell = row[cIdx];
      if (typeof cell === "string") {
        const tx =
          col.align === "right"
            ? rx + colW - 10
            : col.align === "center"
              ? rx + colW / 2
              : rx + 10;
        text(ctx, cell, tx, ry + rowH / 2 + 3.5, {
          size: 9.5,
          weight: cIdx === 0 ? 600 : 500,
          color: cIdx === 0 ? COLORS.text : COLORS.textMid,
          mono: col.mono,
          align: col.align ?? "left",
          maxW: colW - 14,
        });
      } else if (cell) {
        badge(ctx, rx + 8, ry + (rowH - 18) / 2, cell.text, cell.tone);
      }
      rx += colW;
    });
  });

  ctx.restore();
  return totalH;
}

function sectionHeader(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  title: string,
  subtitle: string,
  actions?: Array<{ label: string; variant?: "primary" | "soft" | "outline" | "emerald"; w?: number }>
) {
  text(ctx, title, x, y + 18, { size: 18, weight: 700, color: COLORS.text, maxW: w - 260 });
  text(ctx, subtitle, x, y + 34, { size: 10.5, weight: 400, color: COLORS.textMuted, maxW: w - 260 });
  if (actions?.length) {
    let ax = x + w;
    for (let i = actions.length - 1; i >= 0; i--) {
      const act = actions[i];
      const bw = act.w ?? Math.max(92, act.label.length * 6.5 + 22);
      ax -= bw;
      button(ctx, ax, y + 6, bw, 28, act.label, act.variant ?? "soft");
      ax -= 8;
    }
  }
}

function spotlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.9
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  rrect(ctx, x, y, w, h, 9);
  ctx.strokeStyle = "#20519a";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
}

// --- Full-screen content renderers (area: mx=212, my=62, mw=1044, mh=560) ---

function drawHookOverview(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  // Hero Executive Banner mimicking LoanDesk workspace home
  const grad = ctx.createLinearGradient(x, y, x + w, y + 132);
  grad.addColorStop(0, "#102849");
  grad.addColorStop(0.6, "#183661");
  grad.addColorStop(1, "#20519a");
  card(ctx, x, y, w, 132, "", "", 10);
  ctx.save();
  rrect(ctx, x, y, w, 132, 10);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, 132);
  text(ctx, "LOAN DESK  ·  COMPLETE DSA & LOAN CONSULTANT WORKSPACE", x + 26, y + 32, {
    size: 10,
    weight: 700,
    color: "#93c5fd",
  });
  text(ctx, "From First Borrower Enquiry to Final Disbursal & Payout", x + 26, y + 66, {
    size: 24,
    weight: 800,
    color: "#ffffff",
    maxW: w - 310,
  });
  text(ctx, "12 integrated modules replacing Excel sheets, scattered WhatsApp files & wrong bank logins.", x + 26, y + 92, {
    size: 11.5,
    weight: 400,
    color: "#dbeafe",
    maxW: w - 310,
  });
  badge(ctx, x + 26, y + 102, "7-Day Free Trial", "green");
  badge(ctx, x + 132, y + 102, "Rs. 999 / month", "blue");
  badge(ctx, x + 240, y + 102, "Rs. 9,999 / year (Save Rs. 1,989)", "amber");
  // Right quick stat column
  card(ctx, x + w - 250, y + 18, 224, 96, "rgba(255,255,255,0.12)", "rgba(255,255,255,0.22)", 8);
  text(ctx, "LIVE WORKSPACE SNAPSHOT", x + w - 234, y + 38, { size: 8.8, weight: 700, color: "#bfdbfe" });
  text(ctx, "24 Active", x + w - 234, y + 66, { size: 19, weight: 800, color: "#ffffff", mono: true });
  text(ctx, "Rs. 4.82 Cr Requested  |  Rs. 2.15 Cr Sanctioned", x + w - 234, y + 86, {
    size: 8.8,
    color: "#dbeafe",
    maxW: 194,
  });
  text(ctx, "12 Modules · Cloud Sync · PDF Export", x + w - 234, y + 102, {
    size: 8.8,
    color: "#6ee7b7",
  });
  ctx.restore();

  // 4x3 Grid of all 12 real Loan Desk modules
  text(ctx, "All 12 Working Sections Inside Loan Desk", x, y + 158, {
    size: 13,
    weight: 700,
    color: COLORS.text,
  });
  text(ctx, "Every module shares your private cloud workspace & instant lender criteria.", x + 310, y + 158, {
    size: 10,
    color: COLORS.textMuted,
  });

  const modules = [
    ["01. Dashboard", "Live KPIs, applied amount & recent files table"],
    ["02. Customer & Application", "PAN, constitution, CIBIL, income & CRM"],
    ["03. Lender Matching", "Rank Eligible banks by FOIR, LTV & CIBIL"],
    ["04. EMI Calculation", "Monthly EMI, interest split & schedule"],
    ["05. Eligibility & Ratios", "FOIR, BT, Prepayment, APR & ITR back-work"],
    ["06. Document Checklist", "Product-wise KYC, income & property docs"],
    ["07. Cashflow & Payout", "Commission inflows, sub-DSA splits & profit"],
    ["08. Workflow Tracker", "7-stage pipeline from Lead to Disbursed"],
    ["09. Loan Report PDF", "DSAs Name header, Co-Applicant tabs & PDF"],
    ["10. Lender Master", "Searchable bank & NBFC policy directory"],
    ["11. Subscription & Billing", "7-day trial, Monthly/Yearly & UPI renewal"],
    ["12. Data & Export", "1-click JSON backup & restore anytime"],
  ];

  const cols = 4;
  const gap = 12;
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = 76;
  const activeIdx = Math.floor((t * 1.4) % modules.length);

  modules.forEach((mod, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const mx = x + col * (cw + gap);
    const my = y + 172 + row * (ch + gap);
    const isHi = i === activeIdx;
    card(ctx, mx, my, cw, ch, isHi ? "#edf4ff" : COLORS.white, isHi ? COLORS.brandBlue : COLORS.border, 8);
    text(ctx, mod[0], mx + 12, my + 24, {
      size: 11,
      weight: 700,
      color: isHi ? COLORS.brandBlue : COLORS.text,
      maxW: cw - 24,
    });
    ctx.font = `400 9.5px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.textMuted;
    const lines = wrapText(ctx, mod[1], cw - 24).slice(0, 2);
    lines.forEach((ln, li) => {
      ctx.fillText(ln, mx + 12, my + 44 + li * 14);
    });
  });

  // Bottom quick comparison strip
  const sy = Math.min(y + h - 98, y + 442);
  card(ctx, x, sy, w, 92, COLORS.white, COLORS.border, 8);
  text(ctx, "Before Loan Desk", x + 18, sy + 24, { size: 10.5, weight: 700, color: COLORS.redText });
  text(ctx, "x  Scattered Excel files & WhatsApp PDFs   |   x  Wrong bank logins hurting CIBIL   |   x  Missed payout follow-ups", x + 18, sy + 44, {
    size: 10,
    color: COLORS.textMid,
    maxW: w - 36,
  });
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(x + 18, sy + 54, w - 36, 1);
  text(ctx, "With Loan Desk", x + 18, sy + 72, { size: 10.5, weight: 700, color: COLORS.greenText });
  text(ctx, "OK  One cloud CRM per advisor   |   OK  Pre-login lender matching   |   OK  Compact PDF reports & WhatsApp sharing", x + 18, sy + 85, {
    size: 10,
    color: COLORS.text,
    maxW: w - 36,
  });
}

function drawDashboardScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Management Dashboard", "A quick view of applications and indicative loan metrics.", [
    { label: "Print dashboard", variant: "soft", w: 122 },
  ]);

  const kGap = 14;
  const kw = (w - kGap * 3) / 4;
  const ky = y + 50;
  kpiBox(ctx, x, ky, kw, 76, "Total applications", "24", "Active + Closed files", COLORS.text);
  kpiBox(ctx, x + (kw + kGap), ky, kw, 76, "In process", "11", "Lead, Intake, Docs, Logged In", COLORS.brandBlue);
  kpiBox(ctx, x + (kw + kGap) * 2, ky, kw, 76, "Sanctioned (entered status)", "9", "Sanctioned & Disbursed", COLORS.greenText);
  kpiBox(ctx, x + (kw + kGap) * 3, ky, kw, 76, "Applied amount", "Rs. 4,82,00,000", "Total pipeline requested", COLORS.text);

  // Recent applications table
  const ty = ky + 94;
  card(ctx, x, ty, w, 304, COLORS.white, COLORS.border, 8);
  text(ctx, "Recent applications", x + 18, ty + 26, { size: 13.5, weight: 700, color: COLORS.text });
  text(ctx, "Showing latest 7 of 24 borrower records", x + w - 18, ty + 26, {
    size: 9.5,
    color: COLORS.textMuted,
    align: "right",
  });

  drawTable(
    ctx,
    x + 16,
    ty + 40,
    w - 32,
    [
      { label: "Applicant", width: 0.30 },
      { label: "Product", width: 0.34 },
      { label: "Amount", width: 0.19, align: "right", mono: true },
      { label: "Status", width: 0.17 },
    ],
    [
      ["Patel Engineering Works", "Loan Against Property · HDFC Bank", "Rs. 75,00,000", { text: "Sanctioned", tone: "green" }],
      ["Rakesh M. Shah", "Home Loan · ICICI Bank", "Rs. 42,00,000", { text: "Logged In", tone: "blue" }],
      ["Shreeji Traders Pvt Ltd", "Business Loan · Bajaj Finserv", "Rs. 18,50,000", { text: "Docs Pending", tone: "amber" }],
      ["Meera & Harsh Desai", "Home Loan · SBI", "Rs. 64,00,000", { text: "Disbursed", tone: "green" }],
      ["Kiran Auto Components", "Machinery Loan · Axis Bank", "Rs. 35,00,000", { text: "Intake", tone: "indigo" }],
      ["Nilesh J. Parmar", "Personal Loan · Kotak Mahindra", "Rs. 8,00,000", { text: "Lead", tone: "slate" }],
      ["Aarav Infra LLP", "LAP · HDB Financial Services", "Rs. 1,10,00,000", { text: "Sanctioned", tone: "green" }],
    ],
    { rowH: 31, highlightRow: Math.floor(t * 0.6) % 7 }
  );

  // Pipeline summary strip below table
  const py = ty + 320;
  card(ctx, x, py, w, 92, COLORS.white, COLORS.border, 8);
  text(ctx, "Live Stage Breakdown", x + 18, py + 22, { size: 11, weight: 700, color: COLORS.text });
  const bars = [
    { label: "Logged In", count: "6 files", pct: 0.72, color: COLORS.brandBlue },
    { label: "Sanctioned", count: "5 files", pct: 0.54, color: "#059669" },
    { label: "Docs Pending", count: "4 files", pct: 0.38, color: "#d97706" },
    { label: "Disbursed", count: "4 files", pct: 0.42, color: "#047857" },
  ];
  const bw = (w - 36 - 42) / 4;
  bars.forEach((b, i) => {
    const bx = x + 18 + i * (bw + 14);
    text(ctx, b.label, bx, py + 44, { size: 9.5, weight: 600, color: COLORS.textMid });
    text(ctx, b.count, bx + bw, py + 44, { size: 9.5, weight: 600, color: COLORS.textMuted, mono: true, align: "right" });
    rrect(ctx, bx, py + 52, bw, 8, 4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    rrect(ctx, bx, py + 52, Math.max(12, bw * b.pct * Math.min(1, 0.35 + t * 0.4)), 8, 4);
    ctx.fillStyle = b.color;
    ctx.fill();
  });
  text(ctx, "Tip: Click any row in Customer & Application to edit details or share EMI summary on WhatsApp.", x + 18, py + 80, {
    size: 9.2,
    color: COLORS.textMuted,
  });

  // Animated spotlight cycling KPIs -> Table
  if (t < 3.5) spotlight(ctx, x - 3, ky - 3, w + 6, 82, 0.85);
  else if (t < 8) spotlight(ctx, x - 3, ty - 3, w + 6, 310, 0.8);
}

function drawApplicationsScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Customer & Application", "Create and manage borrower applications securely in your private CRM.", [
    { label: "+ New Application", variant: "primary", w: 126 },
  ]);

  // Complete Application Entry Form matching ApplicationsScreen.tsx
  const fy = y + 48;
  card(ctx, x, fy, w, 250, COLORS.white, COLORS.border, 8);
  text(ctx, "Borrower & Loan Details Form", x + 16, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  text(ctx, "Fields marked * are required · Auto-saved to your private cloud account", x + 220, fy + 22, {
    size: 9.2,
    color: COLORS.textMuted,
  });

  const pad = 16;
  const g = 12;
  const c4 = (w - pad * 2 - g * 3) / 4;
  // Row 1
  field(ctx, x + pad, fy + 34, c4, "Applicant / Entity name *", "PATEL ENGINEERING WORKS", { highlight: t < 3 });
  field(ctx, x + pad + (c4 + g), fy + 34, c4, "Mobile number", "9825012345", { mono: true });
  field(ctx, x + pad + (c4 + g) * 2, fy + 34, c4, "PAN (masked or full)", "AABCP4567K", { mono: true });
  field(ctx, x + pad + (c4 + g) * 3, fy + 34, c4, "Application date", "2026-12-22", { mono: true });

  // Row 2
  field(ctx, x + pad, fy + 80, c4, "Loan product", "Loan Against Property", { isSelect: true });
  field(ctx, x + pad + (c4 + g), fy + 80, c4, "Borrower constitution", "Partnership / LLP", { isSelect: true });
  field(ctx, x + pad + (c4 + g) * 2, fy + 80, c4, "Preferred Lender", "HDFC Bank", { isSelect: true });
  field(ctx, x + pad + (c4 + g) * 3, fy + 80, c4, "Lead source / RM", "Direct Referral · Amit", {});

  // Row 3
  field(ctx, x + pad, fy + 126, c4, "Requested amount (Rs.)", "75,00,000", { mono: true, highlight: t >= 3 && t < 6 });
  field(ctx, x + pad + (c4 + g), fy + 126, c4, "Sanctioned amount (Rs.)", "75,00,000", { mono: true });
  field(ctx, x + pad + (c4 + g) * 2, fy + 126, c4, "Interest rate (% p.a.)", "9.10%", { mono: true });
  field(ctx, x + pad + (c4 + g) * 3, fy + 126, c4, "Proposed tenure (months)", "180", { mono: true });

  // Row 4
  field(ctx, x + pad, fy + 172, c4 * 0.72, "CIBIL Score", "768", { mono: true });
  field(ctx, x + pad + c4 * 0.72 + g, fy + 172, c4 * 1.14, "Monthly income (Rs.)", "3,85,000", { mono: true });
  field(ctx, x + pad + c4 * 1.86 + g * 2, fy + 172, c4 * 0.9, "Workflow Stage", "Sanctioned", { isSelect: true });
  field(ctx, x + pad + c4 * 2.76 + g * 3, fy + 172, c4 * 1.24, "Remarks / Underwriting note", "Valuation & legal verified", {});

  // Form action bar
  button(ctx, x + pad, fy + 216, 132, 24, "Save application", "primary");
  button(ctx, x + pad + 140, fy + 216, 140, 24, "WhatsApp Summary", "emerald");
  button(ctx, x + pad + 288, fy + 216, 90, 24, "Clear form", "outline");
  text(ctx, "Checklist attached: 6 / 6 docs verified", x + w - pad, fy + 232, {
    size: 9.5,
    weight: 600,
    color: COLORS.greenText,
    align: "right",
  });

  // Search + Applications list table
  const ly = fy + 266;
  card(ctx, x, ly, w, 224, COLORS.white, COLORS.border, 8);
  text(ctx, "Saved Applications", x + 16, ly + 22, { size: 12, weight: 700, color: COLORS.text });
  card(ctx, x + 160, ly + 9, 260, 22, "#f8fafc", COLORS.borderStrong, 5);
  text(ctx, "Search applicant, PAN, lender...", x + 170, ly + 23, { size: 9, color: COLORS.textLight });
  badge(ctx, x + w - 210, ly + 11, "All Stages (24)", "blue");
  badge(ctx, x + w - 108, ly + 11, "Export CSV", "slate");

  drawTable(
    ctx,
    x + 16,
    ly + 39,
    w - 32,
    [
      { label: "Applicant / Entity", width: 0.25 },
      { label: "Constitution & Product", width: 0.25 },
      { label: "Lender & RM", width: 0.20 },
      { label: "Amount / CIBIL", width: 0.14, align: "right", mono: true },
      { label: "Status", width: 0.16 },
    ],
    [
      ["Patel Engineering Works", "LLP · Loan Against Property", "HDFC Bank · Amit", "Rs. 75L / 768", { text: "Sanctioned", tone: "green" }],
      ["Rakesh M. Shah", "Salaried · Home Loan", "ICICI Bank · Neha", "Rs. 42L / 742", { text: "Logged In", tone: "blue" }],
      ["Shreeji Traders", "Prop. · Business Loan", "Bajaj Finserv · Raj", "Rs. 18L / 715", { text: "Docs Pending", tone: "amber" }],
      ["Meera Desai", "Salaried · Home Loan", "SBI · Direct", "Rs. 64L / 781", { text: "Disbursed", tone: "green" }],
      ["Kiran Auto Comp.", "Pvt Ltd · Machinery Loan", "Axis Bank · Karan", "Rs. 35L / 734", { text: "Intake", tone: "indigo" }],
    ],
    { rowH: 30, highlightRow: Math.floor(t * 0.65) % 5 }
  );

  if (t >= 6) spotlight(ctx, x - 3, ly - 3, w + 6, 230, 0.8);
}

function drawMatchingScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Lender Matching", "Match borrower profile against bank policies BEFORE login to protect CIBIL.", [
    { label: "Run Match Engine", variant: "primary", w: 126 },
  ]);

  // Complete Filter Criteria Card
  const fy = y + 48;
  card(ctx, x, fy, w, 174, COLORS.white, COLORS.border, 8);
  text(ctx, "Borrower & Property Criteria", x + 16, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  text(ctx, "Checks CIBIL, FOIR, LTV, ticket size, vintage & city coverage automatically", x + 220, fy + 22, {
    size: 9.2,
    color: COLORS.textMuted,
  });

  const pad = 16;
  const g = 12;
  const c5 = (w - pad * 2 - g * 4) / 5;
  field(ctx, x + pad, fy + 34, c5, "Loan product", "Loan Against Property", { isSelect: true, highlight: t < 2.5 });
  field(ctx, x + pad + (c5 + g), fy + 34, c5, "Customer profile", "Self-Employed (SEP)", { isSelect: true });
  field(ctx, x + pad + (c5 + g) * 2, fy + 34, c5, "Loan amount (Rs.)", "75,00,000", { mono: true });
  field(ctx, x + pad + (c5 + g) * 3, fy + 34, c5, "Tenure (months)", "180", { mono: true });
  field(ctx, x + pad + (c5 + g) * 4, fy + 34, c5, "CIBIL score", "748", { mono: true, highlight: t >= 2.5 && t < 5 });

  field(ctx, x + pad, fy + 82, c5, "Monthly income (Rs.)", "2,60,000", { mono: true });
  field(ctx, x + pad + (c5 + g), fy + 82, c5, "Existing EMIs (Rs.)", "48,000", { mono: true });
  field(ctx, x + pad + (c5 + g) * 2, fy + 82, c5, "City", "Ahmedabad", {});
  field(ctx, x + pad + (c5 + g) * 3, fy + 82, c5, "State", "Gujarat", { isSelect: true });
  field(ctx, x + pad + (c5 + g) * 4, fy + 82, c5, "Property 1 type & value", "Residential · Rs. 1.15 Cr", {});

  // Computed Ratio Preview bar inside filter card
  card(ctx, x + pad, fy + 132, w - pad * 2, 30, "#f0fdf4", "#bbf7d0", 6);
  text(ctx, "Live Pre-Check:   Calculated FOIR = 54.1%    |    Requested LTV = 65.2%    |    Eligible Matches Found = 5 Lenders    |    CIBIL Status = Strong (748)", x + pad + 14, fy + 151, {
    size: 9.8,
    weight: 600,
    color: COLORS.greenText,
    maxW: w - pad * 2 - 28,
  });

  // Ranked Lender Match Results Table
  const ty = fy + 190;
  card(ctx, x, ty, w, 300, COLORS.white, COLORS.border, 8);
  text(ctx, "Ranked Lender Matches", x + 16, ty + 24, { size: 12.5, weight: 700, color: COLORS.text });
  badge(ctx, x + 192, ty + 11, "3 Eligible", "green");
  badge(ctx, x + 264, ty + 11, "2 Conditional", "amber");
  text(ctx, "Click 'Apply' to convert any top match into a Customer Application", x + w - 16, ty + 24, {
    size: 9.2,
    color: COLORS.textMuted,
    align: "right",
  });

  drawTable(
    ctx,
    x + 16,
    ty + 38,
    w - 32,
    [
      { label: "Lender", width: 0.19 },
      { label: "Match", width: 0.12 },
      { label: "ROI", width: 0.12, mono: true },
      { label: "LTV", width: 0.08, align: "right", mono: true },
      { label: "FOIR", width: 0.08, align: "right", mono: true },
      { label: "Remarks / Pass-Fail Reasons", width: 0.30 },
      { label: "Action", width: 0.11, align: "center" },
    ],
    [
      ["HDFC Bank", { text: "Eligible", tone: "green" }, "8.75%–9.25%", "75%", "65%", "CIBIL, FOIR 54%, LTV 65% & vintage pass", { text: "Apply", tone: "blue" }],
      ["ICICI Bank", { text: "Eligible", tone: "green" }, "8.90%–9.50%", "80%", "65%", "Strong profile · City covered · Fast login", { text: "Apply", tone: "blue" }],
      ["Axis Bank", { text: "Eligible", tone: "green" }, "9.10%–9.90%", "70%", "60%", "Income & ITR norms met · Low processing fee", { text: "Apply", tone: "blue" }],
      ["Bajaj Finserv", { text: "Conditional", tone: "amber" }, "9.75%–11.5%", "75%", "65%", "Flexi OD option · Technical report pending", { text: "Apply", tone: "slate" }],
      ["HDB Financial", { text: "Conditional", tone: "amber" }, "10.5%–12.2%", "70%", "65%", "Property valuation confirmation required", { text: "Apply", tone: "slate" }],
    ],
    { rowH: 40, highlightRow: Math.floor(t * 0.5) % 5 }
  );

  text(ctx, "Note: Policy criteria are maintained centrally in Lender Master so every advisor quotes accurate rates.", x + 16, ty + 286, {
    size: 9.2,
    color: COLORS.textMuted,
  });

  if (t >= 5) spotlight(ctx, x - 3, ty - 3, w + 6, 306, 0.85);
}

function drawEmiScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "EMI Calculation", "Instant monthly EMI, interest breakdown & full repayment schedule during client calls.", [
    { label: "Share on WhatsApp", variant: "emerald", w: 132 },
    { label: "Print Schedule", variant: "soft", w: 112 },
  ]);

  const ly = y + 48;
  const leftW = Math.round(w * 0.43);
  const rightW = w - leftW - 14;

  // Left Inputs Card
  card(ctx, x, ly, leftW, 210, COLORS.white, COLORS.border, 8);
  text(ctx, "Loan Inputs", x + 16, ly + 23, { size: 12.5, weight: 700, color: COLORS.text });
  field(ctx, x + 16, ly + 36, leftW - 32, "Loan amount (Rs.)", "50,00,000", { mono: true, highlight: t < 3 });
  const hw = (leftW - 44) / 2;
  field(ctx, x + 16, ly + 84, hw, "Annual interest rate (%)", "9.00", { mono: true, highlight: t >= 3 && t < 5 });
  field(ctx, x + 28 + hw, ly + 84, hw, "Tenure (months)", "180  (15 yrs)", { mono: true });
  field(ctx, x + 16, ly + 132, hw, "Repayment start date", "2027-01-05", { mono: true });
  field(ctx, x + 28 + hw, ly + 132, hw, "Calculation type", "Reducing Balance", { isSelect: true });
  text(ctx, "Compare tenures:   10 Yrs: Rs. 63,338   |   15 Yrs: Rs. 50,713   |   20 Yrs: Rs. 44,986", x + 16, ly + 194, {
    size: 9,
    weight: 600,
    color: COLORS.brandBlue,
    maxW: leftW - 32,
  });

  // Right Live Results Card
  const rx = x + leftW + 14;
  card(ctx, rx, ly, rightW, 210, COLORS.white, COLORS.border, 8);
  text(ctx, "Calculated Repayment Summary", rx + 18, ly + 23, { size: 12.5, weight: 700, color: COLORS.text });

  card(ctx, rx + 18, ly + 38, rightW - 36, 62, "#edf4ff", COLORS.brandBorder, 8);
  text(ctx, "MONTHLY EMI", rx + 32, ly + 56, { size: 9, weight: 700, color: COLORS.brandBlue });
  text(ctx, "Rs. 50,713 / month", rx + 32, ly + 86, { size: 25, weight: 800, color: COLORS.brandMid, mono: true });

  const cw = (rightW - 48) / 3;
  kpiBox(ctx, rx + 18, ly + 112, cw, 56, "Principal Amount", "Rs. 50,00,000", undefined, COLORS.text, "#f8fafc");
  kpiBox(ctx, rx + 24 + cw, ly + 112, cw, 56, "Total Interest", "Rs. 41,28,383", undefined, COLORS.amberText, "#fffbeb");
  kpiBox(ctx, rx + 30 + cw * 2, ly + 112, cw, 56, "Total Payable", "Rs. 91,28,383", undefined, COLORS.greenText, "#ecfdf5");

  // Principal vs Interest horizontal bar
  const barX = rx + 18;
  const barW = rightW - 36;
  rrect(ctx, barX, ly + 178, barW, 12, 6);
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  rrect(ctx, barX, ly + 178, barW * 0.548, 12, 6);
  ctx.fillStyle = COLORS.brandBlue;
  ctx.fill();
  text(ctx, "Principal: 54.8% (Blue)     |     Total Interest: 45.2% (Amber)", barX, ly + 202, {
    size: 9,
    weight: 600,
    color: COLORS.textMuted,
  });

  // Full Amortization Schedule Table below
  const ty = ly + 226;
  card(ctx, x, ty, w, 264, COLORS.white, COLORS.border, 8);
  text(ctx, "Amortization / Repayment Schedule", x + 16, ty + 23, { size: 12.5, weight: 700, color: COLORS.text });
  text(ctx, "Month-by-month principal & interest reduction  (180 instalments)", x + w - 16, ty + 23, {
    size: 9.2,
    color: COLORS.textMuted,
    align: "right",
  });

  drawTable(
    ctx,
    x + 16,
    ty + 36,
    w - 32,
    [
      { label: "Instalment", width: 0.12, align: "center", mono: true },
      { label: "Date", width: 0.16, mono: true },
      { label: "Opening Balance", width: 0.19, align: "right", mono: true },
      { label: "Principal", width: 0.17, align: "right", mono: true },
      { label: "Interest", width: 0.17, align: "right", mono: true },
      { label: "Closing Balance", width: 0.19, align: "right", mono: true },
    ],
    [
      ["1", "Jan 2027", "Rs. 50,00,000", "Rs. 13,213", "Rs. 37,500", "Rs. 49,86,787"],
      ["2", "Feb 2027", "Rs. 49,86,787", "Rs. 13,312", "Rs. 37,401", "Rs. 49,73,475"],
      ["3", "Mar 2027", "Rs. 49,73,475", "Rs. 13,412", "Rs. 37,301", "Rs. 49,60,063"],
      ["4", "Apr 2027", "Rs. 49,60,063", "Rs. 13,513", "Rs. 37,200", "Rs. 49,46,550"],
      ["5", "May 2027", "Rs. 49,46,550", "Rs. 13,614", "Rs. 37,099", "Rs. 49,32,936"],
      ["6", "Jun 2027", "Rs. 49,32,936", "Rs. 13,716", "Rs. 36,997", "Rs. 49,19,220"],
    ],
    { rowH: 30, highlightRow: Math.floor(t * 0.7) % 6 }
  );

  if (t >= 5) spotlight(ctx, rx - 3, ly - 3, rightW + 6, 216, 0.75);
}

function drawEligibilityScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Eligibility & Ratios", "FOIR borrowing capacity, balance transfer savings, part-prepayment & effective APR.");

  // Sub-tabs bar (exact match to CalculatorsScreen.tsx)
  const tabY = y + 44;
  card(ctx, x, tabY, 446, 30, "#e2e8f0", "", 7);
  const subTabs = ["FOIR Eligibility", "Balance Transfer", "Part-Prepayment", "Effective APR"];
  subTabs.forEach((st, idx) => {
    const tx = x + 4 + idx * 110;
    if (idx === 0) card(ctx, tx, tabY + 3, 106, 24, "#ffffff", "", 5);
    text(ctx, st, tx + 53, tabY + 19, {
      size: 9.5,
      weight: idx === 0 ? 700 : 500,
      color: idx === 0 ? COLORS.text : COLORS.textMuted,
      align: "center",
    });
  });

  // Top split: FOIR Inputs + Eligible Loan Summary
  const fy = tabY + 42;
  const lw = Math.round(w * 0.50);
  const rw = w - lw - 14;

  card(ctx, x, fy, lw, 196, COLORS.white, COLORS.border, 8);
  text(ctx, "FOIR Borrowing Capacity Inputs", x + 16, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  field(ctx, x + 16, fy + 34, lw - 32, "Net Monthly Income (Rs.)  ·  Back-work from Bank Statement ↓", "2,60,000", { mono: true });
  field(ctx, x + 16, fy + 82, lw - 32, "Existing EMIs per month (Rs.)  ·  Back-work from ITR ↓", "48,000", { mono: true });
  const c3 = (lw - 32 - 20) / 3;
  field(ctx, x + 16, fy + 132, c3, "Max FOIR (%)", "60", { mono: true });
  field(ctx, x + 26 + c3, fy + 132, c3, "Rate (% p.a.)", "9.00", { mono: true });
  field(ctx, x + 36 + c3 * 2, fy + 132, c3, "Tenure (Years)", "15", { mono: true });

  const rx = x + lw + 14;
  card(ctx, rx, fy, rw, 196, COLORS.white, COLORS.border, 8);
  text(ctx, "Maximum Loan Eligibility Result", rx + 18, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  card(ctx, rx + 18, fy + 36, rw - 36, 72, "#ecfdf5", "#a7f3d0", 8);
  text(ctx, "MAX ELIGIBLE LOAN AMOUNT", rx + 32, fy + 56, { size: 9, weight: 700, color: COLORS.greenText });
  text(ctx, "Rs. 1,06,48,200", rx + 32, fy + 88, { size: 26, weight: 800, color: "#065f46", mono: true });

  const kw = (rw - 48) / 2;
  kpiBox(ctx, rx + 18, fy + 120, kw, 60, "Max Permissible EMI", "Rs. 1,08,000 / mo", "60% FOIR minus Rs. 48k EMI", COLORS.brandBlue, "#f8fafc");
  kpiBox(ctx, rx + 30 + kw, fy + 120, kw, 60, "Projected FOIR Ratio", "52.4%  ✓", "Within bank limit (60%)", COLORS.greenText, "#f8fafc");

  // Bottom Full-Width: Bank Statement + ITR & Balance Sheet EMI Back-Working
  const by = fy + 212;
  const hw = (w - 14) / 2;

  card(ctx, x, by, hw, 190, COLORS.white, COLORS.border, 8);
  text(ctx, "Bank Statement Back-Working", x + 16, by + 22, { size: 12, weight: 700, color: COLORS.text });
  text(ctx, "12-month credit / debit averages -> Net Income", x + 16, by + 36, { size: 9.2, color: COLORS.textMuted });
  field(ctx, x + 16, by + 48, (hw - 44) / 2, "Total Credits (12M)", "Rs. 44,50,000", { mono: true });
  field(ctx, x + 28 + (hw - 44) / 2, by + 48, (hw - 44) / 2, "Total Debits (12M)", "Rs. 13,30,000", { mono: true });
  field(ctx, x + 16, by + 96, (hw - 44) / 2, "Avg Monthly Balance (ABB)", "Rs. 4,85,000", { mono: true });
  field(ctx, x + 28 + (hw - 44) / 2, by + 96, (hw - 44) / 2, "Derived Monthly Income", "Rs. 2,60,000", { mono: true });
  button(ctx, x + 16, by + 150, 178, 28, "Use as Net Monthly Income", "soft");

  const ix = x + hw + 14;
  card(ctx, ix, by, hw, 190, COLORS.white, COLORS.border, 8);
  text(ctx, "ITR & Balance Sheet EMI Back-Working", ix + 16, by + 22, { size: 12, weight: 700, color: COLORS.text });
  text(ctx, "Total Assets, Total Liabilities & Period Profit -> True Capacity", ix + 16, by + 36, { size: 9.2, color: COLORS.textMuted });
  const c3i = (hw - 32 - 20) / 3;
  field(ctx, ix + 16, by + 48, c3i, "Total Assets", "Rs. 1.80 Cr", { mono: true, highlight: t >= 3 });
  field(ctx, ix + 26 + c3i, by + 48, c3i, "Total Liabilities", "Rs. 68.0 L", { mono: true, highlight: t >= 3 });
  field(ctx, ix + 36 + c3i * 2, by + 48, c3i, "Profit of Period", "Rs. 24.5 L", { mono: true, highlight: t >= 3 });
  field(ctx, ix + 16, by + 96, (hw - 44) / 2, "Depreciation + Interest", "Rs. 6,20,000", { mono: true });
  field(ctx, ix + 28 + (hw - 44) / 2, by + 96, (hw - 44) / 2, "Calculated Net Worth", "Rs. 1.12 Cr", { mono: true });
  button(ctx, ix + 16, by + 150, 178, 28, "Apply Obligations to FOIR", "primary");

  if (t >= 3) spotlight(ctx, ix - 3, by - 3, hw + 6, 196, 0.85);
}

function drawChecklistScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Document Checklist", "Criteria-based document checklist driven by Loan product and Borrower constitution.", [
    { label: "Print checklist", variant: "soft", w: 112 },
    { label: "Export CSV", variant: "outline", w: 100 },
  ]);

  const fy = y + 48;
  card(ctx, x, fy, w, 92, COLORS.white, COLORS.border, 8);
  const c2 = (w - 32 - 16) / 2;
  field(ctx, x + 16, fy + 10, c2, "Loan product", "Loan Against Property", { isSelect: true, highlight: t < 2.5 });
  field(ctx, x + 32 + c2, fy + 10, c2, "Borrower constitution", "Self-Employed / Partnership LLP", { isSelect: true });

  // Category filter buttons + Progress
  const cats = ["All (8)", "KYC", "Income & ITR", "Banking", "Property"];
  let cx = x + 16;
  cats.forEach((c, i) => {
    const bw = Math.max(66, c.length * 6.8 + 18);
    card(ctx, cx, fy + 58, bw, 24, i === 0 ? COLORS.brandMid : "#f1f5f9", i === 0 ? COLORS.brandMid : "#e2e8f0", 5);
    text(ctx, c, cx + bw / 2, fy + 73.5, { size: 9.2, weight: 600, color: i === 0 ? "#ffffff" : COLORS.textMid, align: "center" });
    cx += bw + 8;
  });
  text(ctx, "6 / 8 Collected  (75% Ready for Login)", x + w - 16, fy + 73.5, {
    size: 10,
    weight: 700,
    color: COLORS.greenText,
    align: "right",
  });

  // Full checklist table
  const ty = fy + 106;
  drawTable(
    ctx,
    x,
    ty,
    w,
    [
      { label: "Done", width: 0.08, align: "center" },
      { label: "Document", width: 0.44 },
      { label: "Applicable to", width: 0.19 },
      { label: "Category", width: 0.14 },
      { label: "Status", width: 0.15 },
    ],
    [
      ["✓", "PAN Card & Aadhaar Card (Self-attested)", "Applicant + Co-App", "KYC", { text: "Collected", tone: "green" }],
      ["✓", "Passport Size Photographs (4 nos.)", "Applicant + Co-App", "KYC", { text: "Collected", tone: "green" }],
      ["✓", "Business Registration / GST Certificate / LLP Deed", "Entity / Firm", "KYC", { text: "Collected", tone: "green" }],
      ["✓", "Last 3 Years ITR with Computation of Income", "Applicant + Firm", "Income & ITR", { text: "Collected", tone: "green" }],
      ["✓", "Audited Balance Sheet, P&L & Schedules (3 Years)", "Entity / Firm", "Income & ITR", { text: "Collected", tone: "green" }],
      ["✓", "12 Months Operating Bank Statement (PDF)", "Firm & Personal", "Banking", { text: "Collected", tone: "green" }],
      ["☐", "Property Chain Deed, Index-2 & Title Report", "Collateral Property", "Property", { text: "Pending", tone: "amber" }],
      ["☐", "Latest Property Tax Receipt & Approved Plan", "Collateral Property", "Property", { text: "Pending", tone: "amber" }],
    ],
    { rowH: 36, highlightRow: Math.floor(t * 0.55) % 8 }
  );

  // Ready notice bar
  card(ctx, x, ty + 328, w, 40, "#edf4ff", COLORS.brandBorder, 7);
  text(ctx, "Tip: Complete 8/8 documents before bank login to eliminate hold-ups, query loops, and extra CIBIL enquiries.", x + 16, ty + 352, {
    size: 10,
    weight: 600,
    color: COLORS.brandBlue,
  });
}

function drawCashflowScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Cashflow & Payout", "Log lender commission inflows, sub-DSA splits & office expenses for real net profit.");

  const ky = y + 48;
  const kw = (w - 28) / 3;
  kpiBox(ctx, x, ky, kw, 72, "Total Inflow (Commissions)", "Rs. 1,45,000", "2 bank payouts received", COLORS.greenText, "#ecfdf5");
  kpiBox(ctx, x + kw + 14, ky, kw, 72, "Total Outflow (Expenses / Splits)", "Rs. 38,500", "Sub-DSA & office costs", COLORS.redText, "#fef2f2");
  kpiBox(ctx, x + (kw + 14) * 2, ky, kw, 72, "Net Business Profit", "Rs. 1,06,500", "73.4% net margin this month", COLORS.brandMid, "#edf4ff");

  // Add Entry Form
  const fy = ky + 88;
  card(ctx, x, fy, w, 122, COLORS.white, COLORS.border, 8);
  text(ctx, "Record Payout or Expense Entry", x + 16, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  const c4 = (w - 32 - 36) / 4;
  field(ctx, x + 16, fy + 32, c4 * 1.4, "Description / Title", "HDFC Home Loan Payout", { highlight: t < 3 });
  field(ctx, x + 28 + c4 * 1.4, fy + 32, c4 * 0.9, "Category", "Payout / Commission", { isSelect: true });
  field(ctx, x + 40 + c4 * 2.3, fy + 32, c4 * 0.7, "Type", "Inflow", { isSelect: true });
  field(ctx, x + 52 + c4 * 3.0, fy + 32, c4 * 1.0, "Amount (Rs.)", "62,000", { mono: true });
  text(ctx, "Date: 2026-12-20    |    Reference / UTR: UTR20261220HDFC881", x + 16, fy + 99, {
    size: 9.5,
    color: COLORS.textMuted,
    mono: true,
  });
  button(ctx, x + w - 150, fy + 82, 134, 28, "+ Save Entry", "primary");

  // Cashflow Ledger Table
  const ty = fy + 138;
  card(ctx, x, ty, w, 260, COLORS.white, COLORS.border, 8);
  text(ctx, "Monthly Payout & Expense Ledger", x + 16, ty + 23, { size: 12.5, weight: 700, color: COLORS.text });
  drawTable(
    ctx,
    x + 16,
    ty + 36,
    w - 32,
    [
      { label: "Date", width: 0.14, mono: true },
      { label: "Description", width: 0.34 },
      { label: "Category", width: 0.20 },
      { label: "Type", width: 0.13 },
      { label: "Amount", width: 0.19, align: "right", mono: true },
    ],
    [
      ["2026-12-20", "HDFC Home Loan Commission", "Payout / Commission", { text: "Inflow", tone: "green" }, "+ Rs. 62,000"],
      ["2026-12-18", "LAP Sub-DSA Payout Split", "Sub-DSA Payout", { text: "Outflow", tone: "red" }, "- Rs. 25,000"],
      ["2026-12-15", "Business Loan Bank Payout (Bajaj)", "Payout / Commission", { text: "Inflow", tone: "green" }, "+ Rs. 83,000"],
      ["2026-12-10", "Office Rent & Internet Utility", "Office Expense", { text: "Outflow", tone: "red" }, "- Rs. 11,500"],
      ["2026-12-06", "Property Valuation Coordination", "Field Expense", { text: "Outflow", tone: "red" }, "- Rs. 2,000"],
    ],
    { rowH: 36, highlightRow: Math.floor(t * 0.55) % 5 }
  );

  if (t >= 3 && t < 6) spotlight(ctx, x - 3, ky - 3, w + 6, 78, 0.8);
}

function drawWorkflowScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Workflow Tracker", "Move every loan file cleanly from Lead through Disbursed with live WhatsApp updates.");

  // 7-Stage Pipeline Strip matching ALL_STAGES
  const stages = [
    { name: "Lead", count: "4", bg: "#f1f5f9", fg: "#334155", bd: "#cbd5e1" },
    { name: "Intake", count: "3", bg: "#eef2ff", fg: "#3730a3", bd: "#c7d2fe" },
    { name: "Docs Pending", count: "5", bg: "#fffbeb", fg: "#b45309", bd: "#fde68a" },
    { name: "Logged In", count: "6", bg: "#edf4ff", fg: "#20519a", bd: "#bfdbfe" },
    { name: "Sanctioned", count: "6", bg: "#20519a", fg: "#ffffff", bd: "#20519a" },
    { name: "Disbursed", count: "9", bg: "#ecfdf5", fg: "#047857", bd: "#a7f3d0" },
    { name: "Declined", count: "1", bg: "#fef2f2", fg: "#b91c1c", bd: "#fecaca" },
  ];

  const sy = y + 48;
  const g = 10;
  const sw = (w - g * (stages.length - 1)) / stages.length;
  stages.forEach((st, i) => {
    const sx = x + i * (sw + g);
    card(ctx, sx, sy, sw, 68, st.bg, st.bd, 8);
    text(ctx, st.count, sx + sw / 2, sy + 34, { size: 22, weight: 800, color: st.fg, mono: true, align: "center" });
    text(ctx, st.name, sx + sw / 2, sy + 54, { size: 9.2, weight: 600, color: st.fg, align: "center", maxW: sw - 10 });
  });

  // Pipeline Action Table
  const ty = sy + 88;
  card(ctx, x, ty, w, 344, COLORS.white, COLORS.border, 8);
  text(ctx, "Active Pipeline Files · One-Click Stage Updates", x + 16, ty + 24, { size: 12.5, weight: 700, color: COLORS.text });
  text(ctx, "Change stage dropdown to update status instantly across Dashboard", x + w - 16, ty + 24, {
    size: 9.2,
    color: COLORS.textMuted,
    align: "right",
  });

  drawTable(
    ctx,
    x + 16,
    ty + 38,
    w - 32,
    [
      { label: "Applicant", width: 0.24 },
      { label: "Loan Product & Bank", width: 0.24 },
      { label: "Amount", width: 0.14, align: "right", mono: true },
      { label: "Current Stage", width: 0.15 },
      { label: "Move Stage", width: 0.12, align: "center" },
      { label: "Notify", width: 0.11, align: "center" },
    ],
    [
      ["Patel Engineering", "LAP · HDFC Bank", "Rs. 75,00,000", { text: "Sanctioned", tone: "blue" }, "Disbursed ▾", { text: "WhatsApp", tone: "green" }],
      ["Rakesh M. Shah", "Home Loan · ICICI", "Rs. 42,00,000", { text: "Logged In", tone: "indigo" }, "Sanctioned ▾", { text: "WhatsApp", tone: "green" }],
      ["Shreeji Traders", "Business · Bajaj", "Rs. 18,50,000", { text: "Docs Pending", tone: "amber" }, "Logged In ▾", { text: "WhatsApp", tone: "green" }],
      ["Meera & Harsh Desai", "Home Loan · SBI", "Rs. 64,00,000", { text: "Disbursed", tone: "green" }, "Locked", { text: "WhatsApp", tone: "green" }],
      ["Kiran Auto Comp.", "Machinery · Axis", "Rs. 35,00,000", { text: "Intake", tone: "indigo" }, "Docs Pend. ▾", { text: "WhatsApp", tone: "green" }],
      ["Nilesh J. Parmar", "Personal · Kotak", "Rs. 8,00,000", { text: "Lead", tone: "slate" }, "Intake ▾", { text: "WhatsApp", tone: "green" }],
    ],
    { rowH: 43, highlightRow: Math.floor(t * 0.5) % 6 }
  );

  if (t < 3.5) spotlight(ctx, x - 3, sy - 3, w + 6, 74, 0.85);
}

function drawLoanReportScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Loan Report", "Bank-ready Loan Report PDF with DSAs Name header, Co-Applicant tabs & compact layout.", [
    { label: "Download PDF", variant: "primary", w: 112 },
    { label: "WhatsApp Share", variant: "emerald", w: 118 },
  ]);

  // Top Report Header Card (DSAs Name)
  const hy = y + 48;
  card(ctx, x, hy, w, 58, COLORS.white, COLORS.brandMid, 8);
  text(ctx, "DSAs NAME (DISPLAYED ON PDF HEADER)", x + 16, hy + 18, { size: 8.5, weight: 700, color: COLORS.textMuted });
  text(ctx, "YOUR FINANCE ADVISORY  ·  Authorised Loan Channel Partner", x + 16, hy + 40, {
    size: 13.5,
    weight: 800,
    color: COLORS.brandMid,
  });
  text(ctx, "Appl. No.: LD-2026-042   |   Date: 22 Dec 2026   |   Compact Layout (Zero Blank Space)", x + w - 16, hy + 34, {
    size: 9.5,
    weight: 600,
    color: COLORS.greenText,
    align: "right",
  });

  // Left: Multi-tab Form | Right: Live Compact PDF Sheet Preview
  const fy = hy + 72;
  const fw = Math.round(w * 0.65);
  const pw = w - fw - 14;

  card(ctx, x, fy, fw, 370, COLORS.white, COLORS.border, 8);
  // Tabs: Applicant / Co-Applicant 1 / Co-Applicant 2
  const tabs = ["Applicant Form", "Co-Applicant 1", "Co-Applicant 2", "+ Add Co-App"];
  let tx = x + 14;
  tabs.forEach((tb, i) => {
    const tw = i === 3 ? 96 : 108;
    const isAct = i === 0;
    card(ctx, tx, fy + 12, tw, 26, isAct ? COLORS.brandBlue : i === 3 ? "#f8fafc" : COLORS.brandLight, isAct ? COLORS.brandBlue : COLORS.brandBorder, 5);
    text(ctx, tb, tx + tw / 2, fy + 28.5, { size: 9.2, weight: 600, color: isAct ? "#ffffff" : i === 3 ? COLORS.textMid : COLORS.brandBlue, align: "center" });
    tx += tw + 8;
  });

  // Complete Real Fields from LoanReportScreen.tsx
  const c3 = (fw - 32 - 20) / 3;
  text(ctx, "Personal & KYC Details", x + 16, fy + 58, { size: 10, weight: 700, color: COLORS.brandMid });
  field(ctx, x + 16, fy + 64, c3, "Applicant Name", "RAJESH M. PATEL", { highlight: t < 3 });
  field(ctx, x + 26 + c3, fy + 64, c3, "Father's / Spouse Name", "MAHENDRA PATEL", {});
  field(ctx, x + 36 + c3 * 2, fy + 64, c3, "Date of Birth / Dependents", "1986-04-12 · 3", { mono: true });

  field(ctx, x + 16, fy + 112, c3, "Mobile Number", "9825012345", { mono: true });
  field(ctx, x + 26 + c3, fy + 112, c3, "PAN", "AABCP4567K", { mono: true });
  field(ctx, x + 36 + c3 * 2, fy + 112, c3, "Aadhaar (Optional) / CKYC", "XXXX XXXX 4821", { mono: true });

  field(ctx, x + 16, fy + 160, c3, "UPI ID / VPA", "rajesh@upi", {});
  field(ctx, x + 26 + c3, fy + 160, c3, "Driving License / Passport", "GJ01-2012004512", { mono: true });
  field(ctx, x + 36 + c3 * 2, fy + 160, c3, "Personal Email", "rajesh@firmmail.in", {});

  text(ctx, "Address & Business / Employment Details", x + 16, fy + 220, { size: 10, weight: 700, color: COLORS.brandMid });
  field(ctx, x + 16, fy + 226, c3 * 2 + 10, "Present Address (Residence)", "402, Shivam Heights, Satellite Road, Prahlad Nagar", {});
  field(ctx, x + 36 + c3 * 2, fy + 226, c3, "City / State / Pin", "Ahmedabad, GJ 380015", {});

  field(ctx, x + 16, fy + 274, c3, "Business / Employer's Name", "Patel Engineering Works", {});
  field(ctx, x + 26 + c3, fy + 274, c3, "GSTIN No. / CIN No.", "24AABCP4567K1Z2", { mono: true });
  field(ctx, x + 36 + c3 * 2, fy + 274, c3, "Years in Business / City", "11 yrs · 18 yrs", {});

  text(ctx, "Requested Loan & Co-Applicant tabs include:  Personal  ·  Address  ·  Office  ·  Requested Loan  ·  Collateral  ·  References", x + 16, fy + 344, {
    size: 9,
    weight: 600,
    color: COLORS.textMuted,
    maxW: fw - 32,
  });

  // Right Live Compact PDF Preview
  const px = x + fw + 14;
  card(ctx, px, fy, pw, 370, "#e2e8f0", COLORS.borderStrong, 8);
  text(ctx, "Live Compact A4 PDF Preview", px + pw / 2, fy + 20, { size: 9.5, weight: 700, color: COLORS.textMid, align: "center" });

  // White A4 sheet
  const sx = px + 18;
  const sy = fy + 30;
  const sw = pw - 36;
  const sh = 324;
  card(ctx, sx, sy, sw, sh, "#ffffff", "#cbd5e1", 4);
  ctx.fillStyle = COLORS.brandMid;
  ctx.fillRect(sx, sy, sw, 32);
  text(ctx, "YOUR FINANCE ADVISORY", sx + 10, sy + 16, { size: 9, weight: 800, color: "#ffffff" });
  text(ctx, "LOAN APPLICATION REPORT · LD-2026-042", sx + 10, sy + 26, { size: 6.8, color: "#bfdbfe" });

  // Mini form table lines mimicking crisp PDF layout
  const pdfRows = [
    ["Applicant", "RAJESH M. PATEL"],
    ["PAN / Mobile", "AABCP4567K · 9825012345"],
    ["Loan Request", "LAP · Rs. 75,00,000 · 180M"],
    ["Est. EMI", "Rs. 76,070 / mo @ 9.1%"],
    ["Entity / GST", "Patel Engg · 24AABCP..."],
    ["Address", "Satellite, Ahmedabad 380015"],
    ["Co-Applicant 1", "SUNITA R. PATEL (Spouse)"],
    ["Co-App Income", "Rs. 95,000 / mo · CIBIL 756"],
    ["Collateral", "Residential Flat · Rs. 1.15 Cr"],
    ["Reference 1", "Ketan Shah · 98250XXXXX"],
  ];
  let py = sy + 46;
  pdfRows.forEach((pr, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? "#f8fafc" : "#ffffff";
    ctx.fillRect(sx + 8, py - 10, sw - 16, 22);
    ctx.strokeStyle = "#e2e8f0";
    ctx.strokeRect(sx + 8, py - 10, sw - 16, 22);
    text(ctx, pr[0], sx + 14, py + 4, { size: 7.5, weight: 700, color: COLORS.textMuted });
    text(ctx, pr[1], sx + sw - 14, py + 4, { size: 7.5, weight: 600, color: COLORS.text, align: "right", maxW: sw - 92 });
    py += 23;
  });
  badge(ctx, sx + 10, sy + sh - 28, "Zero Blank Space", "green");
  text(ctx, "Page 1 of 2 · Print Ready", sx + sw - 10, sy + sh - 16, { size: 7, color: COLORS.textMuted, align: "right" });

  if (t >= 3 && t < 7) spotlight(ctx, px - 2, fy - 2, pw + 4, 374, 0.85);
}

function drawLenderMasterScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Lender Master", "Searchable bank & NBFC policy directory with ticket sizes, ROI, LTV, FOIR & CIBIL.", [
    { label: "+ Add Lender", variant: "primary", w: 112 },
  ]);

  // Search Filter Bar
  const sy = y + 48;
  card(ctx, x, sy, w, 52, COLORS.white, COLORS.border, 8);
  card(ctx, x + 14, sy + 11, 360, 30, "#f8fafc", COLORS.borderStrong, 6);
  text(ctx, "Search Company / Lender name...", x + 28, sy + 29, { size: 10, color: COLORS.textMuted });
  badge(ctx, x + 390, sy + 17, "All Products", "blue");
  badge(ctx, x + 480, sy + 17, "Active Policies: 18", "green");
  text(ctx, "Centralized Master Policy Sheet", x + w - 16, sy + 30, { size: 9.5, color: COLORS.textMuted, align: "right" });

  // Full Directory Table matching LendersMasterScreen.tsx
  const ty = sy + 66;
  drawTable(
    ctx,
    x,
    ty,
    w,
    [
      { label: "Company / Lender", width: 0.18 },
      { label: "Loan Amount / Ticket", width: 0.15, mono: true },
      { label: "Tenure", width: 0.09, mono: true },
      { label: "ROI / Interest", width: 0.13, mono: true },
      { label: "LTV", width: 0.08, align: "right", mono: true },
      { label: "FOIR", width: 0.08, align: "right", mono: true },
      { label: "CIBIL", width: 0.08, align: "center", mono: true },
      { label: "Loan Programs", width: 0.21 },
    ],
    [
      ["HDFC Bank", "Rs. 5L – Rs. 15Cr", "Up to 20Y", "8.75% – 9.85%", "75%", "65%", "700+", "Home, LAP, BL, OD"],
      ["ICICI Bank", "Rs. 5L – Rs. 10Cr", "Up to 20Y", "8.90% – 10.1%", "80%", "65%", "700+", "Home, LAP, BT, PL"],
      ["Axis Bank", "Rs. 5L – Rs. 10Cr", "Up to 15Y", "9.10% – 10.5%", "70%", "60%", "710+", "Home, LAP, Machinery"],
      ["State Bank of India", "Rs. 5L – Rs. 20Cr", "Up to 30Y", "8.40% – 9.65%", "80%", "60%", "680+", "Home, Top-Up, LAP"],
      ["Bajaj Finserv", "Rs. 3L – Rs. 5Cr", "Up to 15Y", "9.75% – 13.5%", "75%", "65%", "685+", "BL, LAP, Flexi OD, PL"],
      ["HDB Financial", "Rs. 5L – Rs. 4Cr", "Up to 15Y", "10.5% – 13.2%", "70%", "65%", "675+", "LAP, Commercial, BL"],
      ["Kotak Mahindra", "Rs. 5L – Rs. 10Cr", "Up to 20Y", "8.85% – 10.2%", "75%", "65%", "700+", "Home, LAP, WC, PL"],
      ["Tata Capital", "Rs. 3L – Rs. 7Cr", "Up to 15Y", "9.50% – 12.8%", "75%", "65%", "680+", "LAP, BL, Used Car, PL"],
    ],
    { rowH: 41, highlightRow: Math.floor(t * 0.6) % 8 }
  );

  if (t < 3) spotlight(ctx, x + 10, sy + 7, 368, 38, 0.85);
}

function drawDataExportScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Data & Export", "Download a full JSON backup of your workspace anytime or restore in one click.");

  const cy = y + 52;
  const hw = (w - 16) / 2;

  // Export Card
  card(ctx, x, cy, hw, 210, COLORS.white, COLORS.border, 10);
  badge(ctx, x + 18, cy + 18, "FULL SNAPSHOT (.JSON)", "blue");
  text(ctx, "Export Workspace Backup", x + 18, cy + 56, { size: 16, weight: 700, color: COLORS.text });
  text(ctx, "Save a portable copy of all applications, cashflow entries, and lender snapshots to your computer or Google Drive.", x + 18, cy + 78, {
    size: 10,
    color: COLORS.textMuted,
    maxW: hw - 36,
  });

  const c3 = (hw - 36 - 16) / 3;
  kpiBox(ctx, x + 18, cy + 98, c3, 54, "Applications", "24", undefined, COLORS.brandBlue, "#f8fafc");
  kpiBox(ctx, x + 26 + c3, cy + 98, c3, 54, "Cashflows", "18", undefined, COLORS.greenText, "#f8fafc");
  kpiBox(ctx, x + 34 + c3 * 2, cy + 98, c3, 54, "Lenders", "18", undefined, COLORS.text, "#f8fafc");
  button(ctx, x + 18, cy + 166, hw - 36, 30, "Download Full Backup (.json)", "primary");

  // Import Card
  const rx = x + hw + 16;
  card(ctx, rx, cy, hw, 210, COLORS.white, COLORS.border, 10);
  badge(ctx, rx + 18, cy + 18, "1-CLICK RESTORE", "amber");
  text(ctx, "Import / Restore Backup", x + hw + 34, cy + 56, { size: 16, weight: 700, color: COLORS.text });
  text(ctx, "Restore a previously downloaded Loan Desk JSON backup file safely into your account.", rx + 18, cy + 78, {
    size: 10,
    color: COLORS.textMuted,
    maxW: hw - 36,
  });
  card(ctx, rx + 18, cy + 98, hw - 36, 54, "#f8fafc", COLORS.borderStrong, 8);
  text(ctx, "Drop .json backup file here  or  click Browse", rx + hw / 2, cy + 129, {
    size: 10,
    weight: 600,
    color: COLORS.textMid,
    align: "center",
  });
  button(ctx, rx + 18, cy + 166, hw - 36, 30, "Select JSON Backup File", "soft");

  // Security & Ownership Strip
  const sy = cy + 230;
  card(ctx, x, sy, w, 120, "#ecfdf5", "#a7f3d0", 10);
  text(ctx, "Your Business Data Always Belongs to You", x + 22, sy + 30, { size: 14, weight: 700, color: "#065f46" });
  text(ctx, "✓  Export stays available even after your trial expires — zero vendor lock-in.", x + 22, sy + 56, { size: 10.5, color: "#047857" });
  text(ctx, "✓  Every advisor's applications and cashflows are strictly isolated per account.", x + 22, sy + 76, { size: 10.5, color: "#047857" });
  text(ctx, "✓  Single-device login lock keeps your office account protected from unauthorized sharing.", x + 22, sy + 96, { size: 10.5, color: "#047857" });

  // Cloud Sync Summary
  card(ctx, x, sy + 138, w, 66, COLORS.white, COLORS.border, 8);
  text(ctx, "Backup Recommendation", x + 18, sy + 162, { size: 11, weight: 700, color: COLORS.text });
  text(ctx, "Download a fresh monthly JSON snapshot and keep a copy in Google Drive or email archive for extra peace of mind.", x + 18, sy + 182, {
    size: 10,
    color: COLORS.textMuted,
  });

  if (t < 3.5) spotlight(ctx, x - 3, cy - 3, hw + 6, 216, 0.85);
}

function drawPricingScreen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number, t: number) {
  sectionHeader(ctx, x, y, w, "Subscription & Billing", "Start with a 7-day free trial. Simple UPI / bank transfer renewal inside the app.");

  // Current Trial Banner
  const by = y + 48;
  card(ctx, x, by, w, 50, "#edf4ff", COLORS.brandBorder, 8);
  text(ctx, "Current Access:  7-Day Free Trial  ·  Full access to all 12 Loan Desk sections", x + 18, by + 23, {
    size: 11.5,
    weight: 700,
    color: COLORS.brandMid,
  });
  text(ctx, "One extra closed loan deal pays for the entire year.", x + 18, by + 39, {
    size: 9.8,
    color: COLORS.brandBlue,
  });
  badge(ctx, x + w - 134, by + 16, "7 Days Free Trial", "blue");

  // Plan Comparison Cards
  const py = by + 64;
  const hw = (w - 16) / 2;

  card(ctx, x, py, hw, 152, COLORS.white, COLORS.borderStrong, 10);
  text(ctx, "Monthly Plan", x + 20, py + 26, { size: 13.5, weight: 700, color: COLORS.text });
  text(ctx, "Rs. 999", x + 20, py + 62, { size: 28, weight: 800, color: COLORS.text, mono: true });
  text(ctx, "/ month  (30 days full access)", x + 166, py + 59, { size: 10, color: COLORS.textMuted });
  text(ctx, "✓  All 12 modules + Smart Lender Matching", x + 20, py + 86, { size: 9.8, color: COLORS.textMid });
  text(ctx, "✓  Compact Loan Report PDF + WhatsApp Sharing", x + 20, py + 104, { size: 9.8, color: COLORS.textMid });
  button(ctx, x + 20, py + 116, hw - 40, 26, "Choose Monthly Plan", "soft");

  const rx = x + hw + 16;
  card(ctx, rx, py, hw, 152, "#ecfdf5", "#10b981", 10);
  badge(ctx, rx + hw - 122, py + 14, "SAVE Rs. 1,989", "green");
  text(ctx, "Yearly Plan  (Best Value)", rx + 20, py + 26, { size: 13.5, weight: 700, color: "#065f46" });
  text(ctx, "Rs. 9,999", rx + 20, py + 62, { size: 28, weight: 800, color: "#065f46", mono: true });
  text(ctx, "/ year  (Rs. 833/mo · 365 days)", rx + 194, py + 59, { size: 10, color: "#047857" });
  text(ctx, "✓  Full 365-day access + Priority policy updates", x + hw + 36, py + 86, { size: 9.8, color: "#064e3b" });
  text(ctx, "✓  Save Rs. 1,989 compared to monthly billing", x + hw + 36, py + 104, { size: 9.8, color: "#064e3b" });
  button(ctx, rx + 20, py + 116, hw - 40, 26, "Choose Yearly Plan  (Recommended)", "emerald");

  // Payment Submission Form
  const fy = py + 168;
  card(ctx, x, fy, w, 98, COLORS.white, COLORS.border, 8);
  text(ctx, "Submit Payment Reference for Activation", x + 16, fy + 22, { size: 12, weight: 700, color: COLORS.text });
  const c4 = (w - 32 - 36) / 4;
  field(ctx, x + 16, fy + 34, c4, "Selected Plan", "Yearly Plan (Rs. 9,999)", { isSelect: true });
  field(ctx, x + 28 + c4, fy + 34, c4, "Payment Method", "UPI", { isSelect: true });
  field(ctx, x + 40 + c4 * 2, fy + 34, c4 * 1.15, "Payment Reference / UTR *", "435612349876", { mono: true });
  button(ctx, x + 52 + c4 * 3.15, fy + 48, c4 * 0.85, 25, "Submit Request", "primary");

  // History table
  const ty = fy + 112;
  drawTable(
    ctx,
    x,
    ty,
    w,
    [
      { label: "Date", width: 0.14, mono: true },
      { label: "Plan", width: 0.16 },
      { label: "Amount", width: 0.13, align: "right", mono: true },
      { label: "Method", width: 0.13 },
      { label: "Reference", width: 0.18, mono: true },
      { label: "Status", width: 0.12 },
      { label: "Admin Note", width: 0.14 },
    ],
    [
      ["2026-12-22", "Yearly (365d)", "Rs. 9,999", "UPI", "435612349876", { text: "Approved", tone: "green" }, "Verified"],
      ["2026-11-22", "Monthly (30d)", "Rs. 999", "UPI", "432219004512", { text: "Approved", tone: "green" }, "Activated"],
    ],
    { rowH: 34 }
  );

  if (t >= 2.5) spotlight(ctx, rx - 3, py - 3, hw + 6, 158, 0.9);
}

/**
 * Renders a crisp 1280×720 full-screen Loan Desk website dashboard frame
 * with strictly English UI typography on screen.
 * When `lang === "gu"`, the spoken audio is Gujarati while the screen stays
 * in authentic English website fonts with a clear "Gujarati Voiceover" badge.
 */
export function renderFullScreenTutorialFrame(
  ctx: CanvasRenderingContext2D,
  scene: TutorialScene,
  sceneIdx: number,
  totalScenes: number,
  lang: TutorialLanguage,
  sceneElapsedSec: number,
  sceneTotalSec: number
) {
  const W = VIDEO_WIDTH;
  const H = VIDEO_HEIGHT;
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingEnabled = true;

  // 1. Background workspace fill
  ctx.fillStyle = COLORS.canvasBg;
  ctx.fillRect(0, 0, W, H);

  // 2. Real Loan Desk Top Brand Header (50px tall)
  const hGrad = ctx.createLinearGradient(0, 0, W, 0);
  hGrad.addColorStop(0, COLORS.brandDark);
  hGrad.addColorStop(0.55, COLORS.brandMid);
  hGrad.addColorStop(1, COLORS.brandBlue);
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, W, 50);

  text(ctx, "Loan Desk", 20, 23, { size: 16, weight: 800, color: "#ffffff" });
  text(ctx, "Integrated Loan Processing & Documentation Suite", 20, 39, {
    size: 9.2,
    weight: 400,
    color: "#bfdbfe",
  });

  // Right header pills matching real website
  card(ctx, W - 404, 13, 134, 24, "rgba(16,185,129,0.22)", "rgba(110,231,183,0.4)", 6);
  text(ctx, lang === "gu" ? "Gujarati Voiceover" : "English Voiceover", W - 337, 29, {
    size: 9.5,
    weight: 700,
    color: "#d1fae5",
    align: "center",
  });

  text(ctx, "advisor@loandesk.org", W - 254, 29, { size: 10, color: "#dbeafe", maxW: 118 });

  card(ctx, W - 128, 13, 56, 24, "rgba(255,255,255,0.16)", "rgba(255,255,255,0.25)", 6);
  text(ctx, "Demo", W - 100, 29, { size: 9.5, weight: 600, color: "#ffffff", align: "center" });

  card(ctx, W - 64, 13, 52, 24, "#ffffff", "#ffffff", 6);
  text(ctx, "Sign out", W - 38, 29, { size: 9.2, weight: 700, color: "#0f172a", align: "center" });

  // 3. Real Loan Desk White Left Sidebar (196px wide, ending above bottom presenter bar)
  const sideW = 196;
  const bottomBarH = 82;
  const bodyH = H - 50 - bottomBarH;
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(0, 50, sideW, bodyH);
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(sideW - 1, 50, 1, bodyH);

  text(ctx, "WORKSPACE MENU", 16, 72, { size: 8.5, weight: 700, color: COLORS.textLight });

  SIDEBAR_ITEMS.forEach((item, idx) => {
    const iy = 84 + idx * 36;
    const isActive =
      item.key === scene.visualKey || (scene.visualKey === "hook" && item.key === "dashboard");
    if (isActive) {
      card(ctx, 10, iy, sideW - 20, 30, COLORS.brandLight, COLORS.brandBorder, 6);
      // Small active indicator bar
      rrect(ctx, 14, iy + 8, 3, 14, 2);
      ctx.fillStyle = COLORS.brandBlue;
      ctx.fill();
    }
    text(ctx, item.label, 24, iy + 19, {
      size: 10.5,
      weight: isActive ? 700 : 500,
      color: isActive ? COLORS.brandBlue : "#334155",
      maxW: sideW - 36,
    });
  });

  // 4. Main Full-Screen Section Area
  const mx = sideW + 18;
  const my = 62;
  const mw = W - sideW - 36;
  const mh = bodyH - 22;

  ctx.save();
  ctx.beginPath();
  ctx.rect(sideW, 50, W - sideW, bodyH);
  ctx.clip();

  // Gentle crisp entrance transition (first 0.35s)
  const enter = Math.min(1, sceneElapsedSec / 0.35);
  const ease = 1 - Math.pow(1 - enter, 3);
  ctx.globalAlpha = 0.25 + 0.75 * ease;
  ctx.translate(0, (1 - ease) * 10);

  switch (scene.visualKey) {
    case "hook":
      drawHookOverview(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "dashboard":
      drawDashboardScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "applications":
      drawApplicationsScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "matching":
      drawMatchingScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "emi":
      drawEmiScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "eligibility":
      drawEligibilityScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "checklist":
      drawChecklistScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "appraisal":
      drawCashflowScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "workflow":
      drawWorkflowScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "report":
      drawLoanReportScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "lenders":
      drawLenderMasterScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "data":
      drawDataExportScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
    case "pricing":
      drawPricingScreen(ctx, mx, my, mw, mh, sceneElapsedSec);
      break;
  }

  ctx.restore();

  // 5. Crisp Bottom Presenter Overlay Bar (strictly English fonts!)
  const by = H - bottomBarH;
  ctx.fillStyle = "rgba(9, 22, 43, 0.97)";
  ctx.fillRect(0, by, W, bottomBarH);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(0, by, W, 1);

  // Scene Badge + Title + English overview caption
  card(ctx, 20, by + 13, 146, 22, "rgba(32,81,154,0.85)", "rgba(147,197,253,0.35)", 5);
  text(ctx, `SCENE ${sceneIdx + 1} / ${totalScenes}  ·  ${scene.sectionLabel}`, 93, by + 27.5, {
    size: 9.2,
    weight: 700,
    color: "#ffffff",
    align: "center",
    maxW: 138,
  });

  text(ctx, scene.titleEn, 178, by + 29, {
    size: 14,
    weight: 700,
    color: "#ffffff",
    maxW: W - 360,
  });

  // Language indicator on right (in crisp English font)
  text(
    ctx,
    lang === "gu" ? "Audio: Gujarati  |  UI: English" : "Audio: English  |  UI: English",
    W - 22,
    by + 28,
    {
      size: 9.8,
      weight: 600,
      color: "#93c5fd",
      align: "right",
    }
  );

  // Subtitle line (clean English overview caption for complete readability & zero canvas glyph issues)
  ctx.font = `400 12px ${FONT_SANS}`;
  const caption =
    lang === "gu"
      ? `${scene.subtitleEn}   (Gujarati voiceover playing)`
      : scene.subtitleEn;
  text(ctx, caption, 20, by + 54, {
    size: 12,
    weight: 400,
    color: "#fef3c7",
    maxW: W - 40,
  });

  // Segmented timeline progress bar
  const segGap = 4;
  const segAreaW = W - 40;
  const segW = (segAreaW - segGap * (totalScenes - 1)) / totalScenes;
  const scenePct = Math.max(0, Math.min(1, sceneElapsedSec / Math.max(0.1, sceneTotalSec)));
  for (let i = 0; i < totalScenes; i++) {
    const sx = 20 + i * (segW + segGap);
    rrect(ctx, sx, H - 15, segW, 5, 2.5);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fill();
    const fill = i < sceneIdx ? 1 : i === sceneIdx ? scenePct : 0;
    if (fill > 0) {
      rrect(ctx, sx, H - 15, Math.max(3, segW * fill), 5, 2.5);
      ctx.fillStyle = COLORS.emeraldAccent;
      ctx.fill();
    }
  }

  ctx.restore();
}
