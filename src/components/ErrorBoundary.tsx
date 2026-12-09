import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#2B2B2D] text-[#FAFAFA] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-[#363639] border border-white/10 rounded-2xl p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#D8A446]/15 text-[#D8A446] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-white">حدث خطأ مؤقت</h1>
              <p className="text-sm text-zinc-400 leading-relaxed">
                تعذر إتمام العملية الحالية. يمكنك إعادة تحميل المنيو للمتابعة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D8A446] text-[#1F1F20] font-bold text-sm hover:bg-[#C49033] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة التحميل
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
