import React, { useState } from 'react';
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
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
  onChangeTab: (tab: AdminTab) => void;
  onGoPublic: () => void;
  children: React.ReactNode;
}

export function AdminLayout({
  settings,
  activeTab,
  pageTitle,
  onChangeTab,
  onGoPublic,
  children,
}: AdminLayoutProps) {
  const { staffProfile, isOwner, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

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
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[#57534E]">
              {staffProfile?.fullName} · {isOwner ? 'Pemilik' : 'Staf'}
            </span>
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
