/**
 * Security Rules Verification Suite (Reference Test Cases for @firebase/rules-unit-testing)
 * Covers the Dirty Dozen adversarial scenarios, username reservation, PvP invites, and leaderboard paths.
 */
export const SECURITY_TEST_MATRIX = [
  {
    name: 'Allow owner get on /players/{uid}',
    path: '/players/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'get',
    expectAllow: true,
  },
  {
    name: 'Deny list on /players collection (no user enumeration)',
    path: '/players',
    auth: { uid: 'userA', email_verified: true },
    op: 'list',
    expectAllow: false,
  },
  {
    name: 'Deny cross-user read on /players/{otherUid}',
    path: '/players/userB',
    auth: { uid: 'userA', email_verified: true },
    op: 'get',
    expectAllow: false,
  },
  {
    name: 'Deny list on /usernames collection (exact lookup only)',
    path: '/usernames',
    auth: { uid: 'userA', email_verified: true },
    op: 'list',
    expectAllow: false,
  },
  {
    name: 'Deny hijacking existing /usernames/{username}',
    path: '/usernames/tony_stark',
    auth: { uid: 'userB', email_verified: true },
    op: 'update',
    expectAllow: false,
  },
  {
    name: 'Deny self-invite on /pvpInvites/{id}',
    path: '/pvpInvites/inv1',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    payloadOverrides: { fromUid: 'userA', toUid: 'userA', status: 'pending' },
    expectAllow: false,
  },
  {
    name: 'Deny sender accepting own /pvpInvites/{id}',
    path: '/pvpInvites/inv1',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    payloadOverrides: { status: 'accepted' },
    expectAllow: false,
  },
  {
    name: 'Deny mutating terminal declined /pvpInvites/{id}',
    path: '/pvpInvites/inv_declined',
    auth: { uid: 'userB', email_verified: true },
    op: 'update',
    payloadOverrides: { status: 'accepted' },
    expectAllow: false,
  },
  {
    name: 'Deny massive single-write pvpHeads inflation',
    path: '/players/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    payloadOverrides: { pvpHeads: 5000 },
    expectAllow: false,
  },
  {
    name: 'Allow bounded public list & getCountFromServer on /leaderboard',
    path: '/leaderboard',
    auth: null,
    op: 'list',
    expectAllow: true,
  },
];
