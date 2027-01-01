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
  // Boy exclusive (reference sheets + beard combos + extras)
  | 'spiky'
  | 'quiff_fade'
  | 'faux_hawk'
  | 'curtain_flow'
  | 'shaggy_bangs'
  | 'curly_mop'
  | 'buzz_fade'
  | 'side_sweep'
  | 'bowl_cut'
  | 'wolf_cut'
  | 'top_knot'
  | 'quiff_beard'
  | 'manbun_beard'
  | 'pomp_stache'
  | 'fade_stache'
  | 'wavy_beard'
  | 'sweep_goatee'
  | 'cyber_mohawk'
  | 'flame_spikes'
  | 'dreads'
  // Girl exclusive (reference sheets + extras)
  | 'bow_bob'
  | 'twin_buns'
  | 'side_braid'
  | 'curly_updo'
  | 'flick_bob'
  | 'pixie_sweep'
  | 'side_pony'
  | 'blunt_bob'
  | 'curly_bob'
  | 'side_locks'
  | 'pinned_bun'
  | 'bun_ponytail'
  | 'long_wavy'
  | 'twin_tails'
  | 'twin_braids'
  | 'high_pony'
  | 'star_drills'
  | 'royal_crown';

export type CustomShirtStyle =
  // Boy exclusive
  | 'tech_hoodie'
  | 'moto_jacket'
  | 'ronin_haori'
  | 'armor_vest'
  | 'varsity_jersey'
  | 'street_bomber'
  // Girl exclusive (dresses + stylish tops)
  | 'star_dress'
  | 'crimson_gown'
  | 'sun_dress'
  | 'crop_bomber'
  | 'valkyrie_suit'
  | 'kunoichi_top'
  | 'idol_jacket'
  | 'varsity_crop';

export type CustomPantStyle =
  // Boy exclusive
  | 'cargo_joggers'
  | 'tactical_pants'
  | 'shin_guards'
  | 'ripped_jeans'
  | 'combat_shorts'
  | 'track_pants'
  // Girl exclusive
  | 'pleated_skirt'
  | 'ruffle_skirt'
  | 'royal_skirt'
  | 'combat_leggings'
  | 'cargo_shorts'
  | 'tennis_skirt';

export type CustomShoeStyle =
  // Boy exclusive
  | 'cyber_high'
  | 'combat_boots'
  | 'armored_kicks'
  | 'street_sneakers'
  // Girl exclusive
  | 'platform_boots'
  | 'valkyrie_boots'
  | 'ribbon_heels'
  | 'hightop_kicks';

export type SignatureOutfitId =
  // Boy
  | 'shadow_tech'
  | 'inferno_moto'
  | 'ronin_strike'
  | 'apex_striker'
  | 'titan_guard'
  | 'street_king'
  // Girl
  | 'sakura_blade'
  | 'starlight_gown'
  | 'valkyrie_nova'
  | 'crimson_queen'
  | 'sunburst_dress'
  | 'neon_kunoichi';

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
  gender: CustomGender;
  tag?: string;
}

export interface SignatureOutfitDef {
  id: SignatureOutfitId;
  name: string;
  styleNote: string;
  gender: CustomGender;
  accentHex: string;
  backdropHex: string;
  stripeHex: string;
  hairStyle: CustomHairStyle;
  hairColor: string;
  shirtStyle: CustomShirtStyle;
  shirtColor: string;
  pantStyle: CustomPantStyle;
  pantColor: string;
  shoeStyle: CustomShoeStyle;
  shoeColor: string;
}

