import React, { useState } from 'react';
import { ShieldCheck, Lock, User, CheckCircle2, AlertCircle, Mail, KeyRound, Sliders, Settings } from 'lucide-react';

interface AdminSettingsViewProps {
  currentUsername: string;
  onUpdateCreds: (newUsername: string, newPassword: string) => void;
  onResetData: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  currentUsername,
  onUpdateCreds,
  onResetData,
}) => {
  // Credential update state (Password hidden, reset via email verification flow)
  const [newUsername, setNewUsername] = useState(currentUsername);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('proctor@alnaim.edu');
  const [verificationCodeInput, setVerificationCodeInput] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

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

  const handleSendVerification = () => {
    if (!recoveryEmail.trim() || !recoveryEmail.includes('@')) {
      setErrorMsg('Masukkan alamat email pemulihan yang valid.');
      return;
    }
    const mockCode = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(mockCode);
    setIsCodeSent(true);
    setErrorMsg('');
    setSuccessMsg(`Kode verifikasi telah dikirim ke ${recoveryEmail}. (Kode simulasi: ${mockCode})`);
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCodeInput.trim() === sentCode) {
      setIsVerified(true);
      setErrorMsg('');
      setSuccessMsg('Verifikasi email berhasil! Silakan tentukan Username dan Password baru Anda di bawah.');
    } else {
      setErrorMsg('Kode verifikasi salah. Silakan periksa kembali.');
    }
  };

  const handleSaveCreds = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!isVerified) {
      setErrorMsg('Harap lakukan verifikasi email terlebih dahulu untuk mengganti kredensial.');
      return;
    }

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

    onUpdateCreds(newUsername, newPassword);
    setSuccessMsg('Kredensial Admin/Proktor berhasil diperbarui secara aman!');
    setNewPassword('');
    setConfirmPassword('');
    setIsVerified(false);
    setIsCodeSent(false);
  };

  const handleSaveGeneralSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('alnaim_global_settings', JSON.stringify({
      smtpHost, smtpPort, senderEmail, defaultDuration, defaultPassingScore, strictLockdown, autoSubmitOnViolation
    }));
    setSuccessMsg('Pengaturan umum dan kustomisasi ujian berhasil disimpan!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Pengaturan & Keamanan Sistem</h2>
          <p className="text-sm text-slate-500">Kelola pemulihan kredensial proktor, konfigurasi email SMTP, dan kustomisasi ujian.</p>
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

      {/* Proctor Credential Recovery / Update Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="bg-amber-100 p-2.5 rounded-xl text-amber-600">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Ubah / Pemulihan Kredensial Proktor (Lupa Password)</h3>
            <p className="text-xs text-slate-500">Keamanan terjamin: Password asli tidak ditampilkan. Verifikasi via email diperlukan untuk mereset.</p>
          </div>
        </div>

        {!isVerified ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Pemulihan Terdaftar</label>
              <div className="flex space-x-3">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={e => setRecoveryEmail(e.target.value)}
                    placeholder="proctor@alnaim.edu"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendVerification}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition-all whitespace-nowrap"
                >
                  Kirim Kode Verifikasi
                </button>
              </div>
            </div>

            {isCodeSent && (
              <form onSubmit={handleVerifyCode} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <label className="block text-xs font-semibold text-slate-700">Masukkan 6-Digit Kode Verifikasi dari Email</label>
                <div className="flex space-x-3">
                  <input
                    type="text"
                    maxLength={6}
                    value={verificationCodeInput}
                    onChange={e => setVerificationCodeInput(e.target.value)}
                    placeholder="Contoh: 482910"
                    className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
                  >
                    Verifikasi Kode
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleSaveCreds} className="space-y-4 bg-emerald-50/50 p-6 rounded-2xl border border-emerald-200">
            <span className="text-xs font-bold text-emerald-700 block mb-2">Verifikasi Email Berhasil ✓ Silakan Buat Kredensial Baru</span>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username Baru</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={e => setNewUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password Baru (Min 6 Karakter)</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
              >
                Simpan Username & Password Baru
              </button>
            </div>
          </form>
        )}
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
