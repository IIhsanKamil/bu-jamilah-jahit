import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Terjadi gangguan sementara saat memuat data. Silakan muat ulang halaman.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.includes('Quota exceeded')) {
        readable =
          'Batas penggunaan harian gratis Firestore telah tercapai. Kuota akan otomatis direset besok.';
      } else if (parsed?.error?.includes('Missing or insufficient permissions')) {
        readable = 'Akses ditolak oleh aturan keamanan database. Pastikan Anda sudah masuk dengan akun yang berwenang.';
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E0D8] rounded-2xl p-6 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#9A3412]/10 text-[#9A3412] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold text-[#1C1917]">Terjadi Kendala Sistem</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
