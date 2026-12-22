# Loan Desk Firestore Security Specification

## 1. Data Invariants
1. **User Profiles (`/users/{userId}`)**: A user may only create their own profile with `userId == request.auth.uid`, `role == 'advisor'`, and `blocked == false`. Users cannot escalate their own `role` or unblock themselves. Only the verified workspace admin (`rajhirenmehta22@gmail.com` or `/admins/{uid}`) may read/list all users or update `blocked`/`role`.
2. **Shared Lender Master (`/lenders/{lenderId}`)**: Only authenticated, email-verified, non-blocked users may read or list lenders. Only verified admins may create, update, or delete lenders.
3. **Applications (`/applications/{applicationId}`)**: Every application belongs strictly to `userId == request.auth.uid`. Non-blocked, verified users may only read, list, create, update, or delete their own applications. `userId` and `createdAt` are immutable after creation. Once `stage` reaches `'Disbursed'`, regular users cannot alter terminal payout outcomes without admin intervention unless editing non-terminal stages.
4. **Cashflows (`/cashflows/{flowId}`)**: Every cashflow entry belongs strictly to `userId == request.auth.uid`. `userId` and `createdAt` are immutable.
5. **Saved Graphics (`/graphics/{graphicId}`)**: Every saved SVG graphic belongs strictly to `userId == request.auth.uid` and `svgContent` is size-bounded (<= 400KB).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Privilege Escalation**: Creating `/users/attacker` with `{ role: 'owner', blocked: false }` -> `PERMISSION_DENIED`.
2. **Self-Unblock**: Updating `/users/attacker` with `{ blocked: false }` when currently blocked -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Creating `/applications/app1` with an extra `{ isApprovedByAdmin: true }` field -> `PERMISSION_DENIED`.
4. **Identity Spoofing**: Creating `/applications/app1` with `{ userId: 'victim_uid' }` -> `PERMISSION_DENIED`.
5. **Cross-Tenant List Scraping**: Querying `/applications` without `where('userId', '==', auth.uid)` as non-admin -> `PERMISSION_DENIED`.
6. **Non-Admin Lender Mutation**: Creating or updating `/lenders/hdfc` as a regular advisor -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/applications/<200-char-invalid-id!>` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating `/cashflows/cf1` with a backdated client `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Owner Swap**: Updating `/applications/app1` to change `userId` -> `PERMISSION_DENIED`.
10. **PII Cross-Read**: Reading `/users/other_uid` as a regular advisor -> `PERMISSION_DENIED`.
11. **Unverified Email Spoofing**: Admin-email token with `email_verified: false` attempting `/lenders` write -> `PERMISSION_DENIED`.
12. **Array/String Exhaustion**: Writing `svgContent` > 400,000 chars or `checklist` > 20 items -> `PERMISSION_DENIED`.
