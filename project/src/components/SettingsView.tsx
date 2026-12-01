import { useState } from 'react';
import { Check, Info, LogOut, Pencil, Shield, User as UserIcon } from 'lucide-react';
import type { User } from '@/types';

interface SettingsViewProps {
  user: User;
  onLogout: () => void;
  onUpdateName: (name: string) => void;
}

export default function SettingsView({ user, onLogout, onUpdateName }: SettingsViewProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [saved, setSaved] = useState(false);

  const save = () => {
    const trimmed = name.trim();
    if (trimmed) onUpdateName(trimmed);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-slate-400">Manage your OMNIX account.</p>

      <div className="glass mt-8 rounded-2xl p-6 shadow-glass">
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-cyan-soft" />
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
            Profile
          </h2>
        </div>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet to-cyan font-display text-2xl font-bold text-white shadow-glow-violet">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Display name</label>
              {editing ? (
                <div className="flex gap-2">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-dark flex-1"
                    autoFocus
                  />
                  <button onClick={save} className="btn-gradient rounded-xl px-3" aria-label="Save name">
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-white">{user.name}</p>
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded p-1 text-slate-500 transition-colors hover:text-white"
                    aria-label="Edit display name"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Email</label>
              <p className="truncate text-sm text-slate-300">{user.email}</p>
            </div>

            {saved && <p className="text-xs text-emerald-400">Profile updated.</p>}
          </div>
        </div>
      </div>

      <div className="glass mt-4 rounded-2xl p-6 shadow-glass">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-cyan-soft" />
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
            Account
          </h2>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-xl bg-navy-900/60 p-4 text-xs leading-relaxed text-slate-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          Authentication is currently a frontend demo — accounts are stored locally in this browser
          and no data leaves your device.
        </div>

        <button
          onClick={onLogout}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
}
