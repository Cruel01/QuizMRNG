import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan tak terduga pada aplikasi.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F26] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 transition-colors">
          <div className="max-w-md w-full bg-white dark:bg-[#131A3A] border border-slate-200 dark:border-[#253059] rounded-2xl p-6 text-center space-y-4 shadow-sm dark:shadow-xl">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Terjadi Kendala Tampilan
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Aplikasi mengalami gangguan sementara. Muat ulang halaman untuk melanjutkan sesi Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="arcade-btn-amber w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm py-3 px-4 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
