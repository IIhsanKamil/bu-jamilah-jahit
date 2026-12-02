import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { submitPublicReservation } from '../../lib/firestoreService';
import { getTodayWITA } from '../../lib/utils';
import {
  FABRIC_PROVIDERS,
  SERVICE_TYPES,
  type FabricProvider,
  type ServiceType,
} from '../../types';
import { useToast } from '../Toast';
import { TimeInput24 } from '../TimeInput24';

interface WalkInOrderModalProps {
  onClose: () => void;
  onCreated: (orderId: string) => void;
}

export function WalkInOrderModal({ onClose, onCreated }: WalkInOrderModalProps) {
  const { user, staffProfile } = useAuth();
  const { showToast } = useToast();
  const today = getTodayWITA();

  const [customerName, setCustomerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Baju');
  const [clothingType, setClothingType] = useState('');
  const [modelDescription, setModelDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [fabricDescription, setFabricDescription] = useState('');
  const [fabricColor, setFabricColor] = useState('');
  const [fabricProvider, setFabricProvider] = useState<FabricProvider>('Pelanggan');
  const [requestedConsultationDate, setRequestedConsultationDate] = useState(today);
  const [requestedConsultationTime, setRequestedConsultationTime] = useState('10:00');
  const [requestedPickupDate, setRequestedPickupDate] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !whatsappNumber.trim() || !clothingType.trim()) return;
    const parsedQty = Math.max(1, Math.floor(Number(quantity) || 1));
    setSaving(true);
    try {
      const res = await submitPublicReservation(
        {
          customerName,
          whatsappNumber,
          address: address || 'Datang langsung',
          serviceType,
          clothingType,
          modelDescription: modelDescription || clothingType,
          quantity: parsedQty,
          fabricDescription,
          fabricColor,
          fabricProvider,
          additionalNotes: '',
          requestedConsultationDate,
          requestedConsultationTime,
          requestedPickupDate,
        },
        {
          isWalkInByOwner: true,
          actorName: staffProfile?.fullName || 'Pemilik',
          actorUid: user?.uid || 'owner',
        }
      );
      showToast(`Pesanan ${res.orderCode} berhasil dicatat.`);
      onCreated(res.orderId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pesanan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#E5E0D8] rounded-2xl max-w-xl w-full p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1917] font-sans">
              Catat Pesanan Baru (Datang Langsung / WA)
            </h2>
            <p className="text-xs text-[#57534E]">
              Ukuran dan harga final dapat langsung diisi setelah pesanan tersimpan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#57534E] hover:bg-[#FAF9F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Nama Pelanggan *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama lengkap"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">No. WhatsApp *</label>
              <input
                type="tel"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="0812..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Alamat *</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat pelanggan"
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Kategori *</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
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
              <label className="text-xs font-medium text-[#1C1917]">Jenis Pakaian *</label>
              <input
                type="text"
                required
                value={clothingType}
                onChange={(e) => setClothingType(e.target.value)}
                placeholder="Kemeja / Gamis / Permak"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Jumlah *</label>
              <input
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
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#1C1917]">Deskripsi Model *</label>
            <textarea
              required
              rows={2}
              value={modelDescription}
              onChange={(e) => setModelDescription(e.target.value)}
              placeholder="Detail model pakaian atau bagian yang dipermak"
              className="w-full p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Keterangan Bahan</label>
              <input
                type="text"
                value={fabricDescription}
                onChange={(e) => setFabricDescription(e.target.value)}
                placeholder="Katun / Brokat"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Warna Bahan</label>
              <input
                type="text"
                value={fabricColor}
                onChange={(e) => setFabricColor(e.target.value)}
                placeholder="Krem / Navy"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Sumber Bahan</label>
              <select
                value={fabricProvider}
                onChange={(e) => setFabricProvider(e.target.value as FabricProvider)}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Tanggal Kunjungan</label>
              <input
                type="date"
                value={requestedConsultationDate}
                onChange={(e) => setRequestedConsultationDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Jam (WITA)</label>
              <TimeInput24
                value={requestedConsultationTime}
                onChange={setRequestedConsultationTime}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1917]">Rencana Ambil</label>
              <input
                type="date"
                value={requestedPickupDate}
                onChange={(e) => setRequestedPickupDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E0D8]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[#E5E0D8] text-sm text-[#57534E]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan & Buka Detail'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
