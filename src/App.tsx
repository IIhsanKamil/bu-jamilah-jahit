import React, { useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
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

function parseHashRoute(): { area: AppArea; publicRoute: PublicRoute; adminTab: AdminTab } {
  const hash = (window.location.hash || '#/').replace(/^#/, '');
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
      adminTab: seg && validTabs.includes(seg) ? seg : 'dashboard',
    };
  }
  if (hash.startsWith('/layanan')) return { area: 'public', publicRoute: 'services', adminTab: 'dashboard' };
  if (hash.startsWith('/reservasi')) return { area: 'public', publicRoute: 'reserve', adminTab: 'dashboard' };
  if (hash.startsWith('/lacak')) return { area: 'public', publicRoute: 'track', adminTab: 'dashboard' };
  return { area: 'public', publicRoute: 'home', adminTab: 'dashboard' };
}

function BuJamilahApp() {
  const { authLoading, isAuthorized, isOwner } = useAuth();
  const initial = parseHashRoute();

  const [area, setArea] = useState<AppArea>(initial.area);
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(initial.publicRoute);
  const [activeHomeSection, setActiveHomeSection] = useState<'top' | 'cara-reservasi'>('top');
  const scrollLockUntilRef = useRef<number>(0);
  const [adminTab, setAdminTab] = useState<AdminTab>(initial.adminTab);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [walkInOpen, setWalkInOpen] = useState(false);

  const [selectedServiceForRes, setSelectedServiceForRes] = useState<ServiceType>('Baju');
  const [prefillTrack, setPrefillTrack] = useState<{ code: string; wa: string }>({
    code: '',
    wa: '',
  });

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [recentHistory, setRecentHistory] = useState<StatusHistoryRecord[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);

  // Sync URL hash for GitHub Pages compatibility
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setArea(parsed.area);
      setPublicRoute(parsed.publicRoute);
      setAdminTab(parsed.adminTab);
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
      return;
    }
    setAdminDataLoading(true);
    let ordersReady = false;

    const unsubOrders = subscribeOrders((list) => {
      setOrders(list);
      if (!ordersReady) {
        ordersReady = true;
        setAdminDataLoading(false);
      }
    });
    const unsubApts = subscribeAppointments(setAppointments);
    const unsubHist = subscribeRecentStatusHistory(setRecentHistory);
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
  }, [authLoading, isAuthorized, isOwner, area]);

  // Keep topbar active underline synced when scrolling between Beranda and Cara Pesan
  useEffect(() => {
    if (area !== 'public' || publicRoute !== 'home') {
      return;
    }
    const handleScroll = () => {
      if (Date.now() < scrollLockUntilRef.current) return;
      const el = document.getElementById('cara-reservasi');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= 240 && rect.bottom > 80) {
        setActiveHomeSection('cara-reservasi');
      } else if (rect.top > 240) {
        setActiveHomeSection('top');
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [area, publicRoute]);

  const navigatePublic = (route: PublicRoute, sectionId?: string) => {
    setArea('public');
    setPublicRoute(route);
    const hashMap: Record<PublicRoute, string> = {
      home: '#/',
      services: '#/layanan',
      reserve: '#/reservasi',
      track: '#/lacak',
    };
    window.location.hash = hashMap[route];
    if (sectionId === 'cara-reservasi') {
      setActiveHomeSection('cara-reservasi');
      scrollLockUntilRef.current = Date.now() + 800;
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (sectionId) {
      setActiveHomeSection('top');
      scrollLockUntilRef.current = Date.now() + 600;
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      setActiveHomeSection('top');
      scrollLockUntilRef.current = Date.now() + 600;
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
