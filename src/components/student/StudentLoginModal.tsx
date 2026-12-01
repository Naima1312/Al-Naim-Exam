import React, { useState, useEffect } from 'react';
import { Exam, StudentProfile } from '../../types';
import { User, Users, ShieldCheck, ArrowRight, AlertCircle, Clock } from 'lucide-react';

interface StudentLoginModalProps {
  exams: Exam[];
  onRegisterStudent: (profile: StudentProfile, examId: string) => void;
  pendingStudent: StudentProfile | null;
}

export const StudentLoginModal: React.FC<StudentLoginModalProps> = ({
  exams,
  onRegisterStudent,
  pendingStudent,
}) => {
  const [name, setName] = useState('');
  const [classGroup, setClassGroup] = useState('TI-4A');
  const [error, setError] = useState('');

  // Poll state to automatically enter exam when proctor approves
  useEffect(() => {
    if (!pendingStudent) return;

    const interval = setInterval(() => {
      const savedStudentsStr = localStorage.getItem('alnaim_students');
      if (savedStudentsStr) {
        try {
          const parsedStudents: StudentProfile[] = JSON.parse(savedStudentsStr);
          const currentInStore = parsedStudents.find(s => s.id === pendingStudent.id);
          if (currentInStore && currentInStore.approvalStatus === 'Approved') {
            window.location.reload();
          }
        } catch (e) {
          // ignore
        }
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [pendingStudent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !classGroup.trim()) {
      setError('Mohon lengkapi Nama Lengkap dan Kelas / Grup.');
      return;
    }

    const publishedExam = exams.find(e => e.status === 'Published') || exams[0];
    if (!publishedExam) {
      setError('Belum ada sesi ujian yang dibuka oleh Proktor.');
      return;
    }

    const newProfile: StudentProfile = {
      id: `std-${Date.now()}`,
      name: name.trim(),
      classGroup: classGroup.trim(),
      approvalStatus: 'Pending',
      registeredExamId: publishedExam.id,
    };

    onRegisterStudent(newProfile, publishedExam.id);
  };

  if (pendingStudent && pendingStudent.approvalStatus === 'Pending') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 text-center space-y-6 border border-slate-100">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full mx-auto flex items-center justify-center animate-pulse">
            <Clock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Menunggu Persetujuan Proktor</h2>
            <p className="text-sm text-slate-500">
              Halo <strong>{pendingStudent.name}</strong> ({pendingStudent.classGroup}), Anda telah terdaftar di ruang tunggu. Harap tunggu hingga Proktor menyetujui akses dan memulai ujian.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-800 space-y-2">
            <span className="font-bold block">Sinkronisasi Real-Time Aktif</span>
            <p>Halaman ini akan otomatis masuk ke soal begitu Proktor memberikan izin / memulai ujian di dashboard.</p>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow transition-all"
          >
            Cek Status Konfirmasi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950 via-slate-900 to-indigo-900 opacity-80 pointer-events-none" />

      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 space-y-6 relative z-10 border border-slate-100">
        <div className="text-center space-y-2">
          <div className="bg-indigo-600 text-white w-12 h-12 rounded-2xl mx-auto flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Al Naim Exam - Login Peserta</h2>
          <p className="text-xs text-slate-500">Masukkan Nama Lengkap dan Kelas Anda untuk bergabung ke ruang tunggu ujian.</p>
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

          <div className="pt-2">
            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-lg transition-all"
            >
              <span>Gabung Ujian (Masuk Waiting Room)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
