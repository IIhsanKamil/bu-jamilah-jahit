import type { Timestamp } from 'firebase/firestore';
import type { BusinessSettings, OrderRecord, OrderStatus, PaymentStatus } from '../types';

export const APP_TIMEZONE = 'Asia/Makassar';
export const DEFAULT_BUSINESS_ADDRESS =
  'Jl. Nahkoda, RT. 14, No.71, Kel. Bukuan, Kec. Palaran, Kota Samarinda';

export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Menunggu penentuan harga';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTodayWITA(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function getCurrentYearWITA(): number {
  const yearStr = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
  }).format(new Date());
  return Number(yearStr) || new Date().getFullYear();
}

export function getCurrentMonthPrefixWITA(): string {
  return getTodayWITA().slice(0, 7);
}

export function formatTanggalID(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Belum ditentukan';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return dateStr;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTanggalPendekID(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return dateStr;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTimestampWITA(ts: Timestamp | Date | null | undefined): string {
  if (!ts) return '—';
  const date = ts instanceof Date ? ts : typeof ts.toDate === 'function' ? ts.toDate() : null;
  if (!date) return '—';
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: APP_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date) + ' WITA'
  );
}

export function timestampToDateStringWITA(ts: Timestamp | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(ts.toDate());
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const d = parts.find((p) => p.type === 'day')?.value ?? '';
  return y && m && d ? `${y}-${m}-${d}` : '';
}

export function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string | null {
  const normalized = normalizeWhatsApp(rawPhone);
  if (!normalized || normalized.length < 9) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsUrl(
  address?: string | null,
  customMapsUrl?: string | null
): string {
  const trimmedCustom = (customMapsUrl ?? '').trim();
  if (/^https?:\/\//i.test(trimmedCustom)) {
    return trimmedCustom;
  }
  const queryAddress = (address ?? '').trim() || DEFAULT_BUSINESS_ADDRESS;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryAddress)}`;
}

export function buildCustomerTrackingUrl(orderCode: string, whatsappNumber: string): string {
  const cleanCode = orderCode.trim().toUpperCase();
  const cleanWa = normalizeWhatsApp(whatsappNumber);
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  return `${base}#/lacak?kode=${encodeURIComponent(cleanCode)}&wa=${encodeURIComponent(cleanWa)}`;
}

export function getDaysWaitingPickup(order: OrderRecord, todayWita: string): number {
  if (order.orderStatus !== 'Selesai / Siap Diambil') return 0;
  const readyDate = timestampToDateStringWITA(order.updatedAt);
  const diffReady = readyDate ? (daysBetween(readyDate, todayWita) ?? 0) : 0;
  const diffPickup = order.confirmedPickupDate
    ? (daysBetween(order.confirmedPickupDate, todayWita) ?? 0)
    : 0;
  return Math.max(0, diffReady, diffPickup);
}

export function buildCustomerBillingWaUrl(
  order: OrderRecord,
  settings: BusinessSettings
): string | null {
  const remaining =
    order.finalPrice !== null ? Math.max(0, order.finalPrice - (order.totalPaid || 0)) : null;
  const businessName = settings.businessName || 'Bu Jamilah Jahit';
  const trackingUrl = buildCustomerTrackingUrl(order.orderCode, order.whatsappNumber);
  const message = [
    `Halo ${order.customerName}, ini dari ${businessName}.`,
    `Mengingatkan untuk pelunasan pembayaran pesanan jahit Anda yang sudah diambil:`,
    `- Nomor Order: ${order.orderCode}`,
    `- Jenis Pesanan: ${order.clothingType} (${order.quantity} pcs)`,
    remaining !== null
      ? `- Sisa yang Harus Dibayar: ${formatRupiah(remaining)}`
      : '- Status Pembayaran: Belum Lunas',
    `- Lacak Pesanan: ${trackingUrl}`,
    `Mohon konfirmasinya ya. Terima kasih.`,
  ]
    .filter(Boolean)
    .join('\n');
  return buildWhatsAppUrl(order.whatsappNumber, message);
}

