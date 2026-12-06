import React from 'react';
import { ShieldCheck, GraduationCap, Lock, RefreshCw, LogIn, LogOut } from 'lucide-react';
import { StudentProfile } from '../types';

interface NavbarProps {
  currentRole: 'teacher' | 'student';
  setRole: (role: 'teacher' | 'student') => void;
  isAdminAuthenticated: boolean;
  onAdminLogout: () => void;
  currentStudent: StudentProfile | null;
  onStudentLogout: () => void;
  onRefresh: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  setRole,
  isAdminAuthenticated,
  onAdminLogout,
  currentStudent,
  onStudentLogout,
  onRefresh,
}) => {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg tracking-tight text-white">Al Naim Exam</span>
              <span className="text-xs bg-indigo-500/20 text-indigo-300 font-medium px-2 py-0.5 rounded border border-indigo-500/30">
                Moodle-Grade Secure
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Sistem Ujian Berbasis Komputer & Anti-Cheat Real-time</p>
          </div>
        </div>

        {/* Role Switcher, Logout, & Refresh */}
        <div className="flex items-center space-x-3">
          <div className="hidden md:flex items-center space-x-1.5 text-xs bg-emerald-950/60 text-emerald-300 px-3 py-1.5 rounded-full border border-emerald-800/60">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Enkripsi AES Aktif</span>
          </div>

          <div className="bg-slate-800 p-1 rounded-xl flex items-center border border-slate-700">
            {currentRole === 'student' ? (
              <button
                onClick={() => setRole('teacher')}
                className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700/60 transition-all"
              >
                <LogIn className="w-4 h-4 text-indigo-400" />
                <span>Login Proktor / Admin</span>
              </button>
            ) : (
              <button
                onClick={() => setRole('student')}
                className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white shadow transition-all"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Portal Ujian Peserta</span>
              </button>
            )}
          </div>

          {/* Logout Buttons */}
          {currentRole === 'teacher' && isAdminAuthenticated && (
            <button
              onClick={onAdminLogout}
              className="flex items-center space-x-1.5 px-3 py-2 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-semibold border border-rose-500/30 transition-all"
              title="Logout Sesi Proktor"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout Proktor</span>
            </button>
          )}

          {currentRole === 'student' && currentStudent && (
            <button
              onClick={onStudentLogout}
              className="flex items-center space-x-1.5 px-3 py-2 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-semibold border border-rose-500/30 transition-all"
              title="Keluar Sesi Peserta"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar Sesi</span>
            </button>
          )}

          <button
            onClick={onRefresh}
            title="Segarkan & Sinkronkan Data Terbaru"
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-slate-700/50"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  );
};
