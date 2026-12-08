# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Verified Identity Only**: All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **No Self-Assigned Privilege Escalation**: A user creating `users/{userId}` can only create their own document (`userId == request.auth.uid`) with `role == 'staff'` and `status == 'active'`. Only `isAdmin()` can modify `role` or `status`.
3. **PII Isolation**: Staff emails are stored exclusively in `userPrivate/{userId}` and readable only by the owner or `isAdmin()`. Shared collections (`products`, `movements`, `users`) never contain email, phone, or address fields.
4. **Store Membership & Relational Integrity**: Every `Product` and `StockMovement` belongs to `storeId == 'main-store'`, and the `stores/main-store` parent document must exist (`exists(...)` or `existsAfter(...)` during atomic initialization).
5. **Non-Negative Stock & Atomic Movement Synchronization**:
   - `Product.stock >= 0`, `Product.minStock >= 0`, `Product.reorderQty >= 0`, `Product.costPrice >= 0`, `Product.sellingPrice >= 0`.
   - Every `StockMovement` creation must satisfy `previousStock + qtyChange == newStock`, `newStock >= 0`, and atomically match `getAfter(/databases/$(database)/documents/products/$(incoming().productId)).data.stock == incoming().newStock` and `updatedAt == request.time`.
6. **Immutable Audit Ledger & Immortal Fields**: `movements/{movementId}` cannot be updated or deleted (`allow update, delete: if false;`). `createdAt` and `createdByUid` on `products` are immutable after creation, and all `createdAt` / `updatedAt` timestamps must equal `request.time`.
7. **Strict Query Enforcement**: Every `allow list` rule evaluates `resource.data` against store/user boundaries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Read**: Anonymous user attempts `get` or `list` on `/products`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with `email: '69319100055@intrachai.ac.th'` and `email_verified: false` attempts admin write. Expected: `PERMISSION_DENIED`.
3. **Self-Assigned Admin Escalation**: Staff user creates `/users/{uid}` with `role: 'admin'`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Staff A attempts `get` on `/userPrivate/{staffB}`. Expected: `PERMISSION_DENIED`.
5. **Shadow Field Injection on Product**: Staff attempts to add `isFeatured: true` on `/products/{id}`. Expected: `PERMISSION_DENIED`.
6. **Negative Stock Creation or Update**: Staff attempts to set `stock: -5` on `/products/{id}`. Expected: `PERMISSION_DENIED`.
7. **Orphaned Movement Without Atomic Product Update**: Staff creates `/movements/{id}` without updating `/products/{productId}` in the same batch (`getAfter` mismatch). Expected: `PERMISSION_DENIED`.
8. **Forged Timestamp**: Client sends `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Client attempts to create `/products/{150-char-junk-id}` or `/products/bad$id`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Staff updates `createdByUid` or `createdAt` on an existing `/products/{id}`. Expected: `PERMISSION_DENIED`.
11. **Audit Ledger Tampering**: Staff or Admin attempts to `update` or `delete` `/movements/{movementId}`. Expected: `PERMISSION_DENIED`.
12. **Blanket List Without Store Filter**: Client queries `/products` without `where('storeId', '==', 'main-store')` or non-staff user queries `/products`. Expected: `PERMISSION_DENIED`.
