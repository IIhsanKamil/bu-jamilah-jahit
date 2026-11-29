import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  ClipboardList,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Settings,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getBrowserNotificationPermission,
  isNotificationSoundEnabled,
  requestBrowserNotificationPermission,
  setNotificationSoundEnabled,
  type AdminNotification,
  type BrowserNotifPermission,
} from '../../lib/notifications';
import type { BusinessSettings } from '../../types';

export type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'calendar'
  | 'history'
  | 'payments'
  | 'settings';

interface AdminLayoutProps {
  settings: BusinessSettings;
  activeTab: AdminTab;
  pageTitle: string;
  notifications: AdminNotification[];
  onOpenNotificationOrder: (orderId: string, notifId: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  onChangeTab: (tab: AdminTab) => void;
  onGoPublic: () => void;
  children: React.ReactNode;
}

export function AdminLayout({
  settings,
  activeTab,
  pageTitle,
  notifications,
  onOpenNotificationOrder,
  onMarkAllNotificationsRead,
  onClearNotifications,
  onChangeTab,
  onGoPublic,
  children,
}: AdminLayoutProps) {
  const { staffProfile, isOwner, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isNotificationSoundEnabled());
  const [browserPerm, setBrowserPerm] = useState<BrowserNotifPermission>(() =>
    getBrowserNotificationPermission()
  );
  const notifContainerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [notifOpen]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setNotificationSoundEnabled(next);
  };

  const handleEnableBrowserNotif = async () => {
    const res = await requestBrowserNotificationPermission();
    setBrowserPerm(res);
  };

  const formatNotifTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    ownerOnly?: boolean;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Pesanan', icon: ClipboardList },
    { id: 'calendar', label: 'Kalender', icon: CalendarDays },
    { id: 'history', label: 'Riwayat', icon: History },
    { id: 'payments', label: 'Pembayaran', icon: Wallet, ownerOnly: true },
    { id: 'settings', label: 'Pengaturan', icon: Settings, ownerOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.ownerOnly || isOwner);

