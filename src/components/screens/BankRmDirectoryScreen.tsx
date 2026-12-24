import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Edit2,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
} from "../../lib/whatsapp-share";
import {
  RM_PRODUCT_OPTIONS,
  type BankRmContact,
  type Lender,
} from "../../types/loandesk";

interface BankRmDirectoryScreenProps {
  bankRms: BankRmContact[];
  lenders: Lender[];
  onSave: (
    data: Omit<BankRmContact, "id" | "userId" | "createdAt" | "updatedAt">,
    existingId?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const COMMON_BANKS = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India (SBI)",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "IDFC First Bank",
  "IndusInd Bank",
  "Bank of Baroda",
  "Punjab National Bank",
  "Yes Bank",
  "Bajaj Finserv",
  "Tata Capital",
  "L&T Finance",
  "Hero FinCorp",
  "Poonawalla Fincorp",
  "Aditya Birla Capital",
  "Cholamandalam Finance",
  "Mahindra Finance",
  "Motilal Oswal Home Finance",
  "AU Small Finance Bank",
];

const GUJARAT_CITIES = [
  "Adipur",
  "Ahmedabad",
  "Amreli",
  "Anand",
  "Anjar",
  "Ankleshwar",
  "Aravalli",
  "Bagasara",
  "Balasinor",
  "Bardoli",
  "Bavla",
  "Bharuch",
  "Bhavnagar",
  "Bhuj",
  "Bilimora",
  "Borsad",
  "Botad",
  "Chaklasi",
  "Chhota Udepur",
  "Chotila",
  "Dabhoi",
  "Dahod",
  "Dakor",
  "Deesa",
  "Dehgam",
  "Devbhoomi Dwarka",
  "Dhandhuka",
  "Dhanera",
  "Dholka",
  "Dhoraji",
  "Dhrangadhra",
  "Dhrol",
  "Dwarka",
  "Gandevi",
  "Gandhidham",
  "Gandhinagar",
  "Gariadhar",
  "Gir Somnath",
  "Godhra",
  "Gondal",
  "Halol",
  "Halvad",
  "Himmatnagar",
  "Idar",
  "Jafrabad",
  "Jamjodhpur",
  "Jamkhambhalia",
  "Jamnagar",
  "Jasdan",
  "Jetpur",
  "Junagadh",
  "Kadi",
  "Kalavad",
  "Kalol",
  "Kapadvanj",
  "Karjan",
  "Keshod",
  "Khambhat",
  "Kheda",
  "Khedbrahma",
  "Kodinar",
  "Kutiyana",
  "Lathi",
  "Limbdi",
  "Lunawada",
  "Mahemdavad",
  "Mahuva",
  "Manavadar",
  "Mandvi",
  "Mangrol",
  "Mansa",
  "Mehsana",
  "Modasa",
  "Morbi",
  "Mundra",
  "Nadiad",
  "Navsari",
  "Okha",
  "Padra",
  "Palanpur",
  "Palitana",
  "Pardi",
  "Patan",
  "Petlad",
  "Porbandar",
  "Prantij",
  "Radhanpur",
  "Rajkot",
  "Rajpipla",
  "Rajula",
  "Ranavav",
  "Rapar",
  "Sabarkantha",
  "Salaya",
  "Sanand",
  "Savarkundla",
  "Savli",
  "Shapar",
  "Sidhpur",
  "Sihor",
  "Sojitra",
  "Somnath",
  "Songadh",
  "Surendranagar",
  "Talaja",
  "Tankara",
  "Thangadh",
  "Tharad",
  "Umbergaon",
  "Umreth",
  "Una",
  "Unjha",
  "Upleta",
  "Vadnagar",
  "Vadodara",
  "Vallabh Vidyanagar",
  "Valsad",
  "Vapi",
  "Veraval",
  "Vijapur",
  "Viramgam",
  "Visnagar",
  "Vyara",
  "Wadhwan",
  "Wankaner",
  "Mumbai",
  "Pune",
];

const CORE_PRODUCT_FILTERS = [
  "Home Loan",
  "LAP",
  "Business Loan",
  "Used Car",
] as const;

interface RmFormState {
  name: string;
  bankName: string;
  designation: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  city: string;
  coverageAreas: string;
  branchName: string;
  products: string[];
  notes: string;
}

const EMPTY_FORM: RmFormState = {
  name: "",
  bankName: "",
  designation: "Relationship Manager",
  phone: "",
  whatsappNumber: "",
  email: "",
  city: "",
  coverageAreas: "",
  branchName: "",
  products: ["Home Loan"],
  notes: "",
};

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function buildRmWhatsAppMessage(rm: BankRmContact, activeProductFilter: string): string {
  const productLabel =
    activeProductFilter && activeProductFilter !== "all"
      ? activeProductFilter
      : rm.products[0] || "loan";
  const cityLabel = rm.city ? ` in ${rm.city}` : "";
  return `Hello ${rm.name},\nI am contacting you from Loan Desk regarding a ${productLabel} case${cityLabel}${
    rm.bankName ? ` (${rm.bankName})` : ""
  }. Please let me know a good time to discuss.`;
}

function copyTextFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => execCopy(text));
  }
  return Promise.resolve(execCopy(text));
}

