import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  orderBy,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  createStaffEmailAuthAccount,
} from './firebase';
import {
  calculatePaymentStatus,
  computeTrackingKey,
  generateDocId,
  getCurrentYearWITA,
  getTodayWITA,
  normalizeWhatsApp,
  sanitizeEmailKey,
} from './utils';
import {
  DEFAULT_BUSINESS_SETTINGS,
  type AppointmentRecord,
  type AppointmentStatus,
  type AppointmentType,
  type BusinessSettings,
  type FabricProvider,
  type MeasurementRecord,
  type OrderAttachment,
  type OrderRecord,
  type OrderStatus,
  type PaymentRecord,
  type PaymentType,
  type PublicTrackingRecord,
  type ServiceType,
  type StaffInvite,
  type StaffRole,
  type StaffUser,
  type StatusHistoryRecord,
} from '../types';

function clampStr(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

// ==========================================
// 1. BUSINESS SETTINGS
// ==========================================

export async function fetchBusinessSettings(): Promise<BusinessSettings> {
  const path = 'business_settings/profile';
  try {
    const snap = await getDoc(doc(db, 'business_settings', 'profile'));
    if (!snap.exists()) {
      return { ...DEFAULT_BUSINESS_SETTINGS };
    }
    return { ...DEFAULT_BUSINESS_SETTINGS, ...(snap.data() as BusinessSettings) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeBusinessSettings(
  onData: (settings: BusinessSettings) => void
): Unsubscribe {
  const path = 'business_settings/profile';
  return onSnapshot(
    doc(db, 'business_settings', 'profile'),
    (snap) => {
      if (!snap.exists()) {
        onData({ ...DEFAULT_BUSINESS_SETTINGS });
      } else {
        onData({ ...DEFAULT_BUSINESS_SETTINGS, ...(snap.data() as BusinessSettings) });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  const path = 'business_settings/profile';
  try {
    const cleanBusinessName = clampStr(settings.businessName, 120) || 'Bu Jamilah Jahit';
    const cleanWelcomeTitle =
      clampStr(settings.welcomeTitle, 200) || DEFAULT_BUSINESS_SETTINGS.welcomeTitle;
    await setDoc(doc(db, 'business_settings', 'profile'), {
      businessName: cleanBusinessName,
      welcomeTitle: cleanWelcomeTitle,
      welcomeSubtitle: clampStr(settings.welcomeSubtitle, 500),
      description: clampStr(settings.description, 1000),
      address: clampStr(settings.address, 400),
      whatsappNumber: clampStr(settings.whatsappNumber, 30),
      operatingHours: clampStr(settings.operatingHours, 200),
      sinceYear: clampStr(settings.sinceYear, 10) || '2002',
      googleMapsUrl: clampStr(settings.googleMapsUrl, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==========================================
// 2. UNIQUE ORDER & RECEIPT CODE GENERATORS
// ==========================================

async function nextSequence(counterPrefix: 'orders' | 'receipts'): Promise<{
  year: number;
  seq: number;
}> {
  const year = getCurrentYearWITA();
  const counterId = `${counterPrefix}_${year}`;
  const counterRef = doc(db, 'counters', counterId);
  const path = `counters/${counterId}`;
  try {
    const seq = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(counterRef);
      if (!snap.exists()) {
        transaction.set(counterRef, {
          year,
          lastSeq: 1,
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const current = Number(snap.data().lastSeq) || 0;
      const next = current + 1;
      transaction.update(counterRef, {
        lastSeq: next,
        updatedAt: serverTimestamp(),
      });
      return next;
    });
    return { year, seq };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function generateUniqueOrderCode(): Promise<string> {
  const { year, seq } = await nextSequence('orders');
  const yy = String(year).slice(-2);
  return `BJ${yy}${String(seq).padStart(4, '0')}`;
}

export async function generateUniqueReceiptNumber(): Promise<string> {
  const { year, seq } = await nextSequence('receipts');
  return `KW-${year}-${String(seq).padStart(5, '0')}`;
}

// ==========================================
// 3. PUBLIC RESERVATION & TRACKING
// ==========================================

export interface ReservationInput {
  customerName: string;
  whatsappNumber: string;
  address: string;
  referralSource?: string;
  serviceType: ServiceType;
  clothingType: string;
  modelDescription: string;
  quantity: number;
  fabricDescription: string;
  fabricColor: string;
  fabricProvider: FabricProvider;
  additionalNotes: string;
  requestedConsultationDate: string;
  requestedConsultationTime: string;
  requestedPickupDate: string;
  referenceImage?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' } | null;
}

export async function submitPublicReservation(
  input: ReservationInput,
  options?: { isWalkInByOwner?: boolean; actorName?: string; actorUid?: string }
): Promise<{ orderId: string; orderCode: string; trackingKey: string }> {
  const orderCode = await generateUniqueOrderCode();
  const normalizedWa = normalizeWhatsApp(input.whatsappNumber);
  if (normalizedWa.length < 8) {
    throw new Error('Nomor WhatsApp tidak valid. Masukkan minimal 8 digit angka.');
  }
  const trackingKey = await computeTrackingKey(orderCode, normalizedWa);
  const orderId = generateDocId('ord');
  const appointmentId = generateDocId('apt');
  const historyId = generateDocId('hist');

  const isOwnerWalkIn = Boolean(options?.isWalkInByOwner);
  const initialNote = isOwnerWalkIn
    ? 'Pesanan dicatat langsung oleh pengelola.'
    : 'Permintaan reservasi diterima dari formulir website.';

  const orderData = {
    orderCode,
    trackingKey,
    customerKey: normalizedWa,
    customerName: clampStr(input.customerName, 120),
    whatsappNumber: clampStr(input.whatsappNumber, 30),
    address: clampStr(input.address, 400),
    referralSource: clampStr(input.referralSource, 120),
    serviceType: input.serviceType,
    clothingType: clampStr(input.clothingType, 120),
    modelDescription: clampStr(input.modelDescription, 1000),
    quantity: Math.max(1, Math.min(500, Math.round(Number(input.quantity) || 1))),
    fabricDescription: clampStr(input.fabricDescription, 400),
    fabricColor: clampStr(input.fabricColor, 120),
    fabricProvider: input.fabricProvider,
    additionalNotes: clampStr(input.additionalNotes, 1000),
    hasReferenceImage: Boolean(input.referenceImage),
    requestedConsultationDate: clampStr(input.requestedConsultationDate, 20),
    requestedConsultationTime: clampStr(input.requestedConsultationTime, 20),
    requestedPickupDate: clampStr(input.requestedPickupDate, 20),
    confirmedConsultationDate: '',
    confirmedConsultationTime: '',
    confirmedPickupDate: '',
    expectedCompletionDate: '',
    scheduleChangeReason: '',
    finalPrice: null,
    totalPaid: 0,
    paymentStatus: 'Belum Bayar' as const,
    paymentNotes: '',
    orderStatus: 'Pesanan Masuk' as const,
    latestProgressNote: initialNote,
    privateAdminNotes: '',
    isSample: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const publicTrackingData = {
    orderId,
    orderCode,
    customerName: orderData.customerName,
    serviceType: orderData.serviceType,
    clothingType: orderData.clothingType,
    modelDescription: orderData.modelDescription,
    quantity: orderData.quantity,
    finalPrice: null,
    totalPaid: 0,
    paymentStatus: 'Belum Bayar' as const,
    requestedConsultationDate: orderData.requestedConsultationDate,
    requestedConsultationTime: orderData.requestedConsultationTime,
    confirmedConsultationDate: '',
    confirmedConsultationTime: '',
    requestedPickupDate: orderData.requestedPickupDate,
    confirmedPickupDate: '',
    expectedCompletionDate: '',
    scheduleChangeReason: '',
    orderStatus: 'Pesanan Masuk' as const,
    latestProgressNote: initialNote,
    isSample: false,
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', orderId), orderData);
  batch.set(doc(db, 'public_tracking', trackingKey), publicTrackingData);

  if (input.requestedConsultationDate) {
    batch.set(doc(db, 'appointments', appointmentId), {
      orderId,
      orderCode,
      customerName: orderData.customerName,
      clothingType: orderData.clothingType,
      appointmentType: 'Konsultasi' as AppointmentType,
      requestedDate: orderData.requestedConsultationDate,
      requestedTime: orderData.requestedConsultationTime,
      confirmedDate: '',
      confirmedTime: '',
      appointmentStatus: 'Menunggu Konfirmasi' as AppointmentStatus,
      notes: 'Permintaan jadwal konsultasi awal dari pelanggan.',
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'order_status_history', historyId), {
    orderId,
    orderCode,
    previousStatus: '',
    newStatus: 'Pesanan Masuk' as OrderStatus,
    statusNote: initialNote,
    updatedByName: isOwnerWalkIn ? clampStr(options?.actorName || 'Pemilik', 120) : 'Pelanggan (Website)',
    updatedByUid: isOwnerWalkIn ? clampStr(options?.actorUid || 'owner', 128) : 'public',
    isSample: false,
    createdAt: serverTimestamp(),
  });

  if (input.referenceImage) {
    batch.set(doc(db, 'orders', orderId, 'attachments', 'reference'), {
      dataUrl: input.referenceImage.dataUrl,
      mimeType: input.referenceImage.mimeType,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return { orderId, orderCode, trackingKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function lookupPublicTracking(
  orderCode: string,
  whatsappNumber: string
): Promise<PublicTrackingRecord | null> {
  const trackingKey = await computeTrackingKey(orderCode, whatsappNumber);
  const path = `public_tracking/${trackingKey}`;
  try {
    const snap = await getDoc(doc(db, 'public_tracking', trackingKey));
    if (!snap.exists()) return null;
    return snap.data() as PublicTrackingRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribePublicTracking(
  trackingKey: string,
  onData: (record: PublicTrackingRecord | null) => void
): Unsubscribe {
  const path = `public_tracking/${trackingKey}`;
  return onSnapshot(
    doc(db, 'public_tracking', trackingKey),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as PublicTrackingRecord);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// ==========================================
// 4. ADMIN ORDER SUBSCRIPTIONS & MUTATIONS
// ==========================================

export function subscribeOrders(onData: (orders: OrderRecord[]) => void): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: OrderRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderRecord, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOrderById(
  orderId: string,
  onData: (order: OrderRecord | null) => void
): Unsubscribe {
  const path = `orders/${orderId}`;
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
      } else {
        onData({ id: snap.id, ...(snap.data() as Omit<OrderRecord, 'id'>) });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function fetchOrderReferenceImage(orderId: string): Promise<OrderAttachment | null> {
  const path = `orders/${orderId}/attachments/reference`;
  try {
    const snap = await getDoc(doc(db, 'orders', orderId, 'attachments', 'reference'));
    if (!snap.exists()) return null;
    return snap.data() as OrderAttachment;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOrderBasicInfo(
  order: OrderRecord,
  patch: {
    customerName: string;
    whatsappNumber: string;
    address: string;
    serviceType: ServiceType;
    clothingType: string;
    modelDescription: string;
    quantity: number;
    fabricDescription: string;
    fabricColor: string;
    fabricProvider: FabricProvider;
    additionalNotes: string;
    privateAdminNotes: string;
  }
): Promise<void> {
  const normalizedWa = normalizeWhatsApp(patch.whatsappNumber);
  if (normalizedWa.length < 8) {
    throw new Error('Nomor WhatsApp tidak valid.');
  }
  const newTrackingKey = await computeTrackingKey(order.orderCode, normalizedWa);
  const batch = writeBatch(db);

  const updatedFields = {
    trackingKey: newTrackingKey,
    customerKey: normalizedWa,
    customerName: clampStr(patch.customerName, 120),
    whatsappNumber: clampStr(patch.whatsappNumber, 30),
    address: clampStr(patch.address, 400),
    serviceType: patch.serviceType,
    clothingType: clampStr(patch.clothingType, 120),
    modelDescription: clampStr(patch.modelDescription, 1000),
    quantity: Math.max(1, Math.min(500, Math.round(Number(patch.quantity) || 1))),
    fabricDescription: clampStr(patch.fabricDescription, 400),
    fabricColor: clampStr(patch.fabricColor, 120),
    fabricProvider: patch.fabricProvider,
    additionalNotes: clampStr(patch.additionalNotes, 1000),
    privateAdminNotes: clampStr(patch.privateAdminNotes, 1000),
    updatedAt: serverTimestamp(),
  };

  batch.update(doc(db, 'orders', order.id), updatedFields);

  const trackingPayload = {
    orderId: order.id,
    orderCode: order.orderCode,
    customerName: updatedFields.customerName,
    serviceType: updatedFields.serviceType,
    clothingType: updatedFields.clothingType,
    modelDescription: updatedFields.modelDescription,
    quantity: updatedFields.quantity,
    finalPrice: order.finalPrice,
    totalPaid: order.totalPaid,
    paymentStatus: order.paymentStatus,
    requestedConsultationDate: order.requestedConsultationDate,
    requestedConsultationTime: order.requestedConsultationTime,
    confirmedConsultationDate: order.confirmedConsultationDate,
    confirmedConsultationTime: order.confirmedConsultationTime,
    requestedPickupDate: order.requestedPickupDate,
    confirmedPickupDate: order.confirmedPickupDate,
    expectedCompletionDate: order.expectedCompletionDate,
    scheduleChangeReason: order.scheduleChangeReason,
    orderStatus: order.orderStatus,
    latestProgressNote: order.latestProgressNote,
    isSample: order.isSample,
    updatedAt: serverTimestamp(),
  };

  if (newTrackingKey !== order.trackingKey) {
    batch.delete(doc(db, 'public_tracking', order.trackingKey));
    batch.set(doc(db, 'public_tracking', newTrackingKey), trackingPayload);
  } else {
    batch.set(doc(db, 'public_tracking', order.trackingKey), trackingPayload);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateOrderSchedule(
  order: OrderRecord,
  schedule: {
    confirmedConsultationDate: string;
    confirmedConsultationTime: string;
    confirmedPickupDate: string;
    expectedCompletionDate: string;
    scheduleChangeReason: string;
  }
): Promise<void> {
  const completionChanged =
    Boolean(order.expectedCompletionDate) &&
    schedule.expectedCompletionDate !== order.expectedCompletionDate;
  if (completionChanged && !schedule.scheduleChangeReason.trim()) {
    throw new Error(
      'Alasan perubahan jadwal wajib diisi saat mengubah tanggal target selesai agar pelanggan mengetahui penjelasannya.'
    );
  }

  const batch = writeBatch(db);
  const fields = {
    confirmedConsultationDate: clampStr(schedule.confirmedConsultationDate, 20),
    confirmedConsultationTime: clampStr(schedule.confirmedConsultationTime, 20),
    confirmedPickupDate: clampStr(schedule.confirmedPickupDate, 20),
    expectedCompletionDate: clampStr(schedule.expectedCompletionDate, 20),
    scheduleChangeReason: clampStr(schedule.scheduleChangeReason, 500),
    updatedAt: serverTimestamp(),
  };

  batch.update(doc(db, 'orders', order.id), fields);
  batch.update(doc(db, 'public_tracking', order.trackingKey), fields);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateOrderFinalPrice(
  order: OrderRecord,
  finalPrice: number | null,
  paymentNotes: string
): Promise<void> {
  const sanitizedPrice =
    finalPrice === null || Number.isNaN(finalPrice) ? null : Math.max(0, Math.round(finalPrice));
  const nextPaymentStatus = calculatePaymentStatus(sanitizedPrice, order.totalPaid);

  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', order.id), {
    finalPrice: sanitizedPrice,
    paymentStatus: nextPaymentStatus,
    paymentNotes: clampStr(paymentNotes, 500),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'public_tracking', order.trackingKey), {
    finalPrice: sanitizedPrice,
    paymentStatus: nextPaymentStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateOrderStatus(
  order: OrderRecord,
  newStatus: OrderStatus,
  statusNote: string,
  actor: { uid: string; name: string }
): Promise<void> {
  const historyId = generateDocId('hist');
  const cleanNote = clampStr(statusNote, 500);
  const batch = writeBatch(db);

  // Hanya ubah 3 field persis sesuai whitelist staf di firestore.rules
  batch.update(doc(db, 'orders', order.id), {
    orderStatus: newStatus,
    latestProgressNote: cleanNote || `Status diperbarui menjadi ${newStatus}.`,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'public_tracking', order.trackingKey), {
    orderStatus: newStatus,
    latestProgressNote: cleanNote || `Status diperbarui menjadi ${newStatus}.`,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'order_status_history', historyId), {
    orderId: order.id,
    orderCode: order.orderCode,
    previousStatus: order.orderStatus,
    newStatus,
    statusNote: cleanNote || `Status diubah dari ${order.orderStatus} ke ${newStatus}.`,
    updatedByName: clampStr(actor.name, 120),
    updatedByUid: clampStr(actor.uid, 128),
    isSample: order.isSample,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// ==========================================
// 5. APPOINTMENTS (CALENDAR & SCHEDULING)
// ==========================================

export function subscribeAppointments(
  onData: (appointments: AppointmentRecord[]) => void
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, 'appointments'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppointmentRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createAppointment(input: {
  order: OrderRecord;
  appointmentType: AppointmentType;
  requestedDate: string;
  requestedTime: string;
  confirmedDate: string;
  confirmedTime: string;
  appointmentStatus: AppointmentStatus;
  notes: string;
}): Promise<void> {
  const appointmentId = generateDocId('apt');
  const batch = writeBatch(db);
  batch.set(doc(db, 'appointments', appointmentId), {
    orderId: input.order.id,
    orderCode: input.order.orderCode,
    customerName: input.order.customerName,
    clothingType: input.order.clothingType,
    appointmentType: input.appointmentType,
    requestedDate: clampStr(input.requestedDate, 20),
    requestedTime: clampStr(input.requestedTime, 20),
    confirmedDate: clampStr(input.confirmedDate, 20),
    confirmedTime: clampStr(input.confirmedTime, 20),
    appointmentStatus: input.appointmentStatus,
    notes: clampStr(input.notes, 500),
    isSample: input.order.isSample,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (input.appointmentStatus === 'Dikonfirmasi' && input.confirmedDate) {
    const syncFields: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (input.appointmentType === 'Konsultasi' || input.appointmentType === 'Pengukuran') {
      syncFields.confirmedConsultationDate = clampStr(input.confirmedDate, 20);
      syncFields.confirmedConsultationTime = clampStr(input.confirmedTime, 20);
    } else if (input.appointmentType === 'Pengambilan') {
      syncFields.confirmedPickupDate = clampStr(input.confirmedDate, 20);
    }
    batch.update(doc(db, 'orders', input.order.id), syncFields);
    batch.update(doc(db, 'public_tracking', input.order.trackingKey), syncFields);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentId}`);
  }
}

export async function updateAppointmentRecord(
  appointment: AppointmentRecord,
  order: OrderRecord | undefined,
  patch: {
    confirmedDate: string;
    confirmedTime: string;
    appointmentStatus: AppointmentStatus;
    notes: string;
  }
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'appointments', appointment.id), {
    confirmedDate: clampStr(patch.confirmedDate, 20),
    confirmedTime: clampStr(patch.confirmedTime, 20),
    appointmentStatus: patch.appointmentStatus,
    notes: clampStr(patch.notes, 500),
    updatedAt: serverTimestamp(),
  });

  if (order && patch.appointmentStatus === 'Dikonfirmasi' && patch.confirmedDate) {
    const syncFields: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (appointment.appointmentType === 'Konsultasi' || appointment.appointmentType === 'Pengukuran') {
      syncFields.confirmedConsultationDate = clampStr(patch.confirmedDate, 20);
      syncFields.confirmedConsultationTime = clampStr(patch.confirmedTime, 20);
    } else if (appointment.appointmentType === 'Pengambilan') {
      syncFields.confirmedPickupDate = clampStr(patch.confirmedDate, 20);
    }
    batch.update(doc(db, 'orders', order.id), syncFields);
    batch.update(doc(db, 'public_tracking', order.trackingKey), syncFields);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function deleteAppointmentRecord(appointmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'appointments', appointmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${appointmentId}`);
  }
}

// ==========================================
// 6. MEASUREMENTS PER ORDER & CUSTOMER HISTORY
// ==========================================

export function subscribeCustomerMeasurements(
  customerKey: string,
  onData: (items: MeasurementRecord[]) => void
): Unsubscribe {
  const path = 'order_measurements';
  const q = query(collection(db, 'order_measurements'), where('customerKey', '==', customerKey));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MeasurementRecord, 'id'>),
      }));
      list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addMeasurementRecord(input: {
  order: OrderRecord;
  measurementName: string;
  measurementValue: string;
  measurementUnit: string;
  notes: string;
}): Promise<void> {
  const id = generateDocId('msr');
  try {
    await setDoc(doc(db, 'order_measurements', id), {
      orderId: input.order.id,
      orderCode: input.order.orderCode,
      customerKey: input.order.customerKey,
      clothingType: input.order.clothingType,
      measurementName: clampStr(input.measurementName, 100),
      measurementValue: clampStr(input.measurementValue, 40),
      measurementUnit: clampStr(input.measurementUnit || 'cm', 20),
      notes: clampStr(input.notes, 300),
      isSample: input.order.isSample,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `order_measurements/${id}`);
  }
}

export async function updateMeasurementRecord(
  id: string,
  patch: { measurementName: string; measurementValue: string; measurementUnit: string; notes: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'order_measurements', id), {
      measurementName: clampStr(patch.measurementName, 100),
      measurementValue: clampStr(patch.measurementValue, 40),
      measurementUnit: clampStr(patch.measurementUnit || 'cm', 20),
      notes: clampStr(patch.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `order_measurements/${id}`);
  }
}

export async function deleteMeasurementRecord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'order_measurements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `order_measurements/${id}`);
  }
}

export async function copyMeasurementsToOrder(
  targetOrder: OrderRecord,
  sourceMeasurements: MeasurementRecord[]
): Promise<void> {
  if (sourceMeasurements.length === 0) return;
  const batch = writeBatch(db);
  for (const m of sourceMeasurements) {
    const id = generateDocId('msr');
    batch.set(doc(db, 'order_measurements', id), {
      orderId: targetOrder.id,
      orderCode: targetOrder.orderCode,
      customerKey: targetOrder.customerKey,
      clothingType: targetOrder.clothingType,
      measurementName: clampStr(m.measurementName, 100),
      measurementValue: clampStr(m.measurementValue, 40),
      measurementUnit: clampStr(m.measurementUnit || 'cm', 20),
      notes: clampStr(m.notes ? `${m.notes} (disalin dari ${m.orderCode})` : `Disalin dari ${m.orderCode}`, 300),
      isSample: targetOrder.isSample,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'order_measurements');
  }
}

// ==========================================
// 7. STATUS HISTORY
// ==========================================

export function subscribeOrderStatusHistory(
  orderId: string,
  onData: (items: StatusHistoryRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'order_status_history'), where('orderId', '==', orderId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StatusHistoryRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'order_status_history');
    }
  );
}

export function subscribeRecentStatusHistory(
  onData: (items: StatusHistoryRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'order_status_history'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.slice(0, 15).map((d) => ({
          id: d.id,
          ...(d.data() as Omit<StatusHistoryRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'order_status_history');
    }
  );
}

// ==========================================
// 8. OPTIONAL CASH PAYMENTS & REVENUE
// ==========================================

export function subscribeAllPayments(onData: (items: PaymentRecord[]) => void): Unsubscribe {
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaymentRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'payments');
    }
  );
}

export function subscribeOrderPayments(
  orderId: string,
  onData: (items: PaymentRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'payments'), where('orderId', '==', orderId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PaymentRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'payments');
    }
  );
}

export async function recordCashPayment(input: {
  order: OrderRecord;
  existingPayments: PaymentRecord[];
  paymentType: PaymentType;
  amount: number;
  paymentDate: string;
  notes: string;
  actor: { uid: string; name: string };
}): Promise<{ receiptNumber: string }> {
  const cleanAmount = Math.round(Number(input.amount) || 0);
  if (cleanAmount <= 0) {
    throw new Error('Nominal pembayaran harus lebih dari Rp0.');
  }
  const receiptNumber = await generateUniqueReceiptNumber();
  const paymentId = generateDocId('pay');

  const newTotalPaid =
    input.existingPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) + cleanAmount;
  const newPaymentStatus = calculatePaymentStatus(input.order.finalPrice, newTotalPaid);

  const batch = writeBatch(db);
  batch.set(doc(db, 'payments', paymentId), {
    orderId: input.order.id,
    orderCode: input.order.orderCode,
    customerName: input.order.customerName,
    paymentType: input.paymentType,
    amount: cleanAmount,
    paymentMethod: 'Tunai' as const,
    receiptNumber,
    paymentDate: clampStr(input.paymentDate || getTodayWITA(), 20),
    notes: clampStr(input.notes, 400),
    recordedByName: clampStr(input.actor.name, 120),
    recordedByUid: clampStr(input.actor.uid, 128),
    isSample: input.order.isSample,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'orders', input.order.id), {
    totalPaid: newTotalPaid,
    paymentStatus: newPaymentStatus,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'public_tracking', input.order.trackingKey), {
    totalPaid: newTotalPaid,
    paymentStatus: newPaymentStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { receiptNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${paymentId}`);
  }
}

export async function deleteCashPayment(
  order: OrderRecord,
  paymentToDelete: PaymentRecord,
  remainingPayments: PaymentRecord[]
): Promise<void> {
  const newTotalPaid = remainingPayments
    .filter((p) => p.id !== paymentToDelete.id)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const newPaymentStatus = calculatePaymentStatus(order.finalPrice, newTotalPaid);

  const batch = writeBatch(db);
  batch.delete(doc(db, 'payments', paymentToDelete.id));
  batch.update(doc(db, 'orders', order.id), {
    totalPaid: newTotalPaid,
    paymentStatus: newPaymentStatus,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'public_tracking', order.trackingKey), {
    totalPaid: newTotalPaid,
    paymentStatus: newPaymentStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `payments/${paymentToDelete.id}`);
  }
}

// ==========================================
// 9. STAFF ACCOUNT MANAGEMENT (OWNER ONLY)
// ==========================================

export function subscribeStaffUsers(onData: (items: StaffUser[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'staff_users'),
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as StaffUser));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'staff_users');
    }
  );
}

export function subscribeStaffInvites(onData: (items: StaffInvite[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'staff_invites'),
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<StaffInvite, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'staff_invites');
    }
  );
}

export async function createGoogleStaffInvite(input: {
  fullName: string;
  email: string;
  role: StaffRole;
}): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase();
  const emailKey = sanitizeEmailKey(cleanEmail);
  try {
    await setDoc(doc(db, 'staff_invites', emailKey), {
      email: clampStr(cleanEmail, 160),
      fullName: clampStr(input.fullName, 120),
      role: input.role,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `staff_invites/${emailKey}`);
  }
}

export async function createEmailPasswordStaffAccount(input: {
  fullName: string;
  email: string;
  password: string;
  role: StaffRole;
}): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase();
  const { uid } = await createStaffEmailAuthAccount(cleanEmail, input.password);
  try {
    await setDoc(doc(db, 'staff_users', uid), {
      uid,
      fullName: clampStr(input.fullName, 120),
      email: clampStr(cleanEmail, 160),
      role: input.role,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `staff_users/${uid}`);
  }
}

export async function toggleStaffUserActive(staff: StaffUser): Promise<void> {
  try {
    await updateDoc(doc(db, 'staff_users', staff.uid), {
      isActive: !staff.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `staff_users/${staff.uid}`);
  }
}

export async function deleteStaffInvite(inviteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff_invites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff_invites/${inviteId}`);
  }
}

// ==========================================
// 10. OPTIONAL SAMPLE DATA (LOAD & CLEAR)
// ==========================================

function offsetDateWITA(daysDelta: number): string {
  const today = getTodayWITA();
  const base = new Date(`${today}T12:00:00`);
  base.setDate(base.getDate() + daysDelta);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function loadOptionalSampleData(actor: { uid: string; name: string }): Promise<void> {
  const today = getTodayWITA();
  const samples = [
    {
      customerName: 'Ibu Rahmawati (Contoh)',
      whatsappNumber: '081200001001',
      address: 'Jl. Contoh Mawar No. 12',
      referralSource: 'Tetangga / Rekomendasi',
      serviceType: 'Kebaya' as ServiceType,
      clothingType: 'Kebaya Modern Brokat',
      modelDescription: 'Kebaya modern kerah sabrina, lengan panjang kancing bungkus, furing halus.',
      quantity: 1,
      fabricDescription: 'Brokat tile bunga + kain satin furing',
      fabricColor: 'Champagne / Krem Muda',
      fabricProvider: 'Pelanggan' as FabricProvider,
      additionalNotes: 'Untuk acara wisuda keluarga.',
      requestedConsultationDate: today,
      requestedConsultationTime: '10:00',
      requestedPickupDate: offsetDateWITA(5),
      confirmedConsultationDate: today,
      confirmedConsultationTime: '10:00',
      confirmedPickupDate: offsetDateWITA(5),
      expectedCompletionDate: offsetDateWITA(3),
      scheduleChangeReason: '',
      finalPrice: 350000,
      paymentAmount: 150000,
      paymentType: 'DP' as PaymentType,
      orderStatus: 'Penjahitan dan Pemasangan Aksesori' as OrderStatus,
      latestProgressNote: 'Pola dan pemotongan selesai, sedang proses jahit badan utama.',
      measurements: [
        { name: 'Lingkar Badan', val: '94', notes: 'Longgar nyaman' },
        { name: 'Lingkar Pinggang', val: '78', notes: '' },
        { name: 'Panjang Lengan', val: '55', notes: '' },
        { name: 'Panjang Baju', val: '68', notes: '' },
      ],
    },
    {
      customerName: 'Bapak Hendra (Contoh)',
      whatsappNumber: '081200001002',
      address: 'Perumahan Contoh Blok C4',
      referralSource: 'Pelanggan Lama',
      serviceType: 'Baju' as ServiceType,
      clothingType: 'Kemeja Batik Lengan Panjang',
      modelDescription: 'Kemeja batik reguler fit, saku bobok dada kiri, lapis trikot.',
      quantity: 2,
      fabricDescription: 'Batik katun tulis',
      fabricColor: 'Cokelat Sogan',
      fabricProvider: 'Pelanggan' as FabricProvider,
      additionalNotes: 'Motif depan dibuat menyambung di kancing.',
      requestedConsultationDate: offsetDateWITA(1),
      requestedConsultationTime: '14:00',
      requestedPickupDate: offsetDateWITA(7),
      confirmedConsultationDate: '',
      confirmedConsultationTime: '',
      confirmedPickupDate: '',
      expectedCompletionDate: '',
      scheduleChangeReason: '',
      finalPrice: null,
      paymentAmount: 0,
      paymentType: null,
      orderStatus: 'Pesanan Masuk' as OrderStatus,
      latestProgressNote: 'Permintaan reservasi baru menunggu konfirmasi jadwal dari Bu Jamilah.',
      measurements: [],
    },
    {
      customerName: 'Siti Aisyah (Contoh)',
      whatsappNumber: '081200001003',
      address: 'Jl. Contoh Kenanga No. 8',
      referralSource: 'WhatsApp',
      serviceType: 'Gamis' as ServiceType,
      clothingType: 'Gamis Syari A-Line',
      modelDescription: 'Gamis A-line resleting depan busui, saku kanan, manset kancing.',
      quantity: 1,
      fabricDescription: 'Katun Toyobo',
      fabricColor: 'Hijau Sage',
      fabricProvider: 'Pelanggan' as FabricProvider,
      additionalNotes: 'Panjang gamis dibuat pas mata kaki.',
      requestedConsultationDate: offsetDateWITA(-6),
      requestedConsultationTime: '09:30',
      requestedPickupDate: today,
      confirmedConsultationDate: offsetDateWITA(-6),
      confirmedConsultationTime: '09:30',
      confirmedPickupDate: today,
      expectedCompletionDate: offsetDateWITA(-1),
      scheduleChangeReason: '',
      finalPrice: 220000,
      paymentAmount: 220000,
      paymentType: 'Pelunasan' as PaymentType,
      orderStatus: 'Selesai / Siap Diambil' as OrderStatus,
      latestProgressNote: 'Jahitan selesai disetrika dan sudah dikemas rapi. Siap diambil.',
      measurements: [
        { name: 'Lingkar Badan', val: '98', notes: '' },
        { name: 'Panjang Rok / Celana / Gamis', val: '136', notes: 'Pas mata kaki' },
        { name: 'Panjang Lengan', val: '57', notes: '' },
      ],
    },
  ];

  for (const s of samples) {
    const orderCode = await generateUniqueOrderCode();
    const normalizedWa = normalizeWhatsApp(s.whatsappNumber);
    const trackingKey = await computeTrackingKey(orderCode, normalizedWa);
    const orderId = generateDocId('ord_smp');
    const paymentStatus = calculatePaymentStatus(s.finalPrice, s.paymentAmount);

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), {
      orderCode,
      trackingKey,
      customerKey: normalizedWa,
      customerName: s.customerName,
      whatsappNumber: s.whatsappNumber,
      address: s.address,
      referralSource: s.referralSource,
      serviceType: s.serviceType,
      clothingType: s.clothingType,
      modelDescription: s.modelDescription,
      quantity: s.quantity,
      fabricDescription: s.fabricDescription,
      fabricColor: s.fabricColor,
      fabricProvider: s.fabricProvider,
      additionalNotes: s.additionalNotes,
      hasReferenceImage: false,
      requestedConsultationDate: s.requestedConsultationDate,
      requestedConsultationTime: s.requestedConsultationTime,
      requestedPickupDate: s.requestedPickupDate,
      confirmedConsultationDate: s.confirmedConsultationDate,
      confirmedConsultationTime: s.confirmedConsultationTime,
      confirmedPickupDate: s.confirmedPickupDate,
      expectedCompletionDate: s.expectedCompletionDate,
      scheduleChangeReason: s.scheduleChangeReason,
      finalPrice: s.finalPrice,
      totalPaid: s.paymentAmount,
      paymentStatus,
      paymentNotes: '',
      orderStatus: s.orderStatus,
      latestProgressNote: s.latestProgressNote,
      privateAdminNotes: 'Data simulasi contoh — dapat dihapus kapan saja dari Dashboard.',
      isSample: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'public_tracking', trackingKey), {
      orderId,
      orderCode,
      customerName: s.customerName,
      serviceType: s.serviceType,
      clothingType: s.clothingType,
      modelDescription: s.modelDescription,
      quantity: s.quantity,
      finalPrice: s.finalPrice,
      totalPaid: s.paymentAmount,
      paymentStatus,
      requestedConsultationDate: s.requestedConsultationDate,
      requestedConsultationTime: s.requestedConsultationTime,
      confirmedConsultationDate: s.confirmedConsultationDate,
      confirmedConsultationTime: s.confirmedConsultationTime,
      requestedPickupDate: s.requestedPickupDate,
      confirmedPickupDate: s.confirmedPickupDate,
      expectedCompletionDate: s.expectedCompletionDate,
      scheduleChangeReason: s.scheduleChangeReason,
      orderStatus: s.orderStatus,
      latestProgressNote: s.latestProgressNote,
      isSample: true,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'appointments', generateDocId('apt_smp')), {
      orderId,
      orderCode,
      customerName: s.customerName,
      clothingType: s.clothingType,
      appointmentType: 'Konsultasi' as AppointmentType,
      requestedDate: s.requestedConsultationDate,
      requestedTime: s.requestedConsultationTime,
      confirmedDate: s.confirmedConsultationDate,
      confirmedTime: s.confirmedConsultationTime,
      appointmentStatus: (s.confirmedConsultationDate
        ? 'Dikonfirmasi'
        : 'Menunggu Konfirmasi') as AppointmentStatus,
      notes: 'Jadwal simulasi contoh.',
      isSample: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'order_status_history', generateDocId('hist_smp')), {
      orderId,
      orderCode,
      previousStatus: 'Pesanan Masuk',
      newStatus: s.orderStatus,
      statusNote: s.latestProgressNote,
      updatedByName: actor.name,
      updatedByUid: actor.uid,
      isSample: true,
      createdAt: serverTimestamp(),
    });

    for (const m of s.measurements) {
      batch.set(doc(db, 'order_measurements', generateDocId('msr_smp')), {
        orderId,
        orderCode,
        customerKey: normalizedWa,
        clothingType: s.clothingType,
        measurementName: m.name,
        measurementValue: m.val,
        measurementUnit: 'cm',
        notes: m.notes,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (s.paymentAmount > 0 && s.paymentType) {
      const receiptNumber = await generateUniqueReceiptNumber();
      batch.set(doc(db, 'payments', generateDocId('pay_smp')), {
        orderId,
        orderCode,
        customerName: s.customerName,
        paymentType: s.paymentType,
        amount: s.paymentAmount,
        paymentMethod: 'Tunai' as const,
        receiptNumber,
        paymentDate: today,
        notes: 'Catatan pembayaran tunai (data contoh).',
        recordedByName: actor.name,
        recordedByUid: actor.uid,
        isSample: true,
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }
  }
}

export async function clearOptionalSampleData(): Promise<void> {
  const collectionsToClean = [
    'appointments',
    'order_measurements',
    'order_status_history',
    'payments',
  ];

  try {
    const sampleOrdersSnap = await getDocs(
      query(collection(db, 'orders'), where('isSample', '==', true))
    );
    const batch = writeBatch(db);

    for (const orderDoc of sampleOrdersSnap.docs) {
      const data = orderDoc.data() as OrderRecord;
      batch.delete(orderDoc.ref);
      if (data.trackingKey) {
        batch.delete(doc(db, 'public_tracking', data.trackingKey));
      }
      if (data.hasReferenceImage) {
        batch.delete(doc(db, 'orders', orderDoc.id, 'attachments', 'reference'));
      }
    }

    for (const colName of collectionsToClean) {
      const snap = await getDocs(query(collection(db, colName), where('isSample', '==', true)));
      for (const d of snap.docs) {
        batch.delete(d.ref);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'orders');
  }
}
