import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
} from 'lucide-react';
import { lookupPublicTracking, subscribePublicTracking } from '../../lib/firestoreService';
import { playNotificationChime } from '../../lib/notifications';
import { useToast } from '../Toast';
import {
  buildGoogleMapsUrl,
  buildWhatsAppUrl,
  computeTrackingKey,
  DEFAULT_BUSINESS_ADDRESS,
  formatRupiah,
  formatTanggalID,
  formatTimestampWITA,
  getPaymentStatusColor,
  getStatusTone,
} from '../../lib/utils';
import type { BusinessSettings, OrderStatus, PublicTrackingRecord } from '../../types';

interface OrderTrackingPageProps {
  settings: BusinessSettings;
  initialOrderCode?: string;
  initialWhatsapp?: string;
  onBackHome: () => void;
}

const ORDERED_STAGES: OrderStatus[] = [
  'Pesanan Masuk',
  'Menunggu Konsultasi / Pengukuran',
  'Pesanan Disetujui',
  'Persiapan Bahan',
  'Pemrosesan Bahan',
  'Packing',
  'Selesai / Siap Diambil',
  'Sudah Diambil',
];

function resolveCustomerStageIndex(status: OrderStatus): number {
  const directIdx = ORDERED_STAGES.indexOf(status);
  if (directIdx !== -1) return directIdx;
  if (status === 'Menunggu Konfirmasi' || status === 'Perlu Diskusi') return 0;
  if (status === 'Jadwal Konsultasi Dikonfirmasi') return 1;
  if (status === 'Penjahitan dan Pemasangan Aksesori') return 4;
  return -1;
}

