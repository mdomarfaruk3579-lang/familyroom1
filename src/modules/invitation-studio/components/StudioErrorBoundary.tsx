import React from 'react';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface StudioErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface StudioErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class StudioErrorBoundary extends React.Component<
  StudioErrorBoundaryProps,
  StudioErrorBoundaryState
> {
  declare props: StudioErrorBoundaryProps;
  declare state: StudioErrorBoundaryState;
  declare setState: (
    partial:
      | Partial<StudioErrorBoundaryState>
      | ((prevState: StudioErrorBoundaryState) => Partial<StudioErrorBoundaryState>)
  ) => void;

  constructor(props: StudioErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): StudioErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error): void {
    console.warn('Invitation Studio boundary caught error:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-xl mx-auto my-10 bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2
            className="text-xl sm:text-2xl font-bold text-slate-900 mb-2"
            style={{ fontFamily: "'Playfair Display', 'Noto Serif Bengali', serif" }}
          >
            {this.props.fallbackTitle || 'স্টুডিও লোড করতে সমস্যা হয়েছে'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5 break-words">
            দুঃখিত, এই অংশটি প্রদর্শনের সময় একটি সাময়িক ত্রুটি হয়েছে। আবার চেষ্টা করুন অথবা হোমে ফিরে যান।
          </p>
          {this.state.message && (
            <p className="text-[11px] font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-6 break-all">
              {this.state.message}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D635D] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>আবার চেষ্টা করুন</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              <span>পেজ রিলোড করুন</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-medium"
            >
              <Home className="w-3.5 h-3.5" />
              <span>হোম</span>
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
