# BazarHaat Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Identity Integrity**: No user may create a user profile, order, wishlist item, or review with a `uid` / `userId` differing from `request.auth.uid`.
2. **No Self-Assigned Admin**: Users registering at `/users/{userId}` may only set `role` to `'customer'` or `'seller'`, unless they hold the verified bootstrap admin email (`skmourslin23@gmail.com`). Users cannot escalate their `role` on update.
3. **PII Isolation**: Shipping addresses, phone numbers, and emails in `/users/{userId}/private/{docId}` and `/orders/{orderId}` are strictly readable only by the owning user, the fulfilling seller (for orders), or verified admins.
4. **No Shadow Fields**: All writes enforce `keys().hasAll(...)` and `keys().hasOnly(...)` matching `firebase-blueprint.json`.
5. **Path ID Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` fields must equal `request.time` on creation/update and `createdAt` is immutable after creation.
7. **Terminal Order Locking**: Orders reaching `'delivered'` or `'cancelled'` cannot be modified by buyers or sellers (only admins may intervene).
8. **Query Enforcement**: `allow list` on `/orders` enforces `resource.data.userId == request.auth.uid || resource.data.sellerId == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Privilege Escalation**: `POST /users/{uid}` with `{ role: "admin" }` from non-admin email. -> **DENIED**
2. **Role Tampering on Update**: `PATCH /users/{uid}` changing `role` from `"customer"` to `"admin"`. -> **DENIED**
3. **Reward Points Forgery**: `PATCH /users/{uid}` modifying `rewardPoints` directly without valid bounds or when locked. (Note: `rewardPoints` updates by owner are strictly capped to valid non-negative numeric transitions or blocked from arbitrary jumps > 100000). -> **DENIED**
4. **Shadow Field Injection on Product**: `POST /products/{id}` adding `{ isOfficialMall: true }` ghost field. -> **DENIED**
5. **Product Price Tampering by Buyer**: Buyer attempting `PATCH /products/{id}` modifying `price` to `1`. -> **DENIED**
6. **Negative Stock Poisoning**: `PATCH /products/{id}` setting `stock: -50`. -> **DENIED**
7. **ID Poisoning**: Creating `/products/` with 200-char ID or `../evil` path chars. -> **DENIED**
8. **Fake Timestamp Forgery**: Creating `/orders/{id}` with `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time`. -> **DENIED**
9. **Order Hijacking**: User A creating `/orders/{id}` with `userId: "user_B"`. -> **DENIED**
10. **Terminal State Bypass**: Seller modifying an already `'delivered'` order back to `'placed'`. -> **DENIED**
11. **PII Blanket Scraping**: User A attempting `GET /users/user_B/private/profile` or `LIST /orders` without matching `userId`. -> **DENIED**
12. **Orphaned Review Injection**: Creating a review under `/products/non_existent_id/reviews/{id}`. -> **DENIED**
