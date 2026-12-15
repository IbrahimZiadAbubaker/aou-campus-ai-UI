/**
 * AOU AI Campus Assistant — file purpose
 * n8n webhook client. In development it uses the Vite /n8n proxy; in production
 * it calls VITE_N8N_BASE_URL directly. The user JWT travels as user_jwt.
 */

export type ChatPortal = 'public' | 'student' | 'staff';

interface AskAssistantArgs {
  portal: ChatPortal;
  message: string;
  language: 'en' | 'ar';
  sessionId: string;
  jwt?: string;
}

interface AssistantResponse {
  answer: string;
  portal?: string;
}

const configuredBaseUrl = String(
  import.meta.env.VITE_N8N_BASE_URL ?? 'https://n8n.izi-automation.com'
).replace(/\/+$/, '');

// In development the browser calls /n8n on the Vite origin; Vite forwards it
// to n8n. This avoids browser CORS checks. Production calls n8n directly.
const baseUrl = import.meta.env.DEV ? '/n8n' : configuredBaseUrl;

/**
 * Calls the portal chat webhook and returns the assistant answer.
 * Why: all model/tool work stays in n8n; React only sends the question,
 * session key and (for private portals) the user's access token.
 */
export async function askAssistant({
  portal,
  message,
  language,
  sessionId,
  jwt,
}: AskAssistantArgs): Promise<AssistantResponse> {
  if (portal !== 'public' && !jwt) {
    throw new Error('Your session expired. Please sign in again.');
  }

  const response = await fetch(`${baseUrl}/webhook/aou-${portal}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      language,
      session_id: sessionId,
      // user_jwt is the Supabase access token; n8n forwards it as an
      // Authorization: Bearer header when it calls Supabase.
      ...(jwt ? { user_jwt: jwt } : {}),
    }),
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // The webhook returned a non-JSON error page.
  }

  if (!response.ok) {
    const errorMessage =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `The assistant is unavailable (HTTP ${response.status}).`;
    throw new Error(errorMessage);
  }

  if (
    !data ||
    typeof data !== 'object' ||
    !('answer' in data) ||
    typeof (data as { answer: unknown }).answer !== 'string' ||
    !(data as { answer: string }).answer.trim()
  ) {
    throw new Error('The assistant returned an empty response.');
  }

  return data as AssistantResponse;
}

interface LogChatArgs {
  sessionKey: string;
  portal: ChatPortal;
  language: 'en' | 'ar';
  question: string;
  answer: string;
  profileId?: string;
  userId?: string;
}

/**
 * Sends a chat turn to the logging webhook. It is best-effort: logging
 * failures must never break the user's chat experience.
 */
export async function logChat({
  sessionKey,
  portal,
  language,
  question,
  answer,
  profileId,
  userId,
}: LogChatArgs): Promise<void> {
  try {
    await fetch(`${baseUrl}/webhook/aou-log-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_key: sessionKey,
        portal,
        language,
        question,
        answer,
        profile_id: profileId,
        user_id: userId,
      }),
    });
  } catch {
    // Logging must never break the chat experience.
  }
}
