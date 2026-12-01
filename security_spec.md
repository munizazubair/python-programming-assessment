# Firestore Security Specification

## 1. Data Invariants
1. A submission in `/submissions/{submissionId}` must match the exact 15 required keys, have `id == submissionId`, `maxScore == 35`, `0 <= totalScore <= 35`, `0 <= percentage <= 100`, `studentName` between 2 and 100 characters, bounded maps/arrays, and `createdAt == request.time`.
2. Students can only **create** new submissions; they cannot read, list, update, or delete any submission in `/submissions`.
3. Submissions are immutable (`allow update: if false`).
4. Only the verified instructor (`munizazubairkhan@gmail.com` with `email_verified == true`, or an account listed in `/admins/{uid}`) can `get`, `list`, or `delete` submissions.
5. No user can create or modify `/admins/{uid}` from the client SDK.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated `list` on `/submissions` → `PERMISSION_DENIED`
2. Unauthenticated `get` on `/submissions/sub_123` → `PERMISSION_DENIED`
3. Authenticated non-instructor user `list` on `/submissions` → `PERMISSION_DENIED`
4. Spoofed instructor email with `email_verified: false` reading `/submissions` → `PERMISSION_DENIED`
5. Student `update` on an existing submission (changing `totalScore` from 10 to 35) → `PERMISSION_DENIED`
6. Student `delete` on `/submissions/sub_123` → `PERMISSION_DENIED`
7. Shadow field injection (`isVerified: true` or `extraField: 1`) on `create` → `PERMISSION_DENIED`
8. Invalid ID poisoning (`submissionId` > 128 chars or containing spaces/slashes) → `PERMISSION_DENIED`
9. Client-forged `createdAt` timestamp (`createdAt != request.time`) → `PERMISSION_DENIED`
10. Out-of-bounds score (`totalScore: 999` or `percentage: -10` or `maxScore: 100`) → `PERMISSION_DENIED`
11. Unbounded/oversized `studentName` (> 100 chars) or empty `studentName` → `PERMISSION_DENIED`
12. Privilege escalation attempt creating `/admins/{uid}` from client SDK → `PERMISSION_DENIED`
