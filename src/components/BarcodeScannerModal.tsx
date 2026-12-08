import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  PackagePlus,
  Search,
  Upload,
  X,
  ArrowDownToLine,
  ArrowUpFromLine,
} from 'lucide-react';
import { getStockStatus, type MovementType, type Product } from '../types/inventory';

interface BarcodeScannerModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectForMovement: (product: Product, type: MovementType) => void;
  onCreateWithBarcode: (barcode: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  open,
  products,
  onClose,
  onSelectForMovement,
  onCreateWithBarcode,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readerElementId = 'stockflow-qr-reader';

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      void stopCamera();
      setScannedCode(null);
      setManualCode('');
      setCameraError(null);
    }
    return () => {
      void stopCamera();
    };
  }, [open]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      await stopCamera();
      const instance = new Html5Qrcode(readerElementId);
      scannerRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
          aspectRatio: 1.5,
        },
        (decodedText) => {
          const cleaned = decodedText.trim();
          setScannedCode(cleaned);
          setManualCode(cleaned);
          void stopCamera();
        },
        () => {
          // Per-frame scan miss ignored
        }
      );
      setCameraActive(true);
    } catch {
      setCameraError(
        'ไม่สามารถเปิดกล้องได้ (อาจไม่ได้เชื่อมต่อกล้องหรือยังไม่ได้อนุญาตสิทธิ์กล้อง) สามารถใช้การอัปโหลดรูปภาพหรือพิมพ์/ยิงบาร์โค้ดด้านล่างแทนได้'
      );
      setCameraActive(false);
    }
  };

  const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);
    try {
      await stopCamera();
      const instance = new Html5Qrcode('stockflow-file-reader');
      const result = await instance.scanFile(file, true);
      const cleaned = result.trim();
      setScannedCode(cleaned);
      setManualCode(cleaned);
      instance.clear();
    } catch {
      setCameraError('ไม่พบ Barcode หรือ QR Code ในรูปภาพที่เลือก กรุณาลองรูปที่คมชัดขึ้น');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (!open) return null;

  const activeQuery = (scannedCode ?? manualCode).trim().toLowerCase();
  const matchedProduct = activeQuery
    ? products.find(
        (p) =>
          p.barcode.toLowerCase() === activeQuery ||
          p.sku.toLowerCase() === activeQuery
      )
    : undefined;

  const partialMatches =
    activeQuery && !matchedProduct
      ? products
          .filter(
            (p) =>
              p.barcode.toLowerCase().includes(activeQuery) ||
              p.sku.toLowerCase().includes(activeQuery) ||
              p.name.toLowerCase().includes(activeQuery)
          )
          .slice(0, 4)
      : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scanner-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden shadow-lg"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="scanner-modal-title" className="text-base font-semibold text-slate-900">
              สแกน Barcode / QR Code ค้นหาสินค้า
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รองรับกล้องอุปกรณ์ เครื่องยิงบาร์โค้ด USB และการอัปโหลดรูปภาพป้ายสินค้า
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสแกน"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-ui"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Manual / USB Scanner rapid input */}
          <div>
            <label
              htmlFor="manual-barcode-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              พิมพ์รหัส หรือยิงด้วยเครื่องสแกน USB (Barcode / SKU)
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="manual-barcode-input"
                type="text"
                autoFocus
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value);
                  setScannedCode(null);
                }}
                placeholder="เช่น 8850123400011 หรือ BEV-001"
                className="w-full pl-9 pr-4 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 transition-ui"
              />
            </div>
          </div>

          {/* Camera & File Scan Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui whitespace-nowrap shrink-0"
                >
                  <Camera className="w-4 h-4" />
                  <span>เปิดกล้องสแกน</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-ui whitespace-nowrap shrink-0"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>ปิดกล้อง</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" />
                <span>อัปโหลดรูปภาพบาร์โค้ด</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleImageScan(e)}
                className="hidden"
              />
            </div>

            {cameraError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                {cameraError}
              </p>
            )}

            <div
              id={readerElementId}
              className={`w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-950 ${
                cameraActive ? 'min-h-[240px]' : 'hidden'
              }`}
            />
            <div id="stockflow-file-reader" className="hidden" />
          </div>

          {/* Scan Result */}
          {activeQuery && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              {matchedProduct ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-slate-500">
                        {matchedProduct.sku} · {matchedProduct.barcode}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mt-0.5 truncate">
                        {matchedProduct.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {matchedProduct.category} · โซน {matchedProduct.location || '-'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">คงเหลือปัจจุบัน</p>
                      <p className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                        {matchedProduct.stock} {matchedProduct.unit}
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          getStockStatus(matchedProduct) === 'OUT'
                            ? 'text-red-700'
                            : getStockStatus(matchedProduct) === 'LOW'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {getStockStatus(matchedProduct) === 'OUT'
                          ? 'สินค้าหมดสต็อก'
                          : getStockStatus(matchedProduct) === 'LOW'
                            ? `ใกล้หมด (ขั้นต่ำ ${matchedProduct.minStock})`
                            : 'สต็อกปกติ'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectForMovement(matchedProduct, 'IN');
                        onClose();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-ui"
                    >
                      <ArrowDownToLine className="w-4 h-4" />
                      <span>รับเข้าสินค้า</span>
                    </button>
                    <button
                      type="button"
                      disabled={matchedProduct.stock <= 0}
                      onClick={() => {
                        onSelectForMovement(matchedProduct, 'OUT');
                        onClose();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-ui"
                    >
                      <ArrowUpFromLine className="w-4 h-4" />
                      <span>เบิกจ่าย / ขาย</span>
                    </button>
                  </div>
                </div>
              ) : partialMatches.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-600">
                    รายการใกล้เคียงที่พบ ({partialMatches.length})
                  </p>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                    {partialMatches.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-mono text-slate-500">
                            {item.sku} · {item.barcode} · คงเหลือ {item.stock} {item.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectForMovement(item, 'IN');
                              onClose();
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded-md transition-ui"
                          >
                            รับเข้า
                          </button>
                          <button
                            type="button"
                            disabled={item.stock <= 0}
                            onClick={() => {
                              onSelectForMovement(item, 'OUT');
                              onClose();
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 border border-blue-200 disabled:opacity-40 rounded-md transition-ui"
                          >
                            เบิกจ่าย
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      ไม่พบสินค้าที่มีรหัส "{scannedCode ?? manualCode}"
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      คุณสามารถลงทะเบียนเป็นสินค้าใหม่ในคลังด้วยรหัสนี้ได้ทันที
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const code = (scannedCode ?? manualCode).trim();
                      onClose();
                      onCreateWithBarcode(code);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui shrink-0"
                  >
                    <PackagePlus className="w-4 h-4" />
                    <span>เพิ่มสินค้าด้วยรหัสนี้</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
