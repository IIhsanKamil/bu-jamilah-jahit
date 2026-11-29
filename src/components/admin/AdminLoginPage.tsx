import React, { useState } from 'react';
import { ArrowLeft, Lock, LogOut, Mail } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { BusinessSettings } from '../../types';

interface AdminLoginPageProps {
  settings: BusinessSettings;
  onBackPublic: () => void;
}

export function AdminLoginPage({ settings, onBackPublic }: AdminLoginPageProps) {
  const {
    user,
    authLoading,
    authError,
    signInWithGoogle,
    signInWithEmail,
    logout,
    clearAuthError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={onBackPublic}
          className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Website Publik
        </button>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9A3412]">
              <Lock className="w-3.5 h-3.5" />
              Area Khusus Pemilik &amp; Staf
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#1C1917]">
              Masuk {settings.businessName}
            </h1>
            <p className="text-sm text-[#57534E]">
              Kelola reservasi, jadwal, ukuran pakaian, progres jahit, dan pembukuan tunai.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#B91C1C]/8 border border-[#B91C1C]/25 text-sm text-[#B91C1C] space-y-2"
            >
              <p>{authError}</p>
              {user && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold underline"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar dari {user.email}
                </button>
              )}
            </div>
          )}

          {/* 1-Click Google Login */}
          <button
            type="button"
            disabled={authLoading || submitting}
            onClick={() => {
              clearAuthError();
              void signInWithGoogle();
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#1C1917] text-white text-sm font-medium hover:bg-[#292524] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.33-1.53 3.9-5.27 3.9-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.44l2.53-2.44C16.79 3.63 14.69 2.75 12.17 2.75 7.06 2.75 2.92 6.89 2.92 12s4.14 9.25 9.25 9.25c5.34 0 8.88-3.75 8.88-9.03 0-.61-.07-1.08-.15-1.12z"
              />
            </svg>
            Masuk dengan Akun Google
          </button>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#E5E0D8]" />
            <span className="px-3 text-xs text-[#78716C]">atau masuk dengan email</span>
            <div className="flex-1 border-t border-[#E5E0D8]" />
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-[#1C1917]">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-[#1C1917]">
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading || submitting}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              {submitting ? 'Memeriksa Akun...' : 'Masuk dengan Email & Kata Sandi'}
            </button>
          </form>

          <p className="text-xs text-[#78716C] leading-relaxed">
            Pelanggan tidak perlu masuk di halaman ini. Gunakan menu{' '}
            <button
              type="button"
              onClick={onBackPublic}
              className="text-[#9A3412] font-medium hover:underline"
            >
              Reservasi &amp; Lacak Pesanan
            </button>{' '}
            di website publik.
          </p>
        </div>
      </div>
    </div>
  );
}
