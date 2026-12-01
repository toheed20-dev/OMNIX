import { useRef, useState } from 'react';
import { Image as ImageIcon, Mic, Paperclip, Send, Square, Video } from 'lucide-react';
import type { MediaAttachment, Message } from '@/types';

interface ComposerProps {
  isAuthenticated: boolean;
  disabled: boolean;
  onSend: (content: string, media?: MediaAttachment[], voiceNote?: string) => void;
  onFeatureGate: () => void;
}

const ACCEPT = {
  image: 'image/*',
  video: 'video/*',
};

export default function Composer({ isAuthenticated, disabled, onSend, onFeatureGate }: ComposerProps) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  const canSend = !disabled && (text.trim().length > 0 || attachments.length > 0);

  const send = () => {
    if (!canSend) return;
    onSend(text.trim(), attachments.length > 0 ? attachments : undefined);
    setText('');
    setAttachments([]);
  };

  const handleMic = () => {
    if (!isAuthenticated) {
      onFeatureGate();
      return;
    }
    // Frontend-only interaction: toggling state shows how recording would start/stop.
    if (recording) {
      setRecording(false);
      const note = 'Voice note recorded (demo — transcription comes with real AI).';
      onSend('', undefined, note);
    } else {
      setRecording(true);
    }
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const files = e.target.files;
    if (!files) return;
    const added: MediaAttachment[] = Array.from(files).map((file) => ({
      type,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const mediaButtonClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white';

  return (
    <div className="w-full px-3 pb-4 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((att, i) => (
              <span
                key={i}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-navy-800 px-2.5 py-1 text-xs text-slate-300"
              >
                {att.type === 'image' ? <ImageIcon className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                <span className="max-w-[140px] truncate">{att.name}</span>
                <button
                  onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                  className="text-slate-500 transition-colors hover:text-red-400"
                  aria-label={`Remove ${att.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        <div
          className={`glass flex items-end gap-1 rounded-2xl p-2 shadow-glass transition-shadow ${
            recording ? 'ring-2 ring-red-500/60' : 'focus-within:ring-2 focus-within:ring-violet/40'
          }`}
        >
          <button
            onClick={handleMic}
            disabled={disabled}
            className={`${mediaButtonClass} ${recording ? 'animate-pulse bg-red-500/20 text-red-400 hover:bg-red-500/20' : ''}`}
            aria-label={recording ? 'Stop recording' : 'Record voice'}
            title={recording ? 'Stop recording' : 'Voice message'}
          >
            {recording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>
          <button
            onClick={() => (isAuthenticated ? imageInput.current?.click() : onFeatureGate())}
            disabled={disabled}
            className={mediaButtonClass}
            aria-label="Upload image"
            title="Upload image"
          >
            <ImageIcon className="h-5 w-5" />
          </button>
          <button
            onClick={() => (isAuthenticated ? videoInput.current?.click() : onFeatureGate())}
            disabled={disabled}
            className={mediaButtonClass}
            aria-label="Upload video"
            title="Upload video"
          >
            <Video className="h-5 w-5" />
          </button>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder="Message OMNIX…"
            className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 outline-none"
          />

          <button
            onClick={send}
            disabled={!canSend}
            className={`btn-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              canSend ? 'shadow-glow-violet' : ''
            }`}
            aria-label="Send message"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-center text-[11px] text-slate-600">
          {isAuthenticated
            ? 'OMNIX demo — assistant replies are simulated.'
            : 'Chatting as guest — voice, image and video require an account.'}
        </p>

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
