import React from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  Database,
  PackagePlus,
  ScanBarcode,
  XCircle,
} from 'lucide-react';
import {
  getStockStatus,
  type MovementType,
  type Product,
  type StockMovement,
} from '../types/inventory';

interface OverviewViewProps {
  products: Product[];
  movements: StockMovement[];
  loading: boolean;
  onOpenScanner: () => void;
  onOpenNewProduct: () => void;
  onSeedSampleData: () => Promise<void>;
  onQuickAction: (product: Product, type: MovementType) => void;
  onNavigateAlerts: () => void;
  onNavigateLedger: () => void;
}

function formatDateTime(ts?: StockMovement['createdAt']): string {
  if (!ts || typeof ts.toDate !== 'function') return 'เมื่อสักครู่';
  return ts.toDate().toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  products,
  movements,
  loading,
  onOpenScanner,
  onOpenNewProduct,
  onSeedSampleData,
  onQuickAction,
  onNavigateAlerts,
  onNavigateLedger,
}) => {
  const [seeding, setSeeding] = React.useState(false);

  const totalSkus = products.length;
  const totalUnits = products.reduce((acc, p) => acc + p.stock, 0);
  const totalInventoryValue = products.reduce((acc, p) => acc + p.stock * p.costPrice, 0);
  const lowOrOutProducts = products
    .filter((p) => p.stock <= p.minStock)
    .sort((a, b) => {
      if (a.stock === 0 && b.stock > 0) return -1;
      if (b.stock === 0 && a.stock > 0) return 1;
      return a.stock - b.stock;
    });

  const todayStr = new Date().toDateString();
  const movementsToday = movements.filter((m) => {
    if (!m.createdAt || typeof m.createdAt.toDate !== 'function') return false;
    return m.createdAt.toDate().toDateString() === todayStr;
  });

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">รายการสินค้าทั้งหมด</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {totalSkus.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            รวมจำนวนคงเหลือ {totalUnits.toLocaleString('th-TH')} หน่วย
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">มูลค่าสินค้าคงเหลือ (ราคาทุน)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            ฿{totalInventoryValue.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">คำนวณจากยอดสต็อกปัจจุบันแบบ Real-time</p>
        </div>

        <button
          type="button"
          onClick={onNavigateAlerts}
          className="text-left bg-white border border-slate-200 hover:border-amber-300 rounded-xl p-5 transition-ui"
        >
          <p className="text-xs font-medium text-slate-500">สินค้าใกล้หมด / หมดสต็อก</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
              lowOrOutProducts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {lowOrOutProducts.length.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {lowOrOutProducts.length > 0
              ? 'คลิกเพื่อดูรายการสั่งซื้อเพิ่มทันที'
              : 'สินค้าทุกรายการมีสต็อกเพียงพอ'}
          </p>
        </button>

        <button
          type="button"
          onClick={onNavigateLedger}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-ui"
        >
          <p className="text-xs font-medium text-slate-500">ความเคลื่อนไหววันนี้</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {movementsToday.length.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            รับเข้า {movementsToday.filter((m) => m.type === 'IN').length} · เบิกจ่าย{' '}
            {movementsToday.filter((m) => m.type === 'OUT').length} รายการ
          </p>
        </button>
      </div>

      {/* Empty Store Onboarding State */}
      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-2xl mx-auto space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            คลังสินค้ายังไม่มีรายการสินค้า
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            เริ่มต้นด้วยการเพิ่มรายการสินค้าของคุณเอง หรือโหลดชุดข้อมูลสินค้าตัวอย่างของร้านค้าปลีกเพื่อทดสอบระบบสแกนบาร์โค้ด การแจ้งเตือนใกล้หมด และประวัติรับเข้า-เบิกจ่าย
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-ui"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'กำลังเพิ่มสินค้าตัวอย่าง...' : 'โหลดข้อมูลสินค้าตัวอย่าง (6 รายการ)'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewProduct}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui"
            >
              <PackagePlus className="w-4 h-4" />
              <span>เพิ่มสินค้าใหม่เอง</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Priority Low-Stock & Out-of-Stock Alert Table */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  รายการแจ้งเตือนสินค้าใกล้หมดและต้องสั่งเติม
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  แสดงสินค้าที่มียอดคงเหลือต่ำกว่าหรือเท่ากับจุดแจ้งเตือนขั้นต่ำ
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateAlerts}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                ดูทั้งหมด
              </button>
            </div>

            {lowOrOutProducts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  ไม่มีสินค้าใกล้หมดในขณะนี้
                </p>
                <p className="text-xs text-slate-500">
                  สินค้าทุกรายการในคลังมีจำนวนสูงกว่าเกณฑ์ขั้นต่ำที่กำหนดไว้
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {lowOrOutProducts.slice(0, 6).map((item) => {
                  const status = getStockStatus(item);
                  return (
                    <div
                      key={item.productId}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-ui"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {status === 'OUT' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>หมดสต็อก</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>ใกล้หมด</span>
                            </span>
                          )}
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-xs font-mono text-slate-500 truncate">
                            {item.sku} · {item.location || 'คลังหลัก'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 mt-0.5 truncate">
                          {item.name}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-left sm:text-right">
                          <p className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                            {item.stock} / {item.minStock} {item.unit}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            แนะนำสั่ง +{item.reorderQty} {item.unit}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAction(item, 'IN')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-ui whitespace-nowrap"
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          <span>รับเข้า</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 5 Cols: Recent Stock Movements */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  ประวัติรับเข้า-เบิกจ่ายล่าสุด
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  อัปเดตสดจากพนักงานทุกคนแบบ Real-time
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateLedger}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                ประวัติทั้งหมด
              </button>
            </div>

            {movements.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">ยังไม่มีประวัติการเคลื่อนไหวสต็อก</p>
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-ui"
                >
                  <ScanBarcode className="w-3.5 h-3.5" />
                  <span>เริ่มสแกนทำรายการ</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {movements.slice(0, 7).map((m) => (
                  <div key={m.movementId} className="px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs">
                        {m.type === 'IN' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            <span>รับเข้า</span>
                          </span>
                        ) : m.type === 'OUT' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                            <span>เบิกจ่าย</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            <span>ตรวจนับ</span>
                          </span>
                        )}
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-500 truncate">{m.performedByName}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                        {m.productName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {m.reason} · {formatDateTime(m.createdAt)}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold font-mono tabular-nums ${
                          m.qtyChange > 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange} {m.unit}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-500">
                        {m.previousStock} → {m.newStock}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
