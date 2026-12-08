/**
 * Security Rule Verification Harness for "Dirty Dozen" Payloads
 * Matches security_spec.md and firestore.rules
 */
export const dirtyDozenPayloads = [
  { id: 1, name: 'Unauthenticated Product Read', path: 'products/prod_1', op: 'get' },
  { id: 2, name: 'Unverified Email Admin Spoof', path: 'products/prod_1', op: 'create' },
  { id: 3, name: 'Self-Assigned Admin Escalation', path: 'users/staff_1', payload: { role: 'admin' } },
  { id: 4, name: 'Cross-User PII Read', path: 'userPrivate/staff_b', op: 'get' },
  { id: 5, name: 'Shadow Field Injection on Product', path: 'products/prod_1', payload: { isFeatured: true } },
  { id: 6, name: 'Negative Stock Creation', path: 'products/prod_1', payload: { stock: -5 } },
  { id: 7, name: 'Orphaned Movement Without Atomic Product Update', path: 'movements/mov_1', op: 'create' },
  { id: 8, name: 'Forged Client Timestamp', path: 'products/prod_1', payload: { createdAt: '2020-01-01T00:00:00Z' } },
  { id: 9, name: 'ID Poisoning', path: 'products/' + 'a'.repeat(150), op: 'create' },
  { id: 10, name: 'Immutable createdByUid Tampering', path: 'products/prod_1', payload: { createdByUid: 'attacker' } },
  { id: 11, name: 'Audit Ledger Deletion', path: 'movements/mov_1', op: 'delete' },
  { id: 12, name: 'Non-Staff Blanket List Query', path: 'products', op: 'list' }
];
