# Security Specification — Realm of Encounters (Firebase Firestore)

## 1. Data Invariants
1. **Owner-Only Isolation**: Every document under `/users/{userId}` (profile, private PII, and saves) can only be read or written when `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
2. **Master Gate**: `/users/{userId}/private/{docId}` and `/users/{userId}/saves/{saveId}` require the parent `/users/{userId}` document to exist.
3. **PII Isolation**: Account `email` and `emailVerified` are stored exclusively in `/users/{userId}/private/info`, never in `/users/{userId}` or `/users/{userId}/saves/main`.
4. **Strict Document IDs**: `userId` must match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). Only `docId == 'info'` and `saveId == 'main'` are permitted.
5. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot change after creation; `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
6. **Bounded Payloads**: `equipBag.size() <= 20`, `slots.size() <= 5`, `bag.size() <= 40`, `minions.size() <= 20`, `displayName.size() <= 80`, `photoURL.size() <= 512`, `email.size() <= 254`, `world_chat.text.size() <= 120`, and all numeric stats/resources/coordinates are finite bounded numbers.
7. **Scoped Shared World Queries**: `/world_players`, `/world_monsters`, and `/world_chat` enforce `isVerified()` and `existing().worldId == 'world-main'` on `allow list`; `/users` remains `allow list: if false`.
8. **No Shadow Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on `create`, and `affectedKeys().hasOnly(...)` on `update` paired with full `isValid[Entity](incoming())`.
9. **Shared World Author Ownership**: `/world_players/{userId}` can only be created/updated/deleted by `isOwner(userId)`; `/world_chat/{msgId}` can only be created with `uid == request.auth.uid` and is immutable; `/world_monsters/{monsterKey}` validates strict state/hit ownership (`lastHitByUid == request.auth.uid` on hit updates).

## 2. Relationship Map
- Master Source of Truth: `/users/{userId}`
  - Child PII: `/users/{userId}/private/info`
  - Child Save: `/users/{userId}/saves/main`
- Shared Co-op World (`world-main`, requires verified Google user with `/users/{request.auth.uid}`):
  - `/world_players/{userId}`
  - `/world_monsters/{monsterKey}`
  - `/world_state/world-main`
  - `/world_chat/{msgId}`

## 3. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/alice/saves/main` or `/world_players`** (`auth == null`).
2. **Cross-user read/write**: Bob (`bob`) reads `/users/alice/saves/main` or updates `/world_players/alice`.
3. **Unverified email write**: Alice with `email_verified: false` attempts `create`/`update` on `/users/alice` or `/world_players/alice`.
4. **Identity spoofing**: Alice creates `/users/alice` or `/world_chat/m1` with `{ uid: "bob", ... }`.
5. **Shadow / ghost field injection on create**: Alice creates `/users/alice` or `/world_players/alice` with extra `{ isAdmin: true }`.
6. **Shadow / ghost field injection on update**: Alice updates `/users/alice/saves/main` or `/world_monsters/m_1` adding `{ hackedCurrency: 999999 }`.
7. **ID poisoning**: Request targeting `/users/<150-char-junk>` or `/world_monsters/evil$id`.
8. **Client-forged timestamp**: Alice creates `/world_players/alice` or `/world_chat/m1` with `createdAt: new Date('2020-01-01')`.
9. **Immutable field mutation**: Alice updates `/users/alice/saves/main` or `/world_players/alice` modifying `createdAt`, `uid`, or `worldId`.
10. **PII leak into public/save/world doc**: Alice writes `email: "a@b.com"` onto `/users/alice`, `/users/alice/saves/main`, or `/world_players/alice`.
11. **Array overflow / Denial of Wallet**: Alice writes `equipBag` with 21 items, `minions` with 25 items, or `world_chat` text with 500 chars.
12. **Blanket list scraping / orphan write**: Any user lists `/users`, or Alice creates `/world_players/alice` or `/world_chat/m1` before `/users/alice` exists.
