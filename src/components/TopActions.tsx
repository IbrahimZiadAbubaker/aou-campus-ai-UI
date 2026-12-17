/**
 * AOU AI Campus Assistant — file purpose
 * Small header action group: language, theme and sign-in/out controls.
 */

import React from 'react';
import { Lang, UI_COPY } from '../data/aouData';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

interface TopActionsProps {
  lang: Lang;
  isDark: boolean;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onHome?: () => void;
  onSignIn?: () => void;
  onSignOut?: () => void | Promise<void>;
}

/**
 * Compact header actions shared across portals: language, theme and sign-out.
 */
export const TopActions: React.FC<TopActionsProps> = ({
  lang,
  isDark,
  onToggleTheme,
  onToggleLang,
  onHome,
  onSignIn,
  onSignOut,
}) => {
  const { session } = useAuth();
  const t = UI_COPY[lang];

  const handleSignOut = async () => {
    if (onSignOut) {
      await onSignOut();
      return;
    }
    await supabase.auth.signOut();
    window.location.assign('/');
  };

  return (
    <div className="flex items-center gap-gutter-xs flex-shrink-0">
      {onHome && (
        <button
          type="button"
          onClick={onHome}
          aria-label="Back to home"
          title="Home"
          className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
        >
          <span className="material-symbols-outlined text-[20px]">home</span>
        </button>
      )}

      <button
        type="button"
        onClick={onToggleLang}
        aria-label="Toggle language between English and Arabic"
        title={t.langDual}
        className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
      >
        <span className="material-symbols-outlined text-[20px]">translate</span>
      </button>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle light and dark theme"
        title={isDark ? 'Light mode' : 'Dark mode'}
        className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
      >
        <span className="material-symbols-outlined text-[20px]">
          {isDark ? 'light_mode' : 'dark_mode'}
        </span>
      </button>

      {session ? (
        <button
          type="button"
          onClick={() => void handleSignOut()}
          aria-label={t.signOut}
          title={t.signOut}
          className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
        </button>
      ) : onSignIn ? (
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center justify-center min-h-[40px] px-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm md:text-label-lg whitespace-nowrap transition-opacity duration-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
        >
          {t.signIn}
        </button>
      ) : null}
    </div>
  );
};
