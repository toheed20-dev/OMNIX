
import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import Logo from '@/components/Logo';
import { supabase } from '@/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthFormProps {
  mode: 'login' | 'signup';
  onSubmit: (name: string, email: string, password: string) => Promise<string | void>;
  onSwitch: () => void;
  onBack: () => void;
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="input-dark pl-10 pr-11"
        autoComplete="current-password"
      />

      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 transition-colors hover:text-slate-200"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
      {message}
    </div>
  );
}

export default function AuthForm({
  mode,
  onSubmit,
  onSwitch,
  onBack,
}: AuthFormProps) {
  const isLogin = mode === 'login';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    setError('');
    setNotice('');

    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (!isLogin && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!isLogin && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setIsSubmitting(true);

      const message = await onSubmit(
        isLogin ? '' : name.trim(),
        email.trim(),
        password
      );

      if (message) {
        setNotice(message);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgot = async () => {
    if (isSubmitting) return;

    setError('');
    setNotice('');

    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter your registered email address first.');
      return;
    }

    try {
      setIsSubmitting(true);

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/`,
        }
      );

      if (error) throw error;

      setNotice(
        'Password reset link sent! Please check your email inbox.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-10">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(600px circle at 15% 20%, rgba(139,92,246,0.14), transparent 55%), radial-gradient(600px circle at 85% 80%, rgba(6,182,212,0.12), transparent 55%)',
        }}
      />

      <div className="relative w-full max-w-md animate-fade-up">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to chat
        </button>

        <div className="glass rounded-2xl p-6 shadow-glass sm:p-8">
          <div className="mb-6 flex justify-center">
            <Logo />
          </div>

          <h1 className="font-display text-center text-2xl font-bold text-white">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h1>

          <p className="mt-1.5 text-center text-sm text-slate-400">
            {isLogin
              ? 'Sign in to unlock voice, image and video.'
              : 'Join OMNIX — your intelligence companion.'}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {!isLogin && (
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="input-dark pl-10"
                  autoComplete="name"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="input-dark pl-10"
                autoComplete="email"
              />
            </div>

            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Password"
            />

            {!isLogin && (
              <PasswordInput
                value={confirm}
                onChange={setConfirm}
                placeholder="Confirm password"
              />
            )}

            {error && <ErrorBanner message={error} />}

            {notice && (
              <div className="rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-2.5 text-sm text-cyan-soft">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gradient w-full rounded-xl py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? 'Please wait...'
                : isLogin
                  ? 'Login'
                  : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-sm">
            {isLogin ? (
              <button
                type="button"
                onClick={handleForgot}
                disabled={isSubmitting}
                className="text-slate-400 transition-colors hover:text-cyan-soft disabled:opacity-50"
              >
                Forgot Password?
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onSwitch}
              disabled={isSubmitting}
              className="text-slate-400 transition-colors hover:text-cyan-soft disabled:opacity-50"
            >
              {isLogin ? (
                <>
                  New here?{' '}
                  <span className="font-medium text-white">
                    Create Account
                  </span>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <span className="font-medium text-white">
                    Login
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
