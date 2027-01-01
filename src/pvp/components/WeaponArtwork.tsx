import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Clock, Flame, Lock, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import {
  AVENGER_HEROES,
  getDefaultLoadout,
  getTierWeapons,
  getWeaponById,
  type AvengerWeaponDef,
  type GunStyle,
  type WeaponFxTag,
  type WeaponTier,
} from '../config/avengersConfig';
import {
  CustomCharacterSvg,
  ReadymadeFullBodySvg,
} from './CustomCharacterPreview';
import {
  getArmorPercent,
} from '../config/customCharacter';
import type { PvpFighterNet } from '../types/pvpTypes';

const FX_LABELS: Record<WeaponFxTag, { label: string; color: string }> = {
  rapid_flash: { label: 'RAPID SPIKE', color: '#facc15' },
  shock_ring: { label: 'PULSE RING', color: '#f87171' },
  laser_burst: { label: 'LASER BURST', color: '#5eead4' },
  acid_bubbles: { label: 'TOXIC BUBBLE', color: '#a3e635' },
  flame_stream: { label: 'FIRE STREAM', color: '#fb923c' },
  razor_saw: { label: 'RICOCHET SAW', color: '#2dd4bf' },
  plasma_wave: { label: 'PLASMA WAVE', color: '#38bdf8' },
  smoke_rocket: { label: 'ROCKET BLAST', color: '#fb923c' },
  hyper_rail: { label: 'RAIL BEAM', color: '#38bdf8' },
  frost_cloud: { label: 'CRYO CLOUD', color: '#67e8f9' },
  twin_fire: { label: 'TWIN DRAGON', color: '#f97316' },
  boom_wave: { label: 'SHOCK SLAM', color: '#f43f5e' },
  homing_drone: { label: 'PIXEL DRONE', color: '#fde047' },
  mega_bio: { label: 'MEGA BIO', color: '#bef264' },
  sky_lightning: { label: 'SKY BOLT', color: '#7dd3fc' },
};

const TIER_META: Record<WeaponTier, { title: string; subtitle: string; accent: string; badgeBg: string }> = {
  1: {
    title: 'ROUND 1 · TIER 1 ARSENAL',
    subtitle: 'Pick 3 starter weapons before the bell!',
    accent: '#38bdf8',
    badgeBg: 'rgba(56,189,248,0.18)',
  },
  2: {
    title: 'ROUND 2 · TIER 2 HEAVY ARSENAL',
    subtitle: 'Upgraded firepower — pick any 3 weapons!',
    accent: '#fb923c',
    badgeBg: 'rgba(251,146,60,0.2)',
  },
  3: {
    title: 'ROUND 3 · TIER 3 ULTIMATE ARSENAL',
    subtitle: 'Final showdown — pick your 3 mega weapons!',
    accent: '#facc15',
    badgeBg: 'rgba(250,204,21,0.2)',
  },
};

export interface WeaponIllustrationProps {
  gunStyle: GunStyle;
  fxTag?: WeaponFxTag;
  animated?: boolean;
  width?: number | string;
  height?: number | string;
}

/**
 * Exact flat-vector SVG artwork matching the 15 weapons from the reference sheets,
 * paired with lightweight GPU-animated FX layers (zero canvas/gradient overhead).
 */
