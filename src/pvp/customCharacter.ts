import type { AvengerHeroId } from './avengersConfig';

export type ReadymadeHeroId = 'trident' | 'ember' | 'crimson' | 'jester' | 'ratmech';

export const READYMADE_HERO_ORDER: ReadymadeHeroId[] = [
  'trident',
  'ember',
  'crimson',
  'jester',
  'ratmech',
];

export type CustomGender = 'boy' | 'girl';

export type CustomHairStyle =
  | 'spiky'
  | 'fade'
  | 'swept'
  | 'dreads'
  | 'ponytail'
  | 'bob'
  | 'twin_buns'
  | 'long_wavy';

export type CustomShirtStyle =
  | 'tee'
  | 'hoodie'
  | 'jacket'
  | 'armor_vest'
  | 'jersey'
  | 'crop_top';

export type CustomPantStyle =
  | 'jeans'
  | 'cargo'
  | 'joggers'
  | 'shorts'
  | 'tactical'
  | 'skirt_leggings';

export type CustomShoeStyle = 'sneakers' | 'boots' | 'high_tops' | 'cyber_kicks';

export interface CustomCharacterConfig {
  gender: CustomGender;
  skinTone: string;
  hairStyle: CustomHairStyle;
  hairColor: string;
  shirtStyle: CustomShirtStyle;
  shirtColor: string;
  pantStyle: CustomPantStyle;
  pantColor: string;
  shoeStyle: CustomShoeStyle;
  shoeColor: string;
}

export interface FighterStatLevels {
  health: number; // 0..10
  stamina: number; // 0..10
  armor: number; // 0..10
}

export type PvpRosterMode = 'custom' | 'readymade';

export interface PvpRosterProgress {
  activeMode: PvpRosterMode;
  selectedReadymadeHero: ReadymadeHeroId;
  unlockedReadymadeHeroes: ReadymadeHeroId[];
  customLook: CustomCharacterConfig;
  customLevels: FighterStatLevels;
}

export const CUSTOM_UPGRADE_MAX_LEVEL = 10;

export interface SwatchOption {
  id: string;
  label: string;
  hex: string;
}

export interface StyleOption<T extends string> {
  id: T;
  label: string;
  genderHint?: CustomGender;
}

export const SKIN_TONE_OPTIONS: SwatchOption[] = [
  { id: 'porcelain', label: 'Fair', hex: '#fde0c4' },
  { id: 'peach', label: 'Light', hex: '#f4c29f' },
  { id: 'wheat', label: 'Warm', hex: '#e2a878' },
  { id: 'amber', label: 'Tan', hex: '#c68642' },
  { id: 'bronze', label: 'Brown', hex: '#8d5524' },
  { id: 'obsidian', label: 'Deep', hex: '#59331a' },
];

export const HAIR_STYLE_OPTIONS: StyleOption<CustomHairStyle>[] = [
  { id: 'spiky', label: 'Spiky', genderHint: 'boy' },
  { id: 'fade', label: 'Fade', genderHint: 'boy' },
  { id: 'swept', label: 'Swept', genderHint: 'boy' },
  { id: 'dreads', label: 'Dreads', genderHint: 'boy' },
  { id: 'ponytail', label: 'Ponytail', genderHint: 'girl' },
  { id: 'bob', label: 'Bob Cut', genderHint: 'girl' },
  { id: 'twin_buns', label: 'Twin Buns', genderHint: 'girl' },
  { id: 'long_wavy', label: 'Long Wavy', genderHint: 'girl' },
];

export const HAIR_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'jet', label: 'Black', hex: '#1e1b18' },
  { id: 'espresso', label: 'Brown', hex: '#4b2e1e' },
  { id: 'auburn', label: 'Auburn', hex: '#8b3a2b' },
  { id: 'blonde', label: 'Blonde', hex: '#eab308' },
  { id: 'silver', label: 'Silver', hex: '#cbd5e1' },
  { id: 'crimson', label: 'Red', hex: '#dc2626' },
  { id: 'cobalt', label: 'Blue', hex: '#2563eb' },
  { id: 'emerald', label: 'Green', hex: '#16a34a' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
  { id: 'rose', label: 'Pink', hex: '#ec4899' },
];

