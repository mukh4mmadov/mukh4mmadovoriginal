"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/lib/supabase/auth';
import { getSafeRedirectPath } from '@/lib/auth/redirect';

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, profile, isLoading, applyProfileUpdate } = useAuth();
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      const redirect = getSafeRedirectPath(
        new URLSearchParams(window.location.search).get('redirect'),
      );
      if (!user) {
        const loginUrl = new URL('/login', window.location.origin);
        if (redirect) loginUrl.searchParams.set('redirect', redirect);
        router.replace(`${loginUrl.pathname}${loginUrl.search}`);
      } else if (profile?.full_name || profile?.is_guest) {
        router.replace(redirect || '/');
      }
    }
  }, [user, profile, isLoading, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your name');
      return;
    }

    setIsSubmitting(true);

    try {
      if (user) {
        applyProfileUpdate(await authService.updateProfile(user.id, { full_name: fullName.trim() }));
        const redirect = getSafeRedirectPath(
          new URLSearchParams(window.location.search).get('redirect'),
        );
        router.replace(redirect || '/');
      }
    } catch (err) {
      setError(err.message || 'Failed to update profile');
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="auth-experience min-h-screen flex items-center justify-center bg-canvas">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-fg/30 border-t-white" />
      </div>
    );
  }

  return (
    <div className="auth-experience min-h-screen relative overflow-hidden bg-canvas">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-canvas via-brand-500/5 to-surface" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-2xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-brand-500 to-brand-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-fg" />
              </div>
              <h1 className="text-2xl font-extrabold text-fg mb-2 font-display tracking-tight">Complete your profile</h1>
              <p className="text-fg-subtle">Please enter your display name to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="fullName" className="text-sm font-medium text-fg-muted">
                  Full name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-fg-subtle" aria-hidden="true" />
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-fg/5 border border-fg/10 rounded-lg text-fg placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="John Doe"
                    required
                    maxLength={100}
                    autoComplete="name"
                    disabled={isSubmitting}
                    autoFocus
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg" role="alert">
                  <p className="text-sm text-ink-danger">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-brand-500 text-white font-semibold rounded-xl shadow-glow hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-canvas transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-fg/30 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
