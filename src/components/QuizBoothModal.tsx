import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Download, RotateCcw, Trophy, X, XCircle } from 'lucide-react';
import { drawQuizQuestions, getVipBadgeTier, QuizQuestion } from '../data/quizBank';
import { toPersianDigits } from '../museum/iranAtmosphere';

interface QuizBoothModalProps {
  onClose: () => void;
  onCorrectAnswer: () => void;
}

const QUESTION_COUNT = 5;

export const QuizBoothModal: React.FC<QuizBoothModalProps> = ({
  onClose,
  onCorrectAnswer,
}) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    drawQuizQuestions(QUESTION_COUNT)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [visitorName, setVisitorName] = useState('');

  const badgeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentQuestion = questions[currentIdx];
  const badgeTier = getVipBadgeTier(score, questions.length);

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionIndex);
    if (optionIndex === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
      onCorrectAnswer();
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
      onCorrectAnswer();
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
    }
  };

  const handleRestart = () => {
    setQuestions(drawQuizQuestions(QUESTION_COUNT));
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  const renderBadgeCanvas = useCallback(() => {
    const canvas = badgeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Deep luxury slate background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#17202a');
    bg.addColorStop(1, '#111827');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial glow behind medallion
    const glow = ctx.createRadialGradient(W / 2, 230, 20, W / 2, 230, 340);
    glow.addColorStop(0, `${badgeTier.accentHex}44`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer double border
    ctx.strokeStyle = badgeTier.accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = `${badgeTier.accentHex}66`;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // Medallion Emblem
    ctx.save();
    ctx.translate(W / 2, 165);
    ctx.fillStyle = `${badgeTier.accentHex}28`;
    ctx.strokeStyle = badgeTier.accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = badgeTier.accentHex;
    ctx.font = '800 34px Vazirmatn, Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIP', 0, 12);
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    ctx.fillStyle = badgeTier.accentHex;
    ctx.font = '800 40px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(badgeTier.title, W / 2, 298);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(badgeTier.subtitle, W / 2, 342);

    // Recipient name ribbon
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = `${badgeTier.accentHex}70`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(160, 384, W - 320, 92, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 36px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(visitorName.trim() || 'شرکت‌کننده برتر نمایشگاه', W / 2, 444);

    // Score & Date footer
    const dateStr = toPersianDigits(
      new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date())
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(
      `امتیاز چالش علمی: ${toPersianDigits(score)} از ${toPersianDigits(questions.length)}`,
      W / 2,
      534
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 19px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(`نمایشگاه سه‌بعدی مجتمع علوم پزشکی شیراز • ${dateStr}`, W / 2, 624);
  }, [badgeTier, questions.length, score, visitorName]);

  useEffect(() => {
    if (finished) {
      renderBadgeCanvas();
    }
  }, [finished, renderBadgeCanvas]);

  const handleDownloadBadge = () => {
    const canvas = badgeCanvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `shiraz-vip-badge-${badgeTier.tier}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-booth-title"
      data-testid="quiz-booth-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-400/25 bg-[#12191d]/96 text-stone-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-900/35 text-emerald-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 id="quiz-booth-title" className="text-base font-extrabold text-stone-50">
                چالش علمی و صدور نشان افتخار VIP
              </h2>
              <p className="text-xs text-slate-400">
                ۵ سوال سریع از ۶ تالار تخصصی • پاسخ درست = انفجار جشنواره‌ای جام هولوگرافیک
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن غرفه چالش علمی"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!finished && currentQuestion ? (
            <div className="space-y-4">
              {/* Progress */}
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>
                  سوال {toPersianDigits(currentIdx + 1)} از {toPersianDigits(questions.length)} ·{' '}
                  <strong className="text-emerald-300">{currentQuestion.hallLabel}</strong>
                </span>
                <span className="font-bold text-amber-300">
                  امتیاز: {toPersianDigits(score)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              {/* Question */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <p className="text-sm font-bold leading-7 text-stone-50 sm:text-base">
                  {currentQuestion.question}
                </p>
              </div>

              {/* Options */}
              <div className="grid grid-cols-1 gap-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isPicked = idx === selectedOption;

                  let styleClass =
                    'border-slate-700/90 bg-slate-800/80 text-slate-100 hover:bg-slate-700/90';
                  if (answered) {
                    if (isCorrect) {
                      styleClass =
                        'border-emerald-400 bg-emerald-900/50 text-emerald-100';
                    } else if (isPicked) {
                      styleClass = 'border-rose-400 bg-rose-900/45 text-rose-100';
                    } else {
                      styleClass = 'border-slate-800 bg-slate-900/60 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectOption(idx)}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-right text-xs font-semibold transition-colors disabled:cursor-default sm:text-sm ${styleClass}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation & Next Button */}
              {selectedOption !== null && (
                <div className="space-y-3 rounded-2xl border border-emerald-400/20 bg-emerald-950/35 p-4">
                  <p className="text-xs leading-6 text-emerald-100 sm:text-sm">
                    {currentQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500 sm:text-sm"
                  >
                    {currentIdx + 1 >= questions.length
                      ? 'مشاهده نتیجه و صدور نشان افتخار VIP'
                      : 'سوال بعدی'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-slate-900/80 p-4">
                <div className="flex items-center gap-3">
                  <Award className="h-8 w-8" style={{ color: badgeTier.accentHex }} />
                  <div>
                    <h3 className="text-base font-extrabold text-white">{badgeTier.title}</h3>
                    <p className="text-xs text-slate-300">
                      امتیاز نهایی شما: {toPersianDigits(score)} از {toPersianDigits(questions.length)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>مسابقه جدید</span>
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  نام شما برای درج روی نشان افتخار VIP
                </label>
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="مثلاً: زهرا احمدی"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-stone-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none sm:text-sm"
                />
              </div>

              <canvas
                ref={badgeCanvasRef}
                width={1080}
                height={700}
                className="h-auto w-full rounded-2xl border border-slate-700 shadow-xl"
              />

              <button
                type="button"
                onClick={handleDownloadBadge}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-md transition-colors hover:bg-emerald-500 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>دانلود نشان افتخار VIP (PNG)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
