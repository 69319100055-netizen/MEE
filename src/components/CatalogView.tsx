import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  PackagePlus,
  QrCode,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  getStockStatus,
  type MovementType,
  type Product,
  type StockStatus,
} from '../types/inventory';

interface CatalogViewProps {
  products: Product[];
  isAdmin: boolean;
  onQuickAction: (product: Product, type: MovementType) => void;
  onEditProduct: (product: Product) => void;
  onShowBarcodeLabel: (product: Product) => void;
  onDeleteProduct: (product: Product) => Promise<void>;
  onOpenNewProduct: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  products,
  isAdmin,
  onQuickAction,
  onEditProduct,
  onShowBarcodeLabel,
  onDeleteProduct,
  onOpenNewProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StockStatus>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category))).sort((a, b) =>
      a.localeCompare(b, 'th')
    );
    return unique;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const status = getStockStatus(p);
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryFilter, statusFilter]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const exactMatch = products.find(
        (p) => p.barcode.toLowerCase() === q || p.sku.toLowerCase() === q
      );
      if (exactMatch) {
        onQuickAction(exactMatch, 'OUT');
      }
    }
  };

  const exportCsv = () => {
    const headers = [
      'SKU',
      'Barcode',
      'ชื่อสินค้า',
      'หมวดหมู่',
      'โซนจัดเก็บ',
      'คงเหลือ',
      'หน่วย',
      'จุดสั่งซื้อขั้นต่ำ',
      'ยอดสั่งซื้อแนะนำ',
      'ราคาทุน',
      'ราคาขาย',
      'ผู้จัดจำหน่าย',
    ];
    const rows = filteredProducts.map((p) => [
      p.sku,
      p.barcode,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category.replace(/"/g, '""')}"`,
      `"${p.location.replace(/"/g, '""')}"`,
      p.stock,
      `"${p.unit.replace(/"/g, '""')}"`,
      p.minStock,
      p.reorderQty,
      p.costPrice,
      p.sellingPrice,
      `"${p.supplier.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stockflow-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Search, Category, Status Filter, CSV Export */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="ค้นหาชื่อสินค้า, SKU, หรือยิงบาร์โค้ด (กด Enter)"
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 transition-ui"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="กรองตามหมวดหมู่"
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
          >
            <option value="ALL">ทุกหมวดหมู่</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Segmented Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'ทั้งหมด' },
                { id: 'NORMAL', label: 'ปกติ' },
                { id: 'LOW', label: 'ใกล้หมด' },
                { id: 'OUT', label: 'หมดสต็อก' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-ui whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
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
            onClick={exportCsv}
            disabled={filteredProducts.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-ui whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* Product Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              {products.length === 0
                ? 'ยังไม่มีสินค้าในระบบ'
                : 'ไม่พบสินค้าที่ตรงกับเงื่อนไขการค้นหา'}
            </p>
            <p className="text-xs text-slate-500">
              {products.length === 0
                ? 'กดปุ่มเพิ่มสินค้าใหม่เพื่อเริ่มต้นบันทึกรายการสินค้าเข้าคลัง'
                : 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะสินค้า'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onOpenNewProduct}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui"
              >
                <PackagePlus className="w-4 h-4" />
                <span>เพิ่มสินค้าแรก</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">สินค้าและรหัสบาร์โค้ด</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ราคาขาย</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">คงเหลือ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จุดขั้นต่ำ</th>
                  <th className="py-3 px-4 whitespace-nowrap">สถานะสต็อก</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จัดการสต็อกและป้าย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredProducts.map((item) => {
                  const status = getStockStatus(item);
                  return (
                    <tr key={item.productId} className="hover:bg-slate-50/80 transition-ui">
                      <td className="py-3 px-4 max-w-md">
                        <p className="font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          <span className="font-mono">{item.sku}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">{item.barcode}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.category}</span>
                          {item.location ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{item.location}</span>
                            </>
                          ) : null}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        ฿{item.sellingPrice.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {item.stock.toLocaleString('th-TH')} {item.unit}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {item.minStock.toLocaleString('th-TH')} {item.unit}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {status === 'OUT' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>สินค้าหมด</span>
                          </span>
                        ) : status === 'LOW' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>ใกล้หมด</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>ปกติ</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickAction(item, 'IN')}
                            title="รับเข้าสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-ui"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            <span>รับเข้า</span>
                          </button>
                          <button
                            type="button"
                            disabled={item.stock <= 0}
                            onClick={() => onQuickAction(item, 'OUT')}
                            title="เบิกจ่ายสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-ui"
                          >
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                            <span>เบิก</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickAction(item, 'ADJUST')}
                            title="ตรวจนับ / ปรับยอดสต็อกจริง"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-ui"
                          >
                            <ClipboardCheck className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onShowBarcodeLabel(item)}
                            title="ดูและพิมพ์ป้าย Barcode / QR Code"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-ui"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(item)}
                            title="แก้ไขข้อมูลสินค้า"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-ui"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            confirmDeleteId === item.productId ? (
                              <button
                                type="button"
                                onClick={() => {
                                  void onDeleteProduct(item);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-ui"
                              >
                                ยืนยันลบ
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.productId)}
                                title="ลบสินค้า (เฉพาะ Admin)"
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-ui"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )
                          )}
                        </div>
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
