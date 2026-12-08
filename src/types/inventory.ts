import type { Timestamp } from 'firebase/firestore';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  STORE_ID: 'main-store',
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  SKU_MAX: 40,
  SKU_PATTERN: /^[a-zA-Z0-9\-_]+$/,
  BARCODE_MAX: 64,
  BARCODE_PATTERN: /^[a-zA-Z0-9\-_]+$/,
  PRODUCT_NAME_MAX: 160,
  CATEGORY_MAX: 60,
  UNIT_MAX: 30,
  LOCATION_MAX: 60,
  SUPPLIER_MAX: 100,
  DISPLAY_NAME_MAX: 100,
  REASON_MAX: 80,
  NOTE_MAX: 240,
} as const;

export const ADMIN_EMAIL = '69319100055@intrachai.ac.th';

export type UserRole = 'admin' | 'staff';
export type UserStatus = 'active' | 'suspended';
export type MovementType = 'IN' | 'OUT' | 'ADJUST';
export type StockStatus = 'NORMAL' | 'LOW' | 'OUT';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  storeId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreConfig {
  storeId: string;
  name: string;
  seededDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Product {
  productId: string;
  storeId: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  supplier: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  reorderQty: number;
  createdByUid: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StockMovement {
  movementId: string;
  storeId: string;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  type: MovementType;
  qtyChange: number;
  previousStock: number;
  newStock: number;
  unit: string;
  reason: string;
  note: string;
  performedByUid: string;
  performedByName: string;
  createdAt?: Timestamp | null;
}

export interface ProductFormInput {
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  supplier: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  reorderQty: number;
}

export function getStockStatus(product: Pick<Product, 'stock' | 'minStock'>): StockStatus {
  if (product.stock <= 0) return 'OUT';
  if (product.stock <= product.minStock) return 'LOW';
  return 'NORMAL';
}

export function sanitizeCodeString(raw: string, maxLen: number): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9\-_]/g, '')
    .slice(0, maxLen);
}

export function sanitizeText(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}
