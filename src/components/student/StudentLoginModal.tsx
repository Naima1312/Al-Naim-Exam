import React, { useState } from 'react';
import { Exam, StudentProfile } from '../../types';
import { KeyRound, User, Users, ShieldCheck, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';

interface StudentLoginModalProps {
  exams: Exam[];
  onRegisterStudent: (profile: StudentProfile, examCode: string) => void;
  pendingStudent: StudentProfile | null;
}

export const StudentLoginModal: React.FC<StudentLoginModalProps> = ({
  exams,
  onRegisterStudent,
  pendingStudent,
}) => {
  const [name, setName] = useState('');
  const [classGroup, setClassGroup] = useState('TI-4A');
  const [examCode, setExamCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !classGroup.trim() || !examCode.trim()) {
      setError('Mohon lengkapi Nama, Kelas, dan Kode / Token Ujian.');
      return;
    }

    const cleanInputCode = examCode.trim().toUpperCase();
    
    // Find matching exam by code or approval pin
    const matchedExam = exams.find(e => 
      e.examCode.trim().toUpperCase() === cleanInputCode || 
      (e.approvalPin && e.approvalPin.trim().toUpperCase() === cleanInputCode)
    ) || exams.find(e => e.status === 'Published') || exams[0];

    if (!matchedExam) {
      setError('Kode / Token Ujian tidak valid. Pastikan token sesuai dengan yang diberikan Proktor.');
      return;
    }

    const isValidToken = 
      matchedExam.examCode.trim().toUpperCase() === cleanInputCode || 
      (matchedExam.approvalPin && matchedExam.approvalPin.trim().toUpperCase() === cleanInputCode);

    if (!isValidToken) {
      setError('Token Ujian salah. Minta Token/Kode Ujian yang aktif kepada Proktor.');
      return;
    }

    // Instant approval upon entering valid exam token / proctor token
    const newProfile: StudentProfile = {
      id: `std-${Date.now()}`,
      name: name.trim(),
      classGroup: classGroup.trim(),
      examCode: matchedExam.examCode,
      approvalStatus: 'Approved',
      registeredExamId: matchedExam.id,
    };

    onRegisterStudent(newProfile, matchedExam.examCode);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950 via-slate-900 to-indigo-900 opacity-80 pointer-events-none" />

      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 space-y-6 relative z-10 border border-slate-100">
        <div className="text-center space-y-2">
          <div className="bg-indigo-600 text-white w-12 h-12 rounded-2xl mx-auto flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Al Naim Exam - Login Peserta</h2>
          <p className="text-xs text-slate-500">Masukkan Nama, Kelas, dan Kode/Token Ujian dari proktor untuk langsung masuk ke halaman soal.</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Contoh: Ahmad Fauzi"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas / Grup</label>
            <div className="relative">
              <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={classGroup}
                onChange={e => setClassGroup(e.target.value)}
                placeholder="Contoh: TI-4A"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kode / Token Ujian (Dari Proktor)</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-indigo-600 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={examCode}
                onChange={e => setExamCode(e.target.value)}
                placeholder="Cth: NAIM2026 atau PIN Proktor"
                className="w-full pl-10 pr-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-xl text-sm font-bold text-indigo-900 tracking-wider font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Masukkan token aktif yang diumumkan proktor untuk verifikasi instan.</p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-lg transition-all"
            >
              <span>Verifikasi Token & Mulai Ujian</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
