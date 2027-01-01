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
  // Boy exclusive (20 styles: 16 from Mega Sheet + 4 real-world modern cuts)
  | 'cyber_spiky'
  | 'messy_shaggy'
  | 'mohawk_punk'
  | 'undercut'
  | 'afro_fade'
  | 'beanie'
  | 'samurai_topknot'
  | 'dreadlocks'
  | 'buzz_cut'
  | 'side_part'
  | 'bandana_wrap'
  | 'mullet'
  | 'spiky_orange'
  | 'blue_dreads'
  | 'quiff_beard'
  | 'manbun_beard'
  | 'wolf_fade'
  | 'curtain_fade'
  | 'cornrows'
  | 'slick_back'
  // Girl exclusive (20 styles: 16 from Mega Sheet + 4 real-world modern cuts)
  | 'high_pony'
  | 'twin_pigtails'
  | 'twin_tails_low'
  | 'bob_cut'
  | 'long_braids'
  | 'messy_bun'
  | 'pixie'
  | 'curly_afro'
  | 'side_pony'
  | 'double_buns'
  | 'braided_crown'
  | 'long_straight'
  | 'wavy_bob'
  | 'gothic_bangs'
  | 'neon_highlights'
  | 'bow_bob'
  | 'wolf_shag'
  | 'space_braids'
  | 'half_up_bun'
  | 'side_swept';

export type CustomShirtStyle =
  // 30 unisex real-world & game Tops, Jackets, Armor & Coats
  | 'cyber_hoodie'
  | 'infernal_jacket'
  | 'samurai_haori'
  | 'neon_armor'
  | 'pirate_coat'
  | 'retro_track'
  | 'ninja_gi'
  | 'archer_vest'
  | 'urban_hoodie'
  | 'royal_plate'
  | 'camo_jacket'
  | 'wizard_robe'
  | 'denim_shearling'
  | 'street_camo'
  | 'desert_field'
  | 'bomber_jacket'
  | 'varsity_jacket'
  | 'leather_biker'
  | 'hawaiian_shirt'
  | 'golden_armor'
  | 'skeleton_hoodie'
  | 'space_suit'
  | 'tactical_vest'
  | 'karate_gi'
  | 'parka'
  | 'punk_vest'
  | 'future_trench'
  | 'puffer_jacket'
  | 'cropped_tech'
  | 'flannel_layer';

export type CustomPantStyle =
  // 20 unisex real-world & game Bottoms & Pants
  | 'cyber_joggers'
  | 'armored_shin'
  | 'samurai_hakama'
  | 'cargo_pants'
  | 'denim_jeans'
  | 'ninja_wraps'
  | 'robotic_legs'
  | 'track_pants'
  | 'shinobi_hakama'
  | 'shorts_leggings'
  | 'cyber_shorts'
  | 'knight_greaves'
  | 'steampunk_pants'
  | 'torn_jeans'
  | 'fire_pants'
  | 'winter_pants'
  | 'parachute_pants'
  | 'tech_cargo'
  | 'pleated_skirt'
  | 'leather_pants';

export type CustomShoeStyle =
  // 18 unisex real-world & game Shoes & Footwear
  | 'cyber_sneakers'
  | 'steel_boots'
  | 'samurai_sandals'
  | 'hightop_neon'
  | 'magnetic_boots'
  | 'combat_boots'
  | 'golden_greaves'
  | 'ninja_tabi'
  | 'running_shoes'
  | 'tactical_boots'
  | 'skate_shoes'
  | 'slippers'
  | 'cyber_boots'
  | 'hiking_boots'
  | 'jordan_high'
  | 'chunky_dad'
  | 'chelsea_boots'
  | 'mecha_greaves';

