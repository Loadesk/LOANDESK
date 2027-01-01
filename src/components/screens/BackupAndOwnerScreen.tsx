import { useMemo, useState } from "react";
import {
  Check,
  CreditCard,
  Download,
  Search,
  Settings,
  Upload,
  Users,
  X,
} from "lucide-react";
import { isPrimeOwnerEmail } from "../../lib/firestore-data";
import {
  evaluateSubscriptionAccess,
  formatDateShort,
  SUBSCRIPTION_PLANS,
  toMillis,
  TRIAL_DAYS,
} from "../../lib/subscription-data";
import type {
  ActiveSession,
  BillingSettings,
  CashflowEntry,
  Lender,
  LoanApplication,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionRequest,
  SubscriptionStatus,
  UserProfile,
} from "../../types/loandesk";

interface BackupScreenProps {
  applications: LoanApplication[];
  cashflows: CashflowEntry[];
  lenders: Lender[];
  onImportBackup: (payload: {
    apps?: Array<Record<string, unknown>>;
    flows?: Array<Record<string, unknown>>;
  }) => Promise<number>;
}

export function BackupScreen({
  applications,
  cashflows,
  lenders,
  onImportBackup,
}: BackupScreenProps) {
  const [statusMessage, setStatusMessage] = useState("");
  const [importing, setImporting] = useState(false);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      apps: applications.map((a) => ({
        applicantName: a.applicantName,
        mobile: a.mobile,
        pan: a.pan,
        constitution: a.constitution,
        loanType: a.loanType,
        lenderName: a.lenderName,
        requestedAmount: a.requestedAmount,
        sanctionedAmount: a.sanctionedAmount,
        interestRate: a.interestRate,
        tenureMonths: a.tenureMonths,
        leadSource: a.leadSource,
        applicationDate: a.applicationDate,
        cibilScore: a.cibilScore,
        monthlyIncome: a.monthlyIncome,
        stage: a.stage,
        checked: a.checklist,
        notes: a.notes,
      })),
      flows: cashflows.map((f) => ({
        title: f.title,
        category: f.category,
        kind: f.kind,
        amount: f.amount,
        entryDate: f.entryDate,
        notes: f.notes,
      })),
      lenders: lenders.map((l) => ({
        name: l.name,
        f: {
          minCibil: l.minCibil,
          minMonthlyIncome: l.minMonthlyIncome,
          minFoir: l.minFoir,
          maxFoir: l.maxFoir,
          minLtv: l.minLtv,
          maxLtv: l.maxLtv,
          minLoanAmount: l.minLoanAmount,
          maxLoanAmount: l.maxLoanAmount,
          minRate: l.minRate,
          maxRate: l.maxRate,
          minTenureMonths: l.minTenureMonths,
          maxTenureMonths: l.maxTenureMonths,
          coverageAreas: l.coverageAreas,
          productPolicies: l.productPolicies,
          propertyLtvs: l.propertyLtvs,
        },
        m: l.loanTypes,
        checked: l.active,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `loandesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage("Backup JSON downloaded.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatusMessage("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const count = await onImportBackup(parsed);
      setStatusMessage(`Imported ${count} record(s) into your cloud workspace.`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Invalid backup JSON file."
      );
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Data &amp; Export
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Export your applications, cashflows, and lender snapshot, or restore from a Loan Desk JSON backup.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Export Workspace JSON
          </h2>
          <p className="text-sm text-slate-600">
            Includes {applications.length} application(s), {cashflows.length} cashflow entry/entries, and {lenders.length} shared lender profile(s).
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Backup JSON</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Import Backup JSON
          </h2>
          <p className="text-sm text-slate-600">
            Restore records from a previously exported Loan Desk JSON file into your account.
          </p>
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{importing ? "Importing..." : "Select JSON File"}</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          {statusMessage}
        </div>
      )}
    </div>
  );
}

interface OwnerDashboardScreenProps {
  users: UserProfile[];
  currentUserId: string;
  subscriptionsByUser: Record<string, SubscriptionRecord>;
  activeSessionsByUser: Record<string, ActiveSession>;
  subscriptionRequests: SubscriptionRequest[];
  billingSettings: BillingSettings;
  onApproveUser: (userId: string) => Promise<void>;
  onToggleBlock: (userId: string, blocked: boolean) => Promise<void>;
  onToggleDemo: (userId: string, isDemo: boolean) => Promise<void>;
  onResetUserSession: (userId: string) => Promise<void>;
  onApproveRequest: (
    request: SubscriptionRequest,
    adminNote: string
  ) => Promise<void>;
  onRejectRequest: (requestId: string, adminNote: string) => Promise<void>;
  onManageUserSubscription: (params: {
    targetUserId: string;
    plan: SubscriptionPlan;
    status: SubscriptionStatus;
    amountInr: number;
    expiresAtMs: number;
    lastPaymentRef: string;
  }) => Promise<void>;
  onSaveBillingSettings: (
    settings: Omit<BillingSettings, "updatedAt">
  ) => Promise<void>;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function OwnerDashboardScreen({
  users,
  currentUserId,
  subscriptionsByUser,
  activeSessionsByUser,
  subscriptionRequests,
  billingSettings,
  onApproveUser,
  onToggleBlock,
  onToggleDemo,
  onResetUserSession,
  onApproveRequest,
  onRejectRequest,
  onManageUserSubscription,
  onSaveBillingSettings,
}: OwnerDashboardScreenProps) {
  const [ownerSection, setOwnerSection] = useState<
    "users" | "requests" | "billing"
  >("users");
  const [search, setSearch] = useState("");
  const [accessFilter, setAccessFilter] = useState<
    | "all"
    | "pending"
    | "active"
    | "paid"
    | "trial"
    | "expired"
    | "blocked"
    | "demo"
  >("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [requestFilter, setRequestFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [managingUser, setManagingUser] = useState<UserProfile | null>(null);
  const [manualRef, setManualRef] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [actionError, setActionError] = useState("");

  // Billing settings form state
  const [bizName, setBizName] = useState(billingSettings.businessName);
  const [upiId, setUpiId] = useState(billingSettings.upiId);
  const [bankDetails, setBankDetails] = useState(billingSettings.bankDetails);
  const [supportPhone, setSupportPhone] = useState(billingSettings.supportPhone);
  const [supportEmail, setSupportEmail] = useState(billingSettings.supportEmail);
  const [savingBilling, setSavingBilling] = useState(false);

  const formatTimestamp = (ts: unknown) => {
    if (!ts) return "—";
    if (typeof ts === "object" && ts !== null && "toDate" in ts) {
      const d = (ts as { toDate: () => Date }).toDate();
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
    return "—";
  };

  // Never include the Prime Owner account in the managed user accounts list
  const managedUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.userId !== currentUserId &&
          u.role !== "owner" &&
          !isPrimeOwnerEmail(u.email)
      ),
    [users, currentUserId]
  );

  const realUsers = useMemo(
    () => managedUsers.filter((u) => !u.isDemo),
    [managedUsers]
  );

  const demoUsers = useMemo(
    () => managedUsers.filter((u) => Boolean(u.isDemo)),
    [managedUsers]
  );

  const demoUserIds = useMemo(
    () => new Set(demoUsers.map((u) => u.userId)),
    [demoUsers]
  );

  const filteredUsers = useMemo(() => {
    return managedUsers.filter((u) => {
      const sub = subscriptionsByUser[u.userId] ?? null;
      const access = evaluateSubscriptionAccess(sub, false);
      const isPending = u.blocked && u.approvalStatus === "pending";
      if (accessFilter === "demo" && !u.isDemo) return false;
      if (accessFilter === "pending" && !isPending) return false;
      if (accessFilter === "active" && u.blocked) return false;
      if (accessFilter === "blocked" && (!u.blocked || isPending)) return false;
      if (accessFilter === "paid" && !access.isActivePaid) return false;
      if (accessFilter === "trial" && !access.isTrial) return false;
      if (accessFilter === "expired" && access.hasAccess) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (u.name || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q) ||
          (u.mobile || "").includes(q)
        );
      }
      return true;
    });
  }, [managedUsers, subscriptionsByUser, accessFilter, search]);

  const filteredRequests = useMemo(() => {
    return subscriptionRequests.filter((r) =>
      requestFilter === "all" ? true : r.status === requestFilter
    );
  }, [subscriptionRequests, requestFilter]);

  // All KPI figures strictly exclude demo users and their payments
  const realSubscriptionRequests = useMemo(
    () => subscriptionRequests.filter((r) => !demoUserIds.has(r.userId)),
    [subscriptionRequests, demoUserIds]
  );
  const pendingApprovalCount = realUsers.filter(
    (u) => u.blocked && u.approvalStatus === "pending"
  ).length;
  const blockedCount = realUsers.filter(
    (u) => u.blocked && u.approvalStatus !== "pending"
  ).length;
  const activePaidCount = realUsers.filter((u) =>
    evaluateSubscriptionAccess(subscriptionsByUser[u.userId] ?? null, false)
      .isActivePaid
  ).length;
  const mrrInr = realUsers.reduce((sum, u) => {
    const sub = subscriptionsByUser[u.userId] ?? null;
    const access = evaluateSubscriptionAccess(sub, false);
    if (!access.isActivePaid || !sub) return sum;
    return sum + (sub.plan === "yearly" ? Math.round(9999 / 12) : 999);
  }, 0);
  const pendingRequestsCount = realSubscriptionRequests.filter(
    (r) => r.status === "pending"
  ).length;
  const collectedRevenueInr = realSubscriptionRequests
    .filter((r) => r.status === "approved")
    .reduce((sum, r) => sum + (r.amountInr || 0), 0);

  const runAction = async (
    key: string,
    fn: () => Promise<void>,
    successText: string
  ) => {
    setBusyId(key);
    setActionNotice("");
    setActionError("");
    try {
      await fn();
      setActionNotice(successText);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const applyQuickPlan = async (
    user: UserProfile,
    kind: "monthly" | "yearly" | "trial" | "extend30" | "extend365" | "cancel"
  ) => {
    const existing = subscriptionsByUser[user.userId] ?? null;
    const nowMs = Date.now();
    const existingExpMs = existing ? toMillis(existing.expiresAt) : 0;
    const refText = manualRef.trim() || "owner-manual";

    if (kind === "monthly") {
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: "monthly",
            status: "active",
            amountInr: SUBSCRIPTION_PLANS.monthly.priceInr,
            expiresAtMs: nowMs + 30 * DAY_MS,
            lastPaymentRef: refText,
          }),
        `Activated Monthly Plan (₹999) for ${user.email}.`
      );
    } else if (kind === "yearly") {
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: "yearly",
            status: "active",
            amountInr: SUBSCRIPTION_PLANS.yearly.priceInr,
            expiresAtMs: nowMs + 365 * DAY_MS,
            lastPaymentRef: refText,
          }),
        `Activated Yearly Plan (₹9,999) for ${user.email}.`
      );
    } else if (kind === "trial") {
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: "trial",
            status: "trial",
            amountInr: 0,
            expiresAtMs: nowMs + TRIAL_DAYS * DAY_MS,
            lastPaymentRef: "owner-trial",
          }),
        `Granted ${TRIAL_DAYS}-day free trial for ${user.email}.`
      );
    } else if (kind === "extend30") {
      const base = existingExpMs > nowMs ? existingExpMs : nowMs;
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: existing?.plan === "yearly" ? "yearly" : "monthly",
            status: "active",
            amountInr: existing?.amountInr || 999,
            expiresAtMs: base + 30 * DAY_MS,
            lastPaymentRef: refText,
          }),
        `Extended subscription by 30 days for ${user.email}.`
      );
    } else if (kind === "extend365") {
      const base = existingExpMs > nowMs ? existingExpMs : nowMs;
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: "yearly",
            status: "active",
            amountInr: 9999,
            expiresAtMs: base + 365 * DAY_MS,
            lastPaymentRef: refText,
          }),
        `Extended subscription by 365 days for ${user.email}.`
      );
    } else {
      await runAction(
        `plan_${user.userId}`,
        () =>
          onManageUserSubscription({
            targetUserId: user.userId,
            plan: existing?.plan || "monthly",
            status: "cancelled",
            amountInr: existing?.amountInr || 0,
            expiresAtMs: nowMs - 1000,
            lastPaymentRef: existing?.lastPaymentRef || "cancelled",
          }),
        `Cancelled subscription for ${user.email}.`
      );
    }
    setManagingUser(null);
    setManualRef("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Owner dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage advisors, ₹999/month &amp; ₹9,999/year subscriptions, payment
          approvals, and billing settings.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <p className="text-xs text-slate-500">Signed-up users</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {realUsers.length > 0 ? realUsers.length : "-"}
          </p>
          {demoUsers.length > 0 && (
            <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
              {demoUsers.length} demo excluded
            </p>
          )}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <p className="text-xs text-slate-500">Active paid plans</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {activePaidCount > 0 ? activePaidCount : "-"}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <p className="text-xs text-slate-500">Pending requests</p>
          <p
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              pendingRequestsCount > 0 ? "text-amber-700" : "text-slate-900"
            }`}
          >
            {pendingRequestsCount > 0 ? pendingRequestsCount : "-"}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <p className="text-xs text-slate-500">Est. MRR</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#20519a]">
            {mrrInr > 0 ? `₹${mrrInr.toLocaleString("en-IN")}` : "-"}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 ld-card-interactive">
          <p className="text-xs text-slate-500">Approved revenue</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {collectedRevenueInr > 0
              ? `₹${collectedRevenueInr.toLocaleString("en-IN")}`
              : "-"}
          </p>
          {(pendingApprovalCount > 0 || blockedCount > 0) && (
            <p className="text-[11px] mt-0.5 space-x-2">
              {pendingApprovalCount > 0 && (
                <span className="text-amber-700 font-semibold">
                  {pendingApprovalCount} awaiting approval
                </span>
              )}
              {blockedCount > 0 && (
                <span className="text-red-600">{blockedCount} blocked</span>
              )}
            </p>
          )}
        </div>
      </div>

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
        <button
          type="button"
          onClick={() => setOwnerSection("users")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            ownerSection === "users"
              ? "bg-[#183661] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Users &amp; Plans ({realUsers.length})
        </button>
        <button
          type="button"
          onClick={() => setOwnerSection("requests")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            ownerSection === "requests"
              ? "bg-[#183661] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Payment Requests
          {pendingRequestsCount > 0 && (
            <span className="ml-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pendingRequestsCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setBizName(billingSettings.businessName);
            setUpiId(billingSettings.upiId);
            setBankDetails(billingSettings.bankDetails);
            setSupportPhone(billingSettings.supportPhone);
            setSupportEmail(billingSettings.supportEmail);
            setOwnerSection("billing");
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            ownerSection === "billing"
              ? "bg-[#183661] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          Billing Settings
        </button>
      </div>

      {actionNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 flex items-center justify-between gap-2">
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice("")}
            className="text-emerald-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="text-red-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: USERS & PLANS */}
      {ownerSection === "users" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Users</h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap items-center rounded-lg bg-slate-100 p-1">
                {(
                  [
                    "all",
                    "pending",
                    "paid",
                    "trial",
                    "expired",
                    "active",
                    "blocked",
                    "demo",
                  ] as const
                ).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAccessFilter(status)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                      accessFilter === status
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {status === "pending" && pendingApprovalCount > 0
                      ? `Pending (${pendingApprovalCount})`
                      : status === "demo" && demoUsers.length > 0
                        ? `Demo (${demoUsers.length})`
                        : status}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user, email, mobile"
                  className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>User name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Signed up</th>
                  <th>Subscription</th>
                  <th className="num">Applications</th>
                  <th>Access</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-sm text-slate-500 py-5 text-center"
                    >
                      {managedUsers.length === 0
                        ? "No user accounts have signed up yet."
                        : "No user accounts match the current filter."}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const sub = subscriptionsByUser[u.userId] ?? null;
                    const subAccess = evaluateSubscriptionAccess(sub, false);
                    const activeSession = activeSessionsByUser[u.userId] ?? null;
                    return (
                      <tr key={u.userId}>
                        <td className="text-slate-900 font-medium">
                          <div>{u.name || "—"}</div>
                          {u.isDemo && (
                            <div className="text-[11px] font-medium text-amber-700 mt-0.5">
                              Demo user · excluded from stats
                            </div>
                          )}
                        </td>
                        <td className="text-slate-800">{u.email}</td>
                        <td className="font-mono tabular-nums text-slate-700">
                          {u.mobile || "—"}
                        </td>
                        <td className="font-mono tabular-nums text-slate-700">
                          {formatTimestamp(u.createdAt)}
                        </td>
                        <td className="text-xs">
                          <div
                            className={`font-semibold ${
                              subAccess.isActivePaid
                                ? "text-emerald-700"
                                : subAccess.isTrial
                                  ? "text-[#20519a]"
                                  : "text-amber-700"
                            }`}
                          >
                            {subAccess.planLabel} · {subAccess.statusLabel}
                          </div>
                          {subAccess.expiresAtMs > 0 && (
                            <div className="text-[11px] font-mono text-slate-500">
                              {subAccess.hasAccess ? "Till " : "Ended "}
                              {formatDateShort(sub?.expiresAt)}
                            </div>
                          )}
                        </td>
                        <td className="num text-slate-900">
                          {u.appCount ?? 0}
                        </td>
                        <td>
                          <span
                            className={`text-xs font-semibold ${
                              u.blocked && u.approvalStatus === "pending"
                                ? "text-amber-700"
                                : u.blocked
                                  ? "text-red-700"
                                  : "text-emerald-700"
                            }`}
                          >
                            {u.blocked && u.approvalStatus === "pending"
                              ? "Pending Approval"
                              : u.blocked
                                ? "Blocked"
                                : "Active"}
                          </span>
                          {activeSession && (
                            <div className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                              Device: {activeSession.deviceLabel}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {u.blocked && u.approvalStatus === "pending" && (
                              <button
                                type="button"
                                disabled={busyId === `approve_${u.userId}`}
                                onClick={() =>
                                  runAction(
                                    `approve_${u.userId}`,
                                    () => onApproveUser(u.userId),
                                    `Approved workspace access for ${u.email}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {busyId === `approve_${u.userId}`
                                  ? "Approving..."
                                  : "Approve Access"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setManagingUser(u);
                                setManualRef("");
                              }}
                              className="rounded-lg bg-[#eef4ff] border border-[#c7dbff] px-2.5 py-1.5 text-xs font-semibold text-[#20519a] hover:bg-[#dfeaff] cursor-pointer whitespace-nowrap"
                            >
                              Manage Plan
                            </button>
                            {activeSession && (
                              <button
                                type="button"
                                disabled={busyId === `session_${u.userId}`}
                                onClick={() =>
                                  runAction(
                                    `session_${u.userId}`,
                                    () => onResetUserSession(u.userId),
                                    `Signed out ${u.email} from ${activeSession.deviceLabel}.`
                                  )
                                }
                                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                {busyId === `session_${u.userId}`
                                  ? "Resetting..."
                                  : "Reset Device"}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === `demo_${u.userId}`}
                              onClick={() =>
                                runAction(
                                  `demo_${u.userId}`,
                                  () => onToggleDemo(u.userId, !u.isDemo),
                                  u.isDemo
                                    ? `Removed demo tag from ${u.email}. Now counted in real user stats.`
                                    : `Marked ${u.email} as a demo user. Excluded from KPI cards.`
                                )
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                                u.isDemo
                                  ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              {busyId === `demo_${u.userId}`
                                ? "Updating..."
                                : u.isDemo
                                  ? "Remove Demo"
                                  : "Mark as Demo"}
                            </button>
                            {!(u.blocked && u.approvalStatus === "pending") && (
                              <button
                                type="button"
                                disabled={busyId === u.userId}
                                onClick={() =>
                                  runAction(
                                    u.userId,
                                    () => onToggleBlock(u.userId, !u.blocked),
                                    u.blocked
                                      ? `Unblocked ${u.email}.`
                                      : `Blocked ${u.email}.`
                                  )
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                {busyId === u.userId
                                  ? "Updating..."
                                  : u.blocked
                                    ? "Unblock"
                                    : "Block"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            <strong>Invite-Only mode is active:</strong> new sign-ups stay in{" "}
            <strong>Pending Approval</strong> and cannot view data or start a
            trial until you click <strong>Approve Access</strong>. Approved
            advisors receive a 3-day free trial automatically, then see the
            subscription screen (₹999/month or ₹9,999/year).
          </p>
        </div>
      )}

      {/* TAB 2: PAYMENT REQUESTS */}
      {ownerSection === "requests" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Subscription Payment Requests
            </h2>
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              {(["all", "pending", "approved", "rejected"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRequestFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      requestFilter === st
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Advisor</th>
                  <th>Plan</th>
                  <th className="num">Amount</th>
                  <th>Method &amp; Ref</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="text-sm text-slate-500 py-5 text-center"
                    >
                      No subscription requests found.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="font-mono text-xs text-slate-700 whitespace-nowrap">
                        {formatDateShort(req.createdAt)}
                      </td>
                      <td>
                        <div className="font-medium text-slate-900">
                          {req.userName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {req.userEmail}
                          {req.userMobile ? ` · ${req.userMobile}` : ""}
                        </div>
                        {demoUserIds.has(req.userId) && (
                          <div className="text-[11px] font-medium text-amber-700 mt-0.5">
                            Demo user · excluded from revenue
                          </div>
                        )}
                      </td>
                      <td className="capitalize font-medium text-slate-900 whitespace-nowrap">
                        {req.plan} ({req.billingCycleDays}d)
                      </td>
                      <td className="num text-slate-900 whitespace-nowrap">
                        ₹{req.amountInr.toLocaleString("en-IN")}
                      </td>
                      <td>
                        <div className="text-xs font-medium text-slate-700">
                          {req.paymentMethod}
                        </div>
                        <div className="font-mono text-xs text-slate-900">
                          {req.paymentReference}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            req.status === "approved"
                              ? "text-emerald-700"
                              : req.status === "rejected"
                                ? "text-red-700"
                                : "text-amber-700"
                          }`}
                        >
                          {req.status}
                        </span>
                        {req.adminNote && (
                          <div className="text-[11px] text-slate-500 mt-0.5 max-w-44">
                            {req.adminNote}
                          </div>
                        )}
                      </td>
                      <td>
                        {req.status === "pending" ? (
                          <div className="space-y-1.5 min-w-52">
                            <input
                              type="text"
                              maxLength={300}
                              value={requestNotes[req.id] ?? ""}
                              onChange={(e) =>
                                setRequestNotes((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional note (e.g. Verified)"
                              className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() =>
                                  runAction(
                                    req.id,
                                    () =>
                                      onApproveRequest(
                                        req,
                                        requestNotes[req.id] || "Payment verified"
                                      ),
                                    `Approved ${req.plan} plan (₹${req.amountInr.toLocaleString("en-IN")}) for ${req.userEmail}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() =>
                                  runAction(
                                    req.id,
                                    () =>
                                      onRejectRequest(
                                        req.id,
                                        requestNotes[req.id] || "Payment not verified"
                                      ),
                                    `Rejected request from ${req.userEmail}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                Reject
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BILLING SETTINGS */}
      {ownerSection === "billing" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingBilling(true);
            setActionNotice("");
            setActionError("");
            try {
              await onSaveBillingSettings({
                businessName: bizName,
                upiId,
                bankDetails,
                supportPhone,
                supportEmail,
              });
              setActionNotice(
                "Billing & payment instructions saved. Advisors will see these details on the Subscription page."
              );
            } catch (err) {
              setActionError(
                err instanceof Error ? err.message : "Could not save settings."
              );
            } finally {
              setSavingBilling(false);
            }
          }}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Payment Instructions Shown to Subscribers
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your UPI ID or bank transfer details so advisors can pay
              ₹999/month or ₹9,999/year and submit their UTR reference.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payee / Business Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="e.g. Loan Desk Solutions"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI ID
              </label>
              <input
                type="text"
                maxLength={120}
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. yourname@upi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bank Account Details (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
              placeholder={"Bank: HDFC Bank\nA/C Name: ...\nA/C No: ...\nIFSC: ..."}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Support Phone / WhatsApp
              </label>
              <input
                type="text"
                maxLength={30}
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Support Email
              </label>
              <input
                type="email"
                maxLength={160}
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="billing@yourdomain.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingBilling}
              className="rounded-lg bg-[#20519a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 cursor-pointer"
            >
              {savingBilling ? "Saving..." : "Save Billing Settings"}
            </button>
          </div>
        </form>
      )}

      {/* MANAGE PLAN MODAL */}
      {managingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Manage Subscription
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {managingUser.name} · {managingUser.email}
                </p>
                {managingUser.isDemo && (
                  <p className="text-[11px] font-medium text-amber-700 mt-1">
                    Demo user — plan changes are excluded from dashboard KPIs.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setManagingUser(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Reference / Note (optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                placeholder="e.g. UPI ref / Cash / Complimentary"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "monthly")}
                className="rounded-lg bg-[#20519a] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
              >
                Activate Monthly (₹999)
              </button>
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "yearly")}
                className="rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Activate Yearly (₹9,999)
              </button>
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "extend30")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Extend +30 Days
              </button>
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "extend365")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Extend +365 Days
              </button>
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "trial")}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#20519a] hover:bg-blue-100 cursor-pointer"
              >
                Reset 3-Day Trial
              </button>
              <button
                type="button"
                disabled={busyId === `plan_${managingUser.userId}`}
                onClick={() => applyQuickPlan(managingUser, "cancel")}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                Expire / Cancel Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