export const SIGNATURE_OUTFITS: SignatureOutfitDef[] = [
  // Boy-exclusive Ragdoll Hero Outfits (6 sets)
  {
    id: 'shadow_tech',
    name: 'Shadow Tech',
    styleNote: 'Cyber Hoodie · Knee Pads',
    gender: 'boy',
    accentHex: '#06b6d4',
    backdropHex: '#0c2340',
    stripeHex: '#0e7490',
    hairStyle: 'spiky',
    hairColor: '#1e293b',
    shirtStyle: 'tech_hoodie',
    shirtColor: '#06b6d4',
    pantStyle: 'cargo_joggers',
    pantColor: '#1e293b',
    shoeStyle: 'cyber_high',
    shoeColor: '#f1f5f9',
  },
  {
    id: 'inferno_moto',
    name: 'Inferno Moto',
    styleNote: 'Armored Racer · Steel Boots',
    gender: 'boy',
    accentHex: '#f43f5e',
    backdropHex: '#2f1019',
    stripeHex: '#be123c',
    hairStyle: 'quiff_beard',
    hairColor: '#5c2d16',
    shirtStyle: 'moto_jacket',
    shirtColor: '#dc2626',
    pantStyle: 'tactical_pants',
    pantColor: '#18181b',
    shoeStyle: 'combat_boots',
    shoeColor: '#1e293b',
  },
  {
    id: 'ronin_strike',
    name: 'Ronin Strike',
    styleNote: 'Samurai Haori · Gold Greaves',
    gender: 'boy',
    accentHex: '#facc15',
    backdropHex: '#131d47',
    stripeHex: '#1d4ed8',
    hairStyle: 'manbun_beard',
    hairColor: '#1e293b',
    shirtStyle: 'ronin_haori',
    shirtColor: '#1e3a8a',
    pantStyle: 'shin_guards',
    pantColor: '#1e293b',
    shoeStyle: 'armored_kicks',
    shoeColor: '#eab308',
  },
  {
    id: 'apex_striker',
    name: 'Apex Striker',
    styleNote: 'Pro Jersey · Track Stripes',
    gender: 'boy',
    accentHex: '#10b981',
    backdropHex: '#0a2b25',
    stripeHex: '#059669',
    hairStyle: 'curtain_flow',
    hairColor: '#0f172a',
    shirtStyle: 'varsity_jersey',
    shirtColor: '#10b981',
    pantStyle: 'track_pants',
    pantColor: '#1e293b',
    shoeStyle: 'street_sneakers',
    shoeColor: '#f8fafc',
  },
  {
    id: 'titan_guard',
    name: 'Titan Guard',
    styleNote: 'Reactor Vest · Battle Cape',
    gender: 'boy',
    accentHex: '#f59e0b',
    backdropHex: '#251c0d',
    stripeHex: '#b45309',
    hairStyle: 'pomp_stache',
    hairColor: '#4b2e1e',
    shirtStyle: 'armor_vest',
    shirtColor: '#f59e0b',
    pantStyle: 'combat_shorts',
    pantColor: '#334155',
    shoeStyle: 'combat_boots',
    shoeColor: '#92400e',
  },
  {
    id: 'street_king',
    name: 'Street King',
    styleNote: 'Varsity Bomber · Gold Chain',
    gender: 'boy',
    accentHex: '#a855f7',
    backdropHex: '#231138',
    stripeHex: '#7e22ce',
    hairStyle: 'flame_spikes',
    hairColor: '#eab308',
    shirtStyle: 'street_bomber',
    shirtColor: '#7c3aed',
    pantStyle: 'ripped_jeans',
    pantColor: '#1e3a8a',
    shoeStyle: 'cyber_high',
    shoeColor: '#facc15',
  },

  // Girl-exclusive Ragdoll Hero Outfits & Dresses (6 sets)
  {
    id: 'sakura_blade',
    name: 'Sakura Idol',
    styleNote: 'Bow Bomber · Pleated Skirt',
    gender: 'girl',
    accentHex: '#ec4899',
    backdropHex: '#33112d',
    stripeHex: '#db2777',
    hairStyle: 'bow_bob',
    hairColor: '#271a18',
    shirtStyle: 'crop_bomber',
    shirtColor: '#ec4899',
    pantStyle: 'pleated_skirt',
    pantColor: '#1e293b',
    shoeStyle: 'platform_boots',
    shoeColor: '#f8fafc',
  },
  {
    id: 'starlight_gown',
    name: 'Starlight Gown',
    styleNote: 'Scale Dress · Ribbon Heels',
    gender: 'girl',
    accentHex: '#38bdf8',
    backdropHex: '#0b2545',
    stripeHex: '#0284c7',
    hairStyle: 'side_braid',
    hairColor: '#fde047',
    shirtStyle: 'star_dress',
    shirtColor: '#0ea5e9',
    pantStyle: 'royal_skirt',
    pantColor: '#0284c7',
    shoeStyle: 'ribbon_heels',
    shoeColor: '#fde047',
  },
  {
    id: 'valkyrie_nova',
    name: 'Valkyrie Nova',
    styleNote: 'Wing Armor · Knee Boots',
    gender: 'girl',
    accentHex: '#a78bfa',
    backdropHex: '#1f1142',
    stripeHex: '#7c3aed',
    hairStyle: 'curly_updo',
    hairColor: '#60a5fa',
    shirtStyle: 'valkyrie_suit',
    shirtColor: '#7c3aed',
    pantStyle: 'ruffle_skirt',
    pantColor: '#5b21b6',
    shoeStyle: 'valkyrie_boots',
    shoeColor: '#f8fafc',
  },
  {
    id: 'crimson_queen',
    name: 'Crimson Queen',
    styleNote: 'Royal Gown · Lace Boots',
    gender: 'girl',
    accentHex: '#f43f5e',
    backdropHex: '#360d1c',
    stripeHex: '#e11d48',
    hairStyle: 'star_drills',
    hairColor: '#881337',
    shirtStyle: 'crimson_gown',
    shirtColor: '#e11d48',
    pantStyle: 'royal_skirt',
    pantColor: '#881337',
    shoeStyle: 'platform_boots',
    shoeColor: '#0f172a',
  },
  {
    id: 'sunburst_dress',
    name: 'Sunburst Dress',
    styleNote: 'Flared Sundress · High-Tops',
    gender: 'girl',
    accentHex: '#fb923c',
    backdropHex: '#36190c',
    stripeHex: '#ea580c',
    hairStyle: 'side_locks',
    hairColor: '#e9d5ff',
    shirtStyle: 'sun_dress',
    shirtColor: '#f97316',
    pantStyle: 'tennis_skirt',
    pantColor: '#facc15',
    shoeStyle: 'hightop_kicks',
    shoeColor: '#f8fafc',
  },
  {
    id: 'neon_kunoichi',
    name: 'Neon Kunoichi',
    styleNote: 'Kimono Top · Battle Leggings',
    gender: 'girl',
    accentHex: '#2dd4bf',
    backdropHex: '#0a2a2e',
    stripeHex: '#0d9488',
    hairStyle: 'bun_ponytail',
    hairColor: '#4b2e1e',
    shirtStyle: 'kunoichi_top',
    shirtColor: '#14b8a6',
    pantStyle: 'combat_leggings',
    pantColor: '#1e293b',
    shoeStyle: 'valkyrie_boots',
    shoeColor: '#2dd4bf',
  },
];

