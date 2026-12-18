# Security Specification: Ragdoll Archers

## Phase 0: Security Invariants

1. **Identity & Ownership**:
   - Every `/players/{playerId}` and `/leaderboard/{playerId}` document MUST be keyed by the authenticated user's `request.auth.uid`.
   - Write operations (`create`, `update`) MUST require `isVerifiedUser()` (`request.auth != null && request.auth.token.email_verified == true`) and `isOwner(playerId)` (or valid role in `/pvpInvites`).
   - Deletion of player, leaderboard, username, and invite records is denied (`allow delete: if false`) so historical ranking integrity and uniqueness cannot be wiped maliciously.
2. **PII Isolation (Two-Collection Strategy + Username Lookup)**:
   - `/players/{playerId}` stores private progression (`skulls`, `upgrades`, `pvpHeads`, `pvpWins`, `pvpMatches`, `username`) and is strictly owner-readable (`allow get: if isOwner(playerId)`), with `allow list: if false`.
   - `/leaderboard/{playerId}` stores ONLY non-PII public game ranking fields (`uid`, `displayName`, `username`, `selectedAvatar`, `highScore`, `bestWave`, `totalKills`, `pvpHeads`, `pvpWins`, `updatedAt`).
   - `/usernames/{username}` supports exact `get` only (`allow list: if false`) for signed-in users so players can find friends by handle without scraping the user base.
3. **Immutable & Server-Enforced Fields + Terminal State Locking**:
   - `uid`, `createdAt`, and non-empty claimed `username` MUST remain immutable after creation/claim.
   - `updatedAt` and `createdAt` MUST equal `request.time`.
   - `/pvpInvites/{inviteId}` enforces terminal status locking: only `pending` invites can transition to `accepted`/`declined` (by `toUid`) or `cancelled` (by `fromUid`), and never self-invites (`toUid != fromUid`).
4. **Strict Schema & Bounds**:
   - All payloads satisfy `keys().hasAll(...)` and `keys().hasOnly(...)`, plus `affectedKeys().hasOnly(...)` on updates.
   - Usernames match `^[a-z0-9_]{3,20}$`. Numeric PvP increments (`pvpHeads`, `pvpWins`, `pvpMatches`) are monotonic and bounded per write (`<= +5`).
5. **Quota & Query Bounding**:
   - Leaderboard queries use `orderBy('highScore', 'desc'), orderBy(documentId()), limit(25)`.
   - Invite inbox queries filter strictly by `toUid == request.auth.uid` or `fromUid == request.auth.uid` with `limit(15)`.

## Dirty Dozen Adversarial Audit Payloads

1. **Spoofed Player ID Write**: User B tries to write `/players/userA` -> Denied (`!isOwner(playerId)`).
2. **Spoofed UID Inside Document**: User A creates `/players/userA` with `{ uid: "userB" }` -> Denied (`incoming().uid == request.auth.uid`).
3. **Cross-User Private Profile Enumeration**: User A runs `getDocs(collection(db, 'players'))` -> Denied (`allow list: if false`).
4. **Username Hijack / List Scrape**: User B overwrites `/usernames/iron_tony` owned by User A, or lists `/usernames` -> Denied (`existing().uid == request.auth.uid` and `allow list: if false`).
5. **Unverified Auth Token Write**: User with `email_verified: false` tries to claim username or send invite -> Denied (`isVerifiedUser()`).
6. **Client-Forged Timestamp**: Client passes `updatedAt: new Date(0)` instead of `serverTimestamp()` -> Denied (`updatedAt == request.time`).
7. **Invite Spoofing / Self-Invite**: User A creates invite with `fromUid: "userB"` or `toUid: "userA"` -> Denied.
8. **Invite Terminal Lock Bypass**: Recipient tries to flip `declined` invite back to `accepted` -> Denied (`existing().status == 'pending'`).
9. **Sender Accepts Own Invite**: Sender tries to update invite `status: 'accepted'` -> Denied (`existing().toUid == request.auth.uid`).
10. **PvP Head Overflow / Negative Injection**: Client writes `pvpHeads: -5` or jumps `+1000` in one update -> Denied (`pvpHeads <= existing + 5`).
11. **Path Traversal Document ID**: Client tries ID containing `/` or spaces or invalid username chars -> Denied (`isValidId` / `isValidUsername`).
12. **Default Catch-All Bypass**: Client attempts read/write to `/admin/config` -> Denied (`match /{document=**} { allow read, write: if false; }`).
