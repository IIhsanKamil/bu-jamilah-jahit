import React, { useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/Toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  playNotificationChime,
  sendBrowserNotification,
  type AdminNotification,
} from './lib/notifications';
import {
  subscribeAllPayments,
  subscribeAppointments,
  subscribeBusinessSettings,
  subscribeOrders,
  subscribeRecentStatusHistory,
} from './lib/firestoreService';
import {
  DEFAULT_BUSINESS_SETTINGS,
  type AppointmentRecord,
  type BusinessSettings,
  type OrderRecord,
  type PaymentRecord,
  type ServiceType,
  type StatusHistoryRecord,
} from './types';
import { PublicNavbar, type PublicRoute } from './components/public/PublicNavbar';
import { HomePage } from './components/public/HomePage';
import { ReservationForm } from './components/public/ReservationForm';
import { OrderTrackingPage } from './components/public/OrderTrackingPage';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminLayout, type AdminTab } from './components/admin/AdminLayout';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { OrderListPage } from './components/admin/OrderListPage';
import { OrderDetailPage } from './components/admin/OrderDetailPage';
import { CalendarPage } from './components/admin/CalendarPage';
import { HistoryPage } from './components/admin/HistoryPage';
import { PaymentsPage } from './components/admin/PaymentsPage';
import { SettingsPage } from './components/admin/SettingsPage';
import { WalkInOrderModal } from './components/admin/WalkInOrderModal';

type AppArea = 'public' | 'admin';

type HomeSection = 'top' | 'layanan' | 'cara-reservasi';

