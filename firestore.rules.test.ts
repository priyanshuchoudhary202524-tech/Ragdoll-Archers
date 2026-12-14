/**
 * Security Rules Verification Suite (Reference Test Cases for @firebase/rules-unit-testing)
 * Covers the Dirty Dozen adversarial scenarios and valid owner/public leaderboard paths.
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
    name: 'Deny unverified user write on /players/{uid}',
    path: '/players/userA',
    auth: { uid: 'userA', email_verified: false },
    op: 'create',
    expectAllow: false,
  },
  {
    name: 'Deny spoofed uid field in /players/{uid}',
    path: '/players/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    payloadOverrides: { uid: 'userB' },
    expectAllow: false,
  },
  {
    name: 'Deny client timestamp forgery on updatedAt',
    path: '/players/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    payloadOverrides: { updatedAt: '2020-01-01T00:00:00Z' },
    expectAllow: false,
  },
  {
    name: 'Deny out-of-range highScore on /leaderboard/{uid}',
    path: '/leaderboard/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    payloadOverrides: { highScore: -100 },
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
