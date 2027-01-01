import React from 'react';
import type { AvengerHeroId } from '../config/avengersConfig';
import {
  DEFAULT_CUSTOM_LOOK_BOY,
  darkenHex,
  isBareLegPantStyle,
  lightenHex,
  type CustomCharacterConfig,
  type CustomGender,
  type CustomHairStyle,
  type CustomPantStyle,
  type CustomShirtStyle,
  type CustomShoeStyle,
  type SignatureOutfitDef,
} from '../config/customCharacter';

const INK = '#0a0f1c';

interface CustomCharacterSvgProps {
  look?: CustomCharacterConfig;
  className?: string;
  flipX?: boolean;
  size?: number;
}

/* -------------------------------------------------------------------------- */
/* HAIR BACK / FRONT / BEARD — Ink-Outlined Layered Comic Cel Style (40 cuts) */
/* Head origin: center (60, 38), box roughly x:[38..82], y:[18..58]           */
/* -------------------------------------------------------------------------- */

const RagdollHairBack: React.FC<{
  style: CustomHairStyle;
  hair: string;
  hairDark: string;
  hairHi: string;
  accent: string;
}> = ({ style, hair, hairDark, hairHi, accent }) => {
  switch (style) {
    case 'samurai_topknot':
    case 'manbun_beard':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <ellipse cx="60" cy="9.5" rx="9.5" ry="7.8" fill={hairDark} />
          <path d="M55 6 Q60 3 65 7" fill="none" stroke={hairHi} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <rect x="51.5" y="14" width="17" height="4.8" rx="2.2" fill={accent} />
        </g>
      );
    case 'dreadlocks':
    case 'blue_dreads': {
      const long = style === 'blue_dreads';
      return (
        <g stroke={INK} strokeWidth="1.9" strokeLinecap="round">
          {[
            [38, 28, 26, long ? 64 : 56],
            [43, 27, 34, long ? 70 : 61],
            [77, 27, 86, long ? 70 : 61],
            [82, 28, 94, long ? 64 : 56],
          ].map(([x1, y1, x2, y2], idx) => (
            <g key={idx}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="8.2" />
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={idx % 2 === 0 ? hairDark : hair} strokeWidth="4.8" />
            </g>
          ))}
        </g>
      );
    }
    case 'mullet':
    case 'wolf_fade':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path
            d="M35 34 L25 56 L36 53 L34 65 L48 56 L72 56 L86 65 L84 53 L95 56 L85 34 Z"
            fill={hairDark}
          />
          <path d="M31 53 L36 44 M89 53 L84 44" stroke={hairHi} strokeWidth="1.8" opacity="0.45" />
        </g>
      );
    case 'bandana_wrap':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M38 33 L21 43 L28 49 L40 39 Z" fill="#1d4ed8" />
          <path d="M38 36 L23 52 L31 56 L42 42 Z" fill="#2563eb" />
        </g>
      );
    case 'high_pony':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M44 26 C20 16 10 42 20 74 C29 60 35 45 43 35 Z" fill={hairDark} />
          <path d="M42 28 C25 27 19 45 23 64 C30 52 36 40 43 33 Z" fill={hair} stroke="none" />
          <path d="M31 32 Q24 44 25 55" stroke={hairHi} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.65" />
          <ellipse cx="42.5" cy="27" rx="5.2" ry="4.2" fill={accent} />
        </g>
      );
    case 'side_pony':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M77 25 C98 26 106 49 95 81 C88 73 83 61 79 44 Z" fill={hairDark} />
          <path d="M78 28 C91 33 95 52 91 71 C86 63 82 51 78 39 Z" fill={hair} stroke="none" />
          <path d="M88 36 Q93 48 91 60" stroke={hairHi} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.6" />
          <ellipse cx="77" cy="27" rx="4.6" ry="3.8" fill={accent} />
        </g>
      );
    case 'twin_pigtails':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M39 27 C19 20 12 42 20 69 C28 58 33 43 39 36 Z" fill={hairDark} />
          <path d="M81 27 C101 20 108 42 100 69 C92 58 87 43 81 36 Z" fill={hairDark} />
          <path d="M38 29 C25 28 20 44 24 60 C29 51 33 41 39 35 Z" fill={hair} stroke="none" />
          <path d="M82 29 C95 28 100 44 96 60 C91 51 87 41 81 35 Z" fill={hair} stroke="none" />
          <circle cx="39" cy="28" r="4.4" fill={accent} />
          <circle cx="81" cy="28" r="4.4" fill={accent} />
        </g>
      );
    case 'twin_tails_low':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M40 36 C23 40 17 59 24 79 C31 70 36 55 41 44 Z" fill={hairDark} />
          <path d="M80 36 C97 40 103 59 96 79 C89 70 84 55 79 44 Z" fill={hairDark} />
          <circle cx="40" cy="39" r="4" fill={accent} />
          <circle cx="80" cy="39" r="4" fill={accent} />
        </g>
      );
    case 'long_braids':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M42 36 C31 46 27 64 31 85 L40 82 C38 64 41 50 46 40 Z" fill={hairDark} />
          <path d="M78 36 C89 46 93 64 89 85 L80 82 C82 64 79 50 74 40 Z" fill={hairDark} />
          {[47, 56, 65].map((by) => (
            <g key={by} stroke={hairHi} strokeWidth="2.2" strokeLinecap="round">
              <line x1="30" y1={by} x2="39" y2={by + 3} />
              <line x1="90" y1={by} x2="81" y2={by + 3} />
            </g>
          ))}
          <rect x="29" y="72" width="11.5" height="4.8" rx="2" fill={accent} />
          <rect x="79.5" y="72" width="11.5" height="4.8" rx="2" fill={accent} />
        </g>
      );
    case 'space_braids':
      return (
        <g stroke={INK} strokeWidth="1.9">
          {[32, 46, 60].map((cy, i) => (
            <g key={cy}>
              <circle cx={34 - i * 2} cy={cy} r={8.2 - i * 0.8} fill={hair} />
              <circle cx={86 + i * 2} cy={cy} r={8.2 - i * 0.8} fill={hair} />
              <rect x={28 - i * 2} y={cy + 5.5} width="12" height="3.2" rx="1.5" fill={accent} />
              <rect x={80 + i * 2} y={cy + 5.5} width="12" height="3.2" rx="1.5" fill={accent} />
            </g>
          ))}
        </g>
      );
    case 'messy_bun':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="60" cy="11" r="11" fill={hairDark} />
          <circle cx="54" cy="14" r="5.5" fill={hair} stroke="none" />
          <circle cx="66" cy="13" r="5" fill={hair} stroke="none" />
          <path d="M49 15 L42 9" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M55 6 Q60 3 66 7" fill="none" stroke={hairHi} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <rect x="51" y="16" width="18" height="4.2" rx="2" fill={accent} />
        </g>
      );
    case 'half_up_bun':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 30 C27 49 26 70 33 85 L87 85 C94 70 93 49 85 30 Z" fill={hairDark} />
          <circle cx="60" cy="11" r="9.5" fill={hair} />
          <rect x="52" y="15.5" width="16" height="4" rx="2" fill={accent} />
        </g>
      );
    case 'curly_afro':
      return (
        <g stroke={INK} strokeWidth="2">
          <circle cx="37" cy="28" r="13" fill={hairDark} />
          <circle cx="83" cy="28" r="13" fill={hairDark} />
          <circle cx="32" cy="43" r="12" fill={hairDark} />
          <circle cx="88" cy="43" r="12" fill={hairDark} />
          <circle cx="60" cy="17" r="15" fill={hairDark} />
          <circle cx="46" cy="20" r="13" fill={hair} stroke="none" />
          <circle cx="74" cy="20" r="13" fill={hair} stroke="none" />
        </g>
      );
    case 'double_buns':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="34" cy="20" r="11" fill={hairDark} />
          <circle cx="86" cy="20" r="11" fill={hairDark} />
          <circle cx="32" cy="17" r="4.2" fill={hairHi} stroke="none" opacity="0.55" />
          <circle cx="84" cy="17" r="4.2" fill={hairHi} stroke="none" opacity="0.55" />
          <rect x="34" y="25" width="10" height="4.2" rx="1.8" fill={accent} />
          <rect x="76" y="25" width="10" height="4.2" rx="1.8" fill={accent} />
        </g>
      );
    case 'braided_crown':
    case 'long_straight':
    case 'side_swept':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 28 C26 48 26 72 32 88 L88 88 C94 72 94 48 85 28 Z" fill={hairDark} />
          <line x1="34" y1="42" x2="34" y2="82" stroke={hairHi} strokeWidth="2.6" opacity="0.4" />
          <line x1="86" y1="42" x2="86" y2="82" stroke={hairHi} strokeWidth="2.6" opacity="0.4" />
        </g>
      );
    case 'wolf_shag':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M34 30 L24 58 L35 55 L31 74 L48 64 L72 64 L89 74 L85 55 L96 58 L86 30 Z" fill={hairDark} />
        </g>
      );
    case 'wavy_bob':
      return (
        <g stroke={INK} strokeWidth="2">
          <circle cx="34" cy="40" r="10.5" fill={hairDark} />
          <circle cx="86" cy="40" r="10.5" fill={hairDark} />
          <circle cx="35" cy="52" r="9.5" fill={hairDark} />
          <circle cx="85" cy="52" r="9.5" fill={hairDark} />
        </g>
      );
    case 'gothic_bangs':
    case 'neon_highlights':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M33 34 L30 74 L43 72 L44 34 Z" fill={hairDark} />
          <path d="M87 34 L90 74 L77 72 L76 34 Z" fill={hairDark} />
          {style === 'neon_highlights' && (
            <>
              <path d="M35 38 L33 70" stroke="#ec4899" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M85 38 L87 70" stroke="#22d3ee" strokeWidth="3.8" strokeLinecap="round" />
            </>
          )}
        </g>
      );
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
    case 'cyber_spiky':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M36 35 L27 19 L41 22 L45 5 L56 18 L63 3 L71 19 L84 7 L80 24 L93 18 L83 35 C74 26 46 26 36 35 Z" fill={hair} />
          <path d="M48 21 L62 8 L66 20" fill={hairHi} stroke="none" opacity="0.7" />
          {/* Sculpted Cyber Goggles with bright reflective glass! */}
          <rect x="38.5" y="25.5" width="43" height="9" rx="4" fill="#0f172a" />
          <rect x="41.5" y="27.2" width="16" height="5.6" rx="2.2" fill="#38bdf8" stroke="none" />
          <rect x="62.5" y="27.2" width="16" height="5.6" rx="2.2" fill="#38bdf8" stroke="none" />
          <path d="M43 28.5 L49 28.5 M64 28.5 L70 28.5" stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'curtain_fade':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="39" y="27" width="42" height="7" rx="2" fill={hairDark} stroke="none" opacity="0.55" />
          <path d="M36 39 C34 14 57 11 60 24 C63 11 86 14 84 39 C78 29 66 27 60 35 C54 27 42 29 36 39 Z" fill={hair} />
          <path d="M44 21 Q53 16 58 24 M76 21 Q67 16 62 24" stroke={hairHi} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.65" />
        </g>
      );
    case 'wolf_fade':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 40 L28 24 L40 23 L45 10 L56 18 L63 9 L72 17 L82 11 L82 24 L92 27 L85 41 L78 33 L72 42 L65 31 L60 40 L54 30 L46 41 L41 33 Z" fill={hair} />
          <path d="M45 20 Q60 14 75 20" stroke={hairHi} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'slick_back':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="39" y="27" width="42" height="7" rx="2" fill={hairDark} stroke="none" opacity="0.55" />
          <path d="M38 30 C35 12 85 12 82 30 C74 22 46 22 38 30 Z" fill={hair} />
          <path d="M47 20 Q60 14 73 20" stroke={hairHi} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.6" />
          <path d="M52 24 L52 17 M60 23 L60 15 M68 24 L68 17" stroke={hairDark} strokeWidth="1.5" opacity="0.5" />
        </g>
      );
    case 'cornrows':
      return (
        <g stroke={INK} strokeWidth="1.9" strokeLinecap="round">
          <path d="M38 31 C39 14 81 14 82 31 Z" fill={hairDark} />
          {[46, 53, 60, 67, 74].map((x) => (
            <line key={x} x1={x} y1={17 + Math.abs(x - 60) * 0.25} x2={x} y2={30} stroke={hair} strokeWidth="3.6" />
          ))}
        </g>
      );
    case 'messy_shaggy':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M34 40 L28 26 L39 24 L43 12 L53 19 L60 10 L68 18 L77 12 L81 24 L92 26 L86 40 L79 34 L73 41 L66 32 L60 39 L53 31 L46 41 L41 34 Z" fill={hair} />
          <path d="M45 21 Q60 15 75 21" stroke={hairHi} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.58" />
        </g>
      );
    case 'mohawk_punk':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="39" y="26" width="42" height="8" rx="3" fill={hairDark} stroke="none" opacity="0.4" />
          <path d="M51 28 L48 10 L56 16 L60 1 L66 15 L73 8 L70 28 Z" fill={hair} />
          <path d="M55 24 L60 8 L66 24" fill={hairHi} stroke="none" opacity="0.6" />
        </g>
      );
    case 'undercut':
    case 'quiff_beard':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="39" y="27" width="42" height="8" rx="2" fill={hairDark} stroke="none" opacity="0.5" />
          <path d="M38 30 C36 11 69 6 86 19 C88 23 84 30 80 31 C71 22 48 22 38 30 Z" fill={hair} />
          <path d="M47 16 Q65 11 78 20" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.65" />
        </g>
      );
    case 'afro_fade':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="39" y="27" width="42" height="7" rx="2" fill={hairDark} stroke="none" opacity="0.45" />
          <path d="M36 29 C35 8 85 8 84 29 Z" fill={hair} />
          <path d="M44 14 Q60 10 76 14" stroke={hairHi} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.45" />
        </g>
      );
    case 'beanie':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M37 30 C36 7 84 7 83 30 Z" fill="#334155" />
          <line x1="48" y1="14" x2="46" y2="27" stroke="#1e293b" strokeWidth="2" />
          <line x1="60" y1="10" x2="60" y2="27" stroke="#1e293b" strokeWidth="2" />
          <line x1="72" y1="14" x2="74" y2="27" stroke="#1e293b" strokeWidth="2" />
          <rect x="35" y="24" width="50" height="11" rx="4.5" fill={accent} />
          <rect x="37" y="25.5" width="46" height="3.2" rx="1.6" fill={lightenHex(accent, 0.3)} stroke="none" opacity="0.6" />
        </g>
      );
    case 'samurai_topknot':
    case 'manbun_beard':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M38 33 C39 15 81 15 82 33 C72 24 48 24 38 33 Z" fill={hair} />
          <path d="M46 24 L60 17 L74 24" stroke={hairHi} strokeWidth="2.2" fill="none" opacity="0.55" />
        </g>
      );
    case 'dreadlocks':
    case 'blue_dreads':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M37 33 C39 14 81 14 83 33 C74 25 46 25 37 33 Z" fill={hair} />
          <line x1="48" y1="18" x2="44" y2="29" stroke={hairDark} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="60" y1="16" x2="60" y2="29" stroke={hairDark} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="72" y1="18" x2="76" y2="29" stroke={hairDark} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'buzz_cut':
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M39 30 C40 16 80 16 81 30 C74 24 46 24 39 30 Z" fill={hairDark} />
          <path d="M42 26 C44 18 76 18 78 26 C70 22 50 22 42 26 Z" fill={hair} stroke="none" />
        </g>
      );
    case 'side_part':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M37 35 C35 12 66 9 86 22 C88 27 84 34 79 37 C72 25 51 24 40 37 Z" fill={hair} />
          <path d="M49 17 L48 25" stroke={hairDark} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M54 17 Q68 14 78 22" stroke={hairHi} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'bandana_wrap':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M37 32 C37 13 83 13 83 32 Z" fill="#1d4ed8" />
          <rect x="36" y="25" width="48" height="8" rx="3" fill="#1e3a8a" />
          <circle cx="50" cy="21" r="2.2" fill="#93c5fd" stroke="none" />
          <circle cx="65" cy="19" r="2" fill="#93c5fd" stroke="none" />
          <circle cx="72" cy="24" r="1.8" fill="#93c5fd" stroke="none" />
        </g>
      );
    case 'mullet':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M36 37 C35 14 85 14 84 37 L77 32 L70 37 L61 28 L52 37 L44 31 Z" fill={hair} />
          <path d="M46 21 Q60 15 74 21" stroke={hairHi} strokeWidth="2.5" fill="none" opacity="0.55" />
        </g>
      );
    case 'spiky_orange':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M36 36 L26 16 L40 20 L43 2 L54 17 L61 1 L69 17 L80 2 L81 20 L94 15 L84 36 C74 26 46 26 36 36 Z" fill={hair} />
          <path d="M44 10 L51 18 L61 6 L68 18 L77 10" stroke="#fde047" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      );
    // Girl Hair Fronts
    case 'bob_cut':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M34 55 C32 14 88 14 86 55 L76 53 C78 34 72 30 60 30 C48 30 42 34 44 53 Z" fill={hair} />
          <path d="M43 23 Q60 17 77 23" stroke={hairHi} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'bow_bob':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M34 56 C32 15 88 15 86 56 L76 54 C78 34 72 29 60 30 C48 29 42 34 44 54 Z" fill={hair} />
          <path d="M60 20 L43 11 L44 26 Z" fill="#ef4444" />
          <path d="M60 20 L77 11 L76 26 Z" fill="#ef4444" />
          <circle cx="60" cy="19.5" r="4.5" fill="#dc2626" />
        </g>
      );
    case 'pixie':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 43 C32 14 82 11 85 37 C86 43 80 48 77 47 C77 31 58 28 40 38 Z" fill={hair} />
          <path d="M45 21 Q64 15 79 25" stroke={hairHi} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'curly_afro':
      return (
        <g stroke={INK} strokeWidth="2">
          <circle cx="44" cy="24" r="10" fill={hair} />
          <circle cx="56" cy="18" r="11" fill={hair} />
          <circle cx="68" cy="19" r="11" fill={hair} />
          <circle cx="78" cy="25" r="9.5" fill={hair} />
          <circle cx="56" cy="16" r="4.2" fill={hairHi} stroke="none" opacity="0.5" />
        </g>
      );
    case 'braided_crown':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M36 39 C35 15 85 15 84 39 C76 28 44 28 36 39 Z" fill={hair} />
          <path d="M38 25 Q60 16 82 25" stroke={INK} strokeWidth="8.5" fill="none" strokeLinecap="round" />
          <path d="M38 25 Q60 16 82 25" stroke={hairHi} strokeWidth="5.4" fill="none" strokeLinecap="round" />
          <path d="M38 25 Q60 16 82 25" stroke={hairDark} strokeWidth="2" fill="none" strokeDasharray="4 4" />
        </g>
      );
    case 'wolf_shag':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M34 48 C32 14 88 14 86 48 L79 44 L73 30 L64 38 L60 27 L52 38 L45 30 L40 44 Z" fill={hair} />
          <path d="M46 21 Q60 15 74 21" stroke={hairHi} strokeWidth="2.8" fill="none" opacity="0.55" />
        </g>
      );
    case 'side_swept':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 48 C33 13 84 12 86 40 C86 46 80 48 77 46 C77 31 61 26 42 40 Z" fill={hair} />
          <path d="M46 20 Q65 15 79 25" stroke={hairHi} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'wavy_bob':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 46 C33 15 87 15 85 46 L79 44 C78 30 68 27 52 29 C44 30 40 37 35 46 Z" fill={hair} />
          <path d="M45 23 Q60 17 75 23" stroke={hairHi} strokeWidth="2.8" fill="none" opacity="0.55" />
        </g>
      );
    case 'gothic_bangs':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M34 52 C33 15 87 15 86 52 L77 52 L77 32 L43 32 L43 52 Z" fill={hair} />
          <path d="M43 22 Q60 16 77 22" stroke={hairHi} strokeWidth="2.8" fill="none" opacity="0.5" />
        </g>
      );
    case 'neon_highlights':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 49 C33 15 87 15 85 49 L77 45 C77 31 67 28 53 30 C44 31 40 38 35 49 Z" fill={hair} />
          <path d="M43 20 L40 34" stroke="#ec4899" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M77 20 L80 34" stroke="#22d3ee" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M56 17 L55 29" stroke="#ec4899" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'long_straight':
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M35 46 C34 14 86 14 85 46 L78 44 C77 29 66 25 60 29 C54 25 43 29 42 44 Z" fill={hair} />
          <path d="M46 21 Q60 16 74 21" stroke={hairHi} strokeWidth="2.8" fill="none" opacity="0.55" />
        </g>
      );
    default:
      return (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M36 41 C35 15 85 15 84 41 C77 30 62 27 48 31 C42 33 39 37 36 41 Z" fill={hair} />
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
  if (style === 'quiff_beard') {
    return (
      <g stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
        <path d="M40 43 C40 60 52 64 60 64 C68 64 80 60 80 43 L74 43 C73 53 67 55 60 55 C53 55 47 53 46 43 Z" fill={hairDark} />
        <path d="M50 49 Q60 44.5 70 49 Q60 51.5 50 49 Z" fill={hair} />
      </g>
    );
  }
  if (style === 'manbun_beard') {
    return (
      <g stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
        <path d="M38 42 C38 62 50 70 60 73 C70 70 82 62 82 42 L74 42 C73 53 67 56 60 56 C53 56 47 53 46 42 Z" fill={hairDark} />
        <path d="M49 48 Q60 43.5 71 48 Q60 52.5 49 48 Z" fill={hair} />
      </g>
    );
  }
  return null;
};

