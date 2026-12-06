import React, { useState } from 'react';
import { Exam, Question, ExamAttempt, StudentProfile } from '../../types';
import { SecureExamView } from './SecureExamView';
import { StudentLoginModal } from './StudentLoginModal';
import { LiveScoreboardView } from './LiveScoreboardView';
import { GraduationCap, Clock, Award, Shield, Play, CheckCircle2, AlertCircle, Video, Maximize2, Trophy, BookOpen, LogOut } from 'lucide-react';

interface StudentPortalProps {
  exams: Exam[];
  questions: Question[];
  student: StudentProfile | null;
  attempts: ExamAttempt[];
  onFinishExam: (attempt: ExamAttempt) => void;
  onRegisterStudent: (profile: StudentProfile, examCode: string) => void;
  onLogout: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  exams,
  questions,
  student,
  attempts,
  onFinishExam,
  onRegisterStudent,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'exams' | 'leaderboard'>('exams');
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [selectedExamForCheck, setSelectedExamForCheck] = useState<Exam | null>(null);
  const [cameraChecked, setCameraChecked] = useState(false);
  const [fullscreenChecked, setFullscreenChecked] = useState(false);
  const [checkError, setCheckError] = useState('');

  // If student is not registered or approvalStatus is not Approved, show login/registration modal
  if (!student || student.approvalStatus !== 'Approved') {
    return (
      <StudentLoginModal
        exams={exams}
        onRegisterStudent={onRegisterStudent}
        pendingStudent={student}
      />
    );
  }

  const publishedExams = exams;
  const studentAttempts = attempts.filter(a => a.studentId === student.id);

  const handleStartCheck = (exam: Exam) => {
    setSelectedExamForCheck(exam);
    setCameraChecked(false);
    setFullscreenChecked(false);
    setCheckError('');
  };

