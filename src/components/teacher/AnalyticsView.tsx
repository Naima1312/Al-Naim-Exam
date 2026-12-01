import React, { useState } from 'react';
import { ExamAttempt, Exam, Question } from '../../types';
import { Award, BarChart3, CheckCircle2, Sparkles, Download, Loader2, FileSpreadsheet, Users, TrendingUp } from 'lucide-react';

interface AnalyticsViewProps {
  attempts: ExamAttempt[];
  exams: Exam[];
  questions: Question[];
  onUpdateAttemptGrade: (updatedAttempt: ExamAttempt) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  attempts,
  exams,
  questions,
  onUpdateAttemptGrade,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [gradingAttemptId, setGradingAttemptId] = useState<string | null>(null);
  const [isGradingAi, setIsGradingAi] = useState(false);
  const [gradingError, setGradingError] = useState('');

  const filteredAttempts = attempts.filter(att => !selectedExamId || att.examId === selectedExamId);
  const currentExam = exams.find(e => e.id === selectedExamId);

  const totalExaminees = filteredAttempts.length;
  const passedCount = filteredAttempts.filter(a => a.passed).length;
  const averageScore = totalExaminees > 0 
    ? Math.round(filteredAttempts.reduce((acc, a) => acc + a.percentage, 0) / totalExaminees) 
    : 0;

