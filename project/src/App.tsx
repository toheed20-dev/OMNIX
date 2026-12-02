
import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import Logo from '@/components/Logo';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import Composer from '@/components/Composer';
import AuthForm from '@/components/AuthForm';
import SettingsView from '@/components/SettingsView';
import Modal from '@/components/Modal';

import {
  getSessionUser,
  loadConversations,
  saveConversations,
  signIn,
  signOut,
  signUp,
  uid,
  updateSessionName,
} from '@/lib/helpers';

import type {
  Conversation,
  MediaAttachment,
  Message,
  User,
} from '@/types';

type View = 'chat' | 'login' | 'signup' | 'settings';

export default function App() {
  const [view, setView] = useState<View>('chat');

  const [user, setUser] = useState<User | null>(getSessionUser());

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const loaded = loadConversations();

    return loaded.length > 0
      ? loaded
      : [
          {
            id: uid(),
            title: 'New chat',
            messages: [],
            createdAt: Date.now(),
          },
        ];
  });

  const [activeId, setActiveId] = useState<string>(
    () => conversations[0]?.id ?? ''
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  const active =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const isAuthenticated = user !== null;

  /* ---------------- conversation helpers ---------------- */

  const updateConversation = (
    id: string,
    updater: (conv: Conversation) => Conversation
  ) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? updater(c) : c))
    );
  };

  const newChat = () => {
    setSidebarOpen(false);
    setView('chat');

    setConversations((prev) => {
      const existingEmpty = prev.find((c) => c.messages.length === 0);

      if (existingEmpty) {
        setActiveId(existingEmpty.id);
        return prev;
      }

      const conv: Conversation = {
        id: uid(),
        title: 'New chat',
        messages: [],
        createdAt: Date.now(),
      };

      setActiveId(conv.id);

      return [conv, ...prev];
    });
  };

  const deleteChat = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);

      if (next.length === 0) {
        const conv: Conversation = {
          id: uid(),
          title: 'New chat',
          messages: [],
          createdAt: Date.now(),
        };

        setActiveId(conv.id);
        return [conv];
      }

      if (id === activeId) {
        setActiveId(next[0].id);
      }

      return next;
    });
  };

  /* ---------------- real AI chat ---------------- */

  const send = async (
    text: string,
    media?: MediaAttachment[],
    voiceNote?: string
  ) => {
    if (!active || (!text.trim() && !media?.length && !voiceNote)) {
      return;
    }

    const replyTo = active.id;

    const userMessage: Message = {
      id: uid(),
      role: 'user',
      content: text,
      media,
      voiceNote,
    };

    updateConversation(replyTo, (conv) => ({
      ...conv,
      title:
        conv.messages.length === 0
          ? text || (voiceNote ? 'Voice message' : 'Media message')
          : conv.title,
      messages: [...conv.messages, userMessage],
    }));

    // Text-only AI integration for now.
    if (!text.trim()) {
      const reply: Message = {
        id: uid(),
        role: 'assistant',
        content:
          'Voice, image and video AI processing is coming soon. For now, you can chat with me using text!',
      };

      updateConversation(replyTo, (conv) => ({
        ...conv,
        messages: [...conv.messages, reply],
      }));

      return;
    }

    setLoading(true);

    try {
      // Include previous messages to maintain conversation context.
      const conversation = [
        ...active.messages,
        userMessage,
      ].map((message) => ({
        role: message.role,
        content: message.content,
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: conversation,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Something went wrong while contacting OMNIX.'
        );
      }

      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('OMNIX returned an empty response.');
      }

      const assistantMessage: Message = {
        id: uid(),
        role: 'assistant',
        content: data.reply,
      };

      updateConversation(replyTo, (conv) => ({
        ...conv,
        messages: [...conv.messages, assistantMessage],
      }));
    } catch (error) {
      console.error('OMNIX chat error:', error);

      const errorMessage: Message = {
        id: uid(),
        role: 'assistant',
        content:
          error instanceof Error
            ? `Sorry, I couldn't respond: ${error.message}`
            : 'Sorry, something went wrong. Please try again.',
      };

      updateConversation(replyTo, (conv) => ({
        ...conv,
        messages: [...conv.messages, errorMessage],
      }));
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- authentication ---------------- */

  const handleAuthSubmit =
    (mode: 'login' | 'signup') =>
    (name: string, email: string, password: string) => {
      if (mode === 'login') {
        signIn(email, password);
      } else {
        signUp(name, email, password);
      }

      setUser(getSessionUser());
      setView('chat');
    };

  const handleLogout = () => {
    signOut();
    setUser(null);
    setSidebarOpen(false);
    setView('chat');
  };

  const handleUpdateName = (name: string) => {
    if (!user) return;

    updateSessionName(user.id, name);
    setUser({ ...user, name });
  };

  /* ---------------- views ---------------- */

  if (view === 'login' || view === 'signup') {
    return (
      <AuthForm
        mode={view}
        onSubmit={handleAuthSubmit(view)}
        onSwitch={() =>
          setView(view === 'login' ? 'signup' : 'login')
        }
        onBack={() => setView('chat')}
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-navy-950">
      <Sidebar
        open={sidebarOpen || undefined}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={activeId}
        user={user}
        isSettingsView={view === 'settings'}
        onNewChat={newChat}
        onSelectChat={(id: string) => {
          setActiveId(id);
          setView('chat');
        }}
        onDeleteChat={deleteChat}
        onOpenSettings={() => {
          setView('settings');
          setSidebarOpen(false);
        }}
        onGoToLogin={() => {
          setView('login');
          setSidebarOpen(false);
        }}
        onGoToSignup={() => {
          setView('signup');
          setSidebarOpen(false);
        }}
        onLogout={handleLogout}
      />

      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Ambient background glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(800px circle at 80% 0%, rgba(139,92,246,0.10), transparent 50%), radial-gradient(600px circle at 0% 100%, rgba(6,182,212,0.08), transparent 50%)',
          }}
        />

        {/* Top bar */}
        <header className="relative z-10 flex items-center gap-3 border-b border-white/5 px-4 py-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="lg:hidden">
            <Logo compact />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-300">
              {view === 'settings'
                ? 'Settings'
                : active?.title || 'New chat'}
            </p>
          </div>

          {!isAuthenticated && (
            <span className="rounded-full border border-white/10 bg-navy-800 px-3 py-1 text-xs text-slate-400">
              Guest
            </span>
          )}
        </header>

        {view === 'settings' && user ? (
          <div className="relative z-10 flex-1 overflow-y-auto">
            <SettingsView
              user={user}
              onLogout={handleLogout}
              onUpdateName={handleUpdateName}
            />
          </div>
        ) : (
          <>
            <div className="relative z-10 flex-1 overflow-y-auto">
              <ChatArea
                messages={active?.messages ?? []}
                loading={loading}
              />
            </div>

            <div className="relative z-10">
              <Composer
                isAuthenticated={isAuthenticated}
                disabled={loading}
                onSend={send}
                onFeatureGate={() => setGateOpen(true)}
              />
            </div>
          </>
        )}
      </main>

      {/* Authentication gate for media features */}
      <Modal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        title="Account required"
        maxWidth="max-w-sm"
      >
        <p className="text-sm leading-relaxed text-slate-300">
          Create an OMNIX account to unlock voice, image and video features.
        </p>

        <div className="mt-5 flex gap-3">
          <button
            onClick={() => {
              setGateOpen(false);
              setView('signup');
            }}
            className="btn-gradient flex-1 rounded-xl py-2.5 text-sm"
          >
            Create Account
          </button>

          <button
            onClick={() => {
              setGateOpen(false);
              setView('login');
            }}
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            Login
          </button>
        </div>
      </Modal>
    </div>
  );
}
