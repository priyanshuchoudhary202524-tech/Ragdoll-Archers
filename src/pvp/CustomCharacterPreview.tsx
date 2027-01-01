import React from 'react';
import type { AvengerHeroId } from './avengersConfig';
import {
  DEFAULT_CUSTOM_LOOK_BOY,
  darkenHex,
  lightenHex,
  type CustomCharacterConfig,
} from './customCharacter';

interface CustomCharacterSvgProps {
  look?: CustomCharacterConfig;
  className?: string;
  flipX?: boolean;
  size?: number;
}

/**
 * Crisp full-body layered SVG preview for Custom Characters (used in Builder & 10s Draft Side-by-Side).
 * Zero blur filters, zero heavy animations — ultra crisp & 60 FPS friendly.
 */
export const CustomCharacterSvg: React.FC<CustomCharacterSvgProps> = ({
  look = DEFAULT_CUSTOM_LOOK_BOY,
  className = '',
  flipX = false,
  size,
}) => {
  const isGirl = look.gender === 'girl';
  const skin = look.skinTone;
  const skinDark = darkenHex(skin, 0.84);
  const hair = look.hairColor;
  const hairDark = darkenHex(hair, 0.72);
  const hairHi = lightenHex(hair, 0.25);
  const shirt = look.shirtColor;
  const shirtDark = darkenHex(shirt, 0.76);
  const shirtHi = lightenHex(shirt, 0.24);
  const pant = look.pantColor;
  const pantDark = darkenHex(pant, 0.72);
  const shoe = look.shoeColor;
  const shoeDark = darkenHex(shoe, 0.72);

  const shoulderHalf = isGirl ? 21 : 25;
  const waistHalf = isGirl ? 15 : 21;
  const torsoTop = 64;
  const torsoBot = 114;

  const isShorts = look.pantStyle === 'shorts';
  const isSkirt = look.pantStyle === 'skirt_leggings';
  const isCrop = look.shirtStyle === 'crop_top';

  const renderHairBack = () => {
    switch (look.hairStyle) {
      case 'ponytail':
        return (
          <g>
            <path d="M40 31 C24 34 18 52 24 72 C29 66 32 54 38 45 Z" fill={hairDark} />
            <circle cx="40" cy="31" r="4" fill={shirt} />
          </g>
        );
      case 'long_wavy':
        return (
          <path
            d="M36 28 C28 40 27 62 31 79 L89 79 C93 62 92 40 84 28 Z"
            fill={hairDark}
          />
        );
      case 'twin_buns':
        return (
          <g>
            <circle cx="34" cy="24" r="10.5" fill={hairDark} />
            <circle cx="86" cy="24" r="10.5" fill={hairDark} />
            <circle cx="32" cy="21" r="4" fill={hairHi} opacity="0.55" />
            <circle cx="84" cy="21" r="4" fill={hairHi} opacity="0.55" />
          </g>
        );
      case 'dreads':
        return (
          <g stroke={hairDark} strokeWidth="5.5" strokeLinecap="round">
            <line x1="39" y1="30" x2="34" y2="62" />
            <line x1="45" y1="28" x2="40" y2="64" />
            <line x1="75" y1="28" x2="80" y2="64" />
            <line x1="81" y1="30" x2="86" y2="62" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderHairFront = () => {
    switch (look.hairStyle) {
      case 'spiky':
        return (
          <path
            d="M38 35 L34 22 L45 27 L48 11 L57 23 L63 8 L70 22 L80 14 L77 27 L86 24 L82 37 C73 29 47 29 38 35 Z"
            fill={hair}
          />
        );
      case 'fade':
        return (
          <g>
            <path d="M39 34 C39 18 81 18 81 34 C74 28 46 28 39 34 Z" fill={hair} />
            <rect x="40" y="30" width="40" height="5" rx="2.5" fill={hairDark} opacity="0.6" />
          </g>
        );
      case 'swept':
        return (
          <path
            d="M38 36 C36 16 64 11 84 22 C88 26 85 33 82 37 C74 26 52 24 41 39 Z"
            fill={hair}
          />
        );
      case 'dreads':
        return (
          <g>
            <path d="M38 33 C40 16 80 16 82 33 Z" fill={hair} />
            <rect x="38" y="29" width="44" height="5" rx="2.5" fill={shirt} />
            <line x1="43" y1="25" x2="54" y2="19" stroke={hairHi} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          </g>
        );
      case 'bob':
        return (
          <path
            d="M36 52 C34 19 86 19 84 52 L77 52 C78 34 73 28 60 28 C47 28 42 34 43 52 Z"
            fill={hair}
          />
        );
      case 'ponytail':
        return (
          <path
            d="M38 38 C37 16 83 16 82 38 C76 28 54 27 42 35 Z"
            fill={hair}
          />
        );
      case 'twin_buns':
        return (
          <path
            d="M38 38 C38 17 82 17 82 38 C73 28 47 28 38 38 Z"
            fill={hair}
          />
        );
      case 'long_wavy':
        return (
          <path
            d="M36 44 C35 16 85 16 84 44 C78 30 62 28 49 32 C42 35 39 40 36 44 Z"
            fill={hair}
          />
        );
      default:
        return null;
    }
  };

  const renderShoe = (cx: number, isRight: boolean) => {
    const dir = isRight ? 1 : -1;
    const tx = cx + dir * 7;
    if (look.shoeStyle === 'boots') {
      return (
        <g>
          <rect x={cx - 10} y={160} width="20" height="19" rx="4" fill={shoeDark} />
          <path d={`M${cx - 10} 173 L${tx + 12 * dir} 174 L${tx + 12 * dir} 184 L${cx - 10} 184 Z`} fill={shoe} />
          <rect x={cx - 10} y={180} width={isRight ? 29 : 29} height="5" rx="2" fill="#0f172a" transform={isRight ? undefined : `translate(-9,0)`} />
        </g>
      );
    }
    if (look.shoeStyle === 'cyber_kicks') {
      return (
        <g>
          <rect x={isRight ? cx - 9 : cx - 18} y={171} width="27" height="13" rx="5" fill={shoe} />
          <rect x={isRight ? cx - 9 : cx - 18} y={180} width="27" height="4.5" rx="2" fill="#22d3ee" />
          <line x1={cx - 4} y1={175} x2={cx + 5} y2={175} stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }
    if (look.shoeStyle === 'high_tops') {
      return (
        <g>
          <rect x={cx - 9} y={164} width="18" height="12" rx="3" fill={shoeDark} />
          <rect x={isRight ? cx - 9 : cx - 17} y={173} width="26" height="11" rx="4" fill={shoe} />
          <rect x={isRight ? cx - 9 : cx - 17} y={180} width="26" height="4" rx="1.5" fill="#e2e8f0" />
        </g>
      );
    }
    return (
      <g>
        <rect x={isRight ? cx - 9 : cx - 17} y={173} width="26" height="11" rx="4.5" fill={shoe} />
        <rect x={isRight ? cx - 9 : cx - 17} y={180} width="26" height="4" rx="2" fill={shoeDark} />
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
      {/* Ground shadow ellipse */}
      <ellipse cx="60" cy="186" rx="34" ry="6" fill="rgba(0,0,0,0.34)" />

      {/* Back hair layer */}
      {renderHairBack()}

      {/* Legs & Pants */}
      <g>
        {/* Left leg */}
        <rect x="40" y="112" width="16" height={isShorts ? 25 : 64} rx="6" fill={pant} />
        {isShorts && <rect x="42" y="135" width="12" height="40" rx="5" fill={skin} />}
        {/* Right leg */}
        <rect x="64" y="112" width="16" height={isShorts ? 25 : 64} rx="6" fill={pant} />
        {isShorts && <rect x="66" y="135" width="12" height="40" rx="5" fill={skin} />}

        {/* Pant Style Details */}
        {look.pantStyle === 'jeans' && (
          <g stroke={pantDark} strokeWidth="2">
            <line x1="48" y1="116" x2="48" y2="173" />
            <line x1="72" y1="116" x2="72" y2="173" />
            <rect x="39" y="112" width="42" height="6" rx="2" fill={pantDark} />
          </g>
        )}
        {look.pantStyle === 'cargo' && (
          <g fill={pantDark}>
            <rect x="37" y="131" width="11" height="15" rx="2" />
            <rect x="72" y="131" width="11" height="15" rx="2" />
            <rect x="39" y="111" width="42" height="6" rx="2" fill="#0f172a" />
          </g>
        )}
        {look.pantStyle === 'joggers' && (
          <g>
            <rect x="40" y="167" width="16" height="8" rx="3" fill={pantDark} />
            <rect x="64" y="167" width="16" height="8" rx="3" fill={pantDark} />
            <line x1="44" y1="116" x2="44" y2="165" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="2" />
            <line x1="76" y1="116" x2="76" y2="165" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="2" />
          </g>
        )}
        {look.pantStyle === 'tactical' && (
          <g>
            <rect x="39" y="139" width="18" height="12" rx="3" fill="#0f172a" />
            <rect x="63" y="139" width="18" height="12" rx="3" fill="#0f172a" />
            <rect x="38" y="111" width="44" height="7" rx="2" fill="#0f172a" />
            <rect x="55" y="111" width="10" height="7" rx="1" fill="#eab308" />
          </g>
        )}
        {isSkirt && (
          <path d="M40 110 L80 110 L88 139 L32 139 Z" fill={shirtDark} stroke="#0f172a" strokeOpacity="0.3" strokeWidth="1.5" />
        )}
        {isShorts && (
          <g>
            <rect x="39" y="132" width="18" height="5" rx="2" fill={pantDark} />
            <rect x="63" y="132" width="18" height="5" rx="2" fill={pantDark} />
          </g>
        )}

        {/* Shoes */}
        {renderShoe(48, false)}
        {renderShoe(72, true)}
      </g>

      {/* Arms */}
      <g>
        <rect x={60 - shoulderHalf - 11} y={67} width="12" height="44" rx="6" fill={skin} transform={`rotate(8 ${60 - shoulderHalf - 5} 67)`} />
        <rect x={60 + shoulderHalf - 1} y={67} width="12" height="44" rx="6" fill={skin} transform={`rotate(-8 ${60 + shoulderHalf + 5} 67)`} />
        {/* Sleeves */}
        {(look.shirtStyle === 'hoodie' || look.shirtStyle === 'jacket') ? (
          <g>
            <rect x={60 - shoulderHalf - 12} y={66} width="14" height="32" rx="6" fill={shirtDark} transform={`rotate(8 ${60 - shoulderHalf - 5} 67)`} />
            <rect x={60 + shoulderHalf - 2} y={66} width="14" height="32" rx="6" fill={shirtDark} transform={`rotate(-8 ${60 + shoulderHalf + 5} 67)`} />
          </g>
        ) : (
          <g>
            <rect x={60 - shoulderHalf - 12} y={65} width="14" height="17" rx="5" fill={shirt} transform={`rotate(8 ${60 - shoulderHalf - 5} 67)`} />
            <rect x={60 + shoulderHalf - 2} y={65} width="14" height="17" rx="5" fill={shirt} transform={`rotate(-8 ${60 + shoulderHalf + 5} 67)`} />
          </g>
        )}
      </g>

      {/* Midriff if crop top */}
      {isCrop && (
        <rect x={60 - waistHalf} y={torsoBot - 15} width={waistHalf * 2} height="16" rx="4" fill={skin} />
      )}

      {/* Torso / Outfit */}
      <g>
        <path
          d={`M${60 - shoulderHalf} ${torsoTop} L${60 + shoulderHalf} ${torsoTop} L${60 + waistHalf} ${isCrop ? torsoBot - 14 : torsoBot} L${60 - waistHalf} ${isCrop ? torsoBot - 14 : torsoBot} Z`}
          fill={shirt}
          stroke={shirtDark}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Outfit style accents */}
        {look.shirtStyle === 'hoodie' && (
          <g>
            <path d="M47 64 L60 76 L73 64" fill="none" stroke={shirtHi} strokeWidth="4" strokeLinecap="round" />
            <rect x="47" y="95" width="26" height="12" rx="4" fill={shirtDark} />
            <line x1="56" y1="69" x2="56" y2="83" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="64" y1="69" x2="64" y2="83" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
        {look.shirtStyle === 'jacket' && (
          <g>
            <rect x="52" y="64" width="16" height="50" fill="#f8fafc" />
            <line x1="52" y1="64" x2="52" y2="114" stroke={shirtDark} strokeWidth="2.5" />
            <line x1="68" y1="64" x2="68" y2="114" stroke={shirtDark} strokeWidth="2.5" />
            <path d="M45 64 L52 78 L49 78 L40 66 Z" fill={shirtHi} />
            <path d="M75 64 L68 78 L71 78 L80 66 Z" fill={shirtHi} />
          </g>
        )}
        {look.shirtStyle === 'armor_vest' && (
          <g>
            <rect x="43" y="70" width="34" height="15" rx="3" fill={shirtDark} stroke="#e2e8f0" strokeOpacity="0.4" strokeWidth="1.5" />
            <rect x="46" y="88" width="28" height="18" rx="3" fill={shirtDark} />
            <circle cx="60" cy="77" r="4" fill="#38bdf8" />
          </g>
        )}
        {look.shirtStyle === 'jersey' && (
          <g>
            <rect x="40" y="78" width="40" height="7" fill={shirtHi} opacity="0.85" />
            <text x="60" y="102" textAnchor="middle" fill="#f8fafc" fontSize="18" fontWeight="900" fontFamily="sans-serif">
              7
            </text>
          </g>
        )}
        {look.shirtStyle === 'tee' && (
          <path d="M47 64 Q60 72 73 64" fill={skin} />
        )}
        {look.shirtStyle === 'crop_top' && (
          <g>
            <path d="M48 64 Q60 71 72 64" fill={skin} />
            <rect x={60 - waistHalf - 1} y={torsoBot - 18} width={waistHalf * 2 + 2} height="5" rx="2" fill={shirtHi} />
          </g>
        )}
      </g>

      {/* Neck & Head */}
      <rect x="54" y="54" width="12" height="13" rx="4" fill={skinDark} />
      <rect x="40" y="22" width="40" height="36" rx="14" fill={skin} stroke={skinDark} strokeWidth="1.5" />

      {/* Ears */}
      <circle cx="39" cy="41" r="4.5" fill={skin} />
      <circle cx="81" cy="41" r="4.5" fill={skin} />

      {/* Face */}
      <g>
        {/* Eyes */}
        <circle cx="51" cy="41" r="4.2" fill="#ffffff" />
        <circle cx="69" cy="41" r="4.2" fill="#ffffff" />
        <circle cx="52.2" cy="41" r="2.3" fill="#0f172a" />
        <circle cx="70.2" cy="41" r="2.3" fill="#0f172a" />
        <circle cx="53" cy="39.8" r="0.9" fill="#ffffff" />
        <circle cx="71" cy="39.8" r="0.9" fill="#ffffff" />
        {/* Eyebrows */}
        <line x1="46" y1="34.5" x2="55" y2="35.5" stroke={hairDark} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="65" y1="35.5" x2="74" y2="34.5" stroke={hairDark} strokeWidth="2.4" strokeLinecap="round" />
        {/* Blush / Mouth */}
        {isGirl && (
          <>
            <ellipse cx="45" cy="47" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.45" />
            <ellipse cx="75" cy="47" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.45" />
          </>
        )}
        <path d="M54 49.5 Q60 53.5 66 49.5" fill="none" stroke="#7c2d12" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Front hair */}
      {renderHairFront()}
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
 * Full-body flat-vector portrait of the 5 Readymade Heroes for the 10s Side-by-Side Draft Screen & Shop.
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
      <ellipse cx="60" cy="186" rx="36" ry="6" fill="rgba(0,0,0,0.36)" />

      {heroId === 'trident' && (
        <g>
          {/* Legs */}
          <rect x="39" y="112" width="16" height="62" rx="6" fill="#5fd618" />
          <rect x="65" y="112" width="16" height="62" rx="6" fill="#5fd618" />
          <rect x="37" y="152" width="20" height="31" rx="4" fill="#ea8a1e" />
          <rect x="63" y="152" width="20" height="31" rx="4" fill="#ea8a1e" />
          {/* Arms */}
          <rect x="20" y="68" width="13" height="44" rx="6" fill="#eab676" />
          <rect x="87" y="68" width="13" height="44" rx="6" fill="#eab676" />
          {/* Chest & Shoulders */}
          <path d="M32 64 L88 64 L78 114 L42 114 Z" fill="#eab676" />
          <ellipse cx="33" cy="68" rx="11" ry="9" fill="#ea8a1e" />
          <ellipse cx="87" cy="68" rx="11" ry="9" fill="#ea8a1e" />
          <rect x="40" y="108" width="40" height="10" rx="3" fill="#f97316" />
          <circle cx="60" cy="113" r="4.5" fill="#fde047" />
          {/* Head & Beard */}
          <rect x="40" y="22" width="40" height="38" rx="13" fill="#eab676" />
          <path d="M36 42 C36 16 84 16 84 42 C80 28 40 28 36 42 Z" fill="#451a03" />
          <path d="M40 44 L80 44 C78 60 66 64 60 64 C54 64 42 60 40 44 Z" fill="#451a03" />
          <rect x="44" y="34" width="13" height="7" rx="2" fill="#0f172a" />
          <rect x="63" y="34" width="13" height="7" rx="2" fill="#0f172a" />
          {/* Trident Accent */}
          <line x1="104" y1="30" x2="104" y2="176" stroke="#facc15" strokeWidth="4" />
          <path d="M94 34 L94 18 M104 34 L104 12 M114 34 L114 18 M94 34 L114 34" stroke="#facc15" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'ember' && (
        <g>
          {/* Legs */}
          <rect x="43" y="124" width="12" height="58" rx="5" fill="#f8d2ba" />
          <rect x="65" y="124" width="12" height="58" rx="5" fill="#f8d2ba" />
          <rect x="41" y="156" width="16" height="27" rx="4" fill="#b45309" />
          <rect x="63" y="156" width="16" height="27" rx="4" fill="#b45309" />
          {/* Arms */}
          <rect x="27" y="68" width="10" height="44" rx="5" fill="#f8d2ba" />
          <rect x="83" y="68" width="10" height="44" rx="5" fill="#f8d2ba" />
          {/* Blue scale dress */}
          <path d="M35 64 L85 64 L74 96 L88 134 L32 134 L46 96 Z" fill="#0284c7" />
          <path d="M40 76 L80 76 L74 90 L46 90 Z" fill="#38bdf8" opacity="0.7" />
          <path d="M38 112 L82 112 L86 126 L34 126 Z" fill="#38bdf8" opacity="0.55" />
          {/* Silver Hair */}
          <path d="M34 62 C32 18 88 18 86 62 Z" fill="#e2e8f0" />
          <rect x="41" y="22" width="38" height="36" rx="14" fill="#f8d2ba" />
          <path d="M38 38 C38 16 82 16 82 38 C74 26 46 26 38 38 Z" fill="#f1f5f9" />
          <circle cx="51" cy="40" r="3.6" fill="#0f172a" />
          <circle cx="69" cy="40" r="3.6" fill="#0f172a" />
          <path d="M54 48 Q60 52 66 48" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Mini dragon on shoulder */}
          <circle cx="88" cy="54" r="7" fill="#f59e0b" />
          <circle cx="91" cy="52" r="1.6" fill="#0f172a" />
          <path d="M95 53 L109 49 L104 59 Z" fill="#f97316" />
        </g>
      )}

      {heroId === 'crimson' && (
        <g>
          {/* Red armor legs */}
          <rect x="40" y="112" width="16" height="66" rx="6" fill="#dc2626" />
          <rect x="64" y="112" width="16" height="66" rx="6" fill="#dc2626" />
          <rect x="38" y="168" width="20" height="15" rx="4" fill="#451a03" />
          <rect x="62" y="168" width="20" height="15" rx="4" fill="#451a03" />
          {/* Arms */}
          <rect x="20" y="66" width="13" height="44" rx="6" fill="#f5c4a1" />
          <rect x="87" y="66" width="13" height="44" rx="6" fill="#f5c4a1" />
          {/* Yellow Tee + Tactical belt */}
          <path d="M32 64 L88 64 L81 114 L39 114 Z" fill="#facc15" />
          <rect x="37" y="106" width="46" height="10" rx="2" fill="#451a03" />
          <circle cx="60" cy="111" r="6" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
          {/* Katana hilts */}
          <rect x="36" y="42" width="6" height="22" rx="2" fill="#1e293b" transform="rotate(-18 39 52)" />
          <rect x="78" y="42" width="6" height="22" rx="2" fill="#1e293b" transform="rotate(18 81 52)" />
          {/* Red Mask */}
          <rect x="41" y="20" width="38" height="39" rx="12" fill="#dc2626" />
          <ellipse cx="50" cy="39" rx="7" ry="9" fill="#0f172a" />
          <ellipse cx="70" cy="39" rx="7" ry="9" fill="#0f172a" />
          <ellipse cx="50" cy="39" rx="3.5" ry="2.2" fill="#ffffff" />
          <ellipse cx="70" cy="39" rx="3.5" ry="2.2" fill="#ffffff" />
        </g>
      )}

      {heroId === 'jester' && (
        <g>
          {/* Legs */}
          <rect x="42" y="124" width="13" height="58" rx="5" fill="#dc2626" />
          <rect x="65" y="124" width="13" height="58" rx="5" fill="#0ea5e9" />
          <rect x="40" y="168" width="17" height="15" rx="4" fill="#1e293b" />
          <rect x="63" y="168" width="17" height="15" rx="4" fill="#1e293b" />
          {/* Arms */}
          <rect x="26" y="68" width="11" height="44" rx="5" fill="#fde2d2" />
          <rect x="83" y="68" width="11" height="44" rx="5" fill="#fde2d2" />
          {/* Split Red/Blue Top & Skirt */}
          <path d="M36 64 L60 64 L60 98 L44 98 Z" fill="#dc2626" />
          <path d="M60 64 L84 64 L76 98 L60 98 Z" fill="#0ea5e9" />
          <rect x="44" y="96" width="32" height="12" fill="#fde2d2" />
          <path d="M44 108 L60 108 L60 130 L34 130 Z" fill="#dc2626" />
          <path d="M60 108 L76 108 L86 130 L60 130 Z" fill="#0ea5e9" />
          {/* Twin Pigtails */}
          <path d="M37 32 L18 58 L30 62 Z" fill="#f472b6" />
          <path d="M83 32 L102 58 L90 62 Z" fill="#38bdf8" />
          <rect x="41" y="22" width="38" height="36" rx="14" fill="#fde2d2" />
          <path d="M38 35 C38 17 82 17 82 35 Z" fill="#fde047" />
          <rect x="43" y="34" width="34" height="10" rx="5" fill="#0f172a" />
          <circle cx="51" cy="39" r="3" fill="#ffffff" />
          <circle cx="69" cy="39" r="3" fill="#ffffff" />
          <path d="M53 50 Q60 54 67 50" stroke="#e11d48" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'ratmech' && (
        <g>
          {/* Red mech legs */}
          <rect x="39" y="112" width="17" height="66" rx="6" fill="#dc2626" />
          <rect x="64" y="112" width="17" height="66" rx="6" fill="#dc2626" />
          <rect x="36" y="168" width="23" height="15" rx="4" fill="#334155" />
          <rect x="61" y="168" width="23" height="15" rx="4" fill="#334155" />
          {/* Arms */}
          <rect x="19" y="66" width="13" height="44" rx="6" fill="#ef4444" />
          <rect x="88" y="66" width="13" height="44" rx="6" fill="#ef4444" />
          {/* Green rib torso */}
          <path d="M32 64 L88 64 L81 114 L39 114 Z" fill="#65a30d" />
          <line x1="42" y1="76" x2="78" y2="76" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <line x1="43" y1="88" x2="77" y2="88" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <line x1="45" y1="100" x2="75" y2="100" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="68" r="10" fill="#475569" />
          <circle cx="88" cy="68" r="10" fill="#475569" />
          {/* Green Head + Rat Ears Hat */}
          <rect x="42" y="22" width="36" height="39" rx="10" fill="#84cc16" />
          <circle cx="33" cy="24" r="11" fill="#475569" />
          <circle cx="33" cy="24" r="6" fill="#fda4af" />
          <circle cx="87" cy="24" r="11" fill="#475569" />
          <circle cx="87" cy="24" r="6" fill="#fda4af" />
          <path d="M38 30 L82 30 L60 8 Z" fill="#475569" />
          <circle cx="51" cy="40" r="4.5" fill="#ffffff" />
          <circle cx="69" cy="40" r="4.5" fill="#ffffff" />
          <circle cx="51.5" cy="40" r="2.2" fill="#0f172a" />
          <circle cx="69.5" cy="40" r="2.2" fill="#0f172a" />
          <rect x="48" y="49" width="24" height="6" rx="2" fill="#ffffff" />
        </g>
      )}
    </svg>
  );
};
