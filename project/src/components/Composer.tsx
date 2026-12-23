
import { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Mic,
  Send,
  Square,
  Video,
} from 'lucide-react';

import type { MediaAttachment } from '@/types';

interface ComposerProps {
  isAuthenticated: boolean;
  disabled: boolean;
  onSend: (
    content: string,
    media?: MediaAttachment[],
    voiceNote?: string
  ) => void;
  onFeatureGate: () => void;
}

const ACCEPT = {
  image: 'image/*',
  video: 'video/*',
};

export default function Composer({
  isAuthenticated,
  disabled,
  onSend,
  onFeatureGate,
}: ComposerProps) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);

  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend =
    !disabled &&
    (text.trim().length > 0 || attachments.length > 0);

  /* ---------------- SEND MESSAGE ---------------- */

  const send = () => {
    if (!canSend) return;

    onSend(
      text.trim(),
      attachments.length > 0 ? attachments : undefined
    );

    setText('');
    setAttachments([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  /* ---------------- TEXTAREA RESIZE ---------------- */

  const handleTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setText(e.target.value);

    e.target.style.height = 'auto';

    e.target.style.height = `${Math.min(
      e.target.scrollHeight,
      160
    )}px`;
  };

  /* ---------------- MICROPHONE ---------------- */

  const handleMic = () => {
    if (!isAuthenticated) {
      onFeatureGate();
      return;
    }

    if (recording) {
      setRecording(false);

      const note =
        'Voice note recorded (demo — transcription comes with real AI).';

      onSend('', undefined, note);
    } else {
      setRecording(true);
    }
  };

  /* ---------------- FILE UPLOAD ---------------- */

  const handleFiles = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'image' | 'video'
  ) => {
    const files = e.target.files;

    if (!files) return;

    const added: MediaAttachment[] = Array.from(files).map(
      (file) => ({
        type,
        name: file.name,
        url: URL.createObjectURL(file),
      })
    );

    setAttachments((prev) => [...prev, ...added]);

    e.target.value = '';
  };

  /* ---------------- REMOVE ATTACHMENT ---------------- */

  const removeAttachment = (index: number) => {
    setAttachments((prev) => {
      const removed = prev[index];

      if (removed?.url.startsWith('blob:')) {
        URL.revokeObjectURL(removed.url);
      }

      return prev.filter((_, i) => i !== index);
    });
  };

  /* ---------------- BUTTON STYLES ---------------- */

  const mediaButtonClass =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white active:scale-95 sm:h-10 sm:w-10';

  return (
    <div className="w-full shrink-0 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-5 sm:pb-4">
      <div className="mx-auto w-full max-w-3xl">

        {/* ATTACHMENT PREVIEWS */}

        {attachments.length > 0 && (
          <div className="mb-2 flex max-w-full flex-wrap gap-2">
            {attachments.map((att, i) => (
              <span
                key={`${att.name}-${i}`}
                className="flex min-w-0 max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-navy-800 px-2.5 py-1.5 text-xs text-slate-300"
              >
                {att.type === 'image' ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Video className="h-3.5 w-3.5 shrink-0" />
                )}

                <span className="max-w-[120px] truncate sm:max-w-[180px]">
                  {att.name}
                </span>

                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  className="ml-1 shrink-0 text-slate-500 transition-colors hover:text-red-400"
                  aria-label={`Remove ${att.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* COMPOSER */}

        <div
          className={`glass flex w-full min-w-0 items-end gap-0.5 rounded-2xl p-1.5 shadow-glass transition-shadow sm:gap-1 sm:p-2 ${
            recording
              ? 'ring-2 ring-red-500/60'
              : 'focus-within:ring-2 focus-within:ring-violet/40'
          }`}
        >

          {/* MICROPHONE */}

          <button
            type="button"
            onClick={handleMic}
            disabled={disabled}
            className={`${mediaButtonClass} ${
              recording
                ? 'animate-pulse bg-red-500/20 text-red-400 hover:bg-red-500/20'
                : ''
            }`}
            aria-label={
              recording ? 'Stop recording' : 'Record voice'
            }
            title={
              recording ? 'Stop recording' : 'Voice message'
            }
          >
            {recording ? (
              <Square className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <Mic className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
          </button>

          {/* IMAGE UPLOAD */}

          <button
            type="button"
            onClick={() =>
              isAuthenticated
                ? imageInput.current?.click()
                : onFeatureGate()
            }
            disabled={disabled}
            className={mediaButtonClass}
            aria-label="Upload image"
            title="Upload image"
          >
            <ImageIcon className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* VIDEO UPLOAD */}

          <button
            type="button"
            onClick={() =>
              isAuthenticated
                ? videoInput.current?.click()
                : onFeatureGate()
            }
            disabled={disabled}
            className={mediaButtonClass}
            aria-label="Upload video"
            title="Upload video"
          >
            <Video className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* TEXT INPUT */}

          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder="Message OMNIX…"
            disabled={disabled}
            className="max-h-40 min-h-[40px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1.5 py-2.5 text-base leading-relaxed text-slate-200 outline-none placeholder:text-slate-500 sm:px-2 sm:text-sm"
            aria-label="Message OMNIX"
          />

          {/* SEND BUTTON */}

          <button
            type="button"
            onClick={send}
            disabled={!canSend}
            className={`btn-gradient mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
              canSend ? 'shadow-glow-violet' : ''
            }`}
            aria-label="Send message"
          >
            <Send className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        {/* FOOTER TEXT */}

        <p className="mt-1.5 hidden text-center text-[11px] text-slate-600 sm:block">
          {isAuthenticated
            ? 'OMNIX demo — assistant replies are simulated.'
            : 'Chatting as guest — voice, image and video require an account.'}
        </p>

        {/* HIDDEN INPUTS */}

        <input
          ref={imageInput}
          type="file"
          accept={ACCEPT.image}
          multiple
          hidden
          onChange={(e) => handleFiles(e, 'image')}
        />

        <input
          ref={videoInput}
          type="file"
          accept={ACCEPT.video}
          multiple
          hidden
          onChange={(e) => handleFiles(e, 'video')}
        />
      </div>
    </div>
  );
}
