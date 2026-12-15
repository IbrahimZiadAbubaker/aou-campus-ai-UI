/**
 * AOU AI Campus Assistant — file purpose
 * Portal navigation, conversation list and profile area. On mobile it
 * becomes a drawer; on desktop it stays a persistent sidebar.
 */

import React from 'react';
import {
  ConversationThread,
  Lang,
  PortalId,
  UI_COPY,
  UserSession,
} from '../data/aouData';

interface WorkspaceSidebarProps {
  lang: Lang;
  isCollapsed: boolean;
  mobileOpen: boolean;
  activePortal: PortalId;
  adminScreen: 'overview' | 'queue' | 'users' | 'settings';
  session: UserSession | null;
  conversations: ConversationThread[];
  activeThreadId: string | null;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectPortal: (portal: PortalId) => void;
  onOpenAdminSection: (section: 'queue' | 'users' | 'settings') => void;
  showPublic?: boolean;
  onNewChat: () => void;
  onSelectConversation: (thread: ConversationThread) => void;
  onDeleteConversation: (threadId: string) => void;
  onOpenSignIn: () => void;
  onGoLanding: () => void;
}

/**
 * Persistent desktop sidebar and mobile navigation drawer.
 * Holds portal links, recent conversations and the signed-in profile card.
 */
