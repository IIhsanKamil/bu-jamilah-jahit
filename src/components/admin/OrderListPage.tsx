import React, { useMemo, useState } from 'react';
import { BellRing, ChevronRight, MessageCircle, Plus, Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  buildCustomerBillingWaUrl,
  buildPickupReminderWaUrl,
  formatTanggalPendekID,
  getDaysWaitingPickup,
  getPaymentStatusColor,
  getStatusTone,
  getTodayWITA,
  timestampToDateStringWITA,
} from '../../lib/utils';
import type { BusinessSettings, OrderRecord } from '../../types';

type OrderFilter =
  | 'all'
  | 'new'
  | 'waiting'
  | 'in_progress'
  | 'ready'
  | 'picked_up'
  | 'cancelled';

const FILTER_TABS: { id: OrderFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'new', label: 'Reservasi Baru' },
  { id: 'waiting', label: 'Menunggu Konfirmasi' },
  { id: 'in_progress', label: 'Diproses' },
  { id: 'ready', label: 'Siap Diambil' },
  { id: 'picked_up', label: 'Sudah Diambil' },
  { id: 'cancelled', label: 'Dibatalkan' },
];

interface OrderListPageProps {
  settings: BusinessSettings;
  orders: OrderRecord[];
  onOpenOrder: (orderId: string) => void;
  onOpenWalkInModal: () => void;
}

