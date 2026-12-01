import React, { useState, useEffect, useRef } from 'react';
import { Exam, Question, ExamAttempt, ProctorViolation } from '../../types';
import { ShieldCheck, AlertTriangle, Clock, ChevronLeft, ChevronRight, Bookmark, CheckCircle2, Send, Lock } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SecureExamViewProps {
  exam: Exam;
  questions: Question[];
  studentName: string;
  studentId: string;
  studentEmail: string;
  onFinishExam: (attempt: ExamAttempt) => void;
  onExit: () => void;
}

export const SecureExamView: React.FC<SecureExamViewProps> = ({
  exam,
  questions,
  studentName,
  studentId,
  studentEmail,
  onFinishExam,
  onExit,
}) => {
  const examQuestions = questions.filter(q => exam.questionIds.includes(q.id));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(exam.durationMinutes * 60);
  
  // Anti-cheat lockdown state
  const [violations, setViolations] = useState<ProctorViolation[]>([]);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [resultAttempt, setResultAttempt] = useState<ExamAttempt | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Request fullscreen on mount
  useEffect(() => {
    if (containerRef.current && containerRef.current.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(err => {
        console.warn("Fullscreen request failed or restricted:", err);
      });
    }

    // Tab switch & blur detection (Anti-cheat proctoring)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('tab_switch', 'Peserta meninggalkan tab ujian atau meminimalkan browser.');
      }
    };

    const handleWindowBlur = () => {
      recordViolation('blur_focus', 'Jendela ujian kehilangan fokus (focus lost / alt-tab).');
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordViolation('fullscreen_exit', 'Peserta keluar dari mode layar penuh (fullscreen exit).');
      }
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('copy_paste_attempt', 'Terdeteksi percobaan copy/paste atau pintasan keyboard terlarang.');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (isSubmitted) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isSubmitted, answers]);

  const recordViolation = (type: ProctorViolation['type'], message: string) => {
    if (isSubmitted) return;

    const newViolation: ProctorViolation = {
      id: `v-${Date.now()}-${Math.random()}`,
      studentId,
      studentName,
      examId: exam.id,
      type,
      timestamp: new Date().toISOString(),
      message,
    };

    const updatedViolations = [...violations, newViolation];
    setViolations(updatedViolations);

    if (updatedViolations.length >= 5) {
      alert("PERINGATAN KERAS: Anda telah melakukan 5 kali pelanggaran integritas ujian. Ujian dihentikan otomatis dan nilai dirilis ke papan skor.");
      handleSubmitExam(false, true, updatedViolations);
    } else {
      setWarningMessage(`PERINGATAN KEAMANAN (${updatedViolations.length}/5): ${message}`);
    }
  };

  const handleAnswerChange = (questionId: string, val: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  const toggleBookmark = (questionId: string) => {
    setBookmarks(prev => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmitExam = (isTimeout = false, isTerminated = false, customViolations?: ProctorViolation[]) => {
    if (isSubmitted) return;
    setIsSubmitted(true);

    const activeViolations = customViolations || violations;

    // Calculate score
    let score = 0;
    let maxScore = 0;

    examQuestions.forEach(q => {
      maxScore += q.points;
      const studentAns = answers[q.id];
      if (studentAns !== undefined && studentAns !== '') {
        if (q.type === 'multiple_choice' && studentAns === q.correctAnswer) {
          score += q.points;
        } else if (q.type === 'true_false' && studentAns === q.correctAnswer) {
          score += q.points;
        } else if (q.type === 'short_answer' && String(studentAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
          score += q.points;
        }
        // Essay is graded manually or via AI later
      }
    });

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percentage >= exam.passingScore;

    if (passed && !isTerminated) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }

    const attempt: ExamAttempt = {
      id: `att-${Date.now()}`,
      examId: exam.id,
      examTitle: exam.title,
      studentId,
      studentName,
      studentEmail,
      startTime: new Date(Date.now() - (exam.durationMinutes * 60 - timeLeft) * 1000).toISOString(),
      submitTime: new Date().toISOString(),
      status: isTerminated ? 'Terminated' : 'Submitted',
      answers,
      score,
      maxScore,
      percentage,
      passed,
      violationsCount: activeViolations.length,
      violations: activeViolations,
      essayGradingStatus: 'Pending',
    };

    setResultAttempt(attempt);
    onFinishExam(attempt);
  };

  const currentQ = examQuestions[currentIndex];

  if (isSubmitted && resultAttempt) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center space-y-6">
          <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center ${
            resultAttempt.passed ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
          }`}>
            {resultAttempt.passed ? <CheckCircle2 className="w-10 h-10" /> : <AlertTriangle className="w-10 h-10" />}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900">Ujian Telah Selesai & Dikumpulkan</h2>
            <p className="text-sm text-slate-500">Hasil pengerjaan Anda telah dienkripsi dan dikirim ke sistem server CBT.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto py-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <span className="text-xs text-slate-500 block">Nilai Akhir</span>
              <span className="text-2xl font-bold text-slate-900">{resultAttempt.percentage}%</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <span className="text-xs text-slate-500 block">Status KKM</span>
              <span className={`text-base font-bold ${resultAttempt.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                {resultAttempt.passed ? 'LULUS' : 'REMEDIAL'}
              </span>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <span className="text-xs text-slate-500 block">Pelanggaran</span>
              <span className={`text-base font-bold ${resultAttempt.violationsCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {resultAttempt.violationsCount} Kali
              </span>
            </div>
          </div>

          <div className="pt-4">
            <button
              onClick={onExit}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow transition-all text-sm"
            >
              Kembali ke Portal Ujian
            </button>
          </div>
        </div>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div ref={containerRef} className="fixed inset-0 bg-slate-950 z-50 flex flex-col overflow-hidden text-slate-900 select-none">
      
      {/* Top Header Bar */}
      <div className="bg-slate-900 text-white px-6 py-3.5 flex items-center justify-between border-b border-slate-800 shadow-md">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm sm:text-base">{exam.title}</h1>
            <p className="text-xs text-slate-400">Peserta: {studentName} ({studentEmail}) — Lockdown Secure Mode</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-bold ${
            timeLeft < 300 ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-800 text-emerald-400 border border-slate-700'
          }`}>
            <Clock className="w-4 h-4" />
            <span>Sisa Waktu: {formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={() => {
              if (window.confirm('Apakah Anda yakin ingin mengumpulkan ujian sekarang?')) {
                handleSubmitExam(false);
              }
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
          >
            Kumpulkan Ujian
          </button>
        </div>
      </div>

      {/* Warning Toast Notification */}
      {warningMessage && (
        <div className="bg-rose-600 text-white px-4 py-3 flex items-center justify-between shadow-lg z-50 animate-bounce">
          <div className="flex items-center space-x-2 text-sm font-bold">
            <AlertTriangle className="w-5 h-5" />
            <span>{warningMessage}</span>
          </div>
          <button
            onClick={() => setWarningMessage(null)}
            className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg font-semibold transition-colors"
          >
            Tutup Peringatan
          </button>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-100">
        
        {/* Question Area */}
        <div className="flex-1 p-6 md:p-10 overflow-y-auto flex flex-col justify-between">
          {currentQ ? (
            <div className="max-w-3xl mx-auto w-full space-y-6">
              
              {/* Question Meta */}
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-xl">
                    Soal No. {currentIndex + 1} dari {examQuestions.length}
                  </span>
                  <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-xl">
                    {currentQ.points} Poin
                  </span>
                </div>
                <button
                  onClick={() => toggleBookmark(currentQ.id)}
                  className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                    bookmarks[currentQ.id]
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{bookmarks[currentQ.id] ? 'Ditandai Ragu-ragu' : 'Tandai Ragu'}</span>
                </button>
              </div>

              {/* Question Text */}
              <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6">
                <p className="text-slate-900 font-medium text-base md:text-lg leading-relaxed">{currentQ.text}</p>

                {/* Options / Input */}
                {currentQ.type === 'multiple_choice' && currentQ.options && (
                  <div className="space-y-3 pt-2">
                    {currentQ.options.map((opt, idx) => {
                      const isSelected = answers[currentQ.id] === opt;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleAnswerChange(currentQ.id, opt)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center space-x-4 ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm font-medium">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentQ.type === 'true_false' && (
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    {[true, false].map((val, idx) => {
                      const isSelected = answers[currentQ.id] === val;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleAnswerChange(currentQ.id, val)}
                          className={`p-4 rounded-2xl border text-center font-bold text-sm transition-all ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {val ? 'Benar (True)' : 'Salah (False)'}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(currentQ.type === 'short_answer' || currentQ.type === 'essay') && (
                  <div className="pt-2">
                    <textarea
                      rows={currentQ.type === 'essay' ? 6 : 2}
                      value={answers[currentQ.id] || ''}
                      onChange={e => handleAnswerChange(currentQ.id, e.target.value)}
                      placeholder="Tuliskan jawaban Anda di sini..."
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="flex items-center space-x-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>

                <button
                  onClick={() => setCurrentIndex(prev => Math.min(examQuestions.length - 1, prev + 1))}
                  disabled={currentIndex === examQuestions.length - 1}
                  className="flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition-all disabled:opacity-50"
                >
                  <span>Selanjutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          ) : null}
        </div>

        {/* Right Sidebar: Question Palette */}
        <div className="w-full md:w-80 bg-white border-l border-slate-200 p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">Daftar Soal</h3>
              <p className="text-xs text-slate-500">Klik nomor untuk berpindah soal cepat.</p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {examQuestions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
                const isBookmarked = bookmarks[q.id];
                const isCurrent = currentIndex === idx;

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all relative ${
                      isCurrent
                        ? 'ring-2 ring-indigo-600 ring-offset-2'
                        : ''
                    } ${
                      isAnswered
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                    {isBookmarked && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full border-2 border-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-100 text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 bg-emerald-500 rounded-md" />
                <span className="text-slate-600">Sudah dijawab</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 bg-slate-100 border border-slate-300 rounded-md" />
                <span className="text-slate-600">Belum dijawab</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 bg-amber-400 rounded-full" />
                <span className="text-slate-600">Ditandai ragu-ragu</span>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center space-x-1.5 font-bold text-indigo-900">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Lockdown Aktif</span>
            </div>
            <p className="text-indigo-700 leading-relaxed">
              Pelanggaran tab switch atau keluar fullscreen akan tercatat otomatis oleh sistem proktor.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};