export const SKIN_TONE_OPTIONS: SwatchOption[] = [
  { id: 'porcelain', label: 'Fair', hex: '#fde0c4' },
  { id: 'peach', label: 'Light', hex: '#f4c29f' },
  { id: 'wheat', label: 'Warm', hex: '#e2a878' },
  { id: 'amber', label: 'Tan', hex: '#c68642' },
  { id: 'bronze', label: 'Brown', hex: '#8d5524' },
  { id: 'obsidian', label: 'Deep', hex: '#59331a' },
];

export const HAIR_STYLE_OPTIONS: StyleOption<CustomHairStyle>[] = [
  // Boy — Clean Haircuts + Beard/Stache Combos + Extras
  { id: 'spiky', label: 'Spiky Crop', gender: 'boy' },
  { id: 'quiff_fade', label: 'Quiff Fade', gender: 'boy' },
  { id: 'faux_hawk', label: 'Faux Hawk', gender: 'boy' },
  { id: 'curtain_flow', label: 'Middle Part', gender: 'boy' },
  { id: 'shaggy_bangs', label: 'Shaggy Bangs', gender: 'boy' },
  { id: 'curly_mop', label: 'Curly Mop', gender: 'boy' },
  { id: 'buzz_fade', label: 'Crew Buzz', gender: 'boy' },
  { id: 'side_sweep', label: 'Side Sweep', gender: 'boy' },
  { id: 'bowl_cut', label: 'Bowl Cut', gender: 'boy' },
  { id: 'wolf_cut', label: 'Wolf Cut', gender: 'boy' },
  { id: 'top_knot', label: 'Samurai Bun', gender: 'boy' },
  { id: 'dreads', label: 'Street Dreads', gender: 'boy' },
  { id: 'quiff_beard', label: 'Quiff + Beard', gender: 'boy', tag: 'Beard' },
  { id: 'manbun_beard', label: 'Bun + Beard', gender: 'boy', tag: 'Beard' },
  { id: 'pomp_stache', label: 'Pomp + Stache', gender: 'boy', tag: 'Beard' },
  { id: 'fade_stache', label: 'Fade + Stache', gender: 'boy', tag: 'Beard' },
  { id: 'wavy_beard', label: 'Wavy + Beard', gender: 'boy', tag: 'Beard' },
  { id: 'sweep_goatee', label: 'Sweep + Goatee', gender: 'boy', tag: 'Beard' },
  { id: 'cyber_mohawk', label: 'Cyber Mohawk', gender: 'boy', tag: 'New' },
  { id: 'flame_spikes', label: 'Flame Spikes', gender: 'boy', tag: 'New' },

  // Girl — Reference Sheets + Extras
  { id: 'bow_bob', label: 'Bow Bob', gender: 'girl' },
  { id: 'side_braid', label: 'Side Braid', gender: 'girl' },
  { id: 'curly_updo', label: 'Curly Updo', gender: 'girl' },
  { id: 'flick_bob', label: 'Flicked Bob', gender: 'girl' },
  { id: 'pixie_sweep', label: 'Swept Pixie', gender: 'girl' },
  { id: 'side_pony', label: 'Side Pony', gender: 'girl' },
  { id: 'blunt_bob', label: 'Straight Bob', gender: 'girl' },
  { id: 'curly_bob', label: 'Curly Bob', gender: 'girl' },
  { id: 'side_locks', label: 'Side Locks', gender: 'girl' },
  { id: 'pinned_bun', label: 'Pinned Bun', gender: 'girl' },
  { id: 'bun_ponytail', label: 'Bun + Pony', gender: 'girl' },
  { id: 'long_wavy', label: 'Long Waves', gender: 'girl' },
  { id: 'twin_buns', label: 'Twin Buns', gender: 'girl' },
  { id: 'twin_tails', label: 'Twin Tails', gender: 'girl' },
  { id: 'twin_braids', label: 'Twin Braids', gender: 'girl' },
  { id: 'high_pony', label: 'High Pony', gender: 'girl' },
  { id: 'star_drills', label: 'Star Drills', gender: 'girl', tag: 'New' },
  { id: 'royal_crown', label: 'Crown Updo', gender: 'girl', tag: 'New' },
];

