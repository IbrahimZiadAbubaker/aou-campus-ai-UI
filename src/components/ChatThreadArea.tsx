/**
 * AOU AI Campus Assistant — file purpose
 * Shared chat surface: message list, source drawer, escalation action,
 * composer and the persistent disclaimer.
 */

import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage, Lang, SourceRef, UI_COPY } from '../data/aouData';
import { MarkdownMessage } from './MarkdownMessage';
import { CopyButton } from './CopyButton';

interface ChatThreadAreaProps {
  lang: Lang;
  welcomeText: string;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSendMessage: (text: string, attachment?: { name: string; preview: string }) => void;
  onEscalateMessage: (msg: ChatMessage) => void;
  escalatedIds: Record<string, boolean>;
  showDisclaimer?: boolean;
  /** Public portal only: seconds left in the current timed session. */
  sessionRemainingSeconds?: number;
  /** Public portal only: how many fresh sessions are still allowed. */
  restartsRemaining?: number;
  /** Public portal only: starts a fresh session after the timer expires. */
  onNewSession?: () => void;
  /** Hides the introductory assistant text on small screens. */
  hideWelcomeOnMobile?: boolean;
}

/**
 * Shared chat surface used by all agent portals.
 * Renders messages, source evidence, escalation actions and the composer.
 */
