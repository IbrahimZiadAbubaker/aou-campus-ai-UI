/**
 * Link selected demo profiles to Supabase Auth users.
 *
 * This is a LOCAL DEVELOPMENT UTILITY. It uses the service-role key and must
 * never run in the browser or be committed with a real key.
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_SERVICE_ROLE_KEY = "paste-service-role-key"
 *   $env:DEMO_PASSWORD = "choose-a-test-password"
 *   node --env-file=.env scripts/link-demo-auth-users.mjs admin.demo@aou.edu.kw s202300005@aou.edu.kw
 *
 * If no emails are supplied, it uses the two demo accounts below.
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD;

if (!url || !serviceKey) {
  console.error('Set VITE_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

if (!password || password.length < 8) {
  console.error('Set DEMO_PASSWORD to a test password of at least 8 characters.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const defaultEmails = [
  'admin.demo@aou.edu.kw',
  's202300005@aou.edu.kw',
];

const emails = process.argv.slice(2);
const targets = emails.length > 0 ? emails : defaultEmails;

/**
 * Finds an existing Supabase Auth user by email.
 * Why: the local utility links seeded profiles to Auth accounts without
 * creating duplicate users.
 */
async function findAuthUser(email) {
  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) throw error;
  return (data.users || []).find((user) => user.email?.toLowerCase() === email.toLowerCase()) || null;
}

for (const email of targets) {
  const cleanEmail = email.trim().toLowerCase();

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id,email,roles,user_id,is_active')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (profileError) {
    console.error(`${cleanEmail}: profile lookup failed — ${profileError.message}`);
    continue;
  }

  if (!profile) {
    console.error(`${cleanEmail}: no matching public.profiles row.`);
    continue;
  }

  if (profile.user_id) {
    console.log(`${cleanEmail}: already linked to auth user ${profile.user_id}`);
    continue;
  }

  let authUser = await findAuthUser(cleanEmail);

  if (!authUser) {
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: cleanEmail,
        demo_account: true,
      },
    });

    if (createError) {
      console.error(`${cleanEmail}: auth create failed — ${createError.message}`);
      continue;
    }

    authUser = created.user;
  }

  const { error: linkError } = await supabase
    .from('profiles')
    .update({ user_id: authUser.id, is_active: true })
    .eq('id', profile.id);

  if (linkError) {
    console.error(`${cleanEmail}: profile link failed — ${linkError.message}`);
    continue;
  }

  console.log(`${cleanEmail}: linked to ${authUser.id} (roles: ${profile.roles.join(', ')})`);
}

console.log('Done. Never commit or share the service-role key.');
