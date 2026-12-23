import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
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

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    onPresenterSpeak(room.id, 2.2);
  }, [room.id, onPresenterSpeak]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const nextHistory: ChatTurn[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInputValue('');
    setIsSending(true);

    try {
      const { reply } = await askPresenterAI(room.id, trimmed, messages, projectsDb);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
      onPresenterSpeak(room.id, 2.6);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="presenter-chat-title"
      data-testid="presenter-chat-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-5"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-amber-200/20 bg-[#171412]/96 text-stone-100 shadow-2xl">
        {/* Header (Pure Text Chat — No Voice/Audio) */}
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
                {presenterRole} · گفتگوی متنی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره گفتگو"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-700/80 bg-stone-800/80 text-stone-200 transition-colors hover:bg-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Project Prompts */}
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

        {/* Text-Only Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(inputValue);
          }}
          className="border-t border-stone-800 bg-stone-950/60 p-3.5"
        >
          <div className="flex items-center gap-2">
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
