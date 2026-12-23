import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { updateUserProfileDetails } from "../lib/firestore-data";
import firebaseConfig from "../../firebase-applet-config.json";
import type { ActiveSession, UserProfile } from "../types/loandesk";
import { toMillis } from "../lib/subscription-data";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  LogOut,
  MailCheck,
  MonitorSmartphone,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

interface AuthGateProps {
  loading: boolean;
  firebaseUserEmail: string | null;
  emailVerified: boolean;
  profile: UserProfile | null;
  sessionConflict?: ActiveSession | null;
  checkingSession?: boolean;
  onRetrySessionCheck?: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
  onBackToHome?: () => void;
}

export function AuthGate({
  loading,
  firebaseUserEmail,
  emailVerified,
  profile,
  sessionConflict = null,
  checkingSession = false,
  onRetrySessionCheck,
  onProfileUpdated,
  onBackToHome,
}: AuthGateProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");

  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [emailProviderDisabled, setEmailProviderDisabled] = useState(false);
  const [authNotice, setAuthNotice] = useState("");

  const [nameInput, setNameInput] = useState(profile?.name || "");
  const [mobileInput, setMobileInput] = useState(profile?.mobile || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setAuthError("");
    setEmailProviderDisabled(false);
    setAuthNotice("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Could not complete Google sign-in."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    setEmailProviderDisabled(false);
    setAuthNotice("");
    try {
      if (mode === "signin") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        if (mobile.trim()) {
          sessionStorage.setItem(
            `ld_pending_signup_${cred.user.uid}`,
            JSON.stringify({
              name: fullName.trim(),
              mobile: mobile.trim(),
            })
          );
        }
        await sendEmailVerification(cred.user);
        setAuthNotice(
          "Account created. Check your inbox for the verification link before signing in."
        );
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setAuthNotice("Password reset link sent to your email.");
      }
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code ?? "")
          : "";
      const msg = err instanceof Error ? err.message : String(err);
      const combined = `${code} ${msg}`;
      if (combined.includes("auth/operation-not-allowed")) {
        setEmailProviderDisabled(true);
        setAuthError(
          `Email/Password sign-in is turned off in Firebase Console for project ${firebaseConfig.projectId}.`
        );
      } else if (combined.includes("auth/email-already-in-use")) {
        setAuthError(
          "This email already exists (for example via Google). Click Forgot password? below to set an Email/Password login for this address."
        );
      } else if (
        combined.includes("auth/invalid-credential") ||
        combined.includes("auth/user-not-found") ||
        combined.includes("auth/wrong-password")
      ) {
        setAuthError(
          "Incorrect email or password. If you previously signed in with Google, use Continue with Google below or click Forgot password? to set a password."
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-gradient flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 text-center shadow-lg">
          <div className="h-5 w-36 bg-slate-200 rounded mx-auto animate-pulse" />
          <div className="h-3.5 w-52 bg-slate-100 rounded mx-auto mt-3 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!firebaseUserEmail) {
    return (
      <div className="min-h-screen bg-brand-gradient flex flex-col items-center justify-center p-6">
        <div className="text-center text-white mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Loan Desk</h1>
          <p className="mt-1.5 text-sm text-blue-100">
            Integrated Loan Processing &amp; Documentation Suite
          </p>
        </div>

        <div className="w-full max-w-[440px] bg-white rounded-2xl p-7 shadow-xl">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#183661] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to website</span>
            </button>
          )}
          <h2 className="text-xl font-bold text-slate-900">
            {mode === "signin"
              ? "Sign in to your account"
              : mode === "signup"
                ? "Create your account"
                : "Reset your password"}
          </h2>

          {authError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 leading-relaxed space-y-2">
              <p>{authError}</p>
              {emailProviderDisabled && (
                <>
                  <p className="text-red-800/90">
                    Open <strong>Authentication → Sign-in method</strong>, click{" "}
                    <strong>Email/Password</strong>, turn it <strong>Enable</strong>,
                    and click <strong>Save</strong>.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={FIREBASE_AUTH_PROVIDERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-800 transition-colors"
                    >
                      Enable in Firebase Console
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleSignIn}
                      className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                    >
                      Use Google instead
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {authNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed">
              {authNotice}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile number
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {mode !== "reset" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#20519a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busy
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send reset link"}
            </button>
          </form>

          <div className="mt-4 space-y-1.5 text-sm">
            {mode === "signin" && (
              <>
                <div className="text-slate-600">
                  New here?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setAuthError("");
                      setEmailProviderDisabled(false);
                      setAuthNotice("");
                    }}
                    className="font-semibold text-[#20519a] hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setAuthError("");
                      setEmailProviderDisabled(false);
                      setAuthNotice("");
                    }}
                    className="font-semibold text-[#20519a] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              </>
            )}

            {mode !== "signin" && (
              <div className="text-slate-600">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setAuthError("");
                    setEmailProviderDisabled(false);
                    setAuthNotice("");
                  }}
                  className="font-semibold text-[#20519a] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            )}
          </div>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  if (!emailVerified) {
    return (
      <div className="min-h-screen bg-brand-gradient flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <MailCheck className="w-5 h-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Verify your email address
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            A verification link was sent to {firebaseUserEmail}. Confirm your email and reload to unlock your Loan Desk workspace.
          </p>
          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#20519a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4380] cursor-pointer"
            >
              I have verified
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  if (profile.blocked) {
    const isPendingApproval = profile.approvalStatus === "pending";
    return (
      <div className="min-h-screen bg-brand-gradient flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              isPendingApproval
                ? "bg-amber-50 text-amber-600"
                : "bg-red-50 text-red-600"
            }`}
          >
            {isPendingApproval ? (
              <Clock className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {isPendingApproval
              ? "Access pending owner approval"
              : "Workspace access paused"}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {isPendingApproval ? (
              <>
                Loan Desk is currently invite-only. Your account (
                <strong>{profile.email}</strong>) has been registered and is
                waiting for the workspace owner to approve your access.
              </>
            ) : (
              <>
                Access for {profile.email} has been paused by the workspace
                owner. Contact your administrator to restore access.
              </>
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
            {isPendingApproval && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Check status</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!profile.mobile) {
    const handleSaveDetails = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!nameInput.trim() || !mobileInput.trim()) return;
      setSavingProfile(true);
      try {
        await updateUserProfileDetails(
          profile.userId,
          nameInput.trim(),
          mobileInput.trim()
        );
        onProfileUpdated({
          ...profile,
          name: nameInput.trim(),
          mobile: mobileInput.trim(),
        });
      } finally {
        setSavingProfile(false);
      }
    };

    return (
      <div className="min-h-screen bg-brand-gradient flex items-center justify-center p-6">
        <form
          onSubmit={handleSaveDetails}
          className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl"
        >
          <h1 className="text-xl font-bold text-slate-900">
            Complete advisor profile
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Confirm your name and mobile number for {profile.email}.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full name
              </label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile number
              </label>
              <input
                type="tel"
                required
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Sign out
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {savingProfile ? "Saving..." : "Save and open desk"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (sessionConflict) {
    const signedInMs = toMillis(sessionConflict.signedInAt);
    const signedInText = signedInMs
      ? new Date(signedInMs).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    return (
      <div className="min-h-screen bg-brand-gradient flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <MonitorSmartphone className="w-5 h-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Already signed in on another device
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Your account (<strong>{profile.email}</strong>) is currently active
            on another device. Only one device can stay signed in at a time.
            Please sign out from the previous device first, then try again here.
          </p>

          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 space-y-1">
            <div>
              <span className="text-amber-800/80">Active device:</span>{" "}
              <strong className="font-semibold">
                {sessionConflict.deviceLabel || "Another device"}
              </strong>
            </div>
            {signedInText && (
              <div>
                <span className="text-amber-800/80">Signed in:</span>{" "}
                <span className="font-mono">{signedInText}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
            {onRetrySessionCheck && (
              <button
                type="button"
                disabled={checkingSession}
                onClick={onRetrySessionCheck}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#20519a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4380] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checkingSession ? "animate-spin" : ""}`}
                />
                <span>{checkingSession ? "Checking..." : "Check again"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
