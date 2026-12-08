import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  sanitizeCodeString,
  type Product,
  type ProductFormInput,
} from '../types/inventory';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  initialBarcode?: string;
  onClose: () => void;
  onSaveCreate: (data: ProductFormInput) => Promise<void>;
  onSaveEdit: (productId: string, data: Omit<ProductFormInput, 'stock'>) => Promise<void>;
}

const DEFAULT_CATEGORIES = [
  'เครื่องดื่ม',
  'ขนมและของว่าง',
  'อาหารแห้ง',
  'ของใช้ในบ้าน',
  'เครื่องเขียนและสำนักงาน',
  'สินค้าเบ็ดเตล็ด',
];

const DEFAULT_UNITS = ['ชิ้น', 'ขวด', 'แพ็ค', 'กล่อง', 'ซอง', 'ถุงเติม', 'กระป๋อง'];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  editingProduct,
  initialBarcode,
  onClose,
  onSaveCreate,
  onSaveEdit,
}) => {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [unit, setUnit] = useState(DEFAULT_UNITS[0]);
  const [location, setLocation] = useState('');
  const [supplier, setSupplier] = useState('');
  const [costPrice, setCostPrice] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('10');
  const [reorderQty, setReorderQty] = useState('24');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setLocation(editingProduct.location);
      setSupplier(editingProduct.supplier);
      setCostPrice(String(editingProduct.costPrice));
      setSellingPrice(String(editingProduct.sellingPrice));
      setStock(String(editingProduct.stock));
      setMinStock(String(editingProduct.minStock));
      setReorderQty(String(editingProduct.reorderQty));
    } else {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      setSku(`SKU-${randNum}`);
      setBarcode(
        initialBarcode
          ? sanitizeCodeString(initialBarcode, BLUEPRINT_LIMITS.BARCODE_MAX)
          : `8850${Math.floor(100000000 + Math.random() * 899999999)}`
      );
      setName('');
      setCategory(DEFAULT_CATEGORIES[0]);
      setUnit(DEFAULT_UNITS[0]);
      setLocation('โซน A-01');
      setSupplier('');
      setCostPrice('0');
      setSellingPrice('0');
      setStock('0');
      setMinStock('10');
      setReorderQty('24');
    }
  }, [open, editingProduct, initialBarcode]);

  if (!open) return null;

  const generateBarcode = () => {
    setBarcode(`8850${Math.floor(100000000 + Math.random() * 899999999)}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        sku: sanitizeCodeString(sku, BLUEPRINT_LIMITS.SKU_MAX),
        barcode: sanitizeCodeString(barcode, BLUEPRINT_LIMITS.BARCODE_MAX),
        name: name.trim(),
        category: category.trim(),
        unit: unit.trim(),
        location: location.trim(),
        supplier: supplier.trim(),
        costPrice: Math.max(0, Number(costPrice) || 0),
        sellingPrice: Math.max(0, Number(sellingPrice) || 0),
        minStock: Math.max(0, Math.floor(Number(minStock) || 0)),
        reorderQty: Math.max(0, Math.floor(Number(reorderQty) || 0)),
      };

      if (editingProduct) {
        await onSaveEdit(editingProduct.productId, payload);
      } else {
        await onSaveCreate({
          ...payload,
          stock: Math.max(0, Math.floor(Number(stock) || 0)),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลสินค้าได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-lg"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="product-modal-title" className="text-base font-semibold text-slate-900">
              {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มรายการสินค้าใหม่'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingProduct
                ? 'ปรับปรุงรายละเอียดสินค้า ราคา และเกณฑ์แจ้งเตือนสินค้าใกล้หมด'
                : 'กำหนดรหัส SKU บาร์โค้ด ยอดสต็อกตั้งต้น และจุดสั่งซื้อซ้ำ'}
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

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัสสินค้า (SKU) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.SKU_MAX}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="เช่น BEV-001"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">ใช้ตัวอักษรอังกฤษ ตัวเลข ขีดกลาง (-) หรือ (_)</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัส Barcode / QR Code <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.BARCODE_MAX}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="8850123456789"
                  className="flex-1 px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={generateBarcode}
                  title="สุ่มรหัสบาร์โค้ดใหม่"
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-ui shrink-0 inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>สุ่ม</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อสินค้า <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.PRODUCT_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น น้ำดื่มบริสุทธิ์ 600 มล. (แพ็ค 12 ขวด)"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หมวดหมู่ <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                list="product-categories"
                maxLength={BLUEPRINT_LIMITS.CATEGORY_MAX}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
              <datalist id="product-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หน่วยนับ <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                list="product-units"
                maxLength={BLUEPRINT_LIMITS.UNIT_MAX}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
              <datalist id="product-units">
                {DEFAULT_UNITS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ตำแหน่งจัดเก็บ / โซน
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.LOCATION_MAX}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น โซน A-01"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ราคาทุนต่อหน่วย (บาท)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ราคาขายหน้าร้าน (บาท)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ผู้จัดจำหน่าย (Supplier)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.SUPPLIER_MAX}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="ชื่อบริษัท/ร้านค้าส่ง"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
            {!editingProduct ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  จำนวนคงเหลือตั้งต้น
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  สต็อกปัจจุบัน (แก้ผ่านเมนูรับ-เบิก)
                </label>
                <input
                  type="text"
                  disabled
                  value={`${editingProduct.stock} ${editingProduct.unit}`}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-100 text-slate-500 border border-slate-200 rounded-lg cursor-not-allowed"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                จุดแจ้งเตือนใกล้หมด (Min Stock)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ยอดสั่งซื้อแนะนำ (Reorder Qty)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={reorderQty}
                onChange={(e) => setReorderQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-ui"
            >
              {submitting ? 'กำลังบันทึก...' : editingProduct ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้าเข้าคลัง'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