/* -------------------------------------------------------------------------- */
/* REAL-WORLD INK-OUTLINED TOPS, JACKETS & ARMOR (30 crisp styles)            */
/* Drawn inside torso box roughly x:[38..82], y:[61..110]                     */
/* -------------------------------------------------------------------------- */

const TopGarmentSvg: React.FC<{
  style: CustomShirtStyle;
  shirt: string;
  shoulderHalf: number;
  waistHalf: number;
}> = ({ style, shirt, shoulderHalf, waistHalf }) => {
  const dark = darkenHex(shirt, 0.72);
  const hi = lightenHex(shirt, 0.34);
  const left = 60 - shoulderHalf;
  const right = 60 + shoulderHalf;
  const wL = 60 - waistHalf;
  const wR = 60 + waistHalf;

  // Base contoured jacket/shirt silhouette
  const bodyPath = `M${left + 2} 62 Q60 58 ${right - 2} 62 L${right} 66 L${wR} 105 Q60 110 ${wL} 105 L${left} 66 Z`;

  return (
    <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      {/* Main garment base */}
      <path d={bodyPath} fill={style === 'cyber_hoodie' ? '#334155' : style === 'skeleton_hoodie' ? '#0f172a' : style === 'karate_gi' ? '#f8fafc' : shirt} />

      {/* Style-specific layered real-world tailoring */}
      {style === 'cyber_hoodie' && (
        <g>
          {/* Hood cowl behind collar */}
          <path d="M47 61 Q60 53 73 61 L70 67 Q60 63 50 67 Z" fill={dark} />
          {/* Cyan upper chest yoke */}
          <path d={`M${left + 2} 62 Q60 58 ${right - 2} 62 L${right - 2} 79 L${left + 2} 79 Z`} fill={shirt} />
          {/* Tactile harness straps + center buckle */}
          <path d="M45 62 L51 86 M75 62 L69 86 M43 76 L77 76" stroke="#0f172a" strokeWidth="3.6" fill="none" />
          <line x1="60" y1="62" x2="60" y2="107" stroke={hi} strokeWidth="2.4" />
          <rect x="55" y="72" width="10" height="8" rx="2" fill="#38bdf8" />
          {/* Ribbed hem */}
          <rect x={wL} y="101" width={wR - wL} height="6" rx="2" fill="#1e293b" />
        </g>
      )}

      {style === 'puffer_jacket' && (
        <g>
          {/* High insulated stand-up collar */}
          <path d="M47 61 L73 61 L71 54 L49 54 Z" fill={dark} />
          {/* Glossy quilted horizontal baffles */}
          {[71, 82, 93].map((by) => (
            <g key={by}>
              <line x1={left + 2} y1={by} x2={right - 2} y2={by} stroke={INK} strokeWidth="1.8" />
              <line x1={left + 4} y1={by - 5} x2={right - 6} y2={by - 5} stroke={hi} strokeWidth="2.2" opacity="0.55" />
            </g>
          ))}
          {/* Center matte black zipper & side zip pockets */}
          <line x1="60" y1="54" x2="60" y2="107" stroke="#0f172a" strokeWidth="3.4" />
          <line x1="60" y1="54" x2="60" y2="107" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
          <rect x="44" y="88" width="9" height="10" rx="2" fill={dark} />
          <rect x="67" y="88" width="9" height="10" rx="2" fill={dark} />
        </g>
      )}

      {style === 'cropped_tech' && (
        <g>
          <path d="M47 61 Q60 54 73 61 L69 68 L51 68 Z" fill="#0f172a" />
          {/* Sharp diagonal techwear color block */}
          <polygon points={`${left + 2},62 ${right - 2},62 ${right - 3},78 ${left + 3},88`} fill="#0f172a" />
          <line x1={left + 3} y1="88" x2={right - 3} y2="78" stroke="#2dd4bf" strokeWidth="2.6" />
          {/* Chest strap + magnetic buckle */}
          <rect x="43" y="71" width="34" height="5" rx="1.5" fill="#334155" />
          <rect x="55" y="70" width="10" height="7" rx="1.5" fill="#2dd4bf" />
          {/* Angled zip pockets */}
          <line x1="45" y1="92" x2="53" y2="97" stroke="#2dd4bf" strokeWidth="2.2" />
          <line x1="75" y1="92" x2="67" y2="97" stroke="#2dd4bf" strokeWidth="2.2" />
        </g>
      )}

      {style === 'flannel_layer' && (
        <g>
          {/* Inner dark hoodie tee */}
          <rect x="52" y="61" width="16" height="46" fill="#1e293b" />
          <path d="M51 61 Q60 55 69 61 L66 67 Q60 64 54 67 Z" fill="#0f172a" />
          {/* Crisp tartan plaid grid lines */}
          <g stroke="#0f172a" strokeWidth="2.2" opacity="0.55">
            <line x1="44" y1="64" x2="44" y2="104" />
            <line x1="76" y1="64" x2="76" y2="104" />
            <line x1={left + 2} y1="74" x2="52" y2="74" />
            <line x1="68" y1="74" x2={right - 2} y2="74" />
            <line x1={left + 2} y1="89" x2="52" y2="89" />
            <line x1="68" y1="89" x2={right - 2} y2="89" />
          </g>
          <g stroke="#f8fafc" strokeWidth="1" opacity="0.55">
            <line x1={left + 2} y1="81" x2="52" y2="81" />
            <line x1="68" y1="81" x2={right - 2} y2="81" />
          </g>
          {/* Hoodie strings */}
          <line x1="56" y1="64" x2="56" y2="79" stroke="#f8fafc" strokeWidth="1.8" />
          <line x1="64" y1="64" x2="64" y2="79" stroke="#f8fafc" strokeWidth="1.8" />
        </g>
      )}

      {style === 'denim_shearling' && (
        <g>
          {/* Fluffy cream sherpa collar */}
          <path d="M44 60 Q60 55 76 60 L72 70 L60 65 L48 70 Z" fill="#fef3c7" />
          {/* Denim seams & brass buttons */}
          <line x1="60" y1="66" x2="60" y2="106" stroke={INK} strokeWidth="2" />
          <line x1="49" y1="69" x2="49" y2="103" stroke="#facc15" strokeWidth="1" opacity="0.65" />
          <line x1="71" y1="69" x2="71" y2="103" stroke="#facc15" strokeWidth="1" opacity="0.65" />
          <rect x="42" y="75" width="11" height="8" rx="1.5" fill={dark} />
          <rect x="67" y="75" width="11" height="8" rx="1.5" fill={dark} />
          {[73, 83, 93].map((cy) => (
            <circle key={cy} cx="60" cy={cy} r="1.9" fill="#eab308" stroke={INK} strokeWidth="1" />
          ))}
        </g>
      )}

      {style === 'street_camo' && (
        <g>
          <path d="M47 61 L73 61 L69 68 L51 68 Z" fill="#1e293b" />
          {/* Multi-tone street art floral/camo pops */}
          <circle cx="46" cy="76" r="5" fill="#15803d" stroke="none" />
          <circle cx="72" cy="72" r="5.5" fill="#1e293b" stroke="none" />
          <circle cx="51" cy="95" r="4.8" fill="#f97316" stroke="none" />
          <circle cx="70" cy="92" r="4.5" fill="#ec4899" stroke="none" />
          <circle cx="55" cy="74" r="3" fill="#facc15" stroke="none" />
          <line x1="60" y1="62" x2="60" y2="107" stroke="#0f172a" strokeWidth="2.8" />
        </g>
      )}

      {style === 'desert_field' && (
        <g>
          <path d="M46 61 L74 61 L71 67 L49 67 Z" fill="#a16207" />
          <rect x="43" y="72" width="11" height="9" rx="1.5" fill="#ca8a04" />
          <rect x="66" y="72" width="11" height="9" rx="1.5" fill="#ca8a04" />
          <rect x="43" y="88" width="11" height="10" rx="1.5" fill="#ca8a04" />
          <rect x="66" y="88" width="11" height="10" rx="1.5" fill="#ca8a04" />
          <line x1="60" y1="62" x2="60" y2="107" stroke="#713f12" strokeWidth="2.5" />
          <rect x={wL} y="83" width={wR - wL} height="4.5" rx="1.5" fill="#713f12" />
        </g>
      )}

      {style === 'infernal_jacket' && (
        <g>
          <rect x="50" y="61" width="20" height="46" fill="#18181b" />
          <rect x="54" y="61" width="12" height="46" fill="#f8fafc" />
          <line x1="50" y1="61" x2="50" y2="107" stroke="#facc15" strokeWidth="2.5" />
          <line x1="70" y1="61" x2="70" y2="107" stroke="#facc15" strokeWidth="2.5" />
          <ellipse cx={left + 2} cy="66" rx="9" ry="5.5" fill="#18181b" />
          <ellipse cx={right - 2} cy="66" rx="9" ry="5.5" fill="#18181b" />
          <path d="M44 82 L49 85 M76 82 L71 85" stroke="#facc15" strokeWidth="2" />
        </g>
      )}

      {style === 'samurai_haori' && (
        <g>
          <rect x="51" y="61" width="18" height="46" fill="#0f172a" />
          <line x1="50.5" y1="61" x2="50.5" y2="107" stroke="#facc15" strokeWidth="2.8" />
          <line x1="69.5" y1="61" x2="69.5" y2="107" stroke="#facc15" strokeWidth="2.8" />
          {/* Layered Samurai Shoulder Plates (Sode) */}
          <rect x={left - 5} y="62" width="12" height="14" rx="3" fill={dark} />
          <rect x={right - 7} y="62" width="12" height="14" rx="3" fill={dark} />
          <line x1={left - 4} y1="69" x2={left + 6} y2="69" stroke="#facc15" strokeWidth="2" />
          <line x1={right - 6} y1="69" x2={right + 4} y2="69" stroke="#facc15" strokeWidth="2" />
          {/* Obi Sash */}
          <rect x={wL - 1} y="94" width={wR - wL + 2} height="9.5" rx="2" fill="#dc2626" />
          <circle cx="60" cy="98.8" r="3.8" fill="#facc15" />
        </g>
      )}

      {style === 'neon_armor' && (
        <g>
          <path d={`M${left + 2} 65 L${right - 2} 65 L${right - 4} 84 L${left + 4} 84 Z`} fill="#1e293b" />
          <path d={`M${wL + 2} 86 L${wR - 2} 86 L${wR - 4} 102 L${wL + 4} 102 Z`} fill={dark} />
          <polygon points="60,67 67,75 60,83 53,75" fill="#ec4899" />
          <circle cx="60" cy="75" r="3" fill="#22d3ee" stroke="none" />
          <ellipse cx={left} cy="66" rx="9.5" ry="6" fill="#ec4899" />
          <ellipse cx={right} cy="66" rx="9.5" ry="6" fill="#ec4899" />
        </g>
      )}

      {style === 'pirate_coat' && (
        <g>
          <rect x="50" y="61" width="20" height="46" fill="#f8fafc" />
          <path d="M50 61 L59 77 L49 87 Z M70 61 L61 77 L71 87 Z" fill="#b91c1c" />
          <rect x={wL - 1} y="95" width={wR - wL + 2} height="7.5" rx="1.5" fill="#18181b" />
          <rect x="55" y="95" width="10" height="7.5" rx="1.5" fill="#facc15" />
          {[73, 83].map((cy) => (
            <g key={cy} fill="#facc15" stroke={INK} strokeWidth="0.9">
              <circle cx="46" cy={cy} r="2" />
              <circle cx="74" cy={cy} r="2" />
            </g>
          ))}
        </g>
      )}

      {style === 'retro_track' && (
        <g>
          <path d={`M${left + 2} 62 Q60 58 ${right - 2} 62 L${right - 1} 76 L${left + 1} 76 Z`} fill={hi} />
          <rect x={left + 1} y="75" width={right - left - 2} height="5" fill="#ef4444" />
          <line x1="60" y1="60" x2="60" y2="107" stroke="#f8fafc" strokeWidth="2.4" />
          <rect x={wL} y="100" width={wR - wL} height="6" rx="2" fill="#f8fafc" />
        </g>
      )}

      {style === 'ninja_gi' && (
        <g>
          <path d={`M${left + 3} 62 L60 88 L${right - 3} 62`} stroke="#475569" strokeWidth="3.8" fill="none" />
          <rect x={wL - 1} y="94" width={wR - wL + 2} height="9" rx="2" fill="#0f172a" />
          <path d="M56 98 L47 115 L54 115 L60 101 Z" fill="#dc2626" />
          <rect x="54" y="93.5" width="12" height="10" rx="2" fill="#dc2626" />
        </g>
      )}

      {style === 'archer_vest' && (
        <g>
          <rect x="51" y="61" width="18" height="46" fill="#f1f5f9" />
          <path d="M51 61 L60 76 L69 61" fill="none" stroke="#94a3b8" strokeWidth="2" />
          <path d={`M${left + 2} 63 L72 103`} stroke="#451a03" strokeWidth="5.2" />
          <rect x={wL - 1} y="95" width={wR - wL + 2} height="7" rx="1.5" fill="#451a03" />
          <rect x="55.5" y="94.5" width="9" height="8" rx="1.5" fill="#eab308" />
        </g>
      )}

      {style === 'urban_hoodie' && (
        <g>
          {/* Relaxed hood cowl + drawstrings + kangaroo pocket */}
          <path d="M46 61 Q60 53 74 61 L71 67 Q60 63 49 67 Z" fill={dark} />
          <line x1="53" y1="64" x2="53" y2="81" stroke="#f8fafc" strokeWidth="2" />
          <line x1="67" y1="64" x2="67" y2="81" stroke="#f8fafc" strokeWidth="2" />
          <path d={`M${wL + 4} 87 L${wR - 4} 87 L${wR - 1} 102 L${wL + 1} 102 Z`} fill={dark} />
          <rect x={wL} y="101" width={wR - wL} height="6" rx="2" fill="#0f172a" />
        </g>
      )}

      {style === 'royal_plate' && (
        <g>
          <rect x={left + 2} y="63" width={right - left - 4} height="22" rx="5" fill="#e2e8f0" />
          <rect x={wL + 3} y="87" width={wR - wL - 6} height="16" rx="4" fill="#94a3b8" />
          <polygon points="60,66 67,75 60,83 53,75" fill="#0284c7" />
          <ellipse cx={left} cy="66" rx="9.5" ry="6" fill="#facc15" />
          <ellipse cx={right} cy="66" rx="9.5" ry="6" fill="#facc15" />
        </g>
      )}

      {style === 'camo_jacket' && (
        <g>
          <path d="M46 61 L74 61 L70 68 L50 68 Z" fill="#3f6212" />
          <circle cx="46" cy="75" r="5" fill="#3f6212" stroke="none" />
          <circle cx="71" cy="78" r="6" fill="#1a2e05" stroke="none" opacity="0.7" />
          <circle cx="52" cy="95" r="5.5" fill="#a3e635" stroke="none" opacity="0.38" />
          <line x1="60" y1="62" x2="60" y2="107" stroke="#1a2e05" strokeWidth="2.6" />
        </g>
      )}

      {style === 'wizard_robe' && (
        <g>
          <path d={`M${left + 2} 62 L60 77 L${right - 2} 62`} stroke="#facc15" strokeWidth="4" fill="none" />
          <line x1="60" y1="75" x2="60" y2="107" stroke="#facc15" strokeWidth="3.2" />
          <rect x={wL - 1} y="94" width={wR - wL + 2} height="7.5" rx="2" fill="#facc15" />
          <circle cx="60" cy="97.8" r="3.8" fill="#38bdf8" />
        </g>
      )}

      {style === 'bomber_jacket' && (
        <g>
          <path d="M45 60 L75 60 L72 68 L48 68 Z" fill="#fef3c7" />
          <line x1="60" y1="68" x2="60" y2="106" stroke={INK} strokeWidth="2.4" />
          <rect x="43" y="87" width="11" height="8" rx="2" fill={dark} />
          <rect x="66" y="87" width="11" height="8" rx="2" fill={dark} />
          <rect x={wL} y="101" width={wR - wL} height="6" rx="2" fill="#451a03" />
        </g>
      )}

      {style === 'varsity_jacket' && (
        <g>
          <rect x={wL} y="100" width={wR - wL} height="6.5" rx="2" fill="#f8fafc" />
          <line x1={wL + 1} y1="103" x2={wR - 1} y2="103" stroke={shirt} strokeWidth="1.5" />
          {[70, 80, 90].map((cy) => (
            <circle key={cy} cx="60" cy={cy} r="2" fill="#f8fafc" stroke={INK} strokeWidth="0.9" />
          ))}
          <text x="48" y="84" textAnchor="middle" fill="#facc15" stroke={INK} strokeWidth="0.6" fontSize="14" fontWeight="900" fontFamily="sans-serif">
            V
          </text>
        </g>
      )}

      {style === 'leather_biker' && (
        <g>
          <rect x="52" y="61" width="16" height="46" fill="#334155" />
          <path d="M51 61 L59 79 L47 80 Z M69 61 L61 79 L73 80 Z" fill="#0f172a" />
          <line x1="56" y1="66" x2="69" y2="104" stroke="#cbd5e1" strokeWidth="2.2" />
          <rect x={wL} y="99" width={wR - wL} height="6.5" rx="1.5" fill="#0f172a" />
          <rect x="56" y="99" width="8" height="6.5" rx="1" fill="#cbd5e1" />
        </g>
      )}

      {style === 'hawaiian_shirt' && (
        <g>
          <path d="M49 61 L60 73 L71 61" fill="#f8fafc" />
          <circle cx="46" cy="78" r="4.6" fill="#facc15" stroke="none" />
          <circle cx="71" cy="73" r="4.2" fill="#34d399" stroke="none" />
          <circle cx="52" cy="95" r="4.4" fill="#f472b6" stroke="none" />
          <circle cx="70" cy="96" r="4.6" fill="#facc15" stroke="none" />
          <circle cx="60" cy="83" r="3" fill="#ffffff" stroke="none" />
        </g>
      )}

      {style === 'golden_armor' && (
        <g>
          <rect x={left + 2} y="64" width={right - left - 4} height="22" rx="5" fill="#fde047" />
          <rect x={wL + 2} y="88" width={wR - wL - 4} height="16" rx="4" fill="#b45309" />
          <polygon points="60,68 66,76 60,84 54,76" fill="#dc2626" />
          <ellipse cx={left} cy="66" rx="9.5" ry="6.2" fill="#facc15" />
          <ellipse cx={right} cy="66" rx="9.5" ry="6.2" fill="#facc15" />
        </g>
      )}

      {style === 'skeleton_hoodie' && (
        <g>
          <path d="M46 61 Q60 53 74 61 L71 67 Q60 63 49 67 Z" fill="#1e293b" />
          <rect x="58" y="66" width="4" height="36" rx="2" fill="#f8fafc" stroke="none" />
          {[72, 80, 88, 96].map((ry) => (
            <rect key={ry} x="46" y={ry} width="28" height="4.2" rx="2" fill="#f8fafc" stroke="none" />
          ))}
        </g>
      )}

      {style === 'space_suit' && (
        <g>
          <rect x="47" y="59" width="26" height="6" rx="3" fill="#0284c7" />
          <rect x="45" y="70" width="30" height="21" rx="3.5" fill="#e2e8f0" />
          <rect x="48" y="74" width="13" height="8" rx="1.5" fill="#38bdf8" />
          <circle cx="68.5" cy="77" r="2.6" fill="#ef4444" stroke="none" />
          <circle cx="68.5" cy="84" r="2.4" fill="#22c55e" stroke="none" />
          <rect x={wL - 1} y="95" width={wR - wL + 2} height="7" rx="2" fill="#0284c7" />
        </g>
      )}

      {style === 'tactical_vest' && (
        <g>
          <rect x={left + 2} y="63" width={right - left - 4} height="42" rx="4" fill="#1a2e05" stroke="none" opacity="0.55" />
          <rect x="43" y="83" width="10" height="15" rx="2" fill="#334155" />
          <rect x="55" y="83" width="10" height="15" rx="2" fill="#334155" />
          <rect x="67" y="83" width="10" height="15" rx="2" fill="#334155" />
          <rect x="47" y="68" width="26" height="10" rx="2" fill={dark} />
        </g>
      )}

      {style === 'karate_gi' && (
        <g>
          <path d={`M${left + 3} 62 L60 88 L${right - 3} 62`} stroke="#cbd5e1" strokeWidth="3.2" fill="none" />
          <rect x={wL - 1} y="93" width={wR - wL + 2} height="8" rx="2" fill="#0f172a" />
          <path d="M58 97 L48 113 L54 113 L60 100 L66 113 L72 113 L62 97 Z" fill="#0f172a" />
        </g>
      )}

      {style === 'parka' && (
        <g>
          <path d="M43 60 Q60 53 77 60 L74 69 L46 69 Z" fill="#d6d3d1" />
          <line x1="60" y1="69" x2="60" y2="107" stroke={INK} strokeWidth="2.4" />
          <rect x="43" y="87" width="11.5" height="9" rx="2" fill={dark} />
          <rect x="65.5" y="87" width="11.5" height="9" rx="2" fill={dark} />
        </g>
      )}

      {style === 'punk_vest' && (
        <g>
          <rect x="51" y="61" width="18" height="46" fill="#334155" />
          {[69, 77, 85].map((cy) => (
            <g key={cy} fill="#e2e8f0" stroke="none">
              <circle cx="46" cy={cy} r="1.9" />
              <circle cx="74" cy={cy} r="1.9" />
            </g>
          ))}
          <rect x="43" y="89" width="7.5" height="7.5" rx="1" fill="#ec4899" />
          <polygon points="71,88 74.5,96 67,96" fill="#facc15" />
        </g>
      )}

      {style === 'future_trench' && (
        <g>
          <path d={`M${left + 1} 62 L51 62 L49 78 L${left + 1} 72 Z M${right - 1} 62 L69 62 L71 78 L${right - 1} 72 Z`} fill={dark} />
          <line x1="60" y1="62" x2="60" y2="107" stroke="#38bdf8" strokeWidth="2.6" />
          <rect x={wL - 1} y="94" width={wR - wL + 2} height="6.5" rx="1.5" fill="#0f172a" />
          <rect x="55.5" y="94" width="9" height="6.5" rx="1.5" fill="#38bdf8" />
        </g>
      )}

      {/* Subtle top-left specular highlight rim on every jacket/top */}
      <path
        d={`M${left + 4} 67 L${left + 4} 99`}
        stroke="#ffffff"
        strokeWidth="2.4"
        opacity="0.22"
        fill="none"
      />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* REAL-WORLD INK-OUTLINED BOTTOMS & PANTS (20 crisp styles)                  */
/* -------------------------------------------------------------------------- */

const PantsThumbSvg: React.FC<{ style: CustomPantStyle; color: string }> = ({ style, color }) => {
  const hi = lightenHex(color, 0.25);
  const dark = darkenHex(color, 0.72);
  const base =
    style === 'robotic_legs'
      ? '#cbd5e1'
      : style === 'knight_greaves'
        ? '#94a3b8'
        : style === 'winter_pants'
          ? '#f1f5f9'
          : color;
  const isShort = style === 'cyber_shorts';
  const isSkirt = style === 'pleated_skirt';
  const isWide = style === 'samurai_hakama' || style === 'shinobi_hakama' || style === 'parachute_pants';

  return (
    <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      {isSkirt ? (
        <>
          <path d="M16 14 L48 14 L56 49 L8 49 Z" fill={base} />
          {[22, 32, 42].map((px) => (
            <line key={px} x1={px} y1="16" x2={px + (px - 32) * 0.45} y2="48" stroke={INK} strokeWidth="1.6" opacity="0.55" />
          ))}
          <rect x="16" y="13" width="32" height="5.5" rx="2" fill="#0f172a" />
          <line x1="10" y1="43" x2="54" y2="43" stroke="#f8fafc" strokeWidth="2.4" opacity="0.8" />
        </>
      ) : (
        <>
          <path
            d={
              isShort
                ? 'M16 12 L48 12 L51 39 L34 39 L32 27 L30 39 L13 39 Z'
                : isWide
                  ? 'M16 12 L48 12 L54 53 L34 53 L32 29 L30 53 L10 53 Z'
                  : 'M16 12 L48 12 L49 54 L35 54 L32 28 L29 54 L15 54 Z'
            }
            fill={base}
          />
          <rect x="15.5" y="11" width="33" height="6" rx="1.8" fill={style === 'samurai_hakama' ? '#dc2626' : '#0f172a'} />
          {(style === 'cyber_joggers' || style === 'cargo_pants' || style === 'tech_cargo' || style === 'parachute_pants') && (
            <>
              <rect x="10" y="24" width="7.5" height="12" rx="2" fill={style === 'tech_cargo' ? '#0f172a' : hi} />
              <rect x="46.5" y="24" width="7.5" height="12" rx="2" fill={style === 'tech_cargo' ? '#0f172a' : hi} />
            </>
          )}
          {style === 'cyber_joggers' && (
            <>
              <rect x="16" y="34" width="13" height="6.5" rx="2" fill="#0f172a" />
              <rect x="35" y="34" width="13" height="6.5" rx="2" fill="#0f172a" />
              <line x1="18" y1="37" x2="27" y2="37" stroke="#38bdf8" strokeWidth="2.2" />
              <line x1="37" y1="37" x2="46" y2="37" stroke="#38bdf8" strokeWidth="2.2" />
            </>
          )}
          {style === 'tech_cargo' && (
            <>
              <path d="M18 33 L15 47" stroke="#2dd4bf" strokeWidth="2.4" />
              <path d="M46 33 L49 47" stroke="#2dd4bf" strokeWidth="2.4" />
              <rect x="28" y="11" width="8" height="6" rx="1" fill="#2dd4bf" />
            </>
          )}
          {style === 'parachute_pants' && (
            <>
              <path d="M12 49 Q21 53 30 49 M34 49 Q43 53 52 49" fill="none" stroke={dark} strokeWidth="3" />
              <circle cx="14" cy="51" r="1.8" fill="#f8fafc" />
              <circle cx="50" cy="51" r="1.8" fill="#f8fafc" />
            </>
          )}
          {style === 'leather_pants' && (
            <>
              <path d="M17 31 L28 31 M17 35 L28 35 M36 31 L47 31 M36 35 L47 35" stroke="#475569" strokeWidth="2" />
              <line x1="20" y1="19" x2="19" y2="48" stroke="#ffffff" strokeWidth="2" opacity="0.3" />
            </>
          )}
          {(style === 'armored_shin' || style === 'knight_greaves') && (
            <>
              <rect x="15.5" y="34" width="13.5" height="19" rx="2.5" fill={style === 'knight_greaves' ? '#e2e8f0' : '#475569'} />
              <rect x="35" y="34" width="13.5" height="19" rx="2.5" fill={style === 'knight_greaves' ? '#e2e8f0' : '#475569'} />
            </>
          )}
          {style === 'ninja_wraps' && (
            <g stroke="#e2e8f0" strokeWidth="2.6">
              <line x1="16" y1="39" x2="29" y2="43" />
              <line x1="35" y1="43" x2="48" y2="39" />
              <line x1="16" y1="47" x2="29" y2="51" />
              <line x1="35" y1="51" x2="48" y2="47" />
            </g>
          )}
          {style === 'robotic_legs' && (
            <>
              <circle cx="22.5" cy="35" r="4.8" fill="#0f172a" />
              <circle cx="41.5" cy="35" r="4.8" fill="#0f172a" />
              <circle cx="22.5" cy="35" r="2.2" fill="#38bdf8" stroke="none" />
              <circle cx="41.5" cy="35" r="2.2" fill="#38bdf8" stroke="none" />
            </>
          )}
          {style === 'track_pants' && (
            <>
              <line x1="18.5" y1="18" x2="17.5" y2="52" stroke="#f8fafc" strokeWidth="2.5" />
              <line x1="45.5" y1="18" x2="46.5" y2="52" stroke="#f8fafc" strokeWidth="2.5" />
            </>
          )}
          {style === 'shorts_leggings' && (
            <path d="M16 12 L48 12 L50 32 L34 32 L32 23 L30 32 L14 32 Z" fill="#0f172a" />
          )}
          {style === 'cyber_shorts' && (
            <>
              <line x1="14" y1="36" x2="30" y2="36" stroke="#ec4899" strokeWidth="3.2" />
              <line x1="34" y1="36" x2="50" y2="36" stroke="#38bdf8" strokeWidth="3.2" />
            </>
          )}
          {style === 'steampunk_pants' && (
            <>
              <rect x="15.5" y="34" width="13.5" height="6.5" rx="2" fill="#451a03" />
              <rect x="35" y="34" width="13.5" height="6.5" rx="2" fill="#451a03" />
              <circle cx="22" cy="37.2" r="2.1" fill="#facc15" stroke="none" />
              <circle cx="42" cy="37.2" r="2.1" fill="#facc15" stroke="none" />
            </>
          )}
          {style === 'torn_jeans' && (
            <>
              <rect x="18.5" y="31" width="7.5" height="4" rx="1" fill="#f4c29f" />
              <rect x="38" y="39" width="7.5" height="4" rx="1" fill="#f4c29f" />
            </>
          )}
          {style === 'fire_pants' && (
            <>
              <polygon points="15.5,53 19,38 23,46 26,35 29,53" fill="#f97316" stroke="none" />
              <polygon points="35,53 38,35 41,46 45,38 48.5,53" fill="#facc15" stroke="none" />
            </>
          )}
          {style === 'winter_pants' && (
            <g stroke="#94a3b8" strokeWidth="2">
              <line x1="16" y1="30" x2="29" y2="30" />
              <line x1="35" y1="30" x2="48" y2="30" />
              <line x1="16" y1="42" x2="29" y2="42" />
              <line x1="35" y1="42" x2="48" y2="42" />
            </g>
          )}
          {style === 'denim_jeans' && (
            <rect x="28" y="11" width="8" height="6" rx="1" fill="#facc15" />
          )}
        </>
      )}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* SCULPTED REAL-WORLD FOOTWEAR SVG (18 sneaker & boot silhouettes!)          */
/* -------------------------------------------------------------------------- */

const FootwearThumbSvg: React.FC<{ style: CustomShoeStyle; color: string }> = ({ style, color }) => {
  const dark = darkenHex(color, 0.7);
  const hi = lightenHex(color, 0.35);

  if (style === 'samurai_sandals') {
    return (
      <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
        <rect x="8" y="42" width="48" height="9" rx="4" fill="#92400e" />
        <rect x="11" y="44" width="42" height="2.5" rx="1" fill="#d97706" stroke="none" />
        <path d="M18 42 L34 25 L46 42" stroke="#dc2626" strokeWidth="4.8" fill="none" />
        <path d="M18 42 L34 25 L46 42" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
      </g>
    );
  }
  if (style === 'slippers') {
    return (
      <g stroke={INK} strokeWidth="2.1">
        <path d="M8 43 Q12 25 36 27 Q54 29 56 44 Q56 51 32 51 Q8 51 8 43 Z" fill={color} />
        <path d="M16 34 Q30 29 44 33" fill="none" stroke={hi} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        <rect x="9" y="46" width="46" height="5" rx="2.5" fill={dark} />
      </g>
    );
  }
  if (style === 'jordan_high') {
    return (
      <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
        {/* Iconic high-top basketball silhouette with collar panel, swoosh, laces & sculpted midsole */}
        <path d="M14 14 L32 14 L36 33 Q49 32 57 42 L57 48 L12 48 Z" fill="#f8fafc" />
        <path d="M14 14 L32 14 L34 24 L14 24 Z" fill={color} />
        <path d="M36 33 Q49 32 57 42 L57 45 L38 45 Z" fill={color} />
        {/* Crisp street swoosh */}
        <path d="M22 39 Q32 41 44 31 Q33 44 21 43 Z" fill="#0f172a" stroke="none" />
        {/* Laces */}
        <path d="M33 20 L38 22 M34 25 L40 27 M36 30 L42 32" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        {/* Sculpted rubber midsole */}
        <rect x="11" y="45" width="47" height="6" rx="2.5" fill="#f8fafc" />
        <rect x="11" y="49" width="47" height="2.8" rx="1.4" fill={color} stroke="none" />
      </g>
    );
  }
  if (style === 'chunky_dad') {
    return (
      <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
        <path d="M12 29 Q20 26 28 31 L36 28 Q48 33 56 41 L56 46 L12 46 Z" fill={color} />
        <path d="M18 39 Q28 34 38 40" stroke="#38bdf8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Sculpted triple-wave chunky midsole */}
        <path d="M9 43 Q19 40 26 44 Q38 40 48 44 Q55 42 58 46 Q57 53 45 53 L12 53 Q8 51 9 43 Z" fill="#f8fafc" />
        <rect x="18" y="46" width="12" height="3.5" rx="1.5" fill="#38bdf8" stroke="none" />
      </g>
    );
  }
  if (style === 'chelsea_boots') {
    return (
      <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
        <path d="M15 11 L34 11 L36 35 Q48 34 57 42 L57 48 L12 48 Z" fill={color} />
        {/* Classic side elastic gore panel */}
        <rect x="20" y="16" width="9" height="17" rx="4" fill="#0f172a" />
        {/* Pull loop */}
        <path d="M14 11 Q12 6 18 8" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        {/* Heavy lugged sole */}
        <path d="M11 46 L58 46 L58 51 L48 51 L45 49 L25 49 L23 52 L11 52 Z" fill="#0f172a" />
      </g>
    );
  }
  if (style === 'mecha_greaves') {
    return (
      <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
        <path d="M13 8 L35 8 L37 32 L57 38 L57 49 L11 49 Z" fill="#334155" />
        <rect x="15" y="14" width="18" height="11" rx="2.5" fill={color} />
        <rect x="16" y="17" width="16" height="3.5" rx="1" fill="#2dd4bf" stroke="none" />
        {/* Thruster vents */}
        <rect x="9" y="29" width="7" height="12" rx="2" fill="#0f172a" />
        <rect x="10" y="32" width="5" height="6" rx="1" fill="#38bdf8" stroke="none" />
        <rect x="11" y="46" width="47" height="5.5" rx="2" fill="#0f172a" />
      </g>
    );
  }

  const isBoot =
    style === 'steel_boots' ||
    style === 'magnetic_boots' ||
    style === 'combat_boots' ||
    style === 'golden_greaves' ||
    style === 'ninja_tabi' ||
    style === 'tactical_boots' ||
    style === 'cyber_boots' ||
    style === 'hiking_boots';
  const fill =
    style === 'golden_greaves'
      ? '#eab308'
      : style === 'magnetic_boots'
        ? '#e2e8f0'
        : style === 'steel_boots'
          ? '#94a3b8'
          : color;
  const sole =
    style === 'hightop_neon'
      ? '#22d3ee'
      : style === 'cyber_sneakers' || style === 'magnetic_boots'
        ? '#38bdf8'
        : style === 'cyber_boots'
          ? '#ec4899'
          : style === 'skate_shoes' || style === 'running_shoes'
            ? '#f8fafc'
            : '#0f172a';

  return (
    <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
      <path
        d={
          isBoot
            ? 'M14 11 L34 11 L36 34 Q48 33 56 41 L56 48 L12 48 Z'
            : style === 'hightop_neon'
              ? 'M14 19 L34 19 L36 35 Q48 34 56 41 L56 48 L12 48 Z'
              : 'M12 29 Q22 28 33 32 Q48 32 56 41 L56 48 L12 48 Z'
        }
        fill={fill}
      />
      {/* Highlight strip */}
      <path d={isBoot ? 'M19 16 L19 42' : 'M18 33 L32 36'} stroke={hi} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" fill="none" />
      {style === 'cyber_boots' && <rect x="14" y="19" width="20" height="4.5" fill="#ec4899" />}
      {style === 'magnetic_boots' && <rect x="14" y="19" width="20" height="4.5" fill="#38bdf8" />}
      {style === 'hightop_neon' && <rect x="14" y="22" width="20" height="4.5" fill="#a855f7" />}
      {style === 'skate_shoes' && <path d="M20 40 Q32 37 44 41" fill="none" stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" />}
      {style === 'running_shoes' && <path d="M22 39 L46 39" stroke="#f97316" strokeWidth="3.4" strokeLinecap="round" />}
      {(style === 'combat_boots' || style === 'hiking_boots' || style === 'tactical_boots') && (
        <g stroke="#fef3c7" strokeWidth="2.1" strokeLinecap="round">
          <line x1="25" y1="20" x2="35" y2="22" />
          <line x1="25" y1="27" x2="36" y2="29" />
          <line x1="26" y1="34" x2="37" y2="36" />
        </g>
      )}
      <rect x="11" y="45" width="46" height="6" rx="2.5" fill={sole} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* FULL-BODY JOINTED RAGDOLL HERO (Crisp ink-outlined, exact game match!)     */
/* -------------------------------------------------------------------------- */

export const CustomCharacterSvg: React.FC<CustomCharacterSvgProps> = React.memo(({
  look = DEFAULT_CUSTOM_LOOK_BOY,
  className = '',
  flipX = false,
  size,
}) => {
  const isGirl = look.gender === 'girl';
  const skin = look.skinTone;
  const hair = look.hairColor;
  const hairDark = darkenHex(hair, 0.68);
  const hairHi = lightenHex(hair, 0.3);
  const shirt = look.shirtColor;
  const shirtDark = darkenHex(shirt, 0.72);
  const pant = look.pantColor;
  const pantDark = darkenHex(pant, 0.7);
  const pantHi = lightenHex(pant, 0.25);
  const shoe = look.shoeColor;
  const shoeDark = darkenHex(shoe, 0.68);

  const s = look.shirtStyle;
  const p = look.pantStyle;
  const sh = look.shoeStyle;

  const isBareLeg = isBareLegPantStyle(p);
  const isSleeveless =
    s === 'archer_vest' || s === 'tactical_vest' || s === 'punk_vest';
  const sleeveColor =
    s === 'cyber_hoodie'
      ? '#334155'
      : s === 'varsity_jacket' || s === 'karate_gi'
        ? '#f8fafc'
        : s === 'skeleton_hoodie'
          ? '#0f172a'
          : s === 'infernal_jacket' || s === 'leather_biker' || s === 'ninja_gi'
            ? '#1e293b'
            : s === 'flannel_layer'
              ? shirt
              : shirtDark;

  const shoulderHalf = isGirl ? 18 : 22;
  const waistHalf = isGirl ? 15 : 19;
  const thighW = isGirl ? 13 : 15;
  const calfW = isGirl ? 11.5 : 14;
  const legFill =
    p === 'robotic_legs' ? '#cbd5e1' : p === 'knight_greaves' ? '#94a3b8' : p === 'winter_pants' ? '#f1f5f9' : pant;
  const calfFill = isBareLeg
    ? skin
    : p === 'robotic_legs'
      ? '#94a3b8'
      : p === 'knight_greaves'
        ? '#cbd5e1'
        : p === 'winter_pants'
          ? '#e2e8f0'
          : pant;

  const renderShoe = (cx: number, isRight: boolean) => {
    const xStart = isRight ? cx - 9 : cx - 17;
    const isTallBoot =
      sh === 'golden_greaves' ||
      sh === 'steel_boots' ||
      sh === 'cyber_boots' ||
      sh === 'magnetic_boots' ||
      sh === 'mecha_greaves' ||
      sh === 'chelsea_boots' ||
      sh === 'combat_boots' ||
      sh === 'tactical_boots' ||
      sh === 'hiking_boots' ||
      sh === 'ninja_tabi';
    const shaftFill =
      sh === 'golden_greaves'
        ? '#eab308'
        : sh === 'magnetic_boots'
          ? '#e2e8f0'
          : sh === 'mecha_greaves'
            ? '#334155'
            : shoeDark;
    const accent =
      sh === 'cyber_boots'
        ? '#ec4899'
        : sh === 'magnetic_boots' || sh === 'cyber_sneakers'
          ? '#38bdf8'
          : sh === 'mecha_greaves'
            ? '#2dd4bf'
            : sh === 'hightop_neon'
              ? '#a855f7'
              : sh === 'golden_greaves'
                ? '#facc15'
                : '#f8fafc';

    if (sh === 'samurai_sandals') {
      return (
        <g stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
          <rect x={cx - calfW / 2 - 0.5} y="156" width={calfW + 1} height="18" rx="2" fill="#fef3c7" opacity="0.9" />
          <line x1={cx - 6} y1="162" x2={cx + 6} y2="167" stroke="#92400e" strokeWidth="2.1" />
          <line x1={cx - 6} y1="168" x2={cx + 6} y2="173" stroke="#92400e" strokeWidth="2.1" />
          <rect x={xStart} y="177" width="26" height="6.5" rx="2.5" fill="#92400e" />
        </g>
      );
    }
    if (sh === 'slippers') {
      return (
        <g stroke={INK} strokeWidth="1.9">
          <ellipse cx={xStart + 13} cy="179" rx="13.5" ry="6.2" fill={shoe} />
          <ellipse cx={xStart + 13} cy="182.5" rx="12" ry="2.2" fill={shoeDark} stroke="none" />
        </g>
      );
    }
    if (sh === 'jordan_high' || sh === 'chunky_dad') {
      return (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          {sh === 'jordan_high' && (
            <rect x={cx - calfW / 2 - 1} y="162" width={calfW + 2} height="13" rx="3" fill={shoe} />
          )}
          <rect x={xStart} y="172" width="27" height="11" rx="4.5" fill={sh === 'jordan_high' ? '#f8fafc' : shoe} />
          <rect x={xStart + 4} y="176" width="12" height="3" rx="1" fill={sh === 'jordan_high' ? shoe : '#38bdf8'} stroke="none" />
          <rect x={xStart - 1} y="180" width="29" height="4.5" rx="2" fill="#f8fafc" />
        </g>
      );
    }
    return (
      <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
        {isTallBoot && (
          <>
            <rect x={cx - calfW / 2 - 1.5} y="150" width={calfW + 3} height="26" rx="4" fill={shaftFill} />
            <rect x={cx - calfW / 2 - 1.5} y="156" width={calfW + 3} height="3.8" rx="1" fill={accent} stroke="none" />
          </>
        )}
        {!isTallBoot && (sh === 'hightop_neon' || sh === 'cyber_sneakers') && (
          <rect x={cx - calfW / 2 - 1} y="164" width={calfW + 2} height="11" rx="3" fill={accent} />
        )}
        <rect x={xStart} y="173" width="26.5" height="11" rx="4.5" fill={sh === 'golden_greaves' ? '#facc15' : shoe} />
        <rect x={xStart} y="180" width="26.5" height="4.2" rx="2" fill="#0f172a" />
      </g>
    );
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
      {/* Crisp elliptical ground shadow */}
      <ellipse cx="60" cy="186.5" rx="34" ry="5.5" fill="rgba(0,0,0,0.48)" />

      {/* Back coat/robe silhouette */}
      {(s === 'wizard_robe' || s === 'pirate_coat' || s === 'future_trench' || s === 'parka') && (
        <path
          d={s === 'wizard_robe' ? 'M34 66 L86 66 L95 148 L25 148 Z' : 'M38 66 L82 66 L89 136 L31 136 Z'}
          fill={shirtDark}
          stroke={INK}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      )}

      {/* Subtle archer quiver peeking behind Samurai Haori / Archer Vest */}
      {(s === 'samurai_haori' || s === 'archer_vest') && (
        <g stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
          <rect x="76" y="42" width="11" height="28" rx="3" fill="#78350f" transform="rotate(18 81 56)" />
          <line x1="82" y1="36" x2="86" y2="48" stroke="#f8fafc" strokeWidth="2.6" />
          <line x1="87" y1="38" x2="90" y2="49" stroke="#facc15" strokeWidth="2.6" />
        </g>
      )}

      {/* Back hair layer */}
      <RagdollHairBack style={look.hairStyle} hair={hair} hairDark={hairDark} hairHi={hairHi} accent={shirt} />

      {/* Ink-outlined articulated ragdoll legs */}
      <g>
        {/* Dark outline pass */}
        <g stroke={INK} strokeLinecap="round">
          <line x1="49" y1="108" x2="48" y2="142" strokeWidth={thighW + 4.4} />
          <line x1="71" y1="108" x2="72" y2="142" strokeWidth={thighW + 4.4} />
          <line x1="48" y1="142" x2="48" y2="174" strokeWidth={calfW + 4.4} />
          <line x1="72" y1="142" x2="72" y2="174" strokeWidth={calfW + 4.4} />
        </g>
        {/* Fill pass */}
        <line
          x1="49" y1="108" x2="48" y2="142"
          stroke={legFill}
          strokeWidth={p === 'samurai_hakama' || p === 'shinobi_hakama' || p === 'parachute_pants' ? thighW + 4 : thighW}
          strokeLinecap="round"
        />
        <line
          x1="71" y1="108" x2="72" y2="142"
          stroke={legFill}
          strokeWidth={p === 'samurai_hakama' || p === 'shinobi_hakama' || p === 'parachute_pants' ? thighW + 4 : thighW}
          strokeLinecap="round"
        />
        <line
          x1="48" y1="142" x2="48" y2="174"
          stroke={calfFill}
          strokeWidth={p === 'samurai_hakama' || p === 'shinobi_hakama' || p === 'parachute_pants' ? calfW + 3 : calfW}
          strokeLinecap="round"
        />
        <line
          x1="72" y1="142" x2="72" y2="174"
          stroke={calfFill}
          strokeWidth={p === 'samurai_hakama' || p === 'shinobi_hakama' || p === 'parachute_pants' ? calfW + 3 : calfW}
          strokeLinecap="round"
        />

        {/* Knee joint pins */}
        <circle cx="48" cy="142" r={isGirl ? 3.2 : 3.7} fill={p === 'robotic_legs' ? '#38bdf8' : pantDark} stroke={INK} strokeWidth="1" />
        <circle cx="72" cy="142" r={isGirl ? 3.2 : 3.7} fill={p === 'robotic_legs' ? '#38bdf8' : pantDark} stroke={INK} strokeWidth="1" />

        {/* Pants tailored overlays */}
        {(p === 'cyber_joggers' || p === 'cargo_pants' || p === 'tech_cargo' || p === 'parachute_pants') && (
          <g stroke={INK} strokeWidth="1.7">
            <rect x="37" y="122" width="7.5" height="12" rx="2" fill={p === 'tech_cargo' ? '#0f172a' : pantHi} />
            <rect x="75.5" y="122" width="7.5" height="12" rx="2" fill={p === 'tech_cargo' ? '#0f172a' : pantHi} />
            {p === 'cyber_joggers' && (
              <>
                <rect x="40" y="138" width="16" height="8.5" rx="2.5" fill="#0f172a" />
                <rect x="64" y="138" width="16" height="8.5" rx="2.5" fill="#0f172a" />
                <line x1="42" y1="142" x2="54" y2="142" stroke="#38bdf8" strokeWidth="2.2" />
                <line x1="66" y1="142" x2="78" y2="142" stroke="#38bdf8" strokeWidth="2.2" />
              </>
            )}
            {p === 'tech_cargo' && (
              <>
                <line x1="41" y1="133" x2="39" y2="150" stroke="#2dd4bf" strokeWidth="2.4" />
                <line x1="79" y1="133" x2="81" y2="150" stroke="#2dd4bf" strokeWidth="2.4" />
              </>
            )}
          </g>
        )}
        {p === 'armored_shin' && (
          <g stroke={INK} strokeWidth="1.8">
            <rect x="40" y="138" width="16" height="29" rx="3.5" fill="#475569" />
            <rect x="64" y="138" width="16" height="29" rx="3.5" fill="#475569" />
            <rect x="43" y="140" width="10" height="5" rx="2" fill="#dc2626" />
            <rect x="67" y="140" width="10" height="5" rx="2" fill="#dc2626" />
          </g>
        )}
        {p === 'samurai_hakama' && (
          <g stroke={INK} strokeWidth="1.8">
            <rect x="39" y="106" width="42" height="7" rx="2" fill="#dc2626" />
            <line x1="48" y1="115" x2="46" y2="168" stroke="#0f172a" strokeOpacity="0.45" strokeWidth="2.2" />
            <line x1="72" y1="115" x2="74" y2="168" stroke="#0f172a" strokeOpacity="0.45" strokeWidth="2.2" />
          </g>
        )}
        {p === 'pleated_skirt' && (
          <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
            <path d="M40 105 L80 105 L91 138 L29 138 Z" fill={pant} />
            {[46, 54, 60, 66, 74].map((px) => (
              <line key={px} x1={px} y1="107" x2={px + (px - 60) * 0.4} y2="137" stroke={INK} strokeWidth="1.6" opacity="0.5" />
            ))}
            <line x1="31" y1="133" x2="89" y2="133" stroke="#f8fafc" strokeWidth="2.4" opacity="0.8" />
          </g>
        )}
        {p === 'shorts_leggings' && (
          <path d="M39 105 L81 105 L83 130 L63 130 L60 119 L57 130 L37 130 Z" fill="#0f172a" stroke={INK} strokeWidth="1.8" />
        )}
        {p === 'cyber_shorts' && (
          <g stroke={INK} strokeWidth="1.8">
            <path d="M39 105 L81 105 L83 132 L63 132 L60 120 L57 132 L37 132 Z" fill={pant} />
            <line x1="38" y1="130" x2="57" y2="130" stroke="#ec4899" strokeWidth="3" />
            <line x1="63" y1="130" x2="82" y2="130" stroke="#38bdf8" strokeWidth="3" />
          </g>
        )}
        {p === 'knight_greaves' && (
          <g stroke={INK} strokeWidth="1.8">
            <rect x="40" y="138" width="16" height="30" rx="3" fill="#e2e8f0" />
            <rect x="64" y="138" width="16" height="30" rx="3" fill="#e2e8f0" />
            <circle cx="48" cy="142" r="3" fill="#facc15" />
            <circle cx="72" cy="142" r="3" fill="#facc15" />
          </g>
        )}
        {p === 'ninja_wraps' && (
          <g stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round">
            <line x1="41" y1="149" x2="55" y2="153" />
            <line x1="41" y1="158" x2="55" y2="162" />
            <line x1="65" y1="153" x2="79" y2="149" />
            <line x1="65" y1="162" x2="79" y2="158" />
          </g>
        )}
        {p === 'track_pants' && (
          <g stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round">
            <line x1="41.5" y1="112" x2="41.5" y2="168" />
            <line x1="78.5" y1="112" x2="78.5" y2="168" />
          </g>
        )}
        {p === 'torn_jeans' && (
          <g stroke={INK} strokeWidth="1">
            <rect x="43" y="135" width="10" height="4.5" rx="1" fill={skin} />
            <rect x="67" y="148" width="10" height="4" rx="1" fill={skin} />
          </g>
        )}
        {p === 'fire_pants' && (
          <g>
            <polygon points="41,170 44,150 48,160 52,146 56,170" fill="#f97316" />
            <polygon points="65,170 68,148 72,160 76,152 79,170" fill="#facc15" />
          </g>
        )}

        {/* Shoes */}
        {renderShoe(48, false)}
        {renderShoe(72, true)}
      </g>

      {/* Ink-outlined articulated ragdoll arms */}
      <g>
        <g stroke={INK} strokeLinecap="round">
          <line x1={60 - shoulderHalf} y1="68" x2={60 - shoulderHalf - 9} y2="88" strokeWidth={isGirl ? 14.2 : 16.4} />
          <line x1={60 - shoulderHalf - 9} y1="88" x2={60 - shoulderHalf - 5} y2="110" strokeWidth={isGirl ? 13.7 : 15.4} />
          <line x1={60 + shoulderHalf} y1="68" x2={60 + shoulderHalf + 9} y2="88" strokeWidth={isGirl ? 14.2 : 16.4} />
          <line x1={60 + shoulderHalf + 9} y1="88" x2={60 + shoulderHalf + 5} y2="110" strokeWidth={isGirl ? 13.7 : 15.4} />
        </g>
        <line x1={60 - shoulderHalf} y1="68" x2={60 - shoulderHalf - 9} y2="88" stroke={isSleeveless ? skin : sleeveColor} strokeWidth={isGirl ? 10 : 12} strokeLinecap="round" />
        <line x1={60 - shoulderHalf - 9} y1="88" x2={60 - shoulderHalf - 5} y2="110" stroke={isSleeveless ? skin : sleeveColor} strokeWidth={isGirl ? 9.5 : 11} strokeLinecap="round" />
        <line x1={60 + shoulderHalf} y1="68" x2={60 + shoulderHalf + 9} y2="88" stroke={isSleeveless ? skin : sleeveColor} strokeWidth={isGirl ? 10 : 12} strokeLinecap="round" />
        <line x1={60 + shoulderHalf + 9} y1="88" x2={60 + shoulderHalf + 5} y2="110" stroke={isSleeveless ? skin : sleeveColor} strokeWidth={isGirl ? 9.5 : 11} strokeLinecap="round" />
        <circle cx={60 - shoulderHalf - 5} cy="111" r={isGirl ? 4.8 : 5.6} fill={skin} stroke={INK} strokeWidth="2" />
        <circle cx={60 + shoulderHalf + 5} cy="111" r={isGirl ? 4.8 : 5.6} fill={skin} stroke={INK} strokeWidth="2" />
        <circle cx={60 - shoulderHalf - 9} cy="88" r="2.6" fill="rgba(15,23,42,0.42)" />
        <circle cx={60 + shoulderHalf + 9} cy="88" r="2.6" fill="rgba(15,23,42,0.42)" />
      </g>

      {/* Real-world tailored jacket / armor torso */}
      <TopGarmentSvg style={s} shirt={shirt} shoulderHalf={shoulderHalf} waistHalf={waistHalf} />

      {/* Wizard Robe Front Skirt */}
      {s === 'wizard_robe' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M43 102 L77 102 L91 144 L29 144 Z" fill={shirt} />
          <line x1="60" y1="102" x2="60" y2="144" stroke="#facc15" strokeWidth="3.5" />
          <line x1="30" y1="140" x2="90" y2="140" stroke="#facc15" strokeWidth="3" />
        </g>
      )}

      {/* Neck & Crisp Ink-Outlined Rounded-Rect Ragdoll Head */}
      <rect x="54" y="52" width="12" height="12" rx="4" fill={darkenHex(skin, 0.85)} stroke={INK} strokeWidth="1.8" />
      <circle cx="39" cy="40" r="4.5" fill={skin} stroke={INK} strokeWidth="2" />
      <circle cx="81" cy="40" r="4.5" fill={skin} stroke={INK} strokeWidth="2" />
      <rect x="40" y="20" width="40" height="38" rx={isGirl ? 16 : 13} fill={skin} stroke={INK} strokeWidth="2.2" />

      {/* Expressive Face */}
      <g>
        <ellipse cx="51" cy="40.5" rx="4.4" ry={isGirl ? 4.8 : 4.0} fill="#ffffff" stroke={INK} strokeWidth="1.2" />
        <ellipse cx="69" cy="40.5" rx="4.4" ry={isGirl ? 4.8 : 4.0} fill="#ffffff" stroke={INK} strokeWidth="1.2" />
        <circle cx="52" cy="40.7" r="2.4" fill="#0f172a" />
        <circle cx="70" cy="40.7" r="2.4" fill="#0f172a" />
        <circle cx="53" cy="39.3" r="1" fill="#ffffff" />
        <circle cx="71" cy="39.3" r="1" fill="#ffffff" />
        {isGirl && (
          <g stroke="#0f172a" strokeWidth="1.9" strokeLinecap="round">
            <line x1="46" y1="36.2" x2="55" y2="35.6" />
            <line x1="65" y1="35.6" x2="74" y2="36.2" />
          </g>
        )}
        <line x1="46" y1="33" x2="55" y2="34.5" stroke={hairDark} strokeWidth={isGirl ? 1.8 : 2.6} strokeLinecap="round" />
        <line x1="65" y1="34.5" x2="74" y2="33" stroke={hairDark} strokeWidth={isGirl ? 1.8 : 2.6} strokeLinecap="round" />
        {isGirl && (
          <>
            <ellipse cx="45" cy="47" rx="3.4" ry="1.6" fill="#fb7185" opacity="0.52" />
            <ellipse cx="75" cy="47" rx="3.4" ry="1.6" fill="#fb7185" opacity="0.52" />
          </>
        )}
        <path d="M54.5 49.5 Q60 53 65.5 49.5" fill="none" stroke={isGirl ? '#be123c' : '#7c2d12'} strokeWidth="2.1" strokeLinecap="round" />
      </g>

      <RagdollBeard style={look.hairStyle} hair={hair} hairDark={hairDark} />
      <RagdollHairFront style={look.hairStyle} hair={hair} hairDark={hairDark} hairHi={hairHi} accent={shirt} />
    </svg>
  );
});

/* -------------------------------------------------------------------------- */
/* Vibrant Spotlight Signature Outfit Card                                    */
/* -------------------------------------------------------------------------- */

interface SignatureOutfitCardArtProps {
  outfit: SignatureOutfitDef;
  skinTone: string;
  className?: string;
}

export const SignatureOutfitCardArt: React.FC<SignatureOutfitCardArtProps> = React.memo(({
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
      <svg
        viewBox="0 0 140 190"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {/* Dynamic diagonal speed stripes & spotlight glow */}
        <polygon points="0,120 140,12 140,56 0,164" fill={outfit.stripeHex} opacity="0.48" />
        <polygon points="0,166 140,58 140,86 0,190" fill={outfit.accentHex} opacity="0.22" />
        <ellipse cx="70" cy="144" rx="46" ry="12" fill={outfit.accentHex} opacity="0.26" />
        <rect x="0" y="148" width="140" height="42" fill="#070a12" opacity="0.48" />
        <line x1="0" y1="148" x2="140" y2="148" stroke={outfit.accentHex} strokeWidth="2.2" opacity="0.72" />
      </svg>

      <div className="relative z-10 -mt-3 transition-transform duration-200 group-hover:scale-105">
        <CustomCharacterSvg look={look} size={102} />
      </div>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Crisp Ink-Outlined Studio Thumbnails for ALL 108 Catalog Pieces!           */
/* -------------------------------------------------------------------------- */

export type OutfitThumbCategory = 'hair' | 'shirt' | 'pant' | 'shoe';

interface OutfitItemThumbSvgProps {
  category: OutfitThumbCategory;
  styleId: string;
  color: string;
  gender: CustomGender;
  size?: number;
}

export const OutfitItemThumbSvg: React.FC<OutfitItemThumbSvgProps> = React.memo(({
  category,
  styleId,
  color,
  size = 50,
}) => {
  const dark = darkenHex(color, 0.68);
  const hi = lightenHex(color, 0.3);

  if (category === 'hair') {
    const h = styleId as CustomHairStyle;
    return (
      <svg viewBox="20 0 80 78" width={size} height={size} aria-hidden="true">
        <RagdollHairBack style={h} hair={color} hairDark={dark} hairHi={hi} accent="#38bdf8" />
        <rect x="54" y="52" width="12" height="12" rx="4" fill="#e2a878" stroke={INK} strokeWidth="1.6" />
        <circle cx="39" cy="40" r="4.5" fill="#f4c29f" stroke={INK} strokeWidth="1.8" />
        <circle cx="81" cy="40" r="4.5" fill="#f4c29f" stroke={INK} strokeWidth="1.8" />
        <rect x="40" y="20" width="40" height="38" rx="15" fill="#f4c29f" stroke={INK} strokeWidth="2.1" />
        <RagdollBeard style={h} hair={color} hairDark={dark} />
        <RagdollHairFront style={h} hair={color} hairDark={dark} hairHi={hi} accent="#38bdf8" />
      </svg>
    );
  }

  if (category === 'shirt') {
    const s = styleId as CustomShirtStyle;
    const isVest = s === 'archer_vest' || s === 'tactical_vest' || s === 'punk_vest';
    const sleeveFill =
      s === 'cyber_hoodie'
        ? '#334155'
        : s === 'varsity_jacket' || s === 'karate_gi'
          ? '#f8fafc'
          : s === 'skeleton_hoodie'
            ? '#0f172a'
            : s === 'infernal_jacket' || s === 'leather_biker' || s === 'ninja_gi'
              ? '#1e293b'
              : s === 'flannel_layer'
                ? color
                : dark;
    return (
      <svg viewBox="23 51 74 62" width={size} height={size} aria-hidden="true">
        {!isVest && (
          <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
            <path d="M40 62 L26 80 L33 88 L43 75 Z" fill={sleeveFill} />
            <path d="M80 62 L94 80 L87 88 L77 75 Z" fill={sleeveFill} />
            {/* Ribbed sleeve cuffs */}
            <path d="M26 80 L33 88" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M94 80 L87 88" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}
        <TopGarmentSvg style={s} shirt={color} shoulderHalf={21} waistHalf={18} />
      </svg>
    );
  }

  if (category === 'pant') {
    return (
      <svg viewBox="4 6 56 54" width={size} height={size} aria-hidden="true">
        <PantsThumbSvg style={styleId as CustomPantStyle} color={color} />
      </svg>
    );
  }

  return (
    <svg viewBox="4 4 58 54" width={size} height={size} aria-hidden="true">
      <FootwearThumbSvg style={styleId as CustomShoeStyle} color={color} />
    </svg>
  );
});

interface ReadymadeFullBodySvgProps {
  heroId: Exclude<AvengerHeroId, 'custom'>;
  className?: string;
  flipX?: boolean;
  size?: number;
}

/**
 * Full-body flat-vector jointed ragdoll portraits of the 5 Readymade Heroes.
 */
export const ReadymadeFullBodySvg: React.FC<ReadymadeFullBodySvgProps> = React.memo(({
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
});
