import React, { useState } from 'react';
import { ShieldCheck, Lock, User, CheckCircle2, AlertCircle, Mail, KeyRound, Sliders, Settings, Download, Upload, FileJson } from 'lucide-react';

interface AdminSettingsViewProps {
  currentUsername: string;
  onUpdateCreds: (newUsername: string, newPassword: string) => void;
  onResetData: () => void;
  onImportSuccess?: (data: any) => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  currentUsername,
  onUpdateCreds,
  onResetData,
  onImportSuccess,
}) => {
  const [newUsername, setNewUsername] = useState(currentUsername);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Email Notification & SMTP Settings
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('587');
  const [senderEmail, setSenderEmail] = useState('notifications@alnaim.edu');

  // Flexible Exam Customization Settings
  const [defaultDuration, setDefaultDuration] = useState(90);
  const [defaultPassingScore, setDefaultPassingScore] = useState(70);
  const [strictLockdown, setStrictLockdown] = useState(true);
  const [autoSubmitOnViolation, setAutoSubmitOnViolation] = useState(true);

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSaveCreds = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!newUsername.trim()) {
      setErrorMsg('Username tidak boleh kosong.');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('Password baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi password baru tidak cocok.');
      return;
    }

    onUpdateCreds(newUsername.trim(), newPassword);
    setSuccessMsg('Username dan Password Proktor/Admin berhasil diperbarui! Perubahan berlaku untuk login berikutnya.');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleSaveGeneralSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('alnaim_global_settings', JSON.stringify({
      smtpHost, smtpPort, senderEmail, defaultDuration, defaultPassingScore, strictLockdown, autoSubmitOnViolation
    }));
    setSuccessMsg('Pengaturan umum dan kustomisasi ujian berhasil disimpan!');
    setErrorMsg('');
  };

  const handleExportBackup = (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const backupData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        appName: 'Al Naim Exam Backup',
        questions: JSON.parse(localStorage.getItem('alnaim_questions') || '[]'),
        exams: JSON.parse(localStorage.getItem('alnaim_exams') || '[]'),
        attempts: JSON.parse(localStorage.getItem('alnaim_attempts') || '[]'),
        students: JSON.parse(localStorage.getItem('alnaim_students') || '[]'),
        adminCreds: JSON.parse(localStorage.getItem('alnaim_admin_creds') || JSON.stringify({ username: currentUsername, password: 'admin123' })),
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = `al_naim_exam_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);
      URL.revokeObjectURL(url);

      setSuccessMsg('Export Backup (JSON) berhasil! File cadangan telah diunduh.');
      setErrorMsg('');
    } catch (e: any) {
      setErrorMsg('Gagal melakukan export backup: ' + (e.message || 'Terjadi kesalahan sistem saat membuat file JSON.'));
      setSuccessMsg('');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      fileReader.readAsText(file, "UTF-8");
      fileReader.onload = event => {
        try {
          const content = event.target?.result as string;
          const parsed = JSON.parse(content);

          if (!parsed || typeof parsed !== 'object' || (!parsed.exams && !parsed.questions && !parsed.students)) {
            throw new Error('Format file JSON backup tidak valid atau rusak.');
          }

          if (window.confirm('Apakah Anda yakin ingin memulihkan (import) data dari file backup? Data saat ini akan ditimpa dengan data dari file.')) {
            if (parsed.questions) localStorage.setItem('alnaim_questions', JSON.stringify(parsed.questions));
            if (parsed.exams) localStorage.setItem('alnaim_exams', JSON.stringify(parsed.exams));
            if (parsed.attempts) localStorage.setItem('alnaim_attempts', JSON.stringify(parsed.attempts));
            if (parsed.students) localStorage.setItem('alnaim_students', JSON.stringify(parsed.students));
            if (parsed.adminCreds) localStorage.setItem('alnaim_admin_creds', JSON.stringify(parsed.adminCreds));

            // Sync to server api/state
            fetch('/api/state', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                students: parsed.students || [],
                exams: parsed.exams || [],
                attempts: parsed.attempts || [],
                adminCreds: parsed.adminCreds || { username: 'admin', password: 'admin123' },
                updatedAt: Date.now()
              })
            }).catch(() => {});

            if (onImportSuccess) {
              onImportSuccess(parsed);
            } else {
              window.location.reload();
            }
          }
        } catch (err: any) {
          setErrorMsg('Gagal mengimport backup: ' + (err.message || 'File JSON tidak valid atau rusak.'));
          setSuccessMsg('');
        }
      };
      fileReader.onerror = () => {
        setErrorMsg('Gagal membaca file backup.');
        setSuccessMsg('');
      };
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Pengaturan & Keamanan Sistem</h2>
          <p className="text-sm text-slate-500">Kelola kredensial proktor, backup/restore data (JSON), dan konfigurasi ujian.</p>
        </div>
        <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600">
          <Settings className="w-6 h-6" />
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-4 rounded-xl flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Proctor Credentials Management Form */}
      <form onSubmit={handleSaveCreds} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="bg-amber-100 p-2.5 rounded-xl text-amber-600">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Ubah Username & Password Admin / Proktor</h3>
            <p className="text-xs text-slate-500">Perbarui kredensial login dashboard proktor. Pastikan mengingat password baru Anda.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username Admin/Proktor</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password Baru (Min 6 Karakter)</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi Password Baru</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
          >
            Simpan Kredensial Baru
          </button>
        </div>
      </form>

      {/* Backup & Restore Data (JSON) Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="bg-emerald-100 p-2.5 rounded-xl text-emerald-600">
            <FileJson className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Backup & Pemulihan Data (Format JSON)</h3>
            <p className="text-xs text-slate-500">Cadangkan seluruh data ujian, bank soal, hasil peserta, dan kredensial proktor ke dalam satu file JSON.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          {/* Export */}
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Export Backup Data</h4>
              <p className="text-xs text-slate-500">Unduh file cadangan (.json) berisi seluruh database ujian, bank soal, dan riwayat peserta.</p>
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="flex items-center justify-center space-x-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Export Backup (JSON)</span>
            </button>
          </div>

          {/* Import */}
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Import Pemulihan Data</h4>
              <p className="text-xs text-slate-500">Pulihkan data dari file cadangan JSON sebelumnya. Data saat ini akan diperbarui.</p>
            </div>
            <label className="cursor-pointer flex items-center justify-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition-all">
              <Upload className="w-4 h-4" />
              <span>Import Backup (JSON)</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* SMTP Email Configuration & Flexible Exam Customization */}
      <form onSubmit={handleSaveGeneralSettings} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="bg-indigo-100 p-2.5 rounded-xl text-indigo-600">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Konfigurasi SMTP Email & Kustomisasi Ujian</h3>
            <p className="text-xs text-slate-500">Atur parameter pengiriman email notifikasi dan parameter fleksibel ujian sesuai kebutuhan peserta.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Host</label>
            <input
              type="text"
              value={smtpHost}
              onChange={e => setSmtpHost(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Port</label>
            <input
              type="text"
              value={smtpPort}
              onChange={e => setSmtpPort(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Pengirim (Sender)</label>
            <input
              type="email"
              value={senderEmail}
              onChange={e => setSenderEmail(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6 space-y-4">
          <h4 className="text-sm font-bold text-slate-900">Pengaturan Fleksibel Ujian Peserta</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Durasi Ujian (Menit)</label>
              <input
                type="number"
                min={10}
                value={defaultDuration}
                onChange={e => setDefaultDuration(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default KKM / Passing Score (Poin)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={defaultPassingScore}
                onChange={e => setDefaultPassingScore(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={strictLockdown}
                onChange={e => setStrictLockdown(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-700 font-medium">Aktifkan Proteksi Lockdown Ketat (Deteksi Pindah Tab & Fullscreen)</span>
            </label>

            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSubmitOnViolation}
                onChange={e => setAutoSubmitOnViolation(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-700 font-medium">Auto-Submit / Hentikan Ujian Otomatis Saat Mencapai 5 Pelanggaran</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
          >
            Simpan Konfigurasi & Kustomisasi
          </button>
        </div>
      </form>

      {/* System Reset Data Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-rose-100 p-8 space-y-4">
        <div className="flex items-center space-x-3 border-b border-rose-100 pb-4">
          <div className="bg-rose-100 p-2.5 rounded-xl text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Reset Data Sistem ke Pengaturan Sampel Awal</h3>
            <p className="text-xs text-slate-500">Tindakan ini akan menghapus seluruh data kustom, ujian, dan hasil peserta, lalu mengembalikan ke data sampel awal.</p>
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onResetData}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
          >
            Reset Semua Data ke Sampel Awal
          </button>
        </div>
      </div>
    </div>
  );
};
