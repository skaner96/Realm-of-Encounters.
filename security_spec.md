# Security Specification — Realm of Encounters (Firebase Firestore)

## 1. Data Invariants
1. **Owner-Only Isolation**: Every document under `/users/{userId}` (profile, private PII, and saves) can only be read or written when `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
2. **Master Gate**: `/users/{userId}/private/{docId}` and `/users/{userId}/saves/{saveId}` require the parent `/users/{userId}` document to exist.
3. **PII Isolation**: Account `email` and `emailVerified` are stored exclusively in `/users/{userId}/private/info`, never in `/users/{userId}` or `/users/{userId}/saves/main`.
4. **Strict Document IDs**: `userId` must match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). Only `docId == 'info'` and `saveId == 'main'` are permitted.
5. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot change after creation; `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
6. **Bounded Payloads**: `equipBag.size() <= 20`, `slots.size() <= 5`, `bag.size() <= 40`, `minions.size() <= 20`, `displayName.size() <= 80`, `photoURL.size() <= 512`, `email.size() <= 254`, and all numeric stats/resources are finite bounded numbers.
7. **No Unauthenticated / Blanket Listing**: `allow list: if false` on all collections; default-deny catch-all at top of ruleset.
8. **No Shadow Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on `create`, and `affectedKeys().hasOnly(...)` on `update` paired with full `isValid[Entity](incoming())`.

## 2. Relationship Map
- Master Source of Truth: `/users/{userId}`
  - Child PII: `/users/{userId}/private/info`
  - Child Save: `/users/{userId}/saves/main`

## 3. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/alice/saves/main`** (`auth == null`).
2. **Cross-user read/write**: Bob (`bob`) reads or writes `/users/alice/saves/main`.
3. **Unverified email write**: Alice with `email_verified: false` attempts `create`/`update` on `/users/alice`.
4. **Identity spoofing**: Alice creates `/users/alice` with `{ uid: "bob", ... }`.
5. **Shadow / ghost field injection on create**: Alice creates `/users/alice` with extra `{ isAdmin: true }`.
6. **Shadow / ghost field injection on update**: Alice updates `/users/alice/saves/main` adding `{ hackedCurrency: 999999 }`.
7. **ID poisoning**: Request targeting `/users/<150-char-junk>` or `/users/alice/saves/evil$id`.
8. **Client-forged timestamp**: Alice creates `/users/alice/saves/main` with `createdAt: new Date('2020-01-01')`.
9. **Immutable field mutation**: Alice updates `/users/alice/saves/main` modifying `createdAt` or `uid`.
10. **PII leak into public/save doc**: Alice writes `email: "a@b.com"` onto `/users/alice` or `/users/alice/saves/main`.
11. **Array overflow / Denial of Wallet**: Alice writes `equipBag` with 21 items or `minions` with 25 items or `displayName` with 500 chars.
12. **Blanket list scraping / orphan save**: Any user lists `/users`, or Alice creates `/users/alice/saves/main` before `/users/alice` exists.