export const WeaponIllustration: React.FC<WeaponIllustrationProps> = React.memo(
  ({ gunStyle, fxTag, animated = false, width = '100%', height = '100%' }) => {
    const showFx = animated && Boolean(fxTag);

    return (
      <svg
        viewBox="0 0 180 96"
        width={width}
        height={height}
        style={{ display: 'block', overflow: 'visible' }}
      >
        <defs>
          <radialGradient id="waGlowRed" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fecaca" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#ef4444" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#dc2626" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="waGlowGreen" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ecfccb" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#a3e635" stopOpacity="0.72" />
            <stop offset="70%" stopColor="#4ade80" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="waGlowCyan" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.7" />
            <stop offset="72%" stopColor="#3b82f6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="waGlowOrange" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
            <stop offset="38%" stopColor="#fb923c" stopOpacity="0.68" />
            <stop offset="75%" stopColor="#f97316" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="waGlowYellow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="40%" stopColor="#fde047" stopOpacity="0.62" />
            <stop offset="78%" stopColor="#facc15" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="waGlowPink" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#ec4899" stopOpacity="0.58" />
            <stop offset="76%" stopColor="#a855f7" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#9333ea" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* LIVE ANIMATED FX LAYER (borderless soft glow halos matching reference art) */}
        {showFx && fxTag === 'rapid_flash' && (
          <g className="wfx-flicker">
            <circle cx="122" cy="43" r="22" fill="url(#waGlowYellow)" />
            <polygon points="108,42 128,24 123,39 144,30 128,43 160,42 128,49 138,63 121,50 110,56" fill="#fde047" />
            <polygon points="110,43 124,33 121,42 146,42 123,48 128,56 110,48" fill="#ffffff" />
            <polygon points="128,40 174,16 132,46" fill="#ec4899" opacity="0.88" />
            <polygon points="128,42 168,20 131,44" fill="#fce7f3" />
          </g>
        )}

        {showFx && fxTag === 'shock_ring' && (
          <g transform="translate(126,44)">
            <circle className="wfx-pulse" r="34" fill="url(#waGlowRed)" />
            <circle className="wfx-pulse-delay" r="21" fill="none" stroke="#ef4444" strokeWidth="2.5" opacity="0.6" />
            <circle r="11" fill="#f87171" opacity="0.65" />
            <circle r="6" fill="#ffffff" />
          </g>
        )}

        {showFx && fxTag === 'laser_burst' && (
          <g className="wfx-flicker">
            <circle cx="132" cy="40" r="24" fill="url(#waGlowCyan)" />
            <rect x="108" y="34" width="60" height="8" rx="4" fill="#5eead4" />
            <rect x="112" y="36.5" width="54" height="3" rx="1.5" fill="#ffffff" />
            <circle cx="144" cy="54" r="4.5" fill="#fde047" />
            <circle cx="162" cy="48" r="3.2" fill="#ec4899" />
          </g>
        )}

        {showFx && (fxTag === 'acid_bubbles' || fxTag === 'mega_bio') && (
          <g transform="translate(136,44)">
            <circle className="wfx-pulse" r={fxTag === 'mega_bio' ? 38 : 34} fill="url(#waGlowGreen)" />
            <circle r={fxTag === 'mega_bio' ? 25 : 21} fill="#84cc16" opacity="0.32" />
            <circle cx="-4" cy="-4" r={fxTag === 'mega_bio' ? 11 : 9} fill="#a3e635" />
            <circle cx="7" cy="4" r={fxTag === 'mega_bio' ? 9 : 7.5} fill="#84cc16" />
            <circle cx="3" cy="-8" r="6" fill="#bef264" />
            <circle cx="-7" cy="6" r="6.5" fill="#65a30d" />
            <circle cx="-6" cy="-7" r="3.5" fill="#ecfccb" />
            <circle cx="5" cy="1" r="2.8" fill="#fef08a" />
            <circle cx="18" cy="-12" r="3" fill="#bef264" />
            <circle cx="-18" cy="10" r="2.5" fill="#a3e635" />
          </g>
        )}

        {showFx && fxTag === 'flame_stream' && (
          <g className="wfx-flicker">
            <circle cx="134" cy="40" r="30" fill="url(#waGlowPink)" />
            <ellipse cx="132" cy="42" rx="22" ry="12" transform="rotate(-14 132 42)" fill="#f97316" />
            <ellipse cx="135" cy="41" rx="15" ry="7.5" transform="rotate(-14 135 41)" fill="#fde047" />
            <ellipse cx="129" cy="43" rx="9" ry="4.5" transform="rotate(-14 129 43)" fill="#ffffff" />
            <circle cx="152" cy="30" r="5" fill="#ec4899" opacity="0.88" />
            <circle cx="163" cy="24" r="3.5" fill="#fde047" />
            <circle cx="158" cy="42" r="4" fill="#fb923c" opacity="0.9" />
            <circle cx="146" cy="52" r="3" fill="#a855f7" opacity="0.85" />
          </g>
        )}

        {showFx && fxTag === 'razor_saw' && (
          <g>
            <line x1="92" y1="42" x2="146" y2="42" stroke="rgba(103,232,249,0.52)" strokeWidth="10" strokeLinecap="round" />
            <line x1="96" y1="42" x2="146" y2="42" stroke="rgba(255,255,255,0.72)" strokeWidth="2.8" strokeLinecap="round" />
            <g transform="translate(148,42)">
              <circle r="22" fill="url(#waGlowCyan)" />
              <g className="wfx-spin">
                <path
                  d="M0,-18 L5,-11 L13,-13 L11,-5 L18,0 L11,5 L13,13 L5,11 L0,18 L-5,11 L-13,13 L-11,5 L-18,0 L-11,-5 L-13,-13 L-5,-11 Z"
                  fill="#2dd4bf"
                />
                <circle r="9.5" fill="#0f766e" />
                <circle r="5" fill="#5eead4" />
                <circle r="2.6" fill="#ffffff" />
              </g>
            </g>
          </g>
        )}

        {showFx && fxTag === 'plasma_wave' && (
          <g className="wfx-flicker">
            <circle cx="122" cy="42" r="28" fill="url(#waGlowCyan)" />
            <path
              d="M96,42 Q114,24 134,40 T172,30"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="15"
              strokeLinecap="round"
              opacity="0.52"
            />
            <path
              d="M98,42 Q114,26 134,40 T168,31"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M100,42 Q114,30 132,40 T164,33"
              fill="none"
              stroke="#ecfeff"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <polygon points="146,16 148,21 153,23 148,25 146,30 144,25 139,23 144,21" fill="#ffffff" />
            <polygon points="164,46 166,50 170,51 166,53 164,57 162,53 158,51 162,50" fill="#ffffff" />
          </g>
        )}

        {showFx && fxTag === 'smoke_rocket' && (
          <g>
            <circle cx="106" cy="44" r="14" fill="#38bdf8" opacity="0.72" />
            <circle cx="120" cy="39" r="12" fill="#67e8f9" opacity="0.88" />
            <circle cx="114" cy="31" r="6" fill="#38bdf8" opacity="0.8" />
            <circle cx="128" cy="47" r="7" fill="#a5f3fc" />
            <circle cx="132" cy="37" r="6.5" fill="#fef9c3" />
            <circle cx="101" cy="33" r="3" fill="#bae6fd" />
            <g transform="translate(150,32) rotate(-20)" className="wfx-float">
              <rect x="-14" y="-6.5" width="20" height="13" rx="2.5" fill="#14b8a6" />
              <rect x="-5" y="-6.5" width="5" height="13" fill="#facc15" />
              <rect x="-14" y="-6.5" width="18" height="3.5" rx="1.5" fill="#5eead4" opacity="0.65" />
              <polygon points="6,-8 20,0 6,8" fill="#fb923c" />
              <polygon points="6,-7 19,0 6,-1" fill="#fde047" />
              <polygon points="-14,-10 -8,-6.5 -14,-6.5" fill="#facc15" />
              <polygon points="-14,10 -8,6.5 -14,6.5" fill="#f97316" />
            </g>
          </g>
        )}

        {showFx && fxTag === 'hyper_rail' && (
          <g className="wfx-flicker">
            <circle cx="124" cy="42" r="28" fill="url(#waGlowOrange)" />
            <polygon points="104,42 172,22 172,62" fill="url(#waGlowOrange)" opacity="0.7" />
            <rect x="108" y="38" width="66" height="8" rx="4" fill="#fb923c" opacity="0.78" />
            <rect x="108" y="40" width="66" height="4" rx="2" fill="#ffffff" />
            <circle cx="138" cy="34" r="2.2" fill="#fef08a" />
            <circle cx="152" cy="48" r="2.5" fill="#fde047" />
            <circle cx="164" cy="38" r="2" fill="#ffffff" />
            <polygon points="154,18 156,24 162,26 156,28 154,34 152,28 146,26 152,24" fill="#ffffff" />
          </g>
        )}

        {showFx && fxTag === 'frost_cloud' && (
          <g className="wfx-pulse">
            <circle cx="136" cy="44" r="30" fill="url(#waGlowCyan)" />
            <circle cx="122" cy="45" r="14" fill="#67e8f9" opacity="0.82" />
            <circle cx="138" cy="38" r="12" fill="#a5f3fc" opacity="0.88" />
            <circle cx="144" cy="52" r="10" fill="#22d3ee" opacity="0.82" />
            <circle cx="158" cy="43" r="8" fill="#ecfeff" />
            <polygon points="148,26 151,32 157,35 151,38 148,44 145,38 139,35 145,32" fill="#ffffff" />
          </g>
        )}

        {showFx && fxTag === 'twin_fire' && (
          <g className="wfx-flicker">
            <circle cx="136" cy="42" r="28" fill="url(#waGlowOrange)" />
            <path d="M104,32 Q132,18 166,30 Q138,40 104,32 Z" fill="#f97316" />
            <path d="M108,32 Q128,24 150,30 Q132,35 108,32 Z" fill="#fef08a" />
            <path d="M104,52 Q134,40 168,52 Q140,64 104,52 Z" fill="#ef4444" />
            <path d="M108,52 Q130,46 152,52 Q132,57 108,52 Z" fill="#fde047" />
          </g>
        )}

        {showFx && fxTag === 'boom_wave' && (
          <g transform="translate(128,46)">
            <circle className="wfx-pulse" r="30" fill="url(#waGlowYellow)" />
            <circle className="wfx-pulse-delay" r="20" fill="none" stroke="#f43f5e" strokeWidth="3.5" strokeDasharray="8 6" />
            <polygon points="0,-16 5,-5 16,-4 7,4 10,15 0,9 -10,15 -7,4 -16,-4 -5,-5" fill="#fde047" />
            <polygon points="0,-9 3,-3 9,-2 4,2 6,9 0,5 -6,9 -4,2 -9,-2 -3,-3" fill="#ffffff" />
          </g>
        )}

        {showFx && fxTag === 'homing_drone' && (
          <g>
            <polygon points="104,40 144,24 144,54" fill="rgba(253,224,71,0.28)" />
            <g transform="translate(148,38)" className="wfx-float">
              <rect x="-14" y="-3" width="28" height="6" rx="2.5" fill="#f8fafc" />
              <rect x="-3" y="-14" width="6" height="28" rx="2.5" fill="#f8fafc" />
              <polygon points="0,-11 11,0 0,11 -11,0" fill="#ef4444" />
              <polygon points="0,-7.5 7.5,0 0,7.5 -7.5,0" fill="#fde047" />
              <polygon points="0,-4.5 4.5,0 0,4.5 -4.5,0" fill="#22d3ee" />
            </g>
          </g>
        )}

        {showFx && fxTag === 'sky_lightning' && (
          <g className="wfx-flicker">
            <circle cx="128" cy="46" r="32" fill="url(#waGlowCyan)" />
            <polyline
              points="132,6 118,32 136,34 114,68 128,68 118,92"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="11"
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity="0.52"
            />
            <polyline
              points="132,6 118,32 136,34 114,68 128,68 118,92"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <polyline
              points="132,6 118,32 136,34 114,68 128,68 118,92"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* WEAPON SILHOUETTES — 15 BORDERLESS FLAT-VECTOR EXACT REFERENCE DESIGNS */}
        {gunStyle === 'smg' && (
          <g transform="translate(18,22)">
            {/* Dark grip behind */}
            <rect x="14" y="28" width="14" height="24" rx="3" fill="#4c1d95" transform="rotate(-14 21 40)" />
            {/* 3 slanted bright gold magazines */}
            {[28, 39, 50].map((mx, i) => (
              <g key={mx} transform={`rotate(8 ${mx} 36)`}>
                <rect x={mx} y="25" width="9" height="25" rx="1.8" fill={i === 1 ? '#facc15' : '#eab308'} />
                <rect x={mx + 1.5} y="26" width="3" height="22" rx="1" fill="#fef08a" opacity="0.65" />
              </g>
            ))}
            {/* Chunky lavender receiver */}
            <rect x="4" y="8" width="70" height="24" rx="5.5" fill="#c4b5fd" />
            <rect x="4" y="23" width="70" height="9" rx="3" fill="#8b5cf6" />
            <rect x="6" y="10" width="60" height="5" rx="2.5" fill="#ede9fe" opacity="0.7" />
            {/* 2 rows of 5 vent dots */}
            {[14, 24, 34, 44, 54].map((vx) => (
              <g key={vx}>
                <circle cx={vx} cy="15.5" r="2.2" fill="#1e1b4b" />
                <circle cx={vx + 2} cy="22" r="2.2" fill="#1e1b4b" />
              </g>
            ))}
            {/* Sleek silver nose block + dark muzzle port */}
            <rect x="68" y="9" width="22" height="22" rx="4" fill="#e2e8f0" />
            <rect x="68" y="22" width="22" height="9" rx="2.5" fill="#94a3b8" />
            <rect x="88" y="14" width="6" height="12" rx="2" fill="#334155" />
          </g>
        )}

        {gunStyle === 'pistol' && (
          <g transform="translate(26,20)">
            {/* Subtle rear red halo behind muzzle if static */}
            {!showFx && <circle cx="88" cy="24" r="20" fill="url(#waGlowRed)" />}
            {/* Crimson grip & frame */}
            <rect x="16" y="28" width="14" height="26" rx="3" fill="#b91c1c" transform="rotate(-12 23 41)" />
            <rect x="16" y="28" width="6" height="24" rx="2" fill="#ef4444" transform="rotate(-12 23 41)" />
            <rect x="6" y="13" width="52" height="22" rx="7" fill="#dc2626" />
            <rect x="8" y="15" width="44" height="5" rx="2.5" fill="#f87171" />
            {/* Bright blue angled side fin */}
            <polygon points="24,14 48,5 56,17 28,22" fill="#0ea5e9" />
            <polygon points="28,15 47,8 50,12 31,18" fill="#7dd3fc" opacity="0.7" />
            {/* Warm yellow/orange chunky barrel w/ bevel + dark vent dots */}
            <rect x="38" y="12" width="38" height="22" rx="7" fill="#f59e0b" />
            <rect x="40" y="13" width="32" height="7" rx="3.5" fill="#fde047" />
            <circle cx="52" cy="24" r="3" fill="#451a03" />
            <circle cx="62" cy="21" r="2.2" fill="#7c2d12" />
            {/* Silver collar + white glowing tip */}
            <rect x="74" y="15" width="7" height="16" rx="2" fill="#cbd5e1" />
            <circle cx="86" cy="23" r="6.5" fill="#fecaca" />
            <circle cx="87" cy="23" r="4" fill="#ffffff" />
          </g>
        )}

        {gunStyle === 'mint_blaster' && (
          <g transform="translate(20,22)">
            <rect x="16" y="28" width="14" height="23" rx="3" fill="#7e22ce" transform="rotate(-10 23 39)" />
            <rect x="6" y="11" width="76" height="23" rx="7" fill="#2dd4bf" />
            <rect x="8" y="13" width="66" height="6" rx="3" fill="#99f6e4" opacity="0.75" />
            <rect x="26" y="6" width="22" height="33" rx="5" fill="#facc15" />
            <rect x="29" y="8" width="7" height="29" rx="2" fill="#fef08a" opacity="0.7" />
            <circle cx="37" cy="22" r="5" fill="#a855f7" />
            <circle cx="37" cy="22" r="2.3" fill="#fde047" />
            <rect x="76" y="14" width="16" height="17" rx="3.5" fill="#ec4899" />
            <rect x="54" y="17" width="15" height="9" rx="2.5" fill="#0f766e" />
            {[57, 62, 67].map((mx) => (
              <circle key={mx} cx={mx} cy="21.5" r="1.5" fill="#5eead4" />
            ))}
          </g>
        )}

        {gunStyle === 'bubble_gun' && (
          <g transform="translate(16,18)">
            {!showFx && <circle cx="110" cy="28" r="24" fill="url(#waGlowGreen)" />}
            {/* Cyan dual-bubble rear tank */}
            <rect x="2" y="26" width="38" height="21" rx="10.5" fill="#0284c7" />
            <circle cx="13" cy="36.5" r="7.5" fill="#38bdf8" />
            <circle cx="11" cy="34.5" r="3.2" fill="#ffffff" />
            <circle cx="29" cy="36.5" r="7.5" fill="#38bdf8" />
            <circle cx="27" cy="34.5" r="3.2" fill="#ffffff" />
            {/* Gold carry handle & front collar */}
            <path d="M18,22 L32,8 L52,8 L52,16 L36,16 L26,26 Z" fill="#facc15" />
            {/* Ribbed bright lime barrel */}
            <rect x="36" y="10" width="48" height="32" rx="9" fill="#84cc16" />
            <rect x="38" y="12" width="42" height="7" rx="3.5" fill="#bef264" opacity="0.78" />
            {[46, 56, 66, 76].map((rx) => (
              <rect key={rx} x={rx} y="12" width="4" height="28" rx="1.5" fill="#4d7c0f" opacity="0.65" />
            ))}
            <rect x="38" y="5" width="11" height="42" rx="4" fill="#facc15" />
            <rect x="74" y="9" width="10" height="34" rx="4" fill="#eab308" />
            {/* Teal nozzle tip */}
            <ellipse cx="90" cy="26" rx="7" ry="13" fill="#0ea5e9" />
            <ellipse cx="91" cy="26" rx="3.5" ry="9" fill="#0c4a6e" />
          </g>
        )}

        {gunStyle === 'flamer' && (
          <g transform="translate(8,20)">
            {/* Bottom magenta connecting pipe */}
            <path d="M14,34 L14,48 L48,48 L72,48 L84,26" fill="none" stroke="#c026d3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Rear stock + hazard stripes */}
            <rect x="2" y="20" width="18" height="20" rx="3.5" fill="#facc15" />
            <path d="M5,22 L10,22 L5,38 L2,38 Z M13,22 L18,22 L13,38 L9,38 Z" fill="#1e293b" opacity="0.82" />
            {/* Crimson elbow housing */}
            <path d="M14,34 L28,16 L44,16 L36,36 Z" fill="#dc2626" />
            {/* Diagonal magenta main tube */}
            <path d="M26,20 L86,16 L86,28 L26,32 Z" fill="#c026d3" />
            <path d="M28,21 L84,18 L84,22 L28,25 Z" fill="#e879f9" opacity="0.72" />
            {/* Hex fuel canister with glowing honeycomb cells */}
            <polygon points="39,35 59,35 66,46 59,57 39,57 32,46" fill="#9d174d" />
            <polygon points="41,38 49,38 52,43 49,47 41,47 38,43" fill="#fb923c" />
            <polygon points="42.5,39.5 47.5,39.5 49.5,43 47.5,45.5 42.5,45.5 40.5,43" fill="#fef08a" />
            <polygon points="51,42 58,42 61,46 58,51 51,51 48,46" fill="#f97316" />
            <polygon points="52.5,43.5 56.5,43.5 58.5,46 56.5,49.5 52.5,49.5 50.5,46" fill="#fde047" />
            <polygon points="41,48 48,48 51,53 48,56 41,56 38,53" fill="#fb923c" />
            {/* Copper ignition nozzle */}
            <rect x="83" y="13" width="13" height="16" rx="3" fill="#f97316" />
            <rect x="84" y="14" width="10" height="5" rx="2" fill="#fde047" />
          </g>
        )}

        {gunStyle === 'saw_launcher' && (
          <g transform="translate(16,20)">
            {/* Brown angled grip */}
            <rect x="16" y="30" width="14" height="24" rx="3" fill="#92400e" transform="rotate(-14 23 42)" />
            {/* Cobalt blue body */}
            <rect x="6" y="12" width="72" height="24" rx="7" fill="#2563eb" />
            <rect x="8" y="14" width="62" height="6" rx="3" fill="#60a5fa" opacity="0.75" />
            {/* Yellow guard & rail */}
            <rect x="24" y="6" width="26" height="36" rx="5" fill="#facc15" />
            <rect x="28" y="9" width="7" height="30" rx="2" fill="#fef08a" opacity="0.68" />
            <rect x="54" y="16" width="18" height="15" rx="2.5" fill="#0f766e" />
            {/* Front teal spinning sawblade */}
            <g transform="translate(86,24)">
              <path
                d="M0,-15 L4,-9 L11,-11 L9,-4 L15,0 L9,4 L11,11 L4,9 L0,15 L-4,9 L-11,11 L-9,4 L-15,0 L-9,-4 L-11,-11 L-4,-9 Z"
                fill="#2dd4bf"
              />
              <circle r="7.5" fill="#0f766e" />
              <circle r="3.6" fill="#ffffff" />
            </g>
          </g>
        )}

        {gunStyle === 'plasma_cannon' && (
          <g transform="translate(22,20)">
            {!showFx && <circle cx="76" cy="24" r="24" fill="url(#waGlowCyan)" />}
            {/* Hot-pink curved drum & grip */}
            <path d="M10,24 L48,22 L42,54 L20,54 L24,36 L10,36 Z" fill="#ec4899" />
            <path d="M12,25 L44,23 L42,29 L12,31 Z" fill="#f9a8d4" opacity="0.72" />
            <circle cx="28" cy="24" r="8" fill="#be185d" />
            <circle cx="28" cy="24" r="5" fill="#facc15" />
            <circle cx="28" cy="24" r="2.2" fill="#be185d" />
            {/* Curved twin neon-green fork prongs */}
            <path d="M38,14 Q68,0 92,4 Q72,16 58,20 Q72,30 92,42 Q68,46 38,34 Z" fill="#4ade80" />
            <path d="M40,16 Q66,6 84,8 Q66,18 54,20 Z" fill="#bbf7d0" opacity="0.72" />
            {/* Glowing cyan-white core */}
            <ellipse cx="64" cy="24" rx="14" ry="8" fill="#38bdf8" />
            <ellipse cx="64" cy="24" rx="8" ry="4.5" fill="#e0f2fe" />
            <ellipse cx="64" cy="24" rx="4.5" ry="2.5" fill="#ffffff" />
          </g>
        )}

        {gunStyle === 'rocket_launcher' && (
          <g transform="translate(10,18)">
            {/* Brown rear buttstock w/ yellow hazard bars */}
            <rect x="2" y="18" width="16" height="22" rx="3" fill="#78350f" />
            <path d="M5,20 L10,20 L6,38 L3,38 Z M12,20 L16,20 L13,38 L10,38 Z" fill="#facc15" opacity="0.85" />
            {/* Angled brown pistol grip */}
            <rect x="18" y="30" width="14" height="26" rx="3" fill="#92400e" transform="rotate(-12 25 43)" />
            {/* Yellow front support */}
            <rect x="44" y="30" width="10" height="20" rx="2" fill="#facc15" />
            {/* Hot-pink triangular launcher housing */}
            <polygon points="12,14 78,10 88,34 12,34" fill="#ec4899" />
            <polygon points="14,15 74,12 76,18 14,20" fill="#f9a8d4" opacity="0.65" />
            {/* 4 teal vertical vents along top ridge */}
            <rect x="28" y="6" width="32" height="14" rx="3" fill="#14b8a6" />
            {[32, 39, 46, 53].map((rx) => (
              <rect key={rx} x={rx} y="9" width="3.5" height="8" rx="1" fill="#0f766e" />
            ))}
            {/* Rocket tip peeking out muzzle */}
            <polygon points="82,12 99,22 82,32" fill="#fb923c" />
            <polygon points="82,13 97,22 82,21" fill="#fde047" />
          </g>
        )}

        {gunStyle === 'coil_railgun' && (
          <g transform="translate(12,18)">
            {/* Yellow/white pommel knob */}
            <circle cx="8" cy="26" r="7" fill="#facc15" />
            <circle cx="6.5" cy="24.5" r="3" fill="#ffffff" />
            {/* Cyan coiled rear spring */}
            {[16, 21, 26].map((sx) => (
              <rect key={sx} x={sx} y="18" width="3.5" height="16" rx="1.5" fill="#22d3ee" />
            ))}
            {/* Crimson collar */}
            <rect x="30" y="12" width="7" height="28" rx="2" fill="#ef4444" />
            {/* Teal vertical coil fins above & below barrel */}
            {[42, 50, 58, 66].map((cx) => (
              <rect key={cx} x={cx} y="5" width="5" height="42" rx="2" fill="#2dd4bf" opacity="0.92" />
            ))}
            {/* Bright white cylindrical barrel */}
            <rect x="35" y="14" width="44" height="24" rx="6" fill="#f8fafc" />
            <rect x="35" y="29" width="44" height="9" rx="3" fill="#cbd5e1" />
            {/* Red 4-pt diamond star emblem */}
            <polygon points="56,16 59,23 67,26 59,29 56,36 53,29 45,26 53,23" fill="#ef4444" />
            <polygon points="56,20 58,24 62,26 58,28 56,32 54,28 50,26 54,24" fill="#fca5a5" />
            {/* Gold C-guard bracket */}
            <path d="M72,9 L86,9 L90,26 L86,43 L72,43 L76,37 L82,37 L84,26 L82,15 L76,15 Z" fill="#f59e0b" />
            <rect x="86" y="18" width="8" height="16" rx="3" fill="#fef08a" />
          </g>
        )}

        {gunStyle === 'cryo_cannon' && (
          <g transform="translate(18,22)">
            <rect x="16" y="28" width="14" height="24" rx="3" fill="#7c2d12" transform="rotate(-12 23 40)" />
            <polygon points="6,12 76,12 86,24 76,34 6,34" fill="#ef4444" />
            <polygon points="8,14 73,14 78,20 8,20" fill="#fca5a5" opacity="0.65" />
            <rect x="24" y="5" width="24" height="14" rx="4" fill="#f8fafc" />
            <rect x="52" y="15" width="22" height="16" rx="3" fill="#22d3ee" />
            <rect x="54" y="17" width="16" height="5" rx="2" fill="#cffafe" />
            <rect x="78" y="17" width="14" height="12" rx="3" fill="#a5f3fc" />
          </g>
        )}

        {gunStyle === 'fire_blaster' && (
          <g transform="translate(12,18)">
            {/* Blue heavy minigun housing (REX-9 reference) */}
            <rect x="16" y="32" width="14" height="22" rx="3" fill="#1e3a8a" />
            <rect x="6" y="10" width="76" height="22" rx="6" fill="#2563eb" />
            <rect x="8" y="12" width="68" height="6" rx="3" fill="#60a5fa" opacity="0.72" />
            {/* Lower gold/orange ammo drum w/ glowing hex cells */}
            <rect x="28" y="28" width="44" height="22" rx="8" fill="#1e40af" />
            {[36, 46, 56, 64].map((hx) => (
              <circle key={hx} cx={hx} cy="39" r="3.6" fill="#facc15" />
            ))}
            {[38, 48, 58].map((hx) => (
              <circle key={hx} cx={hx} cy="33" r="2.6" fill="#fb923c" />
            ))}
            {/* Front muzzle cone */}
            <rect x="80" y="13" width="14" height="16" rx="3" fill="#facc15" />
            <polygon points="92,11 104,21 92,31" fill="#fb923c" />
          </g>
        )}

        {gunStyle === 'shock_hammer' && (
          <g transform="translate(26,16)">
            <rect x="4" y="34" width="66" height="12" rx="5" fill="#f8fafc" transform="rotate(-18 37 40)" />
            <rect x="6" y="42" width="18" height="10" rx="3" fill="#f43f5e" transform="rotate(-18 15 47)" />
            <g transform="translate(64,28) rotate(-18)">
              <rect x="-18" y="-22" width="36" height="44" rx="8" fill="#ef4444" />
              <rect x="-12" y="-22" width="24" height="44" rx="3" fill="#38bdf8" />
              <rect x="-20" y="-12" width="40" height="8" rx="2" fill="#facc15" />
              <polygon points="0,-6 4,4 -4,4" fill="#ffffff" />
            </g>
          </g>
        )}

        {gunStyle === 'drone_launcher' && (
          <g transform="translate(18,22)">
            <rect x="6" y="18" width="22" height="14" rx="7" fill="#cbd5e1" />
            <rect x="38" y="6" width="16" height="40" rx="3" fill="#2dd4bf" />
            <rect x="20" y="14" width="58" height="22" rx="6" fill="#f8fafc" />
            <path d="M62,10 L84,8 L84,42 L62,40 L70,25 Z" fill="#f59e0b" />
            <rect x="52" y="17" width="18" height="16" rx="3" fill="#ef4444" />
            <polygon points="44,25 56,19 56,31" fill="#ffffff" />
          </g>
        )}

        {gunStyle === 'mega_bubble' && (
          <g transform="translate(14,18)">
            {!showFx && <circle cx="106" cy="28" r="24" fill="url(#waGlowGreen)" />}
            <rect x="18" y="34" width="16" height="24" rx="3" fill="#b45309" />
            <polygon points="2,14 20,20 20,38 2,44" fill="#a3e635" />
            <rect x="18" y="14" width="66" height="28" rx="9" fill="#65a30d" />
            <rect x="22" y="17" width="58" height="7" rx="3.5" fill="#bef264" opacity="0.7" />
            <rect x="38" y="8" width="26" height="40" rx="5" fill="#facc15" />
            <circle cx="51" cy="28" r="8" fill="#bef264" />
            <circle cx="51" cy="28" r="4" fill="#3f6212" />
            <polygon points="82,18 98,28 82,38" fill="#fb923c" />
          </g>
        )}

        {gunStyle === 'storm_trident' && (
          <g transform="translate(16,22)">
            {!showFx && <circle cx="88" cy="26" r="22" fill="url(#waGlowCyan)" />}
            <rect x="6" y="21" width="68" height="10" rx="4" fill="#f59e0b" />
            <rect x="8" y="22.5" width="62" height="3" rx="1.5" fill="#fef08a" opacity="0.75" />
            <circle cx="10" cy="26" r="6" fill="#fde047" />
            <polygon points="62,10 74,10 78,26 74,42 62,42 66,26" fill="#facc15" />
            <polygon points="74,21 102,26 74,31" fill="#fde047" />
            <path d="M70,12 Q88,4 96,12 L78,20 Z" fill="#facc15" />
            <path d="M70,40 Q88,48 96,40 L78,32 Z" fill="#facc15" />
            <circle cx="68" cy="26" r="4.5" fill="#38bdf8" />
            <circle cx="68" cy="26" r="2" fill="#ffffff" />
          </g>
        )}
      </svg>
    );
  }
);

export interface WeaponDraftModalProps {
  round: number;
  tier: WeaponTier;
  phaseTimer: number;
  initialIds?: string[];
  confirmed: boolean;
  opponentConfirmed: boolean;
  opponentName: string;
  meFighter?: PvpFighterNet;
  oppFighter?: PvpFighterNet;
  onUpdateSelection: (weaponIds: string[], confirm: boolean) => void;
}

interface WeaponDraftCardProps {
  weapon: AvengerWeaponDef;
  slotIdx: number;
  confirmed: boolean;
  onToggle: (w: AvengerWeaponDef) => void;
}

const WeaponDraftCard: React.FC<WeaponDraftCardProps> = React.memo(
  ({ weapon: w, slotIdx, confirmed, onToggle }) => {
    const selected = slotIdx !== -1;
    const fxMeta = w.fxTag ? FX_LABELS[w.fxTag] : { label: 'ENERGY BLAST', color: w.glowColor };
    const dmgPct = Math.min(100, Math.round(((w.damage * Math.max(1, w.burstCount)) / 65) * 100));
    const ratePct = Math.min(100, Math.round((1 - Math.min(0.95, w.cooldownSec / 1.2)) * 100));
    const splashPct = Math.min(100, Math.round((w.splashRadius / 125) * 100));

    return (
      <button
        type="button"
        disabled={confirmed}
        onClick={() => onToggle(w)}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          padding: '10px 12px 12px',
          borderRadius: '16px',
          backgroundColor: selected ? '#162447' : '#0f1730',
          border: selected ? '3px solid #facc15' : '2px solid rgba(255,255,255,0.14)',
          boxShadow: selected ? '0 0 18px rgba(250,204,21,0.32)' : '0 4px 14px rgba(0,0,0,0.4)',
          cursor: confirmed ? 'default' : 'pointer',
          transition: 'transform 120ms ease, border-color 120ms ease',
          opacity: confirmed && !selected ? 0.52 : 1,
        }}
      >
        {/* Slot Number Badge */}
        <div
          style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            width: '28px',
            height: '28px',
            borderRadius: '9999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: selected ? '#facc15' : 'rgba(15,23,42,0.85)',
            border: selected ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.25)',
            color: selected ? '#0f172a' : '#64748b',
            fontSize: '13px',
            fontWeight: 900,
            zIndex: 2,
          }}
        >
          {selected ? slotIdx + 1 : '+'}
        </div>

        {/* FX Tag Chip */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            alignSelf: 'flex-start',
            padding: '2px 8px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(2,6,23,0.7)',
            border: `1.5px solid ${fxMeta.color}`,
            color: fxMeta.color,
            fontSize: '10px',
            fontWeight: 900,
            letterSpacing: '0.06em',
          }}
        >
          <Zap style={{ width: '10px', height: '10px' }} />
          {fxMeta.label}
        </div>

        {/* Exact Flat-Vector Weapon Artwork + Animated FX */}
        <div
          style={{
            width: '100%',
            height: '86px',
            marginTop: '4px',
            borderRadius: '10px',
            backgroundColor: '#070c1c',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2px 6px',
          }}
        >
          <WeaponIllustration gunStyle={w.gunStyle} fxTag={w.fxTag} animated />
        </div>

        {/* Name */}
        <div
          style={{
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
          }}
        >
          <span style={{ fontSize: '14px', fontWeight: 900, color: '#ffffff' }}>
            {w.name}
          </span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', fontFamily: 'monospace' }}>
            {w.energyCost} EN
          </span>
        </div>

        {/* Compact Stat Bars */}
        <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {[
            { lbl: 'DMG', val: dmgPct, col: '#f43f5e' },
            { lbl: 'SPD', val: ratePct, col: '#38bdf8' },
            { lbl: 'AOE', val: Math.max(12, splashPct), col: '#facc15' },
          ].map((s) => (
            <div key={s.lbl} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '26px', fontSize: '9px', fontWeight: 800, color: '#94a3b8' }}>
                {s.lbl}
              </span>
              <div
                style={{
                  flex: 1,
                  height: '6px',
                  borderRadius: '9999px',
                  backgroundColor: '#1e293b',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${s.val}%`,
                    height: '100%',
                    backgroundColor: s.col,
                    borderRadius: '9999px',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </button>
    );
  }
);

export const WeaponDraftModal: React.FC<WeaponDraftModalProps> = ({
  round,
  tier,
  phaseTimer,
  initialIds,
  confirmed,
  opponentConfirmed,
  opponentName,
  meFighter,
  oppFighter,
  onUpdateSelection,
}) => {
  const pool = useMemo(() => getTierWeapons(tier), [tier]);
  const meta = TIER_META[tier];

  const [pickedIds, setPickedIds] = useState<string[]>(() => {
    if (initialIds && initialIds.length > 0) return initialIds.slice(0, 3);
    return [];
  });
  const pickedIdsRef = React.useRef<string[]>(pickedIds);
  pickedIdsRef.current = pickedIds;

  // Reset local picks whenever entering a new round/tier draft
  useEffect(() => {
    const next = initialIds && initialIds.length > 0 ? initialIds.slice(0, 3) : [];
    pickedIdsRef.current = next;
    setPickedIds(next);
  }, [round, tier]);

  const toggleWeapon = useCallback(
    (w: AvengerWeaponDef) => {
      if (confirmed) return;
      const prev = pickedIdsRef.current;
      let next: string[];
      if (prev.includes(w.id)) {
        next = prev.filter((id) => id !== w.id);
      } else if (prev.length < 3) {
        next = [...prev, w.id];
      } else {
        next = [prev[1], prev[2], w.id];
      }
      pickedIdsRef.current = next;
      setPickedIds(next);
      onUpdateSelection(next, false);
    },
    [confirmed, onUpdateSelection]
  );

  const handleLockIn = () => {
    if (confirmed) return;
    const finalIds = [...pickedIds];
    for (const defId of getDefaultLoadout(tier)) {
      if (finalIds.length >= 3) break;
      if (!finalIds.includes(defId)) finalIds.push(defId);
    }
    for (const w of pool) {
      if (finalIds.length >= 3) break;
      if (!finalIds.includes(w.id)) finalIds.push(w.id);
    }
    setPickedIds(finalIds);
    onUpdateSelection(finalIds, true);
  };

  const secLeft = Math.max(0, Math.ceil(phaseTimer));
  const urgent = secLeft <= 3;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(6, 10, 24, 0.88)',
        padding: '14px',
        overflowY: 'auto',
      }}
    >
      {/* Pure CSS GPU keyframes for weapon FX previews */}
      <style>{`
        @keyframes wfxSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes wfxPulse { 0%,100% { transform: scale(0.9); opacity: 0.72; } 50% { transform: scale(1.14); opacity: 1; } }
        @keyframes wfxFlicker { 0%,100% { opacity: 0.78; transform: scaleX(0.96); } 50% { opacity: 1; transform: scaleX(1.04); } }
        @keyframes wfxFloat { 0%,100% { transform: translateY(-2px); } 50% { transform: translateY(3px); } }
        @keyframes wfxUrgent { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        .wfx-spin { animation: wfxSpin 1.1s linear infinite; transform-origin: center; will-change: transform; }
        .wfx-pulse { animation: wfxPulse 1.1s ease-in-out infinite; transform-origin: center; will-change: transform, opacity; }
        .wfx-pulse-delay { animation: wfxPulse 1.1s ease-in-out 0.35s infinite; transform-origin: center; will-change: transform, opacity; }
        .wfx-flicker { animation: wfxFlicker 0.38s ease-in-out infinite; transform-origin: left center; will-change: transform, opacity; }
        .wfx-float { animation: wfxFloat 1.2s ease-in-out infinite; will-change: transform; }
        .wfx-urgent { animation: wfxUrgent 0.55s ease-in-out infinite; will-change: transform; }
      `}</style>

      <div
        style={{
          width: '100%',
          maxWidth: '940px',
          borderRadius: '22px',
          backgroundColor: '#0b1228',
          border: `3px solid ${meta.accent}`,
          boxShadow: '0 22px 60px rgba(0,0,0,0.75)',
          overflow: 'hidden',
          color: '#f8fafc',
        }}
      >
        {/* Top Draft Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 20px',
            backgroundColor: '#080d1d',
            borderBottom: '2px solid rgba(255,255,255,0.12)',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 10px',
                borderRadius: '9999px',
                backgroundColor: meta.badgeBg,
                color: meta.accent,
                fontSize: '11px',
                fontWeight: 900,
                letterSpacing: '0.08em',
              }}
            >
              <Sparkles style={{ width: '13px', height: '13px' }} />
              {meta.title}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: '28px',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.05,
                marginTop: '4px',
              }}
            >
              CHOOSE YOUR 3 WEAPONS
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
              {meta.subtitle}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Opponent Ready Status */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '12px',
                backgroundColor: opponentConfirmed ? 'rgba(16,185,129,0.2)' : 'rgba(30,41,59,0.85)',
                border: opponentConfirmed ? '2px solid #34d399' : '2px solid rgba(255,255,255,0.18)',
                fontSize: '12px',
                fontWeight: 800,
                color: opponentConfirmed ? '#6ee7b7' : '#cbd5e1',
              }}
            >
              {opponentConfirmed ? (
                <ShieldCheck style={{ width: '15px', height: '15px' }} />
              ) : (
                <Clock style={{ width: '15px', height: '15px' }} />
              )}
              <span>
                {opponentName}: {opponentConfirmed ? 'READY' : 'PICKING...'}
              </span>
            </div>

            {/* 10-Second Countdown Badge */}
            <div
              className={urgent ? 'wfx-urgent' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '14px',
                backgroundColor: urgent ? '#dc2626' : '#172554',
                border: urgent ? '3px solid #fecaca' : `3px solid ${meta.accent}`,
                fontSize: '24px',
                fontWeight: 900,
                fontFamily: 'monospace',
                color: '#ffffff',
                minWidth: '82px',
                justifyContent: 'center',
              }}
            >
              <span>{secLeft}s</span>
            </div>
          </div>
        </div>

        {/* Side-by-Side Fighters Face-Off Banner */}
        {(meFighter || oppFighter) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'stretch',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '10px 18px',
              background: 'linear-gradient(90deg, rgba(6,182,212,0.16) 0%, rgba(11,18,40,0.96) 50%, rgba(225,29,72,0.16) 100%)',
              borderBottom: '2px solid rgba(255,255,255,0.10)',
            }}
          >
            {/* Left Fighter (You) */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <div
                style={{
                  width: '82px',
                  height: '108px',
                  borderRadius: '14px',
                  backgroundColor: '#0f172a',
                  border: confirmed ? '2px solid #34d399' : '2px solid rgba(56,189,248,0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                {meFighter?.heroId === 'custom' ? (
                  <CustomCharacterSvg look={meFighter.customLook} size={62} />
                ) : meFighter ? (
                  <ReadymadeFullBodySvg heroId={meFighter.heroId} size={62} />
                ) : null}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '10px', fontWeight: 900, color: '#38bdf8', letterSpacing: '0.08em' }}>
                  YOU · {meFighter ? AVENGER_HEROES[meFighter.heroId].name : 'FIGHTER'}
                </div>
                <div
                  style={{
                    fontSize: '16px',
                    fontWeight: 900,
                    color: '#ffffff',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {meFighter?.username || 'YOU'}
                </div>
                {meFighter && (
                  <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap', fontSize: '10px', fontWeight: 800 }}>
                    <span style={{ color: '#4ade80' }}>HP {meFighter.maxHp}</span>
                    <span style={{ color: '#38bdf8' }}>STA {meFighter.maxEnergy}</span>
                    <span style={{ color: '#facc15' }}>ARM {getArmorPercent(meFighter.armorLevel ?? meFighter.statLevels?.armor ?? 0)}%</span>
                  </div>
                )}
                <div
                  style={{
                    display: 'inline-block',
                    marginTop: '4px',
                    padding: '2px 7px',
                    borderRadius: '6px',
                    fontSize: '9px',
                    fontWeight: 900,
                    backgroundColor: confirmed ? 'rgba(16,185,129,0.22)' : 'rgba(56,189,248,0.16)',
                    color: confirmed ? '#6ee7b7' : '#7dd3fc',
                  }}
                >
                  {confirmed ? 'READY' : 'PICKING...'}
                </div>
              </div>
            </div>

            {/* Center VS Emblem */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 6px', flexShrink: 0 }}>
              <div
                className="font-display"
                style={{
                  fontSize: '26px',
                  fontWeight: 900,
                  color: '#facc15',
                  lineHeight: 1,
                }}
              >
                VS
              </div>
              <div style={{ fontSize: '9px', fontWeight: 800, color: '#94a3b8', marginTop: '2px' }}>
                R{round}
              </div>
            </div>

            {/* Right Fighter (Opponent) */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', minWidth: 0, textAlign: 'right' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '10px', fontWeight: 900, color: '#fb7185', letterSpacing: '0.08em' }}>
                  {oppFighter ? AVENGER_HEROES[oppFighter.heroId].name : 'RIVAL'} · FOE
                </div>
                <div
                  style={{
                    fontSize: '16px',
                    fontWeight: 900,
                    color: '#ffffff',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {oppFighter?.username || opponentName}
                </div>
                {oppFighter && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '4px', flexWrap: 'wrap', fontSize: '10px', fontWeight: 800 }}>
                    <span style={{ color: '#4ade80' }}>HP {oppFighter.maxHp}</span>
                    <span style={{ color: '#38bdf8' }}>STA {oppFighter.maxEnergy}</span>
                    <span style={{ color: '#facc15' }}>ARM {getArmorPercent(oppFighter.armorLevel ?? oppFighter.statLevels?.armor ?? 0)}%</span>
                  </div>
                )}
                <div
                  style={{
                    display: 'inline-block',
                    marginTop: '4px',
                    padding: '2px 7px',
                    borderRadius: '6px',
                    fontSize: '9px',
                    fontWeight: 900,
                    backgroundColor: opponentConfirmed ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.16)',
                    color: opponentConfirmed ? '#6ee7b7' : '#fda4af',
                  }}
                >
                  {opponentConfirmed ? 'READY' : 'PICKING...'}
                </div>
              </div>
              <div
                style={{
                  width: '82px',
                  height: '108px',
                  borderRadius: '14px',
                  backgroundColor: '#0f172a',
                  border: opponentConfirmed ? '2px solid #34d399' : '2px solid rgba(244,63,94,0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                {oppFighter?.heroId === 'custom' ? (
                  <CustomCharacterSvg look={oppFighter.customLook} size={62} flipX />
                ) : oppFighter ? (
                  <ReadymadeFullBodySvg heroId={oppFighter.heroId} size={62} flipX />
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* 3x2 Weapon Cards Grid */}
        <div
          style={{
            padding: '12px 18px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))',
            gap: '10px',
          }}
        >
          {pool.map((w) => (
            <WeaponDraftCard
              key={w.id}
              weapon={w}
              slotIdx={pickedIds.indexOf(w.id)}
              confirmed={confirmed}
              onToggle={toggleWeapon}
            />
          ))}
        </div>

        {/* Bottom 3 Armed Slots + Lock-In Button */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 18px 16px',
            backgroundColor: '#080d1d',
            borderTop: '2px solid rgba(255,255,255,0.12)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {[0, 1, 2].map((slot) => {
              const id = pickedIds[slot];
              const w = id ? getWeaponById(id, tier) : null;
              return (
                <div
                  key={slot}
                  style={{
                    width: '132px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: w ? '#172554' : '#0f172a',
                    border: w ? '2px solid #facc15' : '2px dashed rgba(255,255,255,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 8px',
                  }}
                >
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '6px',
                      backgroundColor: w ? '#facc15' : '#1e293b',
                      color: w ? '#0f172a' : '#64748b',
                      fontSize: '11px',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {slot + 1}
                  </div>
                  {w ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0, flex: 1 }}>
                      <div style={{ width: '44px', height: '30px', flexShrink: 0 }}>
                        <WeaponIllustration gunStyle={w.gunStyle} animated={false} />
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          color: '#ffffff',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {w.shortLabel}
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 700 }}>
                      Empty Slot
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={confirmed}
            onClick={handleLockIn}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '12px 26px',
              borderRadius: '14px',
              backgroundColor: confirmed ? '#10b981' : '#facc15',
              border: confirmed ? '3px solid #a7f3d0' : '3px solid #ffffff',
              color: '#0f172a',
              fontSize: '18px',
              fontWeight: 900,
              letterSpacing: '0.04em',
              cursor: confirmed ? 'default' : 'pointer',
              boxShadow: confirmed ? '0 0 18px rgba(16,185,129,0.5)' : '0 0 18px rgba(250,204,21,0.45)',
            }}
          >
            {confirmed ? (
              <>
                <Check style={{ width: '20px', height: '20px', strokeWidth: 3 }} />
                <span>LOCKED IN!</span>
              </>
            ) : (
              <>
                {pickedIds.length === 3 ? (
                  <Flame style={{ width: '20px', height: '20px' }} />
                ) : (
                  <Lock style={{ width: '18px', height: '18px' }} />
                )}
                <span>{pickedIds.length === 3 ? 'LOCK IN & FIGHT!' : `AUTO-FILL (${pickedIds.length}/3)`}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
