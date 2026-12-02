import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Calendar,
  Database,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { clearOptionalSampleData, loadOptionalSampleData } from '../../lib/firestoreService';
import {
  buildCustomerBillingWaUrl,
  buildPickupReminderWaUrl,
  formatRupiah,
  formatTanggalPendekID,
  formatTimestampWITA,
  getCurrentMonthPrefixWITA,
  getDaysWaitingPickup,
  getStatusTone,
  getTodayWITA,
  isOrderNearingDeadline,
  isOrderOverdue,
  timestampToDateStringWITA,
} from '../../lib/utils';
import type {
  AppointmentRecord,
  BusinessSettings,
  OrderRecord,
  PaymentRecord,
  StatusHistoryRecord,
} from '../../types';
import { useToast } from '../Toast';

interface AdminDashboardProps {
  settings: BusinessSettings;
  orders: OrderRecord[];
  appointments: AppointmentRecord[];
  payments: PaymentRecord[];
  recentHistory: StatusHistoryRecord[];
  loading: boolean;
  onOpenOrder: (orderId: string) => void;
  onGoToOrders: () => void;
  onGoToCalendar: () => void;
  onOpenWalkInModal: () => void;
}

export function AdminDashboard({
  settings,
  orders,
  appointments,
  payments,
  recentHistory,
  loading,
  onOpenOrder,
  onGoToOrders,
  onGoToCalendar,
  onOpenWalkInModal,
}: AdminDashboardProps) {
  const { user, staffProfile, isOwner } = useAuth();
  const { showToast } = useToast();
  const [sampleBusy, setSampleBusy] = useState(false);

  const todayWita = getTodayWITA();
  const monthPrefix = getCurrentMonthPrefixWITA();

  const metrics = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.orderStatus !== 'Sudah Diambil' && o.orderStatus !== 'Dibatalkan'
    );
    const newReservations = activeOrders.filter((o) => o.orderStatus === 'Pesanan Masuk');
    const waitingConfirm = activeOrders.filter(
      (o) => o.orderStatus === 'Menunggu Konfirmasi' || o.orderStatus === 'Perlu Diskusi'
    );
    const inProgress = activeOrders.filter((o) =>
      [
        'Jadwal Konsultasi Dikonfirmasi',
        'Menunggu Konsultasi / Pengukuran',
        'Pesanan Disetujui',
        'Persiapan Bahan',
        'Pemrosesan Bahan',
        'Penjahitan dan Pemasangan Aksesori',
        'Packing',
      ].includes(o.orderStatus)
    );
    const readyForPickup = activeOrders.filter((o) => o.orderStatus === 'Selesai / Siap Diambil');
    const overdue = activeOrders.filter((o) =>
      isOrderOverdue(o.confirmedPickupDate || o.expectedCompletionDate, o.orderStatus, todayWita)
    );
    const nearingDeadline = activeOrders.filter((o) =>
      isOrderNearingDeadline(
        o.confirmedPickupDate || o.expectedCompletionDate,
        o.orderStatus,
        todayWita
      )
    );
    const todaysOrders = orders.filter((o) => timestampToDateStringWITA(o.createdAt) === todayWita);
    const todaysConfirmedAppointments = appointments.filter(
      (a) => a.appointmentStatus === 'Dikonfirmasi' && a.confirmedDate === todayWita
    );
    const monthlyRevenue = payments
      .filter((p) => (p.paymentDate || '').startsWith(monthPrefix))
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const pickupReminders = orders
      .map((o) => ({ order: o, daysWaiting: getDaysWaitingPickup(o, todayWita) }))
      .filter((item) => item.daysWaiting > 3);

    const pickedUpUnpaid = orders
      .filter((o) => {
        if (o.orderStatus !== 'Sudah Diambil') return false;
        if (o.paymentStatus === 'Lunas') return false;
        if (o.finalPrice === null) return true;
        return o.finalPrice - (o.totalPaid || 0) > 0;
      })
      .map((o) => ({
        order: o,
        remaining: o.finalPrice !== null ? Math.max(0, o.finalPrice - (o.totalPaid || 0)) : null,
      }));

    const totalPickedUpUnpaid = pickedUpUnpaid.reduce(
      (sum, item) => sum + (item.remaining ?? 0),
      0
    );

    return {
      activeOrders,
      newReservations,
      waitingConfirm,
      inProgress,
      readyForPickup,
      overdue,
      nearingDeadline,
      todaysOrders,
      todaysConfirmedAppointments,
      monthlyRevenue,
      pickupReminders,
      pickedUpUnpaid,
      totalPickedUpUnpaid,
    };
  }, [orders, appointments, payments, todayWita, monthPrefix]);

  const hasSampleData = useMemo(() => orders.some((o) => o.isSample), [orders]);

  const handleLoadSample = async () => {
    if (!user) return;
    setSampleBusy(true);
    try {
      await loadOptionalSampleData({
        uid: user.uid,
        name: staffProfile?.fullName || 'Pemilik',
      });
      showToast('3 contoh pesanan simulasi berhasil dimuat.');
    } catch {
      showToast('Gagal memuat data contoh.', 'error');
    } finally {
      setSampleBusy(false);
    }
  };

  const handleClearSample = async () => {
    setSampleBusy(true);
    try {
      await clearOptionalSampleData();
      showToast('Seluruh data contoh berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus data contoh.', 'error');
    } finally {
      setSampleBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl bg-white border border-[#E5E0D8] animate-pulse"
            />
          ))}
        </div>
        <div className="h-48 rounded-2xl bg-white border border-[#E5E0D8] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#57534E]">
            Ringkasan operasional hari ini · {formatTanggalPendekID(todayWita)} (WITA)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <button
              type="button"
              onClick={onOpenWalkInModal}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Catat Pesanan Baru
            </button>
          )}
          <button
            type="button"
            onClick={onGoToCalendar}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#E5E0D8] bg-white text-sm font-medium text-[#1C1917] hover:bg-[#F2EFE9] whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 text-[#9A3412]" />
            Lihat Kalender
          </button>
        </div>
      </div>

      {/* Optional Sample Data Notice (Owner Only) */}
      {isOwner && hasSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#F2EFE9] border border-[#E5E0D8]">
          <p className="text-sm text-[#1C1917]">
            Saat ini terdapat <strong>data contoh simulasi</strong> di sistem. Anda dapat menghapusnya kapan saja tanpa memengaruhi pesanan asli.
          </p>
          <button
            type="button"
            disabled={sampleBusy}
            onClick={() => void handleClearSample()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[#B91C1C]/30 bg-white text-xs font-medium text-[#B91C1C] hover:bg-[#B91C1C]/8 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {sampleBusy ? 'Menghapus...' : 'Hapus Data Contoh'}
          </button>
        </div>
      )}

      {/* Clean Empty Onboarding State (Owner Only) */}
      {orders.length === 0 && (
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917]">
            Sistem Siap Digunakan
          </h2>
          <p className="text-sm text-[#57534E] max-w-lg mx-auto leading-relaxed">
            Belum ada pesanan masuk. Pesanan dari pelanggan di website publik akan langsung muncul
            di sini secara otomatis. Anda juga dapat mencatat pesanan pelanggan yang datang langsung
            atau memuat beberapa contoh pesanan untuk mencoba alur sistem.
          </p>
          {isOwner && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenWalkInModal}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
              >
                <Plus className="w-4 h-4" />
                Catat Pesanan Pertama
              </button>
              <button
                type="button"
                disabled={sampleBusy}
                onClick={() => void handleLoadSample()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-medium text-[#1C1917] hover:bg-[#F2EFE9]"
              >
                <Database className="w-4 h-4 text-[#9A3412]" />
                {sampleBusy ? 'Memuat Contoh...' : 'Muat Data Contoh (Opsional)'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* >3 Days Waiting Pickup Alert Card */}
      {metrics.pickupReminders.length > 0 && (
        <section className="bg-[#FFFBEB] border border-[#B45309]/40 rounded-2xl p-4 sm:p-5 space-y-3">
          <div>
            <p className="text-sm sm:text-base font-semibold text-[#92400E] flex items-center gap-2">
              <BellRing className="w-4 h-4 shrink-0" />
              {metrics.pickupReminders.length} pesanan belum diambil lebih dari 3 hari
            </p>
            <p className="text-xs text-[#78350F] mt-0.5">
              Ingatkan pelanggannya lewat WhatsApp
            </p>
          </div>
          <div className="divide-y divide-[#B45309]/20">
            {metrics.pickupReminders.map(({ order, daysWaiting }) => {
              const waUrl = buildPickupReminderWaUrl(order, settings, daysWaiting);
              return (
                <div
                  key={order.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenOrder(order.id)}
                    className="text-left min-w-0 hover:opacity-80"
                  >
                    <p className="text-sm font-semibold text-[#1C1917] truncate">
                      <span className="font-mono text-[#9A3412]">{order.orderCode}</span> ·{' '}
                      {order.customerName}
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5 truncate">
                      Siap diambil {daysWaiting} hari lalu · {order.clothingType} ({order.quantity}{' '}
                      pcs) · {order.paymentStatus}
                    </p>
                  </button>
                  {waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] shrink-0 transition-colors"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      Ingatkan
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Nomor WhatsApp pelanggan belum valid"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#15803D]/40 text-white text-xs font-medium cursor-not-allowed shrink-0"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      Ingatkan
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Picked Up But Unpaid Alert Card (Owner Only) */}
      {isOwner && metrics.pickedUpUnpaid.length > 0 && (
        <section className="bg-white border border-[#B45309]/40 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm sm:text-base font-semibold text-[#1C1917]">
                Belum Lunas — Sudah Diambil
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">
                Pesanan yang sudah diambil pelanggan namun masih memiliki sisa pembayaran.
              </p>
            </div>
            <span className="font-mono text-xs sm:text-sm font-semibold text-[#B45309] tabular-nums">
              {metrics.pickedUpUnpaid.length} order · {formatRupiah(metrics.totalPickedUpUnpaid)}
            </span>
          </div>
          <div className="divide-y divide-[#E5E0D8]">
            {metrics.pickedUpUnpaid.map(({ order, remaining }) => {
              const billWaUrl = buildCustomerBillingWaUrl(order, settings);
              return (
                <div
                  key={order.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenOrder(order.id)}
                    className="text-left min-w-0 hover:opacity-80"
                  >
                    <p className="text-sm font-semibold text-[#1C1917] truncate">
                      <span className="font-mono text-[#9A3412]">{order.orderCode}</span> ·{' '}
                      {order.customerName}
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5 truncate">
                      {order.clothingType} ({order.quantity} pcs) · Sudah diambil
                    </p>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                      {remaining !== null ? formatRupiah(remaining) : 'Belum diisi'}
                    </span>
                    {billWaUrl ? (
                      <a
                        href={billWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tagih
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Nomor WhatsApp pelanggan belum valid"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#15803D]/40 text-white text-xs font-medium cursor-not-allowed"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tagih
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">Reservasi Baru</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#9A3412] mt-1 tabular-nums">
            {metrics.newReservations.length}
          </p>
        </div>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">Menunggu Konfirmasi</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#B45309] mt-1 tabular-nums">
            {metrics.waitingConfirm.length}
          </p>
        </div>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">Sedang Dikerjakan</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 tabular-nums">
            {metrics.inProgress.length}
          </p>
        </div>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">Siap Diambil</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#15803D] mt-1 tabular-nums">
            {metrics.readyForPickup.length}
          </p>
        </div>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">Melewati Tenggat</p>
          <p
            className={`font-mono text-2xl sm:text-3xl font-semibold mt-1 tabular-nums ${
              metrics.overdue.length > 0 ? 'text-[#B91C1C]' : 'text-[#1C1917]'
            }`}
          >
            {metrics.overdue.length}
          </p>
        </div>

        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#57534E]">
            {isOwner ? 'Pembayaran Diterima Bulan Ini' : 'Pesanan Masuk Hari Ini'}
          </p>
          <p className="font-mono text-lg sm:text-2xl font-semibold text-[#1C1917] mt-1.5 tabular-nums truncate">
            {isOwner ? formatRupiah(metrics.monthlyRevenue) : metrics.todaysOrders.length}
          </p>
        </div>
      </div>

      {/* Main Dashboard 2-Column Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Today's Confirmed Appointments */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Janji Temu Terkonfirmasi Hari Ini
            </h2>
            <button
              type="button"
              onClick={onGoToCalendar}
              className="text-xs font-medium text-[#9A3412] hover:underline"
            >
              Buka Kalender
            </button>
          </div>
          {metrics.todaysConfirmedAppointments.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">
              Tidak ada jadwal kunjungan atau pengambilan terkonfirmasi hari ini.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {metrics.todaysConfirmedAppointments.map((apt) => (
                <li key={apt.id}>
                  <button
                    type="button"
                    onClick={() => onOpenOrder(apt.orderId)}
                    className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] truncate">
                        {apt.customerName} · {apt.appointmentType}
                      </p>
                      <p className="text-xs text-[#57534E] truncate mt-0.5">
                        <span className="font-mono">{apt.orderCode}</span> · {apt.clothingType}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#9A3412] shrink-0 tabular-nums">
                      {apt.confirmedTime || '—'} WITA
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 2. Orders Nearing Deadlines / Overdue */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Mendekati Tenggat &amp; Terlambat
            </h2>
            <span className="text-xs text-[#57534E] font-mono tabular-nums">
              {metrics.overdue.length + metrics.nearingDeadline.length} pesanan
            </span>
          </div>
          {metrics.overdue.length === 0 && metrics.nearingDeadline.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">
              Semua pesanan aktif masih aman dari tenggat waktu.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {[...metrics.overdue, ...metrics.nearingDeadline].slice(0, 6).map((ord) => {
                const target = ord.confirmedPickupDate || ord.expectedCompletionDate;
                const overdueFlag = isOrderOverdue(target, ord.orderStatus, todayWita);
                return (
                  <li key={ord.id}>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(ord.id)}
                      className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1C1917] truncate">
                          {ord.customerName} · {ord.clothingType}
                        </p>
                        <p className="text-xs text-[#57534E] mt-0.5">
                          <span className="font-mono">{ord.orderCode}</span> · {ord.orderStatus}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-xs font-semibold inline-flex items-center gap-1 ${
                            overdueFlag ? 'text-[#B91C1C]' : 'text-[#B45309]'
                          }`}
                        >
                          {overdueFlag && <AlertTriangle className="w-3.5 h-3.5" />}
                          {formatTanggalPendekID(target)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* 3. Today's Orders */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Pesanan Masuk Hari Ini
            </h2>
            <button
              type="button"
              onClick={onGoToOrders}
              className="text-xs font-medium text-[#9A3412] hover:underline"
            >
              Semua Pesanan
            </button>
          </div>
          {metrics.todaysOrders.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">Belum ada pesanan baru masuk hari ini.</p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {metrics.todaysOrders.slice(0, 5).map((ord) => (
                <li key={ord.id}>
                  <button
                    type="button"
                    onClick={() => onOpenOrder(ord.id)}
                    className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] rounded-lg px-2 -mx-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] truncate">
                        {ord.customerName} — {ord.clothingType}
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        <span className="font-mono">{ord.orderCode}</span> · {ord.quantity} pcs
                      </p>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${getStatusTone(ord.orderStatus).textClass}`}>
                      {ord.orderStatus}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 4. Orders Ready for Pickup */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Siap Diambil Pelanggan
            </h2>
            <span className="text-xs font-mono text-[#15803D] font-semibold tabular-nums">
              {metrics.readyForPickup.length} pesanan
            </span>
          </div>
          {metrics.readyForPickup.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">
              Tidak ada pesanan yang menunggu diambil saat ini.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {metrics.readyForPickup.slice(0, 5).map((ord) => (
                <li key={ord.id}>
                  <button
                    type="button"
                    onClick={() => onOpenOrder(ord.id)}
                    className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] rounded-lg px-2 -mx-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] truncate">
                        {ord.customerName} · {ord.clothingType}
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        <span className="font-mono">{ord.orderCode}</span> · {ord.paymentStatus}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#57534E] shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 5. Currently Active Orders */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Pesanan Aktif Berjalan
            </h2>
            <button
              type="button"
              onClick={onGoToOrders}
              className="text-xs font-medium text-[#9A3412] hover:underline"
            >
              Kelola Semua
            </button>
          </div>
          {metrics.activeOrders.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">Tidak ada pesanan aktif saat ini.</p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {metrics.activeOrders.slice(0, 6).map((ord) => (
                <li key={ord.id}>
                  <button
                    type="button"
                    onClick={() => onOpenOrder(ord.id)}
                    className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] rounded-lg px-2 -mx-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] truncate">
                        {ord.customerName} · {ord.clothingType}
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5 truncate">
                        <span className="font-mono">{ord.orderCode}</span> ·{' '}
                        <span className={getStatusTone(ord.orderStatus).textClass}>
                          {ord.orderStatus}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#57534E] shrink-0 tabular-nums">
                      {ord.confirmedPickupDate
                        ? formatTanggalPendekID(ord.confirmedPickupDate)
                        : '—'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 6. Recent Activity */}
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans">Aktivitas Terbaru</h2>
          {recentHistory.length === 0 ? (
            <p className="text-sm text-[#78716C] py-4">Belum ada catatan aktivitas terbaru.</p>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {recentHistory.slice(0, 6).map((h) => (
                <li key={h.id} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenOrder(h.orderId)}
                    className="w-full text-left hover:bg-[#FAF9F6] rounded-lg p-1.5 -m-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#9A3412]">{h.orderCode}</span>
                      <span className="text-[#78716C]">{formatTimestampWITA(h.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[#1C1917] mt-0.5">{h.newStatus}</p>
                    <p className="text-xs text-[#57534E] truncate">{h.statusNote}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
