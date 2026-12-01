import type { Conversation, Message } from '@/types';

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/* ---------------- mock auth ---------------- */

const USERS_KEY = 'omnix:users';
const SESSION_KEY = 'omnix:session';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  password: string;
}

function readUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function signUp(name: string, email: string, password: string): string {
  const users = readUsers();
  const normalized = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists.');
  }
  const user: StoredUser = { id: uid(), name: name.trim(), email: normalized, password };
  users.push(user);
  writeUsers(users);
  localStorage.setItem(SESSION_KEY, user.id);
  return user.id;
}

export function signIn(email: string, password: string): string {
  const normalized = email.trim().toLowerCase();
  const user = readUsers().find((u) => u.email === normalized);
  if (!user || user.password !== password) {
    throw new Error('Incorrect email or password.');
  }
  localStorage.setItem(SESSION_KEY, user.id);
  return user.id;
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
}

export function getSessionUser() {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const user = readUsers().find((u) => u.id === id);
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email };
}

export function updateSessionName(userId: string, name: string) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    user.name = name;
    writeUsers(users);
  }
}

/* ---------------- conversations ---------------- */

const CHATS_KEY = 'omnix:conversations';

export function loadConversations(): Conversation[] {
  try {
    return JSON.parse(localStorage.getItem(CHATS_KEY) ?? '[]') as Conversation[];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]) {
  localStorage.setItem(CHATS_KEY, JSON.stringify(conversations));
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

  if (lower.includes('code') || lower.includes('function') || lower.includes('javascript')) {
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
  return text.length > 40 ? `${text.slice(0, 40)}…` : text || 'New chat';
}
