import { useCallback, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  Building2,
  Check,
  Clock,
  CreditCard,
  Crown,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  LayoutGrid,
  ListChecks,
  Maximize2,
  Menu,
  Minimize2,
  PhoneCall,
  Plus,
  Settings,
  Star,
  X,
} from "lucide-react";
import { auth } from "./lib/firebase";
import {
  approveUserAccess,
  deleteApplication,
  deleteBankRm,
  deleteCashflow,
  deleteLender,
  ensureUserProfile,
  fetchAllUsersForOwner,
  fetchLenders,
  fetchUserApplications,
  fetchUserBankRms,
  fetchUserCashflows,
  getFallbackCsvLenders,
  importCsvLendersIfMissing,
  isPrimeOwnerEmail,
  saveApplication,
  saveBankRm,
  saveCashflow,
  saveLender,
  setUserBlockedStatus,
  setUserDemoStatus,
  updateUserProfileDetails,
} from "./lib/firestore-data";
import {
  approveSubscriptionRequest,
  EMPTY_BILLING_SETTINGS,
  ensureUserSubscription,
  evaluateSubscriptionAccess,
  fetchAllSubscriptionRequestsForOwner,
  fetchAllSubscriptionsForOwner,
  fetchBillingSettings,
  fetchUserSubscriptionRequests,
  ownerSetUserSubscription,
  rejectSubscriptionRequest,
  saveBillingSettings,
  submitSubscriptionRequest,
} from "./lib/subscription-data";
import {
  claimDeviceSession,
  fetchAllActiveSessionsForOwner,
  forceReleaseDeviceSession,
  releaseDeviceSession,
  subscribeToOwnActiveSession,
} from "./lib/device-session";
import { AuthGate } from "./components/AuthGate";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LandingPage } from "./components/LandingPage";
import heroWorkspaceImg from "./assets/images/loandesk_dashboard_sample_1798901467632.jpg";
import { DashboardScreen } from "./components/screens/DashboardScreen";
import {
  EligibilityAndRatiosScreen,
  EmiCalculatorScreen,
} from "./components/screens/CalculatorsScreen";
import { LenderMatchingScreen } from "./components/screens/LenderMatchingScreen";
import {
  ApplicationsScreen,
  EMPTY_APPLICATION_DRAFT,
  type ApplicationDraft,
} from "./components/screens/ApplicationsScreen";
import { CashflowsScreen } from "./components/screens/CashflowsScreen";
import { LendersMasterScreen } from "./components/screens/LendersMasterScreen";
import {
  BackupScreen,
  OwnerDashboardScreen,
} from "./components/screens/BackupAndOwnerScreen";
import {
  DocumentChecklistScreen,
  WorkflowTrackerScreen,
} from "./components/screens/ChecklistAndWorkflowScreen";
import { LoanReportScreen } from "./components/screens/LoanReportScreen";
import { SubscriptionScreen } from "./components/screens/SubscriptionScreen";
import { BankRmDirectoryScreen } from "./components/screens/BankRmDirectoryScreen";
import type {
  ActiveSession,
  BankRmContact,
  BillingSettings,
  CashflowEntry,
  Lender,
  LenderMatchResult,
  LoanApplication,
  LoanType,
  NavTabId,
  SubscriptionRecord,
  SubscriptionRequest,
  UserProfile,
} from "./types/loandesk";

interface NavItem {
  id: NavTabId;
  label: string;
  icon: typeof LayoutGrid;
  group: "Overview" | "Loan Operations" | "Calculators & Reports" | "Network & Account";
  ownerOnly?: boolean;
}

const NAV_GROUPS: NavItem["group"][] = [
  "Overview",
  "Loan Operations",
  "Calculators & Reports",
  "Network & Account",
];

