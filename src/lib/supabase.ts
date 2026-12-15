/**
 * AOU AI Campus Assistant — file purpose
 * Browser Supabase client. Only the anon/publishable key belongs here;
 * the service-role key stays in n8n and Edge Function secrets.
 */

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Add them to .env and restart Vite.'
  );
}

/**
 * The browser Supabase client. It uses the anon/publishable key only;
 * RLS and the signed-in user's JWT decide what this client can read or write.
 */
export const supabase = createClient(url ?? 'https://invalid.local', anonKey ?? 'invalid');
