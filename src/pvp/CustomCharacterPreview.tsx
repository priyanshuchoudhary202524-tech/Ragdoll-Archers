import React from 'react';
import type { AvengerHeroId } from './avengersConfig';
import {
  DEFAULT_CUSTOM_LOOK_BOY,
  darkenHex,
  isFullDressStyle,
  lightenHex,
  type CustomCharacterConfig,
  type CustomGender,
  type CustomHairStyle,
  type CustomPantStyle,
  type CustomShirtStyle,
  type CustomShoeStyle,
  type SignatureOutfitDef,
} from './customCharacter';

interface CustomCharacterSvgProps {
  look?: CustomCharacterConfig;
  className?: string;
  flipX?: boolean;
  size?: number;
}

/**
 * Reusable flat-vector hairstyle + facial hair renderer matching the 4 user reference sheets.
 * Centered at head origin (cx=60, cy=38).
 */
const RagdollHairBack: React.FC<{
  style: CustomHairStyle;
  hair: string;
  hairDark: string;
  hairHi: string;
  accent: string;
}> = ({ style, hair, hairDark, hairHi, accent }) => {
  switch (style) {
    case 'high_pony':
      return (
        <g>
          <path d="M44 26 C22 20 13 42 20 72 C27 59 33 44 43 36 Z" fill={hairDark} />
          <path d="M42 28 C26 28 20 45 23 64 C29 52 35 40 43 33 Z" fill={hair} />
          <ellipse cx="42" cy="27" rx="4.5" ry="3.8" fill={accent} />
        </g>
      );
    case 'side_pony':
      return (
        <g>
          <path d="M42 24 C24 30 18 52 24 80 C31 74 37 64 42 48 Z" fill={hairDark} />
          <path d="M41 28 C28 36 25 56 29 73 C34 64 38 52 42 40 Z" fill={hair} />
          <ellipse cx="43" cy="28" rx="4" ry="3.2" fill={accent} />
        </g>
      );
    case 'twin_tails':
      return (
        <g>
          <path d="M39 28 C20 24 12 46 18 78 C26 67 31 48 39 38 Z" fill={hairDark} />
          <path d="M81 28 C100 24 108 46 102 78 C94 67 89 48 81 38 Z" fill={hairDark} />
          <path d="M38 30 C24 31 19 48 22 68 C28 57 32 43 39 36 Z" fill={hair} />
          <path d="M82 30 C96 31 101 48 98 68 C92 57 88 43 81 36 Z" fill={hair} />
          <circle cx="39" cy="29" r="4" fill={accent} />
          <circle cx="81" cy="29" r="4" fill={accent} />
        </g>
      );
    case 'twin_braids':
      return (
        <g>
          <path d="M42 36 C32 46 28 62 31 82 L39 80 C38 64 40 50 45 40 Z" fill={hairDark} />
          <path d="M78 36 C88 46 92 62 89 82 L81 80 C82 64 80 50 75 40 Z" fill={hairDark} />
          {[46, 56, 66].map((by) => (
            <g key={by} stroke={hairHi} strokeWidth="2.2" strokeLinecap="round">
              <line x1="30" y1={by} x2="39" y2={by + 3} />
              <line x1="90" y1={by} x2="81" y2={by + 3} />
            </g>
          ))}
          <rect x="29" y="71" width="11" height="4" rx="2" fill={accent} />
          <rect x="80" y="71" width="11" height="4" rx="2" fill={accent} />
        </g>
      );
    case 'side_braid':
      return (
        <g>
          <path d="M42 29 C30 40 27 64 31 92 L41 88 C38 66 41 46 47 36 Z" fill={hairDark} />
          <path d="M35 42 C32 58 34 74 37 87" stroke={hair} strokeWidth="7" strokeLinecap="round" fill="none" />
          {[46, 56, 66, 76].map((by) => (
            <line key={by} x1="30" y1={by} x2="41" y2={by + 4} stroke={hairHi} strokeWidth="2.1" strokeLinecap="round" />
          ))}
          <rect x="29" y="83" width="13" height="4.5" rx="2" fill="#ef4444" />
        </g>
      );
    case 'long_wavy':
      return (
        <g>
          <path d="M35 28 C23 42 21 68 27 89 C32 82 36 86 42 90 L78 90 C84 86 88 82 93 89 C99 68 97 42 85 28 Z" fill={hairDark} />
          <path d="M33 42 C28 56 30 70 33 83" stroke={hairHi} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.45" />
          <path d="M87 42 C92 56 90 70 87 83" stroke={hairHi} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.45" />
        </g>
      );
    case 'side_locks':
      return (
        <g>
          <path d="M34 30 C25 46 25 70 31 92 L43 88 L43 32 Z" fill={hairDark} />
          <path d="M86 30 C95 46 95 70 89 92 L77 88 L77 32 Z" fill={hairDark} />
        </g>
      );
    case 'twin_buns':
      return (
        <g>
          <circle cx="34" cy="21" r="10.5" fill={hairDark} />
          <circle cx="86" cy="21" r="10.5" fill={hairDark} />
          <circle cx="32" cy="18" r="4.2" fill={hairHi} opacity="0.5" />
          <circle cx="84" cy="18" r="4.2" fill={hairHi} opacity="0.5" />
          <rect x="35" y="25" width="9" height="3.5" rx="1.8" fill={accent} />
          <rect x="76" y="25" width="9" height="3.5" rx="1.8" fill={accent} />
        </g>
      );
    case 'curly_updo':
      return (
        <g>
          <circle cx="60" cy="10" r="11" fill={hairDark} />
          <circle cx="51" cy="15" r="7" fill={hair} />
          <circle cx="69" cy="15" r="7" fill={hair} />
          <circle cx="59" cy="7" r="5" fill={hairHi} opacity="0.5" />
        </g>
      );
    case 'pinned_bun':
      return (
        <g>
          <circle cx="83" cy="28" r="9.5" fill={hairDark} />
          <circle cx="84" cy="26" r="4" fill={hairHi} opacity="0.45" />
          <rect x="74" y="23" width="12" height="3" rx="1.5" fill="#facc15" transform="rotate(-24 80 24)" />
        </g>
      );
    case 'bun_ponytail':
      return (
        <g>
          <circle cx="60" cy="12" r="9.5" fill={hairDark} />
          <circle cx="58" cy="10" r="4" fill={hairHi} opacity="0.5" />
          <path d="M41 44 C26 48 22 66 28 83 C35 76 38 64 43 52 Z" fill={hairDark} />
          <ellipse cx="42" cy="46" rx="4" ry="3.2" fill={accent} />
        </g>
      );
    case 'royal_crown':
      return (
        <g>
          <path d="M36 30 C28 48 28 70 34 86 L86 86 C92 70 92 48 84 30 Z" fill={hairDark} />
          <polygon points="44,21 48,8 55,17 60,4 65,17 72,8 76,21" fill="#facc15" />
          <circle cx="60" cy="15" r="2.6" fill="#ec4899" />
        </g>
      );
    case 'star_drills':
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx={30 - i * 2} cy={38 + i * 16} rx={8 - i * 1.2} ry={9} fill={i % 2 === 0 ? hairDark : hair} />
              <ellipse cx={90 + i * 2} cy={38 + i * 16} rx={8 - i * 1.2} ry={9} fill={i % 2 === 0 ? hairDark : hair} />
            </g>
          ))}
          <polygon points="36,18 39,24 45,25 40,29 41,35 36,31 31,35 32,29 27,25 33,24" fill="#facc15" />
          <polygon points="84,18 87,24 93,25 88,29 89,35 84,31 79,35 80,29 75,25 81,24" fill="#facc15" />
        </g>
      );
    case 'curly_bob':
      return (
        <g fill={hairDark}>
          <circle cx="34" cy="36" r="11" />
          <circle cx="86" cy="36" r="11" />
          <circle cx="32" cy="49" r="10" />
          <circle cx="88" cy="49" r="10" />
          <circle cx="38" cy="58" r="8" />
          <circle cx="82" cy="58" r="8" />
        </g>
      );
    case 'wolf_cut':
      return <path d="M35 32 L29 55 L38 50 L36 63 L46 53 L74 53 L84 63 L82 50 L91 55 L85 32 Z" fill={hairDark} />;
    case 'top_knot':
    case 'manbun_beard':
      return (
        <g>
          <ellipse cx="60" cy="10" rx="9" ry="7.5" fill={hairDark} />
          <rect x="52" y="15" width="16" height="4" rx="2" fill={accent} />
        </g>
      );
    case 'dreads':
      return (
        <g stroke={hairDark} strokeWidth="5.4" strokeLinecap="round">
          <line x1="39" y1="30" x2="31" y2="64" />
          <line x1="44" y1="28" x2="39" y2="66" />
          <line x1="76" y1="28" x2="81" y2="66" />
          <line x1="81" y1="30" x2="89" y2="64" />
        </g>
      );
    case 'wavy_beard':
      return <path d="M34 30 C28 40 30 56 38 58 L82 58 C90 56 92 40 86 30 Z" fill={hairDark} />;
    default:
      return null;
  }
};

