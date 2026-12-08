import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  ScanBarcode,
  Users,
  X,
} from 'lucide-react';
import { AlertsView } from './components/AlertsView';
import { BarcodeLabelModal } from './components/BarcodeLabelModal';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { CatalogView } from './components/CatalogView';
import { LedgerView } from './components/LedgerView';
import { OverviewView } from './components/OverviewView';
import { ProductFormModal } from './components/ProductFormModal';
import { SignInScreen } from './components/SignInScreen';
import { StockActionModal } from './components/StockActionModal';
import { useInventoryStore } from './hooks/useInventoryStore';
import type { MovementType, Product, ProductFormInput } from './types/inventory';

type ActiveTab = 'overview' | 'catalog' | 'alerts' | 'ledger';

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'ภาพรวมคลังสินค้า',
    subtitle: 'สรุปยอดคงเหลือ มูลค่าสต็อก และรายการแจ้งเตือนแบบ Real-time',
  },
  catalog: {
    title: 'รายการสินค้าทั้งหมด',
    subtitle: 'ค้นหา จัดการข้อมูลสินค้า พิมพ์บาร์โค้ด และปรับปรุงยอดคงเหลือ',
  },
  alerts: {
    title: 'แจ้งเตือนสินค้าใกล้หมด',
    subtitle: 'รายการสินค้าที่ต่ำกว่าจุดสั่งซื้อขั้นต่ำ พร้อมประมาณการงบสั่งซื้อ',
  },
  ledger: {
    title: 'ประวัติรับเข้า-เบิกจ่าย',
    subtitle: 'บันทึกความเคลื่อนไหวสต็อกย้อนหลังทั้งหมด พร้อมชื่อผู้ทำรายการ',
  },
};

