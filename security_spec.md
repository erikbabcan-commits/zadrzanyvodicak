# Security Specification — zadrzanyvodicak.sk Firestore Rules

## 1. Data Invariants

1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied for both reads and writes.
2. **Verified Identity**: All mutations require an authenticated user with `request.auth.token.email_verified == true`.
3. **PII Isolation (`/users/{userId}` and `/users/{userId}/documents/{docId}`)**: Sensitive driver case data and generated legal filings are readable and writable strictly by the owner (`request.auth.uid == userId`). Non-owners cannot read or list user profiles or legal documents.
4. **Master Gate**: Documents in `/users/{userId}/documents/{docId}` require the parent `/users/{userId}` document to exist on create/update/delete, and `uid` inside the payload must match both `userId` and `request.auth.uid`.
5. **Anti-Privilege Escalation**: Users may only create `/users/{userId}` with `role == 'driver'` and can never mutate `role` or `uid`. Admin access is strictly verified via `request.auth.token.email == 'erikbabcan@gmail.com' && request.auth.token.email_verified == true` (or trusted `/admins/{uid}` document).
6. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update. `uid` and `id` are immutable.
7. **Secure List Queries**: `allow list` on `/inquiries` and `/serviceOrders` explicitly enforces `resource.data.uid == request.auth.uid || isAdmin()` without calling `get()` inside `list`.
8. **Terminal State Locking**: Once an inquiry reaches `'Vybavený'` or a service order reaches `'Dokončená'`, non-admin updates are denied (only `isAdmin()` may transition inquiry/order statuses).

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Write**: Creating `/inquiries/inq-1` without `request.auth`.
2. **Unverified Email Write**: Creating `/users/u1` with `email_verified: false`.
3. **Self-Assigned Admin Role**: Creating `/users/u1` with `{ role: "admin", ... }`.
4. **Cross-User PII Read**: User `u2` attempting `get` on `/users/u1` or `/users/u1/documents/doc-1`.
5. **Identity Spoofing on Create**: User `u1` creating `/inquiries/inq-2` with `{ uid: "u2", ... }`.
6. **Shadow / Ghost Field Injection**: Updating `/users/u1` with an extra unlisted key `{ isPremium: true }`.
7. **ID Poisoning**: Creating `/inquiries/bad$id/../../../overflow` or ID > 128 characters.
8. **Backdated Timestamp Spoofing**: Creating `/serviceOrders/ord-1` with a client-forged `createdAt` not matching `request.time`.
9. **Immutable Field Mutation**: User `u1` updating `/users/u1/documents/doc-1` and changing `createdAt` or `uid`.
10. **Non-Admin Status Transition**: User `u1` attempting to update `/serviceOrders/ord-1` status from `'Evidovaná objednávka'` to `'Dokončená'`.
11. **Admin Email Spoof (Unverified)**: Token claiming `email: 'erikbabcan@gmail.com'` with `email_verified: false` attempting to list `/inquiries`.
12. **Array / Payload Exhaustion**: Submitting `/users/u1` with `reminders` array > 50 entries or `renderedText` > 15,000 chars.
