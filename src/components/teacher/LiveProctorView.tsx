import React, { useState } from 'react';
import { ExamAttempt, Exam, StudentProfile } from '../../types';
import { ShieldAlert, Video, Eye, AlertTriangle, CheckCircle, Send, Square, RefreshCw, UserX, UserCheck, UserPlus, Check, X } from 'lucide-react';

interface LiveProctorViewProps {
  attempts: ExamAttempt[];
  exams: Exam[];
  students: StudentProfile[];
  onForceSubmit: (attemptId: string) => void;
  onSendWarning: (attemptId: string, message: string) => void;
  onApproveStudent: (studentId: string, status: 'Approved' | 'Rejected') => void;
}

export const LiveProctorView: React.FC<LiveProctorViewProps> = ({
  attempts,
  exams,
  students,
  onForceSubmit,
  onSendWarning,
  onApproveStudent,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [warningModalAttemptId, setWarningModalAttemptId] = useState<string | null>(null);
  const [warningText, setWarningText] = useState('Harap tetap berada di halaman ujian dan jangan membuka tab lain!');

  const filteredAttempts = attempts.filter(att => !selectedExamId || att.examId === selectedExamId);
  const pendingStudents = students.filter(s => s.approvalStatus === 'Pending');

  const handleSendWarningSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warningModalAttemptId || !warningText.trim()) return;
    onSendWarning(warningModalAttemptId, warningText);
    setWarningModalAttemptId(null);
    setWarningText('Harap tetap berada di halaman ujian dan jangan membuka tab lain!');
  };

  return (
    <div className="space-y-8">
      
      {/* Header & Exam Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Live Proctoring Center & Konfirmasi Peserta</h2>
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <p className="text-sm text-slate-500">Setujui registrasi peserta masuk, pantau aktivitas live, dan cegah kecurangan ujian.</p>
        </div>

        <div className="flex items-center space-x-3">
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

      {/* Student Approval Queue Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Antrian Konfirmasi Peserta Masuk ({pendingStudents.length})</h3>
          </div>
          <span className="text-xs bg-amber-50 text-amber-800 px-3 py-1 rounded-xl font-medium border border-amber-200">
            Peserta wajib dikonfirmasi proktor sebelum dapat mengerjakan ujian
          </span>
        </div>

        {pendingStudents.length === 0 ? (
          <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-400 text-xs">
            Tidak ada peserta yang sedang menunggu konfirmasi.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingStudents.map(std => (
              <div key={std.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{std.name}</h4>
                    <p className="text-xs text-slate-500">{std.email}</p>
                  </div>
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg">
                    {std.classGroup}
                  </span>
                </div>

                <div className="text-xs bg-white p-2.5 rounded-xl border border-slate-100 flex justify-between items-center">
                  <span className="text-slate-500">Kode Ujian:</span>
                  <span className="font-bold text-indigo-700 font-mono">{std.examCode || 'N/A'}</span>
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    onClick={() => onApproveStudent(std.id, 'Approved')}
                    className="flex-1 flex items-center justify-center space-x-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Setujui</span>
                  </button>
                  <button
                    onClick={() => onApproveStudent(std.id, 'Rejected')}
                    className="flex-1 flex items-center justify-center space-x-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tolak</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Peserta Aktif</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{filteredAttempts.filter(a => a.status === 'In Progress').length}</h3>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
            <Eye className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pelanggaran Terdeteksi</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">
              {filteredAttempts.reduce((acc, a) => acc + a.violationsCount, 0)}
            </h3>
          </div>
          <div className="bg-rose-50 p-3 rounded-xl text-rose-600">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sudah Mengumpulkan</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {filteredAttempts.filter(a => a.status === 'Submitted' || a.status === 'Graded').length}
            </h3>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Student Proctor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredAttempts.length === 0 ? (
          <div className="col-span-2 bg-white p-12 text-center rounded-2xl border border-slate-100">
            <Eye className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-medium text-slate-700">Tidak ada sesi ujian aktif</h3>
            <p className="text-sm text-slate-500 mt-1">Peserta yang mulai mengerjakan ujian setelah dikonfirmasi akan muncul di sini.</p>
          </div>
        ) : (
          filteredAttempts.map(att => (
            <div
              key={att.id}
              className={`bg-white rounded-2xl shadow-sm border transition-all p-6 flex flex-col justify-between ${
                att.violationsCount > 0 ? 'border-rose-200 bg-rose-50/20' : 'border-slate-100'
              }`}
            >
              <div className="space-y-4">
                
                {/* Student Info Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm">
                      {att.studentName.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{att.studentName}</h4>
                      <p className="text-xs text-slate-500">{att.studentEmail}</p>
                    </div>
                  </div>

                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    att.status === 'In Progress' ? 'bg-indigo-50 text-indigo-700' :
                    att.status === 'Submitted' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {att.status === 'In Progress' ? 'Sedang Mengerjakan' : att.status === 'Submitted' ? 'Terkumpul (Menunggu Nilai)' : 'Selesai & Dinilai'}
                  </span>
                </div>

                {/* Webcam Simulation & Status Box */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1 bg-slate-900 rounded-xl aspect-video relative flex items-center justify-center overflow-hidden border border-slate-800">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent z-10" />
                    <Video className="w-6 h-6 text-slate-400 animate-pulse z-0" />
                    <span className="absolute bottom-1.5 left-2 text-[10px] font-bold text-emerald-400 z-20 flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping mr-1"></span>
                      REC / AI PROCTOR
                    </span>
                  </div>

                  <div className="col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Mulai Ujian:</span>
                      <span className="font-semibold text-slate-800">{new Date(att.startTime).toLocaleTimeString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pelanggaran:</span>
                      <span className={`font-bold ${att.violationsCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {att.violationsCount} Kali
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Progres Jawaban:</span>
                      <span className="font-semibold text-slate-800">{Object.keys(att.answers).length} Soal Dijawab</span>
                    </div>
                  </div>
                </div>

                {/* Violation Log Timeline */}
                {att.violations.length > 0 && (
                  <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl space-y-1.5">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-rose-700">
                      <ShieldAlert className="w-4 h-4" />
                      <span>Log Pelanggaran Anti-Cheat:</span>
                    </div>
                    <div className="space-y-1 max-h-24 overflow-y-auto">
                      {att.violations.map(v => (
                        <div key={v.id} className="text-[11px] text-rose-800 flex justify-between bg-white/60 p-1.5 rounded border border-rose-100">
                          <span>{v.message}</span>
                          <span className="text-slate-400">{new Date(v.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Proctor Action Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={() => setWarningModalAttemptId(att.id)}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-semibold transition-colors border border-amber-200"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Kirim Peringatan</span>
                </button>
                {att.status === 'In Progress' && (
                  <button
                    onClick={() => onForceSubmit(att.id)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Paksa Kumpul (Force Submit)</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Warning Modal */}
      {warningModalAttemptId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Kirim Peringatan Proktor</h3>
            <p className="text-xs text-slate-500 mb-4">Peserta akan langsung melihat pesan peringatan popup di layar ujian mereka.</p>

            <form onSubmit={handleSendWarningSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pesan Peringatan</label>
                <textarea
                  rows={3}
                  required
                  value={warningText}
                  onChange={e => setWarningText(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWarningModalAttemptId(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Pesan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
