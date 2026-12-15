/**
 * AOU AI Campus Assistant — file purpose
 * Supabase Auth context: tracks the session, loads the matching profiles row
 * and maps profile.roles to the student/staff/admin portal.
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface Profile {
  id: string;
  user_id: string;
  email: string | null;
  full_name_en: string | null;
  full_name_ar: string | null;
  roles: string[];
  preferred_language: 'en' | 'ar' | null;
}

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides the Supabase session and matching profiles row to the app.
 * Why: Auth owns identity; the profile owns application roles and language.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    // profiles is the application-side identity; Supabase Auth owns the password.
    async function loadProfile(userId: string) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id,user_id,email,full_name_en,full_name_ar,roles,preferred_language')
        .eq('user_id', userId)
        .maybeSingle();

      if (!alive) return;
      if (error) {
        console.error('Unable to load profile:', error.message);
        setProfile(null);
      } else {
        setProfile((data as Profile | null) ?? null);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) {
        void loadProfile(data.session.user.id).finally(() => {
          if (alive) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) {
        setLoading(true);
        void loadProfile(next.user.id).finally(() => setLoading(false));
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      alive = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Reads the auth context. Throws when used outside AuthProvider so a missing
 * provider is discovered during development rather than producing silent nulls.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

// maps profiles.roles to the three UI portals; RLS still enforces the data boundary.
/**
 * Maps profiles.roles to the three UI portals.
 * Why: the UI renders one portal per role, while RLS still enforces the data
 * boundary underneath it.
 */
export function roleFromProfile(profile: Profile | null): 'student' | 'staff' | 'admin' {
  const roles = profile?.roles ?? [];
  if (roles.includes('admin')) return 'admin';
  if (
    roles.some((role) =>
      ['staff', 'faculty', 'advisor', 'registrar', 'finance', 'facilities'].includes(role)
    )
  ) {
    return 'staff';
  }
  return 'student';
}