export const SHIRT_STYLE_OPTIONS: StyleOption<CustomShirtStyle>[] = [
  { id: 'tee', label: 'T-Shirt' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'jacket', label: 'Jacket' },
  { id: 'armor_vest', label: 'Armor Vest' },
  { id: 'jersey', label: 'Jersey' },
  { id: 'crop_top', label: 'Crop Top' },
];

export const OUTFIT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'royal', label: 'Blue', hex: '#2563eb' },
  { id: 'crimson', label: 'Red', hex: '#e11d48' },
  { id: 'amber', label: 'Gold', hex: '#f59e0b' },
  { id: 'lime', label: 'Lime', hex: '#22c55e' },
  { id: 'purple', label: 'Purple', hex: '#9333ea' },
  { id: 'pink', label: 'Pink', hex: '#ec4899' },
  { id: 'orange', label: 'Orange', hex: '#f97316' },
  { id: 'slate', label: 'Dark', hex: '#334155' },
  { id: 'white', label: 'White', hex: '#e2e8f0' },
];

export const PANT_STYLE_OPTIONS: StyleOption<CustomPantStyle>[] = [
  { id: 'jeans', label: 'Jeans' },
  { id: 'cargo', label: 'Cargo' },
  { id: 'joggers', label: 'Joggers' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'tactical', label: 'Tactical' },
  { id: 'skirt_leggings', label: 'Skirt' },
];

export const PANT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'indigo', label: 'Denim', hex: '#1e3a8a' },
  { id: 'charcoal', label: 'Black', hex: '#1e293b' },
  { id: 'olive', label: 'Olive', hex: '#3f6212' },
  { id: 'khaki', label: 'Khaki', hex: '#a16207' },
  { id: 'crimson', label: 'Red', hex: '#991b1b' },
  { id: 'slate', label: 'Grey', hex: '#475569' },
  { id: 'teal', label: 'Teal', hex: '#0f766e' },
  { id: 'plum', label: 'Plum', hex: '#6b21a8' },
  { id: 'cream', label: 'Sand', hex: '#d6cbb5' },
];

export const SHOE_STYLE_OPTIONS: StyleOption<CustomShoeStyle>[] = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'boots', label: 'Boots' },
  { id: 'high_tops', label: 'High-Tops' },
  { id: 'cyber_kicks', label: 'Cyber Kicks' },
];

export const SHOE_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'white', label: 'White', hex: '#f1f5f9' },
  { id: 'black', label: 'Black', hex: '#0f172a' },
  { id: 'red', label: 'Red', hex: '#dc2626' },
  { id: 'cyan', label: 'Cyan', hex: '#0891b2' },
  { id: 'gold', label: 'Gold', hex: '#eab308' },
  { id: 'lime', label: 'Lime', hex: '#16a34a' },
  { id: 'orange', label: 'Orange', hex: '#ea580c' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
];

export interface ReadymadeHeroShopInfo {
  id: ReadymadeHeroId;
  priceSkulls: number;
  presetLevels: FighterStatLevels;
  roleTag: string;
}

export const READYMADE_HERO_SHOP: Record<ReadymadeHeroId, ReadymadeHeroShopInfo> = {
  crimson: {
    id: 'crimson',
    priceSkulls: 350,
    presetLevels: { health: 4, stamina: 4, armor: 3 },
    roleTag: 'BALANCED ASSAULT',
  },
  jester: {
    id: 'jester',
    priceSkulls: 450,
    presetLevels: { health: 2, stamina: 6, armor: 2 },
    roleTag: 'AGILITY TRICKSTER',
  },
  ember: {
    id: 'ember',
    priceSkulls: 550,
    presetLevels: { health: 3, stamina: 5, armor: 4 },
    roleTag: 'SKY STRIKER',
  },
  ratmech: {
    id: 'ratmech',
    priceSkulls: 650,
    presetLevels: { health: 5, stamina: 4, armor: 4 },
    roleTag: 'HEAVY MECH',
  },
  trident: {
    id: 'trident',
    priceSkulls: 800,
    presetLevels: { health: 6, stamina: 4, armor: 5 },
    roleTag: 'APEX TANK',
  },
};

