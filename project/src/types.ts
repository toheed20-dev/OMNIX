export type AuthView = 'login' | 'signup';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface MediaAttachment {
  type: 'image' | 'video';
  name: string;
  url: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  media?: MediaAttachment[];
  /** Only used by recorded audio placeholders. */
  voiceNote?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}