export function OrderTrackingPage({
  settings,
  initialOrderCode = '',
  initialWhatsapp = '',
  onBackHome,
}: OrderTrackingPageProps) {
  const { showToast } = useToast();
  const [orderCode, setOrderCode] = useState(initialOrderCode);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsapp);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackingRecord | null>(null);
  const [activeTrackingKey, setActiveTrackingKey] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [remainingCooldown, setRemainingCooldown] = useState<number>(0);
  const lastNotifiedStatusRef = useRef<string | null>(null);

  // Live updates while customer keeps the tracking page open on standby
  useEffect(() => {
    if (!activeTrackingKey) {
      lastNotifiedStatusRef.current = null;
      return;
    }
    const unsub = subscribePublicTracking(activeTrackingKey, (liveRecord) => {
      if (!liveRecord) return;
      if (
        lastNotifiedStatusRef.current &&
        liveRecord.orderStatus !== lastNotifiedStatusRef.current
      ) {
        playNotificationChime();
        showToast(`Status pesanan Anda diperbarui menjadi "${liveRecord.orderStatus}".`, 'success');
      }
      lastNotifiedStatusRef.current = liveRecord.orderStatus;
      setResult(liveRecord);
    });
    return () => unsub();
  }, [activeTrackingKey, showToast]);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) {
      setRemainingCooldown(0);
      return;
    }
    const timer = window.setInterval(() => {
      const secs = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setRemainingCooldown(secs);
      if (secs === 0) window.clearInterval(timer);
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const executeLookup = async (code: string, wa: string) => {
    if (cooldownUntil > Date.now()) {
      setError(`Terlalu banyak percobaan gagal. Mohon tunggu ${remainingCooldown} detik.`);
      return;
    }

    const cleanCode = code.trim().toUpperCase();
    const cleanWa = wa.trim();
    if (!cleanCode || !cleanWa) {
      setError('Masukkan kode pesanan dan nomor WhatsApp yang digunakan saat reservasi.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const found = await lookupPublicTracking(cleanCode, cleanWa);
      if (!found) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        setResult(null);
        setActiveTrackingKey(null);
        if (nextFails >= 5) {
          const until = Date.now() + 30_000;
          setCooldownUntil(until);
          setRemainingCooldown(30);
          setFailedAttempts(0);
          setError(
            'Pesanan tidak ditemukan setelah 5 percobaan. Silakan tunggu 30 detik sebelum mencoba lagi.'
          );
        } else {
          setError(
            'Pesanan tidak ditemukan. Pastikan kode pesanan (misal: BJ260001) dan nomor WhatsApp sesuai.'
          );
        }
      } else {
        setFailedAttempts(0);
        lastNotifiedStatusRef.current = found.orderStatus;
        setResult(found);
        const key = await computeTrackingKey(cleanCode, cleanWa);
        setActiveTrackingKey(key);
      }
    } catch {
      setError('Gagal memeriksa pesanan saat ini. Periksa koneksi internet Anda lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderCode) setOrderCode(initialOrderCode);
    if (initialWhatsapp) setWhatsappNumber(initialWhatsapp);
    if (initialOrderCode && initialWhatsapp) {
      void executeLookup(initialOrderCode, initialWhatsapp);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderCode, initialWhatsapp]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeLookup(orderCode, whatsappNumber);
  };

  const currentStageIndex = result ? resolveCustomerStageIndex(result.orderStatus) : -1;
  const remainingBalance =
    result && result.finalPrice !== null
      ? Math.max(0, result.finalPrice - (result.totalPaid || 0))
      : null;

  const waTrackUrl = result
    ? buildWhatsAppUrl(
        settings.whatsappNumber,
        `Halo ${settings.businessName}, saya ${result.customerName} ingin menanyakan progres pesanan dengan kode ${result.orderCode} (${result.clothingType}). Terima kasih.`
      )
    : null;
  const businessAddress = settings.address?.trim() || DEFAULT_BUSINESS_ADDRESS;
  const mapsUrl = buildGoogleMapsUrl(businessAddress, settings.googleMapsUrl);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917] mb-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
          Lacak Pesanan Jahit
        </h1>
        <p className="text-sm sm:text-base text-[#57534E]">
          Masukkan kode pesanan dan nomor WhatsApp Anda untuk melihat status penjahitan, jadwal
          terkonfirmasi, dan informasi harga.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="track-code" className="block text-sm font-medium text-[#1C1917]">
              Kode Pesanan
            </label>
            <input
              id="track-code"
              type="text"
              required
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="Contoh: BJ260001"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono uppercase text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="track-wa" className="block text-sm font-medium text-[#1C1917]">
              Nomor WhatsApp
            </label>
            <input
              id="track-wa"
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="Contoh: 081234567890"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#B91C1C]/8 border border-[#B91C1C]/25 text-sm text-[#B91C1C]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || remainingCooldown > 0}
          className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60 transition-colors"
        >
          <Search className="w-4 h-4" />
          {loading
            ? 'Mencari Pesanan...'
            : remainingCooldown > 0
              ? `Tunggu ${remainingCooldown} detik`
              : 'Cek Status Pesanan'}
        </button>
      </form>

      {/* Tracking Result */}
      {result && (
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E5E0D8] pb-5">
            <div>
              <p className="font-mono text-sm font-semibold text-[#9A3412] tabular-nums">
                {result.orderCode}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] mt-1">
                {result.clothingType}
              </h2>
              <p className="text-sm text-[#57534E] mt-1">
                {result.customerName} · {result.serviceType} · {result.quantity} pcs
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#57534E]">Status Saat Ini</p>
              <p className={`text-base font-semibold mt-0.5 ${getStatusTone(result.orderStatus).textClass}`}>
                {result.orderStatus}
              </p>
              <p className="text-xs text-[#78716C] mt-1">
                Diperbarui: {formatTimestampWITA(result.updatedAt)}
              </p>
            </div>
          </div>

          {/* Latest Progress Update */}
          {result.latestProgressNote && (
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] p-4 space-y-1">
              <p className="text-xs font-semibold text-[#1C1917]">Catatan Progres Terbaru</p>
              <p className="text-sm text-[#57534E] leading-relaxed">{result.latestProgressNote}</p>
            </div>
          )}

          {/* Schedule Change Reason if applicable */}
          {result.scheduleChangeReason && (
            <div className="rounded-xl bg-[#B45309]/8 border border-[#B45309]/30 p-4 space-y-1">
              <p className="text-xs font-semibold text-[#B45309]">
                Penjelasan Perubahan Jadwal dari Penjahit
              </p>
              <p className="text-sm text-[#1C1917] leading-relaxed">
                {result.scheduleChangeReason}
              </p>
            </div>
          )}

          {/* Model Description */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#57534E]">Deskripsi Model / Pesanan</p>
            <p className="text-sm text-[#1C1917] leading-relaxed">{result.modelDescription}</p>
          </div>

          {/* Schedule Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E0D8]">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                <Calendar className="w-3.5 h-3.5 text-[#9A3412]" />
                Jadwal Konsultasi / Pengukuran
              </div>
              {result.confirmedConsultationDate ? (
                <p className="text-sm font-semibold text-[#15803D]">
                  Dikonfirmasi: {formatTanggalID(result.confirmedConsultationDate)}
                  {result.confirmedConsultationTime
                    ? ` · ${result.confirmedConsultationTime} WITA`
                    : ''}
                </p>
              ) : (
                <p className="text-sm text-[#57534E]">
                  Usulan: {formatTanggalID(result.requestedConsultationDate)}
                  {result.requestedConsultationTime
                    ? ` · ${result.requestedConsultationTime} WITA`
                    : ''}{' '}
                  (Menunggu konfirmasi)
                </p>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                <Clock className="w-3.5 h-3.5 text-[#9A3412]" />
                Jadwal Pengambilan
              </div>
              {result.confirmedPickupDate ? (
                <p className="text-sm font-semibold text-[#15803D]">
                  Dikonfirmasi: {formatTanggalID(result.confirmedPickupDate)}
                </p>
              ) : result.expectedCompletionDate ? (
                <p className="text-sm font-medium text-[#1C1917]">
                  Target selesai: {formatTanggalID(result.expectedCompletionDate)}
                </p>
              ) : (
                <p className="text-sm text-[#57534E]">
                  {result.requestedPickupDate
                    ? `Usulan: ${formatTanggalID(result.requestedPickupDate)} (Belum dikonfirmasi)`
                    : 'Akan disepakati saat konsultasi'}
                </p>
              )}
            </div>
          </div>

          {/* Pricing & Payment Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E5E0D8]">
            <div>
              <p className="text-xs text-[#57534E]">Harga Final</p>
              <p className="font-mono text-base font-semibold text-[#1C1917] mt-0.5 tabular-nums">
                {formatRupiah(result.finalPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Status Pembayaran</p>
              <p
                className={`text-sm font-semibold mt-1 ${getPaymentStatusColor(result.paymentStatus)}`}
              >
                {result.paymentStatus}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Sisa Pembayaran</p>
              <p className="font-mono text-base font-semibold text-[#1C1917] mt-0.5 tabular-nums">
                {remainingBalance !== null ? formatRupiah(remainingBalance) : '—'}
              </p>
            </div>
          </div>

          {/* Vertical Visual Progress */}
          {result.orderStatus !== 'Dibatalkan' && (
            <div className="pt-4 border-t border-[#E5E0D8] space-y-3">
              <p className="text-xs font-semibold text-[#1C1917]">Tahapan Pesanan</p>
              <ol className="flex flex-col gap-2">
                {ORDERED_STAGES.map((stage, idx) => {
                  const done = currentStageIndex >= idx;
                  const current = currentStageIndex === idx;
                  return (
                    <li
                      key={stage}
                      className={`flex items-center gap-2.5 text-xs sm:text-sm py-2 px-3 rounded-lg ${
                        current
                          ? 'bg-[#9A3412]/8 text-[#9A3412] font-semibold'
                          : done
                            ? 'text-[#1C1917]'
                            : 'text-[#A8A29E]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          current
                            ? 'text-[#9A3412]'
                            : done
                              ? 'text-[#15803D]'
                              : 'text-[#D6CFC5]'
                        }`}
                      />
                      <span>
                        {idx + 1}. {stage}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Business Location Link */}
          <div className="pt-4 border-t border-[#E5E0D8] flex items-start gap-2.5 text-sm">
            <MapPin className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-[#57534E]">Alamat Usaha (Klik untuk Google Maps)</p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#1C1917] hover:text-[#9A3412] underline decoration-[#E5E0D8] hover:decoration-[#9A3412] underline-offset-4 mt-0.5 transition-colors"
              >
                <span>{businessAddress}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#9A3412]" />
              </a>
            </div>
          </div>

          {/* WhatsApp Contact Action */}
          {waTrackUrl && (
            <div className="pt-4 border-t border-[#E5E0D8]">
              <a
                href={waTrackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Tanya Bu Jamilah via WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