  const handleDownloadPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Rekap Hasil Ujian - Al Naim Exam</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
            h1 { text-align: center; color: #1e1b4b; margin-bottom: 5px; }
            h3 { text-align: center; color: #4b5563; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 12px; }
            th { background-color: #f8fafc; color: #1e293b; }
            .badge { padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 10px; }
            .passed { background: #dcfce7; color: #166534; }
            .failed { background: #fee2e2; color: #991b1b; }
          </style>
        </head>
        <body>
          <h1>AL NAIM EXAM - REKAPITULASI HASIL UJIAN</h1>
          <h3>Ujian: ${currentExam?.title || 'Ujian'} | Kategori: ${currentExam?.category || '-'}</h3>
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Peserta</th>
                <th>Email</th>
                <th>Waktu Selesai</th>
                <th>Skor</th>
                <th>Persentase</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAttempts.map((att, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${att.studentName}</b></td>
                  <td>${att.studentEmail}</td>
                  <td>${att.submitTime ? new Date(att.submitTime).toLocaleString() : '-'}</td>
                  <td>${att.score} / ${att.maxScore}</td>
                  <td><b>${att.percentage}%</b></td>
                  <td><span class="badge ${att.passed ? 'passed' : 'failed'}">${att.passed ? 'LULUS' : 'REMEDIAL'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleAiGradeEssay = async (attempt: ExamAttempt) => {
    setGradingAttemptId(attempt.id);
    setIsGradingAi(true);
    setGradingError('');

    try {
      // Find essay questions in this exam
      const examQuestions = questions.filter(q => currentExam?.questionIds.includes(q.id) && q.type === 'essay');
      const essayQ = examQuestions[0];
      const studentAnswer = essayQ ? attempt.answers[essayQ.id] || '' : '';

      if (!essayQ) {
        setGradingError('Tidak ada pertanyaan essay pada ujian ini.');
        setIsGradingAi(false);
        return;
      }

      const res = await fetch('/api/gemini/grade-essay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: essayQ.text,
          modelAnswer: String(essayQ.correctAnswer),
          studentAnswer: studentAnswer,
          maxPoints: essayQ.points,
        }),
      });

      const data = await res.json();
      if (data.success && data.grading) {
        const awarded = data.grading.awardedPoints;
        const feedback = data.grading.feedback;

        // Recalculate score
        const nonEssayScore = Object.entries(attempt.answers).reduce((acc, [qid, ans]) => {
          const q = questions.find(item => item.id === qid);
          if (q && q.type !== 'essay') {
            if (q.type === 'multiple_choice' && ans === q.correctAnswer) return acc + q.points;
            if (q.type === 'true_false' && ans === q.correctAnswer) return acc + q.points;
            if (q.type === 'short_answer' && String(ans).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) return acc + q.points;
          }
          return acc;
        }, 0);

        const newScore = nonEssayScore + awarded;
        const newPercentage = Math.round((newScore / attempt.maxScore) * 100);
        const passed = newPercentage >= (currentExam?.passingScore || 75);

        const updated: ExamAttempt = {
          ...attempt,
          score: newScore,
          percentage: newPercentage,
          passed,
          essayGradingStatus: 'Completed',
          aiFeedback: feedback,
          status: 'Graded',
        };

        onUpdateAttemptGrade(updated);
        setGradingAttemptId(null);
      } else {
        setGradingError(data.error || 'Gagal menilai essay dengan AI.');
      }
    } catch (err: any) {
      setGradingError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setIsGradingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Exam Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Analisis Nilai & Penilaian Otomatis</h2>
          <p className="text-sm text-slate-500">Evaluasi statistik psikometrik ujian, distribusi nilai peserta, dan penilaian essay dengan AI.</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleDownloadPdf}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Cetak Rekap PDF</span>
          </button>
          <select
            value={selectedExamId}
            onChange={e => setSelectedExamId(e.target.value)}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {exams.map(ex => (
              <option key={ex.id} value={ex.id}>Ujian: {ex.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Rata-rata Nilai</p>
            <h3 className="text-2xl font-bold text-indigo-600 mt-1">{averageScore}%</h3>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tingkat Kelulusan</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {totalExaminees > 0 ? Math.round((passedCount / totalExaminees) * 100) : 0}%
            </h3>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Peserta Lulus / KKM</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{passedCount} / {totalExaminees}</h3>
          </div>
          <div className="bg-purple-50 p-3 rounded-xl text-purple-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">KKM Ujian</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{currentExam?.passingScore || 75} Poin</h3>
          </div>
          <div className="bg-amber-50 p-3 rounded-xl text-amber-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {gradingError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl">
          {gradingError}
        </div>
      )}

      {/* Detailed Student Score Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Rekapitulasi Nilai Peserta Ujian</h3>
            <p className="text-xs text-slate-500">Daftar nilai akhir peserta beserta status kelulusan dan asesmen essay AI.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-100">
                <th className="p-4">Peserta</th>
                <th className="p-4">Waktu Kumpul</th>
                <th className="p-4">Skor / Maks</th>
                <th className="p-4">Persentase</th>
                <th className="p-4">Status</th>
                <th className="p-4">Penilaian Essay AI</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAttempts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Belum ada data nilai peserta untuk ujian ini.
                  </td>
                </tr>
              ) : (
                filteredAttempts.map(att => (
                  <tr key={att.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{att.studentName}</div>
                      <div className="text-xs text-slate-500">{att.studentEmail}</div>
                    </td>
                    <td className="p-4 text-xs text-slate-600">
                      {att.submitTime ? new Date(att.submitTime).toLocaleString() : 'Belum Kumpul'}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">
                      {att.score} / {att.maxScore}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{att.percentage}%</span>
                        <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${att.passed ? 'bg-emerald-500' : 'bg-rose-500'}`}
                            style={{ width: `${Math.min(att.percentage, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg inline-block ${
                        att.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {att.passed ? 'Lulus (Passed)' : 'Remedial (Failed)'}
                      </span>
                    </td>
                    <td className="p-4">
                      {att.aiFeedback ? (
                        <div className="max-w-xs text-xs text-slate-600 bg-purple-50 p-2 rounded-xl border border-purple-100">
                          <span className="font-semibold text-purple-700 block mb-0.5">AI Feedback:</span>
                          <p className="line-clamp-2">{att.aiFeedback}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Belum dinilai AI</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleAiGradeEssay(att)}
                        disabled={isGradingAi && gradingAttemptId === att.id}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-xs font-semibold shadow transition-all"
                      >
                        {isGradingAi && gradingAttemptId === att.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menilai...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Auto-Grade AI</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
