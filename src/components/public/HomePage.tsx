import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  Scissors,
  Lock,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../../lib/media';
import {
  buildGoogleMapsUrl,
  buildWhatsAppUrl,
  DEFAULT_BUSINESS_ADDRESS,
} from '../../lib/utils';
import type { BusinessSettings, ServiceType } from '../../types';
import type { PublicRoute } from './PublicNavbar';

interface HomePageProps {
  settings: BusinessSettings;
  showServicesOnly?: boolean;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onSelectServiceForReservation: (service: ServiceType) => void;
  onOpenAdmin: () => void;
}

const SERVICE_DESCRIPTIONS: { name: ServiceType; summary: string; examples: string }[] = [
  {
    name: 'Baju',
    summary: 'Jahit kemeja, blus, tunik, baju batik, hingga pakaian harian dan formal.',
    examples: 'Kemeja batik · Blus kerja · Tunik · Baju koko',
  },
  {
    name: 'Celana',
    summary: 'Pembuatan celana bahan, celana kerja, kulot, dan celana panjang harian.',
    examples: 'Celana kantor · Kulot · Celana santai',
  },
  {
    name: 'Seragam',
    summary: 'Jahit seragam sekolah, seragam dinas, pengajian, atau seragam keluarga.',
    examples: 'Seragam sekolah · Seragam kantor · Seragam acara',
  },
  {
    name: 'Kebaya',
    summary: 'Kebaya klasik maupun modern untuk wisuda, lamaran, dan acara resmi.',
    examples: 'Kebaya brokat · Kebaya kutubaru · Furing rapi',
  },
  {
    name: 'Gamis',
    summary: 'Gamis harian maupun pesta dengan potongan nyaman sesuai bentuk tubuh.',
    examples: 'Gamis syari · Gamis pesta · Kaftan',
  },
  {
    name: 'Permak Pakaian',
    summary: 'Mengecilkan, membesarkan, memotong panjang, ganti resleting, dan perbaikan.',
    examples: 'Potong panjang · Kecilkan pinggang · Ganti resleting',
  },
  {
    name: 'Lainnya',
    summary: 'Kebutuhan jahit khusus lainnya yang dapat didiskusikan langsung dengan Bu Jamilah.',
    examples: 'Rok · Vest · Jahit custom keluarga',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Kirim Permintaan Reservasi',
    desc: 'Isi data singkat, jenis pakaian, dan usulan tanggal kunjungan langsung dari HP tanpa perlu mendaftar akun.',
  },
  {
    num: '02',
    title: 'Tunggu Konfirmasi Jadwal',
    desc: 'Bu Jamilah meninjau permintaan Anda dan mengonfirmasi waktu kunjungan agar Anda tidak perlu menunggu lama.',
  },
  {
    num: '03',
    title: 'Konsultasi, Ukur & Harga Final',
    desc: 'Pengukuran dilakukan langsung oleh penjahit. Harga final dan tanggal selesai disepakati setelah melihat model dan bahan.',
  },
  {
    num: '04',
    title: 'Pantau Progres & Pengambilan',
    desc: 'Gunakan kode pesanan dan nomor WhatsApp Anda untuk memantau tahap penjahitan hingga pakaian siap diambil.',
  },
];

