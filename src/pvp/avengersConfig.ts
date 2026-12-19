export type AvengerHeroId = 'ironman' | 'thor' | 'cap' | 'hawkeye';

export type WeaponTier = 1 | 2 | 3;

export type ProjectileBehavior =
  | 'bullet'
  | 'rocket'
  | 'homing_missile'
  | 'unibeam'
  | 'lightning_bolt'
  | 'sky_lightning'
  | 'boomerang_hammer'
  | 'ricochet_shield'
  | 'arrow'
  | 'splitter_arrow'
  | 'shock_orb'
  | 'melee_wave'
  | 'toxic_bubble'
  | 'flame_orb';

export type GunStyle =
  | 'smg'
  | 'flamer'
  | 'saw_launcher'
  | 'rocket_launcher'
  | 'bubble_gun'
  | 'pistol'
  | 'plasma_cannon'
  | 'mint_blaster';

export interface AvengerWeaponDef {
  id: string;
  tier: WeaponTier;
  slot: 1 | 2;
  name: string;
  shortLabel: string;
  behavior: ProjectileBehavior;
  gunStyle: GunStyle;
  damage: number;
  speed: number;
  gravity: number;
  radius: number;
  splashRadius: number;
  energyCost: number;
  cooldownSec: number;
  burstCount: number;
  spreadRad: number;
  homingTurnRate: number;
  bounces: number;
  knockback: number;
  color: string;
  glowColor: string;
  ttlSec: number;
  description: string;
}

export interface AvengerHeroDef {
  id: AvengerHeroId;
  name: string;
  codename: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  skinColor: string;
  headStyle: 'rex_pirate' | 'crimson_mask' | 'star_warrior' | 'neon_punk';
  maxHp: number;
  maxEnergy: number;
  energyRegenPerSec: number;
  moveSpeed: number;
  jumpVelocity: number;
  canFly: boolean;
  canGlide: boolean;
  canShieldGuard: boolean;
  extraJumps: number;
  flightEnergyPerSec: number;
  specialName: string;
  specialCooldownSec: number;
  specialEnergyCost: number;
  movementTrait: string;
  weapons: Record<WeaponTier, [AvengerWeaponDef, AvengerWeaponDef]>;
}

export interface ArenaPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
  style: 'deck' | 'bridge' | 'reactor' | 'catwalk' | 'crate';
}

export interface ArenaJumpPad {
  id: string;
  x: number;
  y: number;
  w: number;
  vxBoost: number;
  vyBoost: number;
}

