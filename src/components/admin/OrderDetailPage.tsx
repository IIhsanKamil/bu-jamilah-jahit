import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
  Ruler,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { TimeInput24 } from '../TimeInput24';
import {
  addMeasurementRecord,
  copyMeasurementsToOrder,
  deleteCashPayment,
  deleteMeasurementRecord,
  fetchOrderReferenceImage,
  recordCashPayment,
  subscribeCustomerMeasurements,
  subscribeOrderById,
  subscribeOrderPayments,
  subscribeOrderStatusHistory,
  updateMeasurementRecord,
  updateOrderBasicInfo,
  updateOrderFinalPrice,
  updateOrderSchedule,
  updateOrderStatus,
} from '../../lib/firestoreService';
import {
  buildCustomerTrackingUrl,
  buildWhatsAppUrl,
  formatRupiah,
  formatTanggalID,
  formatTimestampWITA,
  getPaymentStatusColor,
  getStatusTone,
  getTodayWITA,
} from '../../lib/utils';
import {
  ALL_ORDER_STATUSES,
  COMMON_MEASUREMENTS,
  FABRIC_PROVIDERS,
  SERVICE_TYPES,
  TERMINAL_STATUSES,
  type AppointmentRecord,
  type BusinessSettings,
  type FabricProvider,
  type MeasurementRecord,
  type OrderAttachment,
  type OrderRecord,
  type OrderStatus,
  type PaymentRecord,
  type PaymentType,
  type ServiceType,
  type StatusHistoryRecord,
} from '../../types';
import { useToast } from '../Toast';
import { PrintModal } from './PrintModal';

interface OrderDetailPageProps {
  orderId: string;
  settings: BusinessSettings;
  allAppointments: AppointmentRecord[];
  onBack: () => void;
}