export function buildPickupReminderWaUrl(
  order: OrderRecord,
  settings: BusinessSettings,
  daysWaiting: number
): string | null {
  const remaining =
    order.finalPrice !== null ? Math.max(0, order.finalPrice - (order.totalPaid || 0)) : null;
  const businessName = settings.businessName || 'Bu Jamilah Jahit';
  const mapsUrl = buildGoogleMapsUrl(settings.address, settings.googleMapsUrl);
  const trackingUrl = buildCustomerTrackingUrl(order.orderCode, order.whatsappNumber);
  const message = [
    `Halo ${order.customerName}, ini dari ${businessName}.`,
    `Mengingatkan bahwa pesanan jahit Anda sudah selesai dan siap diambil sejak ${daysWaiting} hari lalu:`,
    `- Nomor Order: ${order.orderCode}`,
    `- Jenis Pesanan: ${order.clothingType} (${order.quantity} pcs)`,
    remaining !== null && remaining > 0
      ? `- Sisa yang Harus Dibayar: ${formatRupiah(remaining)}`
      : remaining === 0
        ? `- Pembayaran: Lunas`
        : '',
    `- Alamat Pengambilan (Google Maps): ${mapsUrl}`,
    `- Lacak Pesanan: ${trackingUrl}`,
    `Silakan konfirmasi jika ingin mengambil hari ini. Terima kasih.`,
  ]
    .filter(Boolean)
    .join('\n');
  return buildWhatsAppUrl(order.whatsappNumber, message);
}

export function sanitizeEmailKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export async function computeTrackingKey(
  orderCode: string,
  whatsappNumber: string
): Promise<string> {
  const normalizedCode = orderCode.trim().toUpperCase();
  const normalizedWa = normalizeWhatsApp(whatsappNumber);
  const input = `${normalizedCode}:${normalizedWa}`;
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function calculatePaymentStatus(
  finalPrice: number | null,
  totalPaid: number
): PaymentStatus {
  if (totalPaid <= 0) return 'Belum Bayar';
  if (finalPrice !== null && finalPrice > 0 && totalPaid >= finalPrice) {
    return 'Lunas';
  }
  return 'Pembayaran Sebagian / Sudah DP';
}

export function daysBetween(fromDateStr: string, toDateStr: string): number | null {
  if (!fromDateStr || !toDateStr) return null;
  const from = new Date(`${fromDateStr}T00:00:00`);
  const to = new Date(`${toDateStr}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function isOrderOverdue(
  targetDate: string,
  status: OrderStatus,
  todayWita: string
): boolean {
  if (!targetDate) return false;
  if (
    status === 'Selesai / Siap Diambil' ||
    status === 'Sudah Diambil' ||
    status === 'Dibatalkan'
  ) {
    return false;
  }
  return targetDate < todayWita;
}

export function isOrderNearingDeadline(
  targetDate: string,
  status: OrderStatus,
  todayWita: string
): boolean {
  if (!targetDate) return false;
  if (
    status === 'Selesai / Siap Diambil' ||
    status === 'Sudah Diambil' ||
    status === 'Dibatalkan'
  ) {
    return false;
  }
  const diff = daysBetween(todayWita, targetDate);
  return diff !== null && diff >= 0 && diff <= 3;
}

export function getStatusTone(status: OrderStatus): {
  textClass: string;
  dotClass: string;
  stageLabel: string;
} {
  if (status === 'Dibatalkan') {
    return {
      textClass: 'text-[#B91C1C]',
      dotClass: 'bg-[#B91C1C]',
      stageLabel: 'Dibatalkan',
    };
  }
  if (status === 'Sudah Diambil' || status === 'Selesai / Siap Diambil') {
    return {
      textClass: 'text-[#15803D]',
      dotClass: 'bg-[#15803D]',
      stageLabel: 'Selesai',
    };
  }
  if (
    status === 'Pesanan Masuk' ||
    status === 'Menunggu Konfirmasi' ||
    status === 'Perlu Diskusi'
  ) {
    return {
      textClass: 'text-[#B45309]',
      dotClass: 'bg-[#B45309]',
      stageLabel: 'Reservasi',
    };
  }
  return {
    textClass: 'text-[#9A3412]',
    dotClass: 'bg-[#9A3412]',
    stageLabel: 'Proses',
  };
}

export function getPaymentStatusColor(status: PaymentStatus): string {
  if (status === 'Lunas') return 'text-[#15803D]';
  if (status === 'Pembayaran Sebagian / Sudah DP') return 'text-[#B45309]';
  return 'text-[#57534E]';
}

export function generateDocId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

/**
 * Mengompresi foto referensi unggahan pelanggan agar ringan (< 150KB)
 * dan tervalidasi MIME type-nya (JPEG/PNG/WebP).
 */
export async function compressReferenceImage(
  file: File
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format gambar harus JPG, PNG, atau WebP.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 8 MB sebelum kompresi).');
  }

  const imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal memuat file gambar.'));
    reader.readAsDataURL(file);
  });

  const maxSide = 640;
  let { width, height } = imageBitmap;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');
  ctx.drawImage(imageBitmap, 0, 0, width, height);

  let quality = 0.72;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > 180000 && quality > 0.3) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > 195000) {
    throw new Error('Gambar masih terlalu besar. Pilih foto dengan ukuran lebih kecil.');
  }

  return { dataUrl, mimeType: 'image/jpeg' };
}
