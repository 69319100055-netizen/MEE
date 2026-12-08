import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, X } from 'lucide-react';
import { BLUEPRINT_LIMITS, type MovementType, type Product } from '../types/inventory';

interface StockActionModalProps {
  open: boolean;
  product: Product | null;
  initialType: MovementType;
  onClose: () => void;
  onSubmitMovement: (params: {
    productId: string;
    type: MovementType;
    quantity: number;
    reason: string;
    note: string;
  }) => Promise<void>;
}

const REASON_PRESETS: Record<MovementType, string[]> = {
  IN: ['รับสินค้าเข้าจากผู้จัดจำหน่าย', 'รับคืนสินค้าจากลูกค้า', 'เติมสต็อกจากคลังสำรอง'],
  OUT: ['ขายสินค้าหน้าร้าน', 'เบิกสินค้าไปจัดเรียง/ใช้งาน', 'สินค้าชำรุด / หมดอายุ'],
  ADJUST: ['ตรวจนับสต็อกจริงประจำวัน', 'ปรับยอดคลาดเคลื่อนจากการตรวจนับ'],
};

export const StockActionModal: React.FC<StockActionModalProps> = ({
  open,
  product,
  initialType,
  onClose,
  onSubmitMovement,
}) => {
  const [type, setType] = useState<MovementType>(initialType);
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState(REASON_PRESETS[initialType][0]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !product) return;
    setType(initialType);
    setReason(REASON_PRESETS[initialType][0]);
    setNote('');
    setError(null);
    if (initialType === 'IN') {
      setQuantity(String(Math.max(1, product.reorderQty || 10)));
    } else if (initialType === 'ADJUST') {
      setQuantity(String(product.stock));
    } else {
      setQuantity('1');
    }
  }, [open, product, initialType]);

  if (!open || !product) return null;

  const parsedQty = Math.max(0, Math.floor(Number(quantity) || 0));
  const projectedStock =
    type === 'IN'
      ? product.stock + parsedQty
      : type === 'OUT'
        ? product.stock - parsedQty
        : parsedQty;

  const handleTypeChange = (nextType: MovementType) => {
    setType(nextType);
    setReason(REASON_PRESETS[nextType][0]);
    setError(null);
    if (nextType === 'ADJUST') {
      setQuantity(String(product.stock));
    } else if (nextType === 'IN') {
      setQuantity(String(Math.max(1, product.reorderQty || 10)));
    } else {
      setQuantity('1');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmitMovement({
        productId: product.productId,
        type,
        quantity: parsedQty,
        reason,
        note,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายการได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-action-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h2 id="stock-action-title" className="text-base font-semibold text-slate-900 truncate">
              บันทึกรับเข้า / เบิกจ่าย / ตรวจนับสต็อก
            </h2>
            <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">
              {product.sku} · {product.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-ui"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {/* Segmented Operation Type */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('IN')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-ui whitespace-nowrap ${
                type === 'IN'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>รับเข้า</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('OUT')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-ui whitespace-nowrap ${
                type === 'OUT'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
              <span>เบิกจ่าย</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('ADJUST')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-ui whitespace-nowrap ${
                type === 'ADJUST'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>ตรวจนับจริง</span>
            </button>
          </div>

          {error && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          {/* Before -> After Live Preview */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <div>
              <p className="text-xs text-slate-500">ยอดคงเหลือเดิม</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                {product.stock} {product.unit}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">ยอดคงเหลือหลังทำรายการ</p>
              <p
                className={`text-lg font-semibold font-mono tabular-nums mt-0.5 ${
                  projectedStock < 0
                    ? 'text-red-700'
                    : projectedStock <= product.minStock
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {projectedStock} {product.unit}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {type === 'ADJUST'
                ? `จำนวนสินค้าที่นับได้จริง (${product.unit})`
                : `จำนวนที่${type === 'IN' ? 'รับเข้า' : 'เบิกจ่าย'} (${product.unit})`}
            </label>
            <input
              type="number"
              min={type === 'ADJUST' ? 0 : 1}
              step="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 text-base font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
            {type !== 'ADJUST' && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[1, 5, 10, 24].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantity(String(preset))}
                    className="px-2.5 py-1 text-xs font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-ui"
                  >
                    {preset} {product.unit}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              เหตุผล / ประเภทเอกสาร
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            >
              {REASON_PRESETS[type].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              หมายเหตุเพิ่มเติม (เช่น เลขที่ใบส่งของ / เลขที่บิล)
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ระบุข้อมูลอ้างอิงเพิ่มเติม (ถ้ามี)"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || projectedStock < 0}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-ui"
            >
              {submitting ? 'กำลังอัปเดตสต็อก...' : 'ยืนยันบันทึกรายการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
