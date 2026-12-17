/**
 * AOU AI Campus Assistant — file purpose
 * Staff dashboard: sections, distinct students, advisees, today schedule
 * and the staff chat. All data is scoped by the staff member JWT.
 */

import React, { useEffect, useState } from 'react';
import { ChatMessage, Lang, UI_COPY } from '../data/aouData';
import { ChatThreadArea } from './ChatThreadArea';
import { TopActions } from './TopActions';
import { useAuth } from '../lib/auth';
import {
  DAYS_AR,
  DAYS_EN,
  clock,
  loadStaffDashboard,
  type StaffDashboard,
} from '../lib/portalData';

interface StaffPortalViewProps {
  lang: Lang;
  isDark: boolean;
  hitlCount: number;
  showHitlLink: boolean;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  escalatedIds: Record<string, boolean>;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
  onOpenHitlQueue: () => void;
  onSendMessage: (text: string, attachment?: { name: string; preview: string }) => void;
  onEscalateMessage: (msg: ChatMessage) => void;
}

/**
 * Staff dashboard and chat for the signed-in instructor/advisor.
 * Sections, students, advisees and schedule are all scoped by the staff JWT.
 */
export const StaffPortalView: React.FC<StaffPortalViewProps> = ({
  lang,
  isDark,
  hitlCount,
  showHitlLink,
  messages,
  isLoading,
  error,
  escalatedIds,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
  onOpenHitlQueue,
  onSendMessage,
  onEscalateMessage,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';
  const { profile } = useAuth();
  const [dashboard, setDashboard] = useState<StaffDashboard | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDataError(null);
    loadStaffDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((error: unknown) => {
        if (active) {
          setDataError(error instanceof Error ? error.message : 'Unable to load staff data.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const displayName = isRtl
    ? profile?.full_name_ar || profile?.full_name_en
    : profile?.full_name_en || profile?.full_name_ar;
  const shortName = displayName?.trim().split(/\s+/)[0] ?? '';
  const days = isRtl ? DAYS_AR : DAYS_EN;
  const sectionsCount = dashboard?.sections.length ?? 0;
  const studentCount = dashboard?.studentCount ?? 0;
  const adviseeCount = dashboard?.adviseeCount ?? 0;

  const kuwaitWeekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'Asia/Kuwait',
  }).format(new Date());
  const weekdayIndex: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const todayDow = weekdayIndex[kuwaitWeekday] ?? new Date().getDay();
  const todaysSchedule = (dashboard?.schedule ?? []).filter((row) => row.dayOfWeek === todayDow);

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
              {t.staffPortalTitle}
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
          {/* Section 1: Greeting, Three Summary Cards, and Today List */}
        <section aria-label="Faculty overview and today's schedule" className="flex flex-col gap-gutter-md md:gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-headline-md md:text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
              <span className="md:hidden">
                {shortName
                  ? isRtl
                    ? `مرحباً، ${shortName}`
                    : `Welcome, ${shortName}`
                  : isRtl
                  ? 'مرحباً'
                  : 'Welcome'}
              </span>
              <span className="hidden md:inline">
                {displayName
                  ? isRtl
                    ? `مرحباً، ${displayName}`
                    : `Welcome, ${displayName}`
                  : isRtl
                  ? 'مرحباً'
                  : 'Welcome'}
              </span>
            </h1>
            <p className="font-body text-label-sm md:text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              <span className="md:hidden">
                {dashboard?.facultyName || t.staffSubline}
              </span>
              <span className="hidden md:inline">
                {profile?.email || t.staffSubline}
                {dashboard?.facultyName ? ` · ${dashboard.facultyName}` : ''}
              </span>
            </p>
          </div>

          {dataError && <p className="font-label text-label-sm text-error">{dataError}</p>}

          <div className="grid grid-cols-3 gap-gutter-xs md:gap-gutter-lg items-stretch">
            <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.sectionsLabel}
              </span>
              <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {sectionsCount} {isRtl ? 'هذا الفصل' : 'this term'}
              </span>
            </div>

            <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.studentsLabel}
              </span>
              <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {studentCount} {isRtl ? 'مسجل' : 'enrolled'}
              </span>
            </div>

            <div className="h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-lg flex flex-col items-start justify-between gap-gutter-xs md:gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.adviseesLabel}
              </span>
              <span className="font-headline text-label-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {adviseeCount}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t.todayLabel}
              </h2>
              {showHitlLink && (
                <button
                  type="button"
                  onClick={onOpenHitlQueue}
                  className="inline-flex items-center min-h-[36px] font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary tabular-nums"
                >
                  {t.openHitlLink} ({hitlCount})
                </button>
              )}
            </div>

            <ul className="divide-y divide-light-outline dark:divide-dark-outline border-y border-light-outline dark:border-dark-outline">
              {todaysSchedule.slice(0, 6).map((row, index) => (
                <li
                  key={`${row.courseCode}-${row.sectionNo}-${row.dayOfWeek}-${index}`}
                  className={`${index >= 3 ? 'hidden md:flex' : 'flex'} py-gutter-md items-center justify-between gap-gutter-sm`}
                >
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {row.courseCode} · {days[row.dayOfWeek] ?? ''} {clock(row.startTime)}–
                    {clock(row.endTime)}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {row.roomCode ?? '—'}
                  </span>
                </li>
              ))}
              {dashboard && todaysSchedule.length === 0 && (
                <li className="py-gutter-md font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {isRtl ? 'لا توجد محاضرات مجدولة.' : 'No scheduled classes.'}
                </li>
              )}
            </ul>
          </div>
        </section>
        </div>

        {/* Section 2: Staff Assistant Chat */}
        <ChatThreadArea
          lang={lang}
          welcomeText={t.staffChatWelcome}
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
