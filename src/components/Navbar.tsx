import React from 'react';
import { ShieldCheck, GraduationCap, UserCheck, Lock, RefreshCw, BookOpen } from 'lucide-react';

interface NavbarProps {
  currentRole: 'teacher' | 'student';
  setRole: (role: 'teacher' | 'student') => void;
  onResetData: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRole, setRole, onResetData }) => {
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

        {/* Role Switcher & Security Status */}
        <div className="flex items-center space-x-4">
          <div className="hidden md:flex items-center space-x-1.5 text-xs bg-emerald-950/60 text-emerald-300 px-3 py-1.5 rounded-full border border-emerald-800/60">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Enkripsi AES Aktif</span>
          </div>

          <div className="bg-slate-800 p-1 rounded-xl flex items-center border border-slate-700">
            <button
              onClick={() => setRole('teacher')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentRole === 'teacher'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Dashboard Proktor / Guru</span>
            </button>
            <button
              onClick={() => setRole('student')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentRole === 'student'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Portal Ujian Peserta</span>
            </button>
          </div>

          <button
            onClick={onResetData}
            title="Reset & Muat Ulang Data Sampel"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-slate-700/50"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  );
};
