import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/* Minimal, safe Markdown renderer: no dangerouslySetInnerHTML, no HTML passthrough. */

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      nodes.push(<strong key={key++} className="font-semibold text-white">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`')) {
      nodes.push(<code key={key++} className="md-code">{token.slice(1, -1)}</code>);
    } else {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#080C18]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
          {lang || 'code'}
        </span>
        <button
          onClick={copy}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-xs leading-relaxed">
        <code className="font-mono text-cyan-soft">{code}</code>
      </pre>
    </div>
  );
}

interface Block {
  type: 'code' | 'text';
  content: string;
  lang?: string;
}

function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  const parts = md.split(/```/);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      const nl = part.indexOf('\n');
      const lang = nl > -1 ? part.slice(0, nl).trim() : '';
      const code = nl > -1 ? part.slice(nl + 1) : part;
      blocks.push({ type: 'code', content: code.replace(/\n$/, ''), lang: lang || undefined });
    } else if (part.trim()) {
      blocks.push({ type: 'text', content: part });
    }
  });
  return blocks;
}

function TextBlock({ content }: { content: string }) {
  const lines = content.split('\n');

  return (
    <>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1.5" />;

        const heading = /^(#{1,4})\s+(.*)/.exec(trimmed);
        if (heading) {
          return (
            <p key={i} className="md-h text-base text-white">
              {renderInline(heading[2])}
            </p>
          );
        }

        if (trimmed.startsWith('> ')) {
          return (
            <p key={i} className="md-quote">
              {renderInline(trimmed.slice(2))}
            </p>
          );
        }

        const bullet = /^[-*]\s+(.*)/.exec(trimmed);
        if (bullet) {
          return (
            <div key={i} className="md-li">
              <span className="md-bullet">•</span>
              <span>{renderInline(bullet[1])}</span>
            </div>
          );
        }

        return (
          <p key={i} className="md-p">
            {renderInline(trimmed)}
          </p>
        );
      })}
    </>
  );
}

export default function Markdown({ content }: { content: string }) {
  return (
    <div className="md-body">
      {parseBlocks(content).map((block, i) =>
        block.type === 'code' ? (
          <CodeBlock key={i} code={block.content} lang={block.lang} />
        ) : (
          <TextBlock key={i} content={block.content} />
        ),
      )}
    </div>
  );
}
