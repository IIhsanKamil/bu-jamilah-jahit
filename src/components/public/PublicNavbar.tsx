import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { BusinessSettings } from '../../types';

export type PublicRoute = 'home' | 'services' | 'reserve' | 'track';

interface PublicNavbarProps {
  settings: BusinessSettings;
  activeRoute: PublicRoute;
  activeSection?: string | null;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onOpenAdmin: () => void;
}

export function PublicNavbar({
  settings,
  activeRoute,
  activeSection,
  onNavigate,
  onOpenAdmin,
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isBerandaActive =
    activeRoute === 'home' && activeSection !== 'layanan' && activeSection !== 'cara-reservasi';
  const isLayananActive =
    activeRoute === 'services' || (activeRoute === 'home' && activeSection === 'layanan');
  const isCaraPesanActive = activeRoute === 'home' && activeSection === 'cara-reservasi';

  const handleLink = (route: PublicRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="no-print sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#9A3412] rounded"
        >
          {settings.businessName || 'Bu Jamilah Jahit'}
        </button>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <button
            type="button"
            onClick={() => handleLink('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isBerandaActive
                ? 'text-[#1C1917] border-[#9A3412]'
                : 'border-transparent hover:text-[#1C1917]'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'layanan')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isLayananActive
                ? 'text-[#1C1917] border-[#9A3412]'
                : 'border-transparent hover:text-[#1C1917]'
            }`}
          >
            Layanan
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'cara-reservasi')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isCaraPesanActive
                ? 'text-[#1C1917] border-[#9A3412]'
                : 'border-transparent hover:text-[#1C1917]'
            }`}
          >
            Cara Pesan
          </button>
          <button
            type="button"
            onClick={() => handleLink('track')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeRoute === 'track'
                ? 'text-[#1C1917] border-[#9A3412]'
                : 'border-transparent hover:text-[#1C1917]'
            }`}
          >
            Lacak Pesanan
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA on desktop + Menu trigger on mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('reserve')}
            className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
          >
            Reservasi Jahit
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[#1C1917] hover:bg-[#F2EFE9] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E0D8] bg-[#FAF9F6] px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className={`w-full text-left min-h-[44px] px-3 rounded-xl text-sm font-medium ${
              isBerandaActive
                ? 'bg-[#F2EFE9] text-[#9A3412] font-semibold'
                : 'text-[#1C1917] hover:bg-[#F2EFE9]'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'layanan')}
            className={`w-full text-left min-h-[44px] px-3 rounded-xl text-sm font-medium ${
              isLayananActive
                ? 'bg-[#F2EFE9] text-[#9A3412] font-semibold'
                : 'text-[#1C1917] hover:bg-[#F2EFE9]'
            }`}
          >
            Layanan Jahit
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'cara-reservasi')}
            className={`w-full text-left min-h-[44px] px-3 rounded-xl text-sm font-medium ${
              isCaraPesanActive
                ? 'bg-[#F2EFE9] text-[#9A3412] font-semibold'
                : 'text-[#1C1917] hover:bg-[#F2EFE9]'
            }`}
          >
            Cara Pesan
          </button>
          <button
            type="button"
            onClick={() => handleLink('track')}
            className={`w-full text-left min-h-[44px] px-3 rounded-xl text-sm font-medium ${
              activeRoute === 'track'
                ? 'bg-[#F2EFE9] text-[#9A3412] font-semibold'
                : 'text-[#1C1917] hover:bg-[#F2EFE9]'
            }`}
          >
            Lacak Pesanan
          </button>
          <div className="pt-2 border-t border-[#E5E0D8] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleLink('reserve')}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
            >
              Reservasi Jahit Sekarang
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full min-h-[44px] px-4 rounded-xl border border-[#E5E0D8] bg-white text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              Masuk Pengelola (Bu Jamilah / Staf)
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
