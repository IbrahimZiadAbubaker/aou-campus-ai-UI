/**
 * AOU AI Campus Assistant — file purpose
 * Application shell: state-based view routing, auth/session, portal guards,
 * chat sending, local/remote history and admin/HITL actions.
 * Defence note: there is no URL router; activePortal + view decide the screen.
 */

import { useEffect, useState } from 'react';
import {
  ChatMessage,
  ConversationThread,
  HitlQuestion,
  KnowledgeArticle,
  Lang,
  PortalId,
  UI_COPY,
  UserSession,
  ViewId,
} from './data/aouData';
import { PortalsLandingView } from './components/PortalsLandingView';
import { SignInView } from './components/SignInView';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { ChatThreadArea } from './components/ChatThreadArea';
import { StudentPortalView } from './components/StudentPortalView';
import { StaffPortalView } from './components/StaffPortalView';
import { AdminHitlView } from './components/AdminHitlView';
import { AdminLandingView } from './components/AdminLandingView';
import { AdminUsersView } from './components/AdminUsersView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { TopActions } from './components/TopActions';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useAuth, roleFromProfile } from './lib/auth';
import { askAssistant, logChat, type ChatPortal } from './lib/api';
import { supabase } from './lib/supabase';
import { loadRemoteConversations } from './lib/history';
import { loadPublicPolicy, loadDefaultTheme, DEFAULT_PUBLIC_POLICY, type PublicPolicy } from './lib/portalData';

type HitlRow = {
  id: string;
  portal: string;
  language: string;
  question: string;
  status: string;
  created_at: string;
};

/**
 * Converts a Supabase agent_unanswered_questions row into the UI HITL model.
 * Why: the admin components speak the domain model, not raw snake_case rows.
 */
function mapHitlRow(row: HitlRow): HitlQuestion {
  const portal =
    row.portal === 'student' ? 'Student' : row.portal === 'staff' ? 'Staff' : 'Public';
  const portalAr =
    row.portal === 'student' ? 'الطالب' : row.portal === 'staff' ? 'الهيئة التدريسية' : 'العامة';
  const language = row.language === 'ar' ? 'Arabic' : 'English';
  const languageAr = row.language === 'ar' ? 'العربية' : 'الإنجليزية';
  const time = new Date(row.created_at).toLocaleString();

  return {
    id: row.id,
    portal,
    portalAr,
    language,
    languageAr,
    timeEn: time,
    timeAr: time,
    status: row.status === 'in_review' ? 'review' : 'new',
    textEn: row.question,
    textAr: row.question,
    draftEn: '',
    draftAr: '',
    category: 'general',
    audience: 'all',
  };
}

/**
 * Root application component.
 * Owns the current view, active portal, chat threads, admin surfaces and
 * the session-to-profile mapping. Views are selected by state, not by URL.
 */
