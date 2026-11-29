import React, { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import {
  formatRupiah,
  formatTanggalPendekID,
  getPaymentStatusColor,
  getStatusTone,
  timestampToDateStringWITA,
} from '../../lib/utils';
import type { OrderRecord } from '../../types';

interface HistoryPageProps {
  orders: OrderRecord[];
  onOpenOrder: (orderId: string) => void;
}

type HistoryFilter = 'all' | 'ready' | 'picked_up' | 'cancelled';

export function HistoryPage({ orders, onOpenOrder }: HistoryPageProps) {
  const [statusFilter, setStatusFilter] = useState<HistoryFilter>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const historyOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const isHistorical =
        o.orderStatus === 'Selesai / Siap Diambil' ||
        o.orderStatus === 'Sudah Diambil' ||
        o.orderStatus === 'Dibatalkan';
      if (!isHistorical) return false;

      if (statusFilter === 'ready' && o.orderStatus !== 'Selesai / Siap Diambil') return false;
      if (statusFilter === 'picked_up' && o.orderStatus !== 'Sudah Diambil') return false;
      if (statusFilter === 'cancelled' && o.orderStatus !== 'Dibatalkan') return false;

      const orderDate = timestampToDateStringWITA(o.createdAt);
      if (fromDate && orderDate && orderDate < fromDate) return false;
      if (toDate && orderDate && orderDate > toDate) return false;

      if (q) {
        const hay = `${o.orderCode} ${o.customerName} ${o.whatsappNumber} ${o.clothingType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, fromDate, toDate, search]);

  return (
    <div className="space-y-5">
      <p className="text-sm text-[#57534E]">
        Arsip pesanan yang sudah selesai, sudah diambil, atau dibatalkan—termasuk catatan ukuran,
        harga, dan pembayaran sebelumnya.
      </p>

      {/* Filters */}
      <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama pelanggan, atau jenis pakaian..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>
          <div>
            <input
              type="date"
              aria-label="Dari tanggal"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-xs font-mono"
            />
          </div>
          <div>
            <input
              type="date"
              aria-label="Sampai tanggal"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-xs font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Semua Riwayat' },
              { id: 'ready', label: 'Selesai / Siap Diambil' },
              { id: 'picked_up', label: 'Sudah Diambil' },
              { id: 'cancelled', label: 'Dibatalkan' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === t.id
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-[#FAF9F6] border border-[#E5E0D8] text-[#57534E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {historyOrders.length === 0 ? (
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-8 text-center text-sm text-[#78716C]">
          Belum ada riwayat pesanan yang cocok dengan filter ini.
        </div>
      ) : (
        <div className="bg-white border border-[#E5E0D8] rounded-2xl divide-y divide-[#E5E0D8] overflow-hidden">
          {historyOrders.map((ord) => (
            <button
              key={ord.id}
              type="button"
              onClick={() => onOpenOrder(ord.id)}
              className="w-full p-4 text-left hover:bg-[#FAF9F6] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="font-mono font-semibold text-[#9A3412] tabular-nums">
                    {ord.orderCode}
                  </span>
                  <span className="text-[#A8A29E]">·</span>
                  <span className="font-mono text-[#78716C] tabular-nums">
                    {formatTanggalPendekID(timestampToDateStringWITA(ord.createdAt))}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#1C1917]">
                  {ord.customerName} — {ord.clothingType} ({ord.quantity} pcs)
                </p>
                <p className="text-xs text-[#57534E]">
                  <span className={`font-semibold ${getStatusTone(ord.orderStatus).textClass}`}>
                    {ord.orderStatus}
                  </span>{' '}
                  ·{' '}
                  <span className={getPaymentStatusColor(ord.paymentStatus)}>
                    {ord.paymentStatus}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="sm:text-right">
                  <p className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums">
                    {formatRupiah(ord.finalPrice)}
                  </p>
                  <p className="text-xs font-mono text-[#15803D] tabular-nums">
                    Dibayar: {formatRupiah(ord.totalPaid)}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#78716C]" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
