import React, { useMemo, useState } from 'react';
import { MessageCircle, Receipt } from 'lucide-react';
import {
  buildCustomerBillingWaUrl,
  formatRupiah,
  formatTanggalID,
  getCurrentMonthPrefixWITA,
  getCurrentYearWITA,
  getTodayWITA,
} from '../../lib/utils';
import type { BusinessSettings, OrderRecord, PaymentRecord } from '../../types';
import { PrintModal } from './PrintModal';

interface PaymentsPageProps {
  settings: BusinessSettings;
  orders: OrderRecord[];
  payments: PaymentRecord[];
  onOpenOrder: (orderId: string) => void;
}

export function PaymentsPage({
  settings,
  orders,
  payments,
  onOpenOrder,
}: PaymentsPageProps) {
  const today = getTodayWITA();
  const monthPrefix = getCurrentMonthPrefixWITA();
  const yearPrefix = String(getCurrentYearWITA());

  const [printTarget, setPrintTarget] = useState<{
    order: OrderRecord;
    payment: PaymentRecord;
  } | null>(null);

  const ordersById = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  const summary = useMemo(() => {
    let daily = 0;
    let monthly = 0;
    let yearly = 0;
    let totalReceived = 0;

    for (const p of payments) {
      const amt = Number(p.amount) || 0;
      totalReceived += amt;
      const dt = p.paymentDate || '';
      if (dt === today) daily += amt;
      if (dt.startsWith(monthPrefix)) monthly += amt;
      if (dt.startsWith(yearPrefix)) yearly += amt;
    }

    const pickedUpUnpaidOrders = orders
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

    const totalPickedUpUnpaid = pickedUpUnpaidOrders.reduce(
      (sum, item) => sum + (item.remaining ?? 0),
      0
    );

    const outstandingOrders = orders
      .filter((o) => {
        if (o.orderStatus === 'Dibatalkan') return false;
        if (o.finalPrice === null || o.finalPrice <= 0) return false;
        return o.finalPrice - (o.totalPaid || 0) > 0;
      })
      .map((o) => ({
        order: o,
        remaining: Math.max(0, (o.finalPrice ?? 0) - (o.totalPaid || 0)),
      }));

    const totalOutstanding = outstandingOrders.reduce((sum, item) => sum + item.remaining, 0);

    return {
      daily,
      monthly,
      yearly,
      totalReceived,
      totalOutstanding,
      outstandingOrders,
      pickedUpUnpaidOrders,
      totalPickedUpUnpaid,
    };
  }, [orders, payments, today, monthPrefix, yearPrefix]);

  return (
    <div className="space-y-6">
      <p className="text-sm text-[#57534E]">
        Laporan pendapatan dihitung berdasarkan <strong>pembayaran tunai yang benar-benar diterima</strong>{' '}
        (termasuk DP dan pembayaran bertahap), bukan dari total nilai pesanan yang belum dibayar.
      </p>

      {/* Revenue KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4">
          <p className="text-xs text-[#57534E]">Pendapatan Hari Ini</p>
          <p className="font-mono text-lg font-semibold text-[#1C1917] mt-1 tabular-nums">
            {formatRupiah(summary.daily)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4">
          <p className="text-xs text-[#57534E]">Pendapatan Bulan Ini</p>
          <p className="font-mono text-lg font-semibold text-[#15803D] mt-1 tabular-nums">
            {formatRupiah(summary.monthly)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4">
          <p className="text-xs text-[#57534E]">Pendapatan Tahun {yearPrefix}</p>
          <p className="font-mono text-lg font-semibold text-[#1C1917] mt-1 tabular-nums">
            {formatRupiah(summary.yearly)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4">
          <p className="text-xs text-[#57534E]">Total Tunai Diterima</p>
          <p className="font-mono text-lg font-semibold text-[#1C1917] mt-1 tabular-nums">
            {formatRupiah(summary.totalReceived)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D8] rounded-2xl p-4">
          <p className="text-xs text-[#57534E]">Sisa Tagihan Belum Lunas</p>
          <p className="font-mono text-lg font-semibold text-[#B45309] mt-1 tabular-nums">
            {formatRupiah(summary.totalOutstanding)}
          </p>
        </div>
      </div>

      {/* Picked Up But Unpaid Orders (Tagih WA) */}
      <section className="bg-white border border-[#B45309]/35 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D8] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Belum Lunas — Sudah Diambil
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Pelanggan yang sudah mengambil pakaian namun masih memiliki sisa tagihan.
            </p>
          </div>
          <span className="font-mono text-xs sm:text-sm font-semibold text-[#B45309] tabular-nums">
            {summary.pickedUpUnpaidOrders.length} order · {formatRupiah(summary.totalPickedUpUnpaid)}
          </span>
        </div>

        {summary.pickedUpUnpaidOrders.length === 0 ? (
          <p className="text-sm text-[#78716C]">
            Semua pesanan yang sudah diambil telah lunas.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E0D8]">
            {summary.pickedUpUnpaidOrders.map(({ order, remaining }) => {
              const billWaUrl = buildCustomerBillingWaUrl(order, settings);
              return (
                <div
                  key={order.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order.id)}
                      className="text-sm font-semibold text-[#1C1917] hover:text-[#9A3412] text-left"
                    >
                      <span className="font-mono text-[#9A3412]">{order.orderCode}</span> ·{' '}
                      {order.customerName}
                    </button>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      {order.clothingType} ({order.quantity} pcs) · Sudah diambil
                      {order.confirmedPickupDate
                        ? ` (${formatTanggalID(order.confirmedPickupDate)})`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span className="font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                      {remaining !== null ? formatRupiah(remaining) : 'Harga belum diisi'}
                    </span>
                    {billWaUrl ? (
                      <a
                        href={billWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tagih
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Nomor WhatsApp pelanggan belum valid"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#15803D]/40 text-white text-xs font-medium cursor-not-allowed"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tagih
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                    >
                      Catat Bayar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Outstanding Payment Balances */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans">
            Pesanan dengan Sisa Tagihan ({summary.outstandingOrders.length})
          </h2>
        </div>

        {summary.outstandingOrders.length === 0 ? (
          <p className="text-sm text-[#78716C]">Tidak ada sisa tagihan yang belum lunas saat ini.</p>
        ) : (
          <div className="divide-y divide-[#E5E0D8]">
            {summary.outstandingOrders.map(({ order, remaining }) => {
              const billWaUrl = buildCustomerBillingWaUrl(order, settings);
              return (
                <div
                  key={order.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order.id)}
                      className="text-sm font-semibold text-[#1C1917] hover:text-[#9A3412] text-left"
                    >
                      {order.customerName} — {order.clothingType}
                    </button>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      <span className="font-mono text-[#9A3412]">{order.orderCode}</span> ·{' '}
                      {order.orderStatus} · Harga: {formatRupiah(order.finalPrice)} · Dibayar:{' '}
                      {formatRupiah(order.totalPaid)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span className="font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                      Sisa {formatRupiah(remaining)}
                    </span>
                    {billWaUrl && (
                      <a
                        href={billWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tagih
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                    >
                      Catat Bayar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cash Transaction History */}
      <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#1C1917] font-sans border-b border-[#E5E0D8] pb-3">
          Riwayat Transaksi Pembayaran Tunai ({payments.length})
        </h2>

        {payments.length === 0 ? (
          <p className="text-sm text-[#78716C]">
            Belum ada transaksi pembayaran tunai tercatat. Anda dapat mencatat DP atau pelunasan
            secara opsional di halaman detail masing-masing pesanan.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E0D8]">
            {payments.map((p) => {
              const linkedOrder = ordersById.get(p.orderId);
              return (
                <div
                  key={p.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#57534E]">
                      <span className="font-mono font-semibold text-[#1C1917]">
                        {p.receiptNumber}
                      </span>
                      <span>·</span>
                      <span>{formatTanggalID(p.paymentDate)}</span>
                      <span>·</span>
                      <span>{p.paymentType} (Tunai)</span>
                    </div>
                    <p className="text-sm font-medium text-[#1C1917] mt-0.5">
                      {p.customerName} ·{' '}
                      <button
                        type="button"
                        onClick={() => onOpenOrder(p.orderId)}
                        className="font-mono text-[#9A3412] hover:underline"
                      >
                        {p.orderCode}
                      </button>
                    </p>
                    {p.notes && <p className="text-xs text-[#78716C] mt-0.5">{p.notes}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-base font-semibold text-[#15803D] tabular-nums">
                      {formatRupiah(p.amount)}
                    </span>
                    {linkedOrder && (
                      <button
                        type="button"
                        onClick={() => setPrintTarget({ order: linkedOrder, payment: p })}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#9A3412]" />
                        Kwitansi
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {printTarget && (
        <PrintModal
          mode="receipt"
          settings={settings}
          order={printTarget.order}
          payment={printTarget.payment}
          onClose={() => setPrintTarget(null)}
        />
      )}
    </div>
  );
}
