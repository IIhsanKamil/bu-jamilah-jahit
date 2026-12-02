import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ImagePlus,
  MessageCircle,
  Search,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import {
  FABRIC_PROVIDERS,
  SERVICE_TYPES,
  type BusinessSettings,
  type FabricProvider,
  type ServiceType,
} from '../../types';
import { submitPublicReservation } from '../../lib/firestoreService';
import {
  buildWhatsAppUrl,
  compressReferenceImage,
  formatTanggalID,
  getTodayWITA,
} from '../../lib/utils';
import { useToast } from '../Toast';
import { TimeInput24 } from '../TimeInput24';

interface ReservationFormProps {
  settings: BusinessSettings;
  initialService?: ServiceType;
  onBackHome: () => void;
  onGoToTracking: (orderCode: string, whatsapp: string) => void;
}

export function ReservationForm({
  settings,
  initialService = 'Baju',
  onBackHome,
  onGoToTracking,
}: ReservationFormProps) {
  const { showToast } = useToast();
  const todayWita = getTodayWITA();

  const [customerName, setCustomerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [referralSource, setReferralSource] = useState('');

  const [serviceType, setServiceType] = useState<ServiceType>(initialService);
  const [clothingType, setClothingType] = useState('');
  const [modelDescription, setModelDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [fabricDescription, setFabricDescription] = useState('');
  const [fabricColor, setFabricColor] = useState('');
  const [fabricProvider, setFabricProvider] = useState<FabricProvider>('Diskusi Saat Konsultasi');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [referenceImage, setReferenceImage] = useState<{
    dataUrl: string;
    mimeType: 'image/jpeg' | 'image/webp';
  } | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [requestedConsultationDate, setRequestedConsultationDate] = useState('');
  const [requestedConsultationTime, setRequestedConsultationTime] = useState('10:00');
  const [requestedPickupDate, setRequestedPickupDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [submittedResult, setSubmittedResult] = useState<{
    orderCode: string;
    customerName: string;
    whatsappNumber: string;
    clothingType: string;
    requestedConsultationDate: string;
    requestedConsultationTime: string;
    requestedPickupDate: string;
  } | null>(null);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setCompressing(true);
    try {
      const compressed = await compressReferenceImage(file);
      setReferenceImage(compressed);
      showToast('Foto referensi berhasil disiapkan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses foto referensi.';
      setFormError(msg);
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customerName.trim() || !whatsappNumber.trim() || !address.trim()) {
      setFormError('Mohon lengkapi nama, nomor WhatsApp, dan alamat Anda.');
      return;
    }
    if (!clothingType.trim() || !modelDescription.trim()) {
      setFormError('Mohon isi jenis pakaian dan deskripsi model yang diinginkan.');
      return;
    }
    if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
      setFormError('Jumlah pesanan minimal 1 pcs.');
      return;
    }
    if (!requestedConsultationDate) {
      setFormError('Mohon pilih usulan tanggal kunjungan konsultasi.');
      return;
    }
    if (requestedConsultationTime && requestedConsultationTime > '21:00') {
      setFormError('Usulan jam kunjungan maksimal pukul 21:00 WITA.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicReservation({
        customerName,
        whatsappNumber,
        address,
        referralSource,
        serviceType,
        clothingType,
        modelDescription,
        quantity: Number(quantity) || 1,
        fabricDescription,
        fabricColor,
        fabricProvider,
        additionalNotes,
        requestedConsultationDate,
        requestedConsultationTime,
        requestedPickupDate,
        referenceImage,
      });

      setSubmittedResult({
        orderCode: result.orderCode,
        customerName: customerName.trim(),
        whatsappNumber: whatsappNumber.trim(),
        clothingType: clothingType.trim(),
        requestedConsultationDate,
        requestedConsultationTime,
        requestedPickupDate,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim reservasi. Silakan coba lagi.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Kode pesanan disalin ke clipboard.');
    } catch {
      showToast('Silakan catat kode pesanan secara manual.', 'error');
    }
  };

  if (submittedResult) {
    const waMessage = [
      `Halo ${settings.businessName}, saya baru saja mengirim permintaan reservasi jahit melalui website.`,
      `Kode Pesanan: ${submittedResult.orderCode}`,
      `Nama: ${submittedResult.customerName}`,
      `Pakaian: ${submittedResult.clothingType}`,
      `Usulan Kunjungan: ${formatTanggalID(submittedResult.requestedConsultationDate)} pukul ${submittedResult.requestedConsultationTime || '-'} WITA`,
      submittedResult.requestedPickupDate
        ? `Rencana Ambil: ${formatTanggalID(submittedResult.requestedPickupDate)}`
        : '',
      `Mohon konfirmasi jadwal kunjungannya. Terima kasih.`,
    ]
      .filter(Boolean)
      .join('\n');

    const waUrl = buildWhatsAppUrl(settings.whatsappNumber, waMessage);

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#15803D] shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Permintaan Reservasi Terkirim
              </h1>
              <p className="text-sm sm:text-base text-[#1C1917] mt-2 leading-relaxed">
                Reservasi berhasil dikirim. Silakan tunggu konfirmasi dari Bu Jamilah. Tanggal
                kunjungan dan pengambilan masih berupa permintaan dan belum dikonfirmasi.
              </p>
            </div>
          </div>

          <div className="bg-[#F2EFE9] border border-[#E5E0D8] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#57534E]">Kode Pesanan Unik Anda</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#9A3412] tracking-tight mt-1 tabular-nums">
                {submittedResult.orderCode}
              </p>
              <p className="text-xs text-[#57534E] mt-1">
                Simpan kode ini bersama nomor WhatsApp Anda untuk melacak progres pesanan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(submittedResult.orderCode)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#E5E0D8] text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F6] shrink-0"
            >
              <Copy className="w-4 h-4" />
              Salin Kode
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-[#E5E0D8] pt-5">
            <div>
              <p className="text-xs text-[#57534E]">Nama Pelanggan</p>
              <p className="font-medium text-[#1C1917] mt-0.5">{submittedResult.customerName}</p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Nomor WhatsApp</p>
              <p className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                {submittedResult.whatsappNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Usulan Kunjungan (Belum Dikonfirmasi)</p>
              <p className="font-medium text-[#1C1917] mt-0.5">
                {formatTanggalID(submittedResult.requestedConsultationDate)}
                {submittedResult.requestedConsultationTime
                  ? ` · ${submittedResult.requestedConsultationTime} WITA`
                  : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Rencana Pengambilan (Usulan)</p>
              <p className="font-medium text-[#1C1917] mt-0.5">
                {submittedResult.requestedPickupDate
                  ? formatTanggalID(submittedResult.requestedPickupDate)
                  : 'Dibahas saat konsultasi'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Hubungi Bu Jamilah via WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                onGoToTracking(submittedResult.orderCode, submittedResult.whatsappNumber)
              }
              className="inline-flex items-center justify-center gap-2 flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors"
            >
              <Search className="w-4 h-4" />
              Lacak Pesanan Ini
            </button>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8 space-y-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917] mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
          Formulir Reservasi Jahit
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
          Formulir ini bersifat <strong>permintaan reservasi</strong>. Pengukuran tubuh dan
          penentuan harga final dilakukan langsung bersama Bu Jamilah saat kunjungan.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-[#B91C1C]/8 border border-[#B91C1C]/30 text-sm text-[#B91C1C]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Data Pelanggan */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#E5E0D8] pb-3">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              01. Data Pelanggan
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Nomor WhatsApp digunakan untuk konfirmasi jadwal dan pelacakan pesanan Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="res-name" className="block text-sm font-medium text-[#1C1917]">
                Nama Lengkap <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="res-name"
                type="text"
                required
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Ibu Siti Rahma"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-wa" className="block text-sm font-medium text-[#1C1917]">
                Nomor WhatsApp Aktif <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="res-wa"
                type="tel"
                required
                maxLength={30}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="res-address" className="block text-sm font-medium text-[#1C1917]">
              Alamat <span className="text-[#B91C1C]">*</span>
            </label>
            <textarea
              id="res-address"
              required
              rows={2}
              maxLength={400}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat rumah / wilayah Anda"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="res-ref" className="block text-sm font-medium text-[#1C1917]">
              Mengetahui Bu Jamilah Jahit dari (Opsional)
            </label>
            <input
              id="res-ref"
              type="text"
              maxLength={120}
              value={referralSource}
              onChange={(e) => setReferralSource(e.target.value)}
              placeholder="Contoh: Rekomendasi keluarga / tetangga / pelanggan lama"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>
        </section>

        {/* Section 2: Informasi Pesanan */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#E5E0D8] pb-3">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              02. Detail Pakaian &amp; Referensi Model
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Anda tidak perlu memasukkan ukuran tubuh. Pengukuran dilakukan langsung saat kunjungan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="res-service" className="block text-sm font-medium text-[#1C1917]">
                Kategori Layanan <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="res-service"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              >
                {SERVICE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-clothing" className="block text-sm font-medium text-[#1C1917]">
                Jenis Pakaian <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="res-clothing"
                type="text"
                required
                maxLength={120}
                value={clothingType}
                onChange={(e) => setClothingType(e.target.value)}
                placeholder="Contoh: Kebaya Brokat, Kemeja Batik, Permak Celana"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="res-model" className="block text-sm font-medium text-[#1C1917]">
              Deskripsi Model / Desain atau Detail Permak <span className="text-[#B91C1C]">*</span>
            </label>
            <textarea
              id="res-model"
              required
              rows={3}
              maxLength={1000}
              value={modelDescription}
              onChange={(e) => setModelDescription(e.target.value)}
              placeholder="Jelaskan model kerah, panjang lengan, resleting, furing, atau bagian yang ingin dipermak"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="res-qty" className="block text-sm font-medium text-[#1C1917]">
                Jumlah (Pcs) <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="res-qty"
                type="number"
                min={1}
                max={500}
                step={1}
                required
                value={quantity}
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    setQuantity('');
                    return;
                  }
                  const num = Math.floor(Number(raw));
                  if (!Number.isNaN(num)) {
                    setQuantity(String(Math.max(1, Math.min(500, num))));
                  }
                }}
                onBlur={() => {
                  if (!quantity || Number(quantity) < 1) {
                    setQuantity('1');
                  }
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-color" className="block text-sm font-medium text-[#1C1917]">
                Warna Bahan
              </label>
              <input
                id="res-color"
                type="text"
                maxLength={120}
                value={fabricColor}
                onChange={(e) => setFabricColor(e.target.value)}
                placeholder="Contoh: Krem / Navy"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-provider" className="block text-sm font-medium text-[#1C1917]">
                Sumber Bahan
              </label>
              <select
                id="res-provider"
                value={fabricProvider}
                onChange={(e) => setFabricProvider(e.target.value as FabricProvider)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              >
                {FABRIC_PROVIDERS.map((fp) => (
                  <option key={fp} value={fp}>
                    {fp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="res-fabric" className="block text-sm font-medium text-[#1C1917]">
              Keterangan Bahan (Opsional)
            </label>
            <input
              id="res-fabric"
              type="text"
              maxLength={400}
              value={fabricDescription}
              onChange={(e) => setFabricDescription(e.target.value)}
              placeholder="Contoh: Katun batik 2 meter, brokat + furing satin"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="res-notes" className="block text-sm font-medium text-[#1C1917]">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              id="res-notes"
              rows={2}
              maxLength={1000}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Catatan khusus lain untuk Bu Jamilah"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          {/* Optional Reference Image Upload */}
          <div className="space-y-2 pt-1">
            <span className="block text-sm font-medium text-[#1C1917]">
              Foto Referensi Model (Opsional)
            </span>
            {referenceImage ? (
              <div className="flex items-start gap-4 p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8]">
                <img
                  src={referenceImage.dataUrl}
                  alt="Pratinjau foto referensi pakaian"
                  className="w-24 h-24 object-cover rounded-lg border border-[#E5E0D8]"
                />
                <div className="flex-1 space-y-2">
                  <p className="text-xs text-[#57534E]">
                    Foto siap dilampirkan bersama permintaan reservasi Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReferenceImage(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Foto
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-xl border border-dashed border-[#D6CFC5] bg-[#FAF9F6] text-sm text-[#57534E] hover:border-[#9A3412] hover:text-[#1C1917] cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-[#9A3412]" />
                <span>
                  {compressing ? 'Memproses gambar...' : 'Pilih Foto Referensi (JPG / PNG / WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  disabled={compressing}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </section>

        {/* Section 3: Permintaan Jadwal */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#E5E0D8] pb-3">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              03. Permintaan Jadwal Kunjungan &amp; Pengambilan
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Tanggal dan jam yang dipilih masih berupa usulan dan akan dikonfirmasi oleh Bu Jamilah.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="res-date" className="block text-sm font-medium text-[#1C1917]">
                Usulan Tanggal Kunjungan <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="res-date"
                type="date"
                required
                min={todayWita}
                value={requestedConsultationDate}
                onChange={(e) => setRequestedConsultationDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-time" className="block text-sm font-medium text-[#1C1917]">
                Usulan Jam (WITA · Maks. 21:00)
              </label>
              <TimeInput24
                id="res-time"
                maxTime="21:00"
                value={requestedConsultationTime}
                onChange={setRequestedConsultationTime}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="res-pickup" className="block text-sm font-medium text-[#1C1917]">
                Rencana Tanggal Ambil (Opsional)
              </label>
              <input
                id="res-pickup"
                type="date"
                min={requestedConsultationDate || todayWita}
                value={requestedPickupDate}
                onChange={(e) => setRequestedPickupDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono text-[#1C1917] focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F2EFE9] p-4 text-xs sm:text-sm text-[#57534E] leading-relaxed">
            Dengan mengirim formulir ini, Anda mengajukan permintaan konsultasi jahit. Bu Jamilah
            dapat menyarankan jadwal lain jika waktu yang diminta bersamaan dengan pelanggan lain.
          </div>
        </section>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl border border-[#E5E0D8] bg-white text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || compressing}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Mengirim Reservasi...' : 'Kirim Permintaan Reservasi'}
          </button>
        </div>
      </form>
    </div>
  );
}
