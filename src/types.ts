import type { Timestamp } from 'firebase/firestore';

export type ServiceType =
  | 'Baju'
  | 'Celana'
  | 'Seragam'
  | 'Kebaya'
  | 'Gamis'
  | 'Permak Pakaian'
  | 'Lainnya';

export const SERVICE_TYPES: ServiceType[] = [
  'Baju',
  'Celana',
  'Seragam',
  'Kebaya',
  'Gamis',
  'Permak Pakaian',
  'Lainnya',
];

export type FabricProvider = 'Pelanggan' | 'Penjahit' | 'Diskusi Saat Konsultasi';

export const FABRIC_PROVIDERS: FabricProvider[] = [
  'Pelanggan',
  'Penjahit',
  'Diskusi Saat Konsultasi',
];

export type OrderStatus =
  | 'Pesanan Masuk'
  | 'Menunggu Konfirmasi'
  | 'Perlu Diskusi'
  | 'Jadwal Konsultasi Dikonfirmasi'
  | 'Menunggu Konsultasi / Pengukuran'
  | 'Pesanan Disetujui'
  | 'Persiapan Bahan'
  | 'Pemrosesan Bahan'
  | 'Penjahitan dan Pemasangan Aksesori'
  | 'Packing'
  | 'Selesai / Siap Diambil'
  | 'Sudah Diambil'
  | 'Dibatalkan';

export const RESERVATION_STATUSES: OrderStatus[] = [
  'Pesanan Masuk',
  'Menunggu Konfirmasi',
  'Perlu Diskusi',
  'Jadwal Konsultasi Dikonfirmasi',
  'Menunggu Konsultasi / Pengukuran',
];

export const PRODUCTION_STATUSES: OrderStatus[] = [
  'Pesanan Disetujui',
  'Persiapan Bahan',
  'Pemrosesan Bahan',
  'Penjahitan dan Pemasangan Aksesori',
  'Packing',
  'Selesai / Siap Diambil',
  'Sudah Diambil',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  ...RESERVATION_STATUSES,
  ...PRODUCTION_STATUSES,
  'Dibatalkan',
];

export const TERMINAL_STATUSES: OrderStatus[] = ['Sudah Diambil', 'Dibatalkan'];

export type PaymentStatus = 'Belum Bayar' | 'Pembayaran Sebagian / Sudah DP' | 'Lunas';

export type PaymentType = 'DP' | 'Pembayaran Sebagian' | 'Pelunasan';

export type AppointmentType = 'Konsultasi' | 'Pengukuran' | 'Pengambilan';

export type AppointmentStatus =
  | 'Menunggu Konfirmasi'
  | 'Dikonfirmasi'
  | 'Usulan Alternatif'
  | 'Selesai'
  | 'Dibatalkan';

export type StaffRole = 'owner' | 'staff';

export const COMMON_MEASUREMENTS: string[] = [
  'Lingkar Badan',
  'Lebar Dada',
  'Lebar Punggung',
  'Lingkar Pinggang',
  'Panjang Lengan',
  'Panjang Baju',
  'Panjang Rok / Celana / Gamis',
  'Lebar Lengan',
  'Lebar Ankle / Celana',
  'Mistak',
];

export interface BusinessSettings {
  businessName: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  description: string;
  address: string;
  whatsappNumber: string;
  operatingHours: string;
  sinceYear: string;
  googleMapsUrl?: string;
  updatedAt?: Timestamp;
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'Bu Jamilah Jahit',
  welcomeTitle: 'Jahitan Rapi, Nyaman Dipakai, Dikerjakan Sepenuh Hati',
  welcomeSubtitle:
    'Melayani jahit baju, kebaya, gamis, celana, seragam, hingga permak pakaian sejak 2002. Ajukan reservasi kunjungan dari rumah tanpa antre.',
  description:
    'Bu Jamilah Jahit adalah usaha jahit rumahan yang telah dipercaya pelanggan secara turun-temurun sejak tahun 2002. Setiap pakaian diukur langsung dan dikerjakan dengan teliti mengikuti model, bahan, serta kenyamanan pemakainya.',
  address: '',
  whatsappNumber: '',
  operatingHours: 'Senin – Sabtu, 09.00 – 17.00 WITA (Konsultasi berdasarkan janji temu)',
  sinceYear: '2002',
  googleMapsUrl: '',
};

export interface StaffUser {
  uid: string;
  fullName: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StaffInvite {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  trackingKey: string;
  customerKey: string;
  customerName: string;
  whatsappNumber: string;
  address: string;
  referralSource: string;
  serviceType: ServiceType;
  clothingType: string;
  modelDescription: string;
  quantity: number;
  fabricDescription: string;
  fabricColor: string;
  fabricProvider: FabricProvider;
  additionalNotes: string;
  hasReferenceImage: boolean;
  requestedConsultationDate: string;
  requestedConsultationTime: string;
  requestedPickupDate: string;
  confirmedConsultationDate: string;
  confirmedConsultationTime: string;
  confirmedPickupDate: string;
  expectedCompletionDate: string;
  scheduleChangeReason: string;
  finalPrice: number | null;
  totalPaid: number;
  paymentStatus: PaymentStatus;
  paymentNotes: string;
  orderStatus: OrderStatus;
  latestProgressNote: string;
  privateAdminNotes: string;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderAttachment {
  dataUrl: string;
  mimeType: string;
  createdAt?: Timestamp;
}

export interface AppointmentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  clothingType: string;
  appointmentType: AppointmentType;
  requestedDate: string;
  requestedTime: string;
  confirmedDate: string;
  confirmedTime: string;
  appointmentStatus: AppointmentStatus;
  notes: string;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MeasurementRecord {
  id: string;
  orderId: string;
  orderCode: string;
  customerKey: string;
  clothingType: string;
  measurementName: string;
  measurementValue: string;
  measurementUnit: string;
  notes: string;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StatusHistoryRecord {
  id: string;
  orderId: string;
  orderCode: string;
  previousStatus: string;
  newStatus: OrderStatus;
  statusNote: string;
  updatedByName: string;
  updatedByUid: string;
  isSample: boolean;
  createdAt?: Timestamp;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  paymentType: PaymentType;
  amount: number;
  paymentMethod: 'Tunai';
  receiptNumber: string;
  paymentDate: string;
  notes: string;
  recordedByName: string;
  recordedByUid: string;
  isSample: boolean;
  createdAt?: Timestamp;
}

export interface PublicTrackingRecord {
  orderId: string;
  orderCode: string;
  customerName: string;
  serviceType: ServiceType;
  clothingType: string;
  modelDescription: string;
  quantity: number;
  finalPrice: number | null;
  totalPaid: number;
  paymentStatus: PaymentStatus;
  requestedConsultationDate: string;
  requestedConsultationTime: string;
  confirmedConsultationDate: string;
  confirmedConsultationTime: string;
  requestedPickupDate: string;
  confirmedPickupDate: string;
  expectedCompletionDate: string;
  scheduleChangeReason: string;
  orderStatus: OrderStatus;
  latestProgressNote: string;
  isSample: boolean;
  updatedAt?: Timestamp;
}