export type SignatureOutfitId =
  // Boy (8 complete drip sets)
  | 'cyber_tech'
  | 'inferno_racer'
  | 'samurai_master'
  | 'space_pilot'
  | 'golden_knight'
  | 'street_punk'
  | 'winter_drip'
  | 'techwear_ghost'
  // Girl (8 complete drip sets)
  | 'samurai_archer'
  | 'urban_warrior'
  | 'wizard_mage'
  | 'royal_valkyrie'
  | 'neon_shinobi'
  | 'pirate_captain'
  | 'street_icon'
  | 'cloud_runner';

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
  gender: CustomGender | 'unisex';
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
  // Boy Signature Drip Sets (8 sets)
  {
    id: 'cyber_tech',
    name: 'Cyber Tech',
    styleNote: 'Cyber Hoodie · Joggers',
    gender: 'boy',
    accentHex: '#22d3ee',
    backdropHex: '#0b2239',
    stripeHex: '#0e7490',
    hairStyle: 'cyber_spiky',
    hairColor: '#38bdf8',
    shirtStyle: 'cyber_hoodie',
    shirtColor: '#06b6d4',
    pantStyle: 'cyber_joggers',
    pantColor: '#1e293b',
    shoeStyle: 'cyber_sneakers',
    shoeColor: '#38bdf8',
  },
  {
    id: 'inferno_racer',
    name: 'Inferno Racer',
    styleNote: 'Infernal Jacket · Armored Shin',
    gender: 'boy',
    accentHex: '#f43f5e',
    backdropHex: '#2f1019',
    stripeHex: '#be123c',
    hairStyle: 'quiff_beard',
    hairColor: '#6d3b22',
    shirtStyle: 'infernal_jacket',
    shirtColor: '#dc2626',
    pantStyle: 'armored_shin',
    pantColor: '#18181b',
    shoeStyle: 'cyber_boots',
    shoeColor: '#dc2626',
  },
  {
    id: 'samurai_master',
    name: 'Samurai Master',
    styleNote: 'Samurai Haori · Hakama',
    gender: 'boy',
    accentHex: '#facc15',
    backdropHex: '#2a1218',
    stripeHex: '#991b1b',
    hairStyle: 'samurai_topknot',
    hairColor: '#1e293b',
    shirtStyle: 'samurai_haori',
    shirtColor: '#b91c1c',
    pantStyle: 'samurai_hakama',
    pantColor: '#1e293b',
    shoeStyle: 'samurai_sandals',
    shoeColor: '#92400e',
  },
  {
    id: 'winter_drip',
    name: 'Winter Drip',
    styleNote: 'Puffer Jacket · Retro Highs',
    gender: 'boy',
    accentHex: '#fb923c',
    backdropHex: '#181c2e',
    stripeHex: '#334155',
    hairStyle: 'curtain_fade',
    hairColor: '#1e293b',
    shirtStyle: 'puffer_jacket',
    shirtColor: '#f97316',
    pantStyle: 'parachute_pants',
    pantColor: '#334155',
    shoeStyle: 'jordan_high',
    shoeColor: '#dc2626',
  },
  {
    id: 'techwear_ghost',
    name: 'Techwear Ghost',
    styleNote: 'Windbreaker · Tech Cargo',
    gender: 'boy',
    accentHex: '#2dd4bf',
    backdropHex: '#0a1f24',
    stripeHex: '#115e59',
    hairStyle: 'wolf_fade',
    hairColor: '#0f172a',
    shirtStyle: 'cropped_tech',
    shirtColor: '#1e293b',
    pantStyle: 'tech_cargo',
    pantColor: '#0f172a',
    shoeStyle: 'mecha_greaves',
    shoeColor: '#334155',
  },
  {
    id: 'space_pilot',
    name: 'Space Pilot',
    styleNote: 'Space Suit · Robotic Legs',
    gender: 'boy',
    accentHex: '#38bdf8',
    backdropHex: '#10203a',
    stripeHex: '#1d4ed8',
    hairStyle: 'side_part',
    hairColor: '#334155',
    shirtStyle: 'space_suit',
    shirtColor: '#e2e8f0',
    pantStyle: 'robotic_legs',
    pantColor: '#94a3b8',
    shoeStyle: 'magnetic_boots',
    shoeColor: '#cbd5e1',
  },
  {
    id: 'golden_knight',
    name: 'Golden Knight',
    styleNote: 'Golden Armor · Greaves',
    gender: 'boy',
    accentHex: '#f59e0b',
    backdropHex: '#251c0d',
    stripeHex: '#b45309',
    hairStyle: 'slick_back',
    hairColor: '#4b2e1e',
    shirtStyle: 'golden_armor',
    shirtColor: '#eab308',
    pantStyle: 'knight_greaves',
    pantColor: '#64748b',
    shoeStyle: 'golden_greaves',
    shoeColor: '#eab308',
  },
  {
    id: 'street_punk',
    name: 'Street Punk',
    styleNote: 'Punk Vest · Torn Jeans',
    gender: 'boy',
    accentHex: '#ec4899',
    backdropHex: '#221036',
    stripeHex: '#7e22ce',
    hairStyle: 'mohawk_punk',
    hairColor: '#ec4899',
    shirtStyle: 'punk_vest',
    shirtColor: '#1e293b',
    pantStyle: 'torn_jeans',
    pantColor: '#1e3a8a',
    shoeStyle: 'skate_shoes',
    shoeColor: '#0f172a',
  },

  // Girl Signature Drip Sets (8 sets)
  {
    id: 'samurai_archer',
    name: 'Samurai Archer',
    styleNote: 'Samurai Haori · Sandals',
    gender: 'girl',
    accentHex: '#f97316',
    backdropHex: '#2d1414',
    stripeHex: '#9a3412',
    hairStyle: 'high_pony',
    hairColor: '#4b2e1e',
    shirtStyle: 'samurai_haori',
    shirtColor: '#dc2626',
    pantStyle: 'samurai_hakama',
    pantColor: '#1e293b',
    shoeStyle: 'samurai_sandals',
    shoeColor: '#92400e',
  },
  {
    id: 'urban_warrior',
    name: 'Urban Warrior',
    styleNote: 'Urban Hoodie · Leggings',
    gender: 'girl',
    accentHex: '#a78bfa',
    backdropHex: '#19142c',
    stripeHex: '#5b21b6',
    hairStyle: 'messy_bun',
    hairColor: '#6d3b22',
    shirtStyle: 'urban_hoodie',
    shirtColor: '#334155',
    pantStyle: 'shorts_leggings',
    pantColor: '#1e293b',
    shoeStyle: 'combat_boots',
    shoeColor: '#0f172a',
  },
  {
    id: 'street_icon',
    name: 'Street Icon',
    styleNote: 'Flannel Layer · Retro Highs',
    gender: 'girl',
    accentHex: '#f43f5e',
    backdropHex: '#2e1021',
    stripeHex: '#9f1239',
    hairStyle: 'half_up_bun',
    hairColor: '#4b2e1e',
    shirtStyle: 'flannel_layer',
    shirtColor: '#dc2626',
    pantStyle: 'pleated_skirt',
    pantColor: '#1e293b',
    shoeStyle: 'jordan_high',
    shoeColor: '#ec4899',
  },
  {
    id: 'cloud_runner',
    name: 'Cloud Runner',
    styleNote: 'Puffer Jacket · Chunky Sole',
    gender: 'girl',
    accentHex: '#38bdf8',
    backdropHex: '#0e2438',
    stripeHex: '#0369a1',
    hairStyle: 'space_braids',
    hairColor: '#e9d5ff',
    shirtStyle: 'puffer_jacket',
    shirtColor: '#38bdf8',
    pantStyle: 'parachute_pants',
    pantColor: '#e2e8f0',
    shoeStyle: 'chunky_dad',
    shoeColor: '#f8fafc',
  },
  {
    id: 'wizard_mage',
    name: 'Wizard Mage',
    styleNote: 'Wizard Robe · Rune Trim',
    gender: 'girl',
    accentHex: '#c084fc',
    backdropHex: '#22103c',
    stripeHex: '#7e22ce',
    hairStyle: 'braided_crown',
    hairColor: '#f59e0b',
    shirtStyle: 'wizard_robe',
    shirtColor: '#7c3aed',
    pantStyle: 'shinobi_hakama',
    pantColor: '#334155',
    shoeStyle: 'slippers',
    shoeColor: '#ec4899',
  },
  {
    id: 'royal_valkyrie',
    name: 'Royal Valkyrie',
    styleNote: 'Royal Plate · Gold Greaves',
    gender: 'girl',
    accentHex: '#38bdf8',
    backdropHex: '#102542',
    stripeHex: '#0284c7',
    hairStyle: 'side_swept',
    hairColor: '#fde047',
    shirtStyle: 'royal_plate',
    shirtColor: '#cbd5e1',
    pantStyle: 'knight_greaves',
    pantColor: '#64748b',
    shoeStyle: 'golden_greaves',
    shoeColor: '#eab308',
  },
  {
    id: 'neon_shinobi',
    name: 'Neon Shinobi',
    styleNote: 'Ninja Gi · Tabi Boots',
    gender: 'girl',
    accentHex: '#ec4899',
    backdropHex: '#1c102f',
    stripeHex: '#be185d',
    hairStyle: 'neon_highlights',
    hairColor: '#1e293b',
    shirtStyle: 'ninja_gi',
    shirtColor: '#18181b',
    pantStyle: 'ninja_wraps',
    pantColor: '#1e293b',
    shoeStyle: 'ninja_tabi',
    shoeColor: '#0f172a',
  },
  {
    id: 'pirate_captain',
    name: 'Pirate Captain',
    styleNote: 'Pirate Coat · Hiking Boots',
    gender: 'girl',
    accentHex: '#f59e0b',
    backdropHex: '#251710',
    stripeHex: '#78350f',
    hairStyle: 'long_braids',
    hairColor: '#4b2e1e',
    shirtStyle: 'pirate_coat',
    shirtColor: '#881337',
    pantStyle: 'steampunk_pants',
    pantColor: '#78350f',
    shoeStyle: 'chelsea_boots',
    shoeColor: '#451a03',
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
  // Boy — 20 styles
  { id: 'cyber_spiky', label: 'Cyber Spiky', gender: 'boy' },
  { id: 'curtain_fade', label: 'Curtain Fade', gender: 'boy', tag: 'New' },
  { id: 'wolf_fade', label: 'Wolf Cut', gender: 'boy', tag: 'New' },
  { id: 'slick_back', label: 'Slick Back', gender: 'boy', tag: 'New' },
  { id: 'cornrows', label: 'Cornrows', gender: 'boy', tag: 'New' },
  { id: 'messy_shaggy', label: 'Messy Shaggy', gender: 'boy' },
  { id: 'mohawk_punk', label: 'Mohawk Punk', gender: 'boy' },
  { id: 'undercut', label: 'Undercut', gender: 'boy' },
  { id: 'afro_fade', label: 'Afro Fade', gender: 'boy' },
  { id: 'beanie', label: 'Beanie', gender: 'boy' },
  { id: 'samurai_topknot', label: 'Topknot', gender: 'boy' },
  { id: 'dreadlocks', label: 'Dreadlocks', gender: 'boy' },
  { id: 'buzz_cut', label: 'Buzz Cut', gender: 'boy' },
  { id: 'side_part', label: 'Side Part', gender: 'boy' },
  { id: 'bandana_wrap', label: 'Bandana', gender: 'boy' },
  { id: 'mullet', label: 'Mullet', gender: 'boy' },
  { id: 'spiky_orange', label: 'Flame Spikes', gender: 'boy' },
  { id: 'blue_dreads', label: 'Wave Dreads', gender: 'boy' },
  { id: 'quiff_beard', label: 'Quiff + Beard', gender: 'boy', tag: 'Beard' },
  { id: 'manbun_beard', label: 'Bun + Beard', gender: 'boy', tag: 'Beard' },

  // Girl — 20 styles
  { id: 'high_pony', label: 'High Pony', gender: 'girl' },
  { id: 'half_up_bun', label: 'Half-Up Bun', gender: 'girl', tag: 'New' },
  { id: 'space_braids', label: 'Bubble Braids', gender: 'girl', tag: 'New' },
  { id: 'wolf_shag', label: 'Wolf Shag', gender: 'girl', tag: 'New' },
  { id: 'side_swept', label: 'Side Waves', gender: 'girl', tag: 'New' },
  { id: 'twin_pigtails', label: 'Twin Pigtails', gender: 'girl' },
  { id: 'twin_tails_low', label: 'Twin Fringes', gender: 'girl' },
  { id: 'bob_cut', label: 'Bob Cut', gender: 'girl' },
  { id: 'long_braids', label: 'Long Braids', gender: 'girl' },
  { id: 'messy_bun', label: 'Messy Bun', gender: 'girl' },
  { id: 'pixie', label: 'Pixie', gender: 'girl' },
  { id: 'curly_afro', label: 'Curly Afro', gender: 'girl' },
  { id: 'side_pony', label: 'Side Pony', gender: 'girl' },
  { id: 'double_buns', label: 'Double Buns', gender: 'girl' },
  { id: 'braided_crown', label: 'Crown Braid', gender: 'girl' },
  { id: 'long_straight', label: 'Long Straight', gender: 'girl' },
  { id: 'wavy_bob', label: 'Wavy Bob', gender: 'girl' },
  { id: 'gothic_bangs', label: 'Gothic Bangs', gender: 'girl' },
  { id: 'neon_highlights', label: 'Neon Streaks', gender: 'girl' },
  { id: 'bow_bob', label: 'Bow Bob', gender: 'girl' },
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
  { id: 'sky', label: 'Cyber', hex: '#38bdf8' },
  { id: 'cobalt', label: 'Blue', hex: '#2563eb' },
  { id: 'crimson', label: 'Red', hex: '#dc2626' },
  { id: 'orange', label: 'Flame', hex: '#f97316' },
  { id: 'rose', label: 'Pink', hex: '#ec4899' },
  { id: 'lavender', label: 'Violet', hex: '#a855f7' },
];