export function HomePage({
  settings,
  showServicesOnly = false,
  onNavigate,
  onSelectServiceForReservation,
  onOpenAdmin,
}: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [kebayaImgFailed, setKebayaImgFailed] = useState(false);
  const [shirtsImgFailed, setShirtsImgFailed] = useState(false);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Halo ${settings.businessName}, saya ingin bertanya mengenai layanan jahit.`
  );
  const displayAddress = settings.address?.trim() || DEFAULT_BUSINESS_ADDRESS;
  const mapsUrl = buildGoogleMapsUrl(displayAddress, settings.googleMapsUrl);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        {/* Hero Section (Full home mode) */}
        {!showServicesOnly && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <p className="text-xs sm:text-sm text-[#57534E] font-medium">
                  Usaha Jahit Rumahan · Dipercaya Sejak {settings.sinceYear || '2002'}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.15] text-[#1C1917]">
                  {settings.welcomeTitle}
                </h1>
                <p className="text-base text-[#57534E] leading-relaxed max-w-xl">
                  {settings.welcomeSubtitle}
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('reserve')}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors"
                  >
                    Reservasi Jahit
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('track')}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl border border-[#E5E0D8] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F2EFE9] transition-colors"
                  >
                    <Search className="w-4 h-4 text-[#57534E]" />
                    Lacak Pesanan
                  </button>
                </div>

                <div className="pt-4 border-t border-[#E5E0D8] space-y-3 text-sm text-[#57534E]">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                    <div>
                      <p className="font-medium text-[#1C1917]">Alamat Usaha</p>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1.5 hover:text-[#9A3412] underline decoration-[#E5E0D8] hover:decoration-[#9A3412] underline-offset-4 transition-colors"
                      >
                        <span>{displayAddress}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 text-[#9A3412]" />
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                    <div>
                      <p className="font-medium text-[#1C1917]">Jam Operasional</p>
                      <p>
                        {settings.operatingHours ||
                          'Senin – Sabtu, 09.00 – 17.00 WITA (Konsultasi berdasarkan janji temu)'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                    <div>
                      <p className="font-medium text-[#1C1917]">WhatsApp</p>
                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono tabular-nums hover:text-[#15803D] transition-colors"
                        >
                          {settings.whatsappNumber}
                        </a>
                      ) : (
                        <p className="font-mono tabular-nums">
                          {settings.whatsappNumber || '089657210008'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-2xl overflow-hidden border border-[#E5E0D8] bg-[#F2EFE9]">
                  {!heroImgFailed ? (
                    <img
                      src={MEDIA_ASSETS.heroAtelier}
                      alt="Meja kerja jahit Bu Jamilah dengan kain linen, batik, gunting jahit, dan pita ukur"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 text-center text-[#57534E]">
                      <Scissors className="w-10 h-10 mb-3 text-[#9A3412]" />
                      <p className="font-display text-lg text-[#1C1917]">{settings.businessName}</p>
                      <p className="text-sm mt-1">Melayani sejak {settings.sinceYear || '2002'}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Services Section */}
        <section
          id="layanan"
          className={`scroll-mt-16 max-w-6xl mx-auto px-4 sm:px-6 ${
            showServicesOnly ? 'pt-10 pb-16' : 'py-14 border-t border-[#E5E0D8]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs sm:text-sm font-medium text-[#9A3412]">Layanan Jahit</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Pengerjaan Rapi untuk Berbagai Kebutuhan Pakaian
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                {settings.description}
              </p>
            </div>
            <div className="rounded-xl bg-[#F2EFE9] border border-[#E5E0D8] p-4 max-w-md">
              <p className="text-xs font-semibold text-[#1C1917] mb-1">
                Informasi Penentuan Harga
              </p>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                Kami tidak mencantumkan tarif tetap. Harga jahit final ditentukan langsung oleh Bu
                Jamilah setelah konsultasi melihat model, jenis bahan, dan tingkat kesulitan
                pengerjaan.
              </p>
            </div>
          </div>

          {/* Editorial Craft Pair */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <div className="rounded-2xl overflow-hidden border border-[#E5E0D8] bg-white">
              <div className="aspect-[4/3] bg-[#F2EFE9] overflow-hidden">
                {!kebayaImgFailed ? (
                  <img
                    src={MEDIA_ASSETS.kebayaGamis}
                    alt="Detail bahan brokat kebaya dan linen gamis"
                    referrerPolicy="no-referrer"
                    onError={() => setKebayaImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#57534E] text-sm">
                    Kebaya &amp; Gamis
                  </div>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-base text-[#1C1917]">
                  Kebaya &amp; Gamis Acara Khusus
                </h3>
                <p className="text-sm text-[#57534E] mt-1">
                  Potongan rapi, nyaman dikenakan seharian, dan menyesuaikan detail model pilihan Anda.
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#E5E0D8] bg-white">
              <div className="aspect-[4/3] bg-[#F2EFE9] overflow-hidden">
                {!shirtsImgFailed ? (
                  <img
                    src={MEDIA_ASSETS.customShirts}
                    alt="Kerah kemeja katun dan kain celana rapi bersama pita ukur"
                    referrerPolicy="no-referrer"
                    onError={() => setShirtsImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#57534E] text-sm">
                    Baju, Celana &amp; Seragam
                  </div>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-base text-[#1C1917]">
                  Baju, Celana, Seragam &amp; Permak
                </h3>
                <p className="text-sm text-[#57534E] mt-1">
                  Dari kemeja harian, seragam kerja/sekolah, hingga penyesuaian ukuran pakaian lama.
                </p>
              </div>
            </div>
          </div>

          {/* 7 Service Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICE_DESCRIPTIONS.map((item) => (
              <div
                key={item.name}
                className="bg-white border border-[#E5E0D8] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#9A3412]/40 transition-colors"
              >
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-[#1C1917]">{item.name}</h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{item.summary}</p>
                  <p className="text-xs text-[#78716C] pt-1">{item.examples}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectServiceForReservation(item.name)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:text-[#7C2D12] self-start min-h-[36px]"
                >
                  Ajukan reservasi {item.name.toLowerCase()}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* How Reservation Works */}
        {!showServicesOnly && (
          <section
            id="cara-reservasi"
            className="scroll-mt-16 max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#E5E0D8]"
          >
            <div className="max-w-2xl mb-10 space-y-2">
              <p className="text-xs sm:text-sm font-medium text-[#9A3412]">Alur Sederhana</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Cara Melakukan Reservasi Jahit
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((step) => (
                <div key={step.num} className="space-y-2.5">
                  <span className="font-mono text-sm font-semibold text-[#9A3412]">
                    {step.num}.
                  </span>
                  <h3 className="text-base font-semibold text-[#1C1917]">{step.title}</h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Contact & Operating Information */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#E5E0D8]">
          <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Informasi Kontak &amp; Jadwal Layanan
              </h2>
              <div className="space-y-3 text-sm text-[#57534E]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-[#1C1917]">Alamat Usaha</p>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1.5 hover:text-[#9A3412] underline decoration-[#E5E0D8] hover:decoration-[#9A3412] underline-offset-4 transition-colors"
                    >
                      <span>{displayAddress}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 text-[#9A3412]" />
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-[#1C1917]">Jam Operasional</p>
                    <p>{settings.operatingHours || 'Sesuai janji temu konsultasi'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#9A3412] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-[#1C1917]">WhatsApp</p>
                    <p className="font-mono tabular-nums">
                      {settings.whatsappNumber
                        ? settings.whatsappNumber
                        : 'Belum diisi (dapat diatur Pemilik di menu Pengaturan)'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors"
              >
                Isi Formulir Reservasi Jahit
              </button>
              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] px-5 py-3 rounded-xl border border-[#15803D]/30 bg-[#15803D]/5 text-[#15803D] text-sm font-medium hover:bg-[#15803D]/10 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Hubungi via WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-[#1C1917] text-sm font-medium hover:bg-[#F2EFE9] transition-colors"
                >
                  Lacak Status Pesanan
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-[#E5E0D8] bg-[#FAF9F6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#57534E]">
          <div>
            <p className="font-medium text-[#1C1917]">{settings.businessName}</p>
            <p className="mt-0.5">
              Melayani sejak {settings.sinceYear || '2002'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('reserve')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Reservasi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Lacak Pesanan
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-[#57534E] hover:text-[#9A3412] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              Masuk Pengelola
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