export default function App() {
  const { session: authSession, profile, loading: authLoading, signOut } = useAuth();
  const [lang, setLang] = useState<Lang>('en');
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('aou.theme');
    return saved ? saved === 'dark' : true;
  });
  const [view, setView] = useState<ViewId>('landing');
  const [activePortal, setActivePortal] = useState<PortalId>('public');
  const [adminScreen, setAdminScreen] = useState<'overview' | 'queue' | 'users' | 'settings'>('overview');
  const [adminTab, setAdminTab] = useState<'new' | 'review' | 'published'>('new');
  const [session, setSession] = useState<UserSession | null>(null);
  const [loginPortal, setLoginPortal] = useState<'student' | 'staff' | 'admin' | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem('aou.sidebar.collapsed') === 'true'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [escalateTarget, setEscalateTarget] = useState<ChatMessage | null>(null);

  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [loadedHistoryKey, setLoadedHistoryKey] = useState<string | null>(null);
  const [activeThreadIds, setActiveThreadIds] = useState<Record<PortalId, string | null>>({
    public: null,
    student: null,
    staff: null,
    admin: null,
  });

  const [hitlQueue, setHitlQueue] = useState<HitlQuestion[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<KnowledgeArticle[]>([]);
  const [escalatedMsgIds, setEscalatedMsgIds] = useState<Record<string, boolean>>({});
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [publicPolicy, setPublicPolicy] = useState<PublicPolicy>(DEFAULT_PUBLIC_POLICY);
  const [publicRestartsUsed, setPublicRestartsUsed] = useState<number>(() => {
    const stored = Number(sessionStorage.getItem('aou.public.restarts') ?? '0');
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  });
  const [publicSessionDeadline, setPublicSessionDeadline] = useState<number | null>(null);
  const [publicSessionNow, setPublicSessionNow] = useState<number>(() => Date.now());

  const t = UI_COPY[lang];

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', isDark);
  }, [isDark]);

  // Apply the admin default only when this browser has no saved preference.
  useEffect(() => {
    if (localStorage.getItem('aou.theme')) return;
    void loadDefaultTheme()
      .then((theme) => setIsDark(theme === 'dark'))
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem('aou.sidebar.collapsed', String(isCollapsed));
  }, [isCollapsed]);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.title =
      lang === 'ar'
        ? 'مساعد الحرم الجامعي — الجامعة العربية المفتوحة الكويت'
        : 'AOU Campus Assistant — Arab Open University Kuwait';
  }, [lang]);

  // The public policy is controlled by the admin and read from app_settings.
  useEffect(() => {
    void loadPublicPolicy()
      .then((policy) => setPublicPolicy(policy))
      .catch(() => setPublicPolicy(DEFAULT_PUBLIC_POLICY));
  }, []);

  // Start a new timed public session when entering the public portal.
  useEffect(() => {
    if (view !== 'portal' || activePortal !== 'public' || publicSessionDeadline !== null) return;
    setPublicSessionDeadline(Date.now() + publicPolicy.sessionSeconds * 1000);
    setPublicSessionNow(Date.now());
  }, [view, activePortal, publicSessionDeadline, publicPolicy.sessionSeconds]);

  // Tick once per second while the public session is active so the timer and
  // composer lock update without polling the database.
  useEffect(() => {
    if (view !== 'portal' || activePortal !== 'public' || publicSessionDeadline === null) return;
    const tick = () => setPublicSessionNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [view, activePortal, publicSessionDeadline]);

  const toggleTheme = () =>
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('aou.theme', next ? 'dark' : 'light');
      return next;
    });
  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ar' : 'en'));

  const currentThreadId = activeThreadIds[activePortal];
  const currentThread = conversations.find((c) => c.id === currentThreadId) ?? null;
  const currentMessages: ChatMessage[] = currentThread?.messages ?? [];
  const publicSessionRemaining =
    publicSessionDeadline === null
      ? null
      : Math.max(0, Math.ceil((publicSessionDeadline - publicSessionNow) / 1000));
  const publicSessionExpired = publicSessionRemaining === 0;
  const publicRestartsRemaining = Math.max(
    0,
    publicPolicy.newSessionLimit - publicRestartsUsed
  );

  useEffect(() => {
    if (!authSession) {
      setSession(null);
      return;
    }

    const email = profile?.email || authSession.user.email || '';
    const fallbackName = email.split('@')[0] || 'AOU User';
    const nameEn = profile?.full_name_en || profile?.full_name_ar || fallbackName;
    const nameAr = profile?.full_name_ar || profile?.full_name_en || fallbackName;
    const role = roleFromProfile(profile);

    setSession({
      role,
      nameEn,
      nameAr,
      initials: nameEn
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join(''),
      subtitleEn: email,
      subtitleAr: email,
      email,
    });
  }, [authSession, profile]);

  useEffect(() => {
    if (authLoading || !authSession) return;
    if (view !== 'signin' && view !== 'landing') return;

    // An Auth account without a matching profiles row must not enter a portal.
    if (!profile) {
      void signOut().then(() => {
        setLoginError(
          lang === 'ar'
            ? 'هذا الحساب غير مرتبط بملف تعريف في الجامعة. تواصل مع الإدارة.'
            : 'This account is not linked to an AOU profile. Contact the administrator.'
        );
        setView('signin');
      });
      return;
    }

    const role = roleFromProfile(profile);

    if (loginPortal && role !== loginPortal) {
      const expected =
        loginPortal === 'student'
          ? lang === 'ar'
            ? 'بوابة الطالب'
            : 'Student'
          : loginPortal === 'staff'
          ? lang === 'ar'
            ? 'بوابة الهيئة التدريسية'
            : 'Staff'
          : lang === 'ar'
          ? 'بوابة الإدارة'
          : 'Admin';

      void signOut().then(() => {
        setLoginError(
          lang === 'ar'
            ? `هذا الحساب غير مصرح له بالدخول إلى ${expected}.`
            : `This account is not authorized for the ${expected} portal.`
        );
        setView('signin');
      });
      return;
    }

    setActivePortal(
      loginPortal ?? (role === 'admin' ? 'admin' : role === 'staff' ? 'staff' : 'student')
    );
    setView('portal');
    setLoginError(null);
    setLoginPortal(null);
    setChatError(null);
  }, [authLoading, authSession, profile, view, loginPortal, lang, signOut]);

  const historyKey = `aou.chat.history.${authSession?.user.id ?? 'public'}`;
  const useRemoteHistory =
    Boolean(profile?.id) && (session?.role === 'student' || session?.role === 'staff');

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      if (useRemoteHistory && profile?.id && authSession?.user.id) {
        try {
          const remoteThreads = await loadRemoteConversations(
            profile.id,
            authSession.user.id
          );
          if (!active) return;

          if (remoteThreads.length > 0) {
            setConversations(remoteThreads);
            setActiveThreadIds({ public: null, student: null, staff: null, admin: null });
            setLoadedHistoryKey(historyKey);
            return;
          }
        } catch (error) {
          console.error('Unable to load remote chat history:', error);
        }
      }

      if (!active) return;
      try {
        const raw = localStorage.getItem(historyKey);
        const parsed = raw ? (JSON.parse(raw) as ConversationThread[]) : [];
        setConversations(Array.isArray(parsed) ? parsed : []);
      } catch {
        setConversations([]);
      }
      setActiveThreadIds({ public: null, student: null, staff: null, admin: null });
      setLoadedHistoryKey(historyKey);
    }

    void loadHistory();
    return () => {
      active = false;
    };
  }, [historyKey, useRemoteHistory, profile?.id, authSession?.user.id]);

  useEffect(() => {
    if (loadedHistoryKey !== historyKey) return;
    localStorage.setItem(historyKey, JSON.stringify(conversations));
  }, [conversations, historyKey, loadedHistoryKey]);

  async function loadPublishedArticles() {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .select('id,question_en,question_ar,answer_en,answer_ar,created_at,category,audience,is_published')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Unable to load published articles:', error.message);
      return;
    }

    setPublishedArticles(
      (data ?? []).map((article) => ({
        id: article.id,
        titleEn: String(article.question_en ?? '').slice(0, 48),
        titleAr: String(article.question_ar ?? article.question_en ?? '').slice(0, 48),
        questionEn: String(article.question_en ?? ''),
        questionAr: String(article.question_ar ?? ''),
        answerEn: String(article.answer_en ?? ''),
        answerAr: String(article.answer_ar ?? ''),
        timeEn: new Date(article.created_at).toLocaleString(),
        timeAr: new Date(article.created_at).toLocaleString(),
        category: article.category ?? 'general',
        audience: article.audience ?? 'all',
        content: article.answer_en ?? '',
        isPublished: Boolean(article.is_published),
      }))
    );
  }

  useEffect(() => {
    if (session?.role === 'admin') {
      void loadPublishedArticles();
    }
  }, [session?.role]);

  async function loadHitlQueue() {
    const { data, error } = await supabase
      .from('agent_unanswered_questions')
      .select('id,portal,language,question,status,created_at')
      .in('status', ['new', 'in_review'])
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Unable to load HITL queue:', error.message);
      setHitlQueue([]);
      return;
    }

    setHitlQueue((data as HitlRow[] | null)?.map(mapHitlRow) ?? []);
  }

  useEffect(() => {
    if (session?.role !== 'admin') {
      setHitlQueue([]);
      return;
    }
    if (activePortal !== 'admin') return;

    void loadHitlQueue();
    const interval = window.setInterval(() => {
      void loadHitlQueue();
    }, 30_000);

    return () => window.clearInterval(interval);
  }, [session?.role, activePortal]);

  const canAccessPortal = (portal: PortalId) => {
    if (portal === 'public') {
      // Anonymous visitors always have the public portal. Signed-in students
      // and staff are subject to the admin toggles for their role.
      if (!session) return true;
      if (session.role === 'student') return publicPolicy.studentsEnabled;
      if (session.role === 'staff') return publicPolicy.staffEnabled;
      return true;
    }
    if (!session) return false;
    if (portal === 'admin') return session.role === 'admin';
    if (portal === 'staff') return session.role === 'staff' || session.role === 'admin';
    return session.role === 'student';
  };

  const ownPortal = (): PortalId => {
    if (!session) return 'public';
    if (session.role === 'admin') return 'admin';
    if (session.role === 'staff') return 'staff';
    return 'student';
  };

  const resetPublicSession = (consumeRestart = false) => {
    if (consumeRestart) {
      if (publicRestartsUsed >= publicPolicy.newSessionLimit) return;
      const next = publicRestartsUsed + 1;
      setPublicRestartsUsed(next);
      sessionStorage.setItem('aou.public.restarts', String(next));
    }
    setPublicSessionDeadline(Date.now() + publicPolicy.sessionSeconds * 1000);
    setPublicSessionNow(Date.now());
  };

  const handleSelectPortal = (portal: PortalId) => {
    if (!session && portal !== 'public') {
      setLoginPortal(portal);
      setLoginError(null);
      setView('signin');
      return;
    }

    if (portal === 'public' && session && !canAccessPortal('public')) {
      setChatError(
        lang === 'ar'
          ? 'المساعد العام معطل لحسابك من قبل الإدارة.'
          : 'The public assistant is disabled for your account by the administrator.'
      );
      return;
    }

    if (!canAccessPortal(portal)) {
      setActivePortal(ownPortal());
      setView('portal');
      setChatError(null);
      return;
    }

    setLoginPortal(null);
    setLoginError(null);
    setActivePortal(portal);
    if (portal === 'public') {
      resetPublicSession(publicSessionExpired);
    }
    if (portal === 'admin') {
      setAdminScreen('overview');
      setAdminTab('new');
    }
    setView('portal');
    setChatError(null);
  };

  // If the admin disables public access while a student/staff member is on it,
  // move them back to their own portal instead of leaving them on a blocked view.
  useEffect(() => {
    if (view !== 'portal' || activePortal !== 'public' || !session) return;
    if (canAccessPortal('public')) return;
    setChatError(
      lang === 'ar'
        ? 'المساعد العام معطل لحسابك من قبل الإدارة.'
        : 'The public assistant is disabled for your account by the administrator.'
    );
    setActivePortal(ownPortal());
  }, [activePortal, lang, publicPolicy.staffEnabled, publicPolicy.studentsEnabled, session, view]);

  const openAdminQueue = (tab: 'new' | 'review' | 'published') => {
    handleSelectPortal('admin');
    setAdminScreen('queue');
    setAdminTab(tab);
  };

  const openAdminUsers = () => {
    handleSelectPortal('admin');
    setAdminScreen('users');
  };

  const openAdminSettings = () => {
    handleSelectPortal('admin');
    setAdminScreen('settings');
  };

  const openAdminSection = (section: 'queue' | 'users' | 'settings') => {
    if (section === 'queue') openAdminQueue('new');
    else if (section === 'users') openAdminUsers();
    else openAdminSettings();
  };

  const handleSignOut = async () => {
    await signOut();
    setSession(null);
    setLoginPortal(null);
    setLoginError(null);
    setActivePortal('public');
    setView('landing');
  };

  const handleNewChat = () => {
    if (
      activePortal === 'public' &&
      publicSessionExpired &&
      publicRestartsRemaining <= 0
    ) {
      setChatError(
        lang === 'ar'
          ? 'لا توجد جلسات جديدة متبقية. يرجى التواصل مع الإدارة.'
          : 'No new public sessions remain. Please contact the administrator.'
      );
      return;
    }
    setActiveThreadIds((prev) => ({ ...prev, [activePortal]: null }));
    setChatError(null);
    if (activePortal === 'public') {
      resetPublicSession(publicSessionExpired);
    }
  };

  const handleDeleteConversation = async (threadId: string): Promise<boolean> => {
    const thread = conversations.find((item) => item.id === threadId);

    if (
      useRemoteHistory &&
      thread &&
      profile?.id &&
      authSession?.user.id
    ) {
      const { error } = await supabase
        .from('agent_sessions')
        .delete()
        .eq('external_session_id', `${authSession.user.id}:${threadId}`)
        .eq('profile_id', profile.id);

      if (error) {
        setChatError(error.message);
        return false;
      }
    }

    setConversations((prev) => prev.filter((item) => item.id !== threadId));
    setActiveThreadIds((prev) => {
      const next = { ...prev };
      (Object.keys(next) as PortalId[]).forEach((portal) => {
        if (next[portal] === threadId) next[portal] = null;
      });
      return next;
    });
    setChatError(null);
    return true;
  };

  const requestDeleteConversation = (threadId: string) => {
    setDeleteTarget(threadId);
  };

  const handleSelectConversation = (thread: ConversationThread) => {
    if (!session && thread.portal !== 'public') {
      setLoginPortal(thread.portal as 'student' | 'staff' | 'admin');
      setLoginError(null);
      setView('signin');
      return;
    }
    if (!canAccessPortal(thread.portal)) {
      setActivePortal(ownPortal());
      setView('portal');
      return;
    }
    setActivePortal(thread.portal);
    setActiveThreadIds((prev) => ({ ...prev, [thread.portal]: thread.id }));
    setView('portal');
    setChatError(null);
  };

  // Send one user turn. Public webhooks omit the JWT; student/staff webhooks
  // attach the Supabase access token so n8n can forward it to Supabase/RLS.
  /**
   * Sends one user turn through the selected portal webhook. Public calls
   * omit the JWT; student/staff calls attach the Supabase access token.
   */
  const sendMessage = async (
    portal: PortalId,
    text: string,
    attachment?: { name: string; preview: string }
  ) => {
    setChatError(null);
    if (portal === 'public' && publicSessionExpired) {
      setChatError(
        lang === 'ar'
          ? 'انتهت جلسة المساعد العام. ابدأ جلسة جديدة للمتابعة.'
          : 'The public session has ended. Start a new session to continue.'
      );
      return;
    }
    const userMsgId = `u-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      role: 'user',
      paragraphs: [attachment ? `${text} (${attachment.name})` : text],
    };

    let targetThreadId = activeThreadIds[portal];

    if (!targetThreadId) {
      const newId = `${portal}-${Date.now()}`;
      targetThreadId = newId;
      const newThread: ConversationThread = {
        id: newId,
        portal,
        titleEn: text.slice(0, 48),
        titleAr: text.slice(0, 48),
        timeEn: 'Just now',
        timeAr: 'الآن',
        messages: [userMessage],
      };
      setConversations((prev) => [newThread, ...prev]);
      setActiveThreadIds((prev) => ({ ...prev, [portal]: newId }));
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetThreadId ? { ...c, messages: [...c.messages, userMessage] } : c
        )
      );
    }

    setChatLoading(true);
    try {
      const chatPortal = portal as ChatPortal;
      const sessionKey = `${authSession?.user.id ?? 'public'}:${targetThreadId}`;
      const data = await askAssistant({
        portal: chatPortal,
        message: text,
        language: lang,
        sessionId: sessionKey,
        jwt: portal === 'public' ? undefined : authSession?.access_token,
      });

      const assistantMsgId = `a-${Date.now()}`;
      const paragraphs = data.answer
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
      const assistantMessage: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        paragraphs: paragraphs.length > 0 ? paragraphs : [data.answer],
        sources: [],
        escalated: false,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetThreadId
            ? { ...c, messages: [...c.messages, assistantMessage] }
            : c
        )
      );

      void logChat({
        sessionKey,
        portal: chatPortal,
        language: lang,
        question: text,
        answer: data.answer,
        profileId: profile?.id,
        userId: authSession?.user.id,
      });
    } catch (err: unknown) {
      setChatError(
        err instanceof Error ? err.message : 'Unable to connect to AOU Campus Assistant.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  // Manual escalation creates a HITL row; the admin queue then handles the answer.
  /**
   * Creates a manual HITL request for an assistant message.
   * Why: the user can ask for a human answer even when the model produced a reply.
   */
  const handleManualEscalate = async (msg: ChatMessage): Promise<boolean> => {
    const thread = conversations.find((c) => c.messages.some((m) => m.id === msg.id));
    const msgIdx = thread?.messages.findIndex((m) => m.id === msg.id) ?? -1;
    const prevUserMsg =
      msgIdx > 0 && thread?.messages[msgIdx - 1]?.role === 'user'
        ? thread.messages[msgIdx - 1].paragraphs.join(' ')
        : msg.paragraphs[0] ?? 'Escalated campus inquiry';

    const portal = activePortal === 'admin' ? 'public' : activePortal;
    const { error } = await supabase.rpc('log_unanswered_question', {
      p_question: prevUserMsg,
      p_portal: portal,
      p_language: lang,
      p_intent: 'manual_review',
    });

    if (error) {
      setChatError(error.message);
      return false;
    }

    setEscalatedMsgIds((prev) => ({ ...prev, [msg.id]: true }));
    const sentNotice = UI_COPY[lang].escalatedNotice;
    setConversations((prev) =>
      prev.map((conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === msg.id
            ? { ...message, escalated: true, escalationReason: sentNotice }
            : message
        ),
      }))
    );
    return true;
  };

  const requestManualEscalate = (msg: ChatMessage) => {
    setChatError(null);
    setEscalateTarget(msg);
  };

  const handleUpdateHitlStatus = async (
    id: string,
    status: 'new' | 'review' | 'rejected'
  ) => {
    const dbStatus =
      status === 'review' ? 'in_review' : status === 'rejected' ? 'rejected' : 'new';
    const { error } = await supabase
      .from('agent_unanswered_questions')
      .update({ status: dbStatus })
      .eq('id', id);

    if (!error) {
      setHitlQueue((prev) =>
        status === 'rejected'
          ? prev.filter((q) => q.id !== id)
          : prev.map((q) => (q.id === id ? { ...q, status } : q))
      );
    }
  };

  // Publishing creates a knowledge article and removes the question from the open queue.
  /**
   * Publishes a verified HITL answer as a knowledge article and refreshes the queue.
   */
  const handlePublishHitlAnswer = async ({
    id,
    answerEn,
    answerAr,
    category,
    audience,
  }: {
    id: string;
    answerEn: string;
    answerAr: string;
    category: string;
    audience: string;
  }) => {
    const { error } = await supabase.rpc('publish_unanswered_question_bilingual', {
      p_id: id,
      p_answer_en: answerEn,
      p_answer_ar: answerAr,
      p_category: category,
      p_audience: audience,
    });

    if (error) throw new Error(error.message);
    setHitlQueue((prev) => prev.filter((q) => q.id !== id));
    void loadPublishedArticles();
  };

  const handleUpdateArticle = async (payload: {
    id: string;
    questionEn: string;
    questionAr: string;
    answerEn: string;
    answerAr: string;
    category: string;
    audience: string;
    isPublished?: boolean;
  }) => {
    const { error } = await supabase.rpc('admin_update_knowledge_article', {
      p_id: payload.id,
      p_question_en: payload.questionEn,
      p_question_ar: payload.questionAr,
      p_answer_en: payload.answerEn,
      p_answer_ar: payload.answerAr,
      p_category: payload.category,
      p_audience: payload.audience,
      p_is_published: payload.isPublished ?? null,
    });

    if (error) throw new Error(error.message);
    await loadPublishedArticles();
    if (payload.isPublished === false) {
      await loadHitlQueue();
    }
  };

  if (view === 'landing') {
    return (
      <PortalsLandingView
        lang={lang}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onSignIn={() => setView('signin')}
        onSignOut={handleSignOut}
        onSelectPortal={handleSelectPortal}
      />
    );
  }

  if (view === 'signin') {
    return (
      <SignInView
        lang={lang}
        isDark={isDark}
        portal={loginPortal}
        externalError={loginError}
        onClearError={() => setLoginError(null)}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onBack={() => {
          setLoginPortal(null);
          setLoginError(null);
          setView('landing');
        }}
      />
    );
  }

  return (
    <div className="h-dvh overflow-hidden flex bg-light-surface dark:bg-dark-surface corner-mint-tint">
      <WorkspaceSidebar
        lang={lang}
        isCollapsed={isCollapsed}
        mobileOpen={mobileMenuOpen}
        activePortal={activePortal}
        adminScreen={adminScreen}
        session={session}
        conversations={conversations}
        activeThreadId={currentThreadId}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectPortal={handleSelectPortal}
        onOpenAdminSection={openAdminSection}
        showPublic={canAccessPortal('public')}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={requestDeleteConversation}
        onOpenSignIn={() => setView('signin')}
        onGoLanding={() => {
          if (!session) setView('landing');
        }}
      />

      {activePortal === 'public' && (
        <div className="flex-1 min-w-0 flex flex-col justify-between h-dvh overflow-y-auto bg-light-surface dark:bg-dark-surface corner-mint-tint">
          {/* Compact Top Bar */}
          <header className="sticky top-0 z-20 w-full border-b border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
            <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs min-w-0">
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface dark:text-dark-on-surface flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-[22px]">menu</span>
                </button>
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {t.publicAssistant}
                </span>
              </div>
              <TopActions
                lang={lang}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onToggleLang={toggleLang}
                onHome={() => setView('landing')}
                onSignOut={handleSignOut}
              />
            </div>
          </header>

          <ChatThreadArea
            lang={lang}
            welcomeText={t.publicWelcome}
            sessionRemainingSeconds={publicSessionRemaining ?? undefined}
            restartsRemaining={publicRestartsRemaining}
            onNewSession={() => resetPublicSession(true)}
            messages={currentMessages}
            isLoading={chatLoading}
            error={chatError}
            onSendMessage={(text, attachment) => void sendMessage('public', text, attachment)}
            onEscalateMessage={requestManualEscalate}
            escalatedIds={escalatedMsgIds}
          />
        </div>
      )}

      {activePortal === 'student' && (
        <StudentPortalView
          lang={lang}
          isDark={isDark}
          messages={currentMessages}
          isLoading={chatLoading}
          error={chatError}
          escalatedIds={escalatedMsgIds}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSendMessage={(text, attachment) => void sendMessage('student', text, attachment)}
          onEscalateMessage={requestManualEscalate}
        />
      )}

      {activePortal === 'staff' && (
        <StaffPortalView
          lang={lang}
          isDark={isDark}
          hitlCount={hitlQueue.length}
          showHitlLink={session?.role === 'admin'}
          messages={currentMessages}
          isLoading={chatLoading}
          error={chatError}
          escalatedIds={escalatedMsgIds}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenHitlQueue={() => openAdminQueue('new')}
          onSendMessage={(text, attachment) => void sendMessage('staff', text, attachment)}
          onEscalateMessage={requestManualEscalate}
        />
      )}

      {activePortal === 'admin' && adminScreen === 'overview' && (
        <AdminLandingView
          lang={lang}
          isDark={isDark}
          queue={hitlQueue}
          publishedArticles={publishedArticles}
          onOpenQueue={openAdminQueue}
          onOpenUsers={openAdminUsers}
          onOpenSettings={openAdminSettings}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
      )}

      {activePortal === 'admin' && adminScreen === 'users' && (
        <AdminUsersView
          lang={lang}
          isDark={isDark}
          onBackToOverview={() => setAdminScreen('overview')}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
      )}

      {activePortal === 'admin' && adminScreen === 'settings' && (
        <AdminSettingsView
          lang={lang}
          isDark={isDark}
          onBackToOverview={() => setAdminScreen('overview')}
          onDefaultThemeChanged={(theme) => {
            if (!localStorage.getItem('aou.theme')) setIsDark(theme === 'dark');
          }}
          onPolicyChanged={(policy) => setPublicPolicy(policy)}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
      )}

      {activePortal === 'admin' && adminScreen === 'queue' && (
        <AdminHitlView
          key={adminTab}
          initialTab={adminTab}
          lang={lang}
          isDark={isDark}
          queue={hitlQueue}
          publishedArticles={publishedArticles}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onBackToOverview={() => setAdminScreen('overview')}
          onRefreshQueue={loadHitlQueue}
          onUpdateStatus={handleUpdateHitlStatus}
          onPublishAnswer={handlePublishHitlAnswer}
          onUpdateArticle={handleUpdateArticle}
        />
      )}

      {escalateTarget && (
        <ConfirmDialog
          open
          tone="primary"
          icon="support_agent"
          title={lang === 'ar' ? 'إرسال السؤال للمراجعة البشرية؟' : 'Send for human review?'}
          message={
            lang === 'ar'
              ? 'سيتم إرسال هذا السؤال إلى فريق المراجعة في الجامعة. قد يراجعه أحد الموظفين وينشر إجابة موثقة. هل تريد المتابعة؟'
              : 'This question will be sent to the AOU review team. A staff member may review it and publish a verified answer. Do you want to continue?'
          }
          confirmLabel={lang === 'ar' ? 'إرسال للمراجعة' : 'Send for review'}
          cancelLabel={lang === 'ar' ? 'إلغاء' : 'Cancel'}
          busyLabel={lang === 'ar' ? 'جارٍ الإرسال…' : 'Sending…'}
          onCancel={() => setEscalateTarget(null)}
          onConfirm={async () => {
            await handleManualEscalate(escalateTarget);
            setEscalateTarget(null);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          open
          title={lang === 'ar' ? 'حذف المحادثة' : 'Delete conversation'}
          message={
            lang === 'ar'
              ? 'سيتم حذف هذه المحادثة ورسائلها نهائياً. هل تريد المتابعة؟'
              : 'This conversation and its messages will be permanently deleted. Continue?'
          }
          confirmLabel={lang === 'ar' ? 'حذف' : 'Delete'}
          cancelLabel={lang === 'ar' ? 'إلغاء' : 'Cancel'}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const deleted = await handleDeleteConversation(deleteTarget);
            if (deleted) setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}
