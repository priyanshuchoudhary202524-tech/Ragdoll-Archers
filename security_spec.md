# Security Specification: Ragdoll Archers

## Phase 0: Security Invariants

1. **Identity & Ownership**:
   - Every `/players/{playerId}` and `/leaderboard/{playerId}` document MUST be keyed by the authenticated user's `request.auth.uid`.
   - Write operations (`create`, `update`) MUST require `isVerifiedUser()` (`request.auth != null && request.auth.token.email_verified == true`) and `isOwner(playerId)`.
   - Deletion of player/leaderboard records is denied (`allow delete: if false`) so historical ranking integrity and player records cannot be wiped maliciously or accidentally.
2. **PII Isolation (Two-Collection Strategy)**:
   - `/players/{playerId}` stores private progression (`skulls`, `upgrades`, stats) and is strictly owner-readable (`allow get: if isOwner(playerId)`), with `allow list: if false` so no user can enumerate private profiles.
   - `/leaderboard/{playerId}` stores ONLY non-PII public game ranking fields (`uid`, `displayName`, `selectedAvatar`, `highScore`, `bestWave`, `totalKills`, `updatedAt`). No emails, tokens, or private account data are ever written to Firestore.
3. **Immutable & Server-Enforced Fields**:
   - `uid` and `createdAt` (on `/players/{playerId}`) MUST remain immutable after creation.
   - `updatedAt` and `createdAt` MUST equal `request.time` (server timestamps).
   - `playerId` MUST match `^[a-zA-Z0-9_-]{1,128}$`.
4. **Strict Schema & Bounds**:
   - All payloads MUST satisfy `keys().hasAll(...)` and `keys().hasOnly(...)`, plus `affectedKeys().hasOnly(...)` on updates.
   - All strings (`displayName`, `selectedAvatar`, gear IDs) have bounded `.size()`, numeric counters have `int` bounds (`skulls`, `highScore`, `bestWave`, `totalKills`), and arrays (`unlockedArrows`, etc.) have bounded sizes (`<= 24`).
5. **Quota & Query Bounding**:
   - Leaderboard queries use `orderBy('highScore', 'desc'), orderBy(documentId()), limit(25)`.
   - Web player count uses server-side aggregation `getCountFromServer(collection(db, 'leaderboard'))` without downloading documents.

## Dirty Dozen Adversarial Audit Payloads

1. **Spoofed Player ID Write**: User B tries to write `/players/userA` -> Denied (`!isOwner(playerId)`).
2. **Spoofed UID Inside Document**: User A creates `/players/userA` with `{ uid: "userB" }` -> Denied (`incoming().uid == request.auth.uid`).
3. **Cross-User Private Profile Enumeration**: User A runs `getDocs(collection(db, 'players'))` -> Denied (`allow list: if false`).
4. **Unverified Auth Token Write**: User with `email_verified: false` tries to write leaderboard -> Denied (`isVerifiedUser()`).
5. **Client-Forged Timestamp**: Client passes `updatedAt: new Date(0)` instead of `serverTimestamp()` -> Denied (`updatedAt == request.time`).
6. **Immutable Field Tampering**: User updates `createdAt` or `uid` on `/players/userA` -> Denied (`isUnchanged()`).
7. **Unbounded String / Payload DoS**: Client submits 100KB `displayName` or extra unvalidated `bio` field -> Denied (`displayName.size() <= 48` and `keys().hasOnly(...)`).
8. **Negative / Overflow Score Injection**: Client writes `highScore: -500` or `highScore: 99999999999999` -> Denied (`highScore >= 0 && highScore <= 999999999`).
9. **Monotonicity / Arbitrary Stat Level Tampering**: Client writes `maxHpLevel: 999` or negative `bestWave: 0` -> Denied (`maxHpLevel >= 0 && maxHpLevel <= 50`, `bestWave >= 1 && bestWave <= 9999`).
10. **Array Bloat Attack**: Client injects 5,000 fake arrow IDs into `unlockedArrows` -> Denied (`unlockedArrows.size() <= 24`).
11. **Path Traversal Document ID**: Client tries ID containing `/` or spaces or `>128` chars -> Denied (`isValidId(playerId)`).
12. **Default Catch-All Bypass**: Client attempts read/write to `/admin/config` -> Denied (`match /{document=**} { allow read, write: if false; }`).
