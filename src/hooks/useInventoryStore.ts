import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  BLUEPRINT_LIMITS,
  sanitizeCodeString,
  sanitizeText,
  type MovementType,
  type Product,
  type ProductFormInput,
  type StockMovement,
  type StoreConfig,
  type UserProfile,
} from '../types/inventory';

function toMillis(ts?: Timestamp | null): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return 0;
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.slice(0, BLUEPRINT_LIMITS.ID_MAX);
}

const SAMPLE_PRODUCTS: Array<
  Omit<ProductFormInput, 'stock'> & { initialStock: number; note: string }
> = [
  {
    sku: 'BEV-001',
    barcode: '8850123400011',
    name: 'น้ำดื่มบริสุทธิ์ 600 มล. (แพ็ค 12 ขวด)',
    category: 'เครื่องดื่ม',
    unit: 'แพ็ค',
    location: 'โซน A-01',
    supplier: 'บริษัท สยามเบฟเวอเรจ จำกัด',
    costPrice: 42,
    sellingPrice: 59,
    initialStock: 34,
    minStock: 12,
    reorderQty: 30,
    note: 'รับเข้าสต็อกเริ่มต้นคลังหลัก',
  },
  {
    sku: 'BEV-002',
    barcode: '8850123400028',
    name: 'ชาเขียวพร้อมดื่ม รสต้นตำรับ 500 มล.',
    category: 'เครื่องดื่ม',
    unit: 'ขวด',
    location: 'โซน A-02',
    supplier: 'บริษัท สยามเบฟเวอเรจ จำกัด',
    costPrice: 14,
    sellingPrice: 20,
    initialStock: 8,
    minStock: 15,
    reorderQty: 48,
    note: 'สินค้าขายดี ใกล้ถึงจุดสั่งซื้อซ้ำ',
  },
  {
    sku: 'SNK-003',
    barcode: '8850123400035',
    name: 'มันฝรั่งทอดกรอบ รสคลาสสิก 75 กรัม',
    category: 'ขนมและของว่าง',
    unit: 'ซอง',
    location: 'โซน B-04',
    supplier: 'หจก. เอเชียสแน็ค เทรดดิ้ง',
    costPrice: 21,
    sellingPrice: 30,
    initialStock: 42,
    minStock: 15,
    reorderQty: 40,
    note: 'รับเข้าสต็อกเริ่มต้นคลังหลัก',
  },
  {
    sku: 'HHD-004',
    barcode: '8850123400042',
    name: 'น้ำยาล้างจาน สูตรเข้มข้น 500 มล.',
    category: 'ของใช้ในบ้าน',
    unit: 'ถุงเติม',
    location: 'โซน C-01',
    supplier: 'บริษัท คลีนโฮม ซัพพลาย จำกัด',
    costPrice: 28,
    sellingPrice: 39,
    initialStock: 5,
    minStock: 10,
    reorderQty: 24,
    note: 'สินค้าคงเหลือต่ำกว่าเกณฑ์ขั้นต่ำ',
  },
  {
    sku: 'HHD-005',
    barcode: '8850123400059',
    name: 'กระดาษทิชชู่เช็ดหน้า 180 แผ่น (แพ็ค 4)',
    category: 'ของใช้ในบ้าน',
    unit: 'แพ็ค',
    location: 'โซน C-03',
    supplier: 'บริษัท คลีนโฮม ซัพพลาย จำกัด',
    costPrice: 68,
    sellingPrice: 95,
    initialStock: 0,
    minStock: 8,
    reorderQty: 20,
    note: 'สินค้าหมดสต็อก รอสั่งเติม',
  },
  {
    sku: 'GRO-006',
    barcode: '8850123400066',
    name: 'บะหมี่กึ่งสำเร็จรูป รสต้มยำกุ้ง (กล่อง 30 ซอง)',
    category: 'อาหารแห้ง',
    unit: 'กล่อง',
    location: 'โซน D-02',
    supplier: 'บริษัท ไทยฟู้ดส์ ดิสทริบิวชัน จำกัด',
    costPrice: 165,
    sellingPrice: 210,
    initialStock: 19,
    minStock: 8,
    reorderQty: 15,
    note: 'รับเข้าสต็อกเริ่มต้นคลังหลัก',
  },
];