export const SHIRT_STYLE_OPTIONS: StyleOption<CustomShirtStyle>[] = [
  // 30 unisex real-world & game Tops, Jackets, Armor & Coats
  { id: 'cyber_hoodie', label: 'Cyber Hoodie', gender: 'unisex' },
  { id: 'puffer_jacket', label: 'Puffer Jacket', gender: 'unisex', tag: 'New' },
  { id: 'cropped_tech', label: 'Tech Breaker', gender: 'unisex', tag: 'New' },
  { id: 'flannel_layer', label: 'Flannel Layer', gender: 'unisex', tag: 'New' },
  { id: 'denim_shearling', label: 'Denim Sherpa', gender: 'unisex', tag: 'New' },
  { id: 'street_camo', label: 'Floral Camo', gender: 'unisex', tag: 'New' },
  { id: 'desert_field', label: 'Desert Jacket', gender: 'unisex', tag: 'New' },
  { id: 'infernal_jacket', label: 'Infernal Jkt', gender: 'unisex' },
  { id: 'samurai_haori', label: 'Samurai Haori', gender: 'unisex' },
  { id: 'neon_armor', label: 'Neon Armor', gender: 'unisex' },
  { id: 'pirate_coat', label: 'Pirate Coat', gender: 'unisex' },
  { id: 'retro_track', label: 'Retro Track', gender: 'unisex' },
  { id: 'ninja_gi', label: 'Ninja Gi', gender: 'unisex' },
  { id: 'archer_vest', label: 'Archer Vest', gender: 'unisex' },
  { id: 'urban_hoodie', label: 'Urban Hoodie', gender: 'unisex' },
  { id: 'royal_plate', label: 'Royal Plate', gender: 'unisex' },
  { id: 'camo_jacket', label: 'Camo Jacket', gender: 'unisex' },
  { id: 'wizard_robe', label: 'Wizard Robe', gender: 'unisex' },
  { id: 'bomber_jacket', label: 'Bomber Jkt', gender: 'unisex' },
  { id: 'varsity_jacket', label: 'Varsity Jkt', gender: 'unisex' },
  { id: 'leather_biker', label: 'Leather Biker', gender: 'unisex' },
  { id: 'hawaiian_shirt', label: 'Hawaiian Shirt', gender: 'unisex' },
  { id: 'golden_armor', label: 'Golden Armor', gender: 'unisex' },
  { id: 'skeleton_hoodie', label: 'Skull Hoodie', gender: 'unisex' },
  { id: 'space_suit', label: 'Space Suit', gender: 'unisex' },
  { id: 'tactical_vest', label: 'Tactical Vest', gender: 'unisex' },
  { id: 'karate_gi', label: 'Karate Gi', gender: 'unisex' },
  { id: 'parka', label: 'Winter Parka', gender: 'unisex' },
  { id: 'punk_vest', label: 'Punk Vest', gender: 'unisex' },
  { id: 'future_trench', label: 'Trenchcoat', gender: 'unisex' },
];

