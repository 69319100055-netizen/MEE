import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  History,
  ScanBarcode,
  ShieldCheck,
} from 'lucide-react';

interface SignInScreenProps {
  loading: boolean;
  errorMessage: string | null;
  onSignIn: () => Promise<void>;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  loading,
  errorMessage,
  onSignIn,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-6">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Store Operations Value Proposition */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 lg:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 text-blue-700">
              <Boxes className="w-6 h-6" />
              <span className="text-lg font-bold tracking-tight text-slate-900">
                StockFlow
              </span>
            </div>

            <div className="space-y-3">
              <h1
                className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                ระบบจัดการสต็อกและคลังสินค้าแบบ Real-time สำหรับร้านค้าปลีก
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                เปลี่ยนจากการจดสมุดและตารางคำนวณที่คลาดเคลื่อน มาเป็นการติดตามยอดสินค้าคงเหลือจริงพร้อมกันทุกจุดขาย ตรวจสอบประวัติรับเข้า-เบิกจ่าย และรับแจ้งเตือนสินค้าใกล้หมดล่วงหน้า
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <ScanBarcode className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>สแกน Barcode &amp; QR Code</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ค้นหาสินค้า รับเข้า หรือตัดสต็อกหน้าร้านได้ทันทีด้วยกล้องหรือเครื่องยิงบาร์โค้ด
                </p>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>แจ้งเตือนสินค้าใกล้หมด</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  คำนวณจุดสั่งซื้อขั้นต่ำอัตโนมัติ ช่วยวางแผนสั่งเติมสินค้าได้ทันเวลาก่อนขาดสต็อก
                </p>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <History className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>ประวัติรับเข้า-เบิกจ่ายครบถ้วน</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  บันทึกทุกความเคลื่อนไหวพร้อมชื่อพนักงานผู้ทำรายการ ยอดก่อน-หลัง และเหตุผลชัดเจน
                </p>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0" />
                  <span>อัปเดตพร้อมกันทุกอุปกรณ์</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ข้อมูลซิงก์แบบ Real-time ลดปัญหายอดในระบบไม่ตรงกับสินค้าจริงบนชั้นวาง
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Staff Sign-In Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-center space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              เข้าสู่ระบบคลังสินค้า
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              ยืนยันตัวตนด้วยบัญชี Google เพื่อบันทึกชื่อพนักงานในทุกประวัติการรับเข้าและเบิกจ่ายสินค้า
            </p>
          </div>

          {errorMessage && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onSignIn()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-ui"
          >
            <span>{loading ? 'กำลังเชื่อมต่อ...' : 'เข้าสู่ระบบด้วย Google'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-200 pt-4">
            ข้อมูลสินค้าและประวัติความเคลื่อนไหวทั้งหมดจะถูกจัดเก็บบน Cloud Firestore และอัปเดตให้พนักงานในร้านเห็นตรงกันทันที
          </p>
        </div>
      </div>
    </div>
  );
};
