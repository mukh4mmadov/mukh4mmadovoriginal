"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import Toast from "@/components/shared/Toast";
import AuthShell, { AuthError, GoogleButton } from "@/components/auth/AuthShell";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, user, isLoading: authLoading } = useAuth();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const redirect = typeof window === "undefined"
    ? null
    : (() => {
        const params = new URLSearchParams(window.location.search);
        return getSafeRedirectPath(params.get("redirect") || params.get("next"));
      })();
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
    const urlParams = new URLSearchParams(window.location.search);
    const urlError = urlParams.get("error");
    const errorDescription = urlParams.get("error_description");

    if (urlError) {
      setError(errorDescription || "Authentication failed. Please try again.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (user && !authLoading) {
      const urlParams = new URLSearchParams(window.location.search);
      const redirect = getSafeRedirectPath(urlParams.get("redirect") || urlParams.get("next"));
      if (redirect) {
        router.replace(redirect);
      } else {
        router.replace("/home");
      }
    }
  }, [user, authLoading, router]);

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6" role="status" aria-live="polite">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-fg font-display tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-fg-muted">Checking your session…</p>
        </div>
      </main>
    );
  }

  if (user) {
    return null;
  }

  const handleGoogleSignIn = async () => {
    setError("");
    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 100));

    try {
      const forceAccountSelection =
        new URLSearchParams(window.location.search).get("choose_account") === "1";
      await signInWithGoogle({ forceAccountSelection });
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
      <AuthShell title="Sign in" subtitle="Use your Google account to save progress and unlock AI feedback.">
        <AuthError message={error} />
        <GoogleButton onClick={handleGoogleSignIn} disabled={isSubmitting} loading={isSubmitting} />
        <p className="mt-6 text-center text-sm text-fg-subtle">
          New here?{" "}
          <Link href={redirect ? `/signup?redirect=${encodeURIComponent(redirect)}` : "/signup"} className="font-semibold text-ink-brand hover:underline">
            Create an account
          </Link>
        </p>
      </AuthShell>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}
