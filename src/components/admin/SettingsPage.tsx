import React, { useEffect, useState } from 'react';
import { Globe, KeyRound, Save, Trash2, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { FIREBASE_PROJECT_ID } from '../../lib/firebase';
import {
  createEmailPasswordStaffAccount,
  createGoogleStaffInvite,
  deleteStaffInvite,
  saveBusinessSettings,
  subscribeStaffInvites,
  subscribeStaffUsers,
  toggleStaffUserActive,
} from '../../lib/firestoreService';
import type { BusinessSettings, StaffInvite, StaffRole, StaffUser } from '../../types';
import { useToast } from '../Toast';

interface SettingsPageProps {
  settings: BusinessSettings;
}

export function SettingsPage({ settings }: SettingsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState<BusinessSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);

  // Add staff form
  const [staffMode, setStaffMode] = useState<'google' | 'email'>('google');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('staff');
  const [addingStaff, setAddingStaff] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    const unsubUsers = subscribeStaffUsers(setStaffUsers);
    const unsubInvites = subscribeStaffInvites(setStaffInvites);
    return () => {
      unsubUsers();
      unsubInvites();
    };
  }, []);

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveBusinessSettings(form);
      showToast('Pengaturan usaha berhasil disimpan dan langsung tampil di website publik.');
    } catch {
      showToast('Gagal menyimpan pengaturan usaha.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffEmail.trim()) return;
    setAddingStaff(true);
    try {
      if (staffMode === 'google') {
        await createGoogleStaffInvite({
          fullName: staffName,
          email: staffEmail,
          role: staffRole,
        });
        showToast(
          `Undangan Google untuk ${staffEmail} dibuat. Staf cukup klik "Masuk dengan Akun Google".`
        );
      } else {
        if (staffPassword.length < 6) {
          showToast('Kata sandi minimal 6 karakter.', 'error');
          setAddingStaff(false);
          return;
        }
        await createEmailPasswordStaffAccount({
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          role: staffRole,
        });
        showToast(`Akun Email/Kata Sandi untuk ${staffName} berhasil dibuat.`);
      }
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        showToast(
          'Provider Email/Password belum diaktifkan di Firebase Console. Lihat panduan aktivasi di bawah.',
          'error'
        );
      } else if (code === 'auth/email-already-in-use') {
        showToast('Email tersebut sudah terdaftar. Gunakan opsi Undangan Google jika akunnya sudah ada.', 'error');
      } else {
        showToast('Gagal menambahkan akun staf.', 'error');
      }
    } finally {
      setAddingStaff(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Business Settings */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E5E0D8] pb-3">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans">
            01. Profil &amp; Informasi Usaha Publik
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            Nomor WhatsApp, alamat, dan jam operasional yang disimpan di sini akan tampil otomatis di
            halaman pelanggan dan tombol Click-to-WhatsApp.
          </p>
        </div>

        <form onSubmit={handleSaveBusiness} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Nama Usaha</label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Berdiri Sejak Tahun</label>
              <input
                type="text"
                value={form.sinceYear}
                onChange={(e) => setForm({ ...form, sinceYear: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">
                Nomor WhatsApp Usaha (Contoh: 081234567890)
              </label>
              <input
                type="tel"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="Isi nomor WA aktif Bu Jamilah"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Jam Operasional</label>
              <input
                type="text"
                value={form.operatingHours}
                onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Alamat Usaha</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Masukkan alamat lengkap tempat jahit"
              className="w-full p-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Judul Sambutan Beranda</label>
            <input
              type="text"
              required
              value={form.welcomeTitle}
              onChange={(e) => setForm({ ...form, welcomeTitle: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Subjudul Beranda</label>
            <textarea
              rows={2}
              value={form.welcomeSubtitle}
              onChange={(e) => setForm({ ...form, welcomeSubtitle: e.target.value })}
              className="w-full p-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Deskripsi Singkat Usaha</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Usaha'}
          </button>
        </form>
      </section>

      {/* 2. Owner & Staff Account Management */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E5E0D8] pb-3">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-[#9A3412]" />
            02. Manajemen Akun Pemilik &amp; Staf
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            Staf hanya dapat melihat pesanan, memperbarui status progres jahit, dan melihat jadwal—tidak
            dapat mengubah harga, pembayaran, atau pengaturan usaha.
          </p>
        </div>

        {/* Active Accounts List */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#57534E]">Akun Terdaftar</p>
          <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] rounded-xl overflow-hidden">
            {staffUsers.map((s) => {
              const isSelf = s.uid === user?.uid;
              return (
                <div
                  key={s.uid}
                  className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {s.fullName}{' '}
                      <span className="text-xs font-normal text-[#57534E]">
                        ({s.role === 'owner' ? 'Pemilik' : 'Staf'})
                      </span>
                    </p>
                    <p className="text-xs font-mono text-[#78716C]">
                      {s.email} · {s.isActive ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </div>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleStaffUserActive(s);
                        showToast(
                          s.isActive ? `Akun ${s.fullName} dinonaktifkan.` : `Akun ${s.fullName} diaktifkan.`
                        );
                      }}
                      className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-medium ${
                        s.isActive
                          ? 'border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#B91C1C]/8'
                          : 'border-[#15803D]/30 text-[#15803D] hover:bg-[#15803D]/8'
                      }`}
                    >
                      {s.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Google Invites */}
        {staffInvites.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#57534E]">
              Undangan Login Google (Aktif Otomatis Saat Pertama Masuk)
            </p>
            <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] rounded-xl overflow-hidden">
              {staffInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3.5 bg-[#FAF9F6] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      {inv.fullName} ({inv.role === 'owner' ? 'Pemilik' : 'Staf'})
                    </p>
                    <p className="text-xs font-mono text-[#57534E]">{inv.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteStaffInvite(inv.id);
                      showToast('Undangan dihapus.');
                    }}
                    aria-label="Hapus undangan"
                    className="p-2 text-[#78716C] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Staff Form */}
        <form
          onSubmit={handleAddStaff}
          className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#1C1917] inline-flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#9A3412]" />
              Tambah Akun Staf / Pemilik
            </p>
            <div className="inline-flex p-1 bg-white border border-[#E5E0D8] rounded-xl">
              <button
                type="button"
                onClick={() => setStaffMode('google')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  staffMode === 'google' ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                }`}
              >
                Via Akun Google
              </button>
              <button
                type="button"
                onClick={() => setStaffMode('email')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  staffMode === 'email' ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                }`}
              >
                Via Email &amp; Sandi
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Nama Lengkap Staf"
              className="min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
            />
            <input
              type="email"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder={staffMode === 'google' ? 'Email Google staf (Gmail)' : 'Email login staf'}
              className="min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as StaffRole)}
              className="min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
            >
              <option value="staff">Staf Operasional</option>
              <option value="owner">Pemilik (Akses Penuh)</option>
            </select>
          </div>

          {staffMode === 'email' && (
            <input
              type="password"
              required
              minLength={6}
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder="Kata sandi awal (minimal 6 karakter)"
              className="w-full sm:w-1/2 min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
            />
          )}

          <button
            type="submit"
            disabled={addingStaff}
            className="min-h-[42px] px-5 rounded-xl bg-[#9A3412] text-white text-xs font-medium hover:bg-[#7C2D12] disabled:opacity-60"
          >
            {addingStaff
              ? 'Memproses...'
              : staffMode === 'google'
                ? 'Kirim Otorisasi Akun Google'
                : 'Buat Akun Email & Sandi'}
          </button>
        </form>
      </section>

      {/* 3. Free Hosting (GitHub Pages) & Email/Password Activation Guides */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E5E0D8] pb-3">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans inline-flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#9A3412]" />
            03. Panduan Hosting Gratis (GitHub Pages) &amp; Aktivasi Login Email/Sandi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
          <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] space-y-2">
            <p className="font-semibold text-[#1C1917] inline-flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#9A3412]" />
              Mengaktifkan Login Email &amp; Kata Sandi (Gratis)
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#57534E] leading-relaxed">
              <li>
                Buka Firebase Console proyek{' '}
                <span className="font-mono text-[#1C1917]">{FIREBASE_PROJECT_ID}</span> → menu{' '}
                <strong>Authentication</strong> → tab <strong>Sign-in method</strong>.
              </li>
              <li>
                Klik <strong>Add new provider</strong> → pilih <strong>Email/Password</strong> →
                aktifkan sakelar <em>Enable</em> → klik <strong>Save</strong>.
              </li>
              <li>
                Setelah aktif, Anda bisa membuat akun staf Email &amp; Kata Sandi langsung dari form
                di atas (login Google sudah aktif otomatis sejak awal).
              </li>
            </ol>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] space-y-2">
            <p className="font-semibold text-[#1C1917] inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#9A3412]" />
              Publikasi Gratis ke GitHub Pages
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#57534E] leading-relaxed">
              <li>
                Unggah kode proyek ini ke repositori GitHub publik (workflow otomatis sudah tersedia
                di <span className="font-mono text-[#1C1917]">.github/workflows/deploy-pages.yml</span>).
              </li>
              <li>
                Di GitHub buka <strong>Settings → Pages</strong> → pilih Source:{' '}
                <strong>GitHub Actions</strong>. Website otomatis online di{' '}
                <span className="font-mono text-[#1C1917]">https://username.github.io/nama-repo/</span>.
              </li>
              <li>
                Di Firebase Console → <strong>Authentication → Settings → Authorized domains</strong>,
                tambahkan <span className="font-mono text-[#1C1917]">username.github.io</span> agar
                login Google berfungsi di domain GitHub Pages Anda.
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