export const OUTFIT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'sky', label: 'Sky', hex: '#0ea5e9' },
  { id: 'royal', label: 'Navy', hex: '#1e3a8a' },
  { id: 'crimson', label: 'Crimson', hex: '#b91c1c' },
  { id: 'red', label: 'Red', hex: '#dc2626' },
  { id: 'rose', label: 'Pink', hex: '#ec4899' },
  { id: 'violet', label: 'Purple', hex: '#7c3aed' },
  { id: 'orange', label: 'Flame', hex: '#f97316' },
  { id: 'amber', label: 'Gold', hex: '#eab308' },
  { id: 'olive', label: 'Olive', hex: '#4d7c0f' },
  { id: 'brown', label: 'Leather', hex: '#78350f' },
  { id: 'slate', label: 'Charcoal', hex: '#334155' },
  { id: 'void', label: 'Black', hex: '#18181b' },
  { id: 'pearl', label: 'White', hex: '#e2e8f0' },
];

export const PANT_STYLE_OPTIONS: StyleOption<CustomPantStyle>[] = [
  // 20 unisex Bottoms & Pants
  { id: 'cyber_joggers', label: 'Cyber Joggers', gender: 'unisex' },
  { id: 'parachute_pants', label: 'Parachute', gender: 'unisex', tag: 'New' },
  { id: 'tech_cargo', label: 'Tech Cargo', gender: 'unisex', tag: 'New' },
  { id: 'pleated_skirt', label: 'Pleated Skirt', gender: 'unisex', tag: 'New' },
  { id: 'leather_pants', label: 'Moto Leather', gender: 'unisex', tag: 'New' },
  { id: 'armored_shin', label: 'Armored Shin', gender: 'unisex' },
  { id: 'samurai_hakama', label: 'Hakama', gender: 'unisex' },
  { id: 'cargo_pants', label: 'Cargo Pants', gender: 'unisex' },
  { id: 'denim_jeans', label: 'Denim Jeans', gender: 'unisex' },
  { id: 'ninja_wraps', label: 'Ninja Wraps', gender: 'unisex' },
  { id: 'robotic_legs', label: 'Robotic Legs', gender: 'unisex' },
  { id: 'track_pants', label: 'Track Pants', gender: 'unisex' },
  { id: 'shinobi_hakama', label: 'Shinobi Pants', gender: 'unisex' },
  { id: 'shorts_leggings', label: 'Shorts+Tights', gender: 'unisex' },
  { id: 'cyber_shorts', label: 'Cyber Shorts', gender: 'unisex' },
  { id: 'knight_greaves', label: 'Knight Armor', gender: 'unisex' },
  { id: 'steampunk_pants', label: 'Steampunk', gender: 'unisex' },
  { id: 'torn_jeans', label: 'Torn Jeans', gender: 'unisex' },
  { id: 'fire_pants', label: 'Fire Pants', gender: 'unisex' },
  { id: 'winter_pants', label: 'Winter Pants', gender: 'unisex' },
];