export interface ArenaSpikeStrip {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ArenaSawHazard {
  id: string;
  x: number;
  y: number;
  r: number;
}

export const PVP_ARENA_WIDTH = 1600;
export const PVP_ARENA_HEIGHT = 900;
export const PVP_TOTAL_ROUNDS = 3;
export const PVP_ROUND_DURATION_SEC = 75;
export const PVP_GRAVITY = 1320;
export const PVP_FLOOR_Y = 772;
export const PVP_FIGHTER_HALF_W = 26;
export const PVP_FIGHTER_HEIGHT = 126;

export const PVP_PLATFORMS: ArenaPlatform[] = [
  { id: 'main_floor', x: 36, y: PVP_FLOOR_Y, w: 1528, h: 128, oneWay: false, style: 'deck' },
  { id: 'left_wing', x: 118, y: 560, w: 310, h: 32, oneWay: true, style: 'bridge' },
  { id: 'right_wing', x: 1172, y: 560, w: 310, h: 32, oneWay: true, style: 'bridge' },
  { id: 'center_jelly', x: 580, y: 455, w: 440, h: 34, oneWay: true, style: 'reactor' },
  { id: 'crate_l1', x: 668, y: PVP_FLOOR_Y - 68, w: 68, h: 68, oneWay: false, style: 'crate' },
  { id: 'crate_m1', x: 740, y: PVP_FLOOR_Y - 68, w: 68, h: 68, oneWay: false, style: 'crate' },
  { id: 'crate_r1', x: 812, y: PVP_FLOOR_Y - 68, w: 68, h: 68, oneWay: false, style: 'crate' },
  { id: 'crate_top', x: 740, y: PVP_FLOOR_Y - 136, w: 68, h: 68, oneWay: false, style: 'crate' },
  { id: 'apex_ledge', x: 635, y: 245, w: 330, h: 28, oneWay: true, style: 'catwalk' },
];

export const PVP_JUMP_PADS: ArenaJumpPad[] = [
  { id: 'pad_left', x: 96, y: PVP_FLOOR_Y - 16, w: 96, vxBoost: 240, vyBoost: -980 },
  { id: 'pad_right', x: 1408, y: PVP_FLOOR_Y - 16, w: 96, vxBoost: -240, vyBoost: -980 },
];

export const PVP_ROUND_SPIKES: ArenaSpikeStrip[] = [
  { id: 'spike_l', x: 325, y: PVP_FLOOR_Y - 26, w: 120, h: 26 },
  { id: 'spike_r', x: 1155, y: PVP_FLOOR_Y - 26, w: 120, h: 26 },
];

export const PVP_ROUND_SAWS: ArenaSawHazard[] = [
  { id: 'saw_l', x: 340, y: 24, r: 58 },
  { id: 'saw_c', x: 800, y: 24, r: 64 },
  { id: 'saw_r', x: 1260, y: 24, r: 58 },
];

export const AVENGER_HEROES: Record<AvengerHeroId, AvengerHeroDef> = {
  ironman: {
    id: 'ironman',
    name: 'REX-9',
    codename: 'Cyber Reptile',
    primaryColor: '#63e637',
    secondaryColor: '#ef4444',
    accentColor: '#22d3ee',
    glowColor: '#fde047',
    skinColor: '#76f04a',
    headStyle: 'rex_pirate',
    maxHp: 230,
    maxEnergy: 125,
    energyRegenPerSec: 19,
    moveSpeed: 400,
    jumpVelocity: -670,
    canFly: true,
    canGlide: false,
    canShieldGuard: false,
    extraJumps: 1,
    flightEnergyPerSec: 20,
    specialName: 'Jetpack Surge',
    specialCooldownSec: 5.2,
    specialEnergyCost: 26,
    movementTrait: 'Hold W in air for Green-Wing Jetpack Flight',
    weapons: {
      1: [
        {
          id: 'rx_t1_smg',
          tier: 1,
          slot: 1,
          name: 'Twin Viper SMG',
          shortLabel: 'Viper SMG',
          behavior: 'bullet',
          gunStyle: 'smg',
          damage: 14,
          speed: 1080,
          gravity: 0,
          radius: 8,
          splashRadius: 0,
          energyCost: 8,
          cooldownSec: 0.22,
          burstCount: 1,
          spreadRad: 0.05,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 170,
          color: '#fde047',
          glowColor: '#fb923c',
          ttlSec: 1.5,
          description: 'Chunky purple-gold rapid blaster with spiky muzzle flashes.',
        },
        {
          id: 'rx_t1_flamer',
          tier: 1,
          slot: 2,
          name: 'Flame Blaster',
          shortLabel: 'Flame Orb',
          behavior: 'flame_orb',
          gunStyle: 'flamer',
          damage: 20,
          speed: 780,
          gravity: 60,
          radius: 14,
          splashRadius: 54,
          energyCost: 15,
          cooldownSec: 0.48,
          burstCount: 1,
          spreadRad: 0.02,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 260,
          color: '#fb923c',
          glowColor: '#fef08a',
          ttlSec: 1.4,
          description: 'Orange-teal pyro cannon firing fiery explosive rings.',
        },
      ],
      2: [
        {
          id: 'rx_t2_saw',
          tier: 2,
          slot: 1,
          name: 'Cyan Saw Launcher',
          shortLabel: 'Saw Disc',
          behavior: 'ricochet_shield',
          gunStyle: 'saw_launcher',
          damage: 28,
          speed: 980,
          gravity: 0,
          radius: 22,
          splashRadius: 0,
          energyCost: 16,
          cooldownSec: 0.56,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 3,
          knockback: 310,
          color: '#5eead4',
          glowColor: '#22d3ee',
          ttlSec: 2.3,
          description: 'Launches giant spinning mint sawblades that ricochet off crates & walls.',
        },
        {
          id: 'rx_t2_rocket',
          tier: 2,
          slot: 2,
          name: 'Pink Bazooka',
          shortLabel: 'Bazooka',
          behavior: 'rocket',
          gunStyle: 'rocket_launcher',
          damage: 38,
          speed: 820,
          gravity: 60,
          radius: 14,
          splashRadius: 112,
          energyCost: 26,
          cooldownSec: 0.88,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 460,
          color: '#facc15',
          glowColor: '#fb923c',
          ttlSec: 2.3,
          description: 'Chunky rocket leaving thick bubbly yellow smoke plumes.',
        },
      ],
      3: [
        {
          id: 'rx_t3_swarm',
          tier: 3,
          slot: 1,
          name: 'Turbo Missile Swarm',
          shortLabel: 'Missile Swarm',
          behavior: 'homing_missile',
          gunStyle: 'rocket_launcher',
          damage: 19,
          speed: 740,
          gravity: 0,
          radius: 12,
          splashRadius: 72,
          energyCost: 26,
          cooldownSec: 0.84,
          burstCount: 3,
          spreadRad: 0.36,
          homingTurnRate: 4.9,
          bounces: 0,
          knockback: 260,
          color: '#facc15',
          glowColor: '#f43f5e',
          ttlSec: 2.6,
          description: '3 auto-locking chunky yellow rockets with comic smoke trails.',
        },
        {
          id: 'rx_t3_plasma',
          tier: 3,
          slot: 2,
          name: 'Neon Plasma Wave',
          shortLabel: 'Plasma Wave',
          behavior: 'unibeam',
          gunStyle: 'plasma_cannon',
          damage: 50,
          speed: 1520,
          gravity: 0,
          radius: 24,
          splashRadius: 92,
          energyCost: 36,
          cooldownSec: 1.15,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 540,
          color: '#22d3ee',
          glowColor: '#ec4899',
          ttlSec: 1.1,
          description: 'Blazing cyan wavy laser cannon with massive blast finish.',
        },
      ],
    },
  },
  thor: {
    id: 'thor',
    name: 'CRIMSON',
    codename: 'Mask Brawler',
    primaryColor: '#facc15',
    secondaryColor: '#ef4444',
    accentColor: '#fb923c',
    glowColor: '#fef08a',
    skinColor: '#f6c38d',
    headStyle: 'crimson_mask',
    maxHp: 250,
    maxEnergy: 120,
    energyRegenPerSec: 18,
    moveSpeed: 385,
    jumpVelocity: -690,
    canFly: false,
    canGlide: true,
    canShieldGuard: false,
    extraJumps: 1,
    flightEnergyPerSec: 10,
    specialName: 'Mega Boom Drop',
    specialCooldownSec: 5.5,
    specialEnergyCost: 28,
    movementTrait: 'Hold W mid-air for Thruster Glide',
    weapons: {
      1: [
        {
          id: 'cr_t1_pistol',
          tier: 1,
          slot: 1,
          name: 'Tactical Blaster',
          shortLabel: 'Blaster',
          behavior: 'bullet',
          gunStyle: 'pistol',
          damage: 17,
          speed: 1020,
          gravity: 0,
          radius: 9,
          splashRadius: 0,
          energyCost: 10,
          cooldownSec: 0.3,
          burstCount: 1,
          spreadRad: 0.02,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 210,
          color: '#38bdf8',
          glowColor: '#facc15',
          ttlSec: 1.5,
          description: 'Red-blue compact blaster shooting crisp neon slugs.',
        },
        {
          id: 'cr_t1_shock',
          tier: 1,
          slot: 2,
          name: 'Blast Punch Wave',
          shortLabel: 'Boom Wave',
          behavior: 'melee_wave',
          gunStyle: 'flamer',
          damage: 25,
          speed: 780,
          gravity: 0,
          radius: 20,
          splashRadius: 62,
          energyCost: 15,
          cooldownSec: 0.56,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 420,
          color: '#fb923c',
          glowColor: '#fef08a',
          ttlSec: 0.52,
          description: 'Heavy yellow-orange shock blast sending foes tumbling.',
        },
      ],
      2: [
        {
          id: 'cr_t2_bubble',
          tier: 2,
          slot: 1,
          name: 'Toxic Bubble Gun',
          shortLabel: 'Bubble Gun',
          behavior: 'toxic_bubble',
          gunStyle: 'bubble_gun',
          damage: 26,
          speed: 620,
          gravity: -15,
          radius: 22,
          splashRadius: 74,
          energyCost: 19,
          cooldownSec: 0.52,
          burstCount: 1,
          spreadRad: 0.03,
          homingTurnRate: 1.1,
          bounces: 2,
          knockback: 310,
          color: '#84cc16',
          glowColor: '#bef264',
          ttlSec: 2.5,
          description: 'Big glossy green acid bubbles that float, bounce & pop!',
        },
        {
          id: 'cr_t2_sawboom',
          tier: 2,
          slot: 2,
          name: 'Buzzsaw Boomerang',
          shortLabel: 'Buzzsaw',
          behavior: 'boomerang_hammer',
          gunStyle: 'saw_launcher',
          damage: 36,
          speed: 900,
          gravity: 0,
          radius: 22,
          splashRadius: 60,
          energyCost: 22,
          cooldownSec: 0.88,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 450,
          color: '#f8fafc',
          glowColor: '#ef4444',
          ttlSec: 1.9,
          description: 'Throws a toothed metal sawblade that curves back to hand.',
        },
      ],
      3: [
        {
          id: 'cr_t3_megawheel',
          tier: 3,
          slot: 1,
          name: 'Hyper Sawblade',
          shortLabel: 'Hyper Saw',
          behavior: 'boomerang_hammer',
          gunStyle: 'saw_launcher',
          damage: 45,
          speed: 1020,
          gravity: 0,
          radius: 26,
          splashRadius: 96,
          energyCost: 26,
          cooldownSec: 0.86,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 2.8,
          bounces: 0,
          knockback: 540,
          color: '#5eead4',
          glowColor: '#facc15',
          ttlSec: 2.1,
          description: 'Giant homing toothed blade with massive impact blast.',
        },
        {
          id: 'cr_t3_skyboom',
          tier: 3,
          slot: 2,
          name: 'Orbital Blast Strike',
          shortLabel: 'Orbital Strike',
          behavior: 'sky_lightning',
          gunStyle: 'rocket_launcher',
          damage: 54,
          speed: 1800,
          gravity: 0,
          radius: 28,
          splashRadius: 126,
          energyCost: 38,
          cooldownSec: 1.25,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 500,
          color: '#fef08a',
          glowColor: '#38bdf8',
          ttlSec: 0.8,
          description: 'Drops a towering energy pillar directly onto cursor!',
        },
      ],
    },
  },
  cap: {
    id: 'cap',
    name: 'NOVA',
    codename: 'Star Warrior',
    primaryColor: '#2563eb',
    secondaryColor: '#ef4444',
    accentColor: '#22d3ee',
    glowColor: '#facc15',
    skinColor: '#f7cca3',
    headStyle: 'star_warrior',
    maxHp: 245,
    maxEnergy: 125,
    energyRegenPerSec: 20,
    moveSpeed: 425,
    jumpVelocity: -690,
    canFly: false,
    canGlide: false,
    canShieldGuard: true,
    extraJumps: 1,
    flightEnergyPerSec: 0,
    specialName: 'Bubble Reflect',
    specialCooldownSec: 4.8,
    specialEnergyCost: 22,
    movementTrait: 'Hold S for Cyan Energy Shield Bubble (62% DR)',
    weapons: {
      1: [
        {
          id: 'nv_t1_smg',
          tier: 1,
          slot: 1,
          name: 'Starlight SMG',
          shortLabel: 'Star SMG',
          behavior: 'bullet',
          gunStyle: 'mint_blaster',
          damage: 15,
          speed: 1120,
          gravity: 0,
          radius: 8,
          splashRadius: 0,
          energyCost: 9,
          cooldownSec: 0.25,
          burstCount: 1,
          spreadRad: 0.03,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 180,
          color: '#facc15',
          glowColor: '#22d3ee',
          ttlSec: 1.5,
          description: 'Fast golden tracers with spiky comic star flash.',
        },
        {
          id: 'nv_t1_pulse',
          tier: 1,
          slot: 2,
          name: 'Bubble Pulse',
          shortLabel: 'Pulse',
          behavior: 'melee_wave',
          gunStyle: 'plasma_cannon',
          damage: 23,
          speed: 820,
          gravity: 0,
          radius: 20,
          splashRadius: 56,
          energyCost: 14,
          cooldownSec: 0.52,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 420,
          color: '#22d3ee',
          glowColor: '#ffffff',
          ttlSec: 0.45,
          description: 'Glowing cyan shockwave that pushes rivals back.',
        },
      ],
      2: [
        {
          id: 'nv_t2_saw',
          tier: 2,
          slot: 1,
          name: 'Cyber Sawblade',
          shortLabel: 'Cyber Saw',
          behavior: 'ricochet_shield',
          gunStyle: 'saw_launcher',
          damage: 30,
          speed: 1020,
          gravity: 0,
          radius: 22,
          splashRadius: 0,
          energyCost: 17,
          cooldownSec: 0.58,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 3,
          knockback: 360,
          color: '#5eead4',
          glowColor: '#22d3ee',
          ttlSec: 2.3,
          description: 'Bouncing teal buzzsaw with bright cyan ribbon trails.',
        },
        {
          id: 'nv_t2_bomb',
          tier: 2,
          slot: 2,
          name: 'Comic Cluster Bomb',
          shortLabel: 'Cluster Bomb',
          behavior: 'rocket',
          gunStyle: 'rocket_launcher',
          damage: 36,
          speed: 780,
          gravity: 480,
          radius: 13,
          splashRadius: 108,
          energyCost: 24,
          cooldownSec: 0.85,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 1,
          knockback: 420,
          color: '#fb923c',
          glowColor: '#fef08a',
          ttlSec: 2.1,
          description: 'Bouncing bomb that erupts in a giant yellow starburst!',
        },
      ],
      3: [
        {
          id: 'nv_t3_hypersaw',
          tier: 3,
          slot: 1,
          name: 'Quad-Bounce Saw',
          shortLabel: 'Quad Saw',
          behavior: 'ricochet_shield',
          gunStyle: 'saw_launcher',
          damage: 38,
          speed: 1120,
          gravity: 0,
          radius: 24,
          splashRadius: 72,
          energyCost: 21,
          cooldownSec: 0.62,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 2.5,
          bounces: 4,
          knockback: 470,
          color: '#22d3ee',
          glowColor: '#fef08a',
          ttlSec: 2.4,
          description: 'Electrified homing sawblade with explosive bounces.',
        },
        {
          id: 'nv_t3_beam',
          tier: 3,
          slot: 2,
          name: 'Starlight Hyper Beam',
          shortLabel: 'Hyper Beam',
          behavior: 'unibeam',
          gunStyle: 'plasma_cannon',
          damage: 46,
          speed: 1350,
          gravity: 0,
          radius: 24,
          splashRadius: 100,
          energyCost: 34,
          cooldownSec: 1.05,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 540,
          color: '#22d3ee',
          glowColor: '#ffffff',
          ttlSec: 1.0,
          description: 'Full-length glowing cyan energy beam blast.',
        },
      ],
    },
  },
  hawkeye: {
    id: 'hawkeye',
    name: 'NEON',
    codename: 'Punk Blaster',
    primaryColor: '#f43f5e',
    secondaryColor: '#a3e635',
    accentColor: '#22d3ee',
    glowColor: '#fde047',
    skinColor: '#fbd0a8',
    headStyle: 'neon_punk',
    maxHp: 215,
    maxEnergy: 130,
    energyRegenPerSec: 22,
    moveSpeed: 445,
    jumpVelocity: -710,
    canFly: false,
    canGlide: false,
    canShieldGuard: false,
    extraJumps: 2,
    flightEnergyPerSec: 0,
    specialName: 'Flip Barrage',
    specialCooldownSec: 4.4,
    specialEnergyCost: 22,
    movementTrait: 'Triple Jump & Fastest Arena Sprint',
    weapons: {
      1: [
        {
          id: 'nn_t1_mint',
          tier: 1,
          slot: 1,
          name: 'Mint Pop Blaster',
          shortLabel: 'Mint Blaster',
          behavior: 'bullet',
          gunStyle: 'mint_blaster',
          damage: 15,
          speed: 1120,
          gravity: 0,
          radius: 9,
          splashRadius: 0,
          energyCost: 8,
          cooldownSec: 0.24,
          burstCount: 1,
          spreadRad: 0.02,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 185,
          color: '#5eead4',
          glowColor: '#fde047',
          ttlSec: 1.6,
          description: 'Teal-yellow sci-fi gun firing punchy neon bolts.',
        },
        {
          id: 'nn_t1_bubble',
          tier: 1,
          slot: 2,
          name: 'Lime Bubble Orb',
          shortLabel: 'Lime Bubble',
          behavior: 'toxic_bubble',
          gunStyle: 'bubble_gun',
          damage: 19,
          speed: 680,
          gravity: -10,
          radius: 20,
          splashRadius: 56,
          energyCost: 13,
          cooldownSec: 0.45,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0.9,
          bounces: 2,
          knockback: 260,
          color: '#a3e635',
          glowColor: '#d9f99d',
          ttlSec: 2.2,
          description: 'Bouncy glowing lime orb that bursts on contact.',
        },
      ],
      2: [
        {
          id: 'nn_t2_fan',
          tier: 2,
          slot: 1,
          name: 'Triple Blaster Fan',
          shortLabel: 'Triple Fan',
          behavior: 'bullet',
          gunStyle: 'smg',
          damage: 13,
          speed: 1160,
          gravity: 0,
          radius: 8,
          splashRadius: 0,
          energyCost: 16,
          cooldownSec: 0.42,
          burstCount: 3,
          spreadRad: 0.22,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 160,
          color: '#f43f5e',
          glowColor: '#fde047',
          ttlSec: 1.7,
          description: '3-bolt neon fan spread with bright yellow star flash.',
        },
        {
          id: 'nn_t2_rocket',
          tier: 2,
          slot: 2,
          name: 'Candy Rocket',
          shortLabel: 'Candy Rocket',
          behavior: 'rocket',
          gunStyle: 'rocket_launcher',
          damage: 36,
          speed: 960,
          gravity: 50,
          radius: 13,
          splashRadius: 108,
          energyCost: 24,
          cooldownSec: 0.82,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 440,
          color: '#facc15',
          glowColor: '#f472b6',
          ttlSec: 2.0,
          description: 'Speedy teal-yellow missile with bubbly smoke trail.',
        },
      ],
      3: [
        {
          id: 'nn_t3_seekers',
          tier: 3,
          slot: 1,
          name: 'Seeker Rocket Trio',
          shortLabel: 'Seekers',
          behavior: 'homing_missile',
          gunStyle: 'rocket_launcher',
          damage: 18,
          speed: 860,
          gravity: 0,
          radius: 11,
          splashRadius: 68,
          energyCost: 24,
          cooldownSec: 0.76,
          burstCount: 3,
          spreadRad: 0.28,
          homingTurnRate: 5.4,
          bounces: 0,
          knockback: 230,
          color: '#facc15',
          glowColor: '#22d3ee',
          ttlSec: 2.4,
          description: '3 auto-tracking chunky missiles that chase down rivals.',
        },
        {
          id: 'nn_t3_rail',
          tier: 3,
          slot: 2,
          name: 'Laser Pop Rail',
          shortLabel: 'Laser Rail',
          behavior: 'unibeam',
          gunStyle: 'plasma_cannon',
          damage: 48,
          speed: 1620,
          gravity: 0,
          radius: 22,
          splashRadius: 94,
          energyCost: 34,
          cooldownSec: 1.08,
          burstCount: 1,
          spreadRad: 0,
          homingTurnRate: 0,
          bounces: 0,
          knockback: 510,
          color: '#fde047',
          glowColor: '#f43f5e',
          ttlSec: 1.0,
          description: 'Ultra-bright blazing laser blast across the whole arena.',
        },
      ],
    },
  },
};

export const AVENGER_HERO_ORDER: AvengerHeroId[] = ['ironman', 'thor', 'cap', 'hawkeye'];

export function isAvengerHeroId(val: unknown): val is AvengerHeroId {
  return typeof val === 'string' && val in AVENGER_HEROES;
}

export function tierForRound(roundNumber: number): WeaponTier {
  if (roundNumber <= 1) return 1;
  if (roundNumber === 2) return 2;
  return 3;
}
