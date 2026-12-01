import React, { useState } from 'react';
import { Exam, Question } from '../../types';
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
      category: 'Umum',
      durationMinutes: 60,
      passingScore: 75,
      startDate: new Date().toISOString().slice(0, 16),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      shuffleQuestions: true,
      shuffleOptions: true,
      securityLevel: 'Maximum (Lockdown)',
      questionIds: questions.map(q => q.id),
      status: 'Draft',
      examControlStatus: 'Waiting for Proctor',
      examCode: 'NAIM' + Math.floor(1000 + Math.random() * 9000),
      requiresApproval: true,
      approvalPin: '8899',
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
      category: editingExam.category || 'Umum',
      durationMinutes: Number(editingExam.durationMinutes) || 60,
      passingScore: Number(editingExam.passingScore) || 75,
      startDate: editingExam.startDate || new Date().toISOString(),
      endDate: editingExam.endDate || new Date().toISOString(),
      shuffleQuestions: Boolean(editingExam.shuffleQuestions),
      shuffleOptions: Boolean(editingExam.shuffleOptions),
      securityLevel: (editingExam.securityLevel as any) || 'Maximum (Lockdown)',
      questionIds: editingExam.questionIds || [],
      status: (editingExam.status as any) || 'Draft',
      examControlStatus: (editingExam.examControlStatus as any) || 'Waiting for Proctor',
      examCode: editingExam.examCode || 'NAIM2026',
      requiresApproval: editingExam.requiresApproval ?? true,
      approvalPin: editingExam.approvalPin || '8899',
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
    setBroadcastStatus(`Link ujian "${examTitle}" berhasil dikirim ke email seluruh peserta terdaftar!`);
    setTimeout(() => setBroadcastStatus(''), 4000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Ujian & Kontrol Proktor</h2>
          <p className="text-sm text-slate-500">Atur jadwal, tentukan waktu mulai ujian, dan bagikan link akses kepada peserta.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Ujian Baru</span>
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
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        exam.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {exam.status === 'Published' ? 'Dipublikasikan' : 'Draft'}
                      </span>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center space-x-1 ${
                        isStarted ? 'bg-indigo-600 text-white animate-pulse' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isStarted ? <Play className="w-3 h-3 fill-current mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                        <span>{isStarted ? 'Ujian Berlangsung (Aktif)' : 'Menunggu Proktor (Waiting)'}</span>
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
                      title="Edit Ujian"
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-slate-200"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteExam(exam.id)}
                      title="Hapus Ujian"
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2">{exam.description}</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-1.5 text-slate-500 text-xs mb-0.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Durasi</span>
                    </div>
                    <span className="font-bold text-slate-800 text-xs">{exam.durationMinutes} Menit</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-1.5 text-slate-500 text-xs mb-0.5">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      <span>KKM / Passing</span>
                    </div>
                    <span className="font-bold text-slate-800 text-xs">{exam.passingScore} Poin</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 col-span-2 sm:col-span-1">
                    <div className="flex items-center space-x-1.5 text-slate-500 text-xs mb-0.5">
                      <FileText className="w-3.5 h-3.5 text-purple-600" />
                      <span>Soal</span>
                    </div>
                    <span className="font-bold text-slate-800 text-xs">{exam.questionIds.length} Soal ({totalPoints} Poin)</span>
                  </div>
                </div>
              </div>

              {/* Proctor Gate Start / Pause Control */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Kontrol Gerbang Ujian:</span>
                {isStarted ? (
                  <button
                    onClick={() => onToggleExamControl(exam.id, 'Waiting for Proctor')}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow transition-all"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Tahan / Tutup Gerbang</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onToggleExamControl(exam.id, 'Active')}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition-all animate-pulse"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Mulai Ujian Sekarang (Start)</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Share Link Modal */}
      {shareModalExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-6 border border-slate-100">
            <div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg">
                Tool Berbagi Link & Akses Ujian
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{shareModalExam.title}</h3>
              <p className="text-xs text-slate-500 mt-1">Salin tautan langsung atau kirimkan undangan ujian ke email peserta.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Link Langsung Peserta (Direct Link)</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/?exam=${shareModalExam.id}&autostart=1`}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 font-mono select-all focus:outline-none"
                  />
                  <button
                    onClick={() => handleCopyLink(shareModalExam.id)}
                    className="flex items-center space-x-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition-all flex-shrink-0"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Disalin!' : 'Salin'}</span>
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => handleBroadcastEmail(shareModalExam.title)}
                  className="w-full flex items-center justify-center space-x-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Link Ujian ke Email Peserta (Broadcast)</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setShareModalExam(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {isEditorOpen && editingExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              {exams.some(e => e.id === editingExam.id) ? 'Edit Ujian' : 'Buat Ujian Baru'}
            </h3>

            <form onSubmit={handleSaveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Ujian</label>
                <input
                  type="text"
                  required
                  value={editingExam.title || ''}
                  onChange={e => setEditingExam({ ...editingExam, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Ujian (Akses Peserta)</label>
                <input
                  type="text"
                  required
                  value={editingExam.examCode || ''}
                  onChange={e => setEditingExam({ ...editingExam, examCode: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-sm font-bold text-indigo-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Cth: NAIM2026"
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-800">Pengaturan Persetujuan Proktor (Waiting Room)</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center space-x-2 p-3 rounded-xl border cursor-pointer text-xs font-semibold ${
                    editingExam.requiresApproval !== false ? 'bg-indigo-50 border-indigo-300 text-indigo-900' : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <input
                      type="radio"
                      name="requiresApproval"
                      checked={editingExam.requiresApproval !== false}
                      onChange={() => setEditingExam({ ...editingExam, requiresApproval: true })}
                      className="text-indigo-600"
                    />
                    <span>Perlu Persetujuan Proktor</span>
                  </label>
                  <label className={`flex items-center space-x-2 p-3 rounded-xl border cursor-pointer text-xs font-semibold ${
                    editingExam.requiresApproval === false ? 'bg-indigo-50 border-indigo-300 text-indigo-900' : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <input
                      type="radio"
                      name="requiresApproval"
                      checked={editingExam.requiresApproval === false}
                      onChange={() => setEditingExam({ ...editingExam, requiresApproval: false })}
                      className="text-indigo-600"
                    />
                    <span>Tidak Perlu (Langsung Masuk)</span>
                  </label>
                </div>

                {editingExam.requiresApproval !== false && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kode / PIN Persetujuan Proktor</label>
                    <input
                      type="text"
                      value={editingExam.approvalPin || '8899'}
                      onChange={e => setEditingExam({ ...editingExam, approvalPin: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="8899"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Peserta menunggu konfirmasi proktor atau memasukkan PIN ini untuk masuk.</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi & Petunjuk Ujian</label>
                <textarea
                  rows={2}
                  value={editingExam.description || ''}
                  onChange={e => setEditingExam({ ...editingExam, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={editingExam.category || ''}
                    onChange={e => setEditingExam({ ...editingExam, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi (Menit)</label>
                  <input
                    type="number"
                    min={5}
                    value={editingExam.durationMinutes || 60}
                    onChange={e => setEditingExam({ ...editingExam, durationMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nilai KKM</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingExam.passingScore || 75}
                    onChange={e => setEditingExam({ ...editingExam, passingScore: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu Selesai</label>
                  <input
                    type="datetime-local"
                    value={editingExam.endDate?.slice(0, 16) || ''}
                    onChange={e => setEditingExam({ ...editingExam, endDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Keamanan Anti-Cheat</label>
                  <select
                    value={editingExam.securityLevel || 'Maximum (Lockdown)'}
                    onChange={e => setEditingExam({ ...editingExam, securityLevel: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Standard">Standard (Deteksi Tab Switch)</option>
                    <option value="Strict">Strict (Fullscreen + Blur Check)</option>
                    <option value="Maximum (Lockdown)">Maximum (Lockdown + WebProctor AI)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={editingExam.status || 'Draft'}
                    onChange={e => setEditingExam({ ...editingExam, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Dipublikasikan</option>
                    <option value="Closed">Ditutup</option>
                  </select>
                </div>
              </div>

              {/* Question Selection Checkboxes */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-1">
                  <label className="block text-xs font-semibold text-slate-700">Pilih Soal dari Bank Soal ({editingExam.questionIds?.length || 0} Dipilih)</label>
                  <span className="text-[11px] text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    💡 Bisa mencampur 2+ tipe soal sekaligus (Pilihan Ganda + Benar/Salah, dll)
                  </span>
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
                          <span className="font-semibold text-slate-800">[{q.category}]</span> {q.text}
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
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
                >
                  Simpan Ujian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