export default function App() {
  const {
    authReady,
    authLoading,
    dataLoading,
    user,
    staffProfile,
    storeConfig,
    products,
    movements,
    staffList,
    errorMessage,
    signInWithGoogle,
    signOutUser,
    createProduct,
    updateProductDetails,
    recordStockMovement,
    deleteProduct,
    seedSampleRetailData,
  } = useInventoryStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefilledBarcode, setPrefilledBarcode] = useState<string | undefined>(undefined);
  const [stockModalProduct, setStockModalProduct] = useState<Product | null>(null);
  const [stockModalType, setStockModalType] = useState<MovementType>('IN');
  const [labelModalProduct, setLabelModalProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <Boxes className="w-8 h-8 text-blue-700 mx-auto animate-pulse" />
          <p className="text-sm font-medium text-slate-700">กำลังเชื่อมต่อระบบคลังสินค้า...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        loading={authLoading}
        errorMessage={errorMessage}
        onSignIn={signInWithGoogle}
      />
    );
  }

  const isAdmin = staffProfile?.role === 'admin';

  const handleOpenNewProduct = (barcode?: string) => {
    setEditingProduct(null);
    setPrefilledBarcode(barcode);
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setPrefilledBarcode(undefined);
    setProductModalOpen(true);
  };

  const handleQuickAction = (product: Product, type: MovementType) => {
    setStockModalProduct(product);
    setStockModalType(type);
  };

  const handleCreateProduct = async (data: ProductFormInput) => {
    await createProduct(data);
    showToast(`เพิ่มสินค้า "${data.name}" เข้าคลังเรียบร้อยแล้ว`);
  };

  const handleUpdateProduct = async (
    productId: string,
    data: Omit<ProductFormInput, 'stock'>
  ) => {
    await updateProductDetails(productId, data);
    showToast(`บันทึกการแก้ไขข้อมูล "${data.name}" เรียบร้อยแล้ว`);
  };

  const handleStockMovement = async (params: {
    productId: string;
    type: MovementType;
    quantity: number;
    reason: string;
    note: string;
  }) => {
    await recordStockMovement(params);
    const label =
      params.type === 'IN'
        ? 'รับเข้าสินค้า'
        : params.type === 'OUT'
          ? 'เบิกจ่ายสินค้า'
          : 'ตรวจนับปรับยอด';
    showToast(`บันทึก${label}และอัปเดตสต็อกแบบ Real-time เรียบร้อยแล้ว`);
  };

  const handleDeleteProduct = async (product: Product) => {
    await deleteProduct(product.productId);
    showToast(`ลบรายการ "${product.name}" ออกจากคลังแล้ว`);
  };

  const handleSeedData = async () => {
    await seedSampleRetailData();
    showToast('โหลดข้อมูลสินค้าตัวอย่าง 6 รายการเรียบร้อยแล้ว');
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'overview', label: 'ภาพรวมคลังสินค้า', icon: LayoutDashboard },
    { id: 'catalog', label: 'รายการสินค้าทั้งหมด', icon: Package, count: products.length },
    { id: 'alerts', label: 'แจ้งเตือนใกล้หมด', icon: AlertTriangle, count: lowStockCount },
    { id: 'ledger', label: 'ประวัติรับเข้า-เบิกจ่าย', icon: History },
  ];

  const currentTabInfo = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (252px fixed on desktop) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[252px] shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-[72px] px-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Boxes className="w-5 h-5 text-blue-700 shrink-0" />
              <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                StockFlow
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              aria-label="ปิดเมนู"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-4">
            <p className="px-2 text-[11px] font-medium text-slate-400 mb-2 truncate">
              {storeConfig?.name || 'คลังสินค้าหลักหน้าร้าน'}
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-ui ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-blue-700'
                            : item.id === 'alerts' && (item.count ?? 0) > 0
                              ? 'text-amber-600'
                              : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          item.id === 'alerts' ? 'text-amber-700 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Staff Account & Real-time Team Info */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              พนักงานในระบบ · <span className="font-mono tabular-nums">{staffList.length || 1}</span> คน
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2.5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                {staffProfile?.displayName || user.displayName || 'พนักงานหน้าร้าน'}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {isAdmin ? 'ผู้จัดการร้าน (Admin)' : 'พนักงานคลังสินค้า'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-ui"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 h-[72px] bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {currentTabInfo.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {currentTabInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-ui whitespace-nowrap shrink-0"
            >
              <ScanBarcode className="w-4 h-4" />
              <span>สแกน Barcode / QR</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNewProduct()}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-ui whitespace-nowrap shrink-0"
            >
              <PackagePlus className="w-4 h-4" />
              <span className="hidden sm:inline">เพิ่มสินค้าใหม่</span>
              <span className="sm:hidden">เพิ่ม</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {toast && (
            <div className="mb-4 px-4 py-3 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-3">
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs text-emerald-700 hover:text-emerald-900"
              >
                ปิด
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              products={products}
              movements={movements}
              loading={dataLoading}
              onOpenScanner={() => setScannerOpen(true)}
              onOpenNewProduct={() => handleOpenNewProduct()}
              onSeedSampleData={handleSeedData}
              onQuickAction={handleQuickAction}
              onNavigateAlerts={() => setActiveTab('alerts')}
              onNavigateLedger={() => setActiveTab('ledger')}
            />
          )}

          {activeTab === 'catalog' && (
            <CatalogView
              products={products}
              isAdmin={isAdmin}
              onQuickAction={handleQuickAction}
              onEditProduct={handleOpenEditProduct}
              onShowBarcodeLabel={(p) => setLabelModalProduct(p)}
              onDeleteProduct={handleDeleteProduct}
              onOpenNewProduct={() => handleOpenNewProduct()}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsView products={products} onQuickAction={handleQuickAction} />
          )}

          {activeTab === 'ledger' && <LedgerView movements={movements} />}
        </main>
      </div>

      {/* Modals */}
      <BarcodeScannerModal
        open={scannerOpen}
        products={products}
        onClose={() => setScannerOpen(false)}
        onSelectForMovement={(product, type) => handleQuickAction(product, type)}
        onCreateWithBarcode={(code) => handleOpenNewProduct(code)}
      />

      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        initialBarcode={prefilledBarcode}
        onClose={() => setProductModalOpen(false)}
        onSaveCreate={handleCreateProduct}
        onSaveEdit={handleUpdateProduct}
      />

      <StockActionModal
        open={Boolean(stockModalProduct)}
        product={stockModalProduct}
        initialType={stockModalType}
        onClose={() => setStockModalProduct(null)}
        onSubmitMovement={handleStockMovement}
      />

      <BarcodeLabelModal
        product={labelModalProduct}
        onClose={() => setLabelModalProduct(null)}
      />
    </div>
  );
}