export const HAIR_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'jet', label: 'Black', hex: '#1e293b' },
  { id: 'void', label: 'Ink', hex: '#0f172a' },
  { id: 'espresso', label: 'Brown', hex: '#4b2e1e' },
  { id: 'chestnut', label: 'Chestnut', hex: '#6d3b22' },
  { id: 'auburn', label: 'Auburn', hex: '#a43f26' },
  { id: 'blonde', label: 'Blonde', hex: '#fde047' },
  { id: 'honey', label: 'Honey', hex: '#f59e0b' },
  { id: 'silver', label: 'Silver', hex: '#cbd5e1' },
  { id: 'lavender', label: 'Lavender', hex: '#e9d5ff' },
  { id: 'crimson', label: 'Red', hex: '#dc2626' },
  { id: 'plum', label: 'Plum', hex: '#701a75' },
  { id: 'mint', label: 'Mint', hex: '#34d399' },
  { id: 'cobalt', label: 'Blue', hex: '#3b82f6' },
  { id: 'rose', label: 'Pink', hex: '#ec4899' },
];

export const SHIRT_STYLE_OPTIONS: StyleOption<CustomShirtStyle>[] = [
  // Boy
  { id: 'tech_hoodie', label: 'Tech Hoodie', gender: 'boy' },
  { id: 'moto_jacket', label: 'Moto Racer', gender: 'boy' },
  { id: 'ronin_haori', label: 'Ronin Haori', gender: 'boy' },
  { id: 'armor_vest', label: 'Titan Vest', gender: 'boy' },
  { id: 'varsity_jersey', label: 'Pro Jersey', gender: 'boy' },
  { id: 'street_bomber', label: 'Varsity Bomber', gender: 'boy' },
  // Girl (Full Dresses + Stylish Tops)
  { id: 'star_dress', label: 'Star Dress', gender: 'girl', tag: 'Dress' },
  { id: 'crimson_gown', label: 'Royal Gown', gender: 'girl', tag: 'Dress' },
  { id: 'sun_dress', label: 'Sun Dress', gender: 'girl', tag: 'Dress' },
  { id: 'valkyrie_suit', label: 'Valkyrie Dress', gender: 'girl', tag: 'Dress' },
  { id: 'crop_bomber', label: 'Bow Bomber', gender: 'girl' },
  { id: 'kunoichi_top', label: 'Kimono Top', gender: 'girl' },
  { id: 'idol_jacket', label: 'Idol Jacket', gender: 'girl' },
  { id: 'varsity_crop', label: 'Varsity Crop', gender: 'girl' },
];

