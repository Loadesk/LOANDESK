export type TutorialLanguage = "en" | "gu";

export type TutorialVisualKey =
  | "hook"
  | "dashboard"
  | "applications"
  | "matching"
  | "emi"
  | "eligibility"
  | "checklist"
  | "appraisal"
  | "workflow"
  | "report"
  | "lenders"
  | "data"
  | "pricing";

export interface TutorialScene {
  id: string;
  order: number;
  durationSec: number;
  timestamp: string;
  visualKey: TutorialVisualKey;
  sectionLabel: string;
  sectionLabelGu: string;
  badgeEn: string;
  badgeGu: string;
  titleEn: string;
  titleGu: string;
  subtitleEn: string;
  subtitleGu: string;
  bulletsEn: string[];
  bulletsGu: string[];
  voiceoverEn: string;
  voiceoverGu: string;
  cardMetrics: Array<{ label: string; value: string }>;
  cardMetricsGu: Array<{ label: string; value: string }>;
  cardRows: string[];
  cardRowsGu: string[];
}

export const TUTORIAL_SCENES: TutorialScene[] = [
  {
    id: "hook",
    order: 1,
    durationSec: 15,
    timestamp: "0:00 – 0:15",
    visualKey: "hook",
    sectionLabel: "Loan Desk",
    sectionLabelGu: "લોન ડેસ્ક",
    badgeEn: "FOR EVERY DSA & LOAN CONSULTANT",
    badgeGu: "દરેક DSA અને લોન સલાહકાર માટે",
    titleEn: "Stop Losing Loan Deals to Spreadsheets & Wrong Logins",
    titleGu: "એક્સેલ શીટ અને ખોટા લોગિનને લીધે લોન કેસ ગુમાવવાનું બંધ કરો",
    subtitleEn:
      "Loan Desk gives you every tool from first enquiry to final bank disbursal and payout — in one cloud workspace.",
    subtitleGu:
      "પહેલી પૂછપરછથી લઈને ફાઇનલ ડિસ્બર્સલ અને કમિશન પેઆઉટ સુધીનાં બધાં સાધનો — એક જ સુરક્ષિત ઓનલાઇન પ્લેટફોર્મમાં.",
    bulletsEn: [
      "Replace scattered WhatsApp files and messy Excel sheets",
      "Match the right bank before login to protect client CIBIL",
      "Close more sanctions with bank-ready Loan Report PDFs",
    ],
    bulletsGu: [
      "અસ્તવ્યસ્ત વોટ્સએપ ફાઇલો અને એક્સેલ શીટની ઝંઝટમાંથી છુટકારો",
      "લોગિન પહેલાં સાચી બેંક પસંદ કરીને ગ્રાહકનો સિબિલ સ્કોર બચાવો",
      "બેંક-રેડી લોન રિપોર્ટ PDF સાથે વધુ અને ઝડપી મંજૂરી મેળવો",
    ],
    voiceoverEn:
      "Still tracking loan files across Excel sheets and WhatsApp chats? Every wrong login hurts your client's CIBIL score and costs you disbursal. Welcome to Loan Desk — the complete digital office built for DSAs and loan advisors.",
    voiceoverGu:
      "શું તમે હજુ પણ એક્સેલ શીટ અને વોટ્સએપ ચેટમાં લોન ફાઇલો સાચવો છો? એક ખોટું લોગિન તમારા ગ્રાહકનો સિબિલ સ્કોર બગાડે છે અને તમારી મહેનત પર પાણી ફેરવે છે. સ્વાગત છે લોન ડેસ્કમાં — ખાસ DSA અને લોન સલાહકારો માટે બનાવેલી સંપૂર્ણ ડિજિટલ ઓફિસ.",
    cardMetrics: [
      { label: "App Modules", value: "12" },
      { label: "Free Trial", value: "7 Days" },
      { label: "Monthly", value: "₹999" },
      { label: "Yearly", value: "₹9,999" },
    ],
    cardMetricsGu: [
      { label: "કુલ મોડ્યુલ", value: "12" },
      { label: "મફત ટ્રાયલ", value: "7 દિવસ" },
      { label: "માસિક પ્લાન", value: "₹999" },
      { label: "વાર્ષિક પ્લાન", value: "₹9,999" },
    ],
    cardRows: [
      "Dashboard & Live Pipeline",
      "Smart Lender Matching",
      "EMI, FOIR, LTV & ITR Back-Working",
      "Cashflow & Payout Ledger",
    ],
    cardRowsGu: [
      "ડેશબોર્ડ અને લાઇવ પાઇપલાઇન",
      "સ્માર્ટ બેંક અને લેન્ડર મેચિંગ",
      "EMI, FOIR, LTV અને ITR બેક-વર્કિંગ",
      "કેશફ્લો અને કમિશન પેઆઉટ હિસાબ",
    ],
  },
  {
    id: "dashboard",
    order: 2,
    durationSec: 14,
    timestamp: "0:15 – 0:29",
    visualKey: "dashboard",
    sectionLabel: "Dashboard",
    sectionLabelGu: "ડેશબોર્ડ",
    badgeEn: "SECTION 01 · DASHBOARD",
    badgeGu: "વિભાગ 01 · ડેશબોર્ડ",
    titleEn: "Dashboard — Your Entire Pipeline in One Glance",
    titleGu: "ડેશબોર્ડ — તમારી આખી લોન પાઇપલાઇન એક જ નજરમાં",
    subtitleEn:
      "Monitor live file counts, requested amounts, sanctions, and disbursed volume every morning.",
    subtitleGu:
      "દરરોજ સવારે ચાલુ ફાઇલોની સંખ્યા, માંગેલી રકમ, મંજૂર થયેલી લોન અને ડિસ્બર્સ થયેલો બિઝનેસ તરત જુઓ.",
    bulletsEn: [
      "Live breakdown of Leads, Docs Pending, Sanctioned & Disbursed",
      "Spotting stalled applications early speeds up closings",
      "Works smoothly on laptop, tablet, and full-screen view",
    ],
    bulletsGu: [
      "નવી લીડ, બાકી ડોક્યુમેન્ટ, મંજૂરી અને ડિસ્બર્સલની લાઇવ વિગત",
      "અટકેલી અરજીઓ સમયસર ઓળખીને ઝડપી ફોલો-અપ લો",
      "લેપટોપ, ટેબ્લેટ અને ફુલ-સ્ક્રીન વ્યૂમાં સરળતાથી ચાલે છે",
    ],
    voiceoverEn:
      "First up is the Dashboard. The moment you log in, see your active files, total requested volume, sanctioned amount, and disbursed business in real time — no manual spreadsheets required.",
    voiceoverGu:
      "સૌથી પહેલાં આવે છે ડેશબોર્ડ. લોગિન કરતાં જ તમારી બધી ચાલુ ફાઇલો, કુલ માંગેલી રકમ, મંજૂર થયેલી લોન અને ડિસ્બર્સ થયેલો બિઝનેસ તરત દેખાય છે — હવે હાથેથી હિસાબ કરવાની કોઈ જરૂર નથી.",
    cardMetrics: [
      { label: "Active Files", value: "24" },
      { label: "Requested", value: "₹4.82 Cr" },
      { label: "Sanctioned", value: "₹2.15 Cr" },
      { label: "Disbursed", value: "₹1.48 Cr" },
    ],
    cardMetricsGu: [
      { label: "ચાલુ ફાઇલો", value: "24" },
      { label: "માંગેલી રકમ", value: "₹4.82 Cr" },
      { label: "મંજૂર રકમ", value: "₹2.15 Cr" },
      { label: "ડિસ્બર્સલ", value: "₹1.48 Cr" },
    ],
    cardRows: [
      "Logged In — 72% Pipeline Active",
      "Sanctioned — 54% Conversion Rate",
      "Docs Pending — 36% Follow-up Due",
    ],
    cardRowsGu: [
      "લોગિન થયેલી ફાઇલો — 72% પાઇપલાઇન સક્રિય",
      "મંજૂર થયેલા કેસ — 54% સફળતા દર",
      "બાકી ડોક્યુમેન્ટ — 36% ફોલો-અપ બાકી",
    ],
  },
  {
    id: "applications",
    order: 3,
    durationSec: 15,
    timestamp: "0:29 – 0:44",
    visualKey: "applications",
    sectionLabel: "Customer & Application",
    sectionLabelGu: "ગ્રાહક અને અરજીઓ",
    badgeEn: "SECTION 02 · CUSTOMER & APPLICATION",
    badgeGu: "વિભાગ 02 · ગ્રાહક અને અરજીઓ",
    titleEn: "Customer & Application — Organized Borrower CRM",
    titleGu: "ગ્રાહક અને અરજીઓ — વ્યવસ્થિત ગ્રાહક રેકોર્ડ",
    subtitleEn:
      "Keep applicant name, mobile, PAN, constitution, loan type, lender, CIBIL, income, and notes securely in one place.",
    subtitleGu:
      "ગ્રાહકનું નામ, મોબાઇલ, PAN, લોનનો પ્રકાર, બેંક, સિબિલ, આવક અને નોંધ — બધું એક જ જગ્યાએ સુરક્ષિત.",
    bulletsEn: [
      "Supports Salaried, Self-Employed, Partnership, LLP & Pvt Ltd",
      "Fast search, stage filter, edit, and direct WhatsApp summary sharing",
      "Strict account privacy — every DSA sees only their own clients",
    ],
    bulletsGu: [
      "નોકરિયાત, ધંધાદારી, ભાગીદારી પેઢી, LLP અને પ્રાઇવેટ લિમિટેડ સપોર્ટ",
      "ઝડપી સર્ચ, સ્ટેજ ફિલ્ટર અને સીધી વોટ્સએપ લોન શેરિંગ સુવિધા",
      "સંપૂર્ણ ગોપનીયતા — દરેક DSA ને ફક્ત પોતાના જ ગ્રાહકો દેખાય છે",
    ],
    voiceoverEn:
      "In Customer and Application, manage every borrower record neatly — from PAN and mobile to requested amount, interest rate, tenure, and CIBIL score. Your client data stays completely private to your account.",
    voiceoverGu:
      "ગ્રાહક અને અરજીઓ વિભાગમાં દરેક ગ્રાહકનો રેકોર્ડ વ્યવસ્થિત સાચવો — PAN અને મોબાઇલથી લઈને લોન રકમ, વ્યાજ દર, મુદત અને સિબિલ સ્કોર સુધી. સાથે જ એક ક્લિકમાં વોટ્સએપ પર EMI વિગત મોકલો. તમારો બધો ડેટા સંપૂર્ણ સુરક્ષિત અને ખાનગી રહે છે.",
    cardMetrics: [
      { label: "Total Clients", value: "128" },
      { label: "Avg CIBIL", value: "748" },
      { label: "Loan Types", value: "20" },
      { label: "Privacy", value: "Private" },
    ],
    cardMetricsGu: [
      { label: "કુલ ગ્રાહકો", value: "128" },
      { label: "સરેરાશ સિબિલ", value: "748" },
      { label: "લોન પ્રકાર", value: "20" },
      { label: "સુરક્ષા", value: "ખાનગી" },
    ],
    cardRows: [
      "Patel Engineering · LAP ₹75L · Sanctioned",
      "Rakesh M. Shah · Home Loan ₹42L · Logged In",
      "Shreeji Traders · Business Loan ₹18L · Docs Pending",
    ],
    cardRowsGu: [
      "પટેલ એન્જિનિયરિંગ · LAP ₹75L · મંજૂર",
      "રાકેશ એમ. શાહ · હોમ લોન ₹42L · લોગિન",
      "શ્રીજી ટ્રેડર્સ · બિઝનેસ લોન ₹18L · ડોક્યુમેન્ટ બાકી",
    ],
  },
  {
    id: "matching",
    order: 4,
    durationSec: 18,
    timestamp: "0:44 – 1:02",
    visualKey: "matching",
    sectionLabel: "Lender Matching",
    sectionLabelGu: "લેન્ડર મેચિંગ",
    badgeEn: "SECTION 03 · LENDER MATCHING",
    badgeGu: "વિભાગ 03 · લેન્ડર મેચિંગ",
    titleEn: "Lender Matching — Pick the Winning Bank Before Login",
    titleGu: "લેન્ડર મેચિંગ — લોગિન પહેલાં સાચી બેંક પસંદ કરો",
    subtitleEn:
      "Enter income, existing EMI, CIBIL, ticket size, and property details to rank Eligible and Conditional lenders instantly.",
    subtitleGu:
      "આવક, ચાલુ EMI, સિબિલ, લોન રકમ અને પ્રોપર્ટી વિગત નાખો — કઈ બેંકમાં લોન પાસ થશે તે તરત જાણો.",
    bulletsEn: [
      "Auto-checks CIBIL, FOIR, LTV, vintage & loan product policies",
      "Shows clear pass/fail reasons for every bank & NBFC",
      "Convert any top match straight into a Customer Application",
    ],
    bulletsGu: [
      "સિબિલ, FOIR, LTV, ધંધાની ઉંમર અને બેંક પોલિસી ઓટો-ચેક થાય છે",
      "દરેક બેંક અને NBFC માટે પાત્રતાનું સ્પષ્ટ કારણ દેખાય છે",
      "પસંદ કરેલી બેંક પરથી એક ક્લિકમાં સીધી અરજી બનાવો",
    ],
    voiceoverEn:
      "Lender Matching is every DSA's superpower. Enter your client's income, existing EMI, CIBIL, and property value. Loan Desk instantly ranks which banks are Eligible or Conditional — with exact reasons — and lets you create an application in one click.",
    voiceoverGu:
      "લેન્ડર મેચિંગ એ દરેક DSA ની સૌથી મોટી તાકાત છે. ગ્રાહકની આવક, ચાલુ EMI, સિબિલ સ્કોર અને પ્રોપર્ટીની કિંમત નાખો. લોન ડેસ્ક તરત જ બતાવે છે કે કઈ બેંકમાં કેસ સરળતાથી પાસ થશે અને કઈ બેંકમાં શરતી મંજૂરી મળશે — તે પણ ચોક્કસ કારણો સાથે.",
    cardMetrics: [
      { label: "Top Match", value: "96/100" },
      { label: "HDFC ROI", value: "8.75%" },
      { label: "FOIR Check", value: "54%" },
      { label: "Max LTV", value: "75%" },
    ],
    cardMetricsGu: [
      { label: "ટોપ મેચ", value: "96/100" },
      { label: "HDFC વ્યાજ", value: "8.75%" },
      { label: "FOIR ચેક", value: "54%" },
      { label: "મહત્તમ LTV", value: "75%" },
    ],
    cardRows: [
      "HDFC Bank · Eligible · CIBIL, FOIR & LTV Pass",
      "ICICI Bank · Eligible · Income & Vintage Met",
      "HDB Financial · Conditional · Valuation Check",
    ],
    cardRowsGu: [
      "HDFC બેંક · પાત્ર · સિબિલ, FOIR અને LTV પાસ",
      "ICICI બેંક · પાત્ર · આવક અને અનુભવ યોગ્ય",
      "HDB ફાઇનાન્શિયલ · શરતી · વેલ્યુએશન ચકાસણી",
    ],
  },
  {
    id: "emi",
    order: 5,
    durationSec: 13,
    timestamp: "1:02 – 1:15",
    visualKey: "emi",
    sectionLabel: "EMI Calculation",
    sectionLabelGu: "EMI ગણતરી",
    badgeEn: "SECTION 04 · EMI CALCULATION",
    badgeGu: "વિભાગ 04 · EMI ગણતરી",
    titleEn: "EMI Calculation — Instant Figures During Client Calls",
    titleGu: "EMI ગણતરી — ગ્રાહક સાથે ફોન પર જ સચોટ હિસાબ",
    subtitleEn:
      "Calculate monthly EMI, total interest, and total repayment across any loan amount, rate, and tenure.",
    subtitleGu:
      "કોઈપણ લોન રકમ, વ્યાજ દર અને મુદત માટે માસિક EMI, કુલ વ્યાજ અને કુલ ચુકવણી સેકન્ડોમાં ગણો.",
    bulletsEn: [
      "Clean principal vs total interest breakdown",
      "Compare tenure options side-by-side for borrowers",
      "Fast, mobile-friendly calculator during field visits",
    ],
    bulletsGu: [
      "મૂળ રકમ અને કુલ વ્યાજનો સ્પષ્ટ તફાવત તરત જુઓ",
      "અલગ-અલગ મુદત અને વ્યાજ દરની સરળ સરખામણી કરો",
      "ફિલ્ડ વિઝિટ વખતે મોબાઇલમાં પણ ઝડપી ગણતરી",
    ],
    voiceoverEn:
      "With EMI Calculation, answer client affordability questions live on the phone. See exact monthly EMI, total interest payable, and total repayment instantly for any tenure or interest rate.",
    voiceoverGu:
      "EMI ગણતરીથી ગ્રાહક સાથે ફોન પર વાત કરતાં-કરતાં જ તરત સચોટ જવાબ આપો. કોઈપણ મુદત કે વ્યાજ દર માટે માસિક હપ્તો, કુલ વ્યાજ અને કુલ ભરવાપાત્ર રકમ સેકન્ડોમાં જુઓ.",
    cardMetrics: [
      { label: "Loan Amount", value: "₹50 L" },
      { label: "Rate & Tenure", value: "9% · 15Y" },
      { label: "Monthly EMI", value: "₹50,713" },
      { label: "Total Interest", value: "₹41.28 L" },
    ],
    cardMetricsGu: [
      { label: "લોન રકમ", value: "₹50 L" },
      { label: "દર અને મુદત", value: "9% · 15વર્ષ" },
      { label: "માસિક EMI", value: "₹50,713" },
      { label: "કુલ વ્યાજ", value: "₹41.28 L" },
    ],
    cardRows: [
      "10 Years Tenure — ₹63,338 / mo",
      "15 Years Tenure — ₹50,713 / mo",
      "20 Years Tenure — ₹44,986 / mo",
    ],
    cardRowsGu: [
      "10 વર્ષની મુદત — ₹63,338 / મહિને",
      "15 વર્ષની મુદત — ₹50,713 / મહિને",
      "20 વર્ષની મુદત — ₹44,986 / મહિને",
    ],
  },
  {
    id: "eligibility",
    order: 6,
    durationSec: 17,
    timestamp: "1:15 – 1:32",
    visualKey: "eligibility",
    sectionLabel: "Eligibility & Ratios",
    sectionLabelGu: "પાત્રતા અને રેશિયો",
    badgeEn: "SECTION 05 · ELIGIBILITY & RATIOS",
    badgeGu: "વિભાગ 05 · પાત્રતા અને રેશિયો",
    titleEn: "Eligibility, FOIR, LTV & Balance Sheet ITR Back-Working",
    titleGu: "પાત્રતા, FOIR, LTV અને બેલેન્સ શીટ ITR બેક-વર્કિંગ",
    subtitleEn:
      "Check max eligible loan, FOIR/LTV ratios, and run Balance Sheet EMI calculations with Total Assets, Liabilities & Profit.",
    subtitleGu:
      "મહત્તમ લોન ક્ષમતા, FOIR અને LTV રેશિયો, તેમજ કુલ મિલકત, જવાબદારી અને નફા પરથી બેલેન્સ શીટ EMI ગણતરી.",
    bulletsEn: [
      "Includes Total Assets, Total Liabilities & Profit of the period",
      "Supports bank statement & ITR obligation back-working",
      "Verify true borrowing capacity before submitting to banks",
    ],
    bulletsGu: [
      "કુલ મિલકત, કુલ જવાબદારી અને સમયગાળાના નફાની સચોટ ગણતરી",
      "બેંક સ્ટેટમેન્ટ અને ITR આધારિત લોન બેક-વર્કિંગ સપોર્ટ",
      "બેંકમાં ફાઇલ મૂકતાં પહેલાં ગ્રાહકની સાચી લોન ક્ષમતા ચકાસો",
    ],
    voiceoverEn:
      "Next is Eligibility and Ratios. Calculate FOIR, LTV, and maximum loan eligibility — plus full ITR back-working including Balance Sheet EMI using Total Assets, Total Liabilities, and Profit of that period.",
    voiceoverGu:
      "હવે આવે છે પાત્રતા અને રેશિયો વિભાગ. અહીં FOIR, LTV અને મહત્તમ લોન ક્ષમતા ગણો. સાથે જ કુલ મિલકત, કુલ જવાબદારી અને સમયગાળાના નફાનો ઉપયોગ કરીને બેલેન્સ શીટ EMI અને ITR બેક-વર્કિંગ પણ સરળતાથી કરો.",
    cardMetrics: [
      { label: "FOIR Ratio", value: "52.4%" },
      { label: "Total Assets", value: "₹1.80 Cr" },
      { label: "Liabilities", value: "₹68 L" },
      { label: "Period Profit", value: "₹24.5 L" },
    ],
    cardMetricsGu: [
      { label: "FOIR રેશિયો", value: "52.4%" },
      { label: "કુલ મિલકત", value: "₹1.80 Cr" },
      { label: "કુલ જવાબદારી", value: "₹68 L" },
      { label: "સમયગાળાનો નફો", value: "₹24.5 L" },
    ],
    cardRows: [
      "ITR Back-Working · Obligations Extracted",
      "Balance Sheet EMI · Net Worth Checked",
      "LTV Margin · Verified for Secured Loans",
    ],
    cardRowsGu: [
      "ITR બેક-વર્કિંગ · ચાલુ લોન હપ્તાની ગણતરી",
      "બેલેન્સ શીટ EMI · નેટ વર્થ ચકાસણી",
      "LTV માર્જિન · સિક્યોર્ડ લોન માટે ચકાસાયેલું",
    ],
  },
  {
    id: "checklist",
    order: 7,
    durationSec: 13,
    timestamp: "1:32 – 1:45",
    visualKey: "checklist",
    sectionLabel: "Document Checklist",
    sectionLabelGu: "ડોક્યુમેન્ટ ચેકલિસ્ટ",
    badgeEn: "SECTION 06 · DOCUMENT CHECKLIST",
    badgeGu: "વિભાગ 06 · ડોક્યુમેન્ટ ચેકલિસ્ટ",
    titleEn: "Document Checklist — Zero Missing Papers",
    titleGu: "ડોક્યુમેન્ટ ચેકલિસ્ટ — હવે એક પણ કાગળ બાકી નહીં રહે",
    subtitleEn:
      "Standardized KYC, income, bank statement, and property document checklists by loan product.",
    subtitleGu:
      "દરેક લોન પ્રકાર પ્રમાણે તૈયાર KYC, આવકના પુરાવા, બેંક સ્ટેટમેન્ટ અને પ્રોપર્ટી કાગળોની યાદી.",
    bulletsEn: [
      "Tick off documents as clients share them",
      "Avoid login rejections due to incomplete files",
      "Keep every team member aligned on required papers",
    ],
    bulletsGu: [
      "ગ્રાહક જે કાગળ મોકલે તેને તરત ટિક કરીને ટ્રેક કરો",
      "અધૂરી ફાઇલને કારણે થતું લોગિન રિજેક્શન અટકાવો",
      "પહેલી જ વખતમાં સંપૂર્ણ અને તૈયાર ફાઇલ બેંકમાં જમા કરો",
    ],
    voiceoverEn:
      "Never delay a sanction over one missing document. Document Checklist keeps KYC, ITRs, bank statements, and property papers organized so every file gets logged in complete.",
    voiceoverGu:
      "માત્ર એક કાગળ બાકી રહી જવાથી કોઈ લોન અટકવી ન જોઈએ. ડોક્યુમેન્ટ ચેકલિસ્ટમાં KYC, ITR, બેંક સ્ટેટમેન્ટ અને પ્રોપર્ટીના કાગળો વ્યવસ્થિત ચકાસો અને પૂરેપૂરી ફાઇલ લોગિન કરો.",
    cardMetrics: [
      { label: "KYC Pack", value: "100%" },
      { label: "Income Docs", value: "3/3" },
      { label: "Bank Stmt", value: "12 Mo" },
      { label: "Missing", value: "0" },
    ],
    cardMetricsGu: [
      { label: "KYC ફાઇલ", value: "100%" },
      { label: "આવક પુરાવા", value: "3/3" },
      { label: "બેંક સ્ટેટમેન્ટ", value: "12 મહિના" },
      { label: "બાકી કાગળ", value: "0" },
    ],
    cardRows: [
      "✓ PAN & Aadhaar Card (Applicant + Co-Applicant)",
      "✓ Last 3 Years ITR + Balance Sheet",
      "✓ 12 Months Bank Statement PDF",
    ],
    cardRowsGu: [
      "✓ PAN અને આધાર કાર્ડ (અરજદાર અને સહ-અરજદાર)",
      "✓ છેલ્લા 3 વર્ષના ITR અને બેલેન્સ શીટ",
      "✓ 12 મહિનાનું બેંક સ્ટેટમેન્ટ PDF",
    ],
  },
  {
    id: "appraisal",
    order: 8,
    durationSec: 15,
    timestamp: "1:45 – 2:00",
    visualKey: "appraisal",
    sectionLabel: "Cashflow & Payout",
    sectionLabelGu: "કેશફ્લો અને પેઆઉટ",
    badgeEn: "SECTION 07 · CASHFLOW & PAYOUT",
    badgeGu: "વિભાગ 07 · કેશફ્લો અને પેઆઉટ",
    titleEn: "Cashflow & Payout — Track Every Rupee of Commission",
    titleGu: "કેશફ્લો અને પેઆઉટ — દરેક કમિશન રૂપિયાનો પાકો હિસાબ",
    subtitleEn:
      "Log lender payouts, sub-DSA commission splits, and office expenses to know your real net profit.",
    subtitleGu:
      "બેંક પેઆઉટ, સબ-DSA કમિશન અને ઓફિસ ખર્ચ નોંધો અને તમારો સાચો માસિક ચોખ્ખો નફો જાણો.",
    bulletsEn: [
      "Separate Inflow (payouts/commissions) and Outflow (expenses)",
      "Instant net profit calculation every month",
      "Never lose track of pending bank disbursements or payouts",
    ],
    bulletsGu: [
      "આવક એટલે કે કમિશન અને ખર્ચ એટલે કે ઓફિસ તથા સબ-DSA ની અલગ નોંધ",
      "દર મહિનાનો ચોખ્ખો નફો ઓટોમેટિક ગણાઈને મળે છે",
      "ડિસ્બર્સલ પછી બાકી રહેલું કમિશન ક્યારેય ચૂકશો નહીં",
    ],
    voiceoverEn:
      "With Cashflow and Payout, every rupee counts. Record bank commission inflows alongside sub-DSA splits and office expenses to see your real net business profit clearly.",
    voiceoverGu:
      "કેશફ્લો અને પેઆઉટ વિભાગમાં તમારા દરેક રૂપિયાનો પાકો હિસાબ રહે છે. બેંકમાંથી મળેલું કમિશન, સબ-DSA ને ચૂકવેલો ભાગ અને ઓફિસ ખર્ચ નોંધો — અને તમારો સાચો ચોખ્ખો નફો તરત જુઓ.",
    cardMetrics: [
      { label: "Inflow", value: "₹1,45,000" },
      { label: "Outflow", value: "₹38,500" },
      { label: "Net Profit", value: "₹1,06,500" },
      { label: "Margin", value: "73.4%" },
    ],
    cardMetricsGu: [
      { label: "કુલ આવક", value: "₹1,45,000" },
      { label: "કુલ ખર્ચ", value: "₹38,500" },
      { label: "ચોખ્ખો નફો", value: "₹1,06,500" },
      { label: "નફાનું માર્જિન", value: "73.4%" },
    ],
    cardRows: [
      "+ ₹62,000 · HDFC Home Loan Commission",
      "- ₹25,000 · LAP Sub-DSA Split",
      "+ ₹83,000 · Business Loan Bank Payout",
    ],
    cardRowsGu: [
      "+ ₹62,000 · HDFC હોમ લોન કમિશન",
      "- ₹25,000 · LAP સબ-DSA ચુકવણી",
      "+ ₹83,000 · બિઝનેસ લોન બેંક પેઆઉટ",
    ],
  },
  {
    id: "workflow",
    order: 9,
    durationSec: 14,
    timestamp: "2:00 – 2:14",
    visualKey: "workflow",
    sectionLabel: "Workflow Tracker",
    sectionLabelGu: "વર્કફ્લો ટ્રેકર",
    badgeEn: "SECTION 08 · WORKFLOW TRACKER",
    badgeGu: "વિભાગ 08 · વર્કફ્લો ટ્રેકર",
    titleEn: "Workflow Tracker — Move Cases From Lead to Disbursed",
    titleGu: "વર્કફ્લો ટ્રેકર — લીડથી ડિસ્બર્સલ સુધી લાઇવ ટ્રેકિંગ",
    subtitleEn:
      "Update every loan application stage cleanly across Lead, Intake, Docs Pending, Logged In, Sanctioned & Disbursed.",
    subtitleGu:
      "લીડ, ઇનટેક, ડોક્યુમેન્ટ બાકી, લોગિન, મંજૂર અને ડિસ્બર્સ — દરેક તબક્કા પર સરળ નજર.",
    bulletsEn: [
      "Visual stage progression keeps every file moving",
      "Quick one-click status updates & WhatsApp client updates",
      "Focus daily energy on cases closest to payout",
    ],
    bulletsGu: [
      "દરેક તબક્કાના સ્પષ્ટ વ્યૂથી ફાઇલની ગતિ જળવાઈ રહે છે",
      "બેંક કોલ પછી એક ક્લિકમાં સ્ટેટસ અપડેટ અને વોટ્સએપ મેસેજ",
      "ડિસ્બર્સલની નજીક રહેલા કેસો પર તરત ધ્યાન આપો",
    ],
    voiceoverEn:
      "Workflow Tracker lets you move cases smoothly from Lead and Intake through Docs Pending, Logged In, Sanctioned, and finally Disbursed — keeping your whole pipeline moving fast.",
    voiceoverGu:
      "વર્કફ્લો ટ્રેકર દ્વારા દરેક કેસને લીડથી લઈને ઇનટેક, ડોક્યુમેન્ટ બાકી, લોગિન, મંજૂરી અને ફાઇનલ ડિસ્બર્સલ સુધી સરળતાથી આગળ વધારો — અને ગ્રાહકને વોટ્સએપ પર તરત અપડેટ મોકલો.",
    cardMetrics: [
      { label: "Stages", value: "7" },
      { label: "Docs Pending", value: "5" },
      { label: "Sanctioned", value: "6" },
      { label: "Disbursed", value: "9" },
    ],
    cardMetricsGu: [
      { label: "કુલ તબક્કા", value: "7" },
      { label: "ડોક્યુમેન્ટ બાકી", value: "5" },
      { label: "મંજૂર કેસ", value: "6" },
      { label: "ડિસ્બર્સ કેસ", value: "9" },
    ],
    cardRows: [
      "Lead → Intake → Docs Pending",
      "Logged In → Sanctioned → Disbursed",
      "One-click Stage Progression",
    ],
    cardRowsGu: [
      "લીડ → ઇનટેક → ડોક્યુમેન્ટ બાકી",
      "લોગિન → મંજૂર → ડિસ્બર્સ",
      "એક ક્લિકમાં સ્ટેટસ બદલવાની સુવિધા",
    ],
  },
  {
    id: "report",
    order: 10,
    durationSec: 18,
    timestamp: "2:14 – 2:32",
    visualKey: "report",
    sectionLabel: "Loan Report",
    sectionLabelGu: "લોન રિપોર્ટ PDF",
    badgeEn: "SECTION 09 · LOAN REPORT PDF",
    badgeGu: "વિભાગ 09 · લોન રિપોર્ટ PDF",
    titleEn: "Loan Report — Crisp Bank-Ready PDFs With Co-Applicants",
    titleGu: "લોન રિપોર્ટ — DSA નામ અને સહ-અરજદાર સાથે પ્રોફેશનલ PDF",
    subtitleEn:
      "Features your DSAs Name header, dedicated Co-Applicant tabs (Personal, Address, Requested Loan), and compact pages with zero blank space.",
    subtitleGu:
      "હેડરમાં તમારા DSA નું નામ, અલગ સહ-અરજદાર ટેબ (અંગત વિગત, સરનામું, લોન વિગત) અને ખાલી જગ્યા વગરના સ્વચ્છ PDF પેજ.",
    bulletsEn: [
      "Branded header displaying your DSAs Name cleanly",
      "Add multiple Co-Applicants with complete loan details",
      "Downloads compact PDF & shares repayment schedule on WhatsApp",
    ],
    bulletsGu: [
      "હેડરમાં તમારા DSA નું નામ અને પ્રોફેશનલ બ્રાન્ડિંગ",
      "એકથી વધુ સહ-અરજદારો ઉમેરવાની અલગ સુવિધા",
      "ખાલી જગ્યા વગરની સ્વચ્છ PDF અને વોટ્સએપ શેડ્યૂલ શેરિંગ",
    ],
    voiceoverEn:
      "Our standout feature: Loan Report PDF Generator. Add your DSAs Name right on the header, fill borrower, income, collateral, and reference details, add multiple Co-Applicants with Personal, Address, and Requested Loan tabs, and generate a crisp, compact PDF with zero wasted blank space.",
    voiceoverGu:
      "હવે જુઓ અમારું સૌથી ખાસ ફીચર — લોન રિપોર્ટ PDF જનરેટર. હેડરમાં તમારા DSA નું નામ લખો, અરજદાર અને સહ-અરજદારોની બધી વિગતો અલગ ટેબમાં ભરો, અને ખાલી જગ્યા વગરની સ્વચ્છ, પ્રિન્ટ માટે તૈયાર PDF તરત ડાઉનલોડ કરો.",
    cardMetrics: [
      { label: "Header", value: "DSAs Name" },
      { label: "Co-Apps", value: "Multi-Tab" },
      { label: "Layout", value: "Compact" },
      { label: "Output", value: "PDF" },
    ],
    cardMetricsGu: [
      { label: "હેડર", value: "DSA નામ" },
      { label: "સહ-અરજદાર", value: "મલ્ટી-ટેબ" },
      { label: "લેઆઉટ", value: "કોમ્પેક્ટ" },
      { label: "ફોર્મેટ", value: "PDF" },
    ],
    cardRows: [
      "Applicant Form · Complete KYC & Income",
      "Co-Applicant Tabs · Personal, Address, Loan",
      "Zero Excess Blank Space · Print Ready",
    ],
    cardRowsGu: [
      "અરજદાર ફોર્મ · સંપૂર્ણ KYC અને આવક વિગત",
      "સહ-અરજદાર ટેબ · અંગત, સરનામું અને લોન",
      "વધારાની ખાલી જગ્યા વગર · પ્રિન્ટ માટે તૈયાર",
    ],
  },
  {
    id: "lenders",
    order: 11,
    durationSec: 13,
    timestamp: "2:32 – 2:45",
    visualKey: "lenders",
    sectionLabel: "Lender Master",
    sectionLabelGu: "લેન્ડર માસ્ટર",
    badgeEn: "SECTION 10 · LENDER MASTER",
    badgeGu: "વિભાગ 10 · લેન્ડર માસ્ટર",
    titleEn: "Lender Master — Searchable Bank & NBFC Policy Directory",
    titleGu: "લેન્ડર માસ્ટર — બેંક અને NBFC પોલિસીની સર્ચેબલ ડિરેક્ટરી",
    subtitleEn:
      "Instant search filter by company or lender name to inspect CIBIL, ROI, FOIR, LTV & property norms.",
    subtitleGu:
      "કંપની અથવા બેંકના નામથી તરત સર્ચ કરો અને સિબિલ, વ્યાજ દર, FOIR, LTV તેમજ પ્રોપર્ટી નિયમો જુઓ.",
    bulletsEn: [
      "Fast company / lender name search filter",
      "Centralized policy sheet for every advisor",
      "Always accurate criteria before pitching to clients",
    ],
    bulletsGu: [
      "કંપની કે બેંકના નામથી ઝડપી સર્ચ ફિલ્ટર",
      "બધા સલાહકારો માટે એક જ અપડેટેડ પોલિસી લિસ્ટ",
      "ગ્રાહકને લોન સમજાવતાં પહેલાં સચોટ માહિતી હાથવગી",
    ],
    voiceoverEn:
      "Need to verify a bank policy fast? Lender Master lets you search any company or lender name instantly and view CIBIL, rate, FOIR, and LTV rules in one organized table.",
    voiceoverGu:
      "બેંકની પોલિસી તરત ચકાસવી છે? લેન્ડર માસ્ટરમાં કોઈપણ બેંક કે NBFC નું નામ સર્ચ કરો અને તેના સિબિલ, વ્યાજ દર, FOIR અને LTV નિયમો એક જ વ્યવસ્થિત ટેબલમાં તરત જોઈ લો.",
    cardMetrics: [
      { label: "Search", value: "Instant" },
      { label: "Banks", value: "Master" },
      { label: "Policies", value: "FOIR/LTV" },
      { label: "Updates", value: "Live" },
    ],
    cardMetricsGu: [
      { label: "સર્ચ", value: "તાત્કાલિક" },
      { label: "બેંક યાદી", value: "માસ્ટર" },
      { label: "પોલિસી", value: "FOIR/LTV" },
      { label: "અપડેટ", value: "લાઇવ" },
    ],
    cardRows: [
      "HDFC Bank · Min CIBIL 700 · Max FOIR 65%",
      "ICICI Bank · Min CIBIL 700 · LTV up to 80%",
      "Bajaj Finserv · LAP / BL · Fast Sanction",
    ],
    cardRowsGu: [
      "HDFC બેંક · ઓછામાં ઓછો સિબિલ 700 · FOIR 65%",
      "ICICI બેંક · ઓછામાં ઓછો સિબિલ 700 · LTV 80%",
      "બજાજ ફિનસર્વ · LAP અને બિઝનેસ લોન · ઝડપી મંજૂરી",
    ],
  },
  {
    id: "data",
    order: 12,
    durationSec: 12,
    timestamp: "2:45 – 2:57",
    visualKey: "data",
    sectionLabel: "Data & Export",
    sectionLabelGu: "ડેટા અને બેકઅપ",
    badgeEn: "SECTION 11 · DATA & EXPORT",
    badgeGu: "વિભાગ 11 · ડેટા અને બેકઅપ",
    titleEn: "Data & Export — Always Own Your Business Backup",
    titleGu: "ડેટા અને બેકઅપ — તમારા બિઝનેસ ડેટા પર તમારો પૂરો હક",
    subtitleEn:
      "Download a complete JSON backup of your applications, cashflows, and lender snapshot anytime — or restore in one click.",
    subtitleGu:
      "ગમે ત્યારે તમારી બધી અરજીઓ અને કેશફ્લોનો JSON બેકઅપ ડાઉનલોડ કરો અથવા એક ક્લિકમાં રિસ્ટોર કરો.",
    bulletsEn: [
      "Export your full workspace anytime, even after trial expiry",
      "Simple JSON restore protects against accidental loss",
      "Cloud-synced and safely backed up for peace of mind",
    ],
    bulletsGu: [
      "ટ્રાયલ પૂરું થયા પછી પણ તમારો બેકઅપ ડાઉનલોડ કરી શકો છો",
      "એક ક્લિકમાં JSON રિસ્ટોર કરીને ડેટા સુરક્ષિત રાખો",
      "ક્લાઉડ સિંક સાથે હંમેશા નિશ્ચિંત અને સુરક્ષિત કામકાજ",
    ],
    voiceoverEn:
      "With Data and Export, you always own your records. Download a full JSON backup of your applications and cashflows anytime, or restore everything with one click.",
    voiceoverGu:
      "ડેટા અને બેકઅપ સુવિધાથી તમારા રેકોર્ડ પર હંમેશા તમારો જ અધિકાર રહે છે. ગમે ત્યારે તમારી બધી ફાઇલો અને હિસાબનો JSON બેકઅપ ડાઉનલોડ કરો અથવા એક જ ક્લિકમાં ફરીથી રિસ્ટોર કરો.",
    cardMetrics: [
      { label: "Format", value: "JSON" },
      { label: "Backup", value: "1-Click" },
      { label: "Restore", value: "Instant" },
      { label: "Access", value: "Always" },
    ],
    cardMetricsGu: [
      { label: "ફોર્મેટ", value: "JSON" },
      { label: "બેકઅપ", value: "1-ક્લિક" },
      { label: "રિસ્ટોર", value: "તાત્કાલિક" },
      { label: "ઉપલબ્ધતા", value: "હંમેશા" },
    ],
    cardRows: [
      "Export Applications & Pipeline Snapshot",
      "Export Cashflow & Payout Entries",
      "Import / Restore Workspace Backup Anytime",
    ],
    cardRowsGu: [
      "બધી અરજીઓ અને પાઇપલાઇનનો બેકઅપ લો",
      "કેશફ્લો અને પેઆઉટ એન્ટ્રીઓ એક્સપોર્ટ કરો",
      "ગમે ત્યારે વર્કસ્પેસ બેકઅપ રિસ્ટોર કરો",
    ],
  },
  {
    id: "pricing",
    order: 13,
    durationSec: 18,
    timestamp: "2:57 – 3:15",
    visualKey: "pricing",
    sectionLabel: "Subscription & Billing",
    sectionLabelGu: "સબ્સ્ક્રિપ્શન અને પ્લાન",
    badgeEn: "SECTION 12 · SUBSCRIPTION & BILLING",
    badgeGu: "વિભાગ 12 · સબ્સ્ક્રિપ્શન અને પ્લાન",
    titleEn: "One Extra Loan Deal Pays for the Entire Year",
    titleGu: "ફક્ત એક વધારાનો લોન કેસ આખા વર્ષનો ખર્ચ કાઢી આપે છે",
    subtitleEn:
      "Start with a 7-day free trial. Choose ₹999/month or save ₹1,989 with the ₹9,999/year plan.",
    subtitleGu:
      "આજે જ 7 દિવસનું મફત ટ્રાયલ શરૂ કરો. મહિને ₹999 અથવા વર્ષે ₹9,999 માં સીધા ₹1,989 ની બચત કરો.",
    bulletsEn: [
      "Monthly Plan: ₹999 / month (30 days full access)",
      "Yearly Plan: ₹9,999 / year (365 days · Save ₹1,989)",
      "Simple UPI / bank transfer renewal inside Subscription & Billing",
    ],
    bulletsGu: [
      "માસિક પ્લાન: મહિને ₹999 (30 દિવસ સંપૂર્ણ ઉપયોગ)",
      "વાર્ષિક પ્લાન: વર્ષે ₹9,999 (365 દિવસ · ₹1,989 ની બચત)",
      "સબ્સ્ક્રિપ્શન વિભાગમાંથી સરળ UPI અથવા બેંક ટ્રાન્સફર રિન્યુઅલ",
    ],
    voiceoverEn:
      "Start your 7-day free trial right now. Continue for just 999 rupees per month, or choose the Yearly Plan at 9,999 rupees and save 1,989 rupees every year. One extra closed deal pays for the entire year. Upgrade your DSA business with Loan Desk today!",
    voiceoverGu:
      "આજે જ તમારું સાત દિવસનું મફત ટ્રાયલ શરૂ કરો. ત્યારબાદ ફક્ત નવસો નવ્વાણું રૂપિયા પ્રતિ મહિનો, અથવા નવ હજાર નવસો નવ્વાણું રૂપિયાનો વાર્ષિક પ્લાન લઈને સીધા એક હજાર નવસો નેવ્યાસી રૂપિયાની બચત કરો. ફક્ત એક જ વધારાનો લોન કેસ તમારા આખા વર્ષનો ખર્ચ વસૂલ કરી આપે છે. આજે જ લોન ડેસ્ક સાથે જોડાઓ.",
    cardMetrics: [
      { label: "Free Trial", value: "7 Days" },
      { label: "Monthly", value: "₹999" },
      { label: "Yearly", value: "₹9,999" },
      { label: "You Save", value: "₹1,989" },
    ],
    cardMetricsGu: [
      { label: "મફત ટ્રાયલ", value: "7 દિવસ" },
      { label: "માસિક", value: "₹999" },
      { label: "વાર્ષિક", value: "₹9,999" },
      { label: "તમારી બચત", value: "₹1,989" },
    ],
    cardRows: [
      "✓ All 12 Loan Desk Sections Included",
      "✓ Smart Lender Matching + Compact PDF Reports",
      "✓ Easy UPI Payment & Fast Plan Activation",
    ],
    cardRowsGu: [
      "✓ લોન ડેસ્કના બધા 12 વિભાગો સામેલ",
      "✓ સ્માર્ટ લેન્ડર મેચિંગ અને કોમ્પેક્ટ PDF રિપોર્ટ",
      "✓ સરળ UPI પેમેન્ટ અને ઝડપી પ્લાન એક્ટિવેશન",
    ],
  },
];

