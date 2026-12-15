/**
 * AOU AI Campus Assistant — file purpose
 * Admin settings screen. Controls the public chat policy and default theme,
 * separated from the admin dashboard.
 */

import React, { useEffect, useState } from 'react';
import { Lang } from '../data/aouData';
import {
  loadPublicPolicy,
  savePublicPolicy,
  loadDefaultTheme,
  saveDefaultTheme,
  DEFAULT_PUBLIC_POLICY,
  type PublicPolicy,
} from '../lib/portalData';
import { TopActions } from './TopActions';

interface AdminSettingsViewProps {
  lang: Lang;
  isDark: boolean;
  onBackToOverview: () => void;
  onDefaultThemeChanged: (theme: 'light' | 'dark') => void;
  onPolicyChanged: (policy: PublicPolicy) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
}

/**
 * Settings form for public chat limits, role access and the default theme.
 * Only active admins can save; the database functions enforce that rule.
 */
export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  lang,
  isDark,
  onBackToOverview,
  onDefaultThemeChanged,
  onPolicyChanged,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
}) => {
  const isRtl = lang === 'ar';
  const [sessionMinutes, setSessionMinutes] = useState(3);
  const [newSessionLimit, setNewSessionLimit] = useState(3);
  const [studentsEnabled, setStudentsEnabled] = useState(true);
  const [staffEnabled, setStaffEnabled] = useState(true);
  const [defaultTheme, setDefaultTheme] = useState<'light' | 'dark'>('dark');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadPublicPolicy(), loadDefaultTheme()])
      .then(([policy, theme]) => {
        if (!active) return;
        setSessionMinutes(Math.max(0.5, Math.round((policy.sessionSeconds / 60) * 10) / 10));
        setNewSessionLimit(policy.newSessionLimit);
        setStudentsEnabled(policy.studentsEnabled);
        setStaffEnabled(policy.staffEnabled);
        setDefaultTheme(theme);
      })
      .catch(() => {
        if (!active) return;
        setSessionMinutes(DEFAULT_PUBLIC_POLICY.sessionSeconds / 60);
        setNewSessionLimit(DEFAULT_PUBLIC_POLICY.newSessionLimit);
        setStudentsEnabled(true);
        setStaffEnabled(true);
        setDefaultTheme('dark');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const seconds = Math.round(sessionMinutes * 60);
    if (!Number.isFinite(seconds) || seconds < 30 || seconds > 3600) {
      setError(
        isRtl
          ? 'يجب أن تكون المدة بين 30 ثانية و60 دقيقة.'
          : 'The limit must be between 30 seconds and 60 minutes.'
      );
      return;
    }
    if (!Number.isFinite(newSessionLimit) || newSessionLimit < 0 || newSessionLimit > 20) {
      setError(
        isRtl ? 'عدد الجلسات الجديدة يجب أن يكون بين 0 و20.' : 'New sessions must be between 0 and 20.'
      );
      return;
    }

    setSaving(true);
    try {
      const [savedPolicy, savedTheme] = await Promise.all([
        savePublicPolicy({
          sessionSeconds: seconds,
          newSessionLimit: Math.round(newSessionLimit),
          studentsEnabled,
          staffEnabled,
        }),
        saveDefaultTheme(defaultTheme),
      ]);
      setSessionMinutes(Math.max(0.5, Math.round((savedPolicy.sessionSeconds / 60) * 10) / 10));
      setNewSessionLimit(savedPolicy.newSessionLimit);
      setStudentsEnabled(savedPolicy.studentsEnabled);
      setStaffEnabled(savedPolicy.staffEnabled);
      setDefaultTheme(savedTheme);
      onDefaultThemeChanged(savedTheme);
      onPolicyChanged(savedPolicy);
      setMessage(isRtl ? 'تم حفظ الإعدادات.' : 'Settings saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isRtl ? 'تعذر حفظ الإعدادات.' : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto bg-light-surface dark:bg-dark-surface corner-mint-tint">
      <header className="sticky top-0 z-20 w-full border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface dark:text-dark-on-surface flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <button
              type="button"
              onClick={onBackToOverview}
              aria-label={isRtl ? 'العودة إلى لوحة الإدارة' : 'Back to admin overview'}
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary"
            >
              <span className="material-symbols-outlined text-[20px]">
                {isRtl ? 'arrow_forward' : 'arrow_back'}
              </span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {isRtl ? 'الإعدادات' : 'Settings'}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <TopActions
              lang={lang}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              onToggleLang={onToggleLang}
              onSignOut={onSignOut}
            />
          </div>
        </div>
      </header>

      <main className="w-full max-w-[960px] mx-auto px-page-mobile md:px-gutter-xl py-gutter-xl md:py-gutter-2xl flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
            {isRtl ? 'الإدارة' : 'Administration'}
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            {isRtl ? 'إعدادات النظام' : 'System settings'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-2xl">
            {isRtl
              ? 'التحكم في جلسة المساعد العام، صلاحية البوابة العامة، والمظهر الافتراضي.'
              : 'Control the public assistant session, public portal access, and the default interface theme.'}
          </p>
        </section>

        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-gutter-lg">
          <section className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'جلسة المساعد العام' : 'Public assistant session'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {isRtl
                  ? 'المدة الافتراضية 3 دقائق، وعدد الجلسات الجديدة بعد انتهاء الوقت 3.'
                  : 'Defaults: 3 minutes per session and 3 new sessions after expiry.'}
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-gutter-lg">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'المدة (دقائق)' : 'Limit (minutes)'}
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={60}
                  step={0.5}
                  value={sessionMinutes}
                  disabled={loading || saving}
                  onChange={(e) => setSessionMinutes(Number(e.target.value))}
                  className="w-36 min-h-[40px] px-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'جلسات جديدة بعد الانتهاء' : 'New sessions after expiry'}
                </span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={1}
                  value={newSessionLimit}
                  disabled={loading || saving}
                  onChange={(e) => setNewSessionLimit(Number(e.target.value))}
                  className="w-36 min-h-[40px] px-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>
            </div>
          </section>

          <section className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'صلاحية البوابة العامة' : 'Public portal access'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {isRtl
                  ? 'تتحكم في وصول الطلاب والموظفين المسجلين إلى البوابة العامة. الزوار غير المسجلين يبقون قادرين على استخدامها.'
                  : 'Controls signed-in student and staff access to the public portal. Anonymous visitors remain able to use it.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              <input
                type="checkbox"
                checked={studentsEnabled}
                disabled={loading || saving}
                onChange={(e) => setStudentsEnabled(e.target.checked)}
              />
              {isRtl ? 'السماح للطلاب' : 'Allow students'}
            </label>
            <label className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              <input
                type="checkbox"
                checked={staffEnabled}
                disabled={loading || saving}
                onChange={(e) => setStaffEnabled(e.target.checked)}
              />
              {isRtl ? 'السماح للموظفين' : 'Allow staff'}
            </label>
          </section>

          <section className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'المظهر الافتراضي' : 'Default theme'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {isRtl
                  ? 'يُستخدم للجلسات الجديدة التي لم تحفظ تفضيلاً للمظهر.'
                  : 'Used for new sessions that have no saved theme preference.'}
              </p>
            </div>
            <label className="flex flex-col gap-gutter-xs max-w-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'الثيم' : 'Theme'}
              </span>
              <select
                value={defaultTheme}
                disabled={loading || saving}
                onChange={(e) => setDefaultTheme(e.target.value === 'light' ? 'light' : 'dark')}
                className="min-h-[40px] px-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="dark">{isRtl ? 'داكن' : 'Dark'}</option>
                <option value="light">{isRtl ? 'فاتح' : 'Light'}</option>
              </select>
            </label>
          </section>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="submit"
              disabled={loading || saving}
              className="min-h-[44px] px-gutter-xl rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
            >
              {saving
                ? isRtl
                  ? 'جارٍ الحفظ…'
                  : 'Saving…'
                : isRtl
                ? 'حفظ الإعدادات'
                : 'Save settings'}
            </button>
            <button
              type="button"
              onClick={onBackToOverview}
              className="min-h-[44px] px-gutter-xl rounded border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface dark:hover:bg-dark-surface"
            >
              {isRtl ? 'العودة إلى اللوحة' : 'Back to dashboard'}
            </button>
          </div>

          {message && (
            <p className="font-label text-label-sm text-light-accent dark:text-dark-accent" role="status">
              {message}
            </p>
          )}
          {error && (
            <p className="font-label text-label-sm text-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </main>
    </div>
  );
};
