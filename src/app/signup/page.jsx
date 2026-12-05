"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import Toast from "@/components/shared/Toast";
import AuthShell, { AuthError, GoogleButton } from "@/components/auth/AuthShell";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

export default function SignUpPage() {
  const router = useRouter();
  const { signInWithGoogle, user, isLoading: authLoading } = useAuth();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasAcceptedLegal, setHasAcceptedLegal] = useState(false);
  const [toast, setToast] = useState(null);
  const redirect = typeof window === "undefined"
    ? null
    : getSafeRedirectPath(new URLSearchParams(window.location.search).get("redirect"));

  const showToast = (message, type) => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (user && !authLoading) {
      const redirect = getSafeRedirectPath(
        new URLSearchParams(window.location.search).get("redirect"),
      );
      router.replace(redirect || "/home");
    }
  }, [user, authLoading, router]);

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6" role="status" aria-live="polite">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-fg font-display tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-fg-muted">Checking your session…</p>
        </div>
      </main>
    );
  }

  if (user) {
    return null;
  }

  const handleGoogleSignIn = async () => {
    if (!hasAcceptedLegal) {
      setError("Please review and accept the Privacy Policy and Terms of Use first.");
      return;
    }
    setError("");
    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 100));

    try {
      await signInWithGoogle();
    } catch (err) {
      setIsSubmitting(false);
      if (
        err.message?.includes("provider") ||
        err.message?.includes("disabled")
      ) {
        showToast("Google Sign-In is not available yet.", "error");
      } else {
        setError(err.message || "Google sign-in failed");
      }
    }
  };

  return (
    <>
      <AuthShell title="Create your account" subtitle="Free forever. Sign up with Google to keep your progress and use AI feedback.">
        <AuthError message={error} />
        <label className="mb-5 flex items-start gap-3 text-sm leading-6 text-fg-muted">
          <input
            type="checkbox"
            checked={hasAcceptedLegal}
            onChange={(event) => setHasAcceptedLegal(event.target.checked)}
            disabled={isSubmitting}
            className="mt-1 h-4 w-4 shrink-0 accent-brand-500"
          />
          <span>
            I have read and agree to the <Link href="/privacy" className="font-semibold text-ink-brand underline">Privacy Policy</Link> and <Link href="/terms" className="font-semibold text-ink-brand underline">Terms of Use</Link>. If I am under 18, my parent or legal guardian has reviewed them and given permission.
          </span>
        </label>
        <GoogleButton onClick={handleGoogleSignIn} disabled={isSubmitting || !hasAcceptedLegal} loading={isSubmitting} />
        <p className="mt-6 text-center text-sm text-fg-subtle">
          Already have an account?{" "}
          <Link href={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"} className="font-semibold text-ink-brand hover:underline">
            Sign in
          </Link>
        </p>
      </AuthShell>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}
