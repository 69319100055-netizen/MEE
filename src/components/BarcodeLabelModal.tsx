import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';
import type { Product } from '../types/inventory';

interface BarcodeLabelModalProps {
  product: Product | null;
  onClose: () => void;
}

export const BarcodeLabelModal: React.FC<BarcodeLabelModalProps> = ({ product, onClose }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!product || !svgRef.current) return;
    try {
      JsBarcode(svgRef.current, product.barcode, {
        format: 'CODE128',
        lineColor: '#0F172A',
        width: 2,
        height: 54,
        displayValue: true,
        fontSize: 13,
        font: 'IBM Plex Mono',
        margin: 4,
      });
    } catch {
      // Fallback handled by text display
    }
  }, [product]);

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="label-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="label-modal-title" className="text-base font-semibold text-slate-900">
              ป้ายฉลาก Barcode &amp; QR Code สินค้า
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ใช้สำหรับติดชั้นวางสินค้าหรือบรรจุภัณฑ์เพื่อสแกนค้นหาได้ทันที
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างป้ายฉลาก"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-ui"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="print-label-area border border-slate-300 rounded-lg p-5 bg-white space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <p className="text-xs font-mono text-slate-500">
                  SKU: {product.sku} · {product.location || 'คลังหลัก'}
                </p>
                <h3 className="text-sm font-semibold text-slate-900 mt-1 leading-snug">
                  {product.name}
                </h3>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-slate-500">ราคาขาย</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  ฿{product.sellingPrice.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 flex flex-col items-center justify-center bg-white">
                <svg ref={svgRef} className="max-w-full" />
              </div>
              <div className="shrink-0 p-1.5 border border-slate-200 rounded bg-white">
                <QRCodeSVG value={product.barcode} size={76} level="M" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui"
            >
              ปิด
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์ป้ายฉลาก</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