  const handleTestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      setCameraChecked(true);
      setCheckError('');
    } catch (e) {
      setCheckError('Gagal mengakses kamera. Mohon berikan izin akses kamera untuk proktor ujian.');
    }
  };

  const handleTestFullscreen = () => {
    setFullscreenChecked(true);
  };

  const handleBeginSecureExam = () => {
    if (!cameraChecked || !fullscreenChecked) {
      setCheckError('Mohon selesaikan pemeriksaan kamera dan layar penuh terlebih dahulu.');
      return;
    }
    setActiveExam(selectedExamForCheck);
    setSelectedExamForCheck(null);
  };

  if (activeExam) {
    return (
      <SecureExamView
        exam={activeExam}
        questions={questions}
        studentName={student.name}
        studentId={student.id}
        studentEmail={student.email || ''}
        onFinishExam={attempt => {
          onFinishExam(attempt);
          setActiveExam(null);
        }}
        onExit={() => setActiveExam(null)}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Student Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs bg-emerald-500/20 text-emerald-300 font-semibold px-3 py-1 rounded-full border border-emerald-500/30 inline-block">
              Akun Terkonfirmasi (Approved ✓)
            </span>
            <h1 className="text-3xl font-bold tracking-tight">Halo, {student.name}</h1>
            <p className="text-slate-300 text-sm">
              Kelompok Kelas: <strong>{student.classGroup}</strong> {student.email ? `| Email: ${student.email}` : ''}
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center">
              <span className="text-xs text-slate-300 block">Ujian Selesai</span>
              <span className="text-2xl font-bold text-white">{studentAttempts.length} Ujian</span>
            </div>
            <button
              onClick={onLogout}
              className="px-4 py-3 bg-rose-600/80 hover:bg-rose-600 text-white rounded-2xl text-xs font-semibold shadow transition-all flex items-center space-x-2 border border-rose-500/30"
              title="Keluar Sesi Peserta"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Exams vs Live Scoreboard */}
      <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-100 flex space-x-2">
        <button
          onClick={() => setActiveTab('exams')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'exams'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Ujian Tersedia</span>
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'leaderboard'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>Hasil Ujian Live (Leaderboard)</span>
        </button>
      </div>

      {activeTab === 'exams' ? (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Daftar Ujian Terpublikasi</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publishedExams.length === 0 ? (
              <div className="col-span-2 bg-white p-12 text-center rounded-2xl border border-slate-100">
                <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-medium text-slate-700">Belum ada ujian yang dipublikasikan</h3>
                <p className="text-sm text-slate-500 mt-1">Ujian baru akan muncul di sini saat diaktifkan oleh proktor.</p>
              </div>
            ) : (
              publishedExams.map(exam => {
                const existingAttempt = studentAttempts.find(a => a.examId === exam.id);
                const isFinished = existingAttempt && (existingAttempt.status === 'Submitted' || existingAttempt.status === 'Graded');

                return (
                  <div key={exam.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:border-slate-200 transition-all flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg inline-block mb-2">
                            {exam.category}
                          </span>
                          <h3 className="text-base font-bold text-slate-900">{exam.title}</h3>
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                          exam.examControlStatus === 'Active' ? 'bg-emerald-50 text-emerald-700 animate-pulse' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {exam.examControlStatus === 'Active' ? 'Gerbang Ujian Dibuka ✓' : 'Menunggu Proktor Membuka...'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500">{exam.description}</p>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <div className="flex items-center space-x-1 text-slate-500 text-[11px] mb-0.5">
                            <Clock className="w-3 h-3 text-indigo-600" />
                            <span>Durasi</span>
                          </div>
                          <span className="font-bold text-slate-800 text-xs">{exam.durationMinutes} Menit</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <div className="flex items-center space-x-1 text-slate-500 text-[11px] mb-0.5">
                            <Award className="w-3 h-3 text-emerald-600" />
                            <span>KKM</span>
                          </div>
                          <span className="font-bold text-slate-800 text-xs">{exam.passingScore} Poin</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <div className="flex items-center space-x-1 text-slate-500 text-[11px] mb-0.5">
                            <Shield className="w-3 h-3 text-purple-600" />
                            <span>Keamanan</span>
                          </div>
                          <span className="font-bold text-slate-800 text-xs truncate block">{exam.securityLevel}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex justify-between items-center">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        exam.examControlStatus === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {exam.examControlStatus === 'Active' ? 'Siap Dikerjakan' : 'Menunggu Proktor'}
                      </span>

                      {isFinished ? (
                        <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200">
                          Nilai: {existingAttempt?.percentage}% ({existingAttempt?.passed ? 'Lulus' : 'Remedial'})
                        </div>
                      ) : (
                        <button
                          onClick={() => handleStartCheck(exam)}
                          disabled={exam.examControlStatus !== 'Active'}
                          className="flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold shadow transition-all"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{exam.examControlStatus === 'Active' ? 'Mulai Ujian' : 'Terkunci'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <LiveScoreboardView attempts={attempts} exams={exams} />
      )}

      {/* System Check Modal before Exam */}
      {selectedExamForCheck && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-6 border border-slate-100">
            <div>
              <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg">
                Pemeriksaan Sistem Keamanan
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{selectedExamForCheck.title}</h3>
              <p className="text-xs text-slate-500 mt-1">Sebelum memulai ujian lockdown, pastikan perangkat dan kamera Anda siap.</p>
            </div>

            {checkError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{checkError}</span>
              </div>
            )}

            <div className="space-y-3">
              {/* Camera Check */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center space-x-3">
                  <div className={`p-2.5 rounded-xl ${cameraChecked ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Akses Kamera / Webcam</h4>
                    <p className="text-xs text-slate-500">Diperlukan untuk proctoring AI real-time</p>
                  </div>
                </div>
                <button
                  onClick={handleTestCamera}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    cameraChecked ? 'bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow'
                  }`}
                >
                  {cameraChecked ? 'Kamera OK ✓' : 'Izinkan Kamera'}
                </button>
              </div>

              {/* Fullscreen Check */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center space-x-3">
                  <div className={`p-2.5 rounded-xl ${fullscreenChecked ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    <Maximize2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Mode Layar Penuh (Fullscreen)</h4>
                    <p className="text-xs text-slate-500">Mencegah membuka tab atau aplikasi lain</p>
                  </div>
                </div>
                <button
                  onClick={handleTestFullscreen}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    fullscreenChecked ? 'bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow'
                  }`}
                >
                  {fullscreenChecked ? 'Fullscreen OK ✓' : 'Konfirmasi Layar'}
                </button>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-800 space-y-1">
              <span className="font-bold block">Perhatian:</span>
              <p>Selama ujian berlangsung, dilarang membuka tab browser lain, keluar dari mode fullscreen, atau melakukan copy/paste. Pelanggaran akan terekam otomatis.</p>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setSelectedExamForCheck(null)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleBeginSecureExam}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
              >
                Mulai Ujian Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