const NAV_ITEMS: NavItem[] = [
  { id: "owner", label: "Owner dashboard", icon: Crown, group: "Overview", ownerOnly: true },
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid, group: "Overview" },
  { id: "applications", label: "Customer & Application", icon: Plus, group: "Loan Operations" },
  { id: "matching", label: "Lender Matching", icon: Star, group: "Loan Operations" },
  { id: "workflow", label: "Workflow Tracker", icon: Clock, group: "Loan Operations" },
  { id: "checklist", label: "Document Checklist", icon: ListChecks, group: "Loan Operations" },
  { id: "emi", label: "EMI Calculation", icon: IndianRupee, group: "Calculators & Reports" },
  { id: "eligibility", label: "Eligibility & Ratios", icon: Check, group: "Calculators & Reports" },
  { id: "appraisal", label: "Cashflow & Payout", icon: FileSpreadsheet, group: "Calculators & Reports" },
  { id: "loan-report", label: "Loan Report", icon: FileText, group: "Calculators & Reports" },
  { id: "lenders", label: "Lender Master", icon: Building2, group: "Network & Account" },
  { id: "bank-rms", label: "Bank RM Directory", icon: PhoneCall, group: "Network & Account" },
  { id: "subscription", label: "Subscription & Billing", icon: CreditCard, group: "Network & Account" },
  { id: "data", label: "Data & Export", icon: Settings, group: "Network & Account" },
];

