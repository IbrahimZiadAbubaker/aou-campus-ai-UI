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
          className="inline-flex items-center justify-center min-h-[44px] px-gutter-md rounded text-light-primary dark:text-dark-primary hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary font-label text-label-sm md:text-label-lg whitespace-nowrap transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
        >
          {t.signIn}
        </button>
      ) : null}
    </div>
  );
};