export function OrderListPage({
  settings,
  orders,
  onOpenOrder,
  onOpenWalkInModal,
}: OrderListPageProps) {
  const { isOwner } = useAuth();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const todayWita = getTodayWITA();

  const pickupReminders = useMemo(
    () =>
      orders
        .map((o) => ({ order: o, daysWaiting: getDaysWaitingPickup(o, todayWita) }))
        .filter((item) => item.daysWaiting > 3),
    [orders, todayWita]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'new' && o.orderStatus !== 'Pesanan Masuk') return false;
      if (
        filter === 'waiting' &&
        o.orderStatus !== 'Menunggu Konfirmasi' &&
        o.orderStatus !== 'Perlu Diskusi'
      ) {
        return false;
      }
      if (
        filter === 'in_progress' &&
        ![
          'Jadwal Konsultasi Dikonfirmasi',
          'Menunggu Konsultasi / Pengukuran',
          'Pesanan Disetujui',
          'Persiapan Bahan',
          'Pemrosesan Bahan',
          'Penjahitan dan Pemasangan Aksesori',
          'Packing',
        ].includes(o.orderStatus)
      ) {
        return false;
      }
      if (filter === 'ready' && o.orderStatus !== 'Selesai / Siap Diambil') return false;
      if (filter === 'picked_up' && o.orderStatus !== 'Sudah Diambil') return false;
      if (filter === 'cancelled' && o.orderStatus !== 'Dibatalkan') return false;

      if (q) {
        const hay = `${o.orderCode} ${o.customerName} ${o.whatsappNumber} ${o.clothingType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, filter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Search + Walk-In Action */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode pesanan, nama pelanggan, atau nomor WhatsApp..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#E5E0D8] bg-white text-sm text-[#1C1917] focus:outline-none focus:border-[#9A3412]"
          />
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={onOpenWalkInModal}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Catat Pesanan Langsung
          </button>
        )}
      </div>

      {/* Segmented Status Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-white border border-[#E5E0D8] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* >3 Days Waiting Pickup Alert Banner */}
      {pickupReminders.length > 0 && (
        <section className="bg-[#FFFBEB] border border-[#B45309]/40 rounded-2xl p-4 sm:p-5 space-y-3">
          <div>
            <p className="text-sm sm:text-base font-semibold text-[#92400E] flex items-center gap-2">
              <BellRing className="w-4 h-4 shrink-0" />
              {pickupReminders.length} pesanan belum diambil lebih dari 3 hari
            </p>
            <p className="text-xs text-[#78350F] mt-0.5">
              Ingatkan pelanggannya lewat WhatsApp
            </p>
          </div>
          <div className="divide-y divide-[#B45309]/20">
            {pickupReminders.map(({ order, daysWaiting }) => {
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
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] shrink-0 transition-colors"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      Ingatkan
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#1C1917]">Tidak ada pesanan ditemukan</p>
          <p className="text-xs text-[#57534E]">
            Coba ubah filter status atau kata kunci pencarian Anda.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredOrders.map((ord) => {
              const needsBilling =
                isOwner &&
                ord.orderStatus === 'Sudah Diambil' &&
                ord.paymentStatus !== 'Lunas' &&
                (ord.finalPrice === null || ord.finalPrice - (ord.totalPaid || 0) > 0);
              const billWaUrl = needsBilling ? buildCustomerBillingWaUrl(ord, settings) : null;
              return (
                <div
                  key={ord.id}
                  className="w-full bg-white border border-[#E5E0D8] rounded-2xl p-4 space-y-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenOrder(ord.id)}
                    className="w-full text-left space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#9A3412] tabular-nums">
                          {ord.orderCode}
                        </p>
                        <p className="text-base font-semibold text-[#1C1917] mt-0.5">
                          {ord.customerName}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#78716C] shrink-0 mt-1" />
                    </div>

                    <p className="text-sm text-[#57534E]">
                      {ord.clothingType} · {ord.quantity} pcs
                    </p>
                  </button>

                  <div className="pt-2 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${getStatusTone(ord.orderStatus).textClass}`}>
                      {ord.orderStatus}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${getPaymentStatusColor(ord.paymentStatus)}`}>
                        {ord.paymentStatus}
                      </span>
                      {billWaUrl && (
                        <a
                          href={billWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534]"
                        >
                          <MessageCircle className="w-3 h-3" />
                          Tagih
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#78716C] font-mono tabular-nums">
                    <span>Masuk: {formatTanggalPendekID(timestampToDateStringWITA(ord.createdAt))}</span>
                    <span>
                      Ambil:{' '}
                      {ord.confirmedPickupDate
                        ? formatTanggalPendekID(ord.confirmedPickupDate)
                        : 'Belum'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-[#E5E0D8] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D8] bg-[#FAF9F6] text-xs font-medium text-[#57534E]">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Pelanggan</th>
                    <th className="py-3 px-4">Pakaian</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4">Tgl Masuk</th>
                    <th className="py-3 px-4">Ambil Dikonfirmasi</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Pembayaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8] text-sm">
                  {filteredOrders.map((ord) => {
                    const needsBilling =
                      isOwner &&
                      ord.orderStatus === 'Sudah Diambil' &&
                      ord.paymentStatus !== 'Lunas' &&
                      (ord.finalPrice === null || ord.finalPrice - (ord.totalPaid || 0) > 0);
                    const billWaUrl = needsBilling ? buildCustomerBillingWaUrl(ord, settings) : null;
                    return (
                      <tr
                        key={ord.id}
                        onClick={() => onOpenOrder(ord.id)}
                        className="hover:bg-[#FAF9F6] cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#9A3412] whitespace-nowrap tabular-nums">
                          {ord.orderCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#1C1917]">{ord.customerName}</p>
                          <p className="text-xs font-mono text-[#78716C] tabular-nums">
                            {ord.whatsappNumber}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[#1C1917]">
                          <p>{ord.clothingType}</p>
                          <p className="text-xs text-[#78716C]">{ord.serviceType}</p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1C1917]">
                          {ord.quantity}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-[#57534E] whitespace-nowrap tabular-nums">
                          {formatTanggalPendekID(timestampToDateStringWITA(ord.createdAt))}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-[#57534E] whitespace-nowrap tabular-nums">
                          {ord.confirmedPickupDate
                            ? formatTanggalPendekID(ord.confirmedPickupDate)
                            : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-semibold ${getStatusTone(ord.orderStatus).textClass}`}
                          >
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-medium ${getPaymentStatusColor(ord.paymentStatus)}`}
                            >
                              {ord.paymentStatus}
                            </span>
                            {billWaUrl && (
                              <a
                                href={billWaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] whitespace-nowrap"
                              >
                                <MessageCircle className="w-3 h-3" />
                                Tagih
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
