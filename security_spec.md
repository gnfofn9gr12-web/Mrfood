# Security Specification — MR. FOOD Interactive Menu

## 1. Data Invariants
- Only verified restaurant administrators (`isAdmin()`) may create, update, or delete `/settings/restaurant`, `/categories/{categoryId}`, `/menuItems/{itemId}`, or `/admins/{adminUid}`.
- Public customers (unauthenticated or standard signed-in users) can only read `/settings/restaurant`, active categories (`resource.data.isActive == true`), and available menu items (`resource.data.isAvailable == true`).
- Every menu item created must reference an existing category via `exists(/databases/$(database)/documents/categories/$(incoming().categoryId))` (or be seeded atomically in a batch using `existsAfter(...)`).
- Every document ID must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
- Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.
- `variants` array on `menuItems` is bounded between 1 and 6 items, with index 0 explicitly validated for `label` (string <= 40 chars) and `price` (number >= 0 && <= 50000).
- All `updatedAt` / `createdAt` timestamps must strictly equal `request.time`.
- `/admins/{adminUid}` contains admin emails (PII) and is strictly restricted to `isAdmin()` for read and write.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Price Tampering**: Unauthenticated client updates `/menuItems/crepe-mrfood` setting `variants[0].price = 1`.
2. **Non-Admin Authenticated Write**: Regular Google user (`other@example.com`, `email_verified: true`) tries to update `/settings/restaurant` social links.
3. **Email Spoofing Attack**: User with `email: 'gnfofn9gr12@gmail.com'` but `email_verified: false` attempts to edit `/menuItems/crepe-mrfood`.
4. **Shadow Field Injection on Settings**: Admin attempts to write `/settings/restaurant` with extra ghost field `isSuperAdmin: true`.
5. **Shadow Field Injection on MenuItem**: Admin attempts to create `/menuItems/test1` with extra ghost field `discountOverride: 99`.
6. **ID Poisoning Attack**: Admin attempts to create `/menuItems/../../../evil_path` or a 300-char ID.
7. **Oversized String DoW Attack**: Admin attempts to set `nameAr` to a 500-character string (exceeds `maxLength: 100`).
8. **Empty or Unbounded Variants Array**: Admin attempts to create a `menuItem` with `variants: []` or 10 variants (exceeds max 6).
9. **Value Poisoning on Price**: Admin attempts to update `variants` with `[{ label: "L", price: -50 }]` or non-numeric price.
10. **Client-Forged Timestamp**: Admin writes `updatedAt` with a client timestamp in the past instead of `request.time`.
11. **PII Leak on `/admins` Collection**: Non-admin user attempts `get` or `list` on `/admins/{uid}`.
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts to create `/admins/{request.auth.uid}` with `{ role: 'admin' }`.
