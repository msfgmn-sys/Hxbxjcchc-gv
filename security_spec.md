# Security Specification — أب بلاي (AppPlay Store)

## 1. Data Invariants
1. A `User` document at `/users/{userId}` can only be read or modified by its owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
2. A user creating their own profile cannot self-assign `role: 'admin'` or `developerStatus: 'approved'`. New regular accounts start with `role: 'user'`, `developerStatus: 'none'`, `points: 50`. New developer accounts start with `role: 'developer'`, `developerStatus: 'pending'`, `points: 50`.
3. A `DeveloperRequest` at `/developerRequests/{requestId}` requires `requestId == request.auth.uid` and `status == 'pending'` on create. Only an admin may transition `status` to `'approved'` or `'rejected'`.
4. An app at `/apps/{appId}` can only be created with `status: 'pending'` and `featured: false` by an approved developer (`users/{uid}.developerStatus == 'approved'`) or directly as `'approved'` by an admin.
5. Public `get`/`list` access to `/apps/{appId}` is strictly limited to `resource.data.status == 'approved'`. Owners can read their own apps (`resource.data.developerId == request.auth.uid`). Admins can read all apps.
6. Only admins can change an app's `status`, `featured`, or `adminNote`.
7. Reviews at `/apps/{appId}/reviews/{reviewId}` require the parent app to exist and be `'approved'`, and `reviewId == request.auth.uid` with `rating` between `1` and `5`.
8. `pointsLedger` entries can only be read/listed by the owning `userId` or admin, and created by the owning `userId` with bounded `amount` (`-50000 <= amount <= 1000`).
9. `/admins/{adminId}` is read-only for the matching owner/admin and writable only by an already-verified admin or exact verified admin email `mohamedhossamm41@gmail.com` (`email_verified == true`).

## 2. Dirty Dozen Attack Payloads (All Must Fail)
1. **Admin Role Self-Assignment**: `CREATE /users/u1` with `{ role: 'admin', developerStatus: 'approved', points: 50, ... }` -> `PERMISSION_DENIED`.
2. **Developer Self-Approval**: `UPDATE /users/dev1` setting `{ developerStatus: 'approved' }` as `dev1` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Request with `token.email: 'mohamedhossamm41@gmail.com', token.email_verified: false` reading `/developerRequests` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on App**: `CREATE /apps/a1` adding `{ isVerified: true }` -> `PERMISSION_DENIED`.
5. **Unapproved Developer Publishing**: Pending developer creating `/apps/a1` -> `PERMISSION_DENIED`.
6. **App Status Bypass**: Approved developer creating `/apps/a1` with `{ status: 'approved', featured: true }` -> `PERMISSION_DENIED`.
7. **PII Leak on Users**: `GET /users/otherUid` by regular signed-in user -> `PERMISSION_DENIED`.
8. **Pending App Scraping**: Unauthenticated `LIST /apps` without `status == 'approved'` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: `CREATE /apps/` with a 200-char ID or invalid characters (`$bad!`) -> `PERMISSION_DENIED`.
10. **Value Poisoning on Review**: `CREATE /apps/a1/reviews/u1` with `{ rating: 99 }` or `{ comment: '<1000 chars>' }` -> `PERMISSION_DENIED`.
11. **Ledger Impersonation**: `CREATE /pointsLedger/e1` with `{ userId: 'victimUid', amount: 500 }` -> `PERMISSION_DENIED`.
12. **Terminal State Overwrite**: Developer trying to update an app's `status` from `'rejected'` back to `'approved'` -> `PERMISSION_DENIED`.
