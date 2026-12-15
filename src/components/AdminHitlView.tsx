/**
 * AOU AI Campus Assistant — file purpose
 * Admin HITL workspace: New / In review / Published tabs, answer editor,
 * publish action, article edits and queue refresh.
 */

import React, { useEffect, useState } from 'react';
import { HitlQuestion, KnowledgeArticle, Lang, UI_COPY } from '../data/aouData';
import { TopActions } from './TopActions';

interface AdminHitlViewProps {
  lang: Lang;
  isDark: boolean;
  initialTab?: 'new' | 'review' | 'published';
  queue: HitlQuestion[];
  publishedArticles: KnowledgeArticle[];
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
  onBackToOverview: () => void;
  onRefreshQueue: () => void | Promise<void>;
  onUpdateStatus: (id: string, status: 'new' | 'review' | 'rejected') => void | Promise<void>;
  onPublishAnswer: (payload: {
    id: string;
    answerEn: string;
    answerAr: string;
    category: string;
    audience: string;
  }) => Promise<void>;
  onUpdateArticle: (payload: {
    id: string;
    questionEn: string;
    questionAr: string;
    answerEn: string;
    answerAr: string;
    category: string;
    audience: string;
    isPublished?: boolean;
  }) => Promise<void>;
}

/**
 * Admin workspace for the human-in-the-loop queue.
 * Shows New/In review/Published questions, the answer editor and article edits.
 */