function execCopy(text: string): boolean {
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function BankRmDirectoryScreen({
  bankRms,
  lenders,
  onSave,
  onDelete,
}: BankRmDirectoryScreenProps) {
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [bankFilter, setBankFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRm, setEditingRm] = useState<BankRmContact | null>(null);
  const [form, setForm] = useState<RmFormState>(EMPTY_FORM);
  const [customProduct, setCustomProduct] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingRm, setDeletingRm] = useState<BankRmContact | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!modalOpen && !deletingRm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        setDeletingRm(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, deletingRm]);

  const bankSuggestions = useMemo(() => {
    const set = new Set<string>(COMMON_BANKS);
    for (const l of lenders) {
      if (l.name.trim()) set.add(l.name.trim());
    }
    for (const rm of bankRms) {
      if (rm.bankName.trim()) set.add(rm.bankName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [lenders, bankRms]);

  const citySuggestions = useMemo(() => {
    const set = new Set<string>(GUJARAT_CITIES);
    for (const rm of bankRms) {
      if (rm.city.trim()) set.add(rm.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bankRms]);

  const existingCities = useMemo(() => {
    const set = new Set<string>();
    for (const rm of bankRms) {
      if (rm.city.trim()) set.add(rm.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bankRms]);

  const existingBanks = useMemo(() => {
    const set = new Set<string>();
    for (const rm of bankRms) {
      if (rm.bankName.trim()) set.add(rm.bankName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bankRms]);

  const existingProducts = useMemo(() => {
    const set = new Set<string>(CORE_PRODUCT_FILTERS);
    for (const rm of bankRms) {
      for (const p of rm.products) {
        if (p.trim()) set.add(p.trim());
      }
    }
    return Array.from(set);
  }, [bankRms]);

  const stats = useMemo(() => {
    const mappedProducts = new Set<string>();
    for (const rm of bankRms) {
      for (const p of rm.products) {
        if (p.trim()) mappedProducts.add(p.trim().toLowerCase());
      }
    }
    return {
      totalRms: bankRms.length,
      banks: existingBanks.length,
      cities: existingCities.length,
      products: mappedProducts.size,
    };
  }, [bankRms, existingBanks, existingCities]);

  const filteredRms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bankRms.filter((rm) => {
      if (
        productFilter !== "all" &&
        !rm.products.some((p) => p.toLowerCase() === productFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        cityFilter !== "all" &&
        rm.city.trim().toLowerCase() !== cityFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        bankFilter !== "all" &&
        rm.bankName.trim().toLowerCase() !== bankFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = [
          rm.name,
          rm.bankName,
          rm.designation,
          rm.city,
          rm.coverageAreas,
          rm.branchName,
          rm.phone,
          rm.whatsappNumber,
          rm.email,
          rm.notes,
          rm.products.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [bankRms, search, productFilter, cityFilter, bankFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    productFilter !== "all" ||
    cityFilter !== "all" ||
    bankFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setProductFilter("all");
    setCityFilter("all");
    setBankFilter("all");
  };

  const openAddModal = () => {
    setEditingRm(null);
    setForm({
      ...EMPTY_FORM,
      products: productFilter !== "all" ? [productFilter] : ["Home Loan"],
      city: cityFilter !== "all" ? cityFilter : "",
      bankName: bankFilter !== "all" ? bankFilter : "",
    });
    setCustomProduct("");
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (rm: BankRmContact) => {
    setEditingRm(rm);
    setForm({
      name: rm.name,
      bankName: rm.bankName,
      designation: rm.designation,
      phone: rm.phone,
      whatsappNumber: rm.whatsappNumber,
      email: rm.email,
      city: rm.city,
      coverageAreas: rm.coverageAreas,
      branchName: rm.branchName,
      products: [...rm.products],
      notes: rm.notes,
    });
    setCustomProduct("");
    setFormError("");
    setModalOpen(true);
  };

  const toggleProductInForm = (product: string) => {
    setForm((prev) => {
      const exists = prev.products.some(
        (p) => p.toLowerCase() === product.toLowerCase()
      );
      if (exists) {
        return {
          ...prev,
          products: prev.products.filter(
            (p) => p.toLowerCase() !== product.toLowerCase()
          ),
        };
      }
      if (prev.products.length >= 15) return prev;
      return { ...prev, products: [...prev.products, product] };
    });
  };

  const addCustomProductToForm = () => {
    const trimmed = customProduct.trim().slice(0, 80);
    if (!trimmed) return;
    if (
      !form.products.some((p) => p.toLowerCase() === trimmed.toLowerCase()) &&
      form.products.length < 15
    ) {
      setForm((prev) => ({ ...prev, products: [...prev.products, trimmed] }));
    }
    setCustomProduct("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (!form.name.trim()) {
      setFormError("Please enter the RM's name.");
      return;
    }
    if (!form.bankName.trim()) {
      setFormError("Please enter the Bank or NBFC name.");
      return;
    }
    if (!form.city.trim()) {
      setFormError("Please enter the city.");
      return;
    }
    if (phoneDigits.length < 7) {
      setFormError("Please enter a valid phone number (at least 7 digits).");
      return;
    }
    if (form.products.length === 0) {
      setFormError("Select at least one loan product handled by this RM.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: form.name.trim(),
          bankName: form.bankName.trim(),
          designation: form.designation.trim(),
          phone: form.phone.trim(),
          whatsappNumber: form.whatsappNumber.trim(),
          email: form.email.trim(),
          city: form.city.trim(),
          coverageAreas: form.coverageAreas.trim(),
          branchName: form.branchName.trim(),
          products: form.products,
          notes: form.notes.trim(),
        },
        editingRm?.id
      );
      setNotice(
        editingRm
          ? `Updated contact for ${form.name.trim()} (${form.bankName.trim()}).`
          : `Added ${form.name.trim()} (${form.bankName.trim()}) to your Bank RM Directory.`
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save Bank RM contact."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRm) return;
    setDeleting(true);
    try {
      await onDelete(deletingRm.id);
      setNotice(`Removed ${deletingRm.name} (${deletingRm.bankName}).`);
      setDeletingRm(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyPhone = async (rm: BankRmContact) => {
    const ok = await copyTextFallback(rm.phone);
    if (ok) {
      setCopiedId(rm.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === rm.id ? null : curr));
      }, 1600);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Bank RM Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Map Bank &amp; NBFC Relationship Managers by product and city with
            one-tap call and WhatsApp access.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#20519a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4380] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Bank RM</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total RMs Saved</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.totalRms}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Banks &amp; NBFCs</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#20519a]">
            {stats.banks}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Cities Covered</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.cities}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Products Mapped</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {stats.products}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search RM name, bank, city, mobile, or area..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          >
            <option value="all">All Cities</option>
            {existingCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={bankFilter}
            onChange={(e) => setBankFilter(e.target.value)}
            aria-label="Filter by bank"
            className="md:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          >
            <option value="all">All Banks &amp; NBFCs</option>
            {existingBanks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <div className="md:col-span-2 flex items-center justify-end gap-1.5">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Card view"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Table view"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Product Segmented Quick Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setProductFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                productFilter === "all"
                  ? "bg-[#183661] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Products
            </button>
            {existingProducts.map((prod) => (
              <button
                key={prod}
                type="button"
                onClick={() => setProductFilter(prod)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  productFilter.toLowerCase() === prod.toLowerCase()
                    ? "bg-[#20519a] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {prod}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#20519a] hover:underline cursor-pointer whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {bankRms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#20519a] flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Your Bank RM contact book is empty
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Save your HDFC, ICICI, SBI, Axis, or NBFC Relationship Managers
            mapped to Home Loan, LAP, Business Loan, or Used Car in each city
            for instant one-tap calling and WhatsApp messaging.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#20519a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Bank RM
          </button>
        </div>
      ) : filteredRms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            No Bank RMs match your current filters
          </p>
          <p className="text-xs text-slate-500">
            Try switching city, product, or bank filters, or add a new RM for
            this combination.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-lg bg-[#20519a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
            >
              Add RM for this filter
            </button>
          </div>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRms.map((rm) => {
            const waNumber = rm.whatsappNumber.trim() || rm.phone;
            const telHref = sanitizeTelHref(rm.phone);
            const waHref = buildWhatsAppUrl(
              waNumber,
              buildRmWhatsAppMessage(rm, productFilter)
            );
            const displayPhone =
              formatWhatsAppPhoneDisplay(rm.phone) || rm.phone;

            return (
              <div
                key={rm.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  {/* Top Row: Bank + City + Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#20519a]">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{rm.bankName}</span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900 truncate">
                        {rm.name}
                      </h3>
                      {rm.designation && (
                        <p className="text-xs text-slate-500 truncate">
                          {rm.designation}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(rm)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Edit RM"
                        aria-label={`Edit ${rm.name}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingRm(rm)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Delete RM"
                        aria-label={`Delete ${rm.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* City & Branch */}
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">
                        {rm.city}
                      </span>
                      {rm.branchName && (
                        <span className="text-slate-500 truncate">
                          · {rm.branchName}
                        </span>
                      )}
                    </div>
                    {rm.coverageAreas && (
                      <p className="pl-5 text-[11px] text-slate-500 leading-relaxed">
                        Covers: {rm.coverageAreas}
                      </p>
                    )}
                  </div>

                  {/* Products Mapped */}
                  <div className="flex flex-wrap gap-1.5">
                    {rm.products.map((prod) => (
                      <span
                        key={prod}
                        className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {prod}
                      </span>
                    ))}
                  </div>

                  {/* Phone & Email */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {displayPhone}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyPhone(rm)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {copiedId === rm.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    {rm.email && (
                      <a
                        href={`mailto:${rm.email}`}
                        className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#20519a] truncate max-w-full"
                      >
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{rm.email}</span>
                      </a>
                    )}
                    {rm.notes && (
                      <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 pt-0.5">
                        {rm.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* One-Tap Call & WhatsApp Buttons */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={telHref}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#20519a]" />
                    <span>Call RM</span>
                  </a>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>RM Name</th>
                  <th>Bank / NBFC</th>
                  <th>City &amp; Coverage</th>
                  <th>Products Handled</th>
                  <th>Contact</th>
                  <th>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRms.map((rm) => {
                  const waNumber = rm.whatsappNumber.trim() || rm.phone;
                  const telHref = sanitizeTelHref(rm.phone);
                  const waHref = buildWhatsAppUrl(
                    waNumber,
                    buildRmWhatsAppMessage(rm, productFilter)
                  );
                  const displayPhone =
                    formatWhatsAppPhoneDisplay(rm.phone) || rm.phone;
                  return (
                    <tr key={rm.id}>
                      <td>
                        <div className="font-semibold text-slate-900">
                          {rm.name}
                        </div>
                        {rm.designation && (
                          <div className="text-[11px] text-slate-500">
                            {rm.designation}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-medium text-slate-800">
                          {rm.bankName}
                        </div>
                        {rm.branchName && (
                          <div className="text-[11px] text-slate-500">
                            {rm.branchName}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-medium text-slate-800">
                          {rm.city}
                        </div>
                        {rm.coverageAreas && (
                          <div className="text-[11px] text-slate-500 max-w-44 truncate">
                            {rm.coverageAreas}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1 max-w-60">
                          {rm.products.map((p) => (
                            <span
                              key={p}
                              className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-700"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-800 tabular-nums">
                          {displayPhone}
                        </div>
                        {rm.email && (
                          <div className="text-[11px] text-slate-500 truncate max-w-44">
                            {rm.email}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <a
                            href={telHref}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            <Phone className="w-3 h-3 text-[#20519a]" />
                            Call
                          </a>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WA
                          </a>
                          <button
                            type="button"
                            onClick={() => openEditModal(rm)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                            aria-label={`Edit ${rm.name}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRm(rm)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            aria-label={`Delete ${rm.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Bank RM Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingRm ? "Edit Bank RM" : "Add Bank RM"}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingRm ? "Edit Bank RM Contact" : "Add Bank RM Contact"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Save the Relationship Manager&apos;s city, loan products, and
                  direct call/WhatsApp numbers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RM Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Rajesh Patel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank / NBFC Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  list="ld-rm-bank-suggestions"
                  value={form.bankName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, bankName: e.target.value }))
                  }
                  placeholder="e.g. HDFC Bank"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                <datalist id="ld-rm-bank-suggestions">
                  {bankSuggestions.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Designation
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={form.designation}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, designation: e.target.value }))
                  }
                  placeholder="e.g. Area Sales Manager / Credit Manager"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  list="ld-rm-city-suggestions"
                  value={form.city}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="Select or type any Gujarat city"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                <datalist id="ld-rm-city-suggestions">
                  {citySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile / Call Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="e.g. 98250 12345"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp Number (optional)
                </label>
                <input
                  type="tel"
                  maxLength={20}
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      whatsappNumber: e.target.value,
                    }))
                  }
                  placeholder="Same as mobile if blank"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (optional)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="name@bank.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch / Hub (optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.branchName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, branchName: e.target.value }))
                  }
                  placeholder="e.g. Kalawad Road Branch"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nearby Coverage Areas (optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={form.coverageAreas}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    coverageAreas: e.target.value,
                  }))
                }
                placeholder="e.g. Gondal, Jetpur, Morbi, Shapar (up to 75 km)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {/* Products Handled */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Products Handled * ({form.products.length}/15 selected)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(
                  new Set([...RM_PRODUCT_OPTIONS, ...form.products])
                ).map((prod) => {
                  const selected = form.products.some(
                    (p) => p.toLowerCase() === prod.toLowerCase()
                  );
                  return (
                    <button
                      key={prod}
                      type="button"
                      onClick={() => toggleProductInForm(prod)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? "border-[#20519a] bg-[#eef4ff] text-[#20519a] font-semibold"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {prod}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  maxLength={80}
                  value={customProduct}
                  onChange={(e) => setCustomProduct(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomProductToForm();
                    }
                  }}
                  placeholder="Add custom product (e.g. Doctor Loan)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                <button
                  type="button"
                  onClick={addCustomProductToForm}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes (policy strengths, cutoff, payout note)
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="e.g. Fast login for SORP LAP, accepts GST surrogate up to ₹3 Cr"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#20519a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingRm
                    ? "Save Changes"
                    : "Save Bank RM"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingRm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          onClick={() => setDeletingRm(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Delete Bank RM"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Delete Bank RM contact?
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Remove <strong>{deletingRm.name}</strong> ({deletingRm.bankName}{" "}
                · {deletingRm.city}) from your directory?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingRm(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
