# Project memory

## Product intent & audience

- **OMNIX**: premium, futuristic AI chatbot frontend (not a backend or paid-API integration).
- Built to be production-quality but intentionally frontend-only with mock auth and mock assistant replies; designed for future backend swap-in.
- Audience: end users wanting a polished AI chat experience; guests can try text chat, authenticated users unlock voice/image/video (frontend placeholders only).

## Brand personality & voice

- Modern AI startup aesthetic: premium, elegant, minimal, futuristic. Not cluttered or over-animated.
- Welcome messaging is aspirational and concise: heading "Think Beyond. Ask Anything.", subtitle "Your intelligence companion."
- Assistant responses are clearly labelled as mock (e.g., "OMNIX (mock)") — no pretense of real AI/transcription.

## Visual design & UX direction

- Dark theme palette: Midnight Navy `#0B1020`, Electric Violet `#8B5CF6`, Cyber Cyan `#06B6D4`, White/Slate text. Violet→cyan gradients for accents.
- Subtle gradients, smooth transitions, minimal glass effects, ambient glows.
- Typography: Space Grotesk (display) + Inter (body).
- Layout: collapsible sidebar (overlay on mobile, persistent on desktop), main chat area, bottom composer.
- Mobile-first, fully responsive; no horizontal overflow. Adaptive sidebar, responsive message bubbles, composer, images, and code blocks.
- Reusable components, clean structure, `@/` alias for `src/`. Follow global UI constraints in `.bolt/prompt` (Tailwind, lucide-react, no extra UI/icon packages).
- No suggested prompts, example questions, prompt cards, or conversation starters anywhere.
- Composer: text input, send, microphone, image upload, video upload. Guest clicks on mic/image/video open a login modal with message: "Create an OMNIX account to unlock voice, image and video features."
- Authenticated media interactions are frontend-only demos (voice recording UI, image/video preview/attach) — no real processing.

## Decisions, constraints & rationale

- Stack: React + Vite + TypeScript + Tailwind.
- Auth: email/password only, no social login. Mock auth via local state + localStorage. Validate email and matching passwords; show errors/success.
- Chat: multiple conversations supported and persisted locally; New Chat resets active conversation; loading/typing animation; Markdown rendering with copyable code blocks.
- Settings: account info, profile rename, logout.
- Keep implementation simple, clean, reusable, extensible; avoid unnecessary dependencies and complex architecture.
- Build verified via type-check + production build; not yet browser-tested.

## Open questions & assumptions

- Assume localStorage persistence acceptable for accounts/conversations until backend exists.
- Assume mock assistant reply format/content is acceptable as placeholder.
- Future backend integration details (auth API, chat API, media upload/transcription) not yet specified.
- Accessibility expectations beyond standard responsive/keyboard-friendly forms not explicitly defined.