  const handleSelectTab = (tab: AdminTab) => {
    setMoreOpen(false);
    onChangeTab(tab);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (256px) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#E5E0D8]">
        <div className="px-6 h-16 flex items-center border-b border-[#E5E0D8]">
          <span className="font-display text-lg font-semibold text-[#1C1917] truncate">
            {settings.businessName}
          </span>
        </div>

        <nav aria-label="Menu pengelola" className="flex-1 px-3 py-5 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#9A3412]/10 text-[#9A3412]'
                    : 'text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5E0D8] space-y-3">
          <div className="px-2">
            <p className="text-sm font-medium text-[#1C1917] truncate">
              {staffProfile?.fullName || 'Pengelola'}
            </p>
            <p className="text-xs text-[#57534E]">
              {isOwner ? 'Pemilik Usaha' : 'Staf Operasional'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onGoPublic}
              className="w-full flex items-center gap-2 min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Website Publik
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full flex items-center gap-2 min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#B91C1C] hover:bg-[#B91C1C]/8"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (Compact 52px on mobile, 64px on desktop) */}
        <header className="no-print sticky top-0 z-20 h-[52px] lg:h-16 bg-white/95 backdrop-blur-sm border-b border-[#E5E0D8] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-sans text-base lg:text-lg font-semibold text-[#1C1917] truncate">
              {pageTitle}
            </h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[#57534E]">
              {staffProfile?.fullName} · {isOwner ? 'Pemilik' : 'Staf'}
            </span>

            {/* Real-Time Notification Bell */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={
                  unreadCount > 0
                    ? `Notifikasi (${unreadCount} belum dibaca)`
                    : 'Buka notifikasi'
                }
                className="relative inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917] transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9A3412] text-white text-[10px] font-mono font-semibold flex items-center justify-center leading-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[56px] sm:top-12 sm:w-96 bg-white border border-[#E5E0D8] rounded-2xl shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#E5E0D8] flex items-center justify-between gap-2 bg-[#FAF9F6]">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">Notifikasi Masuk</p>
                      <p className="text-[11px] text-[#57534E]">
                        Aktif otomatis tanpa perlu refresh
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        title={soundEnabled ? 'Matikan suara notifikasi' : 'Nyalakan suara notifikasi'}
                        aria-label={soundEnabled ? 'Matikan suara notifikasi' : 'Nyalakan suara notifikasi'}
                        className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#57534E] hover:bg-white hover:text-[#1C1917]"
                      >
                        {soundEnabled ? (
                          <Volume2 className="w-4 h-4 text-[#9A3412]" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-[#78716C]" />
                        )}
                      </button>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllNotificationsRead}
                          title="Tandai semua sudah dibaca"
                          className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg text-xs font-medium text-[#9A3412] hover:bg-white whitespace-nowrap"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Baca semua
                        </button>
                      )}
                    </div>
                  </div>

                  {browserPerm === 'default' && (
                    <div className="px-4 py-2.5 bg-[#FFFBEB] border-b border-[#E5E0D8] flex items-center justify-between gap-3">
                      <p className="text-xs text-[#78350F] leading-snug">
                        Aktifkan notifikasi browser agar tetap muncul saat tab di belakang.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleEnableBrowserNotif()}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[#9A3412] text-white text-xs font-medium hover:bg-[#7C2D12] whitespace-nowrap"
                      >
                        Aktifkan
                      </button>
                    </div>
                  )}

                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center space-y-1">
                      <p className="text-sm font-medium text-[#1C1917]">Belum ada notifikasi baru</p>
                      <p className="text-xs text-[#78716C]">
                        Pesanan baru atau update status akan masuk otomatis di sini selama halaman terbuka.
                      </p>
                    </div>
                  ) : (
                    <>
                      <ul className="max-h-80 overflow-y-auto divide-y divide-[#E5E0D8]">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                onOpenNotificationOrder(n.orderId, n.id);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-[#FAF9F6] transition-colors flex items-start gap-2.5 ${
                                !n.read ? 'bg-[#9A3412]/[0.04]' : 'bg-white'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                  !n.read ? 'bg-[#9A3412]' : 'bg-transparent'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-xs font-semibold text-[#1C1917] truncate">
                                    {n.title}
                                  </p>
                                  <span className="text-[11px] font-mono text-[#78716C] shrink-0">
                                    {formatNotifTime(n.createdAt)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#57534E] mt-0.5 leading-snug">
                                  {n.detail}
                                </p>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="px-4 py-2 border-t border-[#E5E0D8] bg-[#FAF9F6] flex justify-end">
                        <button
                          type="button"
                          onClick={onClearNotifications}
                          className="text-xs text-[#78716C] hover:text-[#B91C1C]"
                        >
                          Bersihkan daftar
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onGoPublic}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#9A3412] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Website Publik
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Fixed Thumb-Zone, height 60px) */}
      <nav
        aria-label="Navigasi bawah pengelola"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E0D8] h-[60px] grid grid-cols-5 items-center"
      >
        {[
          { id: 'dashboard' as AdminTab, label: 'Beranda', icon: LayoutDashboard },
          { id: 'orders' as AdminTab, label: 'Pesanan', icon: ClipboardList },
          { id: 'calendar' as AdminTab, label: 'Kalender', icon: CalendarDays },
          { id: 'history' as AdminTab, label: 'Riwayat', icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`flex flex-col items-center justify-center h-full gap-0.5 ${
                active ? 'text-[#9A3412]' : 'text-[#57534E]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center justify-center h-full gap-0.5 ${
            activeTab === 'payments' || activeTab === 'settings'
              ? 'text-[#9A3412]'
              : 'text-[#57534E]'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-[10px] font-medium tracking-tight">Menu</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {moreOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-5 pb-8 space-y-3 border-t border-[#E5E0D8]">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E0D8]">
              <div>
                <p className="text-sm font-semibold text-[#1C1917]">{staffProfile?.fullName}</p>
                <p className="text-xs text-[#57534E]">
                  {isOwner ? 'Pemilik Usaha' : 'Staf Operasional'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#57534E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectTab('payments')}
                  className="w-full flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                >
                  <Wallet className="w-5 h-5 text-[#9A3412]" />
                  Pembayaran &amp; Laporan Pendapatan
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('settings')}
                  className="w-full flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                >
                  <Settings className="w-5 h-5 text-[#9A3412]" />
                  Pengaturan Usaha &amp; Akun Staf
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onGoPublic();
              }}
              className="w-full flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-[#57534E] hover:bg-[#FAF9F6]"
            >
              <ExternalLink className="w-5 h-5" />
              Buka Website Pelanggan
            </button>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                void logout();
              }}
              className="w-full flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-[#B91C1C] hover:bg-[#B91C1C]/8"
            >
              <LogOut className="w-5 h-5" />
              Keluar Akun
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
