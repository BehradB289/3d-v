import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { MUSEUM_DATA } from '../museum/constants';
import {
  askPresenterAI,
  ChatTurn,
  ExhibitionProjectsDatabase,
} from '../services/presenterAI';

interface PresenterChatModalProps {
  roomId: string;
  projectsDb: ExhibitionProjectsDatabase;
  onClose: () => void;
  onPresenterSpeak: (roomId: string, durationSec: number) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const PresenterChatModal: React.FC<PresenterChatModalProps> = ({
  roomId,
  projectsDb,
  onClose,
  onPresenterSpeak,
}) => {
  const room = MUSEUM_DATA.rooms.find((r) => r.id === roomId) ?? MUSEUM_DATA.rooms[0];
  const hallData = projectsDb.halls[room.id];
  const presenterName = hallData?.presenterName || room.presenterName;
  const presenterRole = hallData?.presenterRole || `مجری تخصصی ${room.title}`;
  const projects = hallData?.projects ?? [];

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text:
        hallData?.greeting ||
        `سلام و خوش آمدید به ${room.title}! من ${presenterName} هستم. درباره هر کدام از پروژه‌های این تالار سوالی دارید بپرسید.`,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    onPresenterSpeak(room.id, 2.8);
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [room.id, onPresenterSpeak]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const speakPersianReply = (text: string) => {
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const estDuration = Math.min(12, Math.max(2.2, wordCount * 0.36));
    onPresenterSpeak(room.id, estDuration);

    if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fa-IR';
      utter.rate = 0.96;
      const voices = window.speechSynthesis.getVoices();
      const faVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fa'));
      if (faVoice) utter.voice = faVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis unavailable in headless or restricted browser
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const nextHistory: ChatTurn[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInputValue('');
    setVoiceError(null);
    setIsSending(true);

    try {
      const { reply } = await askPresenterAI(room.id, trimmed, messages, projectsDb);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
      speakPersianReply(reply);
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('ورودی صوتی فارسی در این مرورگر پشتیبانی نمی‌شود.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'fa-IR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          void sendMessage(transcript);
        }
      };
      rec.onerror = () => {
        setVoiceError('صدایی دریافت نشد یا دسترسی میکروفون مجاز نیست.');
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setVoiceError(null);
      setIsListening(true);
      rec.start();
    } catch {
      setVoiceError('امکان فعال‌سازی میکروفون وجود ندارد.');
      setIsListening(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="presenter-chat-title"
      data-testid="presenter-chat-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-5"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-amber-200/20 bg-[#171412]/96 text-stone-100 shadow-2xl">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b border-stone-800 px-5 py-4"
          style={{
            background: `linear-gradient(120deg, ${room.accentHex}22 0%, rgba(23,20,18,0.96) 72%)`,
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-white shadow-inner"
              style={{
                backgroundColor: `${room.accentHex}28`,
                borderColor: `${room.accentHex}66`,
              }}
            >
              <Sparkles className="h-5 w-5" style={{ color: room.accentHex }} />
            </div>
            <div className="min-w-0">
              <h2 id="presenter-chat-title" className="truncate text-base font-extrabold text-stone-50">
                {presenterName}
              </h2>
              <p className="truncate text-xs text-stone-300">
                {presenterRole} · {room.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !voiceOutputEnabled;
                setVoiceOutputEnabled(next);
                if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
              }}
              aria-label={voiceOutputEnabled ? 'قطع پخش صدا' : 'فعال کردن پخش صدا'}
              title={voiceOutputEnabled ? 'پخش صوتی پاسخ روشن است' : 'پخش صوتی پاسخ خاموش است'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-700/80 bg-stone-800/80 text-stone-200 transition-colors hover:bg-stone-700"
            >
              {voiceOutputEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4 text-stone-400" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره گفتگو"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-700/80 bg-stone-800/80 text-stone-200 transition-colors hover:bg-stone-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Project Prompts (Scrollable for large halls like Science & Research) */}
        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto border-b border-stone-800/90 bg-stone-950/40 px-4 py-2.5">
          <button
            type="button"
            onClick={() => void sendMessage('لیست همه پروژه‌های این تالار را معرفی کن')}
            className="cursor-pointer rounded-lg border border-amber-400/30 bg-amber-900/25 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-800/40"
          >
            معرفی همه پروژه‌ها
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => void sendMessage(`درباره پروژه ${p.title} توضیح بده`)}
              className="cursor-pointer rounded-lg border border-stone-700/80 bg-stone-800/75 px-2.5 py-1 text-[11px] font-medium text-stone-200 transition-colors hover:bg-stone-700"
            >
              {p.title}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-xs leading-6 sm:text-sm ${
                    isUser
                      ? 'rounded-tr-sm bg-amber-700 text-amber-50'
                      : 'rounded-tl-sm border border-stone-700/70 bg-stone-800/90 text-stone-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}
          {isSending && (
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tl-sm border border-stone-700/70 bg-stone-800/90 px-4 py-2.5 text-xs text-stone-400">
                {presenterName} در حال پاسخ‌گویی است...
              </div>
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(inputValue);
          }}
          className="border-t border-stone-800 bg-stone-950/60 p-3.5"
        >
          {voiceError && (
            <p className="mb-2 text-[11px] text-rose-300">{voiceError}</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={!speechSupported}
              aria-label={isListening ? 'توقف ضبط صدا' : 'پرسش صوتی فارسی'}
              title={
                speechSupported
                  ? 'پرسش صوتی به زبان فارسی'
                  : 'ورودی صوتی در این مرورگر در دسترس نیست'
              }
              className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                isListening
                  ? 'border-rose-400 bg-rose-600 text-white'
                  : 'border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`سوال خود را از ${presenterName} بپرسید...`}
              className="h-10 flex-1 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs text-stone-100 placeholder-stone-400 focus:border-amber-500 focus:outline-none sm:text-sm"
            />

            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-700 px-4 text-xs font-bold text-amber-50 transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Send className="h-4 w-4" />
              <span>ارسال</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