function parseHashRoute(): {
  area: AppArea;
  publicRoute: PublicRoute;
  homeSection: HomeSection;
  adminTab: AdminTab;
  trackCode: string;
  trackWa: string;
} {
  const rawHash = (window.location.hash || '#/').replace(/^#/, '');
  const [hash, queryPart = ''] = rawHash.split('?');
  const params = new URLSearchParams(queryPart);
  if (hash.startsWith('/admin')) {
    const seg = hash.split('/')[2] as AdminTab | undefined;
    const validTabs: AdminTab[] = [
      'dashboard',
      'orders',
      'calendar',
      'history',
      'payments',
      'settings',
    ];
    return {
      area: 'admin',
      publicRoute: 'home',
      homeSection: 'top',
      adminTab: seg && validTabs.includes(seg) ? seg : 'dashboard',
      trackCode: '',
      trackWa: '',
    };
  }
  if (hash.startsWith('/layanan')) {
    return {
      area: 'public',
      publicRoute: 'home',
      homeSection: 'layanan',
      adminTab: 'dashboard',
      trackCode: '',
      trackWa: '',
    };
  }
  if (hash.startsWith('/cara-pesan')) {
    return {
      area: 'public',
      publicRoute: 'home',
      homeSection: 'cara-reservasi',
      adminTab: 'dashboard',
      trackCode: '',
      trackWa: '',
    };
  }
  if (hash.startsWith('/reservasi')) {
    return {
      area: 'public',
      publicRoute: 'reserve',
      homeSection: 'top',
      adminTab: 'dashboard',
      trackCode: '',
      trackWa: '',
    };
  }
  if (hash.startsWith('/lacak')) {
    return {
      area: 'public',
      publicRoute: 'track',
      homeSection: 'top',
      adminTab: 'dashboard',
      trackCode: (params.get('kode') || '').trim().toUpperCase(),
      trackWa: (params.get('wa') || '').trim(),
    };
  }
  return {
    area: 'public',
    publicRoute: 'home',
    homeSection: 'top',
    adminTab: 'dashboard',
    trackCode: '',
    trackWa: '',
  };
}

function BuJamilahApp() {
  const { user, authLoading, isAuthorized, isOwner } = useAuth();
  const { showToast } = useToast();
  const initial = parseHashRoute();

  const [area, setArea] = useState<AppArea>(initial.area);
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(initial.publicRoute);
  const [activeHomeSection, setActiveHomeSection] = useState<HomeSection>(initial.homeSection);
  const scrollLockUntilRef = useRef<number>(0);
  const [adminTab, setAdminTab] = useState<AdminTab>(initial.adminTab);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [walkInOpen, setWalkInOpen] = useState(false);

  const [selectedServiceForRes, setSelectedServiceForRes] = useState<ServiceType>('Baju');
  const [prefillTrack, setPrefillTrack] = useState<{ code: string; wa: string }>({
    code: initial.trackCode,
    wa: initial.trackWa,
  });

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [recentHistory, setRecentHistory] = useState<StatusHistoryRecord[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const ordersInitializedRef = useRef(false);
  const knownHistoryIdsRef = useRef<Set<string>>(new Set());
  const historyInitializedRef = useRef(false);

  // Scroll to initial section if loaded directly via #/layanan or #/cara-pesan
  useEffect(() => {
    if (initial.area === 'public' && initial.publicRoute === 'home' && initial.homeSection !== 'top') {
      const targetId = initial.homeSection;
      scrollLockUntilRef.current = Date.now() + 900;
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync URL hash for GitHub Pages compatibility
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setArea(parsed.area);
      setPublicRoute(parsed.publicRoute);
      setAdminTab(parsed.adminTab);
      if (parsed.publicRoute === 'home' && Date.now() >= scrollLockUntilRef.current) {
        setActiveHomeSection(parsed.homeSection);
        if (parsed.homeSection !== 'top') {
          window.setTimeout(() => {
            document
              .getElementById(parsed.homeSection)
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      if (parsed.publicRoute === 'track' && (parsed.trackCode || parsed.trackWa)) {
        setPrefillTrack({ code: parsed.trackCode, wa: parsed.trackWa });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Subscribe to public business settings
  useEffect(() => {
    const unsub = subscribeBusinessSettings(setSettings);
    return () => unsub();
  }, []);

  // Subscribe to private admin collections ONLY after authentication & role authorization
  useEffect(() => {
    if (authLoading || !isAuthorized || area !== 'admin') {
      ordersInitializedRef.current = false;
      historyInitializedRef.current = false;
      knownOrderIdsRef.current.clear();
      knownHistoryIdsRef.current.clear();
      return;
    }
    setAdminDataLoading(true);
    let ordersReady = false;

    const unsubOrders = subscribeOrders((list) => {
      if (!ordersInitializedRef.current) {
        knownOrderIdsRef.current = new Set(list.map((o) => o.id));
        ordersInitializedRef.current = true;
      } else {
        const newlyAdded = list.filter((o) => !knownOrderIdsRef.current.has(o.id));
        list.forEach((o) => knownOrderIdsRef.current.add(o.id));

        const alertOrders = newlyAdded.filter((o) => !o.isSample);
        if (alertOrders.length > 0) {
          const freshItems: AdminNotification[] = alertOrders.map((o) => ({
            id: `order-${o.id}-${Date.now()}`,
            type: 'new_order',
            orderId: o.id,
            orderCode: o.orderCode,
            title: 'Pesanan Baru Masuk',
            detail: `${o.customerName} (${o.orderCode}) · ${o.clothingType} (${o.quantity} pcs)`,
            createdAt: Date.now(),
            read: false,
          }));
          setNotifications((prev) => [...freshItems, ...prev].slice(0, 25));
          playNotificationChime();
          const first = alertOrders[0];
          const msg =
            alertOrders.length === 1
              ? `Pesanan baru: ${first.customerName} (${first.orderCode}) — ${first.clothingType}`
              : `${alertOrders.length} pesanan baru masuk`;
          showToast(msg, 'success');
          sendBrowserNotification('Pesanan Baru — Bu Jamilah Jahit', msg);
        }
      }

      setOrders(list);
      if (!ordersReady) {
        ordersReady = true;
        setAdminDataLoading(false);
      }
    });

    const unsubApts = subscribeAppointments(setAppointments);
    const unsubHist = subscribeRecentStatusHistory((histList) => {
      if (!historyInitializedRef.current) {
        knownHistoryIdsRef.current = new Set(histList.map((h) => h.id));
        historyInitializedRef.current = true;
      } else {
        const newlyAddedHist = histList.filter((h) => !knownHistoryIdsRef.current.has(h.id));
        histList.forEach((h) => knownHistoryIdsRef.current.add(h.id));

        const otherUpdates = newlyAddedHist.filter(
          (h) => h.previousStatus !== '' && h.updatedByUid !== user?.uid
        );
        if (otherUpdates.length > 0) {
          const freshItems: AdminNotification[] = otherUpdates.map((h) => ({
            id: `hist-${h.id}-${Date.now()}`,
            type: 'status_update',
            orderId: h.orderId,
            orderCode: h.orderCode,
            title: 'Status Pesanan Diperbarui',
            detail: `${h.orderCode} → ${h.newStatus} (oleh ${h.updatedByName})`,
            createdAt: Date.now(),
            read: false,
          }));
          setNotifications((prev) => [...freshItems, ...prev].slice(0, 25));
          playNotificationChime();
          const first = otherUpdates[0];
          const msg = `${first.orderCode} diperbarui ke "${first.newStatus}" oleh ${first.updatedByName}`;
          showToast(msg, 'success');
          sendBrowserNotification('Pembaruan Status — Bu Jamilah Jahit', msg);
        }
      }
      setRecentHistory(histList);
    });

    let unsubPay: (() => void) | undefined;
    if (isOwner) {
      unsubPay = subscribeAllPayments(setPayments);
    } else {
      setPayments([]);
    }

    return () => {
      unsubOrders();
      unsubApts();
      unsubHist();
      unsubPay?.();
    };
  }, [authLoading, isAuthorized, isOwner, area, user?.uid, showToast]);

  // Show unread count in browser tab title when in admin area
  useEffect(() => {
    const baseTitle = `${settings.businessName || 'Bu Jamilah Jahit'} — Sistem Reservasi & Manajemen Jahit`;
    const unread = notifications.filter((n) => !n.read).length;
    if (area === 'admin' && unread > 0) {
      document.title = `(${unread}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [area, notifications, settings.businessName]);

  // Keep topbar active underline synced when scrolling between Beranda, Layanan, and Cara Pesan
  useEffect(() => {
    if (area !== 'public' || publicRoute !== 'home') {
      return;
    }
    const handleScroll = () => {
      if (Date.now() < scrollLockUntilRef.current) return;
      const caraEl = document.getElementById('cara-reservasi');
      const layananEl = document.getElementById('layanan');
      const caraRect = caraEl?.getBoundingClientRect();
      const layananRect = layananEl?.getBoundingClientRect();

      if (caraRect && caraRect.top <= 240 && caraRect.bottom > 80) {
        setActiveHomeSection('cara-reservasi');
      } else if (layananRect && layananRect.top <= 240 && layananRect.bottom > 80) {
        setActiveHomeSection('layanan');
      } else {
        setActiveHomeSection('top');
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [area, publicRoute]);

  const navigatePublic = (route: PublicRoute, sectionId?: string) => {
    setArea('public');
    const targetRoute: PublicRoute = route === 'services' ? 'home' : route;
    const effectiveSection = route === 'services' ? 'layanan' : sectionId;
    setPublicRoute(targetRoute);

    const hashMap: Record<PublicRoute, string> = {
      home:
        effectiveSection === 'layanan'
          ? '#/layanan'
          : effectiveSection === 'cara-reservasi'
            ? '#/cara-pesan'
            : '#/',
      services: '#/layanan',
      reserve: '#/reservasi',
      track: '#/lacak',
    };

    if (effectiveSection === 'layanan' || effectiveSection === 'cara-reservasi') {
      setActiveHomeSection(effectiveSection);
      scrollLockUntilRef.current = Date.now() + 900;
      window.location.hash = hashMap[targetRoute];
      window.setTimeout(() => {
        document
          .getElementById(effectiveSection)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (effectiveSection) {
      setActiveHomeSection('top');
      scrollLockUntilRef.current = Date.now() + 600;
      window.location.hash = hashMap[targetRoute];
      window.setTimeout(() => {
        document.getElementById(effectiveSection)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      setActiveHomeSection('top');
      scrollLockUntilRef.current = Date.now() + 800;
      window.location.hash = hashMap[targetRoute];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateAdmin = (tab: AdminTab = 'dashboard') => {
    setArea('admin');
    setSelectedOrderId(null);
    setAdminTab(tab);
    window.location.hash = `#/admin/${tab}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrderDetail = (orderId: string) => {
    setSelectedOrderId(orderId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ADMIN PORTAL
  if (area === 'admin') {
    if (authLoading) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <p className="text-sm text-[#57534E]">Memeriksa sesi masuk...</p>
        </div>
      );
    }

    if (!isAuthorized) {
      return (
        <AdminLoginPage
          settings={settings}
          onBackPublic={() => navigatePublic('home')}
        />
      );
    }

    const tabTitles: Record<AdminTab, string> = {
      dashboard: 'Dashboard Operasional',
      orders: selectedOrderId ? 'Detail Pesanan' : 'Daftar Pesanan',
      calendar: 'Kalender & Penjadwalan',
      history: 'Riwayat Pesanan',
      payments: 'Pembayaran & Pendapatan',
      settings: 'Pengaturan Usaha & Staf',
    };

    const effectiveTab: AdminTab =
      !isOwner && (adminTab === 'payments' || adminTab === 'settings') ? 'dashboard' : adminTab;

    return (
      <>
        <AdminLayout
          settings={settings}
          activeTab={effectiveTab}
          pageTitle={selectedOrderId ? 'Detail Pesanan' : tabTitles[effectiveTab]}
          notifications={notifications}
          onOpenNotificationOrder={(orderId, notifId) => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
            );
            setAdminTab('orders');
            openOrderDetail(orderId);
          }}
          onMarkAllNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClearNotifications={() => setNotifications([])}
          onChangeTab={navigateAdmin}
          onGoPublic={() => navigatePublic('home')}
        >
          {selectedOrderId ? (
            <OrderDetailPage
              orderId={selectedOrderId}
              settings={settings}
              allAppointments={appointments}
              onBack={() => setSelectedOrderId(null)}
            />
          ) : effectiveTab === 'dashboard' ? (
            <AdminDashboard
              settings={settings}
              orders={orders}
              appointments={appointments}
              payments={payments}
              recentHistory={recentHistory}
              loading={adminDataLoading}
              onOpenOrder={openOrderDetail}
              onGoToOrders={() => navigateAdmin('orders')}
              onGoToCalendar={() => navigateAdmin('calendar')}
              onOpenWalkInModal={() => setWalkInOpen(true)}
            />
          ) : effectiveTab === 'orders' ? (
            <OrderListPage
              settings={settings}
              orders={orders}
              onOpenOrder={openOrderDetail}
              onOpenWalkInModal={() => setWalkInOpen(true)}
            />
          ) : effectiveTab === 'calendar' ? (
            <CalendarPage
              orders={orders}
              appointments={appointments}
              onOpenOrder={openOrderDetail}
            />
          ) : effectiveTab === 'history' ? (
            <HistoryPage orders={orders} onOpenOrder={openOrderDetail} />
          ) : effectiveTab === 'payments' && isOwner ? (
            <PaymentsPage
              settings={settings}
              orders={orders}
              payments={payments}
              onOpenOrder={openOrderDetail}
            />
          ) : effectiveTab === 'settings' && isOwner ? (
            <SettingsPage settings={settings} />
          ) : null}
        </AdminLayout>

        {walkInOpen && (
          <WalkInOrderModal
            onClose={() => setWalkInOpen(false)}
            onCreated={(newId) => {
              setWalkInOpen(false);
              setAdminTab('orders');
              setSelectedOrderId(newId);
            }}
          />
        )}
      </>
    );
  }

  // PUBLIC CUSTOMER WEBSITE
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      <PublicNavbar
        settings={settings}
        activeRoute={publicRoute}
        activeSection={publicRoute === 'home' ? activeHomeSection : null}
        onNavigate={navigatePublic}
        onOpenAdmin={() => navigateAdmin('dashboard')}
      />

      {publicRoute === 'home' && (
        <HomePage
          settings={settings}
          onNavigate={navigatePublic}
          onSelectServiceForReservation={(service) => {
            setSelectedServiceForRes(service);
            navigatePublic('reserve');
          }}
          onOpenAdmin={() => navigateAdmin('dashboard')}
        />
      )}

      {publicRoute === 'services' && (
        <HomePage
          settings={settings}
          showServicesOnly
          onNavigate={navigatePublic}
          onSelectServiceForReservation={(service) => {
            setSelectedServiceForRes(service);
            navigatePublic('reserve');
          }}
          onOpenAdmin={() => navigateAdmin('dashboard')}
        />
      )}

      {publicRoute === 'reserve' && (
        <ReservationForm
          settings={settings}
          initialService={selectedServiceForRes}
          onBackHome={() => navigatePublic('home')}
          onGoToTracking={(code, wa) => {
            setPrefillTrack({ code, wa });
            navigatePublic('track');
          }}
        />
      )}

      {publicRoute === 'track' && (
        <OrderTrackingPage
          settings={settings}
          initialOrderCode={prefillTrack.code}
          initialWhatsapp={prefillTrack.wa}
          onBackHome={() => navigatePublic('home')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BuJamilahApp />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
