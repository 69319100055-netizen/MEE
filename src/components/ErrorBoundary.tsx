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
      message: error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบข้อมูล',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'ระบบพบข้อผิดพลาดที่ไม่คาดคิด กรุณาลองโหลดหน้าเว็บใหม่อีกครั้ง';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyMessage =
          'โควตาการใช้งานฐานข้อมูลรายวันเต็มชั่วคราว กรุณารอรีเซ็ตในวันถัดไปหรือตรวจสอบแพ็กเกจ Firebase';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          'บัญชีผู้ใช้นี้ไม่มีสิทธิ์เข้าถึงข้อมูลในส่วนดังกล่าว กรุณาตรวจสอบสิทธิ์พนักงานกับผู้ดูแลร้าน';
      }

      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900">
                ไม่สามารถดำเนินการต่อได้
              </h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{friendlyMessage}</p>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui"
              >
                <RotateCcw className="w-4 h-4" />
                <span>โหลดหน้าใหม่</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