export const PANT_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'void', label: 'Obsidian', hex: '#18181b' },
  { id: 'charcoal', label: 'Charcoal', hex: '#1e293b' },
  { id: 'slate', label: 'Steel', hex: '#334155' },
  { id: 'silver', label: 'Silver', hex: '#94a3b8' },
  { id: 'indigo', label: 'Denim', hex: '#1e3a8a' },
  { id: 'sky', label: 'Blue', hex: '#0284c7' },
  { id: 'olive', label: 'Olive', hex: '#4d7c0f' },
  { id: 'brown', label: 'Leather', hex: '#78350f' },
  { id: 'crimson', label: 'Fire', hex: '#b91c1c' },
  { id: 'plum', label: 'Plum', hex: '#5b21b6' },
  { id: 'white', label: 'Snow', hex: '#e2e8f0' },
];

export const SHOE_STYLE_OPTIONS: StyleOption<CustomShoeStyle>[] = [
  // 18 unisex Shoes & Footwear
  { id: 'jordan_high', label: 'Retro Highs', gender: 'unisex', tag: 'New' },
  { id: 'chunky_dad', label: 'Chunky Sole', gender: 'unisex', tag: 'New' },
  { id: 'chelsea_boots', label: 'Chelsea Boot', gender: 'unisex', tag: 'New' },
  { id: 'mecha_greaves', label: 'Mecha Boots', gender: 'unisex', tag: 'New' },
  { id: 'cyber_sneakers', label: 'Cyber Sneakers', gender: 'unisex' },
  { id: 'steel_boots', label: 'Steel Boots', gender: 'unisex' },
  { id: 'samurai_sandals', label: 'Sandals', gender: 'unisex' },
  { id: 'hightop_neon', label: 'Neon High-Top', gender: 'unisex' },
  { id: 'magnetic_boots', label: 'Mag Boots', gender: 'unisex' },
  { id: 'combat_boots', label: 'Combat Boots', gender: 'unisex' },
  { id: 'golden_greaves', label: 'Gold Greaves', gender: 'unisex' },
  { id: 'ninja_tabi', label: 'Ninja Tabi', gender: 'unisex' },
  { id: 'running_shoes', label: 'Runners', gender: 'unisex' },
  { id: 'tactical_boots', label: 'Tactical Boots', gender: 'unisex' },
  { id: 'skate_shoes', label: 'Skate Shoes', gender: 'unisex' },
  { id: 'slippers', label: 'Slippers', gender: 'unisex' },
  { id: 'cyber_boots', label: 'Cyber Boots', gender: 'unisex' },
  { id: 'hiking_boots', label: 'Hiking Boots', gender: 'unisex' },
];

