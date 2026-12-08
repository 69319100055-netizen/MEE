import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  Download,
  Search,
} from 'lucide-react';
import type { MovementType, StockMovement } from '../types/inventory';

interface LedgerViewProps {
  movements: StockMovement[];
}

function formatFullDate(ts?: StockMovement['createdAt']): string {
  if (!ts || typeof ts.toDate !== 'function') return 'กำลังบันทึก...';
  return ts.toDate().toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const LedgerView: React.FC<LedgerViewProps> = ({ movements }) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | MovementType>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'ALL' && m.type !== typeFilter) return false;
      if (!q) return true;
      return (
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.barcode.toLowerCase().includes(q) ||
        m.performedByName.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q) ||
        m.note.toLowerCase().includes(q)
      );
    });
  }, [movements, search, typeFilter]);

  const exportCsv = () => {
    const headers = [
      'วันเวลา',
      'ประเภท',
      'SKU',
      'Barcode',
      'ชื่อสินค้า',
      'เปลี่ยนแปลง',
      'ยอดเดิม',
      'ยอดใหม่',
      'หน่วย',
      'เหตุผล',
      'หมายเหตุ',
      'ผู้ทำรายการ',
    ];
    const rows = filtered.map((m) => [
      `"${formatFullDate(m.createdAt)}"`,
      m.type === 'IN' ? 'รับเข้า' : m.type === 'OUT' ? 'เบิกจ่าย' : 'ตรวจนับปรับยอด',
      m.sku,
      m.barcode,
      `"${m.productName.replace(/"/g, '""')}"`,
      m.qtyChange,
      m.previousStock,
      m.newStock,
      `"${m.unit.replace(/"/g, '""')}"`,
      `"${m.reason.replace(/"/g, '""')}"`,
      `"${m.note.replace(/"/g, '""')}"`,
      `"${m.performedByName.replace(/"/g, '""')}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stockflow-movements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า, SKU, พนักงาน หรือหมายเหตุ..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 transition-ui"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'ทั้งหมด' },
                { id: 'IN', label: 'รับเข้า' },
                { id: 'OUT', label: 'เบิกจ่าย' },
                { id: 'ADJUST', label: 'ตรวจนับปรับยอด' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-ui whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-ui whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800">
              ยังไม่มีประวัติการเคลื่อนไหวสต็อกตามเงื่อนไขที่เลือก
            </p>
            <p className="text-xs text-slate-500">
              ทุกการรับเข้า เบิกจ่าย และการตรวจนับปรับยอดจะถูกบันทึกไว้อย่างถาวรที่นี่
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">วัน-เวลา</th>
                  <th className="py-3 px-4 whitespace-nowrap">ประเภท</th>
                  <th className="py-3 px-4">สินค้า</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">เปลี่ยนแปลง</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ยอดเดิม → ใหม่</th>
                  <th className="py-3 px-4">เหตุผลและหมายเหตุ</th>
                  <th className="py-3 px-4 whitespace-nowrap">ผู้ทำรายการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((m) => (
                  <tr key={m.movementId} className="hover:bg-slate-50/80 transition-ui">
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatFullDate(m.createdAt)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {m.type === 'IN' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          <span>รับเข้า</span>
                        </span>
                      ) : m.type === 'OUT' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <ArrowUpFromLine className="w-3.5 h-3.5" />
                          <span>เบิกจ่าย</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>ตรวจนับ</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-medium text-slate-900 truncate">{m.productName}</p>
                      <p className="text-xs font-mono text-slate-500 truncate">
                        {m.sku} · {m.barcode}
                      </p>
                    </td>

                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        m.qtyChange > 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange} {m.unit}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {m.previousStock} → <span className="font-semibold text-slate-900">{m.newStock}</span>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-xs font-medium text-slate-800 truncate">{m.reason}</p>
                      {m.note && (
                        <p className="text-xs text-slate-500 truncate">{m.note}</p>
                      )}
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {m.performedByName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
