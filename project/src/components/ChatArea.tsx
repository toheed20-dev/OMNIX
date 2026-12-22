import { useState, useEffect, useRef } from 'react';
import { Bot, Check, Copy, User } from 'lucide-react';
import Markdown from '@/components/Markdown';
import type { Message } from '@/types';

function MediaGrid({
  media,
  onOpen,
}: {
  media: NonNullable<Message['media']>;
  onOpen: (url: string) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {media.map((item, i) =>
        item.type === 'image' ? (
          <button
            key={i}
            onClick={() => onOpen(item.url)}
            className="block"
          >
            <img
              src={item.url}
              alt={item.name}
              className="h-28 w-28 rounded-lg border border-white/10 object-cover transition-transform hover:scale-[1.03]"
            />
          </button>
        ) : (
          <video
            key={i}
            src={item.url}
            controls
            className="h-40 w-56 rounded-lg border border-white/10 bg-black object-contain"
          />
        )
      )}
    </div>
  );
}

function ImageLightbox({
  url,
  onClose,
}: {
  url: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fade-in"
      onClick={onClose}
    >
      <img
        src={url}
        alt="Attachment preview"
        className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-glass"
      />
    </div>
  );
}

/* ---------------- TYPING INDICATOR ---------------- */

function TypingDots() {
  return (
    <div
      className="flex items-center gap-1.5 px-1 py-2"
      aria-label="OMNIX is thinking"
      role="status"
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-2 w-2 animate-bounce rounded-full bg-gradient-to-r from-violet to-cyan"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

/* ---------------- MESSAGE BUBBLE ---------------- */

function MessageBubble({
  message,
}: {
  message: Message;
}) {
  const [copied, setCopied] = useState(false);

  const [lightbox, setLightbox] =
    useState<string | null>(null);

  const copyTimer = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const isUser = message.role === 'user';

  useEffect(() => {
    return () => {
      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        message.content
      );

      setCopied(true);

      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }

      copyTimer.current = setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch {
      /* Clipboard unavailable */
    }
  };

  return (
    <div
      className={`flex w-full gap-3 animate-fade-up ${
        isUser ? 'flex-row-reverse' : ''
      }`}
    >
      {/* Avatar */}

      <div
        className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? 'border border-white/10 bg-navy-700'
            : 'bg-gradient-to-br from-violet to-cyan shadow-glow-violet'
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4 text-slate-300" />
        ) : (
          <Bot className="h-4 w-4 text-white" />
        )}
      </div>

      {/* Message content */}

      <div
        className={`group min-w-0 max-w-[85%] sm:max-w-[75%] ${
          isUser ? 'items-end' : ''
        }`}
      >
        <p
          className={`mb-1 text-[11px] font-medium ${
            isUser
              ? 'text-right text-slate-500'
              : 'text-slate-500'
          }`}
        >
          {isUser ? 'You' : 'OMNIX'}
        </p>

        <div
          className={`break-words rounded-2xl px-4 py-3 ${
            isUser
              ? 'rounded-tr-sm bg-gradient-to-r from-violet/90 to-violet text-white'
              : 'glass rounded-tl-sm text-slate-200'
          }`}
        >
          {/* Image and video attachments */}

          {message.media &&
            message.media.length > 0 && (
              <MediaGrid
                media={message.media}
                onOpen={setLightbox}
              />
            )}

          {/* Voice attachment */}

          {message.voiceNote && (
            <div className="mb-1 flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2 text-xs text-white/80">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path
                  d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"
                  strokeLinecap="round"
                />
              </svg>

              {message.voiceNote}
            </div>
          )}

          {/* Markdown supports live updates */}

          {message.content && (
            <Markdown content={message.content} />
          )}
        </div>

        {/* Copy response */}

        {!isUser && message.content && (
          <button
            onClick={copy}
            className="mt-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-slate-500 opacity-0 transition-opacity hover:text-white focus:opacity-100 group-hover:opacity-100"
          >
            {copied ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}

            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {/* Image preview */}

      {lightbox && (
        <ImageLightbox
          url={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}

/* ---------------- MAIN CHAT AREA ---------------- */

export default function ChatArea({
  messages,
  loading,
}: {
  messages: Message[];
  loading: boolean;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const autoScrollRef = useRef(true);

  const previousUserId = useRef('');

  const lastMessage = messages[messages.length - 1];

  const lastUserMessage = [...messages]
    .reverse()
    .find((message) => message.role === 'user');

  const showTypingDots =
    loading && lastMessage?.role !== 'assistant';

  /* ---------------- AUTO SCROLL ---------------- */

  useEffect(() => {
    const userId = lastUserMessage?.id ?? '';

    if (userId !== previousUserId.current) {
      previousUserId.current = userId;
      autoScrollRef.current = true;
    }

    if (!autoScrollRef.current) return;

    const frame = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({
        behavior: 'instant',
        block: 'end',
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [messages, loading, lastUserMessage?.id]);

  /* ---------------- SCROLL DETECTION ---------------- */

  useEffect(() => {
    const bottom = bottomRef.current;

    const scrollContainer = bottom?.parentElement?.parentElement;

    if (!scrollContainer) return;

    const handleScroll = () => {
      const distanceFromBottom =
        scrollContainer.scrollHeight -
        scrollContainer.scrollTop -
        scrollContainer.clientHeight;

      autoScrollRef.current =
        distanceFromBottom < 100;
    };

    scrollContainer.addEventListener(
      'scroll',
      handleScroll,
      { passive: true }
    );

    return () => {
      scrollContainer.removeEventListener(
        'scroll',
        handleScroll
      );
    };
  }, [messages.length === 0 && !loading]);

  /* ---------------- WELCOME SCREEN ---------------- */

  if (messages.length === 0 && !loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center animate-fade-up">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet to-cyan shadow-glow-violet">
          <svg
            viewBox="0 0 24 24"
            className="h-9 w-9"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="7"
              stroke="white"
              strokeWidth="2"
            />

            <circle
              cx="12"
              cy="12"
              r="2.5"
              fill="white"
            />

            <path
              d="M12 2v3M12 19v3M2 12h3M19 12h3"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Think Beyond.{' '}
          <span className="bg-gradient-to-r from-violet-soft to-cyan-soft bg-clip-text text-transparent">
            Ask Anything.
          </span>
        </h1>

        <p className="mt-3 text-sm text-slate-400 sm:text-base">
          Your intelligence companion.
        </p>
      </div>
    );
  }

  /* ---------------- CHAT MESSAGES ---------------- */

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
        />
      ))}

      {/* Show dots only before the first response */}

      {showTypingDots && (
        <div className="flex gap-3">
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet to-cyan shadow-glow-violet">
            <Bot className="h-4 w-4 text-white" />
          </div>

          <div>
            <p className="mb-1 text-[11px] font-medium text-slate-500">
              OMNIX
            </p>

            <div className="glass rounded-2xl rounded-tl-sm px-4 py-2">
              <TypingDots />
            </div>
          </div>
        </div>
      )}

      {/* Auto-scroll anchor */}

      <div ref={bottomRef} />
    </div>
  );
}