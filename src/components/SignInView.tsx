/**
 * AOU AI Campus Assistant — file purpose
 * Email/password sign-in screen. Supabase Auth verifies the credentials;
 * the app only chooses the requested portal and then loads the profile.
 */

import React, { useState } from 'react';
import { Lang, UI_COPY } from '../data/aouData';
import { supabase } from '../lib/supabase';

interface SignInViewProps {
  lang: Lang;
  isDark: boolean;
  portal?: 'student' | 'staff' | 'admin' | null;
  externalError?: string | null;
  onClearError?: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onBack: () => void;
}

/**
 * Email/password sign-in screen.
 * Supabase Auth verifies the password; the chosen portal is checked after the
 * profile is loaded, and a mismatched role is rejected.
 */
export const SignInView: React.FC<SignInViewProps> = ({
  lang,
  isDark,
  portal,
  externalError,
  onClearError,
  onToggleTheme,
  onToggleLang,
  onBack,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';
  const portalLabel =
    portal === 'student'
      ? t.navStudent
      : portal === 'staff'
      ? t.navStaff
      : portal === 'admin'
      ? t.navAdmin
      : null;
  const headerTitle = portalLabel ? `${portalLabel} · ${t.signInTitle}` : t.signInTitle;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError?.();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(
        lang === 'ar'
          ? 'يرجى إدخال البريد الإلكتروني الجامعي الصحيح.'
          : 'Please enter a valid @aou.edu.kw email address.'
      );
      return;
    }
    if (!password.trim()) {
      setError(lang === 'ar' ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      return;
    }

    setBusy(true);
    setError(null);
    // Supabase Auth checks the password hash; the React app never stores passwords.
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setBusy(false);

    if (authError) {
      setError(
        lang === 'ar'
          ? 'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.'
          : 'Could not sign in. Check your email and password.'
      );
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError(
        lang === 'ar'
          ? 'أدخل بريدك الجامعي أولاً.'
          : 'Enter your university email first.'
      );
      return;
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface dark:bg-dark-surface corner-mint-tint">
      {/* Shared app header */}
      <header className="sticky top-0 z-20 w-full border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to landing page"
              title="Back to landing page"
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined text-[22px]">
                {isRtl ? 'arrow_forward' : 'arrow_back'}
              </span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-gutter-xs flex-shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label="Toggle language between English and Arabic"
              title="Toggle language"
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined text-[20px]">translate</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light and dark theme"
              title="Toggle theme"
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span className="material-symbols-outlined text-[20px]">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Centered Card: 420px wide */}
      <main className="flex-1 flex items-center justify-center px-page-mobile py-gutter-xl">
        <div className="w-full max-w-[420px] bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg shadow-sm p-gutter-2xl flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {portalLabel ? `${portalLabel} · ${t.signInTitle}` : t.signInTitle}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {portalLabel
                ? lang === 'ar'
                  ? `سجّل الدخول للوصول إلى ${portalLabel}.`
                  : `Sign in to access the ${portalLabel} portal.`
                : t.signInSubline}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                {t.emailLabel}
              </span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  onClearError?.();
                }}
                placeholder="name@aou.edu.kw"
                className="w-full min-h-[44px] px-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.passwordLabel}
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      onClearError?.();
                    }}
                    placeholder={t.passwordPlaceholder}
                    className={`w-full min-h-[44px] py-2.5 rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none ${
                      lang === 'ar' ? 'pr-gutter-md pl-11' : 'pl-gutter-md pr-11'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface absolute ${
                      lang === 'ar' ? 'left-0' : 'right-0'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleForgotPassword()}
                  className="inline-flex items-center min-h-[36px] font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  {t.forgotPassword}
                </button>
              </div>
            </div>

            {forgotSent && (
              <p className="font-label text-label-sm text-light-accent dark:text-dark-accent">
                {t.forgotPasswordSent}
              </p>
            )}

            {(externalError || error) && (
              <p className="font-label text-label-sm text-error">{externalError || error}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
            >
              <span>{busy ? (lang === 'ar' ? 'جارٍ تسجيل الدخول…' : 'Signing in…') : t.signInTitle}</span>
            </button>
          </form>

          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline dark:border-dark-outline">
            <p className="text-center font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.adminNote}
            </p>
          </div>
        </div>
      </main>

      <div className="h-16" aria-hidden="true" />
    </div>
  );
};