export const REEL_HOOK_SCRIPTS: Record<TutorialLanguage, string> = {
  en: `🔥 45-Second Instagram / WhatsApp Reel Script (English)

[0:00 - 0:06 | Hook]
"Still losing loan clients because of wrong bank logins and messy Excel sheets?"

[0:06 - 0:18 | Proof]
"Watch this! Enter your client's CIBIL, income & EMI in Loan Desk — Lender Matching instantly ranks Eligible banks BEFORE you login."

[0:18 - 0:30 | Power Features]
"Plus: EMI Calculation, Balance Sheet ITR back-working, Document Checklist, Cashflow & Payout ledger, and bank-ready Loan Report PDFs with your DSAs Name and Co-Applicant pages!"

[0:30 - 0:45 | Offer & CTA]
"Try it FREE for 7 days. Just ₹999/month or ₹9,999/year (save ₹1,989). One extra deal pays for the whole year! Message us to start today."`,

  gu: `🔥 45-સેકન્ડ ઇન્સ્ટાગ્રામ / વોટ્સએપ રીલ સ્ક્રિપ્ટ (ગુજરાતી)

[0:00 - 0:06 | શરૂઆત]
"શું તમે પણ ખોટા બેંક લોગિન અને એક્સેલ શીટની ઝંઝટને લીધે લોન કેસ ગુમાવો છો?"

[0:06 - 0:18 | ઉકેલ]
"હવે જુઓ કમાલ! લોન ડેસ્કમાં ગ્રાહકનો સિબિલ, આવક અને EMI નાખો — લોગિન પહેલાં જ ખબર પડી જશે કે કઈ બેંકમાં લોન પાસ થશે!"

[0:18 - 0:30 | ખાસ ફીચર્સ]
"સાથે જ: EMI ગણતરી, બેલેન્સ શીટ ITR બેક-વર્કિંગ, ડોક્યુમેન્ટ ચેકલિસ્ટ, કેશફ્લો અને પેઆઉટ હિસાબ, વોટ્સએપ શેરિંગ, અને તમારા DSA નામ સાથે સહ-અરજદારવાળી પ્રોફેશનલ લોન રિપોર્ટ PDF!"

[0:30 - 0:45 | ઓફર અને કોલ ટુ એક્શન]
"7 દિવસ માટે બિલકુલ મફત ટ્રાયલ! ફક્ત ₹999 મહિને અથવા ₹9,999 વર્ષે (₹1,989 ની બચત). ફક્ત એક વધારાનો કેસ આખા વર્ષનો ખર્ચ કાઢી આપે છે! આજે જ શરૂ કરવા મેસેજ કરો."`,
};

