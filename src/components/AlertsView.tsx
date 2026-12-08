import React from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Download,
  XCircle,
} from 'lucide-react';
import { getStockStatus, type MovementType, type Product } from '../types/inventory';

interface AlertsViewProps {
  products: Product[];
  onQuickAction: (product: Product, type: MovementType) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ products, onQuickAction }) => {
  const alertItems = products
    .filter((p) => p.stock <= p.minStock)
    .sort((a, b) => {
      if (a.stock === 0 && b.stock > 0) return -1;
      if (b.stock === 0 && a.stock > 0) return 1;
      return a.stock - b.stock;
    });

  const estimatedTotalCost = alertItems.reduce(
    (sum, p) => sum + (p.reorderQty || 0) * p.costPrice,
    0
  );

  const exportReorderCsv = () => {
    const headers = [
      'SKU',
      'Barcode',
      'ชื่อสินค้า',
      'สถานะ',
      'คงเหลือ',
      'จุดสั่งซื้อขั้นต่ำ',
      'จำนวนแนะนำสั่งซื้อ',
      'หน่วย',
      'ต้นทุนต่อหน่วย',
      'ประมาณการยอดสั่งซื้อ',
      'ผู้จัดจำหน่าย',
    ];
    const rows = alertItems.map((p) => {
      const qty = p.reorderQty || Math.max(1, p.minStock * 2 - p.stock);
      return [
        p.sku,
        p.barcode,
        `"${p.name.replace(/"/g, '""')}"`,
        p.stock === 0 ? 'หมดสต็อก' : 'ใกล้หมด',
        p.stock,
        p.minStock,
        qty,
        `"${p.unit.replace(/"/g, '""')}"`,
        p.costPrice,
        (qty * p.costPrice).toFixed(2),
        `"${p.supplier.replace(/"/g, '""')}"`,
      ];
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stockflow-reorder-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            รายการสินค้าใกล้หมดและแผนการสั่งซื้อเพิ่ม ({alertItems.length} รายการ)
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            ประมาณการงบสั่งซื้อตามยอดแนะนำรวม ฿
            {estimatedTotalCost.toLocaleString('th-TH', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
        <button
          type="button"
          disabled={alertItems.length === 0}
          onClick={exportReorderCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-ui whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>ส่งออกใบรายการสั่งซื้อ (CSV)</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {alertItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-medium text-slate-900">
              สต็อกสินค้าอยู่ในระดับปลอดภัยทุกรายการ
            </p>
            <p className="text-xs text-slate-500">
              ระบบจะแจ้งเตือนที่นี่ทันทีเมื่อสินค้าใดมียอดคงเหลือลดลงถึงจุดขั้นต่ำ
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ระดับแจ้งเตือน</th>
                  <th className="py-3 px-4">สินค้าและผู้จัดจำหน่าย</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">คงเหลือ / ขั้นต่ำ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">แนะนำสั่งซื้อ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ประมาณการต้นทุน</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {alertItems.map((item) => {
                  const status = getStockStatus(item);
                  const suggested = item.reorderQty || Math.max(1, item.minStock * 2 - item.stock);
                  const estCost = suggested * item.costPrice;
                  return (
                    <tr key={item.productId} className="hover:bg-slate-50/80 transition-ui">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {status === 'OUT' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle className="w-4 h-4" />
                            <span>หมดสต็อกด่วน</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="w-4 h-4" />
                            <span>ใกล้หมด</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <p className="font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          <span className="font-mono">{item.sku}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.supplier || 'ไม่ระบุผู้จัดจำหน่าย'}</span>
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className={status === 'OUT' ? 'font-bold text-red-700' : 'font-bold text-amber-700'}>
                          {item.stock}
                        </span>{' '}
                        <span className="text-slate-500">
                          / {item.minStock} {item.unit}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        +{suggested} {item.unit}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        ฿{estCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onQuickAction(item, 'IN')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-ui"
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          <span>รับเข้าสินค้า</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
