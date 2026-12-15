/**
 * AOU AI Campus Assistant — file purpose
 * Reconstructs a signed-in user conversation from agent_sessions and
 * agent_messages. Queries run under the user JWT, so RLS applies.
 */

import type { ChatMessage, ConversationThread, PortalId } from '../data/aouData';
import { supabase } from './supabase';

type SessionRow = {
  id: string;
  external_session_id: string | null;
  started_at: string;
  metadata: { portal?: string } | null;
};

type MessageRow = {
  id: string;
  session_id: string;
  role: string;
  content: string;
  created_at: string;
};

/**
 * Loads a signed-in user's conversations from agent_sessions/agent_messages.
 * Why: the sidebar needs history after reload; RLS restricts the query to the
 * authenticated profile.
 */
export async function loadRemoteConversations(
  profileId: string,
  userId: string
): Promise<ConversationThread[]> {
  const { data: sessions, error } = await supabase
    .from('agent_sessions')
    .select('id,external_session_id,started_at,metadata')
    .eq('profile_id', profileId)
    .order('started_at', { ascending: false })
    .limit(30);

  if (error) throw new Error(error.message);
  if (!sessions || sessions.length === 0) return [];

  const rows = sessions as SessionRow[];
  const sessionIds = rows.map((session) => session.id);

  const { data: messages, error: messagesError } = await supabase
    .from('agent_messages')
    .select('id,session_id,role,content,created_at')
    .in('session_id', sessionIds)
    .order('created_at', { ascending: true });

  if (messagesError) throw new Error(messagesError.message);

  const bySession = new Map<string, MessageRow[]>();
  for (const message of (messages ?? []) as MessageRow[]) {
    if (message.role !== 'user' && message.role !== 'assistant') continue;
    const list = bySession.get(message.session_id) ?? [];
    list.push(message);
    bySession.set(message.session_id, list);
  }

  const prefix = `${userId}:`;
  const threads: ConversationThread[] = [];

  for (const session of rows) {
    const sessionMessages = bySession.get(session.id) ?? [];
    if (sessionMessages.length === 0) continue;

    const rawPortal = session.metadata?.portal;
    const portal: PortalId =
      rawPortal === 'student' || rawPortal === 'staff' || rawPortal === 'public'
        ? rawPortal
        : 'student';

    const external = session.external_session_id;
    const threadId = external
      ? external.startsWith(prefix)
        ? external.slice(prefix.length)
        : external
      : session.id;

    const firstQuestion = sessionMessages.find((message) => message.role === 'user');
    const title = (firstQuestion?.content ?? 'Conversation').slice(0, 48);
    const time = new Date(session.started_at).toLocaleString();

    const mappedMessages: ChatMessage[] = sessionMessages.map((message) => ({
      id: `remote-${message.id}`,
      role: message.role as 'user' | 'assistant',
      paragraphs: [message.content],
      sources: [],
      escalated: false,
    }));

    threads.push({
      id: threadId,
      portal,
      titleEn: title,
      titleAr: title,
      timeEn: time,
      timeAr: time,
      messages: mappedMessages,
    });
  }

  return threads;
}