export function formatFullScript(lang: TutorialLanguage): string {
  const header =
    lang === "gu"
      ? "લોન ડેસ્ક — સંપૂર્ણ DSA ટ્યુટોરિયલ અને સેલ્સ વિડિયો સ્ક્રિપ્ટ (ગુજરાતી)\n" +
        "કુલ 13 વિભાગો | સમય: ~3 મિનિટ 15 સેકન્ડ | 16:9 HD\n" +
        "============================================================\n\n"
      : "Loan Desk — Complete DSA Tutorial & Sales Video Script (English)\n" +
        "All 13 Sections | Runtime: ~3 min 15 sec | 16:9 HD\n" +
        "============================================================\n\n";

  const body = TUTORIAL_SCENES.map((s) => {
    const title = lang === "gu" ? s.titleGu : s.titleEn;
    const vo = lang === "gu" ? s.voiceoverGu : s.voiceoverEn;
    const section = lang === "gu" ? s.sectionLabelGu : s.sectionLabel;
    const bullets = (lang === "gu" ? s.bulletsGu : s.bulletsEn)
      .map((b) => `  • ${b}`)
      .join("\n");
    if (lang === "gu") {
      return `[${s.timestamp}] સીન ${s.order} (${section}): ${title}\nસ્ક્રીન પર:\n${bullets}\nવોઇસઓવર:\n"${vo}"\n`;
    }
    return `[${s.timestamp}] Scene ${s.order} (${section}): ${title}\nOn-screen:\n${bullets}\nVoiceover:\n"${vo}"\n`;
  }).join("\n");

  return header + body;
}