export const OUTFIT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'sky', label: 'Sky', hex: '#0ea5e9' },
  { id: 'royal', label: 'Navy', hex: '#1e3a8a' },
  { id: 'crimson', label: 'Crimson', hex: '#e11d48' },
  { id: 'red', label: 'Red', hex: '#dc2626' },
  { id: 'rose', label: 'Sakura', hex: '#ec4899' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
  { id: 'orange', label: 'Blaze', hex: '#f97316' },
  { id: 'amber', label: 'Gold', hex: '#f59e0b' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'slate', label: 'Charcoal', hex: '#334155' },
  { id: 'pearl', label: 'Pearl', hex: '#e2e8f0' },
];

export const PANT_STYLE_OPTIONS: StyleOption<CustomPantStyle>[] = [
  // Boy
  { id: 'cargo_joggers', label: 'Cargo Joggers', gender: 'boy' },
  { id: 'tactical_pants', label: 'Tactical Pants', gender: 'boy' },
  { id: 'shin_guards', label: 'Ronin Greaves', gender: 'boy' },
  { id: 'ripped_jeans', label: 'Ripped Jeans', gender: 'boy' },
  { id: 'combat_shorts', label: 'Combat Shorts', gender: 'boy' },
  { id: 'track_pants', label: 'Track Pants', gender: 'boy' },
  // Girl
  { id: 'pleated_skirt', label: 'Pleated Skirt', gender: 'girl' },
  { id: 'ruffle_skirt', label: 'Ruffle Skirt', gender: 'girl' },
  { id: 'royal_skirt', label: 'Gown Skirt', gender: 'girl' },
  { id: 'combat_leggings', label: 'Battle Leggings', gender: 'girl' },
  { id: 'cargo_shorts', label: 'Cargo Shorts', gender: 'girl' },
  { id: 'tennis_skirt', label: 'Sport Skirt', gender: 'girl' },
];

export const PANT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'void', label: 'Obsidian', hex: '#18181b' },
  { id: 'charcoal', label: 'Charcoal', hex: '#1e293b' },
  { id: 'slate', label: 'Steel', hex: '#334155' },
  { id: 'indigo', label: 'Denim', hex: '#1e3a8a' },
  { id: 'sky', label: 'Azure', hex: '#0284c7' },
  { id: 'olive', label: 'Olive', hex: '#3f6212' },
  { id: 'crimson', label: 'Ruby', hex: '#881337' },
  { id: 'plum', label: 'Plum', hex: '#5b21b6' },
  { id: 'gold', label: 'Sun', hex: '#facc15' },
  { id: 'cream', label: 'Cream', hex: '#e2e8f0' },
];

export const SHOE_STYLE_OPTIONS: StyleOption<CustomShoeStyle>[] = [
  // Boy
  { id: 'cyber_high', label: 'Cyber Highs', gender: 'boy' },
  { id: 'combat_boots', label: 'Combat Boots', gender: 'boy' },
  { id: 'armored_kicks', label: 'Ronin Kicks', gender: 'boy' },
  { id: 'street_sneakers', label: 'Street Lows', gender: 'boy' },
  // Girl
  { id: 'platform_boots', label: 'Lace Boots', gender: 'girl' },
  { id: 'valkyrie_boots', label: 'Knee Boots', gender: 'girl' },
  { id: 'ribbon_heels', label: 'Ribbon Heels', gender: 'girl' },
  { id: 'hightop_kicks', label: 'High-Tops', gender: 'girl' },
];

export const SHOE_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'white', label: 'White', hex: '#f8fafc' },
  { id: 'black', label: 'Black', hex: '#0f172a' },
  { id: 'red', label: 'Crimson', hex: '#dc2626' },
  { id: 'cyan', label: 'Cyan', hex: '#2dd4bf' },
  { id: 'gold', label: 'Gold', hex: '#eab308' },
  { id: 'pink', label: 'Sakura', hex: '#ec4899' },
  { id: 'brown', label: 'Leather', hex: '#92400e' },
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
  hairColor: '#1e293b',
  shirtStyle: 'tech_hoodie',
  shirtColor: '#06b6d4',
  pantStyle: 'cargo_joggers',
  pantColor: '#1e293b',
  shoeStyle: 'cyber_high',
  shoeColor: '#f1f5f9',
};