export const ChatThreadArea: React.FC<ChatThreadAreaProps> = ({
  lang,
  welcomeText,
  messages,
  isLoading,
  error,
  onSendMessage,
  onEscalateMessage,
  escalatedIds,
  showDisclaimer = true,
  sessionRemainingSeconds,
  restartsRemaining,
  onNewSession,
  hideWelcomeOnMobile = false,
}) => {
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';
  const sessionExpired =
    sessionRemainingSeconds !== undefined && sessionRemainingSeconds <= 0;
  const sessionClock = (seconds: number) => {
    const safe = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  };
  const [input, setInput] = useState('');
  const [activeSource, setActiveSource] = useState<SourceRef | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || sessionExpired) return;
    onSendMessage(trimmed);
    setInput('');
    textareaRef.current?.focus();
  };

  const handleMic = () => {
    type SpeechRecognitionCtor = new () => {
      lang: string;
      interimResults: boolean;
      onresult: (event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError(isRtl ? 'الإدخال الصوتي غير مدعوم في هذا المتصفح.' : 'Voice input is not supported in this browser.');
      setInput((prev) => prev || '');
      textareaRef.current?.focus();
      return;
    }
    setVoiceError(null);
    const rec = new Recognition();
    rec.lang = lang === 'ar' ? 'ar-KW' : 'en-US';
    rec.interimResults = false;
    setIsListening(true);
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => {
      setIsListening(false);
      setVoiceError(isRtl ? 'تعذر تشغيل الميكروفون.' : 'Could not start the microphone.');
    };
    try {
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceError(isRtl ? 'تعذر تشغيل الميكروفون.' : 'Could not start the microphone.');
    }
  };

  return (
    <>
      <div className="flex-1 flex flex-col justify-between">
        <div className="w-full max-w-[760px] mx-auto px-page-mobile md:px-0 py-gutter-md md:py-gutter-xl flex flex-col gap-gutter-lg md:gap-gutter-xl">
          {/* Assistant Welcome Message */}
          <div className={`${hideWelcomeOnMobile ? 'hidden md:flex' : 'flex'} flex-col gap-gutter-md`}>
            <div className="flex items-start gap-gutter-md">
              <span
                className="mt-2 w-2.5 h-2.5 rounded-full bg-light-accent dark:bg-dark-accent flex-shrink-0"
                aria-hidden="true"
              />
              <p className="font-body text-body-md md:text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty">
                {welcomeText}
              </p>
            </div>
          </div>

          {/* Conversation Messages */}
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex flex-col items-end gap-1">
                <div className="max-w-[85%] md:max-w-lg rounded-lg bg-light-surface-secondary dark:bg-dark-surface-secondary px-gutter-lg py-gutter-md">
                  {msg.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="font-body text-body-md md:text-body-lg text-light-on-surface dark:text-dark-on-surface"
                    >
                      {p}
                    </p>
                  ))}
                </div>
                <CopyButton
                  text={msg.paragraphs.join('\n\n')}
                  label={isRtl ? 'نسخ السؤال' : 'Copy question'}
                />
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-gutter-md">
                <span
                  className="mt-2 w-2.5 h-2.5 rounded-full bg-light-accent dark:bg-dark-accent flex-shrink-0"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-gutter-md max-w-2xl min-w-0">
                  <MarkdownMessage
                    content={msg.paragraphs.join('\n\n')}
                    className="font-body text-body-md md:text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty"
                  />

                  {msg.escalated && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-start gap-gutter-sm px-gutter-md py-2 rounded bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm"
                    >
                      <span className="material-symbols-outlined text-[16px]">fact_check</span>
                      <span>{msg.escalationReason || t.escalatedNotice}</span>
                    </div>
                  )}

                  {/* Source Chips + Optional HITL Escalation */}
                  <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                    {msg.sources?.map((src, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => setActiveSource(src)}
                        className="inline-flex items-center gap-gutter-sm min-h-[36px] px-gutter-md py-1.5 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted border border-light-outline dark:border-dark-outline font-label text-label-sm hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                      >
                        <span
                          className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary"
                          aria-hidden="true"
                        >
                          {src.icon || 'description'}
                        </span>
                        <span>{src.label}</span>
                      </button>
                    ))}
                    {!msg.escalated && (
                      <button
                        type="button"
                        disabled={Boolean(escalatedIds[msg.id])}
                        onClick={() => onEscalateMessage(msg)}
                        className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-md py-1.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary font-label text-label-sm transition-colors disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[16px]">flag</span>
                        <span>{escalatedIds[msg.id] ? t.escalatedDone : t.escalateBtn}</span>
                      </button>
                    )}
                    <CopyButton
                      text={msg.paragraphs.join('\n\n')}
                      label={isRtl ? 'نسخ الإجابة' : 'Copy response'}
                    />
                  </div>
                </div>
              </div>
            )
          )}

          {isLoading && (
            <div
              className="flex items-start gap-gutter-md"
              aria-live="polite"
              aria-label={t.thinking}
            >
              <span
                className="mt-2 w-2.5 h-2.5 rounded-full bg-light-accent dark:bg-dark-accent flex-shrink-0 animate-pulse"
                aria-hidden="true"
              />
              <div className="flex items-center gap-gutter-sm pt-0.5">
                <span className="flex items-center gap-1" aria-hidden="true">
                  <span className="typing-dot" />
                  <span className="typing-dot" style={{ animationDelay: '140ms' }} />
                  <span className="typing-dot" style={{ animationDelay: '280ms' }} />
                </span>
                <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {t.thinking}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-error/40 bg-error/10 px-gutter-lg py-gutter-md font-label text-label-sm text-error">
              {error}
            </div>
          )}

          <div
            ref={bottomRef}
            className="scroll-mb-40 md:scroll-mb-32"
            aria-hidden="true"
          />
        </div>

        {/* Sticky Bottom Composer */}
        <footer className="sticky bottom-0 w-full bg-light-surface/85 dark:bg-dark-surface/85 backdrop-blur-xl pt-gutter-sm pb-gutter-md md:pb-gutter-lg border-t border-light-outline/70 dark:border-dark-outline/70">
          <div className="w-full max-w-[760px] mx-auto px-page-mobile md:px-0 flex flex-col gap-gutter-sm">
            {sessionRemainingSeconds !== undefined && (
              <div
                role={sessionExpired ? 'alert' : 'status'}
                className={`self-center inline-flex flex-wrap items-center justify-center gap-gutter-sm px-gutter-md py-1.5 rounded-full border font-label text-label-sm ${
                  sessionExpired
                    ? 'border-error/40 bg-error/10 text-error'
                    : 'border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {sessionExpired ? 'timer_off' : 'timer'}
                </span>
                <span>
                  {sessionExpired
                    ? isRtl
                      ? 'انتهت جلسة المساعد العام.'
                      : 'Public session ended.'
                    : isRtl
                    ? `تنتهي الجلسة بعد ${sessionClock(sessionRemainingSeconds)}`
                    : `Session ends in ${sessionClock(sessionRemainingSeconds)}`}
                </span>
                {restartsRemaining !== undefined && (
                  <span>
                    ·{' '}
                    {isRtl
                      ? `${restartsRemaining} جلسات جديدة متبقية`
                      : `${restartsRemaining} new ${
                          restartsRemaining === 1 ? 'session' : 'sessions'
                        } left`}
                  </span>
                )}
                {sessionExpired && onNewSession && (restartsRemaining ?? 1) > 0 && (
                  <button
                    type="button"
                    onClick={onNewSession}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary underline"
                  >
                    {isRtl ? 'ابدأ جلسة جديدة' : 'Start a new session'}
                  </button>
                )}
              </div>
            )}
            {isListening && (
              <div
                role="status"
                aria-live="polite"
                className="self-center inline-flex items-center gap-gutter-sm px-gutter-md py-1.5 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-sm"
              >
                <span className="relative flex w-2.5 h-2.5">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-light-accent dark:bg-dark-accent opacity-70 animate-ping" />
                  <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-light-accent dark:bg-dark-accent" />
                </span>
                {isRtl ? 'يتم الاستماع… تحدث الآن' : 'Listening… speak now'}
              </div>
            )}
            {voiceError && (
              <p className="text-center font-label text-label-sm text-error" role="alert">
                {voiceError}
              </p>
            )}
            <form
              onSubmit={handleSubmit}
              className="w-full bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-sm md:p-gutter-md flex items-end gap-gutter-xs md:gap-gutter-sm focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors duration-state-change"
            >
              <textarea
                ref={textareaRef}
                id="chat-followup"
                aria-label={t.followUpPlaceholder}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder={
                  sessionExpired
                    ? isRtl
                      ? 'انتهت الجلسة — ابدأ جلسة جديدة'
                      : 'Session ended — start a new session'
                    : t.followUpPlaceholder
                }
                disabled={sessionExpired}
                className="flex-1 min-w-0 resize-none border-0 bg-transparent px-gutter-sm py-2 text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted font-body text-body-md focus:ring-0 focus:outline-none disabled:opacity-60"
              />

              <div className="flex items-center gap-gutter-xs flex-shrink-0">
                <button
                  type="button"
                  onClick={handleMic}
                  disabled={sessionExpired}
                  aria-label={isListening ? 'Stop microphone' : 'Use microphone'}
                  aria-pressed={isListening}
                  className={`inline-flex items-center justify-center w-11 h-11 rounded transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isListening
                      ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-accent dark:text-dark-accent animate-pulse'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    {isListening && (
                      <span className="absolute inline-flex w-8 h-8 rounded-full bg-light-accent/25 dark:bg-dark-accent/25 animate-ping" />
                    )}
                    <span className="relative material-symbols-outlined text-[20px]">
                      {isListening ? 'graphic_eq' : 'mic'}
                    </span>
                  </span>
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !input.trim() || sessionExpired}
                  aria-label="Send message"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-accent dark:bg-dark-accent text-light-on-accent dark:text-dark-on-accent transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
                >
                  <span className="material-symbols-outlined text-[20px]">arrow_upward</span>
                </button>
              </div>
            </form>

            {showDisclaimer && (
              <p className="text-center font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t.disclaimer}
              </p>
            )}
          </div>
        </footer>
      </div>

      {/* Source Grounding Drawer / Modal */}
      {activeSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 dark:bg-dark-surface/70 p-page-mobile"
          onClick={() => setActiveSource(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="source-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline p-gutter-xl flex flex-col gap-gutter-md shadow-sm"
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
                  {activeSource.icon || 'description'}
                </span>
                <h2
                  id="source-modal-title"
                  className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface"
                >
                  {activeSource.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                aria-label={t.close}
                className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {activeSource.excerpt}
            </p>
            <div className="flex justify-end pt-gutter-xs">
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                className="min-h-[40px] px-gutter-lg rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
