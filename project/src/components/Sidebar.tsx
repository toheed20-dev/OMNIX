import { MessageSquare, Plus, Settings, LogIn, UserPlus, LogOut, PanelLeftClose, Sparkles } from 'lucide-react';
import Logo from '@/components/Logo';
import type { Conversation, User } from '@/types';

interface SidebarProps {
  open: boolean | undefined;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  user: User | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
  onGoToLogin: () => void;
  onGoToSignup: () => void;
  onLogout: () => void;
  isSettingsView: boolean;
}

export default function Sidebar(props: SidebarProps) {
  const { open, onClose, conversations, activeId, user, isSettingsView } = props;
  const isOpen = open ?? false;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`glass fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10
          transition-transform duration-300 ease-out lg:static
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:!translate-x-0 lg:!w-[280px]`}
      >
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          <Logo />
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <PanelLeftClose className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4">
          <button
            onClick={props.onNewChat}
            className="btn-gradient flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </div>

        <div className="mt-6 flex-1 overflow-y-auto px-3">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Chat History
          </p>
          {conversations.length === 0 && (
            <p className="px-2 text-xs text-slate-500">No conversations yet.</p>
          )}
          <ul className="space-y-1">
            {conversations.map((conv) => (
              <li key={conv.id}>
                <div
                  className={`group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    conv.id === activeId && !isSettingsView
                      ? 'bg-gradient-to-r from-violet/20 to-cyan/10 text-white'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                  onClick={() => props.onSelectChat(conv.id)}
                >
                  <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                  <span className="flex-1 truncate">{conv.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onDeleteChat(conv.id);
                    }}
                    className="hidden rounded p-1 text-slate-500 transition-colors hover:text-red-400 group-hover:block"
                    aria-label={`Delete ${conv.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 border-t border-white/10 p-4">
          {user ? (
            <>
              <button
                onClick={props.onOpenSettings}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isSettingsView
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet to-cyan text-xs font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-medium text-white">{user.name}</span>
                  <span className="block truncate text-xs text-slate-500">{user.email}</span>
                </span>
                <Settings className="h-4 w-4 shrink-0 opacity-70" />
              </button>
              <button
                onClick={props.onLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={props.onGoToLogin}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                <LogIn className="h-4 w-4 text-cyan-soft" />
                Login
              </button>
              <button
                onClick={props.onGoToSignup}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                <UserPlus className="h-4 w-4 text-violet-soft" />
                Create Account
              </button>
              <p className="flex items-start gap-2 px-2 pt-1 text-[11px] leading-relaxed text-slate-500">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
                Sign in to unlock voice, image and video features.
              </p>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