export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  lang,
  isCollapsed,
  mobileOpen,
  activePortal,
  adminScreen,
  session,
  conversations,
  activeThreadId,
  onToggleCollapse,
  onCloseMobile,
  onSelectPortal,
  onOpenAdminSection,
  showPublic = true,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onOpenSignIn,
  onGoLanding,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const portalConversations = conversations.filter((c) => c.portal === activePortal);
  const isAdmin = session?.role === 'admin';
  const isStaff = session?.role === 'staff';
  const isStudent = session?.role === 'student';

  const portalItems: { id: PortalId; label: string; icon: string }[] = [
    ...(showPublic ? [{ id: 'public' as PortalId, label: t.navPublic, icon: 'public' }] : []),
    ...(isStudent ? [{ id: 'student' as PortalId, label: t.navStudent, icon: 'school' }] : []),
    ...(isStaff || isAdmin
      ? [{ id: 'staff' as PortalId, label: t.navStaff, icon: 'badge' }]
      : []),
    ...(isAdmin ? [{ id: 'admin' as PortalId, label: t.navAdmin, icon: 'fact_check' }] : []),
  ];

  const collapseIcon = isCollapsed
    ? isRtl
      ? 'right_panel_open'
      : 'left_panel_open'
    : isRtl
    ? 'right_panel_close'
    : 'left_panel_close';

  const sidebarContent = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && isCollapsed;
    const brandContent = (
      <>
        <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-headline text-label-sm tracking-tight flex-shrink-0">
          {t.brandShort}
        </span>
        {!collapsed && (
          <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
            {t.brandSidebar}
          </span>
        )}
      </>
    );
    return (
      <>
        {/* Top Section */}
        <div className={`flex flex-col ${collapsed ? 'items-center gap-gutter-md' : 'gap-gutter-lg p-gutter-lg'}`}>
          {/* AOU Mark + Title + Collapse */}
          <div
            className={`flex min-h-[44px] ${
              collapsed
                ? 'w-full flex-col items-center gap-gutter-xs'
                : 'items-center justify-between'
            }`}
          >
            {session ? (
              <div className="flex items-center gap-gutter-md min-h-[44px] rounded">
                {brandContent}
              </div>
            ) : (
              <button
                type="button"
                onClick={onGoLanding}
                aria-label={t.brandFull}
                className="flex items-center gap-gutter-md min-h-[44px] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                {brandContent}
              </button>
            )}

            {isMobileDrawer ? (
              <button
                type="button"
                aria-label="Close menu"
                onClick={onCloseMobile}
                className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            ) : (
              <button
                type="button"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={onToggleCollapse}
                className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary flex-shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">{collapseIcon}</span>
              </button>
            )}
          </div>

          {/* New Chat Button (hidden in Admin HITL) */}
          {activePortal !== 'admin' && (
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (isMobileDrawer) onCloseMobile();
              }}
              aria-label={t.newChat}
              className={
                collapsed
                  ? 'inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface dark:bg-dark-surface-elevated text-light-primary dark:text-dark-primary border border-light-outline dark:border-dark-outline transition-colors duration-state-change hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary'
                  : 'flex items-center gap-gutter-md min-h-[44px] px-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface-elevated text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline font-label text-label-lg transition-colors duration-state-change hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary'
              }
            >
              <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary flex-shrink-0">
                add
              </span>
              {!collapsed && <span>{t.newChat}</span>}
            </button>
          )}

          {collapsed && <div className="w-8 border-t border-light-outline dark:border-dark-outline" aria-hidden="true" />}

          {/* Portal Switcher */}
          <nav
            aria-label="Portal switcher"
            className={collapsed ? 'flex flex-col items-center gap-gutter-xs' : 'pt-gutter-sm border-t border-light-outline dark:border-dark-outline'}
          >
            <ul className="flex flex-col gap-gutter-xs">
              {portalItems.map((item) => {
                const isActive = activePortal === item.id;
                return (
                  <li key={item.id} className="relative group">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPortal(item.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={item.label}
                      className={
                        collapsed
                          ? `inline-flex items-center justify-center w-11 h-11 rounded transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                              isActive
                                ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                                : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated hover:text-light-on-surface dark:hover:text-dark-on-surface'
                            }`
                          : `w-full flex items-center gap-gutter-md min-h-[44px] px-gutter-md rounded font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                              isActive
                                ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                                : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated hover:text-light-on-surface dark:hover:text-dark-on-surface'
                            }`
                      }
                    >
                      <span className="material-symbols-outlined text-[20px] flex-shrink-0">
                        {item.icon}
                      </span>
                      {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                    </button>
                    {collapsed && (
                      <div
                        role="tooltip"
                        className={`hidden group-hover:block absolute top-1/2 -translate-y-1/2 ${
                          isRtl ? 'right-full mr-3' : 'left-full ml-3'
                        } px-gutter-md py-1.5 rounded-sm bg-light-on-surface dark:bg-dark-surface-elevated text-light-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline font-label text-label-sm whitespace-nowrap pointer-events-none z-50`}
                      >
                        {item.label}
                      </div>
                    )}
                  </li>
                );
              })}

              {isAdmin && (
                <>
                  {!collapsed && (
                    <li className="px-gutter-md pt-gutter-sm font-label text-label-sm uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {isRtl ? 'أدوات الإدارة' : 'Admin tools'}
                    </li>
                  )}
                  {[
                    { id: 'queue' as const, label: isRtl ? 'الأسئلة الواردة' : 'Incoming questions', icon: 'inbox' },
                    { id: 'users' as const, label: isRtl ? 'دليل المستخدمين' : 'User directory', icon: 'group' },
                    { id: 'settings' as const, label: isRtl ? 'الإعدادات' : 'Settings', icon: 'settings' },
                  ].map((item) => {
                    const isActive = activePortal === 'admin' && adminScreen === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAdminSection(item.id);
                            if (isMobileDrawer) onCloseMobile();
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={item.label}
                          title={collapsed ? item.label : undefined}
                          className={
                            collapsed
                              ? `inline-flex items-center justify-center w-11 h-11 rounded transition-colors ${
                                  isActive
                                    ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated'
                                }`
                              : `w-full flex items-center gap-gutter-md min-h-[40px] pl-10 pr-gutter-md rounded font-label text-label-lg transition-colors ${
                                  isActive
                                    ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated hover:text-light-on-surface dark:hover:text-dark-on-surface'
                                }`
                          }
                        >
                          <span className="material-symbols-outlined text-[18px] flex-shrink-0">{item.icon}</span>
                          {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </>
              )}
            </ul>
          </nav>

          {/* Recent Conversations */}
          {!collapsed && activePortal !== 'admin' && (
            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline dark:border-dark-outline">
              <span className="px-gutter-md py-1 font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.recent}
              </span>
              <ul className="flex flex-col gap-gutter-xs">
                {portalConversations.slice(0, 5).map((thread) => {
                  const selected = thread.id === activeThreadId;
                  return (
                    <li key={thread.id} className="flex items-start gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(thread);
                          if (isMobileDrawer) onCloseMobile();
                        }}
                        className={`flex-1 min-w-0 flex flex-col items-start gap-0.5 min-h-[44px] px-gutter-md py-2 rounded transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                          isRtl ? 'text-right' : 'text-left'
                        } ${
                          selected
                            ? 'bg-light-surface dark:bg-dark-surface-elevated'
                            : 'hover:bg-light-surface dark:hover:bg-dark-surface-elevated'
                        }`}
                      >
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate w-full">
                          {isRtl ? thread.titleAr : thread.titleEn}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                          {isRtl ? thread.timeAr : thread.timeEn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(thread.id)}
                        aria-label={isRtl ? 'حذف المحادثة' : 'Delete conversation'}
                        title={isRtl ? 'حذف المحادثة' : 'Delete conversation'}
                        className="inline-flex items-center justify-center w-9 h-9 mt-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-error hover:bg-error/10 flex-shrink-0 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div
          className={`flex flex-col border-t border-light-outline dark:border-dark-outline ${
            collapsed ? 'items-center gap-gutter-xs pt-gutter-md' : 'gap-gutter-sm p-gutter-lg'
          }`}
        >
          {session ? (
            collapsed ? (
              <div
                title={isRtl ? session.nameAr : session.nameEn}
                className="inline-flex items-center justify-center w-11 h-11"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm">
                  {session.initials}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-gutter-sm min-h-[44px] px-gutter-sm py-1.5 rounded">
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm flex-shrink-0">
                    {session.initials}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                      {isRtl ? session.nameAr : session.nameEn}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate tabular-nums">
                      {isRtl ? session.subtitleAr : session.subtitleEn}
                    </span>
                  </div>
                </div>
              </div>
            )
          ) : collapsed ? (
            <button
              type="button"
              onClick={onOpenSignIn}
              aria-label={t.signIn}
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface dark:hover:bg-dark-surface-elevated hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]">person</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenSignIn();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="w-full inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
            >
              <span>{t.signIn}</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`hidden md:flex sticky top-0 h-screen ${
          isCollapsed ? 'w-[72px] py-gutter-lg items-center' : 'w-[260px]'
        } flex-shrink-0 flex-col justify-between bg-light-surface-secondary dark:bg-dark-surface-secondary border-e border-light-outline dark:border-dark-outline z-30 transition-[width] duration-surface-enter`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Off-Canvas Backdrop & Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-light-on-surface/40 dark:bg-dark-surface/70 z-30 md:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        aria-label="Mobile workspace navigation"
        className={`fixed top-0 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-40 h-screen w-[260px] flex flex-col justify-between bg-light-surface-secondary dark:bg-dark-surface-secondary border-light-outline dark:border-dark-outline transition-transform duration-surface-enter ease-surface-enter md:hidden ${
          mobileOpen
            ? 'translate-x-0'
            : isRtl
            ? 'translate-x-full'
            : '-translate-x-full'
        }`}
      >
        {sidebarContent(true)}
      </aside>
    </>
  );
};

