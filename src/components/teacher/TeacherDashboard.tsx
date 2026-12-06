import React, { useState } from 'react';
import { Question, Exam, ExamAttempt, StudentProfile } from '../../types';
import { QuestionBankView } from './QuestionBankView';
import { ExamManagerView } from './ExamManagerView';
import { LiveProctorView } from './LiveProctorView';
import { AnalyticsView } from './AnalyticsView';
import { AdminSettingsView } from './AdminSettingsView';
import { BookOpen, FileText, ShieldAlert, BarChart3, Users, Clock, Award, CheckCircle, Settings } from 'lucide-react';

interface TeacherDashboardProps {
  questions: Question[];
  exams: Exam[];
  attempts: ExamAttempt[];
  students: StudentProfile[];
  adminCreds: { username: string; password: string };
  onSaveQuestion: (q: Question) => void;
  onDeleteQuestion: (id: string) => void;
  onAddBulkQuestions: (qs: Question[]) => void;
  onSaveExam: (exam: Exam) => void;
  onDeleteExam: (id: string) => void;
  onForceSubmit: (attemptId: string) => void;
  onSendWarning: (attemptId: string, message: string) => void;
  onUpdateAttemptGrade: (updated: ExamAttempt) => void;
  onToggleExamControl: (examId: string, status: 'Waiting for Proctor' | 'Active' | 'Closed') => void;
  onApproveStudent: (studentId: string, status: 'Approved' | 'Rejected') => void;
  onUpdateAdminCreds: (user: string, pass: string) => void;
  onResetData: () => void;
  onImportSuccess: (data: any) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  questions,
  exams,
  attempts,
  students,
  adminCreds,
  onSaveQuestion,
  onDeleteQuestion,
  onAddBulkQuestions,
  onSaveExam,
  onDeleteExam,
  onForceSubmit,
  onSendWarning,
  onUpdateAttemptGrade,
  onToggleExamControl,
  onApproveStudent,
  onUpdateAdminCreds,
  onResetData,
  onImportSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'questions' | 'exams' | 'proctor' | 'analytics' | 'settings'>('overview');

  const totalQuestions = questions.length;
  const publishedExams = exams.filter(e => e.status === 'Published').length;
  const activeAttempts = attempts.filter(a => a.status === 'In Progress').length;
  const totalViolations = attempts.reduce((acc, a) => acc + a.violationsCount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Navigation Sub-Tabs */}
      <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-100 flex overflow-x-auto space-x-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Dashboard Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('questions')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'questions'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Bank Soal ({totalQuestions})</span>
        </button>

        <button
          onClick={() => setActiveTab('exams')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'exams'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Manajemen Ujian ({exams.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('proctor')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all relative ${
            activeTab === 'proctor'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Proktor Live ({activeAttempts})</span>
          {activeAttempts > 0 && (
            <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
              {activeAttempts}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'analytics'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Analisis & Nilai</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'settings'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Pengaturan Akun</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 max-w-2xl space-y-3">
              <span className="text-xs bg-indigo-500/20 text-indigo-300 font-semibold px-3 py-1 rounded-full border border-indigo-500/30 inline-block">
                Sistem Al Naim Exam Proktor Moodle-Grade
              </span>
              <h1 className="text-3xl font-bold tracking-tight">Selamat Datang, Administrator & Proktor Ujian</h1>
              <p className="text-slate-300 text-sm leading-relaxed">
                Kelola bank soal secara cerdas dengan bantuan AI Gemini, pantau aktivitas peserta secara real-time dengan lockdown browser dan deteksi pelanggaran anti-cheat, serta nikmati analisis psikometrik nilai otomatis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Total Soal</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-1">{totalQuestions}</h3>
                <p className="text-xs text-indigo-600 mt-1 font-medium">Tersedia di bank soal</p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-2xl text-indigo-600">
                <BookOpen className="w-8 h-8" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Ujian Aktif</p>
                <h3 className="text-3xl font-bold text-emerald-600 mt-1">{publishedExams}</h3>
                <p className="text-xs text-emerald-600 mt-1 font-medium">Siap diakses peserta</p>
              </div>
              <div className="bg-emerald-50 p-4 rounded-2xl text-emerald-600">
                <FileText className="w-8 h-8" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Sedang Ujian</p>
                <h3 className="text-3xl font-bold text-indigo-600 mt-1">{activeAttempts}</h3>
                <p className="text-xs text-indigo-600 mt-1 font-medium">Peserta online live</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-2xl text-purple-600">
                <Users className="w-8 h-8" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Pelanggaran Tercatat</p>
                <h3 className="text-3xl font-bold text-rose-600 mt-1">{totalViolations}</h3>
                <p className="text-xs text-rose-600 mt-1 font-medium">Tab switch / blur</p>
              </div>
              <div className="bg-rose-50 p-4 rounded-2xl text-rose-600">
                <ShieldAlert className="w-8 h-8" />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'questions' && (
        <QuestionBankView
          questions={questions}
          onSaveQuestion={onSaveQuestion}
          onDeleteQuestion={onDeleteQuestion}
          onAddBulkQuestions={onAddBulkQuestions}
        />
      )}

      {activeTab === 'exams' && (
        <ExamManagerView
          exams={exams}
          questions={questions}
          onSaveExam={onSaveExam}
          onDeleteExam={onDeleteExam}
          onToggleExamControl={onToggleExamControl}
        />
      )}

      {activeTab === 'proctor' && (
        <LiveProctorView
          attempts={attempts}
          exams={exams}
          students={students}
          onForceSubmit={onForceSubmit}
          onSendWarning={onSendWarning}
          onApproveStudent={onApproveStudent}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          attempts={attempts}
          exams={exams}
          questions={questions}
          onUpdateAttemptGrade={onUpdateAttemptGrade}
        />
      )}

      {activeTab === 'settings' && (
        <AdminSettingsView
          currentUsername={adminCreds.username}
          onUpdateCreds={onUpdateAdminCreds}
          onResetData={onResetData}
          onImportSuccess={onImportSuccess}
        />
      )}

    </div>
  );
};
