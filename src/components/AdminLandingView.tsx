/**
 * AOU AI Campus Assistant — file purpose
 * Admin overview screen. Provides entry cards for the HITL queue and
 * the user-management screen.
 */

import React, { useEffect, useState } from 'react';
import { HitlQuestion, KnowledgeArticle, Lang } from '../data/aouData';
import { loadAdminDashboard, type AdminDashboard } from '../lib/portalData';
import { TopActions } from './TopActions';

interface AdminLandingViewProps {
  lang: Lang;
  isDark: boolean;
  queue: HitlQuestion[];
  publishedArticles: KnowledgeArticle[];
  onOpenQueue: (tab: 'new' | 'review' | 'published') => void;
  onOpenUsers: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
}

/**
 * Admin overview screen with entry points to the queue and user directory.
 */
export const AdminLandingView: React.FC<AdminLandingViewProps> = ({
  lang,
  isDark,
  queue,
  publishedArticles,
  onOpenQueue,
  onOpenUsers,
  onOpenSettings,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
}) => {
  const isRtl = lang === 'ar';
  const newCount = queue.filter((q) => q.status === 'new').length;
  const reviewCount = queue.filter((q) => q.status === 'review').length;
  const openCount = newCount + reviewCount;

  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void loadAdminDashboard()
        .then((data) => {
          if (!active) return;
          setDashboard(data);
          setDashboardError(null);
        })
        .catch((err: unknown) => {
          if (active) setDashboardError(err instanceof Error ? err.message : 'Could not load dashboard.');
        });
    };
    load();
    const interval = window.setInterval(load, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const maxTrend = Math.max(1, ...(dashboard?.trend ?? []).map((d) => Math.max(d.received, d.published)));


  const stats = [
    {
      key: 'new' as const,
      value: newCount,
      label: isRtl ? 'جديد' : 'New',
      hint: isRtl ? 'بانتظار المراجعة' : 'Waiting for review',
      color: 'text-light-primary dark:text-dark-primary',
    },
    {
      key: 'review' as const,
      value: reviewCount,
      label: isRtl ? 'قيد المراجعة' : 'In review',
      hint: isRtl ? 'قيد المعالجة' : 'Being handled',
      color: 'text-light-accent dark:text-dark-accent',
    },
    {
      key: 'published' as const,
      value: publishedArticles.length,
      label: isRtl ? 'منشور' : 'Published',
      hint: isRtl ? 'أحدث المقالات' : 'Recent articles',
      color: 'text-light-accent dark:text-dark-accent',
    },
  ];

  const latest = [...queue]
    .sort((a, b) => (a.status === 'new' ? -1 : 1) - (b.status === 'new' ? -1 : 1))
    .slice(0, 3);

  return (
    <div className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto bg-light-surface dark:bg-dark-surface corner-mint-tint">
      <header className="sticky top-0 z-20 w-full bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline">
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
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {isRtl ? 'بوابة الإدارة' : 'Admin portal'}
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

      <main className="w-full max-w-[1120px] mx-auto px-page-mobile md:px-gutter-xl py-gutter-xl md:py-gutter-2xl flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
            {isRtl ? 'الإدارة' : 'Administration'}
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            {isRtl ? 'لوحة المعلومات' : 'Dashboard'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-2xl">
            {isRtl
              ? 'راقب حالة الأسئلة، تغطية المعرفة، وصول البوابة العامة، وآخر عمليات الإدارة.'
              : 'Monitor queue health, knowledge coverage, public access and recent admin activity.'}
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm md:gap-gutter-lg" aria-label="Admin summary">
          {stats.map((stat) => (
            <button
              key={stat.key}
              type="button"
              onClick={() => onOpenQueue(stat.key)}
              className="text-start h-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md hover:border-light-primary dark:hover:border-dark-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {stat.label}
              </span>
              <span className={`font-display text-display-lg-mobile md:text-display-lg tabular-nums ${stat.color}`}>{stat.value}</span>
              <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {stat.hint}
              </span>
            </button>
          ))}
        </section>

        {dashboardError && (
          <p className="font-label text-label-sm text-error" role="alert">
            {dashboardError}
          </p>
        )}

        {dashboard && (
          <>
            <section
              className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm md:gap-gutter-lg"
              aria-label="Operational metrics"
            >
              {[
                {
                  label: isRtl ? 'مقالات تنتظر التضمين' : 'Pending embeddings',
                  value: dashboard.kpis.pendingEmbeddings,
                  icon: 'auto_awesome',
                },
                {
                  label: isRtl ? 'مقالات منشورة' : 'Published articles',
                  value: dashboard.kpis.publishedArticles,
                  icon: 'library_books',
                },
                {
                  label: isRtl ? 'المستخدمون النشطون' : 'Active people',
                  value: dashboard.kpis.students + dashboard.kpis.staff,
                  icon: 'group',
                },
                {
                  label: isRtl ? 'مستندات / أجزاء' : 'Documents / chunks',
                  value: `${dashboard.kpis.documents} / ${dashboard.kpis.chunks}`,
                  icon: 'description',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <span className="flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {kpi.icon}
                    </span>
                    {kpi.label}
                  </span>
                  <span className="font-display text-display-lg-mobile tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {kpi.value}
                  </span>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-gutter-lg">
              <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'الأسئلة الواردة — آخر 7 أيام' : 'Questions received — last 7 days'}
                  </h2>
                  <span className="flex items-center gap-gutter-sm font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-light-accent dark:bg-dark-accent" />
                      {isRtl ? 'واردة' : 'received'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" />
                      {isRtl ? 'منشورة' : 'published'}
                    </span>
                  </span>
                </div>
                <div className="h-40 flex items-end justify-between gap-gutter-xs md:gap-gutter-sm">
                  {dashboard.trend.map((day) => (
                    <div key={day.date} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-gutter-xs">
                      <div className="w-full h-32 flex items-end justify-center gap-0.5">
                        <span
                          title={`${day.received} received`}
                          className="w-2.5 md:w-3 rounded-t bg-light-accent dark:bg-dark-accent"
                          style={{ height: `${Math.max(4, (day.received / maxTrend) * 100)}%` }}
                        />
                        <span
                          title={`${day.published} published`}
                          className="w-2.5 md:w-3 rounded-t bg-light-primary dark:bg-dark-primary"
                          style={{ height: `${Math.max(4, (day.published / maxTrend) * 100)}%` }}
                        />
                      </div>
                      <span className="font-label text-[10px] md:text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {new Date(day.date).toLocaleDateString(isRtl ? 'ar-KW' : 'en-GB', {
                          weekday: 'short',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'يحتاج إلى انتباه' : 'Needs attention'}
                </h2>
                {dashboard.attention.oldOpen +
                  dashboard.attention.pendingEmbeddings +
                  dashboard.attention.failedDocuments ===
                0 ? (
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {isRtl ? 'كل شيء تحت السيطرة.' : 'Everything is healthy.'}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    <li className="flex justify-between gap-gutter-sm">
                      <span>{isRtl ? 'أسئلة مفتوحة لأكثر من 24 ساعة' : 'Open for more than 24 hours'}</span>
                      <strong className="tabular-nums">{dashboard.attention.oldOpen}</strong>
                    </li>
                    <li className="flex justify-between gap-gutter-sm">
                      <span>{isRtl ? 'مقالات بدون تضمين' : 'Articles without embedding'}</span>
                      <strong className="tabular-nums">{dashboard.attention.pendingEmbeddings}</strong>
                    </li>
                    <li className="flex justify-between gap-gutter-sm">
                      <span>{isRtl ? 'مستندات فشلت' : 'Failed documents'}</span>
                      <strong className="tabular-nums">{dashboard.attention.failedDocuments}</strong>
                    </li>
                  </ul>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-gutter-lg">
              <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md bg-light-surface-secondary dark:bg-dark-surface-secondary">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'سياسة البوابة العامة' : 'Public portal policy'}
                </h2>
                <div className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  <span className="flex justify-between gap-gutter-sm">
                    <span>{isRtl ? 'مدة الجلسة' : 'Session limit'}</span>
                    <strong>{Math.round(dashboard.policy.sessionSeconds / 60)} {isRtl ? 'دقيقة' : 'min'}</strong>
                  </span>
                  <span className="flex justify-between gap-gutter-sm">
                    <span>{isRtl ? 'جلسات جديدة' : 'New sessions'}</span>
                    <strong>{dashboard.policy.newSessionLimit}</strong>
                  </span>
                  <span className="flex justify-between gap-gutter-sm">
                    <span>{isRtl ? 'الطلاب' : 'Students'}</span>
                    <strong>{dashboard.policy.studentsEnabled ? (isRtl ? 'مسموح' : 'Allowed') : isRtl ? 'معطل' : 'Disabled'}</strong>
                  </span>
                  <span className="flex justify-between gap-gutter-sm">
                    <span>{isRtl ? 'الموظفون' : 'Staff'}</span>
                    <strong>{dashboard.policy.staffEnabled ? (isRtl ? 'مسموح' : 'Allowed') : isRtl ? 'معطل' : 'Disabled'}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="min-h-[40px] px-gutter-lg rounded border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface dark:hover:bg-dark-surface"
                >
                  {isRtl ? 'فتح الإعدادات' : 'Open settings'}
                </button>
              </div>

              <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'آخر عمليات الإدارة' : 'Recent admin activity'}
                </h2>
                {dashboard.recentAudit.length === 0 ? (
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {isRtl ? 'لا توجد عمليات مسجلة.' : 'No admin activity recorded.'}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-sm">
                    {dashboard.recentAudit.map((row, index) => (
                      <li key={`${row.createdAt}-${index}`} className="flex items-start justify-between gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        <span>
                          <strong className="capitalize">{row.action.replace('_', ' ')}</strong>
                          {' · '}
                          {row.actor} → {row.target}
                        </span>
                        <time className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted whitespace-nowrap">
                          {new Date(row.createdAt).toLocaleDateString(isRtl ? 'ar-KW' : 'en-GB')}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-gutter-lg">
          <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'أحدث الأسئلة' : 'Latest questions'}
              </h2>
              <button
                type="button"
                onClick={() => onOpenQueue('new')}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                {isRtl ? 'فتح القائمة' : 'Open queue'}
              </button>
            </div>

            {latest.length === 0 ? (
              <div className="py-gutter-xl text-center border border-dashed border-light-outline dark:border-dark-outline rounded-lg">
                <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {isRtl ? 'لا توجد أسئلة جديدة حالياً.' : 'No new questions right now.'}
                </p>
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-light-outline dark:divide-dark-outline">
                {latest.map((q) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => onOpenQueue(q.status)}
                      className="w-full text-start py-gutter-md flex flex-col gap-gutter-xs hover:text-light-primary dark:hover:text-dark-primary"
                    >
                      <span className="flex items-center gap-gutter-sm">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {q.status === 'new' ? (isRtl ? 'جديد' : 'New') : isRtl ? 'قيد المراجعة' : 'In review'}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {isRtl ? q.portalAr : q.portal}
                        </span>
                      </span>
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                        {isRtl ? q.textAr : q.textEn}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md bg-light-surface-secondary dark:bg-dark-surface-secondary">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isRtl ? 'ملخص سير العمل' : 'Workflow at a glance'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {isRtl
                ? 'كل إجابة منشورة تصبح مقالة معرفية قابلة للاسترجاع.'
                : 'Every published answer becomes a retrievable knowledge article.'}
            </p>
            <div className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              <span className="flex items-center justify-between gap-gutter-sm">
                <span>{isRtl ? 'أسئلة مفتوحة' : 'Open questions'}</span>
                <span className="font-label tabular-nums">{openCount}</span>
              </span>
              <span className="flex items-center justify-between gap-gutter-sm">
                <span>{isRtl ? 'مقالات منشورة' : 'Published articles'}</span>
                <span className="font-label tabular-nums">{publishedArticles.length}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenQueue('review')}
              className="mt-auto min-h-[44px] px-gutter-lg rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
            >
              {isRtl ? 'بدء المراجعة' : 'Start reviewing'}
            </button>
            <button
              type="button"
              onClick={onOpenUsers}
              className="min-h-[44px] px-gutter-lg rounded border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface dark:hover:bg-dark-surface transition-colors"
            >
              {isRtl ? 'دليل المستخدمين' : 'User directory'}
            </button>
          </div>
        </section>

      </main>
    </div>
  );
};

