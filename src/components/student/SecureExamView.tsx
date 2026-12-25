import React, { useState, useEffect, useRef } from 'react';
import { Exam, Question, ExamAttempt, ProctorViolation } from '../../types';
import { ShieldCheck, AlertTriangle, Clock, ChevronLeft, ChevronRight, Bookmark, CheckCircle2, Send, Lock } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SecureExamViewProps {
  exam: Exam;
  questions: Question[];
  studentName: string;
  studentId: string;
  studentEmail?: string;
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

  // Request fullscreen on mount (unless practice mode)
  useEffect(() => {
    if (!exam.practiceMode) {
      if (containerRef.current && containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(err => {
          console.warn("Fullscreen request failed or restricted:", err);
        });
      }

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
    }
  }, [exam.practiceMode]);

  // Timer countdown with auto-submit on timeout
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
    if (isSubmitted || exam.practiceMode) return;

    const newViolation: ProctorViolation = {
      id: `v-${Date.now()}-${Math.random()}`,
      studentId,
      studentName,
      examId: exam.id,
      type,
      timestamp: new Date().toISOString(),
      message,
    };

    setViolations(prev => {
      const updatedViolations = [...prev, newViolation];
      if (updatedViolations.length >= 5) {
        alert("PERINGATAN KERAS: Anda telah melakukan 5 kali pelanggaran integritas ujian. Ujian dihentikan otomatis dan nilai dirilis ke papan skor.");
        handleSubmitExam(false, true, updatedViolations);
      } else {
        setWarningMessage(`PERINGATAN KEAMANAN (${updatedViolations.length}/5): ${message}`);
      }
      return updatedViolations;
    });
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

    let score = 0;
    let maxScore = 0;
    let twkScore = 0, twkMax = 0;
    let tiuScore = 0, tiuMax = 0;
    let tkpScore = 0, tkpMax = 0;

    examQuestions.forEach(q => {
      maxScore += q.points;
      const studentAns = answers[q.id];

      if (q.isMatrix || q.type === 'photo_question') {
        if (studentAns !== undefined && studentAns !== '' && studentAns === q.correctAnswer) {
          score += q.points;
        }
      } else if (q.subtest === 'TWK') {
        twkMax += q.points;
        if (studentAns !== undefined && studentAns !== '' && studentAns === q.correctAnswer) {
          twkScore += q.points;
          score += q.points;
        }
      } else if (q.subtest === 'TIU') {
        tiuMax += q.points;
        if (studentAns !== undefined && studentAns !== '' && studentAns === q.correctAnswer) {
          tiuScore += q.points;
          score += q.points;
        }
      } else if (q.subtest === 'TKP') {
        tkpMax += 5;
        if (studentAns !== undefined && studentAns !== '' && q.options) {
          const optIdx = q.options.indexOf(studentAns);
          if (optIdx >= 0) {
            const letter = String.fromCharCode(65 + optIdx) as 'A' | 'B' | 'C' | 'D' | 'E';
            const scoreVal = q.tkpScores?.[letter] ?? (q.optionScores?.[optIdx] ?? 1);
            tkpScore += scoreVal;
            score += scoreVal;
          }
        }
        // Unanswered / empty question gives 0 points for TKP
      } else {
        if (studentAns !== undefined && studentAns !== '' && studentAns === q.correctAnswer) {
          score += q.points;
        }
      }
    });

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    
    const passingGrades = exam.passingGrades || { TWK: 65, TIU: 80, TKP: 166 };
    const twkPassed = twkScore >= passingGrades.TWK;
    const tiuPassed = tiuScore >= passingGrades.TIU;
    const tkpPassed = tkpScore >= passingGrades.TKP;
    const totalPassed = score >= exam.passingScore;
    
    const passed = exam.examMode?.includes('CPNS') ? (twkPassed && tiuPassed && tkpPassed && totalPassed) : (score >= exam.passingScore);

    if (passed && !isTerminated) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }

    const subtestScores = exam.examMode?.includes('CPNS') ? {
      TWK: { score: twkScore, max: twkMax || 150, passed: twkPassed },
      TIU: { score: tiuScore, max: tiuMax || 175, passed: tiuPassed },
      TKP: { score: tkpScore, max: tkpMax || 225, passed: tkpPassed },
    } : undefined;

    const attempt: ExamAttempt = {
      id: `att-${Date.now()}`,
      examId: exam.id,
      examTitle: exam.title,
      studentId,
      studentName,
      studentEmail: studentEmail || '',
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
      subtestScores,
      isPassedCPNS: passed,
    };

    setResultAttempt(attempt);
    onFinishExam(attempt);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isSubmitted && resultAttempt) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center space-y-6">
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center ${
            resultAttempt.passed ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
          }`}>
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900">Ujian Telah Selesai & Diserahkan!</h2>
            <p className="text-sm text-slate-500 mt-1">{exam.title} - {exam.formation || ''}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-200">
            <div>
              <span className="text-xs text-slate-400 block">Total Skor CAT</span>
              <span className="text-3xl font-extrabold text-slate-900">{resultAttempt.score}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Persentase</span>
              <span className="text-3xl font-extrabold text-indigo-600">{resultAttempt.percentage}%</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Status Kelulusan SKD / KKM</span>
              <span className={`text-sm font-bold px-3 py-1 rounded-full inline-block mt-1 ${
                resultAttempt.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {resultAttempt.passed ? 'MEMENUHI SYARAT (LULUS) ✓' : 'TIDAK LULUS ✕'}
              </span>
            </div>
          </div>

          {resultAttempt.subtestScores && (
            <div className="space-y-3 bg-indigo-50/60 p-6 rounded-2xl border border-indigo-100 text-left">
              <h4 className="text-sm font-bold text-indigo-900">Rincian Skor Subtes SKD CAT CPNS:</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-xl border border-indigo-100">
                  <span className="text-xs font-semibold text-slate-500 block">TWK (Wawasan Kebangsaan)</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-slate-900">{resultAttempt.subtestScores.TWK.score}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${resultAttempt.subtestScores.TWK.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {resultAttempt.subtestScores.TWK.passed ? 'Lulus (Min 65)' : 'Tidak Lulus'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-indigo-100">
                  <span className="text-xs font-semibold text-slate-500 block">TIU (Inteligensi Umum)</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-slate-900">{resultAttempt.subtestScores.TIU.score}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${resultAttempt.subtestScores.TIU.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {resultAttempt.subtestScores.TIU.passed ? 'Lulus (Min 80)' : 'Tidak Lulus'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-indigo-100">
                  <span className="text-xs font-semibold text-slate-500 block">TKP (Karakteristik Pribadi)</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-slate-900">{resultAttempt.subtestScores.TKP.score}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${resultAttempt.subtestScores.TKP.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {resultAttempt.subtestScores.TKP.passed ? 'Lulus (Min 166)' : 'Tidak Lulus'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4">
            <button
              onClick={onExit}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-bold shadow-lg transition-all"
            >
              Kembali ke Portal Peserta
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = examQuestions[currentIndex];

  return (
    <div ref={containerRef} className="min-h-screen bg-slate-900 text-slate-100 flex flex-col select-none">
      
      {/* Top Navbar */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">{exam.title}</h1>
            <p className="text-xs text-slate-400">Peserta: {studentName} {exam.formation ? `| Formasi: ${exam.formation}` : ''}</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl border text-sm font-mono font-bold ${
            timeLeft < 300 ? 'bg-rose-950/60 border-rose-800 text-rose-400 animate-pulse' : 'bg-slate-700/60 border-slate-600 text-indigo-300'
          }`}>
            <Clock className="w-4 h-4" />
            <span>Sisa Waktu: {formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={() => {
              if (window.confirm('Yakin ingin mengakhiri ujian dan menyerahkan jawaban?')) {
                handleSubmitExam();
              }
            }}
            className="flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Selesai & Kumpulkan</span>
          </button>
        </div>
      </header>

      {warningMessage && (
        <div className="bg-amber-500 text-slate-950 text-xs px-6 py-2.5 font-bold flex items-center justify-between animate-bounce">
          <span>{warningMessage}</span>
          <button onClick={() => setWarningMessage(null)} className="underline font-bold">Tutup</button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Question Panel */}
        <div className="lg:col-span-3 bg-slate-800/90 border border-slate-700 rounded-3xl p-8 flex flex-col justify-between space-y-6 shadow-xl">
          {currentQuestion ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-lg border border-indigo-500/30">
                    Soal No. {currentIndex + 1} dari {examQuestions.length}
                  </span>
                  {currentQuestion.isMatrix && (
                    <span className="text-xs font-bold bg-purple-500/20 text-purple-300 px-3 py-1 rounded-lg border border-purple-500/30">
                      🧩 Penalaran Matriks ({currentQuestion.matrixSize || '3x3'})
                    </span>
                  )}
                  {currentQuestion.subtest && (
                    <span className="text-xs font-bold bg-purple-500/20 text-purple-300 px-3 py-1 rounded-lg border border-purple-500/30">
                      Subtes: {currentQuestion.subtest}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 font-medium">Bobot: {currentQuestion.points} Poin</span>
                </div>
                <button
                  onClick={() => toggleBookmark(currentQuestion.id)}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    bookmarks[currentQuestion.id]
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-slate-700 border-slate-600 text-slate-400 hover:text-white'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{bookmarks[currentQuestion.id] ? 'Ditandai Ragu-ragu' : 'Tandai Ragu'}</span>
                </button>
              </div>

              <div className="text-lg font-medium text-white leading-relaxed">
                {currentQuestion.text}
              </div>

              {/* Matrix Reasoning Rendering */}
              {currentQuestion.isMatrix && currentQuestion.matrixCells && (
                <div className="space-y-6 pt-2">
                  <div className={`grid gap-3 bg-slate-900 p-6 rounded-3xl border border-slate-700 max-w-md mx-auto ${
                    currentQuestion.matrixSize === '2x2' ? 'grid-cols-2' : 'grid-cols-3'
                  }`}>
                    {currentQuestion.matrixCells.map((cellUrl, ci) => (
                      <div key={ci} className="aspect-square bg-slate-800 rounded-2xl border border-slate-600 flex items-center justify-center p-2 overflow-hidden shadow-inner">
                        {cellUrl === '?' ? (
                          <span className="text-4xl font-extrabold text-purple-400 animate-pulse">?</span>
                        ) : cellUrl ? (
                          <img src={cellUrl} alt={`Matriks ${ci}`} className="w-full h-full object-contain rounded-xl" />
                        ) : (
                          <span className="text-xs text-slate-500">Sel {ci + 1}</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Option Images for Matrix */}
                  {currentQuestion.optionImages && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 block uppercase tracking-wider">Pilih Gambar Opsi Jawaban:</label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D', 'Opsi E'].map((optLabel, oi) => {
                          const imgUrl = currentQuestion.optionImages?.[oi];
                          const isSelected = answers[currentQuestion.id] === optLabel;
                          return (
                            <button
                              key={oi}
                              onClick={() => handleAnswerChange(currentQuestion.id, optLabel)}
                              className={`p-3 rounded-2xl border transition-all flex flex-col items-center space-y-2 ${
                                isSelected
                                  ? 'bg-purple-600/30 border-purple-500 ring-2 ring-purple-400 text-white'
                                  : 'bg-slate-700/50 border-slate-600 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              <span className="text-xs font-bold bg-slate-800 px-3 py-1 rounded-full">{optLabel}</span>
                              {imgUrl ? (
                                <img src={imgUrl} alt={optLabel} className="w-full h-28 object-contain bg-slate-900 rounded-xl p-1" />
                              ) : (
                                <span className="text-xs text-slate-400 h-28 flex items-center justify-center">Gambar {optLabel}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Photo Question (Foto Soal Utuh A-E) Rendering */}
              {currentQuestion.type === 'photo_question' && currentQuestion.photoQuestionUrl && (
                <div className="space-y-6 pt-2">
                  <div className="bg-slate-900 p-6 rounded-3xl border border-slate-700 text-center">
                    <img
                      src={currentQuestion.photoQuestionUrl}
                      alt="Foto Soal"
                      className="max-h-[480px] w-auto mx-auto object-contain rounded-2xl border border-slate-700 shadow-xl cursor-pointer hover:opacity-95 transition-all"
                      onClick={() => window.open(currentQuestion.photoQuestionUrl, '_blank')}
                      title="Klik untuk memperbesar gambar soal di tab baru"
                    />
                    <span className="text-xs text-slate-400 block mt-3">💡 Klik gambar di atas untuk memperbesar (Zoom / Tab Baru).</span>
                  </div>

                  {/* Option Buttons A-E */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-400 block uppercase tracking-wider">Pilih Opsi Jawaban:</label>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      {['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D', 'Opsi E'].map((optLabel, oi) => {
                        const cropUrl = currentQuestion.photoOptionCropUrls?.[oi];
                        const isSelected = answers[currentQuestion.id] === optLabel;
                        return (
                          <button
                            key={oi}
                            onClick={() => handleAnswerChange(currentQuestion.id, optLabel)}
                            className={`p-4 rounded-2xl border transition-all flex flex-col items-center justify-center space-y-2 ${
                              isSelected
                                ? 'bg-indigo-600/30 border-indigo-500 ring-2 ring-indigo-400 text-white font-bold shadow-lg'
                                : 'bg-slate-700/50 border-slate-600 hover:bg-slate-700 text-slate-300'
                            }`}
                          >
                            <span className="text-sm font-extrabold bg-slate-800 px-3 py-1 rounded-full text-indigo-300">
                              {optLabel}
                            </span>
                            {cropUrl ? (
                              <img src={cropUrl} alt={optLabel} className="h-16 w-full object-contain bg-slate-800 rounded-xl border border-slate-600 p-1" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {currentQuestion.type === 'multiple_choice' && currentQuestion.options && !currentQuestion.isMatrix && (
                <div className="space-y-3 pt-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = answers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerChange(currentQuestion.id, opt)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center space-x-3 ${
                          isSelected
                            ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-lg'
                            : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-600 text-slate-300'
                        }`}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-sm font-medium flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'true_false' && (
                <div className="grid grid-cols-2 gap-4 pt-2">
                  {[true, false].map((val, idx) => {
                    const isSelected = answers[currentQuestion.id] === val;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerChange(currentQuestion.id, val)}
                        className={`p-4 rounded-2xl border text-center transition-all font-bold text-sm ${
                          isSelected ? 'bg-indigo-600/30 border-indigo-500 text-white' : 'bg-slate-700/50 border-slate-600 text-slate-300'
                        }`}
                      >
                        {val ? 'Benar (True)' : 'Salah (False)'}
                      </button>
                    );
                  })}
                </div>
              )}

              {(currentQuestion.type === 'short_answer' || currentQuestion.type === 'essay') && !currentQuestion.isMatrix && (
                <div className="pt-2">
                  <textarea
                    rows={4}
                    value={answers[currentQuestion.id] || ''}
                    onChange={e => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Tuliskan jawaban Anda di sini..."
                    className="w-full p-4 bg-slate-900 border border-slate-600 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>
          ) : (
            <div>Soal tidak tersedia.</div>
          )}

          {/* Navigation Footer */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-700">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center space-x-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 rounded-xl text-xs font-bold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <button
              onClick={() => setCurrentIndex(prev => Math.min(examQuestions.length - 1, prev + 1))}
              disabled={currentIndex === examQuestions.length - 1}
              className="flex items-center space-x-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <div className="bg-slate-800/90 border border-slate-700 rounded-3xl p-6 space-y-4 shadow-xl flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Navigasi Nomor Soal</h3>

          <div className="grid grid-cols-5 gap-2 overflow-y-auto max-h-[60vh] p-1">
            {examQuestions.map((q, i) => {
              const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
              const isBookmarked = bookmarks[q.id];
              const isCurrent = currentIndex === i;

              let btnBg = 'bg-slate-700 text-slate-300 border-slate-600';
              if (isAnswered) btnBg = 'bg-emerald-600/30 border-emerald-500 text-emerald-300';
              if (isBookmarked) btnBg = 'bg-amber-500/30 border-amber-500 text-amber-300';
              if (isCurrent) btnBg += ' ring-2 ring-indigo-400';

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(i)}
                  className={`h-10 rounded-xl border text-xs font-bold transition-all flex items-center justify-center ${btnBg}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-700 text-[11px] text-slate-400">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded bg-emerald-600/40 border border-emerald-500" />
              <span>Sudah Dijawab</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-500" />
              <span>Ragu-ragu</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded bg-slate-700 border border-slate-600" />
              <span>Belum Dijawab</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
