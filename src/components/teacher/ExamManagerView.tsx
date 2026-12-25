import React, { useState } from 'react';
import { Exam, Question, ExamModeType } from '../../types';
import { Plus, Clock, Award, Shield, CheckCircle2, FileText, Trash2, Edit3, Share2, Play, Pause, Copy, Send, Check } from 'lucide-react';

interface ExamManagerViewProps {
  exams: Exam[];
  questions: Question[];
  onSaveExam: (exam: Exam) => void;
  onDeleteExam: (id: string) => void;
  onToggleExamControl: (examId: string, newStatus: 'Waiting for Proctor' | 'Active' | 'Closed') => void;
}

export const ExamManagerView: React.FC<ExamManagerViewProps> = ({
  exams,
  questions,
  onSaveExam,
  onDeleteExam,
  onToggleExamControl,
}) => {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Partial<Exam> | null>(null);

  // Share Link Modal
  const [shareModalExam, setShareModalExam] = useState<Exam | null>(null);
  const [copied, setCopied] = useState(false);
  const [broadcastStatus, setBroadcastStatus] = useState('');

  const handleOpenNew = () => {
    setEditingExam({
      id: `exam-${Date.now()}`,
      title: '',
      description: '',
      category: 'Simulasi CPNS - SKD',
      durationMinutes: 100,
      passingScore: 311,
      startDate: new Date().toISOString().slice(0, 16),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      shuffleQuestions: true,
      shuffleOptions: true,
      securityLevel: 'Maximum (Lockdown)',
      questionIds: questions.map(q => q.id),
      status: 'Published',
      examControlStatus: 'Waiting for Proctor',
      examCode: 'CPNS',
      examMode: 'Simulasi CPNS - SKD',
      formation: 'Analis Kebijakan Ahli Pertama',
      passingGrades: { TWK: 65, TIU: 80, TKP: 166 },
      practiceMode: false,
    });
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (exam: Exam) => {
    setEditingExam({ ...exam });
    setIsEditorOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam || !editingExam.title) return;

    onSaveExam({
      id: editingExam.id || `exam-${Date.now()}`,
      title: editingExam.title,
      description: editingExam.description || '',
      category: editingExam.category || 'Simulasi CPNS',
      durationMinutes: Number(editingExam.durationMinutes) || 100,
      passingScore: Number(editingExam.passingScore) || 311,
      startDate: editingExam.startDate || new Date().toISOString(),
      endDate: editingExam.endDate || new Date().toISOString(),
      shuffleQuestions: Boolean(editingExam.shuffleQuestions),
      shuffleOptions: Boolean(editingExam.shuffleOptions),
      securityLevel: (editingExam.securityLevel as any) || 'Maximum (Lockdown)',
      questionIds: editingExam.questionIds || [],
      status: (editingExam.status as any) || 'Published',
      examControlStatus: (editingExam.examControlStatus as any) || 'Waiting for Proctor',
      examCode: editingExam.examCode || 'CPNS',
      examMode: (editingExam.examMode as ExamModeType) || 'Ujian Sekolah',
      formation: editingExam.formation || 'Umum',
      passingGrades: editingExam.passingGrades || { TWK: 65, TIU: 80, TKP: 166 },
      practiceMode: Boolean(editingExam.practiceMode),
    });

    setIsEditorOpen(false);
    setEditingExam(null);
  };

  const handleCopyLink = (examId: string) => {
    const link = `${window.location.origin}/?exam=${examId}&autostart=1`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleBroadcastEmail = (examTitle: string) => {
    setBroadcastStatus(`Link ujian "${examTitle}" berhasil dikirim ke seluruh peserta!`);
    setTimeout(() => setBroadcastStatus(''), 4000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Ujian & Kontrol Proktor (CAT CPNS & Sekolah)</h2>
          <p className="text-sm text-slate-500">Kelola sesi ujian SKD/SKB CAT, kontrol gerbang proktor, dan pantau peserta.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Paket Ujian CPNS / Sekolah</span>
        </button>
      </div>

      {broadcastStatus && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{broadcastStatus}</span>
        </div>
      )}

      {/* Exam List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {exams.map(exam => {
          const examQuestions = questions.filter(q => exam.questionIds.includes(q.id));
          const totalPoints = examQuestions.reduce((acc, q) => acc + q.points, 0);
          const isStarted = exam.examControlStatus === 'Active';

          return (
            <div key={exam.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:border-slate-200 transition-all flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-lg">
                        {exam.examMode || 'Ujian Sekolah'}
                      </span>
                      {exam.formation && (
                        <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg">
                          {exam.formation}
                        </span>
                      )}
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        exam.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {exam.status === 'Published' ? 'Dipublikasikan' : 'Draft'}
                      </span>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center space-x-1 ${
                        isStarted ? 'bg-indigo-600 text-white animate-pulse' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isStarted ? <Play className="w-3 h-3 fill-current mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                        <span>{isStarted ? 'Ujian Dibuka (Active)' : 'Ujian Ditutup (Waiting)'}</span>
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{exam.title}</h3>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setShareModalExam(exam)}
                      title="Kirim Link Ujian"
                      className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors border border-slate-200"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleOpenEdit(exam)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-slate-200"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteExam(exam.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600">{exam.description || 'Tidak ada deskripsi ujian.'}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 block">Durasi</span>
                    <strong className="text-slate-800">{exam.durationMinutes} Menit</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Soal</span>
                    <strong className="text-slate-800">{exam.questionIds.length} Soal</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Passing Grade</span>
                    <strong className="text-slate-800">{exam.passingScore} Poin</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Token / Kode</span>
                    <strong className="text-indigo-600 font-mono">{exam.examCode}</strong>
                  </div>
                </div>
              </div>

              {/* Proctor Control Toggle */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Kontrol Gerbang Proktor:</span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onToggleExamControl(exam.id, isStarted ? 'Waiting for Proctor' : 'Active')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold shadow transition-all flex items-center space-x-1.5 ${
                      isStarted 
                        ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {isStarted ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Tutup Gerbang Ujian</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Buka Gerbang Ujian (Start)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Share Modal */}
      {shareModalExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Kirim Link Ujian Peserta</h3>
            <p className="text-xs text-slate-500">Salin tautan di bawah ini atau kirimkan notifikasi simulasi ke peserta.</p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs font-mono text-indigo-600 break-all">
              {window.location.origin}/?exam={shareModalExam.id}&autostart=1
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShareModalExam(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Tutup
              </button>
              <button
                onClick={() => handleCopyLink(shareModalExam.id)}
                className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Berhasil Disalin!' : 'Salin Link'}</span>
              </button>
              <button
                onClick={() => { handleBroadcastEmail(shareModalExam.title); setShareModalExam(null); }}
                className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold"
              >
                <Send className="w-4 h-4" />
                <span>Kirim Email / Broadcast</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Create Exam Modal */}
      {isEditorOpen && editingExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              {exams.some(e => e.id === editingExam.id) ? 'Edit Paket Ujian' : 'Buat Paket Ujian Baru'}
            </h3>

            <form onSubmit={handleSaveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Paket Ujian / Simulasi</label>
                <input
                  type="text"
                  required
                  value={editingExam.title || ''}
                  onChange={e => setEditingExam({ ...editingExam, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  placeholder="Cth: Tryout SKD CAT CPNS 2026 - Formasi Analis"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi & Petunjuk Ujian</label>
                <textarea
                  rows={2}
                  value={editingExam.description || ''}
                  onChange={e => setEditingExam({ ...editingExam, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  placeholder="Petunjuk pengerjaan ujian..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mode Ujian</label>
                  <select
                    value={editingExam.examMode || 'Ujian Sekolah'}
                    onChange={e => setEditingExam({ ...editingExam, examMode: e.target.value as ExamModeType })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-indigo-700"
                  >
                    <option value="Ujian Sekolah">Ujian Sekolah (Standar)</option>
                    <option value="Simulasi CPNS - SKD">Simulasi CPNS - SKD (TWK, TIU, TKP)</option>
                    <option value="Simulasi CPNS - SKB">Simulasi CPNS - SKB (Kompetensi Bidang)</option>
                    <option value="Paket Gabungan (SKD + SKB)">Paket Gabungan (SKD + SKB)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Formasi / Jabatan</label>
                  <input
                    type="text"
                    value={editingExam.formation || 'Analis Kebijakan'}
                    onChange={e => setEditingExam({ ...editingExam, formation: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    placeholder="Cth: Analis Hukum Ahli Pertama"
                  />
                </div>
              </div>

              {editingExam.examMode && editingExam.examMode.includes('CPNS') && (
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-3">
                  <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">Pengaturan Passing Grade SKD CAT</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Passing Grade TWK (Min 65)</label>
                      <input
                        type="number"
                        value={editingExam.passingGrades?.TWK || 65}
                        onChange={e => setEditingExam({
                          ...editingExam,
                          passingGrades: { TWK: Number(e.target.value), TIU: editingExam.passingGrades?.TIU || 80, TKP: editingExam.passingGrades?.TKP || 166 }
                        })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Passing Grade TIU (Min 80)</label>
                      <input
                        type="number"
                        value={editingExam.passingGrades?.TIU || 80}
                        onChange={e => setEditingExam({
                          ...editingExam,
                          passingGrades: { TWK: editingExam.passingGrades?.TWK || 65, TIU: Number(e.target.value), TKP: editingExam.passingGrades?.TKP || 166 }
                        })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Passing Grade TKP (Min 166)</label>
                      <input
                        type="number"
                        value={editingExam.passingGrades?.TKP || 166}
                        onChange={e => setEditingExam({
                          ...editingExam,
                          passingGrades: { TWK: editingExam.passingGrades?.TWK || 65, TIU: editingExam.passingGrades?.TIU || 80, TKP: Number(e.target.value) }
                        })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Token / Kode Ujian</label>
                  <input
                    type="text"
                    required
                    value={editingExam.examCode || ''}
                    onChange={e => setEditingExam({ ...editingExam, examCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi (Menit)</label>
                  <input
                    type="number"
                    min={5}
                    value={editingExam.durationMinutes || 100}
                    onChange={e => setEditingExam({ ...editingExam, durationMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Passing Grade / KKM</label>
                  <input
                    type="number"
                    min={0}
                    value={editingExam.passingScore || 311}
                    onChange={e => setEditingExam({ ...editingExam, passingScore: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu Mulai</label>
                  <input
                    type="datetime-local"
                    value={editingExam.startDate?.slice(0, 16) || ''}
                    onChange={e => setEditingExam({ ...editingExam, startDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu Selesai</label>
                  <input
                    type="datetime-local"
                    value={editingExam.endDate?.slice(0, 16) || ''}
                    onChange={e => setEditingExam({ ...editingExam, endDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 py-2">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editingExam.practiceMode)}
                    onChange={e => setEditingExam({ ...editingExam, practiceMode: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                  <span>Aktifkan Mode Latihan (Tanpa Lockdown / Tanpa Deteksi Anti-Cheat)</span>
                </label>
              </div>

              {/* Question Selection Checkboxes */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-1">
                  <label className="block text-xs font-semibold text-slate-700">Pilih Soal dari Bank Soal ({editingExam.questionIds?.length || 0} Dipilih)</label>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-48 overflow-y-auto space-y-2">
                  {questions.map(q => {
                    const isSelected = editingExam.questionIds?.includes(q.id);
                    return (
                      <label key={q.id} className="flex items-start space-x-2 text-xs cursor-pointer hover:bg-slate-100 p-1.5 rounded-lg">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={e => {
                            const current = editingExam.questionIds || [];
                            if (e.target.checked) {
                              setEditingExam({ ...editingExam, questionIds: [...current, q.id] });
                            } else {
                              setEditingExam({ ...editingExam, questionIds: current.filter(id => id !== q.id) });
                            }
                          }}
                          className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="flex-1">
                          <span className="font-semibold text-slate-800">[{q.subtest || q.category}]</span> {q.text}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md"
                >
                  Simpan Paket Ujian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