export const DEFAULT_CUSTOM_LOOK_BOY: CustomCharacterConfig = {
  gender: 'boy',
  skinTone: '#e2a878',
  hairStyle: 'spiky',
  hairColor: '#1e1b18',
  shirtStyle: 'hoodie',
  shirtColor: '#06b6d4',
  pantStyle: 'joggers',
  pantColor: '#1e293b',
  shoeStyle: 'sneakers',
  shoeColor: '#f1f5f9',
};

export const DEFAULT_CUSTOM_LOOK_GIRL: CustomCharacterConfig = {
  gender: 'girl',
  skinTone: '#f4c29f',
  hairStyle: 'ponytail',
  hairColor: '#4b2e1e',
  shirtStyle: 'jacket',
  shirtColor: '#ec4899',
  pantStyle: 'skirt_leggings',
  pantColor: '#1e293b',
  shoeStyle: 'high_tops',
  shoeColor: '#f1f5f9',
};

export const DEFAULT_CUSTOM_LEVELS: FighterStatLevels = {
  health: 0,
  stamina: 0,
  armor: 0,
};

export const DEFAULT_PVP_ROSTER: PvpRosterProgress = {
  activeMode: 'custom',
  selectedReadymadeHero: 'crimson',
  unlockedReadymadeHeroes: [],
  customLook: { ...DEFAULT_CUSTOM_LOOK_BOY },
  customLevels: { ...DEFAULT_CUSTOM_LEVELS },
};

const VALID_HAIR_SET = new Set<string>(HAIR_STYLE_OPTIONS.map((o) => o.id));
const VALID_SHIRT_SET = new Set<string>(SHIRT_STYLE_OPTIONS.map((o) => o.id));
const VALID_PANT_SET = new Set<string>(PANT_STYLE_OPTIONS.map((o) => o.id));
const VALID_SHOE_SET = new Set<string>(SHOE_STYLE_OPTIONS.map((o) => o.id));
const VALID_READYMADE_SET = new Set<string>(READYMADE_HERO_ORDER);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function clampInt(raw: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanHex(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && HEX_COLOR_RE.test(raw.trim())) {
    return raw.trim().toLowerCase();
  }
  return fallback;
}

export function isReadymadeHeroId(val: unknown): val is ReadymadeHeroId {
  return typeof val === 'string' && VALID_READYMADE_SET.has(val);
}

export function sanitizeCustomLook(raw: unknown): CustomCharacterConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const gender: CustomGender = obj.gender === 'girl' ? 'girl' : 'boy';
  const def = gender === 'girl' ? DEFAULT_CUSTOM_LOOK_GIRL : DEFAULT_CUSTOM_LOOK_BOY;
  const hairStyle =
    typeof obj.hairStyle === 'string' && VALID_HAIR_SET.has(obj.hairStyle)
      ? (obj.hairStyle as CustomHairStyle)
      : def.hairStyle;
  const shirtStyle =
    typeof obj.shirtStyle === 'string' && VALID_SHIRT_SET.has(obj.shirtStyle)
      ? (obj.shirtStyle as CustomShirtStyle)
      : def.shirtStyle;
  const pantStyle =
    typeof obj.pantStyle === 'string' && VALID_PANT_SET.has(obj.pantStyle)
      ? (obj.pantStyle as CustomPantStyle)
      : def.pantStyle;
  const shoeStyle =
    typeof obj.shoeStyle === 'string' && VALID_SHOE_SET.has(obj.shoeStyle)
      ? (obj.shoeStyle as CustomShoeStyle)
      : def.shoeStyle;
  return {
    gender,
    skinTone: cleanHex(obj.skinTone, def.skinTone),
    hairStyle,
    hairColor: cleanHex(obj.hairColor, def.hairColor),
    shirtStyle,
    shirtColor: cleanHex(obj.shirtColor, def.shirtColor),
    pantStyle,
    pantColor: cleanHex(obj.pantColor, def.pantColor),
    shoeStyle,
    shoeColor: cleanHex(obj.shoeColor, def.shoeColor),
  };
}