export function OrderDetailPage({
  orderId,
  settings,
  allAppointments,
  onBack,
}: OrderDetailPageProps) {
  const { user, staffProfile, isOwner } = useAuth();
  const { showToast } = useToast();

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [referenceImage, setReferenceImage] = useState<OrderAttachment | null>(null);
  const [customerMeasurements, setCustomerMeasurements] = useState<MeasurementRecord[]>([]);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryRecord[]>([]);
  const [orderPayments, setOrderPayments] = useState<PaymentRecord[]>([]);

  // Editable Info Form
  const [editingInfo, setEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({
    customerName: '',
    whatsappNumber: '',
    address: '',
    serviceType: 'Baju' as ServiceType,
    clothingType: '',
    modelDescription: '',
    quantity: '1',
    fabricDescription: '',
    fabricColor: '',
    fabricProvider: 'Pelanggan' as FabricProvider,
    additionalNotes: '',
    privateAdminNotes: '',
  });

  // Schedule Form
  const [scheduleForm, setScheduleForm] = useState({
    confirmedConsultationDate: '',
    confirmedConsultationTime: '',
    confirmedPickupDate: '',
    expectedCompletionDate: '',
    scheduleChangeReason: '',
  });
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Measurements Form
  const [newMeasureName, setNewMeasureName] = useState(COMMON_MEASUREMENTS[0]);
  const [customMeasureName, setCustomMeasureName] = useState('');
  const [newMeasureValue, setNewMeasureValue] = useState('');
  const [newMeasureUnit, setNewMeasureUnit] = useState('cm');
  const [newMeasureNotes, setNewMeasureNotes] = useState('');
  const [editingMeasureId, setEditingMeasureId] = useState<string | null>(null);
  const [editMeasureVal, setEditMeasureVal] = useState('');
  const [editMeasureNotes, setEditMeasureNotes] = useState('');

  // Pricing & Optional Cash Payments
  const [finalPriceInput, setFinalPriceInput] = useState('');
  const [paymentNotesInput, setPaymentNotesInput] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);

  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payType, setPayType] = useState<PaymentType>('DP');
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayWITA());
  const [payNotes, setPayNotes] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  // Status Progress Update
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Pesanan Masuk');
  const [progressNote, setProgressNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Print Modal
  const [printState, setPrintState] = useState<{
    mode: 'label' | 'receipt';
    payment?: PaymentRecord | null;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubOrder = subscribeOrderById(orderId, (data) => {
      setOrder(data);
      setLoading(false);
      if (data) {
        setInfoForm({
          customerName: data.customerName,
          whatsappNumber: data.whatsappNumber,
          address: data.address,
          serviceType: data.serviceType,
          clothingType: data.clothingType,
          modelDescription: data.modelDescription,
          quantity: String(data.quantity),
          fabricDescription: data.fabricDescription,
          fabricColor: data.fabricColor,
          fabricProvider: data.fabricProvider,
          additionalNotes: data.additionalNotes,
          privateAdminNotes: data.privateAdminNotes,
        });
        setScheduleForm({
          confirmedConsultationDate: data.confirmedConsultationDate,
          confirmedConsultationTime: data.confirmedConsultationTime,
          confirmedPickupDate: data.confirmedPickupDate,
          expectedCompletionDate: data.expectedCompletionDate,
          scheduleChangeReason: data.scheduleChangeReason,
        });
        setFinalPriceInput(data.finalPrice !== null ? String(data.finalPrice) : '');
        setPaymentNotesInput(data.paymentNotes || '');
        setNextStatus(data.orderStatus);
      }
    });

    const unsubHist = subscribeOrderStatusHistory(orderId, setStatusHistory);
    let unsubPay: (() => void) | undefined;
    if (isOwner) {
      unsubPay = subscribeOrderPayments(orderId, setOrderPayments);
    }

    return () => {
      unsubOrder();
      unsubHist();
      unsubPay?.();
    };
  }, [orderId, isOwner]);

  useEffect(() => {
    if (!order) return;
    const unsubMsr = subscribeCustomerMeasurements(order.customerKey, setCustomerMeasurements);
    if (order.hasReferenceImage) {
      void fetchOrderReferenceImage(order.id).then(setReferenceImage);
    } else {
      setReferenceImage(null);
    }
    return () => unsubMsr();
  }, [order?.id, order?.customerKey, order?.hasReferenceImage]);

  const currentOrderMeasurements = useMemo(
    () => customerMeasurements.filter((m) => m.orderId === orderId),
    [customerMeasurements, orderId]
  );

  const historicalMeasurementsByOrder = useMemo(() => {
    const map = new Map<
      string,
      { orderCode: string; clothingType: string; items: MeasurementRecord[] }
    >();
    for (const m of customerMeasurements) {
      if (m.orderId === orderId) continue;
      const existing = map.get(m.orderId);
      if (existing) {
        existing.items.push(m);
      } else {
        map.set(m.orderId, {
          orderCode: m.orderCode,
          clothingType: m.clothingType,
          items: [m],
        });
      }
    }
    return Array.from(map.values());
  }, [customerMeasurements, orderId]);

  const overlappingAppointments = useMemo(() => {
    if (!scheduleForm.confirmedConsultationDate || !scheduleForm.confirmedConsultationTime) {
      return [];
    }
    return allAppointments.filter(
      (a) =>
        a.orderId !== orderId &&
        a.appointmentStatus === 'Dikonfirmasi' &&
        a.confirmedDate === scheduleForm.confirmedConsultationDate &&
        a.confirmedTime === scheduleForm.confirmedConsultationTime
    );
  }, [
    allAppointments,
    orderId,
    scheduleForm.confirmedConsultationDate,
    scheduleForm.confirmedConsultationTime,
  ]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-white border border-[#E5E0D8] animate-pulse" />
        <div className="h-64 rounded-2xl bg-white border border-[#E5E0D8] animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center space-y-4">
        <p className="text-base font-semibold text-[#1C1917]">Pesanan tidak ditemukan</p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium"
        >
          Kembali ke Daftar Pesanan
        </button>
      </div>
    );
  }

  const isTerminalForStaff = !isOwner && TERMINAL_STATUSES.includes(order.orderStatus);
  const remainingBalance =
    order.finalPrice !== null ? Math.max(0, order.finalPrice - (order.totalPaid || 0)) : null;

  const businessDisplayName = settings.businessName || 'Bu Jamilah Jahit';
  const amountDueLine =
    remainingBalance === null
      ? ''
      : remainingBalance === 0
        ? `- Harga yang Harus Dibayar: Rp 0 (Lunas)`
        : (order.totalPaid || 0) > 0
          ? `- Harga yang Harus Dibayar: ${formatRupiah(remainingBalance)} (Sudah dibayar ${formatRupiah(order.totalPaid)} dari total ${formatRupiah(order.finalPrice!)})`
          : `- Harga yang Harus Dibayar: ${formatRupiah(remainingBalance)}`;

  const trackingUrl = buildCustomerTrackingUrl(order.orderCode, order.whatsappNumber);
  const customerWaMessage = [
    `Halo ${order.customerName}, ini dari ${businessDisplayName}.`,
    `Berikut informasi terbaru pesanan Anda:`,
    `- Nomor Order: ${order.orderCode}`,
    `- Nama Pelanggan: ${order.customerName}`,
    `- Jenis Pesanan: ${order.clothingType} (${order.quantity} pcs)`,
    `- Status Terbaru: ${order.orderStatus}`,
    order.latestProgressNote ? `- Catatan Progres: ${order.latestProgressNote}` : '',
    order.confirmedConsultationDate
      ? `- Jadwal Konsultasi: ${formatTanggalID(order.confirmedConsultationDate)} pukul ${order.confirmedConsultationTime || '-'} WITA`
      : '',
    order.confirmedPickupDate
      ? `- Jadwal Pengambilan: ${formatTanggalID(order.confirmedPickupDate)}`
      : '',
    amountDueLine,
    `- Lacak Pesanan Langsung: ${trackingUrl}`,
    'Terima kasih.',
  ]
    .filter(Boolean)
    .join('\n');

  const customerWaUrl = buildWhatsAppUrl(order.whatsappNumber, customerWaMessage);

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateOrderBasicInfo(order, {
        ...infoForm,
        quantity: Number(infoForm.quantity) || 1,
      });
      setEditingInfo(false);
      showToast('Informasi pesanan berhasil diperbarui.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui info pesanan.', 'error');
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      await updateOrderSchedule(order, scheduleForm);
      showToast('Jadwal pesanan berhasil disimpan dan tampil di pelacakan pelanggan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan jadwal.', 'error');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleAddMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newMeasureName === '__custom__' ? customMeasureName.trim() : newMeasureName;
    if (!label || !newMeasureValue.trim()) {
      showToast('Isi nama bagian ukuran dan nilainya.', 'error');
      return;
    }
    try {
      await addMeasurementRecord({
        order,
        measurementName: label,
        measurementValue: newMeasureValue.trim(),
        measurementUnit: newMeasureUnit.trim() || 'cm',
        notes: newMeasureNotes.trim(),
      });
      setNewMeasureValue('');
      setNewMeasureNotes('');
      setCustomMeasureName('');
      showToast('Ukuran berhasil ditambahkan.');
    } catch {
      showToast('Gagal menyimpan ukuran.', 'error');
    }
  };

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrice(true);
    try {
      const parsed = finalPriceInput.trim() === '' ? null : Number(finalPriceInput.replace(/\D/g, ''));
      await updateOrderFinalPrice(order, parsed, paymentNotesInput);
      showToast('Harga final berhasil disimpan.');
    } catch {
      showToast('Gagal menyimpan harga final.', 'error');
    } finally {
      setSavingPrice(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numeric = Number(payAmount.replace(/\D/g, ''));
    if (!numeric || numeric <= 0) {
      showToast('Masukkan nominal pembayaran yang valid.', 'error');
      return;
    }
    setSavingPayment(true);
    try {
      const { receiptNumber } = await recordCashPayment({
        order,
        existingPayments: orderPayments,
        paymentType: payType,
        amount: numeric,
        paymentDate: payDate,
        notes: payNotes,
        actor: { uid: user.uid, name: staffProfile?.fullName || 'Pemilik' },
      });
      setPayAmount('');
      setPayNotes('');
      setShowAddPayment(false);
      showToast(`Pembayaran tunai dicatat (${receiptNumber}).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencatat pembayaran.', 'error');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingStatus(true);
    try {
      await updateOrderStatus(order, nextStatus, progressNote, {
        uid: user.uid,
        name: staffProfile?.fullName || 'Pengelola',
      });
      setProgressNote('');
      showToast(`Status diperbarui ke "${nextStatus}".`);
    } catch {
      showToast('Gagal memperbarui status pesanan.', 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-lg font-semibold text-[#9A3412] tabular-nums">
              {order.orderCode}
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
              {order.customerName}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#57534E]">
            {order.clothingType} · {order.quantity} pcs ·{' '}
            <span className={`font-semibold ${getStatusTone(order.orderStatus).textClass}`}>
              {order.orderStatus}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {customerWaUrl ? (
            <a
              href={customerWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Kirim WA
            </a>
          ) : (
            <button
              type="button"
              disabled
              title="Nomor WhatsApp pelanggan belum valid"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D]/40 text-white text-sm font-medium cursor-not-allowed whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Kirim WA
            </button>
          )}
          <button
            type="button"
            onClick={() => setPrintState({ mode: 'label' })}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#E5E0D8] bg-white text-sm font-medium text-[#1C1917] hover:bg-[#F2EFE9] whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#9A3412]" />
            Cetak Label
          </button>
        </div>
      </div>

      {/* Section 1 & 2: Customer Info & Order Info */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
          <h3 className="text-base font-semibold text-[#1C1917] font-sans">
            01 &amp; 02. Informasi Pelanggan &amp; Detail Pesanan
          </h3>
          {isOwner && !editingInfo && (
            <button
              type="button"
              onClick={() => setEditingInfo(true)}
              className="text-xs font-medium text-[#9A3412] hover:underline min-h-[36px] px-2"
            >
              Ubah Info
            </button>
          )}
        </div>

        {editingInfo && isOwner ? (
          <form onSubmit={handleSaveInfo} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Nama Pelanggan</label>
                <input
                  type="text"
                  required
                  value={infoForm.customerName}
                  onChange={(e) => setInfoForm({ ...infoForm, customerName: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">No. WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={infoForm.whatsappNumber}
                  onChange={(e) => setInfoForm({ ...infoForm, whatsappNumber: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Alamat</label>
              <input
                type="text"
                required
                value={infoForm.address}
                onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Kategori</label>
                <select
                  value={infoForm.serviceType}
                  onChange={(e) =>
                    setInfoForm({ ...infoForm, serviceType: e.target.value as ServiceType })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  {SERVICE_TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Jenis Pakaian</label>
                <input
                  type="text"
                  required
                  value={infoForm.clothingType}
                  onChange={(e) => setInfoForm({ ...infoForm, clothingType: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Jumlah (pcs)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={infoForm.quantity}
                  onChange={(e) => setInfoForm({ ...infoForm, quantity: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Deskripsi Model</label>
              <textarea
                rows={3}
                required
                value={infoForm.modelDescription}
                onChange={(e) => setInfoForm({ ...infoForm, modelDescription: e.target.value })}
                className="w-full p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Bahan</label>
                <input
                  type="text"
                  value={infoForm.fabricDescription}
                  onChange={(e) => setInfoForm({ ...infoForm, fabricDescription: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Warna Bahan</label>
                <input
                  type="text"
                  value={infoForm.fabricColor}
                  onChange={(e) => setInfoForm({ ...infoForm, fabricColor: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Sumber Bahan</label>
                <select
                  value={infoForm.fabricProvider}
                  onChange={(e) =>
                    setInfoForm({ ...infoForm, fabricProvider: e.target.value as FabricProvider })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  {FABRIC_PROVIDERS.map((fp) => (
                    <option key={fp} value={fp}>
                      {fp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Catatan Pelanggan</label>
              <textarea
                rows={2}
                value={infoForm.additionalNotes}
                onChange={(e) => setInfoForm({ ...infoForm, additionalNotes: e.target.value })}
                className="w-full p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">
                Catatan Internal Penjahit (Privat — Tidak Tampil ke Pelanggan)
              </label>
              <textarea
                rows={2}
                value={infoForm.privateAdminNotes}
                onChange={(e) => setInfoForm({ ...infoForm, privateAdminNotes: e.target.value })}
                className="w-full p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingInfo(false)}
                className="min-h-[42px] px-4 rounded-xl border border-[#E5E0D8] text-sm text-[#57534E]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
              >
                <Save className="w-4 h-4" />
                Simpan Perubahan
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2.5">
              <div>
                <p className="text-xs text-[#57534E]">Nama &amp; WhatsApp</p>
                <p className="font-medium text-[#1C1917]">
                  {order.customerName} · <span className="font-mono">{order.whatsappNumber}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-[#57534E]">Alamat</p>
                <p className="text-[#1C1917]">{order.address}</p>
              </div>
              {order.referralSource && (
                <div>
                  <p className="text-xs text-[#57534E]">Sumber Info</p>
                  <p className="text-[#1C1917]">{order.referralSource}</p>
                </div>
              )}
              {order.privateAdminNotes && (
                <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8]">
                  <p className="text-xs font-semibold text-[#57534E]">Catatan Internal (Privat)</p>
                  <p className="text-sm text-[#1C1917] mt-0.5">{order.privateAdminNotes}</p>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div>
                <p className="text-xs text-[#57534E]">Layanan &amp; Jenis Pakaian</p>
                <p className="font-medium text-[#1C1917]">
                  {order.serviceType} — {order.clothingType} ({order.quantity} pcs)
                </p>
              </div>
              <div>
                <p className="text-xs text-[#57534E]">Model / Desain</p>
                <p className="text-[#1C1917] leading-relaxed">{order.modelDescription}</p>
              </div>
              <div>
                <p className="text-xs text-[#57534E]">Bahan &amp; Warna</p>
                <p className="text-[#1C1917]">
                  {[order.fabricDescription, order.fabricColor, `Sumber: ${order.fabricProvider}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              {order.additionalNotes && (
                <div>
                  <p className="text-xs text-[#57534E]">Catatan Pelanggan</p>
                  <p className="text-[#1C1917]">{order.additionalNotes}</p>
                </div>
              )}
              {referenceImage && (
                <div className="pt-2">
                  <p className="text-xs text-[#57534E] mb-1.5">Foto Referensi Model</p>
                  <img
                    src={referenceImage.dataUrl}
                    alt="Referensi model dari pelanggan"
                    className="max-h-56 rounded-xl border border-[#E5E0D8] object-contain bg-[#FAF9F6]"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Reservation & Schedule */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#E5E0D8] pb-3">
          <h3 className="text-base font-semibold text-[#1C1917] font-sans">
            03. Jadwal Konsultasi, Target Selesai &amp; Pengambilan
          </h3>
          <p className="text-xs text-[#57534E] mt-0.5">
            Usulan pelanggan: Kunjungan {formatTanggalID(order.requestedConsultationDate)}
            {order.requestedConsultationTime ? ` · ${order.requestedConsultationTime} WITA` : ''}
            {order.requestedPickupDate
              ? ` | Rencana ambil: ${formatTanggalID(order.requestedPickupDate)}`
              : ''}
          </p>
        </div>

        {overlappingAppointments.length > 0 && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#B45309]/10 border border-[#B45309]/30 text-sm text-[#B45309]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Peringatan Jadwal Bersamaan</p>
              <p className="text-xs mt-0.5 text-[#1C1917]">
                Ada {overlappingAppointments.length} janji temu terkonfirmasi lain di tanggal &amp;
                jam yang sama ({overlappingAppointments.map((a) => a.customerName).join(', ')}).
                Anda tetap bebas menentukan apakah jadwal ini memungkinkan.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSaveSchedule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">
                Tanggal Konsultasi Dikonfirmasi
              </label>
              <input
                type="date"
                disabled={!isOwner}
                value={scheduleForm.confirmedConsultationDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, confirmedConsultationDate: e.target.value })
                }
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono disabled:opacity-70"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Jam Konsultasi (WITA)</label>
              <TimeInput24
                disabled={!isOwner}
                value={scheduleForm.confirmedConsultationTime}
                onChange={(val) =>
                  setScheduleForm({ ...scheduleForm, confirmedConsultationTime: val })
                }
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Target Selesai</label>
              <input
                type="date"
                disabled={!isOwner}
                value={scheduleForm.expectedCompletionDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, expectedCompletionDate: e.target.value })
                }
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono disabled:opacity-70"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">
                Tanggal Ambil Dikonfirmasi
              </label>
              <input
                type="date"
                disabled={!isOwner}
                value={scheduleForm.confirmedPickupDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, confirmedPickupDate: e.target.value })
                }
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono disabled:opacity-70"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">
              Catatan / Alasan Perubahan Jadwal (Tampil ke Pelanggan di Halaman Lacak)
            </label>
            <input
              type="text"
              disabled={!isOwner}
              value={scheduleForm.scheduleChangeReason}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, scheduleChangeReason: e.target.value })
              }
              placeholder="Wajib diisi jika mengubah target selesai (misal: penyesuaian furing tambahan)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm disabled:opacity-70"
            />
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2">
              {order.requestedConsultationDate && !scheduleForm.confirmedConsultationDate && (
                <button
                  type="button"
                  onClick={() =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      confirmedConsultationDate: order.requestedConsultationDate,
                      confirmedConsultationTime: order.requestedConsultationTime || '10:00',
                    }))
                  }
                  className="min-h-[42px] px-4 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-xs font-medium text-[#1C1917] hover:bg-[#F2EFE9]"
                >
                  Pakai Usulan Pelanggan
                </button>
              )}
              <button
                type="submit"
                disabled={savingSchedule}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal'}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Section 4: Measurements per Order + Historical Measurements */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E5E0D8] pb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917] font-sans inline-flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#9A3412]" />
              04. Catatan Ukuran Pakaian (Privat — Khusus Penjahit)
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Ukuran tersimpan khusus untuk pesanan {order.orderCode} dan tidak pernah ditampilkan
              ke pelanggan.
            </p>
          </div>
        </div>

        {/* Current Order Measurements */}
        {currentOrderMeasurements.length === 0 ? (
          <p className="text-sm text-[#78716C]">
            Belum ada ukuran dicatat untuk pesanan ini. Masukkan setelah pelanggan diukur langsung.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] rounded-xl overflow-hidden">
            {currentOrderMeasurements.map((m) => (
              <div key={m.id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {editingMeasureId === m.id && isOwner ? (
                  <div className="flex-1 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#1C1917] min-w-[140px]">
                      {m.measurementName}
                    </span>
                    <input
                      type="text"
                      value={editMeasureVal}
                      onChange={(e) => setEditMeasureVal(e.target.value)}
                      className="w-24 min-h-[38px] px-2.5 rounded-lg border border-[#E5E0D8] text-sm font-mono"
                    />
                    <input
                      type="text"
                      value={editMeasureNotes}
                      onChange={(e) => setEditMeasureNotes(e.target.value)}
                      placeholder="Catatan"
                      className="flex-1 min-w-[140px] min-h-[38px] px-2.5 rounded-lg border border-[#E5E0D8] text-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMeasurementRecord(m.id, {
                          measurementName: m.measurementName,
                          measurementValue: editMeasureVal,
                          measurementUnit: m.measurementUnit,
                          notes: editMeasureNotes,
                        });
                        setEditingMeasureId(null);
                        showToast('Ukuran diperbarui.');
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-[#9A3412] text-white text-xs font-medium"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMeasureId(null)}
                      className="min-h-[38px] px-2 text-xs text-[#57534E]"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-medium text-[#1C1917]">{m.measurementName}</p>
                      {m.notes && <p className="text-xs text-[#57534E] mt-0.5">{m.notes}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-semibold text-[#1C1917] tabular-nums">
                        {m.measurementValue} {m.measurementUnit}
                      </span>
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMeasureId(m.id);
                              setEditMeasureVal(m.measurementValue);
                              setEditMeasureNotes(m.notes);
                            }}
                            className="text-xs text-[#9A3412] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteMeasurementRecord(m.id);
                              showToast('Ukuran dihapus.');
                            }}
                            aria-label={`Hapus ukuran ${m.measurementName}`}
                            className="text-[#78716C] hover:text-[#B91C1C] p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Add Measurement Row (Owner) */}
        {isOwner && (
          <form
            onSubmit={handleAddMeasurement}
            className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] space-y-3"
          >
            <p className="text-xs font-semibold text-[#1C1917]">Tambah Ukuran / Catatan Permak</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-4">
                <select
                  value={newMeasureName}
                  onChange={(e) => setNewMeasureName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
                >
                  {COMMON_MEASUREMENTS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="__custom__">+ Bagian Kustom / Permak Lainnya</option>
                </select>
              </div>

              {newMeasureName === '__custom__' && (
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    required
                    value={customMeasureName}
                    onChange={(e) => setCustomMeasureName(e.target.value)}
                    placeholder="Nama ukuran / permak"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
                  />
                </div>
              )}

              <div className={newMeasureName === '__custom__' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                <input
                  type="text"
                  required
                  value={newMeasureValue}
                  onChange={(e) => setNewMeasureValue(e.target.value)}
                  placeholder="Nilai (misal: 96)"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={newMeasureUnit}
                  onChange={(e) => setNewMeasureUnit(e.target.value)}
                  placeholder="cm"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm font-mono"
                />
              </div>

              <div className={newMeasureName === '__custom__' ? 'sm:col-span-12' : 'sm:col-span-3'}>
                <input
                  type="text"
                  value={newMeasureNotes}
                  onChange={(e) => setNewMeasureNotes(e.target.value)}
                  placeholder="Catatan (opsional, misal: longgarkan 2cm)"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#1C1917] text-white text-xs font-medium hover:bg-[#292524]"
            >
              <Plus className="w-4 h-4" />
              Tambah Ukuran
            </button>
          </form>
        )}

        {/* Historical Measurements from Previous Orders of Same Customer */}
        {historicalMeasurementsByOrder.length > 0 && (
          <div className="pt-3 border-t border-[#E5E0D8] space-y-3">
            <p className="text-xs font-semibold text-[#57534E]">
              Riwayat Ukuran Pelanggan dari Pesanan Sebelumnya (Arsip — Tidak Tertimpa)
            </p>
            <div className="space-y-3">
              {historicalMeasurementsByOrder.map((hist) => (
                <div
                  key={hist.orderCode}
                  className="p-4 rounded-xl bg-[#F2EFE9]/70 border border-[#E5E0D8] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      <span className="font-mono text-[#9A3412]">{hist.orderCode}</span> ·{' '}
                      {hist.clothingType}
                    </p>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={async () => {
                          await copyMeasurementsToOrder(order, hist.items);
                          showToast(`Ukuran dari ${hist.orderCode} disalin ke pesanan ini.`);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A3412] hover:underline"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin ke Pesanan Ini
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#57534E]">
                    {hist.items.map((item) => (
                      <span key={item.id}>
                        {item.measurementName}:{' '}
                        <strong className="font-mono text-[#1C1917]">
                          {item.measurementValue} {item.measurementUnit}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Section 5: Final Price (Owner Required) & Optional Cash Payments */}
      {isOwner && (
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#E5E0D8] pb-3">
            <h3 className="text-base font-semibold text-[#1C1917] font-sans">
              05. Harga Final &amp; Pembayaran Tunai (Opsional)
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Masukkan harga final langsung setelah konsultasi. Pencatatan DP atau pembayaran tunai
              bersifat opsional — tidak perlu diisi jika belum ada DP.
            </p>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8]">
            <div>
              <p className="text-xs text-[#57534E]">Harga Final</p>
              <p className="font-mono text-lg font-semibold text-[#1C1917] mt-0.5 tabular-nums">
                {formatRupiah(order.finalPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Total Tunai Diterima</p>
              <p className="font-mono text-lg font-semibold text-[#15803D] mt-0.5 tabular-nums">
                {formatRupiah(order.totalPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Sisa Tagihan ({order.paymentStatus})</p>
              <p
                className={`font-mono text-lg font-semibold mt-0.5 tabular-nums ${getPaymentStatusColor(
                  order.paymentStatus
                )}`}
              >
                {remainingBalance !== null ? formatRupiah(remainingBalance) : '—'}
              </p>
            </div>
          </div>

          {/* Final Price Form */}
          <form onSubmit={handleSavePrice} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4 space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Harga Final (Rp)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={finalPriceInput}
                onChange={(e) => setFinalPriceInput(e.target.value)}
                placeholder="Contoh: 250000"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>
            <div className="sm:col-span-5 space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">
                Catatan Harga / Pembayaran (Opsional)
              </label>
              <input
                type="text"
                value={paymentNotesInput}
                onChange={(e) => setPaymentNotesInput(e.target.value)}
                placeholder="Contoh: Pelunasan saat pengambilan"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm focus:bg-white focus:outline-none focus:border-[#9A3412]"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={savingPrice}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60"
              >
                {savingPrice ? 'Menyimpan...' : 'Simpan Harga'}
              </button>
            </div>
          </form>

          {/* Optional Cash Payment History & Recorder */}
          <div className="pt-4 border-t border-[#E5E0D8] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#1C1917]">
                Catatan Pembayaran Tunai (Opsional: DP / Pelunasan)
              </p>
              <button
                type="button"
                onClick={() => setShowAddPayment((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-xs font-medium text-[#1C1917] hover:bg-[#F2EFE9]"
              >
                <Plus className="w-3.5 h-3.5 text-[#9A3412]" />
                {showAddPayment ? 'Tutup Form Pembayaran' : 'Catat Pembayaran Tunai (Opsional)'}
              </button>
            </div>

            {showAddPayment && (
              <form
                onSubmit={handleRecordPayment}
                className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D8] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1917]">Jenis Pembayaran</label>
                    <select
                      value={payType}
                      onChange={(e) => setPayType(e.target.value as PaymentType)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
                    >
                      <option value="DP">DP (Uang Muka)</option>
                      <option value="Pembayaran Sebagian">Pembayaran Sebagian</option>
                      <option value="Pelunasan">Pelunasan</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1917]">Nominal Tunai (Rp) *</label>
                    <input
                      type="number"
                      min={1000}
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder={remainingBalance ? String(remainingBalance) : '100000'}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1917]">Tanggal Bayar</label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1917]">Catatan (Opsional)</label>
                  <input
                    type="text"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Contoh: Diterima tunai saat pengambilan"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-white text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="min-h-[42px] px-5 rounded-xl bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] disabled:opacity-60"
                >
                  {savingPayment ? 'Mencatat...' : 'Simpan Pembayaran Tunai'}
                </button>
              </form>
            )}

            {orderPayments.length === 0 ? (
              <p className="text-xs text-[#78716C]">
                Belum ada catatan pembayaran tunai. Biarkan kosong jika pelanggan membayar langsung
                saat pengambilan.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] rounded-xl overflow-hidden">
                {orderPayments.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {p.paymentType} ·{' '}
                        <span className="font-mono text-[#15803D] tabular-nums">
                          {formatRupiah(p.amount)}
                        </span>
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        <span className="font-mono">{p.receiptNumber}</span> ·{' '}
                        {formatTanggalID(p.paymentDate)} · Tunai
                        {p.notes ? ` · ${p.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPrintState({ mode: 'receipt', payment: p })}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#9A3412]" />
                        Kwitansi
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCashPayment(order, p, orderPayments);
                          showToast('Catatan pembayaran dihapus.');
                        }}
                        aria-label="Hapus pembayaran"
                        className="min-h-[38px] px-2 text-[#78716C] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 6: Sewing Progress Status */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#E5E0D8] pb-3">
          <h3 className="text-base font-semibold text-[#1C1917] font-sans">
            06. Perbarui Progres Penjahitan
          </h3>
          <p className="text-xs text-[#57534E] mt-0.5">
            Setiap perubahan status otomatis tercatat pada riwayat dan tampil di halaman Lacak
            Pesanan pelanggan.
          </p>
        </div>

        {isTerminalForStaff ? (
          <p className="text-sm text-[#57534E]">
            Pesanan ini sudah berstatus <strong>{order.orderStatus}</strong>. Perubahan status akhir
            hanya dapat dilakukan oleh Pemilik.
          </p>
        ) : (
          <form onSubmit={handleUpdateStatus} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Status Baru</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">
                  Catatan Progres (Opsional — Tampil ke Pelanggan)
                </label>
                <input
                  type="text"
                  value={progressNote}
                  onChange={(e) => setProgressNote(e.target.value)}
                  placeholder="Contoh: Sedang pemasangan kancing & finishing"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={savingStatus}
                className="min-h-[44px] px-6 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60 whitespace-nowrap"
              >
                {savingStatus ? 'Memperbarui...' : 'Perbarui Status Pesanan'}
              </button>
              {customerWaUrl ? (
                <a
                  href={customerWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Kirim WA
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Nomor WhatsApp pelanggan belum valid"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#15803D]/40 text-white text-sm font-medium cursor-not-allowed whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Kirim WA
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Section 7: Order Status Audit History */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#1C1917] font-sans border-b border-[#E5E0D8] pb-3">
          07. Riwayat Perubahan Status
        </h3>
        {statusHistory.length === 0 ? (
          <p className="text-sm text-[#78716C]">Belum ada riwayat perubahan status.</p>
        ) : (
          <ol className="divide-y divide-[#E5E0D8]">
            {statusHistory.map((h) => (
              <li key={h.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">
                    {h.previousStatus ? `${h.previousStatus} → ` : ''}
                    <span className={getStatusTone(h.newStatus).textClass}>{h.newStatus}</span>
                  </p>
                  {h.statusNote && <p className="text-xs text-[#57534E] mt-0.5">{h.statusNote}</p>}
                  <p className="text-xs text-[#78716C] mt-0.5">Oleh: {h.updatedByName}</p>
                </div>
                <span className="text-xs font-mono text-[#78716C] shrink-0 tabular-nums">
                  {formatTimestampWITA(h.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Print Modal */}
      {printState && (
        <PrintModal
          mode={printState.mode}
          settings={settings}
          order={order}
          payment={printState.payment}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  );
}