const RagdollHairFront: React.FC<{
  style: CustomHairStyle;
  hair: string;
  hairDark: string;
  hairHi: string;
  accent: string;
}> = ({ style, hair, hairDark, hairHi, accent }) => {
  switch (style) {
    case 'spiky':
      return (
        <g>
          <path d="M38 35 L31 21 L43 24 L46 8 L56 20 L63 5 L71 20 L83 10 L79 25 L90 21 L82 35 C73 26 47 26 38 35 Z" fill={hair} />
          <path d="M51 20 L62 11 L65 20" fill={hairHi} opacity="0.55" />
        </g>
      );
    case 'flame_spikes':
      return (
        <g>
          <path d="M37 36 L29 19 L40 22 L43 4 L55 18 L61 2 L69 17 L79 4 L80 22 L92 16 L83 36 C74 26 46 26 37 36 Z" fill={hair} />
          <path d="M44 10 L51 18 L61 7 L68 18 L77 10" stroke="#facc15" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    case 'cyber_mohawk':
      return (
        <g>
          <rect x="39" y="27" width="42" height="7" rx="3" fill={hairDark} opacity="0.55" />
          <path d="M49 27 L48 12 L58 6 L68 3 L74 17 L72 28 Z" fill={hair} />
          <path d="M55 24 L66 9 L69 24" fill={accent} opacity="0.85" />
        </g>
      );
    case 'quiff_fade':
    case 'quiff_beard':
      return (
        <g>
          <rect x="39" y="28" width="42" height="7" rx="2" fill={hairDark} opacity="0.5" />
          <path d="M38 31 C36 12 67 6 87 18 C90 22 86 30 82 32 C74 23 48 22 38 31 Z" fill={hair} />
          <path d="M47 16 Q66 11 79 20" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'faux_hawk':
      return (
        <g>
          <rect x="39" y="27" width="42" height="8" rx="3" fill={hairDark} opacity="0.45" />
          <path d="M40 31 C40 16 54 14 60 3 C66 14 80 16 80 31 C71 23 49 23 40 31 Z" fill={hair} />
          <path d="M55 18 L60 9 L65 18" fill={hairHi} opacity="0.55" />
        </g>
      );
    case 'curtain_flow':
      return (
        <g>
          <path d="M36 37 C34 15 58 12 60 22 C62 12 86 15 84 37 C76 26 65 25 60 31 C55 25 44 26 36 37 Z" fill={hair} />
          <path d="M46 21 Q53 16 58 24 M74 21 Q67 16 62 24" stroke={hairHi} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case 'shaggy_bangs':
      return (
        <g>
          <path d="M35 42 C34 14 86 14 85 42 L78 35 L73 41 L66 32 L60 40 L54 32 L47 41 L42 35 Z" fill={hair} />
          <path d="M45 20 Q60 15 75 20" stroke={hairHi} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case 'curly_mop':
      return (
        <g fill={hair}>
          <circle cx="44" cy="24" r="10" />
          <circle cx="56" cy="18" r="11" />
          <circle cx="68" cy="19" r="11" />
          <circle cx="78" cy="25" r="9.5" />
          <circle cx="40" cy="31" r="7" />
          <circle cx="80" cy="31" r="7" />
          <circle cx="56" cy="16" r="4.5" fill={hairHi} opacity="0.5" />
          <circle cx="70" cy="17" r="4.2" fill={hairHi} opacity="0.5" />
        </g>
      );
    case 'buzz_fade':
      return (
        <g>
          <path d="M39 30 C40 16 80 16 81 30 C74 24 46 24 39 30 Z" fill={hairDark} />
          <path d="M43 26 C44 17 76 17 77 26 C70 22 50 22 43 26 Z" fill={hair} />
        </g>
      );
    case 'side_sweep':
    case 'sweep_goatee':
      return (
        <g>
          <path d="M37 36 C34 13 62 9 86 22 C88 26 84 35 80 39 C74 26 52 24 40 39 Z" fill={hair} />
          <path d="M47 18 Q65 13 78 23" stroke={hairHi} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'bowl_cut':
      return (
        <g>
          <path d="M35 36 C34 12 86 12 85 36 C74 34 46 34 35 36 Z" fill={hair} />
          <path d="M43 22 Q60 15 77 22" stroke={hairHi} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.48" />
        </g>
      );
    case 'pomp_stache':
      return (
        <g>
          <rect x="39" y="27" width="42" height="8" rx="2" fill={hairDark} opacity="0.5" />
          <path d="M39 29 C35 8 76 4 86 21 C88 25 84 30 80 30 C72 22 47 22 39 29 Z" fill={hair} />
          <path d="M46 15 Q68 9 80 20" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'fade_stache':
      return (
        <g>
          <rect x="39" y="28" width="42" height="7" rx="2" fill={hairDark} opacity="0.5" />
          <path d="M40 30 L39 19 L50 21 L57 9 L66 19 L76 13 L81 30 C73 24 47 24 40 30 Z" fill={hair} />
        </g>
      );
    case 'wavy_beard':
      return (
        <g>
          <path d="M35 35 C30 12 66 7 90 22 C88 30 83 34 79 34 C68 23 48 25 38 39 Z" fill={hair} />
          <path d="M45 19 Q68 12 82 23" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'wolf_cut':
      return (
        <g>
          <path d="M36 39 C35 15 85 15 84 39 L78 44 L73 30 L64 38 L60 26 L52 38 L45 30 L42 44 Z" fill={hair} />
          <path d="M47 21 Q60 16 73 21" stroke={hairHi} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.48" />
        </g>
      );
    case 'top_knot':
    case 'manbun_beard':
      return (
        <g>
          <path d="M38 34 C39 16 81 16 82 34 C72 25 48 25 38 34 Z" fill={hair} />
          <path d="M46 25 L60 17 L74 25" stroke={hairHi} strokeWidth="2.2" fill="none" opacity="0.5" />
        </g>
      );
    case 'dreads':
      return (
        <g>
          <path d="M38 33 C40 16 80 16 82 33 Z" fill={hair} />
          <rect x="38" y="28" width="44" height="5.5" rx="2.5" fill={accent} />
        </g>
      );
    case 'bow_bob':
      return (
        <g>
          <path d="M35 56 C33 16 87 16 85 56 L77 54 C79 34 73 29 60 30 C47 29 41 34 43 54 Z" fill={hair} />
          {/* Iconic Red Bow from Reference Sheet! */}
          <path d="M60 21 L44 13 L45 27 Z" fill="#ef4444" />
          <path d="M60 21 L76 13 L75 27 Z" fill="#ef4444" />
          <circle cx="60" cy="20" r="4.2" fill="#dc2626" />
          <circle cx="60" cy="20" r="2" fill="#fca5a5" />
        </g>
      );
    case 'blunt_bob':
      return (
        <g>
          <path d="M35 57 C33 16 87 16 85 57 L76 55 C78 34 72 30 60 30 C48 30 42 34 44 55 Z" fill={hair} />
          <path d="M43 24 Q60 18 77 24" stroke={hairHi} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'flick_bob':
      return (
        <g>
          <path d="M34 52 C32 16 88 16 86 52 L93 56 L78 51 C79 34 73 29 60 30 C47 29 41 34 42 51 L27 56 Z" fill={hair} />
          <path d="M48 24 L46 34 M59 23 L59 34 M71 24 L73 34" stroke={hairDark} strokeWidth="2" opacity="0.45" />
        </g>
      );
    case 'pixie_sweep':
      return (
        <g>
          <path d="M35 45 C32 15 80 12 85 37 C86 43 80 49 77 48 C77 32 58 28 40 38 Z" fill={hair} />
          <path d="M45 22 Q64 15 79 26" stroke={hairHi} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'curly_bob':
      return (
        <g>
          <path d="M36 42 C34 15 86 15 84 42 C76 28 44 28 36 42 Z" fill={hair} />
          <circle cx="48" cy="24" r="6" fill={hairHi} opacity="0.45" />
          <circle cx="71" cy="23" r="6" fill={hairHi} opacity="0.45" />
        </g>
      );
    case 'side_locks':
      return (
        <g>
          <path d="M36 48 C34 15 86 15 84 48 L79 44 C78 29 68 26 52 29 C43 31 39 38 36 48 Z" fill={hair} />
          <rect x="35" y="42" width="7" height="32" rx="3.5" fill={hair} />
          <rect x="78" y="42" width="7" height="32" rx="3.5" fill={hair} />
        </g>
      );
    default:
      return (
        <g>
          <path d="M36 41 C35 16 85 16 84 41 C77 30 62 27 48 31 C42 33 39 37 36 41 Z" fill={hair} />
          <path d="M46 22 Q60 17 75 23" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
  }
};

const RagdollBeard: React.FC<{ style: CustomHairStyle; hair: string; hairDark: string }> = ({
  style,
  hair,
  hairDark,
}) => {
  switch (style) {
    case 'quiff_beard':
      return (
        <g>
          <path d="M41 44 C41 60 52 63 60 63 C68 63 79 60 79 44 L74 44 C73 53 67 55 60 55 C53 55 47 53 46 44 Z" fill={hairDark} />
          <path d="M51 49 Q60 45 69 49 Q60 51 51 49 Z" fill={hair} />
        </g>
      );
    case 'manbun_beard':
    case 'wavy_beard':
      return (
        <g>
          <path d="M39 42 C39 62 50 70 60 73 C70 70 81 62 81 42 L74 42 C73 53 67 56 60 56 C53 56 47 53 46 42 Z" fill={hairDark} />
          <path d="M49 48 Q60 44 71 48 Q60 52 49 48 Z" fill={hair} />
        </g>
      );
    case 'pomp_stache':
      return (
        <g>
          <path d="M40 43 C40 60 51 64 60 64 C69 64 80 60 80 43 L74 43 C73 54 67 56 60 56 C53 56 47 54 46 43 Z" fill={hairDark} />
          <path d="M46 49 C47 45 55 44 60 47 C65 44 73 45 74 49 C74 52 70 52 68 49 C64 51 56 51 52 49 C50 52 46 52 46 49 Z" fill={hair} />
        </g>
      );
    case 'fade_stache':
      return <path d="M47 49 C48 45 55 45 60 48 C65 45 72 45 73 49 C72 52 68 52 66 50 C63 51 57 51 54 50 C52 52 48 52 47 49 Z" fill={hairDark} />;
    case 'sweep_goatee':
      return (
        <g>
          <path d="M51 50 Q60 47 69 50 Q60 53 51 50 Z" fill={hairDark} />
          <path d="M53 55 C55 61 65 61 67 55 Z" fill={hairDark} />
        </g>
      );
    default:
      return null;
  }
};

/**
 * 100% EXACT flat-vector jointed ragdoll character matching the 5 readymade heroes in gameplay:
 * tall slender tubular legs, circular knee/elbow/hip pin joints, flat-vector torso shading,
 * rounded-rect comic head, bold hair/beards from all 4 sheets, and layered dresses/outfits!
 */
export const CustomCharacterSvg: React.FC<CustomCharacterSvgProps> = ({
  look = DEFAULT_CUSTOM_LOOK_BOY,
  className = '',
  flipX = false,
  size,
}) => {
  const isGirl = look.gender === 'girl';
  const skin = look.skinTone;
  const hair = look.hairColor;
  const hairDark = darkenHex(hair, 0.68);
  const hairHi = lightenHex(hair, 0.28);
  const shirt = look.shirtColor;
  const shirtDark = darkenHex(shirt, 0.72);
  const shirtHi = lightenHex(shirt, 0.3);
  const pant = look.pantColor;
  const pantDark = darkenHex(pant, 0.7);
  const pantHi = lightenHex(pant, 0.22);
  const shoe = look.shoeColor;
  const shoeDark = darkenHex(shoe, 0.68);

  const s = look.shirtStyle;
  const p = look.pantStyle;
  const sh = look.shoeStyle;

  const isDress = isFullDressStyle(s);
  const isCrop = s === 'crop_bomber' || s === 'varsity_crop';
  const isLongSleeve =
    s === 'tech_hoodie' ||
    s === 'moto_jacket' ||
    s === 'crop_bomber' ||
    s === 'idol_jacket' ||
    s === 'varsity_crop' ||
    s === 'street_bomber' ||
    s === 'ronin_haori';
  const isShorts = p === 'combat_shorts' || p === 'cargo_shorts';
  const isSkirt = p === 'pleated_skirt' || p === 'ruffle_skirt' || p === 'royal_skirt' || p === 'tennis_skirt';
  const bareLowerLeg = isShorts || isSkirt || isDress;

  const shoulderHalf = isGirl ? 18 : 22;
  const waistHalf = isGirl ? 14 : 19;
  const torsoTop = 62;
  const torsoBot = 109;
  const thighW = isGirl ? 12.5 : 15;
  const calfW = isGirl ? 11 : 14;
  const pinColor = isShorts || isSkirt || isDress ? darkenHex(skin, 0.8) : pantDark;

  const renderShoe = (cx: number, isRight: boolean) => {
    const xStart = isRight ? cx - 9 : cx - 17;
    if (sh === 'valkyrie_boots') {
      return (
        <g>
          <rect x={cx - calfW / 2 - 1} y="146" width={calfW + 2} height="30" rx="4" fill={shoeDark} />
          <path d={`M${cx - calfW / 2 - 2} 147 L${cx} 141 L${cx + calfW / 2 + 2} 147 Z`} fill="#eab308" />
          <rect x={xStart} y="173" width="26" height="11" rx="4.5" fill={shoe} />
          <rect x={xStart} y="180" width="26" height="4" rx="2" fill="#eab308" />
        </g>
      );
    }
    if (sh === 'ribbon_heels') {
      return (
        <g>
          <line x1={cx - 6} y1="158" x2={cx + 6} y2="165" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1={cx + 6} y1="158" x2={cx - 6} y2="165" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1={cx - 6} y1="166" x2={cx + 6} y2="173" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1={cx + 6} y1="166" x2={cx - 6} y2="173" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
          <rect x={xStart} y="174" width="25" height="10" rx="4" fill={shoe} />
          <rect x={xStart} y="181" width="25" height="3.2" rx="1.6" fill="#0f172a" />
        </g>
      );
    }
    if (sh === 'combat_boots' || sh === 'platform_boots') {
      const tall = sh === 'platform_boots' ? 24 : 20;
      return (
        <g>
          <rect x={cx - calfW / 2 - 1} y={176 - tall} width={calfW + 2} height={tall} rx="4" fill={shoeDark} />
          <line x1={cx - 5} y1={164} x2={cx + 5} y2={164} stroke={shirtHi} strokeWidth="2" strokeLinecap="round" />
          <line x1={cx - 5} y1={170} x2={cx + 5} y2={170} stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
          <rect x={xStart} y="173" width="26" height="11" rx="4" fill={shoe} />
          <rect x={xStart} y="180" width="26" height="5" rx="2" fill="#0f172a" />
        </g>
      );
    }
    if (sh === 'cyber_high' || sh === 'hightop_kicks') {
      return (
        <g>
          <rect x={cx - calfW / 2 - 1} y="164" width={calfW + 2} height="13" rx="3.5" fill={shirt} />
          <rect x={xStart} y="173" width="26" height="11" rx="4.5" fill={shoe} />
          <rect x={xStart} y="180" width="26" height="4" rx="2" fill={sh === 'cyber_high' ? shirt : '#0f172a'} />
        </g>
      );
    }
    return (
      <g>
        <rect x={xStart} y="174" width="26" height="10" rx="4.5" fill={shoe} />
        <rect x={xStart} y="180.5" width="26" height="3.5" rx="1.8" fill={sh === 'armored_kicks' ? '#eab308' : '#0f172a'} />
      </g>
    );
  };

  const renderSkirtOrDressBottom = () => {
    if (s === 'star_dress') {
      return (
        <g>
          <path d="M44 102 L76 102 L91 142 L29 142 Z" fill={shirt} />
          <path d="M35 120 L85 120 L89 131 L31 131 Z" fill={shirtHi} opacity="0.65" />
          <path d="M40 107 L60 118 L80 107" stroke="#facc15" strokeWidth="2.5" fill="none" />
          <polygon points="60,124 65,131 60,138 55,131" fill="#e0f2fe" />
          <polygon points="44,129 48,135 44,141 40,135" fill={shirtHi} />
          <polygon points="76,129 80,135 76,141 72,135" fill={shirtHi} />
          <path d="M30 139 L90 139" stroke="#facc15" strokeWidth="3.2" />
        </g>
      );
    }
    if (s === 'crimson_gown') {
      return (
        <g>
          <path d="M44 102 L60 102 L60 144 L26 140 Z" fill={shirt} />
          <path d="M60 102 L76 102 L94 140 L60 144 Z" fill="#1e293b" />
          <path d="M27 137 L60 141 L93 137" stroke="#facc15" strokeWidth="2.6" fill="none" />
          <polygon points="45,120 49,126 45,132 41,126" fill="#fda4af" />
          <polygon points="75,120 79,126 75,132 71,126" fill={shirt} />
        </g>
      );
    }
    if (s === 'sun_dress') {
      return (
        <g>
          <path d="M44 102 L76 102 L92 140 L28 140 Z" fill={shirt} />
          <path d="M29 131 L91 131 L92 138 L28 138 Z" fill="#fef08a" />
          <rect x="42" y="100" width="36" height="6" rx="3" fill="#facc15" />
          <circle cx="60" cy="103" r="4" fill="#ffffff" />
        </g>
      );
    }
    if (s === 'valkyrie_suit') {
      return (
        <g>
          <path d="M44 104 L76 104 L88 138 L32 138 Z" fill={pant} />
          <path d="M44 104 L60 138 L76 104 Z" fill="#f8fafc" opacity="0.24" />
          <path d="M33 135 L87 135" stroke="#eab308" strokeWidth="3" />
        </g>
      );
    }
    if (isSkirt) {
      return (
        <g>
          <path
            d="M42 106 L78 106 L89 138 L31 138 Z"
            fill={p === 'tennis_skirt' ? '#f8fafc' : pant}
          />
          {p === 'pleated_skirt' && (
            <>
              {[44, 52, 60, 68, 76].map((px) => (
                <line key={px} x1={px} y1="108" x2={px + (px - 60) * 0.35} y2="137" stroke="#0f172a" strokeOpacity="0.32" strokeWidth="1.8" />
              ))}
              <line x1="32" y1="133" x2="88" y2="133" stroke={shirt} strokeWidth="3" />
            </>
          )}
          {p === 'ruffle_skirt' && (
            <>
              <path d="M36 122 L84 122 L87 130 L33 130 Z" fill={pantHi} />
              <path d="M32 132 L88 132" stroke="#facc15" strokeWidth="2.8" />
            </>
          )}
          {p === 'royal_skirt' && (
            <path d="M31 133 Q45 142 60 133 Q75 142 89 133" fill="none" stroke="#facc15" strokeWidth="3" />
          )}
          {p === 'tennis_skirt' && (
            <>
              <line x1="33" y1="131" x2="87" y2="131" stroke={shirt} strokeWidth="3.5" />
              <line x1="33" y1="135" x2="87" y2="135" stroke="#0f172a" strokeWidth="1.5" />
            </>
          )}
          <rect x="42" y="105" width="36" height="5.5" rx="2" fill="#0f172a" />
        </g>
      );
    }
    return null;
  };

  return (
    <svg
      viewBox="0 0 120 194"
      width={size}
      height={size ? Math.round((size * 194) / 120) : undefined}
      className={className}
      style={flipX ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      {/* Floor shadow */}
      <ellipse cx="60" cy="186" rx="34" ry="5.5" fill="rgba(0,0,0,0.42)" />

      {/* Back cape for Titan Guard / Valkyrie */}
      {(s === 'armor_vest' || s === 'valkyrie_suit') && (
        <path
          d={s === 'valkyrie_suit' ? 'M38 64 L82 64 L96 138 L24 138 Z' : 'M35 64 L85 64 L94 146 L26 146 Z'}
          fill={s === 'valkyrie_suit' ? '#581c87' : '#991b1b'}
          opacity="0.92"
        />
      )}

      {/* Back hair layer */}
      <RagdollHairBack style={look.hairStyle} hair={hair} hairDark={hairDark} hairHi={hairHi} accent={shirt} />

      {/* LONG ARTICULATED TUBULAR RAGDOLL LEGS (exact COLLECT ALL HEROES style with pin joints!) */}
      <g>
        {/* Thighs */}
        <line
          x1="49" y1="108" x2="48" y2="142"
          stroke={isSkirt || isDress || p === 'combat_leggings' ? (p === 'combat_leggings' ? pant : skin) : pant}
          strokeWidth={thighW} strokeLinecap="round"
        />
        <line
          x1="71" y1="108" x2="72" y2="142"
          stroke={isSkirt || isDress || p === 'combat_leggings' ? (p === 'combat_leggings' ? pant : skin) : pant}
          strokeWidth={thighW} strokeLinecap="round"
        />
        {/* Calves */}
        <line
          x1="48" y1="142" x2="48" y2="174"
          stroke={bareLowerLeg && p !== 'combat_leggings' ? skin : pant}
          strokeWidth={calfW} strokeLinecap="round"
        />
        <line
          x1="72" y1="142" x2="72" y2="174"
          stroke={bareLowerLeg && p !== 'combat_leggings' ? skin : pant}
          strokeWidth={calfW} strokeLinecap="round"
        />
        {/* Subtle cel highlights on legs */}
        <line x1="46" y1="114" x2="45.5" y2="138" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="69" y1="114" x2="69.5" y2="138" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="2.6" strokeLinecap="round" />

        {/* Signature round knee joint pins! */}
        <circle cx="48" cy="142" r={isGirl ? 3.2 : 3.7} fill={pinColor} />
        <circle cx="72" cy="142" r={isGirl ? 3.2 : 3.7} fill={pinColor} />

        {/* Bottom Style Specific Gear */}
        {p === 'cargo_joggers' && (
          <g>
            <rect x="37" y="122" width="7" height="12" rx="2" fill={pantHi} />
            <rect x="76" y="122" width="7" height="12" rx="2" fill={pantHi} />
            <rect x="40.5" y="138" width="15" height="9" rx="3" fill="#0f172a" />
            <rect x="64.5" y="138" width="15" height="9" rx="3" fill="#0f172a" />
            <rect x="42" y="140" width="12" height="2" rx="1" fill={shirt} />
            <rect x="66" y="140" width="12" height="2" rx="1" fill={shirt} />
          </g>
        )}
        {p === 'tactical_pants' && (
          <g>
            <rect x="40" y="121" width="17" height="4.5" rx="1.5" fill="#0f172a" />
            <rect x="63" y="121" width="17" height="4.5" rx="1.5" fill="#0f172a" />
            <rect x="41" y="138" width="14" height="10" rx="3" fill="#0f172a" />
            <rect x="65" y="138" width="14" height="10" rx="3" fill="#0f172a" />
            <rect x="40" y="106" width="40" height="6" rx="2" fill="#0f172a" />
            <rect x="55" y="106" width="10" height="6" rx="1" fill="#facc15" />
          </g>
        )}
        {p === 'shin_guards' && (
          <g>
            <rect x="41" y="144" width="14" height="24" rx="3" fill="#0f172a" />
            <rect x="65" y="144" width="14" height="24" rx="3" fill="#0f172a" />
            <rect x="46.5" y="147" width="3" height="18" rx="1" fill="#facc15" />
            <rect x="70.5" y="147" width="3" height="18" rx="1" fill="#facc15" />
          </g>
        )}
        {p === 'ripped_jeans' && (
          <g>
            <rect x="43" y="135" width="10" height="4" rx="1.5" fill={skin} />
            <rect x="67" y="148" width="10" height="3.5" rx="1.5" fill={skin} />
          </g>
        )}
        {p === 'track_pants' && (
          <g stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" opacity="0.8">
            <line x1="41.5" y1="112" x2="41.5" y2="168" />
            <line x1="78.5" y1="112" x2="78.5" y2="168" />
          </g>
        )}
        {p === 'combat_leggings' && (
          <g>
            <line x1="45" y1="112" x2="44" y2="168" stroke={shirt} strokeWidth="3" strokeOpacity="0.6" />
            <line x1="75" y1="112" x2="76" y2="168" stroke={shirt} strokeWidth="3" strokeOpacity="0.6" />
            <rect x="41" y="139" width="14" height="8" rx="2.5" fill="#0f172a" />
            <rect x="65" y="139" width="14" height="8" rx="2.5" fill="#0f172a" />
          </g>
        )}
        {isShorts && (
          <g>
            <path d="M40 105 L80 105 L83 132 L63 132 L60 120 L57 132 L37 132 Z" fill={pant} />
            <rect x="40" y="105" width="40" height="5.5" rx="1.5" fill="#0f172a" />
            <rect x="74" y="114" width="9" height="12" rx="2" fill={pantHi} />
          </g>
        )}

        {/* Shoes / Boots / Heels */}
        {renderShoe(48, false)}
        {renderShoe(72, true)}
      </g>

      {/* Jointed Tubular Arms with circular elbow pin joints! */}
      <g>
        <line x1={60 - shoulderHalf} y1="68" x2={60 - shoulderHalf - 9} y2="88" stroke={isLongSleeve ? (s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : shirtDark) : skin} strokeWidth={isGirl ? 10 : 12} strokeLinecap="round" />
        <line x1={60 - shoulderHalf - 9} y1="88" x2={60 - shoulderHalf - 5} y2="110" stroke={isLongSleeve ? (s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : shirtDark) : skin} strokeWidth={isGirl ? 9.5 : 11} strokeLinecap="round" />
        <line x1={60 + shoulderHalf} y1="68" x2={60 + shoulderHalf + 9} y2="88" stroke={isLongSleeve ? (s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : shirtDark) : skin} strokeWidth={isGirl ? 10 : 12} strokeLinecap="round" />
        <line x1={60 + shoulderHalf + 9} y1="88" x2={60 + shoulderHalf + 5} y2="110" stroke={isLongSleeve ? (s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : shirtDark) : skin} strokeWidth={isGirl ? 9.5 : 11} strokeLinecap="round" />
        {/* Hands */}
        <circle cx={60 - shoulderHalf - 5} cy="111" r={isGirl ? 4.8 : 5.6} fill={skin} />
        <circle cx={60 + shoulderHalf + 5} cy="111" r={isGirl ? 4.8 : 5.6} fill={skin} />
        {/* Joint pins */}
        <circle cx={60 - shoulderHalf - 9} cy="88" r="2.6" fill="rgba(15,23,42,0.38)" />
        <circle cx={60 + shoulderHalf + 9} cy="88" r="2.6" fill="rgba(15,23,42,0.38)" />
      </g>

      {/* Crop midriff */}
      {isCrop && (
        <rect x={60 - waistHalf + 1} y={torsoBot - 16} width={waistHalf * 2 - 2} height="16" rx="4" fill={skin} />
      )}

      {/* Torso / Top / Dress Bodice */}
      <g>
        <path
          d={`M${60 - shoulderHalf} ${torsoTop} L${60 + shoulderHalf} ${torsoTop} L${60 + waistHalf} ${isCrop ? torsoBot - 14 : torsoBot} L${60 - waistHalf} ${isCrop ? torsoBot - 14 : torsoBot} Z`}
          fill={s === 'tech_hoodie' ? '#334155' : shirt}
        />
        {/* Crisp left highlight edge */}
        <rect x={60 - shoulderHalf + 4} y={torsoTop + 4} width="6" height={isCrop ? 26 : 38} rx="3" fill="#ffffff" opacity="0.14" />

        {/* Boy Tops */}
        {s === 'tech_hoodie' && (
          <g>
            <path d={`M${60 - shoulderHalf} 62 L${60 + shoulderHalf} 62 L${60 + shoulderHalf - 3} 80 L${60 - shoulderHalf + 3} 80 Z`} fill={shirt} />
            <line x1="60" y1="62" x2="60" y2="109" stroke={shirtHi} strokeWidth="2.8" />
            <path d="M44 62 L51 84 M76 62 L69 84 M45 76 L75 76" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="56" y="72.5" width="8" height="7" rx="2" fill={shirtHi} />
          </g>
        )}
        {s === 'moto_jacket' && (
          <g>
            <rect x="52" y="62" width="16" height="47" fill="#f8fafc" />
            <line x1="51.5" y1="62" x2="51.5" y2="109" stroke="#facc15" strokeWidth="2.6" />
            <line x1="68.5" y1="62" x2="68.5" y2="109" stroke="#facc15" strokeWidth="2.6" />
            <ellipse cx={60 - shoulderHalf + 1} cy="67" rx="8.5" ry="6" fill="#18181b" />
            <ellipse cx={60 + shoulderHalf - 1} cy="67" rx="8.5" ry="6" fill="#18181b" />
          </g>
        )}
        {s === 'ronin_haori' && (
          <g>
            <rect x="52" y="62" width="16" height="47" fill="#0f172a" />
            <line x1="51" y1="62" x2="51" y2="109" stroke="#facc15" strokeWidth="2.8" />
            <line x1="69" y1="62" x2="69" y2="109" stroke="#facc15" strokeWidth="2.8" />
            <rect x={60 - waistHalf - 1} y="95" width={waistHalf * 2 + 2} height="9" rx="2" fill="#dc2626" />
            <circle cx="60" cy="99.5" r="3.5" fill="#facc15" />
          </g>
        )}
        {s === 'armor_vest' && (
          <g>
            <rect x="43" y="68" width="34" height="17" rx="4" fill={shirtDark} />
            <rect x="46" y="88" width="28" height="17" rx="3" fill="#1e293b" />
            <circle cx="60" cy="76.5" r="5" fill="#38bdf8" />
            <circle cx="60" cy="76.5" r="2.2" fill="#e0f2fe" />
            <ellipse cx={60 - shoulderHalf + 1} cy="67" rx="9" ry="6.5" fill="#eab308" />
            <ellipse cx={60 + shoulderHalf - 1} cy="67" rx="9" ry="6.5" fill="#eab308" />
          </g>
        )}
        {s === 'varsity_jersey' && (
          <g>
            <rect x="40" y="74" width="40" height="7" fill={shirtHi} opacity="0.9" />
            <text x="60" y="99" textAnchor="middle" fill="#f8fafc" fontSize="19" fontWeight="900" fontFamily="sans-serif">7</text>
          </g>
        )}
        {s === 'street_bomber' && (
          <g>
            <rect x="50" y="62" width="20" height="47" fill="#18181b" />
            <path d="M51 64 Q60 80 69 64" fill="none" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="60" cy="76" r="3.2" fill="#facc15" />
            <rect x="43" y="70" width="5" height="9" rx="1" fill="#facc15" />
          </g>
        )}

        {/* Girl Dresses & Stylish Tops */}
        {s === 'star_dress' && (
          <g>
            <ellipse cx={60 - shoulderHalf} cy="67" rx="7.5" ry="5.5" fill={shirtHi} />
            <ellipse cx={60 + shoulderHalf} cy="67" rx="7.5" ry="5.5" fill={shirtHi} />
            <path d="M50 62 L70 62 L60 76 Z" fill={skin} />
            <polygon points="60,79 65,86 60,93 55,86" fill="#e0f2fe" />
            <rect x={60 - waistHalf - 1} y="97" width={waistHalf * 2 + 2} height="6" rx="2" fill="#facc15" />
            <circle cx="60" cy="100" r="4" fill="#fef08a" />
          </g>
        )}
        {s === 'crimson_gown' && (
          <g>
            <rect x="60" y="62" width={shoulderHalf} height="42" fill="#1e293b" />
            <path d={`M${60 - shoulderHalf - 2} 62 L${60 + shoulderHalf + 2} 62 L60 71 Z`} fill="#f8fafc" />
            <rect x={60 - waistHalf - 1} y="96" width={waistHalf * 2 + 2} height="7" rx="2" fill="#facc15" />
            <polygon points="60,82 65,88 60,94 55,88" fill="#fda4af" />
          </g>
        )}
        {s === 'sun_dress' && (
          <g>
            <path d="M44 62 Q60 74 76 62" fill={skin} />
            <ellipse cx={60 - shoulderHalf} cy="69" rx="6.5" ry="4.5" fill="#fef08a" />
            <ellipse cx={60 + shoulderHalf} cy="69" rx="6.5" ry="4.5" fill="#fef08a" />
            <rect x="46" y="76" width="28" height="4" rx="2" fill="#fef08a" opacity="0.85" />
          </g>
        )}
        {s === 'valkyrie_suit' && (
          <g>
            <path d="M53 62 L67 62 L64 106 L56 106 Z" fill="#f8fafc" />
            <ellipse cx={60 - shoulderHalf} cy="66" rx="8.5" ry="5.5" fill="#facc15" />
            <ellipse cx={60 + shoulderHalf} cy="66" rx="8.5" ry="5.5" fill="#facc15" />
            <rect x={60 - waistHalf - 1} y="98" width={waistHalf * 2 + 2} height="6" rx="2" fill="#facc15" />
            <polygon points="60,79 65,86 60,93 55,86" fill="#38bdf8" />
          </g>
        )}
        {s === 'crop_bomber' && (
          <g>
            <rect x="53" y="62" width="14" height="33" fill="#1e293b" />
            <path d="M60 72 L52 67 L53 76 Z M60 72 L68 67 L67 76 Z" fill="#facc15" />
            <rect x={60 - waistHalf - 1} y="90" width={waistHalf * 2 + 2} height="5.5" rx="2" fill={shirtDark} />
          </g>
        )}
        {s === 'kunoichi_top' && (
          <g>
            <path d="M44 62 L60 88 L76 62" stroke="#f8fafc" strokeWidth="3.5" fill="none" />
            <rect x={60 - waistHalf - 1} y="96" width={waistHalf * 2 + 2} height="9" rx="2" fill="#0f172a" />
            <rect x="55" y="95" width="10" height="11" rx="2" fill="#2dd4bf" />
          </g>
        )}
        {s === 'idol_jacket' && (
          <g>
            <rect x="52" y="62" width="16" height="47" fill="#1e293b" />
            <polygon points="60,75 66,84 60,93 54,84" fill="#38bdf8" />
            <rect x={60 - waistHalf - 1} y="100" width={waistHalf * 2 + 2} height="4.5" rx="1.5" fill="#facc15" />
          </g>
        )}
        {s === 'varsity_crop' && (
          <g>
            <rect x="51" y="62" width="18" height="33" fill="#18181b" />
            <rect x="44" y="70" width="5" height="9" rx="1" fill="#f8fafc" />
            <rect x={60 - waistHalf - 1} y="90" width={waistHalf * 2 + 2} height="5" fill="#18181b" />
          </g>
        )}
      </g>

      {/* Skirt / Full Dress Flare Layer */}
      {renderSkirtOrDressBottom()}

      {/* Neck & Borderless Rounded-Rect Ragdoll Head */}
      <rect x="54" y="52" width="12" height="12" rx="4" fill={darkenHex(skin, 0.85)} />
      <circle cx="39" cy="40" r="4.2" fill={skin} />
      <circle cx="81" cy="40" r="4.2" fill={skin} />
      <rect x="40" y="20" width="40" height="38" rx={isGirl ? 16 : 13} fill={skin} />

      {/* Face (crisp comic eyes matching in-game ragdolls) */}
      <g>
        <ellipse cx="51" cy="40" rx="4.4" ry={isGirl ? 4.8 : 4.0} fill="#ffffff" />
        <ellipse cx="69" cy="40" rx="4.4" ry={isGirl ? 4.8 : 4.0} fill="#ffffff" />
        <circle cx="52" cy="40.2" r="2.4" fill="#0f172a" />
        <circle cx="70" cy="40.2" r="2.4" fill="#0f172a" />
        <circle cx="53" cy="38.8" r="1" fill="#ffffff" />
        <circle cx="71" cy="38.8" r="1" fill="#ffffff" />
        {isGirl && (
          <g stroke="#0f172a" strokeWidth="1.9" strokeLinecap="round">
            <line x1="46" y1="36" x2="55" y2="35.5" />
            <line x1="65" y1="35.5" x2="74" y2="36" />
          </g>
        )}
        <line x1="46" y1="32.5" x2="55" y2="34" stroke={hairDark} strokeWidth={isGirl ? 1.8 : 2.6} strokeLinecap="round" />
        <line x1="65" y1="34" x2="74" y2="32.5" stroke={hairDark} strokeWidth={isGirl ? 1.8 : 2.6} strokeLinecap="round" />
        {isGirl && (
          <>
            <ellipse cx="45" cy="46.5" rx="3.3" ry="1.6" fill="#fb7185" opacity="0.5" />
            <ellipse cx="75" cy="46.5" rx="3.3" ry="1.6" fill="#fb7185" opacity="0.5" />
          </>
        )}
        <path d="M54.5 49 Q60 52.5 65.5 49" fill="none" stroke={isGirl ? '#be123c' : '#7c2d12'} strokeWidth="2.1" strokeLinecap="round" />
      </g>

      {/* Beard/Mustache (for reference Boy hair+beard combos) */}
      <RagdollBeard style={look.hairStyle} hair={hair} hairDark={hairDark} />

      {/* Front hair */}
      <RagdollHairFront style={look.hairStyle} hair={hair} hairDark={hairDark} hairHi={hairHi} accent={shirt} />
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* Vibrant Flat-Vector Ragdoll Outfit Card (matches COLLECT ALL HEROES!)      */
/* -------------------------------------------------------------------------- */

interface SignatureOutfitCardArtProps {
  outfit: SignatureOutfitDef;
  skinTone: string;
  className?: string;
}

export const SignatureOutfitCardArt: React.FC<SignatureOutfitCardArtProps> = ({
  outfit,
  skinTone,
  className = '',
}) => {
  const look: CustomCharacterConfig = {
    gender: outfit.gender,
    skinTone,
    hairStyle: outfit.hairStyle,
    hairColor: outfit.hairColor,
    shirtStyle: outfit.shirtStyle,
    shirtColor: outfit.shirtColor,
    pantStyle: outfit.pantStyle,
    pantColor: outfit.pantColor,
    shoeStyle: outfit.shoeStyle,
    shoeColor: outfit.shoeColor,
  };

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: outfit.backdropHex }}
    >
      {/* Flat-vector diagonal stripe & star arena backdrop (zero blur, zero anime!) */}
      <svg
        viewBox="0 0 140 190"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <polygon points="0,120 140,15 140,56 0,162" fill={outfit.stripeHex} opacity="0.45" />
        <polygon points="0,165 140,60 140,86 0,190" fill={outfit.accentHex} opacity="0.24" />
        <polygon points="18,22 21,29 28,30 22,35 24,42 18,38 12,42 14,35 8,30 15,29" fill="#ffffff" opacity="0.32" />
        <polygon points="116,44 119,50 125,51 120,55 122,61 116,57 110,61 112,55 107,51 113,50" fill={outfit.accentHex} opacity="0.65" />
        <rect x="0" y="148" width="140" height="42" fill="#090d16" opacity="0.45" />
        <line x1="0" y1="148" x2="140" y2="148" stroke={outfit.accentHex} strokeWidth="2" opacity="0.65" />
      </svg>

      {/* Exact matching Ragdoll Character */}
      <div className="relative z-10 -mt-3 transition-transform duration-200 group-hover:scale-105">
        <CustomCharacterSvg look={look} size={96} />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Individual Visual Thumbnail Cards (Matches Reference Hairstyle Sheets!)    */
/* -------------------------------------------------------------------------- */

export type OutfitThumbCategory = 'hair' | 'shirt' | 'pant' | 'shoe';

interface OutfitItemThumbSvgProps {
  category: OutfitThumbCategory;
  styleId: string;
  color: string;
  gender: CustomGender;
  size?: number;
}

export const OutfitItemThumbSvg: React.FC<OutfitItemThumbSvgProps> = ({
  category,
  styleId,
  color,
  size = 46,
}) => {
  const dark = darkenHex(color, 0.68);
  const hi = lightenHex(color, 0.3);

  if (category === 'hair') {
    const h = styleId as CustomHairStyle;
    // Reuse the EXACT same ragdoll hair & beard components inside a clean centered head crop!
    return (
      <svg viewBox="20 0 80 78" width={size} height={size} aria-hidden="true">
        <RagdollHairBack style={h} hair={color} hairDark={dark} hairHi={hi} accent="#38bdf8" />
        <rect x="54" y="52" width="12" height="12" rx="4" fill="#e2a878" opacity="0.6" />
        <circle cx="39" cy="40" r="4.2" fill="#f4c29f" />
        <circle cx="81" cy="40" r="4.2" fill="#f4c29f" />
        <rect x="40" y="20" width="40" height="38" rx="15" fill="#f4c29f" />
        <RagdollBeard style={h} hair={color} hairDark={dark} />
        <RagdollHairFront style={h} hair={color} hairDark={dark} hairHi={hi} accent="#38bdf8" />
      </svg>
    );
  }

  if (category === 'shirt') {
    const s = styleId as CustomShirtStyle;
    const isDress = isFullDressStyle(s);
    const crop = s === 'crop_bomber' || s === 'varsity_crop';
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        {s !== 'armor_vest' && (
          <>
            <path d="M18 12 L6 26 L12 34 L20 25 Z" fill={s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : dark} />
            <path d="M46 12 L58 26 L52 34 L44 25 Z" fill={s === 'crop_bomber' || s === 'moto_jacket' ? '#1e293b' : s === 'varsity_crop' ? '#f8fafc' : dark} />
          </>
        )}
        {isDress ? (
          <>
            <path d="M18 12 L46 12 L42 32 L54 56 L10 56 L22 32 Z" fill={color} />
            <rect x="20" y="30" width="24" height="5" rx="2" fill="#facc15" />
            {s === 'crimson_gown' && <path d="M32 12 L46 12 L42 32 L54 56 L32 56 Z" fill="#1e293b" />}
            {s === 'star_dress' && <polygon points="32,39 37,46 32,53 27,46" fill="#e0f2fe" />}
            {s === 'sun_dress' && <rect x="11" y="49" width="42" height="5" fill="#fef08a" />}
            {s === 'valkyrie_suit' && (
              <>
                <ellipse cx="17" cy="14" rx="6" ry="4" fill="#facc15" />
                <ellipse cx="47" cy="14" rx="6" ry="4" fill="#facc15" />
              </>
            )}
          </>
        ) : (
          <>
            <path d={crop ? 'M18 12 L46 12 L42 40 L22 40 Z' : 'M17 12 L47 12 L43 52 L21 52 Z'} fill={s === 'tech_hoodie' ? '#334155' : color} />
            {s === 'tech_hoodie' && (
              <>
                <rect x="18" y="12" width="28" height="16" fill={color} />
                <line x1="32" y1="12" x2="32" y2="52" stroke={hi} strokeWidth="2.4" />
              </>
            )}
            {s === 'moto_jacket' && <rect x="27" y="12" width="10" height="40" fill="#f8fafc" />}
            {s === 'ronin_haori' && (
              <>
                <rect x="27" y="12" width="10" height="40" fill="#0f172a" />
                <rect x="20" y="40" width="24" height="7" rx="2" fill="#dc2626" />
              </>
            )}
            {s === 'armor_vest' && <circle cx="32" cy="27" r="5" fill="#38bdf8" />}
            {s === 'varsity_jersey' && <text x="32" y="40" textAnchor="middle" fill="#f8fafc" fontSize="18" fontWeight="900">7</text>}
            {s === 'street_bomber' && <rect x="26" y="12" width="12" height="40" fill="#18181b" />}
            {s === 'crop_bomber' && <rect x="27" y="12" width="10" height="28" fill="#1e293b" />}
            {s === 'kunoichi_top' && <rect x="20" y="41" width="24" height="8" rx="2" fill="#0f172a" />}
            {s === 'idol_jacket' && <polygon points="32,22 38,32 32,42 26,32" fill="#38bdf8" />}
          </>
        )}
      </svg>
    );
  }

  if (category === 'pant') {
    const p = styleId as CustomPantStyle;
    const isSkirt = p === 'pleated_skirt' || p === 'ruffle_skirt' || p === 'royal_skirt' || p === 'tennis_skirt';
    const isShorts = p === 'combat_shorts' || p === 'cargo_shorts';
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        {isSkirt ? (
          <>
            <path d="M18 14 L46 14 L54 49 L10 49 Z" fill={p === 'tennis_skirt' ? '#f8fafc' : color} />
            <line x1="12" y1="43" x2="52" y2="43" stroke={p === 'royal_skirt' ? '#facc15' : '#ec4899'} strokeWidth="3.2" />
            <rect x="18" y="14" width="28" height="5" fill="#0f172a" />
          </>
        ) : (
          <>
            <path d={isShorts ? 'M18 12 L46 12 L49 38 L34 38 L32 27 L30 38 L15 38 Z' : 'M18 12 L46 12 L48 54 L35 54 L32 28 L29 54 L16 54 Z'} fill={color} />
            <rect x="18" y="12" width="28" height="5" fill="#0f172a" />
            {(p === 'cargo_joggers' || p === 'cargo_shorts') && (
              <>
                <rect x="11" y="24" width="7" height="10" rx="1.5" fill={hi} />
                <rect x="46" y="24" width="7" height="10" rx="1.5" fill={hi} />
              </>
            )}
            {p === 'shin_guards' && (
              <>
                <rect x="17" y="34" width="12" height="18" rx="2" fill="#0f172a" stroke="#facc15" strokeWidth="1.5" />
                <rect x="35" y="34" width="12" height="18" rx="2" fill="#0f172a" stroke="#facc15" strokeWidth="1.5" />
              </>
            )}
            {p === 'track_pants' && (
              <>
                <line x1="19" y1="18" x2="18" y2="52" stroke="#f8fafc" strokeWidth="2.4" />
                <line x1="45" y1="18" x2="46" y2="52" stroke="#f8fafc" strokeWidth="2.4" />
              </>
            )}
          </>
        )}
      </svg>
    );
  }

  // Shoes
  const sh = styleId as CustomShoeStyle;
  const tall = sh === 'combat_boots' || sh === 'platform_boots' || sh === 'valkyrie_boots' || sh === 'cyber_high' || sh === 'hightop_kicks';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      {sh === 'ribbon_heels' && (
        <>
          <line x1="20" y1="16" x2="34" y2="26" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="34" y1="16" x2="20" y2="26" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      <path
        d={
          sh === 'valkyrie_boots'
            ? 'M18 10 L35 10 L37 37 L54 41 L54 50 L15 50 Z'
            : tall
              ? 'M16 18 L34 18 L36 36 L55 40 L55 50 L14 50 Z'
              : 'M14 32 L34 32 L56 39 L56 50 L14 50 Z'
        }
        fill={color}
      />
      <rect
        x="13"
        y="45"
        width="44"
        height={sh === 'platform_boots' ? 9 : 5.5}
        rx="2"
        fill={sh === 'cyber_high' ? '#2dd4bf' : sh === 'valkyrie_boots' || sh === 'armored_kicks' ? '#eab308' : '#0f172a'}
      />
    </svg>
  );
};

interface ReadymadeFullBodySvgProps {
  heroId: Exclude<AvengerHeroId, 'custom'>;
  className?: string;
  flipX?: boolean;
  size?: number;
}

/**
 * Full-body flat-vector jointed ragdoll portraits of the 5 Readymade Heroes.
 */
export const ReadymadeFullBodySvg: React.FC<ReadymadeFullBodySvgProps> = ({
  heroId,
  className = '',
  flipX = false,
  size,
}) => {
  return (
    <svg
      viewBox="0 0 120 194"
      width={size}
      height={size ? Math.round((size * 194) / 120) : undefined}
      className={className}
      style={flipX ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="186" rx="34" ry="5.5" fill="rgba(0,0,0,0.36)" />

      {heroId === 'trident' && (
        <g>
          <rect x="40" y="108" width="15" height="66" rx="6" fill="#5fd618" />
          <rect x="65" y="108" width="15" height="66" rx="6" fill="#5fd618" />
          <circle cx="47.5" cy="142" r="3.6" fill="#2e7d0c" />
          <circle cx="72.5" cy="142" r="3.6" fill="#2e7d0c" />
          <rect x="38" y="152" width="19" height="31" rx="4" fill="#ea8a1e" />
          <rect x="63" y="152" width="19" height="31" rx="4" fill="#ea8a1e" />
          <line x1="28" y1="68" x2="22" y2="108" stroke="#eab676" strokeWidth="12" strokeLinecap="round" />
          <line x1="92" y1="68" x2="98" y2="108" stroke="#eab676" strokeWidth="12" strokeLinecap="round" />
          <path d="M34 62 L86 62 L78 112 L42 112 Z" fill="#eab676" />
          <ellipse cx="34" cy="67" rx="10" ry="8" fill="#ea8a1e" />
          <ellipse cx="86" cy="67" rx="10" ry="8" fill="#ea8a1e" />
          <rect x="40" y="106" width="40" height="9" rx="3" fill="#f97316" />
          <circle cx="60" cy="110.5" r="4" fill="#fde047" />
          <rect x="40" y="21" width="40" height="37" rx="13" fill="#eab676" />
          <path d="M36 42 C36 16 84 16 84 42 C80 28 40 28 36 42 Z" fill="#451a03" />
          <path d="M40 44 L80 44 C78 60 66 64 60 64 C54 64 42 60 40 44 Z" fill="#451a03" />
          <rect x="44" y="34" width="13" height="6.5" rx="2" fill="#0f172a" />
          <rect x="63" y="34" width="13" height="6.5" rx="2" fill="#0f172a" />
          <line x1="104" y1="30" x2="104" y2="176" stroke="#facc15" strokeWidth="4" />
          <path d="M94 34 L94 18 M104 34 L104 12 M114 34 L114 18 M94 34 L114 34" stroke="#facc15" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'ember' && (
        <g>
          <rect x="44" y="122" width="12" height="60" rx="5" fill="#f8d2ba" />
          <rect x="64" y="122" width="12" height="60" rx="5" fill="#f8d2ba" />
          <circle cx="50" cy="144" r="3" fill="#d4946a" />
          <circle cx="70" cy="144" r="3" fill="#d4946a" />
          <rect x="42" y="156" width="16" height="27" rx="4" fill="#b45309" />
          <rect x="62" y="156" width="16" height="27" rx="4" fill="#b45309" />
          <line x1="34" y1="68" x2="26" y2="108" stroke="#f8d2ba" strokeWidth="10" strokeLinecap="round" />
          <line x1="86" y1="68" x2="94" y2="108" stroke="#f8d2ba" strokeWidth="10" strokeLinecap="round" />
          <path d="M36 62 L84 62 L74 96 L88 134 L32 134 L46 96 Z" fill="#0284c7" />
          <path d="M40 76 L80 76 L74 90 L46 90 Z" fill="#38bdf8" opacity="0.7" />
          <path d="M38 112 L82 112 L86 126 L34 126 Z" fill="#38bdf8" opacity="0.55" />
          <path d="M34 62 C32 18 88 18 86 62 Z" fill="#e2e8f0" />
          <rect x="41" y="21" width="38" height="36" rx="14" fill="#f8d2ba" />
          <path d="M38 38 C38 16 82 16 82 38 C74 26 46 26 38 38 Z" fill="#f1f5f9" />
          <circle cx="51" cy="40" r="3.5" fill="#0f172a" />
          <circle cx="69" cy="40" r="3.5" fill="#0f172a" />
          <path d="M54 48 Q60 52 66 48" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="88" cy="54" r="7" fill="#f59e0b" />
          <path d="M95 53 L109 49 L104 59 Z" fill="#f97316" />
        </g>
      )}

      {heroId === 'crimson' && (
        <g>
          <rect x="40" y="108" width="15" height="68" rx="6" fill="#dc2626" />
          <rect x="65" y="108" width="15" height="68" rx="6" fill="#dc2626" />
          <circle cx="47.5" cy="142" r="3.6" fill="#991b1b" />
          <circle cx="72.5" cy="142" r="3.6" fill="#991b1b" />
          <rect x="38" y="168" width="19" height="15" rx="4" fill="#451a03" />
          <rect x="63" y="168" width="19" height="15" rx="4" fill="#451a03" />
          <line x1="28" y1="68" x2="22" y2="108" stroke="#f5c4a1" strokeWidth="12" strokeLinecap="round" />
          <line x1="92" y1="68" x2="98" y2="108" stroke="#f5c4a1" strokeWidth="12" strokeLinecap="round" />
          <path d="M33 62 L87 62 L80 112 L40 112 Z" fill="#facc15" />
          <rect x="38" y="105" width="44" height="9" rx="2" fill="#451a03" />
          <circle cx="60" cy="109.5" r="5.5" fill="#ef4444" />
          <rect x="36" y="42" width="6" height="22" rx="2" fill="#1e293b" transform="rotate(-18 39 52)" />
          <rect x="78" y="42" width="6" height="22" rx="2" fill="#1e293b" transform="rotate(18 81 52)" />
          <rect x="41" y="20" width="38" height="38" rx="12" fill="#dc2626" />
          <ellipse cx="50" cy="39" rx="7" ry="9" fill="#0f172a" />
          <ellipse cx="70" cy="39" rx="7" ry="9" fill="#0f172a" />
          <ellipse cx="50" cy="39" rx="3.5" ry="2.2" fill="#ffffff" />
          <ellipse cx="70" cy="39" rx="3.5" ry="2.2" fill="#ffffff" />
        </g>
      )}

      {heroId === 'jester' && (
        <g>
          <rect x="42" y="122" width="13" height="60" rx="5" fill="#dc2626" />
          <rect x="65" y="122" width="13" height="60" rx="5" fill="#0ea5e9" />
          <circle cx="48.5" cy="144" r="3" fill="#0f172a" opacity="0.4" />
          <circle cx="71.5" cy="144" r="3" fill="#0f172a" opacity="0.4" />
          <rect x="40" y="168" width="17" height="15" rx="4" fill="#1e293b" />
          <rect x="63" y="168" width="17" height="15" rx="4" fill="#1e293b" />
          <line x1="34" y1="68" x2="26" y2="108" stroke="#fde2d2" strokeWidth="10" strokeLinecap="round" />
          <line x1="86" y1="68" x2="94" y2="108" stroke="#fde2d2" strokeWidth="10" strokeLinecap="round" />
          <path d="M36 62 L60 62 L60 98 L44 98 Z" fill="#dc2626" />
          <path d="M60 62 L84 62 L76 98 L60 98 Z" fill="#0ea5e9" />
          <rect x="44" y="96" width="32" height="12" fill="#fde2d2" />
          <path d="M44 108 L60 108 L60 130 L34 130 Z" fill="#dc2626" />
          <path d="M60 108 L76 108 L86 130 L60 130 Z" fill="#0ea5e9" />
          <path d="M37 32 L18 58 L30 62 Z" fill="#f472b6" />
          <path d="M83 32 L102 58 L90 62 Z" fill="#38bdf8" />
          <rect x="41" y="21" width="38" height="36" rx="14" fill="#fde2d2" />
          <path d="M39 38 C39 17 81 17 81 38 C74 26 46 26 39 38 Z" fill="#fde047" />
          <rect x="45" y="34" width="30" height="11" rx="5" fill="#0f172a" />
          <circle cx="53" cy="39.5" r="2.8" fill="#ffffff" />
          <circle cx="67" cy="39.5" r="2.8" fill="#ffffff" />
          <path d="M53 50 Q60 54 67 50" stroke="#dc2626" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'ratmech' && (
        <g>
          <rect x="41" y="108" width="15" height="68" rx="6" fill="#ef4444" />
          <rect x="64" y="108" width="15" height="68" rx="6" fill="#0ea5e9" />
          <circle cx="48.5" cy="142" r="3.6" fill="#991b1b" />
          <circle cx="71.5" cy="142" r="3.6" fill="#0369a1" />
          <rect x="38" y="168" width="20" height="15" rx="4" fill="#334155" />
          <rect x="62" y="168" width="20" height="15" rx="4" fill="#334155" />
          <line x1="28" y1="68" x2="22" y2="108" stroke="#fef2f2" strokeWidth="12" strokeLinecap="round" />
          <line x1="92" y1="68" x2="98" y2="108" stroke="#fef2f2" strokeWidth="12" strokeLinecap="round" />
          <rect x="36" y="62" width="48" height="50" rx="14" fill="#7ed932" />
          <rect x="43" y="72" width="34" height="5" rx="2.5" fill="#ef4444" />
          <rect x="43" y="84" width="34" height="5" rx="2.5" fill="#ef4444" />
          <circle cx="34" cy="67" r="9.5" fill="#ef4444" />
          <circle cx="86" cy="67" r="9.5" fill="#ef4444" />
          <circle cx="39" cy="22" r="10" fill="#64748b" />
          <circle cx="81" cy="22" r="10" fill="#64748b" />
          <circle cx="39" cy="22" r="5" fill="#f9a8d4" />
          <circle cx="81" cy="22" r="5" fill="#f9a8d4" />
          <rect x="41" y="21" width="38" height="36" rx="14" fill="#7ed932" />
          <polygon points="36,24 60,4 84,24" fill="#64748b" />
          <circle cx="52" cy="39" r="5.5" fill="#ffffff" />
          <circle cx="68" cy="39" r="5.5" fill="#ffffff" />
          <circle cx="53" cy="39" r="2.4" fill="#0f172a" />
          <circle cx="69" cy="39" r="2.4" fill="#0f172a" />
          <rect x="49" y="48" width="22" height="7" rx="3" fill="#0f172a" />
          <rect x="52" y="49" width="4" height="4" fill="#ffffff" />
          <rect x="58" y="49" width="4" height="4" fill="#ffffff" />
          <rect x="64" y="49" width="4" height="4" fill="#ffffff" />
        </g>
      )}
    </svg>
  );
};
