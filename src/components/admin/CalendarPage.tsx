import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  createAppointment,
  updateAppointmentRecord,
} from '../../lib/firestoreService';
import { formatTanggalID, formatTanggalPendekID, getTodayWITA } from '../../lib/utils';
import type {
  AppointmentRecord,
  AppointmentStatus,
  AppointmentType,
  OrderRecord,
} from '../../types';
import { useToast } from '../Toast';

type CalendarView = 'day' | 'week' | 'month';

interface CalendarPageProps {
  orders: OrderRecord[];
  appointments: AppointmentRecord[];
  onOpenOrder: (orderId: string) => void;
}

function addDays(dateStr: string, delta: number): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getMonthGrid(year: number, monthIndex: number): string[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startDow = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: string[] = [];
  for (let i = 0; i < startDow; i++) cells.push('');
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(
      `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    );
  }
  return cells;
}

export function CalendarPage({ orders, appointments, onOpenOrder }: CalendarPageProps) {
  const { isOwner } = useAuth();
  const { showToast } = useToast();
  const today = getTodayWITA();

  const [view, setView] = useState<CalendarView>('week');
  const [selectedDate, setSelectedDate] = useState(today);
  const [editingApt, setEditingApt] = useState<AppointmentRecord | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editStatus, setEditStatus] = useState<AppointmentStatus>('Dikonfirmasi');
  const [editNotes, setEditNotes] = useState('');

  // Add Appointment Modal
  const [showAdd, setShowAdd] = useState(false);
  const [newOrderId, setNewOrderId] = useState('');
  const [newType, setNewType] = useState<AppointmentType>('Konsultasi');
  const [newDate, setNewDate] = useState(today);
  const [newTime, setNewTime] = useState('10:00');
  const [newNotes, setNewNotes] = useState('');

  const ordersById = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  // Detect overlapping confirmed appointments
  const overlapSlotKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of appointments) {
      if (a.appointmentStatus === 'Dikonfirmasi' && a.confirmedDate && a.confirmedTime) {
        const key = `${a.confirmedDate}_${a.confirmedTime}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const overlaps = new Set<string>();
    counts.forEach((count, key) => {
      if (count > 1) overlaps.add(key);
    });
    return overlaps;
  }, [appointments]);

  // Unified calendar items (appointments + target completion + confirmed pickup)
  const itemsByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        orderId: string;
        orderCode: string;
        customerName: string;
        label: string;
        time: string;
        status: string;
        isOverlap: boolean;
        appointment?: AppointmentRecord;
      }[]
    >();

    const push = (date: string, item: {
      id: string;
      orderId: string;
      orderCode: string;
      customerName: string;
      label: string;
      time: string;
      status: string;
      isOverlap: boolean;
      appointment?: AppointmentRecord;
    }) => {
      if (!date) return;
      const list = map.get(date) ?? [];
      list.push(item);
      map.set(date, list);
    };

    for (const a of appointments) {
      if (a.appointmentStatus === 'Dibatalkan') continue;
      const activeDate = a.confirmedDate || a.requestedDate;
      const activeTime = a.confirmedTime || a.requestedTime;
      const key = `${a.confirmedDate}_${a.confirmedTime}`;
      push(activeDate, {
        id: a.id,
        orderId: a.orderId,
        orderCode: a.orderCode,
        customerName: a.customerName,
        label: `${a.appointmentType} (${a.clothingType})`,
        time: activeTime,
        status: a.appointmentStatus,
        isOverlap: a.appointmentStatus === 'Dikonfirmasi' && overlapSlotKeys.has(key),
        appointment: a,
      });
    }

    for (const o of orders) {
      if (o.orderStatus === 'Dibatalkan' || o.orderStatus === 'Sudah Diambil') continue;
      if (o.expectedCompletionDate) {
        push(o.expectedCompletionDate, {
          id: `comp_${o.id}`,
          orderId: o.id,
          orderCode: o.orderCode,
          customerName: o.customerName,
          label: `Target Selesai — ${o.clothingType}`,
          time: '',
          status: o.orderStatus,
          isOverlap: false,
        });
      }
      if (o.confirmedPickupDate) {
        push(o.confirmedPickupDate, {
          id: `pick_${o.id}`,
          orderId: o.id,
          orderCode: o.orderCode,
          customerName: o.customerName,
          label: `Pengambilan Dikonfirmasi — ${o.clothingType}`,
          time: '',
          status: o.orderStatus,
          isOverlap: false,
        });
      }
    }

    return map;
  }, [appointments, orders, overlapSlotKeys]);

  const weekDates = useMemo(() => {
    const base = new Date(`${selectedDate}T12:00:00`);
    const dow = (base.getDay() + 6) % 7;
    const monday = addDays(selectedDate, -dow);
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [selectedDate]);

  const monthInfo = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const cells = getMonthGrid(y, m - 1);
    const title = new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
    return { cells, title };
  }, [selectedDate]);

  const pendingRequests = useMemo(
    () => appointments.filter((a) => a.appointmentStatus === 'Menunggu Konfirmasi'),
    [appointments]
  );

  const activeOrdersForPicker = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'Sudah Diambil' && o.orderStatus !== 'Dibatalkan'),
    [orders]
  );

  const openEdit = (apt: AppointmentRecord) => {
    setEditingApt(apt);
    setEditDate(apt.confirmedDate || apt.requestedDate || today);
    setEditTime(apt.confirmedTime || apt.requestedTime || '10:00');
    setEditStatus(apt.appointmentStatus === 'Menunggu Konfirmasi' ? 'Dikonfirmasi' : apt.appointmentStatus);
    setEditNotes(apt.notes || '');
  };

  const handleSaveAptEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApt) return;
    try {
      await updateAppointmentRecord(editingApt, ordersById.get(editingApt.orderId), {
        confirmedDate: editDate,
        confirmedTime: editTime,
        appointmentStatus: editStatus,
        notes: editNotes,
      });
      setEditingApt(null);
      showToast('Jadwal berhasil diperbarui.');
    } catch {
      showToast('Gagal memperbarui jadwal.', 'error');
    }
  };

  const handleCreateApt = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = ordersById.get(newOrderId);
    if (!order) return;
    try {
      await createAppointment({
        order,
        appointmentType: newType,
        requestedDate: newDate,
        requestedTime: newTime,
        confirmedDate: newDate,
        confirmedTime: newTime,
        appointmentStatus: 'Dikonfirmasi',
        notes: newNotes,
      });
      setShowAdd(false);
      setNewNotes('');
      showToast('Jadwal baru berhasil ditambahkan.');
    } catch {
      showToast('Gagal menambah jadwal.', 'error');
    }
  };

  const stepCalendar = (direction: -1 | 1) => {
    if (view === 'day') {
      setSelectedDate(addDays(selectedDate, direction));
    } else if (view === 'week') {
      setSelectedDate(addDays(selectedDate, direction * 7));
    } else {
      const [y, m] = selectedDate.split('-').map(Number);
      const next = new Date(y, m - 1 + direction, 1);
      setSelectedDate(
        `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Overlap Alert Banner */}
      {overlapSlotKeys.size > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#B45309]/10 border border-[#B45309]/30 text-sm text-[#B45309]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Terdapat Jadwal Janji Temu yang Bersamaan</p>
            <p className="text-xs text-[#1C1917] mt-0.5">
              Ada {overlapSlotKeys.size} slot waktu dengan lebih dari satu janji temu terkonfirmasi.
              Periksa tanda peringatan pada kalender di bawah untuk menyesuaikan jam jika perlu.
            </p>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-xl self-start">
          {(
            [
              { id: 'day', label: 'Harian' },
              { id: 'week', label: 'Mingguan' },
              { id: 'month', label: 'Bulanan' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setView(t.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
                view === t.id ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => stepCalendar(-1)}
            aria-label="Sebelumnya"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E5E0D8] bg-white flex items-center justify-center hover:bg-[#F2EFE9]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E0D8] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F2EFE9]"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => stepCalendar(1)}
            aria-label="Berikutnya"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E5E0D8] bg-white flex items-center justify-center hover:bg-[#F2EFE9]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setNewOrderId(activeOrdersForPicker[0]?.id ?? '');
                setNewDate(selectedDate);
                setShowAdd(true);
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#9A3412] text-white text-xs font-medium hover:bg-[#7C2D12]"
            >
              <Plus className="w-4 h-4" />
              Tambah Jadwal
            </button>
          )}
        </div>
      </div>

      {/* Pending Appointment Requests */}
      {pendingRequests.length > 0 && (
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#B45309] font-sans">
            Permintaan Jadwal Menunggu Konfirmasi ({pendingRequests.length})
          </h2>
          <div className="divide-y divide-[#E5E0D8]">
            {pendingRequests.map((apt) => (
              <div
                key={apt.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">
                    {apt.customerName} · {apt.appointmentType} ({apt.clothingType})
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    <span className="font-mono text-[#9A3412]">{apt.orderCode}</span> · Usulan:{' '}
                    {formatTanggalID(apt.requestedDate)}
                    {apt.requestedTime ? ` · ${apt.requestedTime} WITA` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => openEdit(apt)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#9A3412] text-white text-xs font-medium hover:bg-[#7C2D12]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Konfirmasi / Ubah
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenOrder(apt.orderId)}
                    className="min-h-[40px] px-3 rounded-xl border border-[#E5E0D8] text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
                  >
                    Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Calendar Views */}
      {view === 'day' && (
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">
            {formatTanggalID(selectedDate)}
          </h2>
          {(itemsByDate.get(selectedDate) ?? []).length === 0 ? (
            <p className="text-sm text-[#78716C] py-6">Tidak ada agenda terjadwal pada tanggal ini.</p>
          ) : (
            <div className="divide-y divide-[#E5E0D8]">
              {(itemsByDate.get(selectedDate) ?? []).map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {item.time ? `${item.time} WITA · ` : ''}
                      {item.customerName}
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      <span className="font-mono text-[#9A3412]">{item.orderCode}</span> ·{' '}
                      {item.label} · {item.status}
                    </p>
                    {item.isOverlap && (
                      <p className="text-xs font-semibold text-[#B45309] mt-1 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Waktu bersamaan dengan jadwal lain
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && item.appointment && (
                      <button
                        type="button"
                        onClick={() => openEdit(item.appointment!)}
                        className="min-h-[38px] px-3 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#1C1917]"
                      >
                        Atur Jadwal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenOrder(item.orderId)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#FAF9F6] border border-[#E5E0D8] text-xs font-medium text-[#9A3412]"
                    >
                      Buka Pesanan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {view === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const list = itemsByDate.get(d) ?? [];
            const isToday = d === today;
            return (
              <div
                key={d}
                className={`bg-white border rounded-2xl p-3.5 space-y-2.5 ${
                  isToday ? 'border-[#9A3412]' : 'border-[#E5E0D8]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(d);
                      setView('day');
                    }}
                    className={`text-xs font-semibold font-mono tabular-nums ${
                      isToday ? 'text-[#9A3412]' : 'text-[#1C1917]'
                    }`}
                  >
                    {formatTanggalPendekID(d)}
                  </button>
                  <span className="text-[11px] font-mono text-[#78716C]">{list.length}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-[#A8A29E] py-2">Kosong</p>
                ) : (
                  <div className="space-y-2">
                    {list.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          item.appointment && isOwner
                            ? openEdit(item.appointment)
                            : onOpenOrder(item.orderId)
                        }
                        className={`w-full text-left p-2 rounded-xl border text-xs transition-colors ${
                          item.isOverlap
                            ? 'bg-[#B45309]/10 border-[#B45309]/40'
                            : 'bg-[#FAF9F6] border-[#E5E0D8] hover:border-[#9A3412]/50'
                        }`}
                      >
                        <p className="font-semibold text-[#1C1917] truncate">
                          {item.time ? `${item.time} ` : ''}
                          {item.customerName}
                        </p>
                        <p className="text-[11px] text-[#57534E] truncate mt-0.5">{item.label}</p>
                        {item.isOverlap && (
                          <p className="text-[10px] font-semibold text-[#B45309] mt-0.5">
                            Bentrok jam
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <section className="bg-white border border-[#E5E0D8] rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">{monthInfo.title}</h2>
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-medium text-[#57534E]">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {monthInfo.cells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`empty_${idx}`} className="h-16 sm:h-24" />;
              const list = itemsByDate.get(dateStr) ?? [];
              const isToday = dateStr === today;
              const hasOverlap = list.some((i) => i.isOverlap);
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dateStr);
                    setView('day');
                  }}
                  className={`h-16 sm:h-24 p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    isToday
                      ? 'border-[#9A3412] bg-[#9A3412]/5'
                      : 'border-[#E5E0D8] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-[#1C1917] tabular-nums">
                    {Number(dateStr.slice(-2))}
                  </span>
                  {list.length > 0 && (
                    <span
                      className={`text-[10px] sm:text-xs font-medium truncate ${
                        hasOverlap ? 'text-[#B45309]' : 'text-[#9A3412]'
                      }`}
                    >
                      {list.length} agenda
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Edit / Confirm Appointment Modal */}
      {editingApt && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E0D8] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#1C1917] font-sans">
                  Konfirmasi / Ubah Jadwal
                </h3>
                <p className="text-xs text-[#57534E]">
                  {editingApt.customerName} · {editingApt.orderCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingApt(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#57534E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAptEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1917]">Tanggal Dikonfirmasi</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1917]">Jam (WITA)</label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Status Jadwal</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as AppointmentStatus)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  <option value="Dikonfirmasi">Dikonfirmasi</option>
                  <option value="Usulan Alternatif">Usulan Alternatif</option>
                  <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Dibatalkan">Dibatalkan</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Catatan Perubahan Jadwal</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Catatan jadwal atau alternatif waktu"
                  className="w-full p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingApt(null)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E5E0D8] text-sm text-[#57534E]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Appointment Modal */}
      {showAdd && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E0D8] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
              <h3 className="text-base font-semibold text-[#1C1917] font-sans">
                Tambah Jadwal Janji Temu
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#57534E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateApt} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Pilih Pesanan</label>
                <select
                  required
                  value={newOrderId}
                  onChange={(e) => setNewOrderId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  <option value="">— Pilih pesanan —</option>
                  {activeOrdersForPicker.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderCode} — {o.customerName} ({o.clothingType})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Jenis Jadwal</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as AppointmentType)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                >
                  <option value="Konsultasi">Konsultasi</option>
                  <option value="Pengukuran">Pengukuran</option>
                  <option value="Pengambilan">Pengambilan</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1917]">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1917]">Jam (WITA)</label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#1C1917]">Catatan</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Opsional"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#E5E0D8] text-sm text-[#57534E]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12]"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
