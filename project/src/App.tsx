import { useEffect, useRef, useState } from 'react';
import { Menu, Lock, Eye, EyeOff } from 'lucide-react';
import Logo from '@/components/Logo';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import Composer from '@/components/Composer';
import AuthForm from '@/components/AuthForm';
import SettingsView from '@/components/SettingsView';
import Modal from '@/components/Modal';

import {
  loadUserConversations,
  saveUserConversation,
  deleteUserConversation,
  signIn,
  signOut,
  signUp,
  uid,
  updateSessionName,
  mapSupabaseUser,
  isAnonymousSupabaseUser,
  ensureGuestSession,
} from '@/lib/helpers';

import { supabase } from '@/supabase';

import type {
  Conversation,
  MediaAttachment,
  Message,
  User,
} from '@/types';

type View = 'chat' | 'login' | 'signup' | 'settings';

type StreamEvent = {
  type: 'delta' | 'done' | 'error';
  content?: string;
  message?: string;
  searched?: boolean;
};

// Smooth typing speed
const TYPING_INTERVAL = 25;
const CHARACTERS_PER_TICK = 2;

export default function App() {
  const [view, setView] = useState<View>('chat');
  const [user, setUser] = useState<User | null>(null);

  const [guestId, setGuestId] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [dataOwner, setDataOwner] = useState('');

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: uid(),
      title: 'New chat',
      messages: [],
      createdAt: Date.now(),
    },
  ]);

  const [activeId, setActiveId] = useState<string>(
    () => conversations[0]?.id ?? ''
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  const sendingRef = useRef(false);

  /* ---------------- SUPABASE SESSION ---------------- */

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setPasswordError('');
        setPasswordNotice('');
      }

      const authUser = session?.user ?? null;
      const mappedUser = mapSupabaseUser(authUser);

      setUser(mappedUser);

      if (authUser && isAnonymousSupabaseUser(authUser)) {
        setGuestId(authUser.id);
      } else {
        setGuestId('');
      }

      setAuthReady(true);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error('Session error:', error);
        setAuthReady(true);
        return;
      }

      const authUser = data.session?.user ?? null;
      const mappedUser = mapSupabaseUser(authUser);

      setUser(mappedUser);

      if (authUser && isAnonymousSupabaseUser(authUser)) {
        setGuestId(authUser.id);
      } else {
        setGuestId('');
      }

      setAuthReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /* ---------------- GUEST SESSION ---------------- */

  useEffect(() => {
    if (!authReady || user || guestId || recoveryMode) {
      return;
    }

    let cancelled = false;

    async function createGuestSession() {
      try {
        const id = await ensureGuestSession();

        if (cancelled) return;

        setGuestId(id);
      } catch (error) {
        if (cancelled) return;

        console.error('Guest session creation error:', error);
      }
    }

    createGuestSession();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, guestId, recoveryMode]);

  /* ---------------- PASSWORD RECOVERY ---------------- */

  const handlePasswordUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setPasswordError('');
    setPasswordNotice('');

    if (newPassword.length < 8) {
      setPasswordError(
        'Password must contain at least 8 characters.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    try {
      setPasswordSaving(true);

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setPasswordNotice(
        'Password updated successfully! Please log in again.'
      );

      setNewPassword('');
      setConfirmPassword('');

      await supabase.auth.signOut();

      setRecoveryMode(false);
      setView('login');
    } catch (error) {
      console.error('Password update error:', error);

      setPasswordError(
        error instanceof Error
          ? error.message
          : 'Unable to update password. Please try again.'
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  /* ---------------- LOAD CLOUD CHATS ---------------- */

  useEffect(() => {
    if (!authReady) return;

    const ownerId = user?.id ?? guestId;

    if (!ownerId) {
      setDataOwner('');
      return;
    }

    let cancelled = false;

    async function loadChats() {
      setDataOwner('');

      try {
        const cloudChats = await loadUserConversations(ownerId);

        if (cancelled) return;

        const chats =
          cloudChats.length > 0
            ? cloudChats
            : [
                {
                  id: uid(),
                  title: 'New chat',
                  messages: [],
                  createdAt: Date.now(),
                },
              ];

        setConversations(chats);
        setActiveId(chats[0].id);
        setDataOwner(ownerId);
      } catch (error) {
        if (cancelled) return;

        console.error('Cloud chat loading error:', error);
      }
    }

    loadChats();

    return () => {
      cancelled = true;
    };
  }, [user, guestId, authReady]);

  /* ---------------- SAVE CLOUD CHATS ---------------- */

  useEffect(() => {
    if (!dataOwner) return;

    const isAccountOwner = user?.id === dataOwner;
    const isGuestOwner = !user && guestId === dataOwner;

    if (!isAccountOwner && !isGuestOwner) {
      return;
    }

    // Save only after the response finishes.
    if (loading) return;

    Promise.all(
      conversations.map((conversation) =>
        saveUserConversation(dataOwner, conversation)
      )
    ).catch((error) => {
      console.error('Cloud chat saving error:', error);
    });
  }, [conversations, user, guestId, dataOwner, loading]);

  const active =
    conversations.find((c) => c.id === activeId) ??
    conversations[0];

  const isAuthenticated = user !== null;

  /* ---------------- CONVERSATION HELPERS ---------------- */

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
      const existingEmpty = prev.find(
        (c) => c.messages.length === 0
      );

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
    const ownerId = user?.id ?? guestId;

    if (ownerId && dataOwner === ownerId) {
      deleteUserConversation(ownerId, id).catch((error) => {
        console.error('Cloud chat deletion error:', error);
      });
    }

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

  /* ---------------- SMOOTH AI STREAMING ---------------- */

  const send = async (
    text: string,
    media?: MediaAttachment[],
    voiceNote?: string
  ) => {
    if (
      !active ||
      sendingRef.current ||
      (!text.trim() && !media?.length && !voiceNote)
    ) {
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

    sendingRef.current = true;
    setLoading(true);

    const assistantId = uid();

    let receivedContent = '';
    let displayedContent = '';
    let assistantAdded = false;
    let streamCompleted = false;

    let typingTimer: ReturnType<typeof setInterval> | null = null;

    // Display only a small portion of the received text.
    const displayNextCharacters = () => {
      if (displayedContent.length >= receivedContent.length) {
        return;
      }

      const nextLength = Math.min(
        displayedContent.length + CHARACTERS_PER_TICK,
        receivedContent.length
      );

      displayedContent = receivedContent.slice(0, nextLength);

      const currentContent = displayedContent;

      if (!assistantAdded) {
        assistantAdded = true;

        const assistantMessage: Message = {
          id: assistantId,
          role: 'assistant',
          content: currentContent,
        };

        updateConversation(replyTo, (conv) => ({
          ...conv,
          messages: [...conv.messages, assistantMessage],
        }));
      } else {
        updateConversation(replyTo, (conv) => ({
          ...conv,
          messages: conv.messages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content: currentContent,
                }
              : message
          ),
        }));
      }
    };

    const stopTyping = () => {
      if (typingTimer !== null) {
        clearInterval(typingTimer);
        typingTimer = null;
      }
    };

    try {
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
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          messages: conversation,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.error ||
            'Something went wrong while contacting OMNIX.'
        );
      }

      if (!response.body) {
        throw new Error('Streaming is not supported.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = '';

      const processEvent = (event: StreamEvent) => {
        if (event.type === 'delta' && event.content) {
          receivedContent += event.content;

          // Start the typing animation only once.
          if (typingTimer === null) {
            typingTimer = setInterval(
              displayNextCharacters,
              TYPING_INTERVAL
            );
          }
        }

        if (event.type === 'done') {
          streamCompleted = true;
        }

        if (event.type === 'error') {
          throw new Error(
            event.message || 'Something went wrong while streaming.'
          );
        }
      };

      const processBuffer = () => {
        const lines = buffer.split('\n');

        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();

          if (!line.startsWith('data:')) continue;

          const payload = line.slice(5).trim();

          if (!payload || payload === '[DONE]') continue;

          const event: StreamEvent = JSON.parse(payload);

          processEvent(event);
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          buffer += decoder.decode(value, {
            stream: true,
          });

          processBuffer();
        }

        buffer += decoder.decode();

        if (buffer.trim()) {
          buffer += '\n';
          processBuffer();
        }
      } finally {
        reader.releaseLock();
      }

      if (!receivedContent.trim()) {
        throw new Error('OMNIX returned an empty response.');
      }

      // Finish displaying the queued response smoothly.
      // Do not instantly display the remaining text.
      await new Promise<void>((resolve) => {
        const checkFinished = () => {
          if (displayedContent.length >= receivedContent.length) {
            resolve();
            return;
          }

          setTimeout(checkFinished, 30);
        };

        checkFinished();
      });

      stopTyping();

      if (!streamCompleted) {
        console.warn('OMNIX stream ended before completion.');
      }
    } catch (error) {
      stopTyping();

      console.error('OMNIX chat error:', error);

      const errorText =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      if (assistantAdded) {
        updateConversation(replyTo, (conv) => ({
          ...conv,
          messages: conv.messages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content:
                    receivedContent +
                    '\n\n*Response interrupted. Please try again.*',
                }
              : message
          ),
        }));
      } else {
        const errorMessage: Message = {
          id: uid(),
          role: 'assistant',
          content: `Sorry, I couldn't respond: ${errorText}`,
        };

        updateConversation(replyTo, (conv) => ({
          ...conv,
          messages: [...conv.messages, errorMessage],
        }));
      }
    } finally {
      stopTyping();
      sendingRef.current = false;
      setLoading(false);
    }
  };

  /* ---------------- AUTHENTICATION ---------------- */

  const handleAuthSubmit =
    (mode: 'login' | 'signup') =>
    async (
      name: string,
      email: string,
      password: string
    ): Promise<string | void> => {
      if (mode === 'login') {
        await signIn(email, password);
        setView('chat');
        return;
      }

      const message = await signUp(name, email, password);

      if (message) {
        return message;
      }

      setView('chat');
    };

  const handleLogout = async () => {
    try {
      await signOut();
      setUser(null);
      setGuestId('');
      setDataOwner('');
      setSidebarOpen(false);
      setView('chat');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleUpdateName = async (name: string) => {
    if (!user) return;

    try {
      await updateSessionName(user.id, name);
      setUser({ ...user, name });
    } catch (error) {
      console.error('Profile update error:', error);
      throw error;
    }
  };

  /* ---------------- PASSWORD RESET SCREEN ---------------- */

  if (recoveryMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-900 p-6 shadow-2xl sm:p-8">
          <div className="mb-8 flex justify-center">
            <Logo />
          </div>

          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400">
              <Lock className="h-7 w-7" />
            </div>

            <h1 className="text-2xl font-semibold text-white">
              Reset your password
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Choose a new password for your OMNIX account.
            </p>
          </div>

          <form onSubmit={handlePasswordUpdate} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                New password
              </label>

              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(event) =>
                    setNewPassword(event.target.value)
                  }
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  className="w-full rounded-xl border border-white/10 bg-navy-950 px-4 py-3 pr-12 text-white outline-none transition focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowNewPassword(!showNewPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Confirm new password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  className="w-full rounded-xl border border-white/10 bg-navy-950 px-4 py-3 pr-12 text-white outline-none transition focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {passwordError && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                {passwordError}
              </p>
            )}

            {passwordNotice && (
              <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
                {passwordNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={passwordSaving}
              className="btn-gradient w-full rounded-xl py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordSaving
                ? 'Updating password...'
                : 'Update password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ---------------- VIEWS ---------------- */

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
    <div className="app-viewport flex h-[100dvh] min-h-0 overflow-hidden bg-navy-950">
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

     <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(800px circle at 80% 0%, rgba(139,92,246,0.10), transparent 50%), radial-gradient(600px circle at 0% 100%, rgba(6,182,212,0.08), transparent 50%)',
          }}
        />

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
          <div className="relative z-10 min-h-0 flex-1 overflow-y-auto">
              <ChatArea
                messages={active?.messages ?? []}
                loading={loading}
              />
            </div>

           
          <div className="relative z-10 shrink-0">
              <Composer
                isAuthenticated={isAuthenticated}
                disabled={loading || !dataOwner}
                onSend={send}
                onFeatureGate={() => setGateOpen(true)}
              />
            </div>
          </>
        )}
      </main>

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
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5"
          >
            Login
          </button>
        </div>
      </Modal>
    </div>
  );
}