function LoanDeskWorkspace() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTabId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wideView, setWideView] = useState(false);

  const [lenders, setLenders] = useState<Lender[]>([]);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [cashflows, setCashflows] = useState<CashflowEntry[]>([]);
  const [bankRms, setBankRms] = useState<BankRmContact[]>([]);
  const [ownerUsers, setOwnerUsers] = useState<UserProfile[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(
    null
  );
  const [subLoaded, setSubLoaded] = useState(false);
  const [mySubRequests, setMySubRequests] = useState<SubscriptionRequest[]>([]);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(
    EMPTY_BILLING_SETTINGS
  );
  const [ownerSubscriptions, setOwnerSubscriptions] = useState<
    Record<string, SubscriptionRecord>
  >({});
  const [ownerSubRequests, setOwnerSubRequests] = useState<
    SubscriptionRequest[]
  >([]);
  const [ownerActiveSessions, setOwnerActiveSessions] = useState<
    Record<string, ActiveSession>
  >({});

  const [sessionState, setSessionState] = useState<
    "idle" | "checking" | "granted" | "error"
  >("idle");
  const [sessionError, setSessionError] = useState("");
  const [signedOutNotice, setSignedOutNotice] = useState("");
  const [replacedDeviceNotice, setReplacedDeviceNotice] = useState("");
  const isSigningOutRef = useRef(false);

  const [pendingAppDraft, setPendingAppDraft] =
    useState<ApplicationDraft | null>(null);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user || !user.email || !user.emailVerified) {
        setProfile(null);
        setSubscription(null);
        setSubLoaded(false);
        setMySubRequests([]);
        setOwnerSubscriptions({});
        setOwnerSubRequests([]);
        setOwnerActiveSessions({});
        setBankRms([]);
        setSessionState("idle");
        setSessionError("");
        isSigningOutRef.current = false;
        setAuthReady(true);
        return;
      }
      setProfileLoading(true);
      try {
        const pendingRaw = sessionStorage.getItem(
          `ld_pending_signup_${user.uid}`
        );
        let pendingParsed: { name?: string; mobile?: string } = {};
        if (pendingRaw) {
          try {
            pendingParsed = JSON.parse(pendingRaw) as {
              name?: string;
              mobile?: string;
            };
          } catch {
            pendingParsed = {};
          }
        }
        let prof = await ensureUserProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          initialName: pendingParsed.name,
          initialMobile: pendingParsed.mobile,
        });
        if (pendingRaw && !prof.blocked && !prof.mobile && pendingParsed.mobile) {
          await updateUserProfileDetails(
            user.uid,
            pendingParsed.name || prof.name,
            pendingParsed.mobile
          );
          prof = {
            ...prof,
            name: pendingParsed.name || prof.name,
            mobile: pendingParsed.mobile,
          };
        }
        if (pendingRaw) {
          sessionStorage.removeItem(`ld_pending_signup_${user.uid}`);
        }
        setProfile(prof);
        const primeOwner =
          isPrimeOwnerEmail(prof.email) && prof.role === "owner";
        if (primeOwner) {
          setActiveTab((prev) => (prev === "dashboard" ? "owner" : prev));
        } else {
          setActiveTab((prev) => (prev === "owner" ? "dashboard" : prev));
        }
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : "Failed to load user profile."
        );
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const loadWorkspaceData = useCallback(async (prof: UserProfile) => {
    if (prof.blocked || !prof.mobile) return;
    setDataError("");
    try {
      const primeOwner =
        isPrimeOwnerEmail(prof.email) && prof.role === "owner";
      const [initialLenders, loadedApps, loadedFlows, loadedBankRms, loadedBilling] =
        await Promise.all([
          fetchLenders(),
          fetchUserApplications(prof.userId),
          fetchUserCashflows(prof.userId),
          fetchUserBankRms(prof.userId),
          fetchBillingSettings(),
        ]);

      let loadedLenders = initialLenders;
      if (primeOwner) {
        const imported = await importCsvLendersIfMissing(loadedLenders);
        if (imported) {
          loadedLenders = await fetchLenders();
        }
      } else if (loadedLenders.length === 0) {
        loadedLenders = getFallbackCsvLenders();
      }

      setLenders(loadedLenders);
      setApplications(loadedApps);
      setCashflows(loadedFlows);
      setBankRms(loadedBankRms);
      setBillingSettings(loadedBilling);

      if (primeOwner) {
        const [users, subsMap, allReqs, sessionsMap] = await Promise.all([
          fetchAllUsersForOwner(),
          fetchAllSubscriptionsForOwner(),
          fetchAllSubscriptionRequestsForOwner(),
          fetchAllActiveSessionsForOwner(),
        ]);
        setOwnerUsers(users);
        setOwnerSubscriptions(subsMap);
        setOwnerSubRequests(allReqs);
        setOwnerActiveSessions(sessionsMap);
        setSubscription(null);
        setMySubRequests([]);
        setSubLoaded(true);
      } else {
        const [userSub, userReqs] = await Promise.all([
          ensureUserSubscription(prof.userId),
          fetchUserSubscriptionRequests(prof.userId),
        ]);
        setSubscription(userSub);
        setMySubRequests(userReqs);
        setOwnerUsers([]);
        setOwnerSubscriptions({});
        setOwnerSubRequests([]);
        setOwnerActiveSessions({});
        setSubLoaded(true);
      }
    } catch (err) {
      setSubLoaded(true);
      setDataError(
        err instanceof Error ? err.message : "Error loading workspace records."
      );
    }
  }, []);

  const verifyAndClaimDevice = useCallback(async (prof: UserProfile) => {
    if (prof.blocked || !prof.mobile) {
      setSessionState("idle");
      setSessionError("");
      setReplacedDeviceNotice("");
      return;
    }
    setSessionState("checking");
    setSessionError("");
    setDataError("");
    try {
      const result = await claimDeviceSession(prof.userId);
      setSignedOutNotice("");
      setReplacedDeviceNotice(
        result.replacedDeviceLabel
          ? `Your previous session on ${result.replacedDeviceLabel} has been signed out.`
          : ""
      );
      setSessionState("granted");
    } catch (err) {
      setSessionError(
        err instanceof Error
          ? err.message
          : "Could not verify active device session. Please try again."
      );
      setSessionState("error");
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setWideView(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullScreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore exit error
      }
      setIsFullscreen(false);
      setWideView(false);
      return;
    }
    setWideView((prev) => !prev);
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
      setWideView(true);
    } catch {
      // Fallback to wide full-viewport mode if iframe blocks native fullscreen
    }
  };

  useEffect(() => {
    if (profile && !profile.blocked && profile.mobile) {
      void verifyAndClaimDevice(profile);
    } else {
      setSessionState("idle");
      setSessionError("");
      setReplacedDeviceNotice("");
    }
  }, [profile, verifyAndClaimDevice]);

  useEffect(() => {
    if (
      sessionState === "granted" &&
      profile &&
      !profile.blocked &&
      profile.mobile
    ) {
      void loadWorkspaceData(profile);
    }
  }, [sessionState, profile, loadWorkspaceData]);

  // Listen in real time so signing in on another device (or Owner "Reset Device") immediately logs out this device
  useEffect(() => {
    if (sessionState !== "granted" || !profile?.userId) return;
    const unsub = subscribeToOwnActiveSession(
      profile.userId,
      (reason, otherSession) => {
        if (isSigningOutRef.current) return;
        isSigningOutRef.current = true;
        setSessionState("idle");
        setSessionError("");
        setReplacedDeviceNotice("");
        setSignedOutNotice(
          reason === "other_device"
            ? `You were signed out because your account was signed in on another device${otherSession?.deviceLabel ? ` (${otherSession.deviceLabel})` : ""}.`
            : "Your session was ended by the workspace owner. Please sign in again."
        );
        setShowSignIn(true);
        void signOut(auth);
      }
    );
    return unsub;
  }, [sessionState, profile?.userId]);

  const handleSignOut = async () => {
    isSigningOutRef.current = true;
    const uid = profile?.userId;
    if (uid && sessionState === "granted") {
      await releaseDeviceSession(uid);
    }
    setShowSignIn(false);
    setSessionState("idle");
    setSessionError("");
    setSignedOutNotice("");
    setReplacedDeviceNotice("");
    await signOut(auth);
  };

  if (!firebaseUser && !showSignIn) {
    return (
      <LandingPage
        heroImageUrl={heroWorkspaceImg}
        onOpenSignIn={() => {
          setShowSignIn(true);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const gate = (
    <AuthGate
      loading={
        !authReady ||
        profileLoading ||
        (Boolean(profile && !profile.blocked && profile.mobile) &&
          (sessionState === "idle" || sessionState === "checking"))
      }
      firebaseUserEmail={firebaseUser?.email ?? null}
      emailVerified={Boolean(firebaseUser?.emailVerified)}
      profile={profile}
      sessionNotice={signedOutNotice || null}
      onDismissSessionNotice={() => setSignedOutNotice("")}
      sessionError={sessionState === "error" ? sessionError : null}
      checkingSession={sessionState === "checking"}
      onRetrySessionCheck={
        profile ? () => void verifyAndClaimDevice(profile) : undefined
      }
      onProfileUpdated={(updated) => setProfile(updated)}
      onBackToHome={() => {
        setShowSignIn(false);
        setSignedOutNotice("");
        window.scrollTo({ top: 0 });
      }}
    />
  );

  if (
    !authReady ||
    profileLoading ||
    !firebaseUser ||
    !firebaseUser.emailVerified ||
    !profile ||
    profile.blocked ||
    !profile.mobile ||
    sessionState !== "granted"
  ) {
    return gate;
  }

  const isOwner = isPrimeOwnerEmail(profile.email) && profile.role === "owner";
  const subAccess = evaluateSubscriptionAccess(subscription, isOwner);
  const showPaywall =
    !isOwner &&
    subLoaded &&
    !subAccess.hasAccess &&
    activeTab !== "subscription" &&
    activeTab !== "data";

  const handleCreateAppFromMatch = (
    match: LenderMatchResult,
    requested: number,
    cibil: number,
    income: number,
    tenureYears: number,
    loanType: LoanType
  ) => {
    const midRate =
      match.lender.minRate > 0 && match.lender.maxRate > 0
        ? (match.lender.minRate + match.lender.maxRate) / 2
        : match.lender.minRate || match.lender.maxRate || 0;
    setPendingAppDraft({
      ...EMPTY_APPLICATION_DRAFT,
      applicationDate: new Date().toISOString().slice(0, 10),
      loanType,
      lenderName: match.lender.name,
      requestedAmountStr: requested > 0 ? String(Math.round(requested)) : "",
      interestRateStr: midRate > 0 ? String(midRate.toFixed(2)) : "",
      tenureMonthsStr: tenureYears > 0 ? String(Math.round(tenureYears * 12)) : "",
      cibilScoreStr: cibil > 0 ? String(cibil) : "",
      monthlyIncomeStr: income > 0 ? String(income) : "",
      stage: "Lead",
    });
    setActiveTab("applications");
  };

  const handleImportBackup = async (payload: {
    apps?: Array<Record<string, unknown>>;
    flows?: Array<Record<string, unknown>>;
  }) => {
    let importedCount = 0;
    if (Array.isArray(payload.apps)) {
      for (const item of payload.apps) {
        const applicantName = String(item.applicantName || "").trim();
        if (!applicantName) continue;
        await saveApplication(profile.userId, {
          applicantName,
          mobile: String(item.mobile || ""),
          pan: String(item.pan || ""),
          constitution: String(item.constitution || "Individual - Salaried"),
          loanType: String(item.loanType || "Home Loan"),
          lenderName: String(item.lenderName || ""),
          requestedAmount: Number(item.requestedAmount) || 0,
          sanctionedAmount: Number(item.sanctionedAmount) || 0,
          interestRate: Number(item.interestRate) || 0,
          tenureMonths: Number(item.tenureMonths) || 0,
          leadSource: String(item.leadSource || ""),
          applicationDate: String(
            item.applicationDate || new Date().toISOString().slice(0, 10)
          ),
          cibilScore: Number(item.cibilScore) || 0,
          monthlyIncome: Number(item.monthlyIncome) || 0,
          stage: (item.stage as LoanApplication["stage"]) || "Lead",
          checklist: Array.isArray(item.checked)
            ? item.checked.map(String)
            : [],
          notes: String(item.notes || ""),
        });
        importedCount++;
      }
    }
    if (Array.isArray(payload.flows)) {
      for (const f of payload.flows) {
        const title = String(f.title || "").trim();
        if (!title) continue;
        await saveCashflow(profile.userId, {
          title,
          category: String(f.category || "Payout / Commission"),
          kind: f.kind === "outflow" ? "outflow" : "inflow",
          amount: Number(f.amount) || 0,
          entryDate: String(
            f.entryDate || new Date().toISOString().slice(0, 10)
          ),
          applicationId: "",
          notes: String(f.notes || ""),
        });
        importedCount++;
      }
    }
    await loadWorkspaceData(profile);
    return importedCount;
  };

  const renderNavList = (onSelect?: () => void) => {
    const visible = NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner);

    return (
      <nav className="space-y-4" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => {
          const groupItems = visible.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group}
              </div>
              {groupItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isLocked =
                  !isOwner &&
                  subLoaded &&
                  !subAccess.hasAccess &&
                  item.id !== "subscription" &&
                  item.id !== "data";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      onSelect?.();
                    }}
                    className={`group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-[#edf3ff] text-[#183f7e] font-semibold shadow-[inset_0_0_0_1px_rgba(32,81,154,0.14)]"
                        : isLocked
                          ? "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                          : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        isActive
                          ? "text-[#20519a]"
                          : "text-slate-500 group-hover:text-slate-800 group-hover:scale-105"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col">
      {/* Full-width Top Brand Header matching screenshots */}
      <header className="bg-brand-gradient text-white px-5 lg:px-6 h-16 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`${wideView ? "" : "lg:hidden"} p-1.5 text-white hover:bg-white/10 rounded-lg cursor-pointer`}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="text-lg font-bold tracking-tight leading-tight">
              Loan Desk
            </div>
            <div className="text-xs text-blue-100 truncate">
              Integrated Loan Processing &amp; Documentation Suite
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isOwner && subLoaded && (
            <button
              type="button"
              onClick={() => setActiveTab("subscription")}
              className={`hidden md:inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subAccess.isActivePaid
                  ? "bg-emerald-500/20 text-emerald-100 border border-emerald-300/30 hover:bg-emerald-500/30"
                  : subAccess.isTrial
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : "bg-amber-400 text-slate-900 hover:bg-amber-300"
              }`}
            >
              {subAccess.isActivePaid
                ? `${subscription?.plan === "yearly" ? "Yearly" : "Monthly"} · ${subAccess.daysRemaining}d left`
                : subAccess.isTrial
                  ? `Trial · ${subAccess.daysRemaining}d left`
                  : "Plan Expired"}
            </button>
          )}
          <span className="hidden sm:inline text-xs font-medium text-blue-100">
            {profile.email}
          </span>
          <button
            type="button"
            onClick={toggleFullScreen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen || wideView ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Exit full screen
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Full screen
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Body: Left White Sidebar + Main Content */}
      <div className="flex-1 flex min-h-0">
        {!wideView && (
          <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-slate-200 px-3 py-4 no-print">
            <div className="sticky top-20">{renderNavList()}</div>
          </aside>
        )}

        {mobileMenuOpen && (
          <div className={`fixed inset-0 z-50 flex ${wideView ? "" : "lg:hidden"}`}>
            <div
              className="fixed inset-0 bg-slate-900/40 ld-modal-backdrop"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 flex flex-col z-10 p-3 ld-drawer-in">
              <div className="flex items-center justify-between px-2 pb-3 mb-2 border-b border-slate-200">
                <span className="font-bold text-slate-900">Loan Desk</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderNavList(() => setMobileMenuOpen(false))}
              </div>
            </aside>
          </div>
        )}

        <main
          className={`flex-1 min-w-0 p-6 lg:p-8 w-full ${
            wideView ? "max-w-none" : "max-w-7xl mx-auto"
          }`}
        >
          {replacedDeviceNotice && (
            <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 flex items-center justify-between gap-3">
              <span>{replacedDeviceNotice}</span>
              <button
                type="button"
                onClick={() => setReplacedDeviceNotice("")}
                className="text-blue-700 hover:text-blue-900 cursor-pointer shrink-0"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {dataError && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {dataError}
            </div>
          )}

          {showPaywall ? (
            <SubscriptionScreen
              profile={profile}
              subscription={subscription}
              access={subAccess}
              requests={mySubRequests}
              billingSettings={billingSettings}
              isPaywall
              onSubmitRequest={async ({ plan, paymentMethod, paymentReference }) => {
                await submitSubscriptionRequest({
                  userId: profile.userId,
                  userName: profile.name,
                  userEmail: profile.email,
                  userMobile: profile.mobile,
                  plan,
                  paymentMethod,
                  paymentReference,
                });
                await loadWorkspaceData(profile);
              }}
              onOpenBackup={() => setActiveTab("data")}
            />
          ) : (
            <div key={activeTab} className="ld-page-enter">
              {activeTab === "owner" && isOwner && (
                <OwnerDashboardScreen
                  users={ownerUsers}
                  currentUserId={profile.userId}
                  subscriptionsByUser={ownerSubscriptions}
                  activeSessionsByUser={ownerActiveSessions}
                  subscriptionRequests={ownerSubRequests}
                  billingSettings={billingSettings}
                  onApproveUser={async (userId) => {
                    await approveUserAccess(userId);
                    await loadWorkspaceData(profile);
                  }}
                  onToggleBlock={async (userId, blocked) => {
                    await setUserBlockedStatus(userId, blocked);
                    await loadWorkspaceData(profile);
                  }}
                  onToggleDemo={async (userId, isDemo) => {
                    await setUserDemoStatus(userId, isDemo);
                    await loadWorkspaceData(profile);
                  }}
                  onResetUserSession={async (userId) => {
                    await forceReleaseDeviceSession(userId);
                    await loadWorkspaceData(profile);
                  }}
                  onApproveRequest={async (request, adminNote) => {
                    await approveSubscriptionRequest({
                      request,
                      ownerUid: profile.userId,
                      adminNote,
                      existingSub: ownerSubscriptions[request.userId] ?? null,
                    });
                    await loadWorkspaceData(profile);
                  }}
                  onRejectRequest={async (requestId, adminNote) => {
                    await rejectSubscriptionRequest(
                      requestId,
                      profile.userId,
                      adminNote
                    );
                    await loadWorkspaceData(profile);
                  }}
                  onManageUserSubscription={async (params) => {
                    await ownerSetUserSubscription({
                      ...params,
                      ownerUid: profile.userId,
                      existingSub:
                        ownerSubscriptions[params.targetUserId] ?? null,
                    });
                    await loadWorkspaceData(profile);
                  }}
                  onSaveBillingSettings={async (settings) => {
                    await saveBillingSettings(settings);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "dashboard" && (
                <DashboardScreen
                  applications={applications}
                  lenders={lenders}
                  bankRms={bankRms}
                  cashflows={cashflows}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === "applications" && (
                <ApplicationsScreen
                  applications={applications}
                  lenders={lenders}
                  isOwner={isOwner}
                  initialDraft={pendingAppDraft}
                  onClearInitialDraft={() => setPendingAppDraft(null)}
                  onSave={async (data, existingId) => {
                    await saveApplication(profile.userId, data, existingId);
                    await loadWorkspaceData(profile);
                  }}
                  onDelete={async (id) => {
                    await deleteApplication(profile.userId, id);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "matching" && (
                <LenderMatchingScreen
                  lenders={lenders}
                  isOwner={isOwner}
                  onCreateApplicationFromMatch={handleCreateAppFromMatch}
                  onSaveLender={async (data, existingId) => {
                    await saveLender(data, existingId);
                    await loadWorkspaceData(profile);
                  }}
                  onDeleteLender={async (id) => {
                    await deleteLender(id);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "emi" && <EmiCalculatorScreen />}
              {activeTab === "eligibility" && <EligibilityAndRatiosScreen />}

              {activeTab === "checklist" && <DocumentChecklistScreen />}

              {activeTab === "appraisal" && (
                <CashflowsScreen
                  cashflows={cashflows}
                  onSave={async (data, existingId) => {
                    await saveCashflow(profile.userId, data, existingId);
                    await loadWorkspaceData(profile);
                  }}
                  onDelete={async (id) => {
                    await deleteCashflow(id);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "workflow" && (
                <WorkflowTrackerScreen
                  applications={applications}
                  isOwner={isOwner}
                  onChangeStage={async (app, nextStage) => {
                    await saveApplication(
                      profile.userId,
                      {
                        applicantName: app.applicantName,
                        mobile: app.mobile,
                        pan: app.pan || "",
                        constitution: app.constitution || "Individual - Salaried",
                        loanType: app.loanType,
                        lenderName: app.lenderName,
                        requestedAmount: app.requestedAmount,
                        sanctionedAmount: app.sanctionedAmount,
                        interestRate: app.interestRate,
                        tenureMonths: app.tenureMonths,
                        leadSource: app.leadSource || "",
                        applicationDate: app.applicationDate || "",
                        cibilScore: app.cibilScore,
                        monthlyIncome: app.monthlyIncome,
                        stage: nextStage,
                        checklist: app.checklist,
                        notes: app.notes,
                      },
                      app.id
                    );
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "loan-report" && (
                <LoanReportScreen applications={applications} />
              )}

              {activeTab === "lenders" && (
                <LendersMasterScreen
                  lenders={lenders}
                  isOwner={isOwner}
                  onSave={async (data, existingId) => {
                    await saveLender(data, existingId);
                    await loadWorkspaceData(profile);
                  }}
                  onDelete={async (id) => {
                    await deleteLender(id);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "bank-rms" && (
                <BankRmDirectoryScreen
                  bankRms={bankRms}
                  lenders={lenders}
                  onSave={async (data, existingId) => {
                    await saveBankRm(profile.userId, data, existingId);
                    await loadWorkspaceData(profile);
                  }}
                  onDelete={async (id) => {
                    await deleteBankRm(id);
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "subscription" && (
                <SubscriptionScreen
                  profile={profile}
                  subscription={subscription}
                  access={subAccess}
                  requests={mySubRequests}
                  billingSettings={billingSettings}
                  onSubmitRequest={async ({
                    plan,
                    paymentMethod,
                    paymentReference,
                  }) => {
                    await submitSubscriptionRequest({
                      userId: profile.userId,
                      userName: profile.name,
                      userEmail: profile.email,
                      userMobile: profile.mobile,
                      plan,
                      paymentMethod,
                      paymentReference,
                    });
                    await loadWorkspaceData(profile);
                  }}
                />
              )}

              {activeTab === "data" && (
                <BackupScreen
                  applications={applications}
                  cashflows={cashflows}
                  lenders={lenders}
                  onImportBackup={handleImportBackup}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoanDeskWorkspace />
    </ErrorBoundary>
  );
}