export const SHOE_COLOR_OPTIONS: SwatchOption[] = [
  { id: 'white', label: 'White', hex: '#f8fafc' },
  { id: 'steel', label: 'Steel', hex: '#94a3b8' },
  { id: 'black', label: 'Black', hex: '#0f172a' },
  { id: 'cyan', label: 'Cyan', hex: '#38bdf8' },
  { id: 'red', label: 'Crimson', hex: '#dc2626' },
  { id: 'orange', label: 'Orange', hex: '#f97316' },
  { id: 'gold', label: 'Gold', hex: '#eab308' },
  { id: 'pink', label: 'Pink', hex: '#ec4899' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
  { id: 'olive', label: 'Olive', hex: '#4d7c0f' },
  { id: 'brown', label: 'Brown', hex: '#92400e' },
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
  hairStyle: 'cyber_spiky',
  hairColor: '#38bdf8',
  shirtStyle: 'cyber_hoodie',
  shirtColor: '#06b6d4',
  pantStyle: 'cyber_joggers',
  pantColor: '#1e293b',
  shoeStyle: 'cyber_sneakers',
  shoeColor: '#38bdf8',
};

export const DEFAULT_CUSTOM_LOOK_GIRL: CustomCharacterConfig = {
  gender: 'girl',
  skinTone: '#f4c29f',
  hairStyle: 'high_pony',
  hairColor: '#4b2e1e',
  shirtStyle: 'samurai_haori',
  shirtColor: '#dc2626',
  pantStyle: 'samurai_hakama',
  pantColor: '#1e293b',
  shoeStyle: 'samurai_sandals',
  shoeColor: '#92400e',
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
  return shirtStyle === 'wizard_robe';
}

export function isLongCoatStyle(shirtStyle: string): boolean {
  return (
    shirtStyle === 'pirate_coat' ||
    shirtStyle === 'future_trench' ||
    shirtStyle === 'parka' ||
    shirtStyle === 'wizard_robe'
  );
}

export function isBeardHairStyle(hairStyle: string): boolean {
  return hairStyle === 'quiff_beard' || hairStyle === 'manbun_beard';
}

export function isBareLegPantStyle(pantStyle: string): boolean {
  return pantStyle === 'cyber_shorts' || pantStyle === 'pleated_skirt';
}

export function getSignatureOutfitsForGender(gender: CustomGender): SignatureOutfitDef[] {
  return SIGNATURE_OUTFITS.filter((o) => o.gender === gender);
}

export function getHairOptionsForGender(gender: CustomGender): StyleOption<CustomHairStyle>[] {
  return HAIR_STYLE_OPTIONS.filter((o) => o.gender === gender);
}

export function getShirtOptionsForGender(_gender: CustomGender): StyleOption<CustomShirtStyle>[] {
  return SHIRT_STYLE_OPTIONS;
}

export function getPantOptionsForGender(_gender: CustomGender): StyleOption<CustomPantStyle>[] {
  return PANT_STYLE_OPTIONS;
}

export function getShoeOptionsForGender(_gender: CustomGender): StyleOption<CustomShoeStyle>[] {
  return SHOE_STYLE_OPTIONS;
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
const VALID_SHIRTS = new Set<string>(SHIRT_STYLE_OPTIONS.map((o) => o.id));
const VALID_PANTS = new Set<string>(PANT_STYLE_OPTIONS.map((o) => o.id));
const VALID_SHOES = new Set<string>(SHOE_STYLE_OPTIONS.map((o) => o.id));
const VALID_READYMADE_SET = new Set<string>(READYMADE_HERO_ORDER);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function mapLegacyHair(raw: string, gender: CustomGender): CustomHairStyle {
  if (gender === 'boy') {
    if (VALID_BOY_HAIR.has(raw)) return raw as CustomHairStyle;
    const legacyBoyMap: Record<string, CustomHairStyle> = {
      spiky: 'cyber_spiky',
      quiff_fade: 'undercut',
      fade: 'undercut',
      faux_hawk: 'mohawk_punk',
      cyber_mohawk: 'mohawk_punk',
      curtain_flow: 'curtain_fade',
      swept: 'side_part',
      side_sweep: 'side_part',
      shaggy_bangs: 'messy_shaggy',
      wolf_cut: 'wolf_fade',
      curly_mop: 'afro_fade',
      buzz_fade: 'buzz_cut',
      bowl_cut: 'buzz_cut',
      top_knot: 'samurai_topknot',
      dreads: 'dreadlocks',
      flame_spikes: 'spiky_orange',
      pomp_stache: 'quiff_beard',
      fade_stache: 'quiff_beard',
      wavy_beard: 'manbun_beard',
      sweep_goatee: 'quiff_beard',
    };
    return legacyBoyMap[raw] ?? DEFAULT_CUSTOM_LOOK_BOY.hairStyle;
  }
  if (VALID_GIRL_HAIR.has(raw)) return raw as CustomHairStyle;
  const legacyGirlMap: Record<string, CustomHairStyle> = {
    ponytail: 'high_pony',
    bob: 'bob_cut',
    blunt_bob: 'bob_cut',
    flick_bob: 'wavy_bob',
    curly_bob: 'curly_afro',
    high_braid: 'long_braids',
    side_braid: 'long_braids',
    twin_braids: 'long_braids',
    twin_tails: 'twin_pigtails',
    twin_buns: 'double_buns',
    curly_updo: 'messy_bun',
    pinned_bun: 'messy_bun',
    bun_ponytail: 'side_pony',
    pixie_sweep: 'pixie',
    side_locks: 'long_straight',
    long_wavy: 'side_swept',
    star_drills: 'neon_highlights',
    royal_crown: 'braided_crown',
  };
  return legacyGirlMap[raw] ?? DEFAULT_CUSTOM_LOOK_GIRL.hairStyle;
}

function mapLegacyShirt(raw: string, gender: CustomGender): CustomShirtStyle {
  if (VALID_SHIRTS.has(raw)) return raw as CustomShirtStyle;
  const legacyMap: Record<string, CustomShirtStyle> = {
    tech_hoodie: 'cyber_hoodie',
    hoodie: 'urban_hoodie',
    moto_jacket: 'infernal_jacket',
    jacket: 'leather_biker',
    ronin_haori: 'samurai_haori',
    armor_vest: 'tactical_vest',
    varsity_jersey: 'varsity_jacket',
    jersey: 'varsity_jacket',
    street_bomber: 'bomber_jacket',
    street_tee: 'urban_hoodie',
    tee: 'urban_hoodie',
    star_dress: 'wizard_robe',
    crimson_gown: 'wizard_robe',
    sun_dress: 'hawaiian_shirt',
    valkyrie_suit: 'royal_plate',
    crop_bomber: 'cropped_tech',
    kunoichi_top: 'ninja_gi',
    idol_jacket: 'retro_track',
    varsity_crop: 'varsity_jacket',
    crop_top: 'cropped_tech',
    tank_crop: 'archer_vest',
    sakura_top: 'samurai_haori',
  };
  return legacyMap[raw] ?? (gender === 'girl' ? DEFAULT_CUSTOM_LOOK_GIRL.shirtStyle : DEFAULT_CUSTOM_LOOK_BOY.shirtStyle);
}

function mapLegacyPant(raw: string, gender: CustomGender): CustomPantStyle {
  if (VALID_PANTS.has(raw)) return raw as CustomPantStyle;
  const legacyMap: Record<string, CustomPantStyle> = {
    cargo_joggers: 'cyber_joggers',
    joggers: 'cyber_joggers',
    cargo: 'cargo_pants',
    tactical_pants: 'tech_cargo',
    tactical: 'tech_cargo',
    shin_guards: 'knight_greaves',
    ripped_jeans: 'torn_jeans',
    jeans: 'denim_jeans',
    skinny_jeans: 'leather_pants',
    combat_shorts: 'cyber_shorts',
    cargo_shorts: 'cyber_shorts',
    shorts: 'cyber_shorts',
    ruffle_skirt: 'pleated_skirt',
    royal_skirt: 'samurai_hakama',
    tennis_skirt: 'pleated_skirt',
    skirt_leggings: 'shorts_leggings',
    combat_leggings: 'shorts_leggings',
    high_joggers: 'parachute_pants',
  };
  return legacyMap[raw] ?? (gender === 'girl' ? DEFAULT_CUSTOM_LOOK_GIRL.pantStyle : DEFAULT_CUSTOM_LOOK_BOY.pantStyle);
}

function mapLegacyShoe(raw: string, gender: CustomGender): CustomShoeStyle {
  if (VALID_SHOES.has(raw)) return raw as CustomShoeStyle;
  const legacyMap: Record<string, CustomShoeStyle> = {
    cyber_high: 'jordan_high',
    cyber_kicks: 'cyber_boots',
    high_tops: 'hightop_neon',
    hightop_kicks: 'jordan_high',
    armored_kicks: 'steel_boots',
    street_sneakers: 'skate_shoes',
    sneakers: 'chunky_dad',
    sport_runners: 'running_shoes',
    platform_boots: 'chelsea_boots',
    valkyrie_boots: 'mecha_greaves',
    ribbon_heels: 'samurai_sandals',
    boots: 'combat_boots',
  };
  return legacyMap[raw] ?? (gender === 'girl' ? DEFAULT_CUSTOM_LOOK_GIRL.shoeStyle : DEFAULT_CUSTOM_LOOK_BOY.shoeStyle);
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
