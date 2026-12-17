/**
 * AOU AI Campus Assistant — file purpose
 * Student dashboard: programme, GPA, credits, balance, holds and next class,
 * plus the student chat and HITL escalation action.
 */

import React, { useEffect, useState } from 'react';
import { ChatMessage, Lang, UI_COPY } from '../data/aouData';
import { ChatThreadArea } from './ChatThreadArea';
import { TopActions } from './TopActions';
import { useAuth } from '../lib/auth';
import { loadStudentDashboard, type StudentDashboard } from '../lib/portalData';

interface StudentPortalViewProps {
  lang: Lang;
  isDark: boolean;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  escalatedIds: Record<string, boolean>;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
  onSendMessage: (text: string, attachment?: { name: string; preview: string }) => void;
  onEscalateMessage: (msg: ChatMessage) => void;
}

/**
 * Student dashboard and chat for the signed-in student.
 * Shows only the student's own academic and financial summary.
 */
export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  lang,
  isDark,
  messages,
  isLoading,
  error,
  escalatedIds,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
  onSendMessage,
  onEscalateMessage,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';
  const { profile } = useAuth();
  const [dashboard, setDashboard] = useState<StudentDashboard | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDataError(null);
    loadStudentDashboard(lang)
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((error: unknown) => {
        if (active) {
          setDataError(error instanceof Error ? error.message : 'Unable to load student data.');
        }
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const displayName = isRtl
    ? dashboard?.fullNameAr ||
      dashboard?.fullNameEn ||
      profile?.full_name_ar ||
      profile?.full_name_en
    : dashboard?.fullNameEn ||
      dashboard?.fullNameAr ||
      profile?.full_name_en ||
      profile?.full_name_ar;

  const gpa = dashboard ? dashboard.gpa.toFixed(2) : '—';
  const earnedCredits = dashboard?.earnedCredits ?? '—';
  const totalCredits = dashboard?.totalCredits ?? '—';
  const balance = dashboard ? `KWD ${dashboard.balance.toFixed(0)}` : '—';
  const shortName = displayName?.trim().split(/\s+/)[0] ?? '';

  return (
    <div className="flex-1 min-w-0 flex flex-col h-dvh overflow-y-auto bg-light-surface dark:bg-dark-surface corner-mint-tint">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 w-full border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface dark:text-dark-on-surface flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {t.studentPortalTitle}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm flex-shrink-0">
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

      {/* Content Column + Shared Chat Shell */}
      <main className="flex-1 w-full flex flex-col">
        <div className="w-full max-w-[760px] mx-auto px-page-mobile md:px-0 pt-gutter-md md:pt-gutter-2xl pb-gutter-sm md:pb-gutter-lg flex flex-col gap-gutter-md md:gap-gutter-xl">
          {/* Greeting & Subline */}
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-headline-md md:text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
            <span className="md:hidden">
              {shortName
                ? isRtl
                  ? `أهلاً، ${shortName}`
                  : `Welcome, ${shortName}`
                : isRtl
                ? 'أهلاً بعودتك'
                : 'Welcome back'}
            </span>
            <span className="hidden md:inline">
              {displayName
                ? isRtl
                  ? `أهلاً بعودتك، ${displayName}`
                  : `Welcome back, ${displayName}`
                : isRtl
                ? 'أهلاً بعودتك'
                : 'Welcome back'}
            </span>
          </h1>
          <p className="font-body text-label-sm md:text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums break-words">
            <span className="md:hidden">
              {dashboard
                ? `${dashboard.programCode} · ${dashboard.studentNo}`
                : t.studentSubline}
            </span>
            <span className="hidden md:inline">
              {dashboard
                ? `${isRtl ? dashboard.programNameAr || dashboard.programName : dashboard.programName} (${dashboard.programCode}) · ${
                    isRtl ? 'طالب' : 'Student'
                  } ${dashboard.studentNo}`
                : t.studentSubline}
            </span>
          </p>
        </div>

        {dataError && (
          <p className="font-label text-label-sm text-error">{dataError}</p>
        )}

        {/* Three Summary Cards */}
        <section
          aria-label="Academic summary"
          className="grid grid-cols-3 gap-gutter-xs md:gap-gutter-lg items-stretch"
        >
          <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.gpaLabel}
            </span>
            <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {gpa} / 4.00
            </span>
          </div>

          <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.creditsLabel}
            </span>
            <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {earnedCredits} / {totalCredits}
            </span>
          </div>

          <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.balanceLabel}
            </span>
            <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {isRtl ? `${balance} مستحق` : `${balance} due`}
            </span>
          </div>
        </section>

        {/* Next class + Registration status */}
        <section
          aria-label="Schedule and registration status"
          className="divide-y divide-light-outline dark:divide-dark-outline border-y border-light-outline dark:border-dark-outline"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs sm:gap-gutter-sm py-gutter-sm md:py-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                calendar_today
              </span>
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                {t.nextClassLabel}
              </span>
            </div>
            <span className="font-body text-label-sm md:text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              {dashboard?.nextClass ??
                (isRtl ? 'لا توجد محاضرة قادمة' : 'No upcoming class')}
            </span>
          </div>

          <div className={`${dashboard?.holdsCount ? 'flex' : 'hidden md:flex'} items-center justify-between gap-gutter-sm py-gutter-sm md:py-gutter-md`}>
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {t.regStatusLabel}
            </span>
            <span className="inline-flex items-center gap-gutter-sm px-gutter-md py-1 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm">
              <span
                className="w-2 h-2 rounded-full bg-light-accent dark:bg-dark-accent"
                aria-hidden="true"
              />
              <span>
                {dashboard?.holdsCount
                  ? isRtl
                    ? `${dashboard.holdsCount} قيود`
                    : `${dashboard.holdsCount} hold${dashboard.holdsCount > 1 ? 's' : ''}`
                  : t.noHolds}
              </span>
            </span>
          </div>
        </section>
        </div>

        {/* Student Assistant Chat */}
        <ChatThreadArea
          lang={lang}
          welcomeText={t.studentChatWelcome}
          hideWelcomeOnMobile
          messages={messages}
          isLoading={isLoading}
          error={error}
          onSendMessage={onSendMessage}
          onEscalateMessage={onEscalateMessage}
          escalatedIds={escalatedIds}
        />
      </main>
    </div>
  );
};
