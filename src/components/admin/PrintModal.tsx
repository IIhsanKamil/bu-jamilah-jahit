import React from 'react';
import { Printer, X } from 'lucide-react';
import { buildGoogleMapsUrl, formatRupiah, formatTanggalID } from '../../lib/utils';
import type { BusinessSettings, OrderRecord, PaymentRecord } from '../../types';

interface PrintModalProps {
  mode: 'label' | 'receipt';
  settings: BusinessSettings;
  order: OrderRecord;
  payment?: PaymentRecord | null;
  onClose: () => void;
}

export function PrintModal({ mode, settings, order, payment, onClose }: PrintModalProps) {
  const remaining =
    order.finalPrice !== null ? Math.max(0, order.finalPrice - (order.totalPaid || 0)) : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="print-only-container bg-white border border-[#E5E0D8] rounded-2xl max-w-lg w-full p-6 space-y-5 my-auto">
        <div className="no-print flex items-center justify-between border-b border-[#E5E0D8] pb-3">
          <h2 className="text-base font-semibold text-[#1C1917] font-sans">
            {mode === 'label' ? 'Pratinjau Label Paket Pakaian' : 'Pratinjau Kwitansi Pembayaran Tunai'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#57534E] hover:bg-[#FAF9F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'label' ? (
          /* Compact Garment Package Label */
          <div className="border-2 border-dashed border-[#1C1917] rounded-xl p-5 space-y-3 bg-white">
            <div className="flex items-start justify-between border-b border-[#1C1917]/20 pb-3">
              <div>
                <p className="font-display text-lg font-bold text-[#1C1917]">
                  {settings.businessName || 'Bu Jamilah Jahit'}
                </p>
                <p className="text-xs text-[#57534E]">Label Identitas Paket Pesanan</p>
              </div>
              <span className="font-mono text-base font-bold text-[#1C1917] tabular-nums">
                {order.orderCode}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] text-[#57534E]">Nama Pelanggan</p>
                <p className="font-semibold text-[#1C1917]">{order.customerName}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#57534E]">Jenis Pakaian</p>
                <p className="font-semibold text-[#1C1917]">
                  {order.clothingType} ({order.quantity} pcs)
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#57534E]">Bahan / Warna</p>
                <p className="text-[#1C1917]">
                  {[order.fabricDescription, order.fabricColor].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#57534E]">Tanggal Ambil Dikonfirmasi</p>
                <p className="font-semibold text-[#1C1917]">
                  {order.confirmedPickupDate
                    ? formatTanggalID(order.confirmedPickupDate)
                    : 'Belum dikonfirmasi'}
                </p>
              </div>
            </div>

            {order.finalPrice !== null && (
              <div className="border-t border-[#1C1917]/20 pt-2.5 flex items-center justify-between text-sm">
                <span className="text-[#57534E]">Harga Final · {order.paymentStatus}</span>
                <span className="font-mono font-bold text-[#1C1917] tabular-nums">
                  {formatRupiah(order.finalPrice)}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* Simple Cash Receipt */
          <div className="border border-[#1C1917]/40 rounded-xl p-5 space-y-4 bg-white">
            <div className="flex items-start justify-between border-b border-[#1C1917]/20 pb-3">
              <div>
                <p className="font-display text-xl font-bold text-[#1C1917]">
                  {settings.businessName || 'Bu Jamilah Jahit'}
                </p>
                {settings.address && (
                  <a
                    href={buildGoogleMapsUrl(settings.address, settings.googleMapsUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs text-[#57534E] hover:text-[#9A3412] hover:underline mt-0.5"
                  >
                    {settings.address}
                  </a>
                )}
                {settings.whatsappNumber && (
                  <p className="text-xs font-mono text-[#57534E]">WA: {settings.whatsappNumber}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-[#1C1917]">KWITANSI TUNAI</p>
                <p className="font-mono text-xs text-[#57534E] mt-0.5 tabular-nums">
                  {payment?.receiptNumber || order.orderCode}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#57534E]">Tanggal Pembayaran</span>
                <span className="font-medium text-[#1C1917]">
                  {payment ? formatTanggalID(payment.paymentDate) : formatTanggalID(order.confirmedPickupDate)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#57534E]">Diterima dari</span>
                <span className="font-medium text-[#1C1917]">{order.customerName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#57534E]">Kode Pesanan</span>
                <span className="font-mono font-medium text-[#1C1917]">{order.orderCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#57534E]">Keperluan</span>
                <span className="font-medium text-[#1C1917] text-right">
                  {payment ? `${payment.paymentType} Jahit` : 'Pembayaran Jahit'} — {order.clothingType} ({order.quantity} pcs)
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#57534E]">Metode Pembayaran</span>
                <span className="font-medium text-[#1C1917]">Tunai</span>
              </div>
            </div>

            <div className="border-t border-b border-[#1C1917]/20 py-3 space-y-1.5 text-sm">
              {payment && (
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#1C1917]">Jumlah Dibayarkan</span>
                  <span className="font-mono text-lg font-bold text-[#1C1917] tabular-nums">
                    {formatRupiah(payment.amount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#57534E]">
                <span>Harga Final Pesanan</span>
                <span className="font-mono tabular-nums">{formatRupiah(order.finalPrice)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#57534E]">
                <span>Total Telah Dibayar</span>
                <span className="font-mono tabular-nums">{formatRupiah(order.totalPaid)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-[#1C1917]">
                <span>Sisa Tagihan ({order.paymentStatus})</span>
                <span className="font-mono tabular-nums">
                  {remaining !== null ? formatRupiah(remaining) : '—'}
                </span>
              </div>
            </div>

            {payment?.notes && (
              <p className="text-xs text-[#57534E]">Catatan: {payment.notes}</p>
            )}

            <div className="flex justify-end pt-4">
              <div className="text-center text-xs text-[#57534E] w-44">
                <p>Penerima,</p>
                <div className="h-12" />
                <p className="font-semibold text-[#1C1917] border-t border-[#1C1917]/30 pt-1">
                  {payment?.recordedByName || settings.businessName}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="no-print flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E5E0D8] text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
}