export function useInventoryStore() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [staffProfile, setStaffProfile] = useState<UserProfile | null>(null);
  const [storeConfig, setStoreConfig] = useState<StoreConfig | null>(null);
  const [rawProducts, setRawProducts] = useState<Product[]>([]);
  const [rawMovements, setRawMovements] = useState<StockMovement[]>([]);
  const [staffList, setStaffList] = useState<UserProfile[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  // Ensure staff profile & store initialization exist in Firestore
  const ensureUserProvisioned = useCallback(async (firebaseUser: User) => {
    const uid = sanitizeCodeString(firebaseUser.uid, BLUEPRINT_LIMITS.ID_MAX);
    const displayName = sanitizeText(
      firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'พนักงานหน้าร้าน',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );
    const isAdminAccount =
      firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified === true;

    const userRef = doc(db, 'users', uid);
    const privateRef = doc(db, 'userPrivate', uid);

    try {
      const existingSnap = await getDoc(userRef);
      let resolvedProfile: UserProfile;

      if (!existingSnap.exists()) {
        const batch = writeBatch(db);
        const role = isAdminAccount ? 'admin' : 'staff';
        batch.set(userRef, {
          uid,
          displayName,
          role,
          status: 'active',
          storeId: BLUEPRINT_LIMITS.STORE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const privateSnap = await getDoc(privateRef);
        if (!privateSnap.exists() && firebaseUser.email) {
          batch.set(privateRef, {
            uid,
            email: sanitizeText(firebaseUser.email, 160),
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
        resolvedProfile = {
          uid,
          displayName,
          role,
          status: 'active',
          storeId: BLUEPRINT_LIMITS.STORE_ID,
        };
      } else {
        resolvedProfile = existingSnap.data() as UserProfile;
      }

      // Ensure stores/main-store exists
      const storeRef = doc(db, 'stores', BLUEPRINT_LIMITS.STORE_ID);
      const storeSnap = await getDoc(storeRef);
      if (!storeSnap.exists()) {
        const storeBatch = writeBatch(db);
        storeBatch.set(storeRef, {
          storeId: BLUEPRINT_LIMITS.STORE_ID,
          name: 'คลังสินค้าหลักหน้าร้าน',
          seededDemo: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await storeBatch.commit();
      }

      setStaffProfile(resolvedProfile);
    } catch (err) {
      setFatalError(
        err instanceof Error ? err : new Error(String(err))
      );
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setStaffProfile(null);
        setStoreConfig(null);
        setRawProducts([]);
        setRawMovements([]);
        setStaffList([]);
        setDataLoading(false);
        setAuthReady(true);
        return;
      }

      setDataLoading(true);
      try {
        await ensureUserProvisioned(firebaseUser);
      } catch {
        // ErrorBoundary handles fatal errors
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [ensureUserProvisioned]);

  // Real-time Firestore subscriptions (gated on authReady & active staffProfile)
  const uid = user?.uid ?? null;
  const profileReady = Boolean(authReady && uid && staffProfile);

  useEffect(() => {
    if (!profileReady || !uid) return;

    setDataLoading(true);
    let productsLoaded = false;
    let movementsLoaded = false;
    const markLoaded = () => {
      if (productsLoaded && movementsLoaded) {
        setDataLoading(false);
      }
    };

    const storeRef = doc(db, 'stores', BLUEPRINT_LIMITS.STORE_ID);
    const unsubStore = onSnapshot(
      storeRef,
      (snap) => {
        if (snap.exists()) {
          setStoreConfig(snap.data() as StoreConfig);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `stores/${BLUEPRINT_LIMITS.STORE_ID}`);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    const productsQ = query(
      collection(db, 'products'),
      where('storeId', '==', BLUEPRINT_LIMITS.STORE_ID),
      limit(500)
    );
    const unsubProducts = onSnapshot(
      productsQ,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as Product);
        setRawProducts(items);
        productsLoaded = true;
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'products');
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    const movementsQ = query(
      collection(db, 'movements'),
      where('storeId', '==', BLUEPRINT_LIMITS.STORE_ID),
      limit(500)
    );
    const unsubMovements = onSnapshot(
      movementsQ,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as StockMovement);
        setRawMovements(items);
        movementsLoaded = true;
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'movements');
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    const staffQ = query(
      collection(db, 'users'),
      where('storeId', '==', BLUEPRINT_LIMITS.STORE_ID),
      limit(100)
    );
    const unsubStaff = onSnapshot(
      staffQ,
      (snapshot) => {
        const members = snapshot.docs.map((d) => d.data() as UserProfile);
        setStaffList(members);
        const me = members.find((m) => m.uid === uid);
        if (me) {
          setStaffProfile(me);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'users');
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    return () => {
      unsubStore();
      unsubProducts();
      unsubMovements();
      unsubStaff();
    };
  }, [profileReady, uid]);

  const products = useMemo(() => {
    return [...rawProducts].sort((a, b) => a.name.localeCompare(b.name, 'th'));
  }, [rawProducts]);

  const movements = useMemo(() => {
    return [...rawMovements].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [rawMovements]);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMessage('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setErrorMessage(null);
    await signOut(auth);
  }, []);

  const createProduct = useCallback(
    async (input: ProductFormInput) => {
      if (!user || !staffProfile) throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
      const actorUid = sanitizeCodeString(user.uid, BLUEPRINT_LIMITS.ID_MAX);
      const actorName = sanitizeText(staffProfile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      const sku = sanitizeCodeString(input.sku, BLUEPRINT_LIMITS.SKU_MAX);
      const barcode = sanitizeCodeString(input.barcode, BLUEPRINT_LIMITS.BARCODE_MAX);
      const name = sanitizeText(input.name, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX);
      const category = sanitizeText(input.category, BLUEPRINT_LIMITS.CATEGORY_MAX);
      const unit = sanitizeText(input.unit, BLUEPRINT_LIMITS.UNIT_MAX);
      const location = sanitizeText(input.location, BLUEPRINT_LIMITS.LOCATION_MAX);
      const supplier = sanitizeText(input.supplier, BLUEPRINT_LIMITS.SUPPLIER_MAX);

      if (!sku || !barcode || !name || !category || !unit) {
        throw new Error('กรุณากรอกข้อมูลสินค้าที่จำเป็นให้ครบถ้วน (รหัส SKU, บาร์โค้ด, ชื่อ, หมวดหมู่, หน่วย)');
      }

      const duplicateBarcode = rawProducts.find(
        (p) => p.barcode.toLowerCase() === barcode.toLowerCase()
      );
      if (duplicateBarcode) {
        throw new Error(`รหัส Barcode/QR "${barcode}" ถูกใช้งานแล้วกับสินค้า "${duplicateBarcode.name}"`);
      }

      const duplicateSku = rawProducts.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (duplicateSku) {
        throw new Error(`รหัส SKU "${sku}" ถูกใช้งานแล้วกับสินค้า "${duplicateSku.name}"`);
      }

      const stock = Math.max(0, Math.floor(Number(input.stock) || 0));
      const minStock = Math.max(0, Math.floor(Number(input.minStock) || 0));
      const reorderQty = Math.max(0, Math.floor(Number(input.reorderQty) || 0));
      const costPrice = Math.max(0, Number(input.costPrice) || 0);
      const sellingPrice = Math.max(0, Number(input.sellingPrice) || 0);

      const productId = generateDocId('prod');
      const productRef = doc(db, 'products', productId);
      const batch = writeBatch(db);

      batch.set(productRef, {
        productId,
        storeId: BLUEPRINT_LIMITS.STORE_ID,
        sku,
        barcode,
        name,
        category,
        unit,
        location,
        supplier,
        costPrice,
        sellingPrice,
        stock,
        minStock,
        reorderQty,
        createdByUid: actorUid,
        updatedByUid: actorUid,
        updatedByName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (stock > 0) {
        const movementId = generateDocId('mov');
        const movementRef = doc(db, 'movements', movementId);
        batch.set(movementRef, {
          movementId,
          storeId: BLUEPRINT_LIMITS.STORE_ID,
          productId,
          productName: name,
          sku,
          barcode,
          type: 'IN',
          qtyChange: stock,
          previousStock: 0,
          newStock: stock,
          unit,
          reason: 'รับเข้าสินค้าเริ่มต้น',
          note: 'สร้างรายการสินค้าใหม่พร้อมยอดตั้งต้น',
          performedByUid: actorUid,
          performedByName: actorName,
          createdAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `products/${productId}`);
      }
    },
    [rawProducts, staffProfile, user]
  );

  const updateProductDetails = useCallback(
    async (productId: string, input: Omit<ProductFormInput, 'stock'>) => {
      if (!user || !staffProfile) throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
      const actorUid = sanitizeCodeString(user.uid, BLUEPRINT_LIMITS.ID_MAX);
      const actorName = sanitizeText(staffProfile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      const sku = sanitizeCodeString(input.sku, BLUEPRINT_LIMITS.SKU_MAX);
      const barcode = sanitizeCodeString(input.barcode, BLUEPRINT_LIMITS.BARCODE_MAX);
      const name = sanitizeText(input.name, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX);
      const category = sanitizeText(input.category, BLUEPRINT_LIMITS.CATEGORY_MAX);
      const unit = sanitizeText(input.unit, BLUEPRINT_LIMITS.UNIT_MAX);
      const location = sanitizeText(input.location, BLUEPRINT_LIMITS.LOCATION_MAX);
      const supplier = sanitizeText(input.supplier, BLUEPRINT_LIMITS.SUPPLIER_MAX);

      if (!sku || !barcode || !name || !category || !unit) {
        throw new Error('กรุณากรอกข้อมูลสินค้าที่จำเป็นให้ครบถ้วน');
      }

      const duplicateBarcode = rawProducts.find(
        (p) => p.productId !== productId && p.barcode.toLowerCase() === barcode.toLowerCase()
      );
      if (duplicateBarcode) {
        throw new Error(`รหัส Barcode/QR "${barcode}" ซ้ำกับสินค้า "${duplicateBarcode.name}"`);
      }

      const productRef = doc(db, 'products', productId);
      try {
        await updateDoc(productRef, {
          sku,
          barcode,
          name,
          category,
          unit,
          location,
          supplier,
          costPrice: Math.max(0, Number(input.costPrice) || 0),
          sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
          minStock: Math.max(0, Math.floor(Number(input.minStock) || 0)),
          reorderQty: Math.max(0, Math.floor(Number(input.reorderQty) || 0)),
          updatedByUid: actorUid,
          updatedByName: actorName,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
      }
    },
    [rawProducts, staffProfile, user]
  );

  const recordStockMovement = useCallback(
    async (params: {
      productId: string;
      type: MovementType;
      quantity: number;
      reason: string;
      note: string;
    }) => {
      if (!user || !staffProfile) throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
      const actorUid = sanitizeCodeString(user.uid, BLUEPRINT_LIMITS.ID_MAX);
      const actorName = sanitizeText(staffProfile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      const reason = sanitizeText(params.reason, BLUEPRINT_LIMITS.REASON_MAX) || 'ปรับปรุงสต็อก';
      const note = sanitizeText(params.note, BLUEPRINT_LIMITS.NOTE_MAX);
      const qtyInput = Math.floor(Number(params.quantity));

      if (Number.isNaN(qtyInput) || qtyInput < 0) {
        throw new Error('จำนวนสินค้าต้องเป็นเลขจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      }
      if (params.type !== 'ADJUST' && qtyInput <= 0) {
        throw new Error('จำนวนรับเข้า/เบิกจ่ายต้องมากกว่า 0');
      }

      const productRef = doc(db, 'products', params.productId);
      const movementId = generateDocId('mov');
      const movementRef = doc(db, 'movements', movementId);

      try {
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(productRef);
          if (!snap.exists()) {
            throw new Error('ไม่พบข้อมูลสินค้าในระบบ');
          }
          const product = snap.data() as Product;
          const previousStock = product.stock;
          let newStock = previousStock;
          let qtyChange = 0;

          if (params.type === 'IN') {
            qtyChange = qtyInput;
            newStock = previousStock + qtyInput;
          } else if (params.type === 'OUT') {
            if (qtyInput > previousStock) {
              throw new Error(
                `ไม่สามารถเบิกจ่าย ${qtyInput} ${product.unit} ได้ เนื่องจากคงเหลือเพียง ${previousStock} ${product.unit}`
              );
            }
            qtyChange = -qtyInput;
            newStock = previousStock - qtyInput;
          } else {
            // ADJUST sets exact physical stock count
            newStock = qtyInput;
            qtyChange = newStock - previousStock;
            if (qtyChange === 0) {
              throw new Error('ยอดตรวจนับจริงตรงกับยอดในระบบอยู่แล้ว ไม่จำเป็นต้องปรับยอด');
            }
          }

          transaction.update(productRef, {
            stock: newStock,
            updatedByUid: actorUid,
            updatedByName: actorName,
            updatedAt: serverTimestamp(),
          });

          transaction.set(movementRef, {
            movementId,
            storeId: BLUEPRINT_LIMITS.STORE_ID,
            productId: product.productId,
            productName: product.name,
            sku: product.sku,
            barcode: product.barcode,
            type: params.type,
            qtyChange,
            previousStock,
            newStock,
            unit: product.unit,
            reason,
            note,
            performedByUid: actorUid,
            performedByName: actorName,
            createdAt: serverTimestamp(),
          });
        });
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message.includes('ไม่สามารถเบิกจ่าย') ||
            err.message.includes('ยอดตรวจนับจริง') ||
            err.message.includes('ไม่พบข้อมูลสินค้า'))
        ) {
          throw err;
        }
        handleFirestoreError(err, OperationType.WRITE, `products/${params.productId}`);
      }
    },
    [staffProfile, user]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!user || staffProfile?.role !== 'admin') {
        throw new Error('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบรายการสินค้าได้');
      }
      try {
        await deleteDoc(doc(db, 'products', productId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
      }
    },
    [staffProfile?.role, user]
  );

  const seedSampleRetailData = useCallback(async () => {
    if (!user || !staffProfile) throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
    if (rawProducts.length > 0 || storeConfig?.seededDemo) {
      throw new Error('คลังสินค้ามีข้อมูลอยู่แล้ว');
    }

    const actorUid = sanitizeCodeString(user.uid, BLUEPRINT_LIMITS.ID_MAX);
    const actorName = sanitizeText(staffProfile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
    const batch = writeBatch(db);
    const storeRef = doc(db, 'stores', BLUEPRINT_LIMITS.STORE_ID);

    if (storeConfig) {
      batch.update(storeRef, {
        seededDemo: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(storeRef, {
        storeId: BLUEPRINT_LIMITS.STORE_ID,
        name: 'คลังสินค้าหลักหน้าร้าน',
        seededDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    SAMPLE_PRODUCTS.forEach((item, idx) => {
      const productId = generateDocId(`demo_p${idx + 1}`);
      const productRef = doc(db, 'products', productId);
      batch.set(productRef, {
        productId,
        storeId: BLUEPRINT_LIMITS.STORE_ID,
        sku: item.sku,
        barcode: item.barcode,
        name: item.name,
        category: item.category,
        unit: item.unit,
        location: item.location,
        supplier: item.supplier,
        costPrice: item.costPrice,
        sellingPrice: item.sellingPrice,
        stock: item.initialStock,
        minStock: item.minStock,
        reorderQty: item.reorderQty,
        createdByUid: actorUid,
        updatedByUid: actorUid,
        updatedByName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (item.initialStock > 0) {
        const movementId = generateDocId(`demo_m${idx + 1}`);
        const movementRef = doc(db, 'movements', movementId);
        batch.set(movementRef, {
          movementId,
          storeId: BLUEPRINT_LIMITS.STORE_ID,
          productId,
          productName: item.name,
          sku: item.sku,
          barcode: item.barcode,
          type: 'IN',
          qtyChange: item.initialStock,
          previousStock: 0,
          newStock: item.initialStock,
          unit: item.unit,
          reason: 'รับเข้าสินค้าตั้งต้น',
          note: item.note,
          performedByUid: actorUid,
          performedByName: actorName,
          createdAt: serverTimestamp(),
        });
      }
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  }, [rawProducts.length, staffProfile, storeConfig, user]);

  return {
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
    clearError: () => setErrorMessage(null),
    signInWithGoogle,
    signOutUser,
    createProduct,
    updateProductDetails,
    recordStockMovement,
    deleteProduct,
    seedSampleRetailData,
  };
}
