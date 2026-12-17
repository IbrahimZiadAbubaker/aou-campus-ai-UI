/**
 * AOU AI Campus Assistant — file purpose
 * Landing screen for the public assistant. Shows the three portal entry
 * points and the recent conversation sidebar.
 */

import React from 'react';
import { Lang, PortalId, UI_COPY } from '../data/aouData';
import { TopActions } from './TopActions';

interface PortalsLandingViewProps {
  lang: Lang;
  isDark: boolean;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignIn: () => void;
  onSignOut: () => void | Promise<void>;
  onSelectPortal: (portal: PortalId) => void;
}

/**
 * Public landing screen and entry point to the three portals.
 */
export const PortalsLandingView: React.FC<PortalsLandingViewProps> = ({
  lang,
  isDark,
  onToggleTheme,
  onToggleLang,
  onSignIn,
  onSignOut,
  onSelectPortal,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const cards: {
    id: PortalId;
    icon: string;
    metaEn: string;
    metaAr: string;
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
    ctaEn: string;
    ctaAr: string;
    highlight?: boolean;
  }[] = [
    {
      id: 'public',
      icon: 'public',
      metaEn: 'No sign-in',
      metaAr: 'دون تسجيل',
      titleEn: 'Public Portal',
      titleAr: 'البوابة العامة',
      descEn:
        'Explore programmes, admission requirements, tuition fees and Ardiya campus services.',
      descAr:
        'استكشف البرامج الأكاديمية، شروط القبول، الرسوم الدراسية وخدمات فرع العارضية.',
      ctaEn: 'Open Public Chat',
      ctaAr: 'فتح المحادثة العامة',
      highlight: true,
    },
    {
      id: 'student',
      icon: 'school',
      metaEn: 'Student ID',
      metaAr: 'الرقم الجامعي',
      titleEn: 'Student Portal',
      titleAr: 'بوابة الطالب',
      descEn:
        'Check degree progress, GPA, next lecture, prerequisites and tuition balance.',
      descAr:
        'تابع التقدم الدراسي، المعدل التراكمي، المحاضرة القادمة، المتطلبات والرصيد.',
      ctaEn: 'Enter Student Portal',
      ctaAr: 'دخول بوابة الطالب',
    },
    {
      id: 'staff',
      icon: 'badge',
      metaEn: 'Faculty & advisors',
      metaAr: 'أعضاء التدريس',
      titleEn: 'Staff Portal',
      titleAr: 'بوابة الهيئة التدريسية',
      descEn:
        'View active teaching sections, enrolled rosters, advisees and office hours.',
      descAr:
        'استعرض الشُعب الدراسية، كشوف الطلبة المسجلين، قوائم الإرشاد والساعات المكتبية.',
      ctaEn: 'Enter Staff Portal',
      ctaAr: 'دخول بوابة الهيئة التدريسية',
    },
    {
      id: 'admin',
      icon: 'fact_check',
      metaEn: 'Human-in-the-loop',
      metaAr: 'المراجعة البشرية',
      titleEn: 'Admin HITL Queue',
      titleAr: 'قائمة المراجعة البشرية',
      descEn:
        'Review unanswered campus questions and publish verified knowledge articles.',
      descAr:
        'راجع الأسئلة المصعّدة وانشر مقالات معرفية معتمدة في قاعدة المعرفة.',
      ctaEn: 'Open HITL Queue',
      ctaAr: 'فتح قائمة المراجعة',
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col justify-between bg-light-surface dark:bg-dark-surface corner-mint-tint">
      <header className="sticky top-0 z-30 w-full border-b border-light-outline/80 dark:border-dark-outline/80 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)]">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-headline text-label-sm flex-shrink-0">
              {t.brandShort}
            </span>
            <div className="flex items-baseline gap-gutter-sm min-w-0">
              <span className="hidden md:inline font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {t.brandFull}
              </span>
              <span className="hidden lg:inline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted whitespace-nowrap">
                {t.campusShort}
              </span>
            </div>
          </div>

          <TopActions
            lang={lang}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onToggleLang={onToggleLang}
            onSignIn={onSignIn}
            onSignOut={onSignOut}
          />
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-page-mobile md:px-page-desktop pt-gutter-lg pb-gutter-xl md:py-section">
        <section className="flex flex-col items-center text-center gap-gutter-sm md:gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md max-w-4xl">
            <p className="font-label text-label-sm uppercase tracking-[0.16em] text-light-primary dark:text-dark-primary">
              {t.campusLabel}
            </p>
            <h1 className="font-display text-[26px] leading-[1.12] md:text-[54px] md:leading-[1.05] tracking-[-0.04em] text-light-on-surface dark:text-dark-on-surface text-balance">
              <span className="md:hidden">{isRtl ? 'مساعد AOU الذكي' : 'AOU AI Assistant'}</span>
              <span className="hidden md:inline">{t.welcomeHubTitle}</span>
            </h1>
            <p className="hidden md:block font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty max-w-2xl mx-auto">
              {t.welcomeHubSub}
            </p>
            <p className="md:hidden font-body text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty max-w-2xl mx-auto">
              {isRtl
                ? 'رفيقك الجامعي الذكي للقبول والبرامج والرسوم والمقررات والخدمات اليومية في الجامعة العربية المفتوحة بالكويت، بالعربية والإنجليزية.'
                : 'Your bilingual campus companion for admissions, programmes, tuition, courses and daily services at Arab Open University Kuwait.'}
            </p>
          </div>
        </section>

        <section className={`mt-gutter-lg md:mt-gutter-2xl ${isRtl ? 'text-right' : 'text-left'}`}>
          <div className="flex items-center justify-between gap-gutter-md mb-gutter-sm md:mb-gutter-md">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              {t.navigatePortal}
            </h2>
            <span className="hidden md:inline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t.fourPortals}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm md:gap-gutter-lg">
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectPortal(card.id)}
                className={`group flex flex-col justify-between gap-gutter-sm md:gap-gutter-lg p-gutter-md md:p-gutter-xl rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline ${
                  isRtl ? 'text-right' : 'text-left'
                } transition-colors duration-state-change hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary`}
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span
                      className={`inline-flex items-center justify-center w-10 h-10 rounded ${
                        card.highlight
                          ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                          : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-primary dark:text-dark-primary border border-light-outline dark:border-dark-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
                    </span>
                    <span className="hidden md:inline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {isRtl ? card.metaAr : card.metaEn}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface pt-gutter-xs">
                    {isRtl ? card.titleAr : card.titleEn}
                  </h3>
                  <p className="hidden md:block font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {isRtl ? card.descAr : card.descEn}
                  </p>
                </div>

                <div className="hidden md:flex items-center justify-between pt-gutter-sm border-t border-light-outline dark:border-dark-outline">
                  <span className="hidden md:inline font-label text-label-lg text-light-primary dark:text-dark-primary">
                    {isRtl ? card.ctaAr : card.ctaEn}
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
                    {isRtl ? 'chevron_left' : 'chevron_right'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <div className="mt-gutter-lg md:mt-gutter-2xl border border-light-outline dark:border-dark-outline rounded-lg p-gutter-md md:p-gutter-lg flex items-start gap-gutter-sm bg-light-surface-secondary dark:bg-dark-surface-secondary">
          <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary flex-shrink-0" aria-hidden="true">
            verified_user
          </span>
          <p className="font-body text-label-sm md:text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {isRtl
              ? 'إجابات البوابة العامة مبنية على معرفة موثوقة من الجامعة العربية المفتوحة في الكويت. تتطلب بوابة الطالب والهيئة التدريسية تسجيل الدخول وتطبق وصولاً حسب الصلاحيات.'
              : 'Public answers are grounded in verified AOU Kuwait knowledge. Student and staff portals require sign-in and apply role-based access to private records.'}
          </p>
        </div>
      </main>

      <footer className="px-page-mobile md:px-page-desktop py-gutter-md md:py-gutter-lg border-t border-light-outline dark:border-dark-outline text-center">
        <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {t.footerLine}
        </p>
        <p className="hidden md:block font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-gutter-xs">
          {t.footerDeveloper}
        </p>
      </footer>
    </div>
  );
};