export const DEFAULT_CUSTOM_LOOK_GIRL: CustomCharacterConfig = {
  gender: 'girl',
  skinTone: '#f4c29f',
  hairStyle: 'bow_bob',
  hairColor: '#271a18',
  shirtStyle: 'crop_bomber',
  shirtColor: '#ec4899',
  pantStyle: 'pleated_skirt',
  pantColor: '#1e293b',
  shoeStyle: 'platform_boots',
  shoeColor: '#f8fafc',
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

export function isFullDressStyle(shirtStyle: string): boolean {
  return (
    shirtStyle === 'star_dress' ||
    shirtStyle === 'crimson_gown' ||
    shirtStyle === 'sun_dress' ||
    shirtStyle === 'valkyrie_suit'
  );
}

export function isBeardHairStyle(hairStyle: string): boolean {
  return (
    hairStyle === 'quiff_beard' ||
    hairStyle === 'manbun_beard' ||
    hairStyle === 'pomp_stache' ||
    hairStyle === 'fade_stache' ||
    hairStyle === 'wavy_beard' ||
    hairStyle === 'sweep_goatee'
  );
}

export function getSignatureOutfitsForGender(gender: CustomGender): SignatureOutfitDef[] {
  return SIGNATURE_OUTFITS.filter((o) => o.gender === gender);
}

export function getHairOptionsForGender(gender: CustomGender): StyleOption<CustomHairStyle>[] {
  return HAIR_STYLE_OPTIONS.filter((o) => o.gender === gender);
}

export function getShirtOptionsForGender(gender: CustomGender): StyleOption<CustomShirtStyle>[] {
  return SHIRT_STYLE_OPTIONS.filter((o) => o.gender === gender);
}

export function getPantOptionsForGender(gender: CustomGender): StyleOption<CustomPantStyle>[] {
  return PANT_STYLE_OPTIONS.filter((o) => o.gender === gender);
}

export function getShoeOptionsForGender(gender: CustomGender): StyleOption<CustomShoeStyle>[] {
  return SHOE_STYLE_OPTIONS.filter((o) => o.gender === gender);
}

export function findMatchingSignatureOutfit(
  look?: CustomCharacterConfig | null
): SignatureOutfitDef | null {
  if (!look) return null;
  return (
    SIGNATURE_OUTFITS.find(
      (o) =>
        o.gender === look.gender &&
        o.shirtStyle === look.shirtStyle &&
        o.pantStyle === look.pantStyle &&
        o.shoeStyle === look.shoeStyle
    ) ?? null
  );
}

const VALID_BOY_HAIR = new Set<string>(getHairOptionsForGender('boy').map((o) => o.id));
const VALID_GIRL_HAIR = new Set<string>(getHairOptionsForGender('girl').map((o) => o.id));
const VALID_BOY_SHIRT = new Set<string>(getShirtOptionsForGender('boy').map((o) => o.id));
const VALID_GIRL_SHIRT = new Set<string>(getShirtOptionsForGender('girl').map((o) => o.id));
const VALID_BOY_PANT = new Set<string>(getPantOptionsForGender('boy').map((o) => o.id));
const VALID_GIRL_PANT = new Set<string>(getPantOptionsForGender('girl').map((o) => o.id));
const VALID_BOY_SHOE = new Set<string>(getShoeOptionsForGender('boy').map((o) => o.id));
const VALID_GIRL_SHOE = new Set<string>(getShoeOptionsForGender('girl').map((o) => o.id));
const VALID_READYMADE_SET = new Set<string>(READYMADE_HERO_ORDER);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function mapLegacyHair(raw: string, gender: CustomGender): CustomHairStyle {
  if (gender === 'boy') {
    if (VALID_BOY_HAIR.has(raw)) return raw as CustomHairStyle;
    if (raw === 'fade') return 'quiff_fade';
    if (raw === 'swept') return 'side_sweep';
    return DEFAULT_CUSTOM_LOOK_BOY.hairStyle;
  }
  if (VALID_GIRL_HAIR.has(raw)) return raw as CustomHairStyle;
  if (raw === 'ponytail') return 'high_pony';
  if (raw === 'bob') return 'blunt_bob';
  if (raw === 'high_braid') return 'side_braid';
  return DEFAULT_CUSTOM_LOOK_GIRL.hairStyle;
}

function mapLegacyShirt(raw: string, gender: CustomGender): CustomShirtStyle {
  if (gender === 'boy') {
    if (VALID_BOY_SHIRT.has(raw)) return raw as CustomShirtStyle;
    if (raw === 'hoodie') return 'tech_hoodie';
    if (raw === 'jacket') return 'moto_jacket';
    if (raw === 'jersey') return 'varsity_jersey';
    if (raw === 'street_tee' || raw === 'tee') return 'street_bomber';
    return DEFAULT_CUSTOM_LOOK_BOY.shirtStyle;
  }
  if (VALID_GIRL_SHIRT.has(raw)) return raw as CustomShirtStyle;
  if (raw === 'jacket' || raw === 'hoodie') return 'crop_bomber';
  if (raw === 'crop_top' || raw === 'tee' || raw === 'tank_crop') return 'varsity_crop';
  if (raw === 'sakura_top') return 'kunoichi_top';
  if (raw === 'armor_vest') return 'valkyrie_suit';
  if (raw === 'jersey') return 'star_dress';
  return DEFAULT_CUSTOM_LOOK_GIRL.shirtStyle;
}

function mapLegacyPant(raw: string, gender: CustomGender): CustomPantStyle {
  if (gender === 'boy') {
    if (VALID_BOY_PANT.has(raw)) return raw as CustomPantStyle;
    if (raw === 'joggers' || raw === 'cargo') return 'cargo_joggers';
    if (raw === 'tactical') return 'tactical_pants';
    if (raw === 'jeans') return 'ripped_jeans';
    if (raw === 'shorts') return 'combat_shorts';
    return DEFAULT_CUSTOM_LOOK_BOY.pantStyle;
  }
  if (VALID_GIRL_PANT.has(raw)) return raw as CustomPantStyle;
  if (raw === 'skirt_leggings') return 'pleated_skirt';
  if (raw === 'shorts' || raw === 'cargo') return 'cargo_shorts';
  if (raw === 'joggers' || raw === 'high_joggers') return 'combat_leggings';
  if (raw === 'tactical' || raw === 'skinny_jeans' || raw === 'jeans') return 'combat_leggings';
  return DEFAULT_CUSTOM_LOOK_GIRL.pantStyle;
}

function mapLegacyShoe(raw: string, gender: CustomGender): CustomShoeStyle {
  if (gender === 'boy') {
    if (VALID_BOY_SHOE.has(raw)) return raw as CustomShoeStyle;
    if (raw === 'cyber_kicks' || raw === 'high_tops') return 'cyber_high';
    if (raw === 'boots') return 'combat_boots';
    if (raw === 'sneakers') return 'street_sneakers';
    return DEFAULT_CUSTOM_LOOK_BOY.shoeStyle;
  }
  if (VALID_GIRL_SHOE.has(raw)) return raw as CustomShoeStyle;
  if (raw === 'boots') return 'platform_boots';
  if (raw === 'cyber_kicks') return 'valkyrie_boots';
  if (raw === 'high_tops') return 'hightop_kicks';
  if (raw === 'sneakers' || raw === 'sport_runners') return 'hightop_kicks';
  return DEFAULT_CUSTOM_LOOK_GIRL.shoeStyle;
}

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
  return {
    gender,
    skinTone: cleanHex(obj.skinTone, def.skinTone),
    hairStyle:
      typeof obj.hairStyle === 'string' ? mapLegacyHair(obj.hairStyle, gender) : def.hairStyle,
    hairColor: cleanHex(obj.hairColor, def.hairColor),
    shirtStyle:
      typeof obj.shirtStyle === 'string' ? mapLegacyShirt(obj.shirtStyle, gender) : def.shirtStyle,
    shirtColor: cleanHex(obj.shirtColor, def.shirtColor),
    pantStyle:
      typeof obj.pantStyle === 'string' ? mapLegacyPant(obj.pantStyle, gender) : def.pantStyle,
    pantColor: cleanHex(obj.pantColor, def.pantColor),
    shoeStyle:
      typeof obj.shoeStyle === 'string' ? mapLegacyShoe(obj.shoeStyle, gender) : def.shoeStyle,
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
