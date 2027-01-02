import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('DEVITEX ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#020617] p-6">
          <div className="max-w-md w-full bg-[#FFFFFF] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-8 text-center space-y-4 shadow-[0_18px_42px_-20px_rgba(15,23,42,0.15)]">
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt="DEVITEX"
              className="w-12 h-12 mx-auto object-contain"
            />
            <h1 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.09em] rounded-full bg-[#6E1020] text-white hover:bg-[#520B17] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