export const AdminHitlView: React.FC<AdminHitlViewProps> = ({
  lang,
  isDark,
  initialTab = 'new',
  queue,
  publishedArticles,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
  onBackToOverview,
  onRefreshQueue,
  onUpdateStatus,
  onPublishAnswer,
  onUpdateArticle,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';
  const [filterTab, setFilterTab] = useState<'new' | 'review' | 'published'>(initialTab ?? 'new');
  const [selectedId, setSelectedId] = useState<string>(queue[0]?.id ?? '');
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    publishedArticles[0]?.id ?? ''
  );
  const [answerText, setAnswerText] = useState('');
  const [answerTextAr, setAnswerTextAr] = useState('');
  const [category, setCategory] = useState('general');
  const [audience, setAudience] = useState('all');
  const [showToast, setShowToast] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [editingArticle, setEditingArticle] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [articleError, setArticleError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string>(t.publishToast);
  const [articleDraft, setArticleDraft] = useState({
    questionEn: '',
    questionAr: '',
    answerEn: '',
    answerAr: '',
    category: 'general',
    audience: 'all',
  });

  const filteredQueue = filterTab === 'published' ? [] : queue.filter((q) => q.status === filterTab);
  const selectedArticle =
    publishedArticles.find((article) => article.id === selectedArticleId) ??
    publishedArticles[0] ??
    null;
  const selectedQuestion =
    filterTab === 'published'
      ? null
      : filteredQueue.find((q) => q.id === selectedId) ??
        filteredQueue[0] ??
        null;

  useEffect(() => {
    if (selectedQuestion) {
      setSelectedId(selectedQuestion.id);
      setAnswerText(isRtl ? selectedQuestion.draftAr : selectedQuestion.draftEn);
      setAnswerTextAr(isRtl ? selectedQuestion.draftAr : selectedQuestion.draftEn);
      setCategory(selectedQuestion.category);
      setAudience(selectedQuestion.audience);
      setPublishError(null);
    } else {
      setAnswerText('');
      setAnswerTextAr('');
    }
  }, [selectedQuestion?.id, isRtl]);

  useEffect(() => {
    if (!showToast) return;
    const timer = setTimeout(() => setShowToast(false), 4000);
    return () => clearTimeout(timer);
  }, [showToast]);

  const handleSelect = (q: HitlQuestion) => {
    setSelectedId(q.id);
    setAnswerText(isRtl ? q.draftAr : q.draftEn);
    setAnswerTextAr(isRtl ? q.draftAr : q.draftEn);
    setCategory(q.category);
    setAudience(q.audience);
    setPublishError(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestion || (!answerText.trim() && !answerTextAr.trim())) return;

    setPublishing(true);
    setPublishError(null);
    try {
      await onPublishAnswer({
        id: selectedQuestion.id,
        answerEn: answerText.trim(),
        answerAr: answerTextAr.trim(),
        category,
        audience,
      });
      setToastMessage(t.publishToast);
      setShowToast(true);
    } catch (error: unknown) {
      setPublishError(error instanceof Error ? error.message : 'Unable to publish answer.');
    } finally {
      setPublishing(false);
    }
  };

  const startEditingArticle = () => {
    if (!selectedArticle) return;
    setArticleDraft({
      questionEn: selectedArticle.questionEn || selectedArticle.titleEn,
      questionAr: selectedArticle.questionAr || selectedArticle.titleAr,
      answerEn: selectedArticle.answerEn || selectedArticle.content,
      answerAr: selectedArticle.answerAr || selectedArticle.content,
      category: selectedArticle.category,
      audience: selectedArticle.audience,
    });
    setArticleError(null);
    setEditingArticle(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedArticle) return;
    setSavingArticle(true);
    setArticleError(null);
    try {
      await onUpdateArticle({
        id: selectedArticle.id,
        ...articleDraft,
      });
      setEditingArticle(false);
      setToastMessage(
        isRtl
          ? 'تم حفظ التعديل. ستتم إعادة الفهرسة قريباً.'
          : 'Changes saved. Re-embedding will run shortly.'
      );
      setShowToast(true);
    } catch (error: unknown) {
      setArticleError(error instanceof Error ? error.message : 'Unable to save changes.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleUnpublishArticle = async () => {
    if (!selectedArticle) return;
    const confirmed = window.confirm(
      isRtl
        ? 'إلغاء نشر هذا المقال؟ لن يظهر للمستخدمين بعد الآن.'
        : 'Unpublish this article? It will no longer be available to users.'
    );
    if (!confirmed) return;

    setSavingArticle(true);
    setArticleError(null);
    try {
      await onUpdateArticle({
        id: selectedArticle.id,
        questionEn: selectedArticle.questionEn || selectedArticle.titleEn,
        questionAr: selectedArticle.questionAr || selectedArticle.titleAr,
        answerEn: selectedArticle.answerEn || selectedArticle.content,
        answerAr: selectedArticle.answerAr || selectedArticle.content,
        category: selectedArticle.category,
        audience: selectedArticle.audience,
        isPublished: false,
      });
      setToastMessage(
        isRtl
          ? 'تم إلغاء النشر. عاد السؤال الأصلي إلى قيد المراجعة.'
          : 'Unpublished. The original question is back in In review.'
      );
      setShowToast(true);
    } catch (error: unknown) {
      setArticleError(error instanceof Error ? error.message : 'Unable to unpublish.');
    } finally {
      setSavingArticle(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto lg:overflow-hidden bg-light-surface dark:bg-dark-surface corner-mint-tint">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 w-full bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              onClick={onBackToOverview}
              aria-label={isRtl ? 'العودة إلى لوحة الإدارة' : 'Back to admin overview'}
              title={isRtl ? 'العودة إلى لوحة الإدارة' : 'Back to admin overview'}
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                {isRtl ? 'arrow_forward' : 'arrow_back'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface dark:text-dark-on-surface flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {t.openQuestions}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => void onRefreshQueue()}
              aria-label={isRtl ? 'تحديث القائمة' : 'Refresh queue'}
              title={isRtl ? 'تحديث القائمة' : 'Refresh queue'}
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
            </button>
            <span className="hidden sm:inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums flex-shrink-0">
              {queue.length} {isRtl ? 'مفتوحة' : 'open'}
            </span>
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

      {/* Two-Column HITL Queue Workspace */}
      <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:min-h-0">
        {/* Left Column (380px on desktop) */}
        <section
          aria-label="Open questions queue"
          className="w-full lg:w-[380px] flex-shrink-0 lg:border-e border-b lg:border-b-0 border-light-outline dark:border-dark-outline flex flex-col lg:overflow-y-auto"
        >
          <div className="p-gutter-lg lg:p-gutter-xl pb-gutter-md border-b border-light-outline dark:border-dark-outline flex flex-col gap-gutter-md">
            <div className="hidden lg:flex items-center justify-between gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {t.openQuestions}
              </h1>
              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                {queue.length}
              </span>
            </div>

            <div role="tablist" aria-label="Queue and published filter" className="flex flex-wrap items-center gap-gutter-sm">
              {[
                {
                  id: 'new' as const,
                  label: t.tabNew,
                  count: queue.filter((q) => q.status === 'new').length,
                },
                {
                  id: 'review' as const,
                  label: t.tabReview,
                  count: queue.filter((q) => q.status === 'review').length,
                },
                {
                  id: 'published' as const,
                  label: isRtl ? 'المنشورة' : 'Published',
                  count: publishedArticles.length,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterTab === tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`min-h-[44px] px-gutter-md rounded font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    filterTab === tab.id
                      ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {filterTab === 'published' ? (
            publishedArticles.length === 0 ? (
              <div className="flex-1 flex items-center justify-center p-gutter-xl text-center">
                <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {isRtl ? 'لا توجد مقالات منشورة بعد.' : 'No published articles yet.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-light-outline dark:divide-dark-outline flex-1 overflow-y-auto">
                {publishedArticles.map((article) => {
                  const selected = article.id === selectedArticle?.id;
                  return (
                    <li key={article.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedArticleId(article.id)}
                        className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-gutter-lg lg:px-gutter-xl py-gutter-md lg:py-gutter-lg border-s-4 flex flex-col gap-gutter-xs transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                          selected
                            ? 'bg-light-accent-soft dark:bg-dark-accent-soft border-light-accent dark:border-dark-accent'
                            : 'hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                            {article.category}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                            {isRtl ? article.timeAr : article.timeEn}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                          {isRtl ? article.titleAr : article.titleEn}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : filteredQueue.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.queueClear}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-light-outline dark:divide-dark-outline flex-1">
              {filteredQueue.map((q) => {
                const isSelected = selectedQuestion?.id === q.id;
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(q)}
                      className={`w-full ${isRtl ? 'text-right' : 'text-left'} px-gutter-lg lg:px-gutter-xl py-gutter-md lg:py-gutter-lg border-s-4 flex flex-col gap-gutter-xs transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                        isSelected
                          ? 'bg-light-accent-soft dark:bg-dark-accent-soft border-light-accent dark:border-dark-accent'
                          : 'hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span
                          className={`font-label text-label-sm ${
                            isSelected
                              ? 'text-light-on-accent-soft dark:text-dark-on-accent-soft'
                              : 'text-light-primary dark:text-dark-primary'
                          }`}
                        >
                          {isRtl ? q.portalAr : q.portal}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                          {isRtl ? q.timeAr : q.timeEn}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                        {isRtl ? q.textAr : q.textEn}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Column: Question detail + Human answer form */}
        <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-2xl flex flex-col justify-between relative lg:h-full lg:overflow-y-auto">
          {filterTab === 'published' ? (
            editingArticle && selectedArticle ? (
              <form onSubmit={handleSaveArticle} className="max-w-2xl w-full flex flex-col gap-gutter-lg">
                <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline dark:border-dark-outline">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'تعديل المقال المنشور' : 'Edit published article'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingArticle(false)}
                    className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'السؤال (إنجليزي)' : 'Question (English)'}
                  </span>
                  <textarea
                    rows={2}
                    value={articleDraft.questionEn}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, questionEn: e.target.value }))}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'السؤال (عربي)' : 'Question (Arabic)'}
                  </span>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={articleDraft.questionAr}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, questionAr: e.target.value }))}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'الإجابة (إنجليزي)' : 'Answer (English)'}
                  </span>
                  <textarea
                    rows={7}
                    value={articleDraft.answerEn}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, answerEn: e.target.value }))}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {isRtl ? 'الإجابة (عربي)' : 'Answer (Arabic)'}
                  </span>
                  <textarea
                    rows={7}
                    dir="rtl"
                    value={articleDraft.answerAr}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, answerAr: e.target.value }))}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {isRtl ? 'الفئة' : 'Category'}
                    </span>
                    <select
                      value={articleDraft.category}
                      onChange={(e) => setArticleDraft((d) => ({ ...d, category: e.target.value }))}
                      className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                    >
                      {['admissions','registration','tuition','scholarships','programs','courses','exams','grading','graduation','library','it','facilities','student_life','policies','staff','general'].map((value) => (
                        <option key={value} value={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {isRtl ? 'الجمهور' : 'Audience'}
                    </span>
                    <select
                      value={articleDraft.audience}
                      onChange={(e) => setArticleDraft((d) => ({ ...d, audience: e.target.value }))}
                      className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                    >
                      <option value="all">{isRtl ? 'كل البوابات' : 'All portals'}</option>
                      <option value="public">{isRtl ? 'عام' : 'Public'}</option>
                      <option value="student">{isRtl ? 'الطلاب' : 'Student'}</option>
                      <option value="staff">{isRtl ? 'الموظفون' : 'Staff'}</option>
                    </select>
                  </label>
                </div>

                {articleError && <p className="font-label text-label-sm text-error">{articleError}</p>}

                <div className="flex flex-wrap gap-gutter-sm">
                  <button
                    type="submit"
                    disabled={savingArticle || !articleDraft.answerEn.trim()}
                    className="min-h-[44px] px-gutter-xl rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
                  >
                    {savingArticle
                      ? isRtl ? 'جارٍ الحفظ…' : 'Saving…'
                      : isRtl ? 'حفظ التعديل' : 'Save changes'}
                  </button>
                  <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted self-center">
                    {isRtl
                      ? 'سيتم إعادة إنشاء التضمين بعد الحفظ.'
                      : 'The embedding will be regenerated after saving.'}
                  </p>
                </div>
              </form>
            ) : selectedArticle ? (
              <div className="max-w-2xl w-full flex flex-col gap-gutter-xl">
                <div className="flex flex-col gap-gutter-md pb-gutter-xl border-b border-light-outline dark:border-dark-outline">
                  <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                    <div className="flex items-center gap-gutter-sm flex-wrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm">
                        {selectedArticle.category}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-sm">
                        {selectedArticle.audience}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                        {isRtl ? selectedArticle.timeAr : selectedArticle.timeEn}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={startEditingArticle}
                        className="min-h-[36px] px-gutter-md rounded border border-light-outline dark:border-dark-outline font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                      >
                        {isRtl ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUnpublishArticle()}
                        disabled={savingArticle}
                        title={isRtl ? 'إلغاء نشر المقال وإعادة السؤال للمراجعة' : 'Unpublish this article and return the question to review'}
                        className="inline-flex items-center gap-gutter-sm min-h-[36px] px-gutter-md rounded border border-error/40 text-error hover:bg-error/10 font-label text-label-sm transition-colors disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">visibility_off</span>
                        {isRtl ? 'إلغاء النشر' : 'Unpublish article'}
                      </button>
                    </div>
                  </div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                    {isRtl ? selectedArticle.titleAr : selectedArticle.titleEn}
                  </h2>
                </div>
                <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap">
                  {selectedArticle.content}
                </p>
                {articleError && <p className="font-label text-label-sm text-error">{articleError}</p>}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center py-section text-center">
                <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {isRtl ? 'اختر مقالاً منشوراً.' : 'Select a published article.'}
                </p>
              </div>
            )
          ) : selectedQuestion ? (
            <div className="max-w-2xl w-full flex flex-col gap-gutter-xl">
              <div className="flex flex-col gap-gutter-md pb-gutter-xl border-b border-light-outline dark:border-dark-outline">
                <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm">
                      {isRtl ? selectedQuestion.portalAr : selectedQuestion.portal}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-sm">
                      {isRtl ? selectedQuestion.languageAr : selectedQuestion.language}
                    </span>
                  </div>
                  {selectedQuestion.status === 'new' && (
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(selectedQuestion.id, 'review')}
                        className="inline-flex items-center gap-gutter-sm min-h-[36px] px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
                        {isRtl ? 'اعتماد للمراجعة' : 'Approve for review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(selectedQuestion.id, 'rejected')}
                        className="inline-flex items-center gap-gutter-sm min-h-[36px] px-gutter-md rounded border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:border-error hover:text-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cancel</span>
                        {isRtl ? 'رفض' : 'Reject'}
                      </button>
                    </div>
                  )}
                </div>

                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                  {isRtl ? selectedQuestion.textAr : selectedQuestion.textEn}
                </h2>
              </div>

              <form onSubmit={handlePublish} className="flex flex-col gap-gutter-lg">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="human-answer"
                    className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    {isRtl ? 'الإجابة البشرية — الإنجليزية' : 'Human answer — English'}
                  </label>
                  <textarea
                    id="human-answer"
                    rows={5}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder={t.humanAnswerPlaceholder}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline p-gutter-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="human-answer-ar"
                    className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    {isRtl ? 'الإجابة البشرية — العربية' : 'Human answer — Arabic'}
                  </label>
                  <textarea
                    id="human-answer-ar"
                    rows={5}
                    dir="rtl"
                    value={answerTextAr}
                    onChange={(e) => setAnswerTextAr(e.target.value)}
                    placeholder={isRtl ? 'اكتب إجابة عربية واضحة وموثقة…' : 'Write a clear, verified Arabic answer…'}
                    className="w-full rounded bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline p-gutter-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
                  />
                  {publishError && (
                    <p className="font-label text-label-sm text-error">{publishError}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {t.categoryLabel}
                    </span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
                    >
                      <option value="admissions">Admissions</option>
                      <option value="registration">Registration</option>
                      <option value="tuition">Tuition &amp; Finance</option>
                      <option value="programs">Academic Programmes</option>
                      <option value="courses">Courses</option>
                      <option value="exams">Exams</option>
                      <option value="grading">Grading</option>
                      <option value="graduation">Graduation</option>
                      <option value="library">Library</option>
                      <option value="it">IT</option>
                      <option value="facilities">Facilities</option>
                      <option value="student_life">Student Life</option>
                      <option value="policies">Policies</option>
                      <option value="staff">Staff</option>
                      <option value="general">General</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {t.audienceLabel}
                    </span>
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
                    >
                      <option value="all">All portals</option>
                      <option value="public">Public</option>
                      <option value="student">Student only</option>
                      <option value="staff">Staff only</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-col items-start gap-gutter-sm pt-gutter-sm">
                  <button
                    type="submit"
                    disabled={(!answerText.trim() && !answerTextAr.trim()) || publishing}
                    className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
                  >
                    <span>
                      {publishing
                        ? isRtl
                          ? 'جارٍ النشر…'
                          : 'Publishing…'
                        : t.publishAnswer}
                    </span>
                  </button>
                  <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {t.publishHelper}
                  </p>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center py-section text-center">
              <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {filterTab === 'new'
                  ? isRtl
                    ? 'لا توجد أسئلة جديدة حالياً.'
                    : 'No new questions right now.'
                  : t.queueClear}
              </p>
            </div>
          )}

          {/* Success Toast */}
          {showToast && (
            <div
              role="status"
              aria-live="polite"
              className={`fixed bottom-6 ${
                isRtl ? 'left-6' : 'right-6'
              } z-40 inline-flex items-center gap-gutter-md px-gutter-lg py-gutter-md rounded bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline shadow-sm`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-light-accent dark:bg-dark-accent flex-shrink-0"
                aria-hidden="true"
              />
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                {toastMessage}
              </span>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
