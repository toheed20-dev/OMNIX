
import type {
  Conversation,
  Message,
  User,
  MediaAttachment,
} from '@/types';

import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '@/supabase';

export function uid() {
  return crypto.randomUUID();
}

/* ---------------- supabase authentication ---------------- */

export function mapSupabaseUser(
  authUser: SupabaseUser | null
): User | null {
  if (!authUser) return null;

  return {
    id: authUser.id,
    name:
      typeof authUser.user_metadata?.name === 'string'
        ? authUser.user_metadata.name
        : authUser.email?.split('@')[0] ?? 'User',
    email: authUser.email ?? '',
  };
}

export async function signUp(
  name: string,
  email: string,
  password: string
): Promise<string | void> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo: 'https://omnix-six-olive.vercel.app/',
      data: {
        name: name.trim(),
      },
    },
  });

  if (error) throw error;

  if (!data.session) {
    return 'Your account has been created! Please check your email and click the confirmation link before logging in.';
  }
}

export async function signIn(
  email: string,
  password: string
): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function updateSessionName(
  userId: string,
  name: string
): Promise<void> {
  const { data, error } = await supabase.auth.updateUser({
    data: {
      name: name.trim(),
    },
  });

  if (error) throw error;

  if (data.user.id !== userId) {
    throw new Error('Unable to update the account profile.');
  }
}

/* ---------------- guest conversations ---------------- */

const CHATS_KEY = 'omnix:conversations';

export function loadConversations(): Conversation[] {
  try {
    return JSON.parse(
      localStorage.getItem(CHATS_KEY) ?? '[]'
    ) as Conversation[];
  } catch {
    return [];
  }
}

export function saveConversations(
  conversations: Conversation[]
): void {
  localStorage.setItem(
    CHATS_KEY,
    JSON.stringify(conversations)
  );
}

/* ---------------- cloud chat history ---------------- */

export async function loadUserConversations(
  userId: string
): Promise<Conversation[]> {
  const { data: chats, error: chatError } = await supabase
    .from('conversations')
    .select('id, title, created_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (chatError) throw chatError;

  if (!chats || chats.length === 0) {
    return [];
  }

  const chatIds = chats.map((chat) => chat.id);

  const { data: messages, error: messageError } = await supabase
    .from('messages')
    .select(
      'id, conversation_id, role, content, media, voice_note, created_at'
    )
    .eq('user_id', userId)
    .in('conversation_id', chatIds)
    .order('created_at', { ascending: true });

  if (messageError) throw messageError;

  return chats.map((chat) => ({
    id: chat.id,
    title: chat.title,
    createdAt: new Date(chat.created_at).getTime(),

    messages: (messages ?? [])
      .filter(
        (message) => message.conversation_id === chat.id
      )
      .map((message) => ({
        id: message.id,
        role: message.role as 'user' | 'assistant',
        content: message.content,
        media: (message.media ?? []) as MediaAttachment[],
        voiceNote: message.voice_note ?? undefined,
      })),
  }));
}

export async function saveUserConversation(
  userId: string,
  conversation: Conversation
): Promise<void> {
  const { error: chatError } = await supabase
    .from('conversations')
    .upsert({
      id: conversation.id,
      user_id: userId,
      title: conversation.title,
      updated_at: new Date().toISOString(),
    });

  if (chatError) throw chatError;

  if (conversation.messages.length === 0) {
    return;
  }

  const rows = conversation.messages.map((message) => ({
    id: message.id,
    conversation_id: conversation.id,
    user_id: userId,
    role: message.role,
    content: message.content,
    media: message.media ?? [],
    voice_note: message.voiceNote ?? null,
  }));

  const { error: messageError } = await supabase
    .from('messages')
    .upsert(rows, {
      onConflict: 'id',
      ignoreDuplicates: true,
    });

  if (messageError) throw messageError;
}

export async function deleteUserConversation(
  userId: string,
  conversationId: string
): Promise<void> {
  const { error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) throw error;
}

/* ---------------- mock assistant ---------------- */

const MOCK_INTRO = [
  'This is a simulated OMNIX response for demo purposes — no real AI is connected yet.',
  '',
];

export function mockAssistantReply(userText: string): string {
  const trimmed = userText.trim();
  const lower = trimmed.toLowerCase();

  if (/^hello|^hi\b|hey/.test(lower)) {
    return [
      ...MOCK_INTRO,
      `Hello! You said: **"${trimmed}"**. Ask me anything — I'm here to help you think beyond.`,
    ].join('\n');
  }

  if (
    lower.includes('code') ||
    lower.includes('function') ||
    lower.includes('javascript')
  ) {
    return [
      ...MOCK_INTRO,
      'Here is an example code snippet to show off formatted blocks:',
      '',
      '```javascript',
      'function greet(name) {',
      "  return `Hello, ${name}!`;",
      '}',
      '',
      "console.log(greet('OMNIX'));",
      '```',
    ].join('\n');
  }

  if (lower.includes('list') || lower.includes('features')) {
    return [
      ...MOCK_INTRO,
      'Here is what OMNIX can do in this demo:',
      '',
      '- Multi-conversation chat with history',
      '- Markdown and code rendering',
      '- Guest messaging without an account',
      '- Voice, image and video controls after signing in',
    ].join('\n');
  }

  return [
    ...MOCK_INTRO,
    `You asked: **"${trimmed}"**`,
    '',
    'A real AI model will power this conversation in a future release. For now this reply demonstrates the interface, formatting and message flow.',
  ].join('\n');
}

export function mockVoiceTranscript(name: string): string {
  return `[Voice note: ${name} — transcription will be available once real AI is connected.]`;
}

export function conversationTitle(messages: Message[]): string {
  const first = messages.find((m) => m.role === 'user');

  if (!first) return 'New chat';

  const text = first.content.replace(/\s+/g, ' ').trim();

  return text.length > 40
    ? `${text.slice(0, 40)}…`
    : text || 'New chat';
}