export function sanitizeStatLevels(raw: unknown): FighterStatLevels {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    health: clampInt(obj.health, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0),
    stamina: clampInt(obj.stamina, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0),
    armor: clampInt(obj.armor, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0),
  };
}

export function sanitizePvpRoster(raw: unknown): PvpRosterProgress {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const unlockedSet = new Set<ReadymadeHeroId>();
  if (Array.isArray(obj.unlockedReadymadeHeroes)) {
    for (const item of obj.unlockedReadymadeHeroes) {
      if (isReadymadeHeroId(item)) unlockedSet.add(item);
      if (unlockedSet.size >= READYMADE_HERO_ORDER.length) break;
    }
  }
  const unlockedReadymadeHeroes = Array.from(unlockedSet);
  const rawSel = obj.selectedReadymadeHero;
  const selectedReadymadeHero: ReadymadeHeroId = isReadymadeHeroId(rawSel) ? rawSel : 'crimson';
  let activeMode: PvpRosterMode = obj.activeMode === 'readymade' ? 'readymade' : 'custom';
  if (activeMode === 'readymade' && !unlockedSet.has(selectedReadymadeHero)) {
    activeMode = 'custom';
  }
  return {
    activeMode,
    selectedReadymadeHero,
    unlockedReadymadeHeroes,
    customLook: sanitizeCustomLook(obj.customLook),
    customLevels: sanitizeStatLevels(obj.customLevels),
  };
}

export function getCustomUpgradeCost(stat: keyof FighterStatLevels, currentLevel: number): number {
  const lvl = Math.max(0, Math.floor(currentLevel));
  if (lvl >= CUSTOM_UPGRADE_MAX_LEVEL) return 0;
  const base = stat === 'armor' ? 50 : stat === 'stamina' ? 45 : 40;
  return base + lvl * 35 + Math.floor(lvl * lvl * 4);
}

export function computeMaxHp(baseHp: number, healthLevel: number): number {
  const lvl = clampInt(healthLevel, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0);
  return Math.round(baseHp + lvl * 28);
}

export function computeMaxEnergy(baseEnergy: number, staminaLevel: number): number {
  const lvl = clampInt(staminaLevel, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0);
  return Math.round(baseEnergy + lvl * 10);
}

export function computeEnergyRegen(baseRegen: number, staminaLevel: number): number {
  const lvl = clampInt(staminaLevel, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0);
  return Number((baseRegen * (1 + lvl * 0.05)).toFixed(1));
}

export function computeArmorReduction(armorLevel: number): number {
  const lvl = clampInt(armorLevel, 0, CUSTOM_UPGRADE_MAX_LEVEL, 0);
  return Math.min(0.4, lvl * 0.04);
}

export function getArmorPercent(armorLevel: number): number {
  return Math.round(computeArmorReduction(armorLevel) * 100);
}

export function getEffectiveStatLevels(
  heroId: AvengerHeroId,
  customLevels?: FighterStatLevels
): FighterStatLevels {
  if (heroId === 'custom') {
    return sanitizeStatLevels(customLevels);
  }
  const preset = READYMADE_HERO_SHOP[heroId];
  return preset ? { ...preset.presetLevels } : { health: 0, stamina: 0, armor: 0 };
}

export function darkenHex(hex: string, factor = 0.72): string {
  const clean = cleanHex(hex, '#334155');
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function lightenHex(hex: string, amount = 0.25): string {
  const clean = cleanHex(hex, '#94a3b8');
  const r0 = parseInt(clean.slice(1, 3), 16);
  const g0 = parseInt(clean.slice(3, 5), 16);
  const b0 = parseInt(clean.slice(5, 7), 16);
  const r = Math.max(0, Math.min(255, Math.round(r0 + (255 - r0) * amount)));
  const g = Math.max(0, Math.min(255, Math.round(g0 + (255 - g0) * amount)));
  const b = Math.max(0, Math.min(255, Math.round(b0 + (255 - b0) * amount)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function getActiveHeroFromRoster(roster: PvpRosterProgress): AvengerHeroId {
  if (
    roster.activeMode === 'readymade' &&
    roster.unlockedReadymadeHeroes.includes(roster.selectedReadymadeHero)
  ) {
    return roster.selectedReadymadeHero;
  }
  return 'custom';
}
