import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Crown,
  Globe,
  Heart,
  Lock,
  LogIn,
  RotateCcw,
  Search,
  Send,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  AuthUserSummary,
  PlayerProgress,
  PvpInviteRecord,
  UsernameLookupResult,
} from '../../services/firebaseBridge';
import {
  AVENGER_HERO_ORDER,
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  getDefaultLoadout,
  getTierWeapons,
  getWeaponById,
  type AvengerHeroId,
  type WeaponTier,
} from '../config/avengersConfig';
import { PvpArenaRenderer } from '../engine/arenaRenderer';
import {
  computeAiInput,
  createAiBrainState,
  pickAiHero,
  type AiBrainState,
  type AiDifficulty,
} from '../engine/pvpAi';
import { pvpSound } from '../audio/pvpAudio';
import {
  applyWeaponSelection,
  buildSimSnapshot,
  createSimRoom,
  sanitizeInput,
  stepSimRoom,
  type SimRoom,
} from '../engine/pvpSimulation';
import { FirebaseWebRtcPvpClient } from '../network/webrtcPvpClient';
import { PvpTouchControls, useIsTouchGameDevice, type JoystickVector } from './TouchJoystick';
import { WeaponDraftModal, WeaponIllustration } from './WeaponArtwork';
import {
  CustomCharacterSvg,
  OutfitItemThumbSvg,
  ReadymadeFullBodySvg,
  SignatureOutfitCardArt,
} from './CustomCharacterPreview';
import {
  CUSTOM_UPGRADE_MAX_LEVEL,
  DEFAULT_CUSTOM_LOOK_BOY,
  DEFAULT_CUSTOM_LOOK_GIRL,
  HAIR_COLOR_OPTIONS,
  OUTFIT_COLOR_OPTIONS,
  PANT_COLOR_OPTIONS,
  READYMADE_HERO_ORDER,
  READYMADE_HERO_SHOP,
  SHOE_COLOR_OPTIONS,
  SKIN_TONE_OPTIONS,
  computeEnergyRegen,
  computeMaxEnergy,
  computeMaxHp,
  darkenHex,
  findMatchingSignatureOutfit,
  getActiveHeroFromRoster,
  getArmorPercent,
  getCustomUpgradeCost,
  getHairOptionsForGender,
  getPantOptionsForGender,
  getShirtOptionsForGender,
  getShoeOptionsForGender,
  getSignatureOutfitsForGender,
  lightenHex,
  sanitizePvpRoster,
  type CustomCharacterConfig,
  type CustomGender,
  type FighterStatLevels,
  type PvpRosterProgress,
  type ReadymadeHeroId,
  type SignatureOutfitDef,
} from '../config/customCharacter';
import type {
  ClientToServerMsg,
  PvpInputState,
  PvpLiveInvite,
  PvpSnapshot,
  ServerToClientMsg,
} from '../types/pvpTypes';

export interface PvpBridgeState {
  authUser: AuthUserSummary | null;
  progress: PlayerProgress;
  lobbyOpen: boolean;
  muted: boolean;
  cloudHydrated?: boolean;
}

interface PvpOverlayProps {
  state: PvpBridgeState;
  onCloseLobby: () => void;
  onRequestGoogleSignIn: () => void;
  onProgressUpdated: (next: PlayerProgress) => void;
}

type LobbyView = 'MENU' | 'QUEUEING' | 'WAITING_INVITE' | 'BATTLE';

const ARENA_ROUND_LABELS = ['STEEL FOUNDRY', 'STORM CITADEL', 'ORBITAL HANGAR'];

const BrawlerAvatar: React.FC<{
  heroId: AvengerHeroId;
  customLook?: CustomCharacterConfig;
  size?: number;
  flip?: boolean;
}> = React.memo(({
  heroId,
  customLook,
  size = 56,
  flip = false,
}) => {
  const h = AVENGER_HEROES[heroId];
  if (heroId === 'custom') {
    const look = customLook || DEFAULT_CUSTOM_LOOK_BOY;
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full border-[3px] border-white bg-[#172554] overflow-hidden shrink-0 shadow-lg flex items-center justify-center"
      >
        <div
          style={{
            width: size * 1.15,
            height: size * 1.85,
            marginTop: size * 0.72,
            transform: flip ? 'scaleX(-1)' : undefined,
          }}
          className="flex items-start justify-center shrink-0"
        >
          <CustomCharacterSvg look={look} size={Math.round(size * 1.12)} />
        </div>
      </div>
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full border-[3px] border-white bg-[#172554] overflow-hidden shrink-0 shadow-lg flex items-center justify-center"
    >
      <svg
        viewBox="-36 -48 72 72"
        className="w-full h-full"
        style={flip ? { transform: 'scaleX(-1)' } : undefined}
      >
        {/* Shoulders / Torso */}
        <rect x="-24" y="2" width="48" height="28" rx="10" fill={heroId === 'crimson' ? '#fde047' : h.primaryColor} />
        <rect x="6" y="4" width="14" height="24" rx="5" fill="#ffffff" opacity="0.14" />
        {heroId === 'trident' && (
          <>
            {/* Layered orange scale pauldrons & pink seashell chest badge */}
            <circle cx="-22" cy="8" r="10" fill="#ea580c" />
            <circle cx="22" cy="8" r="10" fill="#ea580c" />
            <circle cx="-22" cy="5" r="6" fill="#fb923c" />
            <circle cx="22" cy="5" r="6" fill="#fb923c" />
            <path d="M -6 10 A 6 6 0 0 1 6 10 L 3 16 L -3 16 Z" fill="#f43f5e" />
            {/* Dark flowing hair & full beard */}
            <rect x="-22" y="-28" width="44" height="38" rx="17" fill="#4a2511" />
            <rect x="-14" y="-24" width="28" height="28" rx="12" fill="#eab676" />
            <path d="M -15 -4 Q 0 19 15 -4 L 15 6 Q 0 21 -15 6 Z" fill="#4a2511" />
            <rect x="-11" y="-5" width="22" height="6" rx="3" fill="#4a2511" />
            <path d="M -16 -16 A 16 16 0 0 1 16 -16 Z" fill="#5c2e14" />
            <rect x="-10" y="-17" width="8.5" height="3" rx="1" fill="#2d1407" />
            <rect x="2.5" y="-17" width="8.5" height="3" rx="1" fill="#2d1407" />
            <circle cx="-4" cy="-11" r="2.6" fill="#0f172a" />
            <circle cx="6.5" cy="-11" r="2.6" fill="#0f172a" />
            <rect x="-4" y="0" width="8" height="2.4" rx="1" fill="#f3d1ad" />
          </>
        )}
        {heroId === 'ember' && (
          <>
            {/* Sky-blue ruffled dress & scale diamonds */}
            <circle cx="-22" cy="7" r="9" fill="#38bdf8" />
            <circle cx="22" cy="7" r="9" fill="#38bdf8" />
            <polygon points="-8,8 -3,13 -8,18 -13,13" fill="#7dd3fc" />
            <polygon points="8,8 13,13 8,18 3,13" fill="#7dd3fc" />
            {/* Silver-white wavy braided hair */}
            <ellipse cx="-18" cy="-2" rx="10" ry="20" fill="#e2e8f0" />
            <circle cx="0" cy="-10" r="19" fill={h.skinColor} />
            <path d="M -19 -14 A 19 19 0 0 1 19 -14 Z" fill="#f1f5f9" />
            <ellipse cx="-10" cy="-18" rx="8" ry="5" fill="#cbd5e1" transform="rotate(-18 -10 -18)" />
            {/* Blush cheeks + dot eyes + smile */}
            <circle cx="-2" cy="-3" r="3" fill="#fb7185" opacity="0.55" />
            <circle cx="13" cy="-3" r="3" fill="#fb7185" opacity="0.55" />
            <circle cx="2" cy="-8" r="2.8" fill="#0f172a" />
            <circle cx="11" cy="-8" r="2.6" fill="#0f172a" />
            <path d="M 3 -1 Q 7 3 11 -1" fill="none" stroke="#e11d48" strokeWidth="2.4" strokeLinecap="round" />
            {/* Tiny golden shoulder mini-dragon peek */}
            <circle cx="21" cy="-16" r="5" fill="#facc15" />
            <polygon points="25,-18 33,-16 25,-13" fill="#f97316" />
          </>
        )}
        {heroId === 'crimson' && (
          <>
            {/* Crossed katana hilts w/ white diamond grip wrap dots */}
            <line x1="-24" y1="-8" x2="-12" y2="8" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="24" y1="-8" x2="12" y2="8" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="-21" cy="-4" r="1.6" fill="#ffffff" />
            <circle cx="-17" cy="1" r="1.6" fill="#ffffff" />
            <circle cx="21" cy="-4" r="1.6" fill="#ffffff" />
            <circle cx="17" cy="1" r="1.6" fill="#ffffff" />
            <circle cx="-25" cy="-9" r="3.5" fill="#f8fafc" />
            <circle cx="25" cy="-9" r="3.5" fill="#f8fafc" />
            {/* Crimson mask knot tails */}
            <polygon points="-16,-22 -30,-30 -26,-17" fill="#ef4444" />
            <polygon points="-16,-16 -29,-12 -24,-22" fill="#dc2626" />
            {/* Crimson mask */}
            <rect x="-20" y="-28" width="40" height="36" rx="12" fill="#ef4444" />
            <rect x="4" y="-24" width="11" height="28" rx="5" fill="#f87171" opacity="0.4" />
            <ellipse cx="-6" cy="-10" rx="8" ry="11" fill="#0f172a" />
            <ellipse cx="11" cy="-10" rx="7" ry="10" fill="#0f172a" />
            <polygon points="-11,-14 0,-9 -8,-6" fill="#fff" />
            <polygon points="16,-14 6,-9 14,-6" fill="#fff" />
          </>
        )}
        {heroId === 'jester' && (
          <>
            {/* Split red / sky-blue bodice */}
            <rect x="-24" y="2" width="24" height="22" rx="6" fill="#ef4444" />
            <rect x="0" y="2" width="24" height="22" rx="6" fill="#0ea5e9" />
            {/* Twin blonde pigtails with red / sky-blue dyed tips */}
            <ellipse cx="-24" cy="-8" rx="7" ry="16" fill="#fde047" />
            <ellipse cx="-27" cy="2" rx="6" ry="9" fill="#f43f5e" />
            <ellipse cx="24" cy="-8" rx="7" ry="16" fill="#fde047" />
            <ellipse cx="27" cy="2" rx="6" ry="9" fill="#0ea5e9" />
            <circle cx="-18" cy="-21" r="4" fill="#dc2626" />
            <circle cx="18" cy="-21" r="4" fill="#0284c7" />
            {/* Fair face & blonde crown */}
            <circle cx="0" cy="-10" r="19" fill={h.skinColor} />
            <path d="M -19 -14 A 19 19 0 0 1 19 -14 Z" fill="#fde047" />
            {/* Black domino mask w/ crisp white eyes & red smirk */}
            <rect x="-15" y="-15" width="30" height="12" rx="6" fill="#0f172a" />
            <ellipse cx="-4" cy="-9" rx="4" ry="3" fill="#ffffff" />
            <ellipse cx="9" cy="-9" rx="3.8" ry="2.9" fill="#ffffff" />
            <circle cx="-3" cy="-9" r="1.6" fill="#0f172a" />
            <circle cx="10" cy="-9" r="1.6" fill="#0f172a" />
            <path d="M -1 0 Q 4 5 9 0" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {heroId === 'ratmech' && (
          <>
            {/* Glossy red shoulder pauldrons & curved rib stripes */}
            <circle cx="-22" cy="8" r="9" fill="#ef4444" />
            <circle cx="22" cy="8" r="9" fill="#ef4444" />
            <circle cx="-20" cy="5.5" r="3" fill="#fca5a5" opacity="0.7" />
            <circle cx="24" cy="5.5" r="3" fill="#fca5a5" opacity="0.7" />
            <rect x="-15" y="10" width="30" height="4" rx="2" fill="#ef4444" />
            <rect x="-13" y="18" width="26" height="4" rx="2" fill="#ef4444" />
            {/* Lime pickle head */}
            <rect x="-18" y="-26" width="36" height="34" rx="14" fill="#7ed932" />
            <rect x="4" y="-22" width="9" height="24" rx="4.5" fill="#bef264" opacity="0.55" />
            {/* Round grey rat ears with pink inner */}
            <circle cx="-19" cy="-26" r="10" fill="#64748b" />
            <circle cx="19" cy="-26" r="10" fill="#64748b" />
            <circle cx="-19" cy="-26" r="5" fill="#f9a8d4" />
            <circle cx="19" cy="-26" r="5" fill="#f9a8d4" />
            {/* Pointed grey rat hat with nose dot & X mark */}
            <polygon points="-24,-20 0,-44 24,-20" fill="#64748b" />
            <circle cx="0" cy="-42" r="3" fill="#1e293b" />
            <path d="M -4 -31 L 4 -23 M 4 -31 L -4 -23" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
            {/* Bright cyan angry eyebrows + bulging white eyes + buck-tooth grin */}
            <rect x="-9" y="-19" width="12" height="3.5" rx="1.5" fill="#22d3ee" transform="rotate(14 -3 -17)" />
            <rect x="4" y="-19" width="11" height="3.5" rx="1.5" fill="#22d3ee" transform="rotate(-14 9 -17)" />
            <circle cx="-2" cy="-10" r="6" fill="#fff" />
            <circle cx="11" cy="-10" r="5.5" fill="#fff" />
            <circle cx="0" cy="-10" r="2.6" fill="#0f172a" />
            <circle cx="12" cy="-10" r="2.3" fill="#0f172a" />
            <rect x="-6" y="-1" width="20" height="7" rx="3" fill="#1e293b" />
            <rect x="-3" y="0" width="4" height="3.5" fill="#fff" />
            <rect x="2" y="0" width="4" height="3.5" fill="#fff" />
            <rect x="7" y="0" width="4" height="3.5" fill="#fff" />
          </>
        )}
      </svg>
    </div>
  );
});

export const PvpOverlay: React.FC<PvpOverlayProps> = ({
  state,
  onCloseLobby,
  onRequestGoogleSignIn,
  onProgressUpdated,
}) => {
  const { authUser, progress, lobbyOpen, muted } = state;

  const pvpRoster = useMemo(() => sanitizePvpRoster(progress.pvpRoster), [progress.pvpRoster]);
  const selectedHero: AvengerHeroId = getActiveHeroFromRoster(pvpRoster);
  const curLook = pvpRoster.customLook;
  const curGender = curLook.gender;
  const matchedOutfit = useMemo(() => findMatchingSignatureOutfit(curLook), [curLook]);
  const genderOutfits = useMemo(() => getSignatureOutfitsForGender(curGender), [curGender]);
  const genderHair = useMemo(() => getHairOptionsForGender(curGender), [curGender]);
  const genderShirts = useMemo(() => getShirtOptionsForGender(curGender), [curGender]);
  const genderPants = useMemo(() => getPantOptionsForGender(curGender), [curGender]);
  const genderShoes = useMemo(() => getShoeOptionsForGender(curGender), [curGender]);
  const [pvpTab, setPvpTab] = useState<'custom' | 'readymade'>(pvpRoster.activeMode);
  const [customSubTab, setCustomSubTab] = useState<'outfits' | 'mix' | 'upgrade'>('outfits');
  const [mixCat, setMixCat] = useState<'hair' | 'shirt' | 'pant' | 'shoe' | 'skin'>('hair');
  const [shopNotice, setShopNotice] = useState('');
  const rosterRef = useRef<PvpRosterProgress>(pvpRoster);
  rosterRef.current = pvpRoster;
  const selectedHeroRef = useRef<AvengerHeroId>(selectedHero);
  selectedHeroRef.current = selectedHero;

  const commitRoster = useCallback(
    (nextRoster: PvpRosterProgress, nextSkulls?: number) => {
      const clean = sanitizePvpRoster(nextRoster);
      rosterRef.current = clean;
      onProgressUpdated({
        ...progressRef.current,
        skulls: nextSkulls !== undefined ? Math.max(0, Math.round(nextSkulls)) : progressRef.current.skulls,
        pvpRoster: clean,
      });
    },
    [onProgressUpdated]
  );

  const updateCustomLook = useCallback(
    (patch: Partial<CustomCharacterConfig>) => {
      const cur = rosterRef.current;
      commitRoster({
        ...cur,
        activeMode: 'custom',
        customLook: { ...cur.customLook, ...patch },
      });
    },
    [commitRoster]
  );

  const applySignatureOutfit = useCallback(
    (outfit: SignatureOutfitDef) => {
      const cur = rosterRef.current;
      commitRoster({
        ...cur,
        activeMode: 'custom',
        customLook: {
          ...cur.customLook,
          gender: outfit.gender,
          hairStyle: outfit.hairStyle,
          hairColor: outfit.hairColor,
          shirtStyle: outfit.shirtStyle,
          shirtColor: outfit.shirtColor,
          pantStyle: outfit.pantStyle,
          pantColor: outfit.pantColor,
          shoeStyle: outfit.shoeStyle,
          shoeColor: outfit.shoeColor,
        },
      });
    },
    [commitRoster]
  );

  const handleSelectGender = useCallback(
    (gender: CustomGender) => {
      const cur = rosterRef.current;
      const def = gender === 'girl' ? DEFAULT_CUSTOM_LOOK_GIRL : DEFAULT_CUSTOM_LOOK_BOY;
      commitRoster({
        ...cur,
        activeMode: 'custom',
        customLook: {
          ...def,
          skinTone: cur.customLook.skinTone || def.skinTone,
        },
      });
    },
    [commitRoster]
  );

  const handleUpgradeCustomStat = useCallback(
    (stat: keyof FighterStatLevels) => {
      const cur = rosterRef.current;
      const curLv = cur.customLevels[stat];
      if (curLv >= CUSTOM_UPGRADE_MAX_LEVEL) return;
      const cost = getCustomUpgradeCost(stat, curLv);
      const curSkulls = progressRef.current.skulls || 0;
      if (curSkulls < cost) {
        setShopNotice(`Need ${cost} Skulls to upgrade ${stat.toUpperCase()}.`);
        return;
      }
      setShopNotice(`${stat.toUpperCase()} upgraded to Lv.${curLv + 1}!`);
      commitRoster(
        {
          ...cur,
          activeMode: 'custom',
          customLevels: {
            ...cur.customLevels,
            [stat]: curLv + 1,
          },
        },
        curSkulls - cost
      );
    },
    [commitRoster]
  );

  const handleBuyReadymadeHero = useCallback(
    (hid: ReadymadeHeroId) => {
      const cur = rosterRef.current;
      if (cur.unlockedReadymadeHeroes.includes(hid)) {
        commitRoster({ ...cur, activeMode: 'readymade', selectedReadymadeHero: hid });
        setShopNotice('');
        return;
      }
      const price = READYMADE_HERO_SHOP[hid].priceSkulls;
      const curSkulls = progressRef.current.skulls || 0;
      if (curSkulls < price) {
        setShopNotice(`Need ${price} Skulls to buy ${AVENGER_HEROES[hid].name}.`);
        return;
      }
      setShopNotice(`${AVENGER_HEROES[hid].name} unlocked & equipped!`);
      commitRoster(
        {
          ...cur,
          activeMode: 'readymade',
          selectedReadymadeHero: hid,
          unlockedReadymadeHeroes: [...cur.unlockedReadymadeHeroes, hid],
        },
        curSkulls - price
      );
    },
    [commitRoster]
  );

  const handleSelectReadymadeHero = useCallback(
    (hid: ReadymadeHeroId) => {
      const cur = rosterRef.current;
      if (!cur.unlockedReadymadeHeroes.includes(hid)) return;
      commitRoster({ ...cur, activeMode: 'readymade', selectedReadymadeHero: hid });
      setShopNotice('');
    },
    [commitRoster]
  );

  const [usernameInput, setUsernameInput] = useState('');
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameError, setUsernameError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<UsernameLookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [inviteStatusMsg, setInviteStatusMsg] = useState('');

  const [wsConnected, setWsConnected] = useState(false);
  const [wsAuthed, setWsAuthed] = useState(false);
  const [connError, setConnError] = useState('');
  const [onlineCount, setOnlineCount] = useState(0);
  const [queueCount, setQueueCount] = useState(0);
  const [lobbyView, setLobbyView] = useState<LobbyView>('MENU');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [waitingTargetName, setWaitingTargetName] = useState('');
  const [roomError, setRoomError] = useState('');

  const [incomingFirestoreInvites, setIncomingFirestoreInvites] = useState<PvpInviteRecord[]>([]);
  const [liveSocketInvites, setLiveSocketInvites] = useState<PvpLiveInvite[]>([]);

  const [snapshot, setSnapshot] = useState<PvpSnapshot | null>(null);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('normal');
  const [aiHeroChoice, setAiHeroChoice] = useState<AvengerHeroId | 'random'>('random');
  const [isAiMatch, setIsAiMatch] = useState(false);
  const [matchResultBanner, setMatchResultBanner] = useState<{
    won: boolean;
    winnerUid: string | null;
    p1Rounds: number;
    p2Rounds: number;
    reason: string;
    headAwarded: boolean;
    isAi?: boolean;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const webrtcRef = useRef<FirebaseWebRtcPvpClient | null>(null);
  const transportRef = useRef<'ws' | 'http' | 'webrtc' | null>(null);
  const httpSessionIdRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PvpArenaRenderer>(new PvpArenaRenderer());
  const snapshotRef = useRef<PvpSnapshot | null>(null);
  const aiRoomRef = useRef<SimRoom | null>(null);
  const aiDiffRef = useRef<AiDifficulty>('normal');
  const aiMatchEndedRef = useRef<boolean>(false);
  const aiBrainRef = useRef<AiBrainState>(createAiBrainState());
  const aiPlayerUidRef = useRef<string>('local_player');
  const canvasRectRef = useRef<DOMRect | null>(null);
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const lobbyOpenRef = useRef(lobbyOpen);
  lobbyOpenRef.current = lobbyOpen;

  const inputRef = useRef<PvpInputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    aimX: PVP_ARENA_WIDTH / 2,
    aimY: PVP_ARENA_HEIGHT / 2,
    firePrimary: false,
    fireSecondary: false,
    special: false,
    dash: false,
    activeSlot: 0,
    seq: 0,
  });
  const lastTapRef = useRef<{ dir: 'L' | 'R' | null; time: number }>({ dir: null, time: 0 });
  const activeSlotRef = useRef<0 | 1 | 2>(0);
  const [activeSlotUi, setActiveSlotUi] = useState<0 | 1 | 2>(0);
  const isTouchDevice = useIsTouchGameDevice();
  const stickMoveUpRef = useRef(false);
  const jumpBtnRef = useRef(false);
  const aimStickFiringRef = useRef(false);
  const canvasFirePtrRef = useRef<number | null>(null);
  const recordedRoomsRef = useRef<Set<string>>(new Set());
  const playedEventIdsRef = useRef<Set<number>>(new Set());
  const lastHudPushRef = useRef<number>(0);
  const lastHudSigRef = useRef<string>('');

  const pushSnapshot = useCallback((next: PvpSnapshot, force = false) => {
    snapshotRef.current = next;
    const f0 = next.fighters[0];
    const f1 = next.fighters[1];
    const draftSig =
      next.phase === 'WEAPON_SELECT'
        ? `|${Math.ceil(next.phaseTimer)}|${f0.weaponsConfirmed ? 1 : 0}${f1.weaponsConfirmed ? 1 : 0}|${(f0.selectedWeaponIds || []).join(',')}|${(f1.selectedWeaponIds || []).join(',')}`
        : '';
    const sig = `${next.phase}|${next.round}|${f0.hp}|${f1.hp}|${f0.roundWins}|${f1.roundWins}|${f0.alive}|${f1.alive}|${f0.comboCount ?? 0}|${f1.comboCount ?? 0}|${(f0.overdriveTimer ?? 0) > 0 ? 1 : 0}|${(f1.overdriveTimer ?? 0) > 0 ? 1 : 0}|${(f0.shieldHp ?? 0) > 0 ? 1 : 0}|${(f1.shieldHp ?? 0) > 0 ? 1 : 0}|${next.suddenDeath ? 1 : 0}${draftSig}`;
    const now = performance.now();
    if (force || sig !== lastHudSigRef.current || now - lastHudPushRef.current >= 180) {
      lastHudSigRef.current = sig;
      lastHudPushRef.current = now;
      setSnapshot(next);
    }
  }, []);

  useEffect(() => {
    const win = window as unknown as { __PVP_ACTIVE__?: boolean };
    win.__PVP_ACTIVE__ = Boolean(lobbyOpen || lobbyView === 'BATTLE');
    return () => {
      win.__PVP_ACTIVE__ = false;
    };
  }, [lobbyOpen, lobbyView]);

  useEffect(() => {
    pvpSound.muted = muted;
  }, [muted]);

  const stopAiMatch = useCallback(() => {
    aiRoomRef.current = null;
    aiMatchEndedRef.current = false;
    setIsAiMatch(false);
  }, []);

  useEffect(() => {
    return () => {
      aiRoomRef.current = null;
      aiMatchEndedRef.current = false;
    };
  }, []);

  const sendWs = useCallback((msg: ClientToServerMsg) => {
    if (aiRoomRef.current) {
      if (msg.type === 'INPUT') {
        const meFighter = aiRoomRef.current.fighters[0];
        meFighter.input = sanitizeInput(msg.input, meFighter);
      } else if (msg.type === 'SELECT_WEAPONS') {
        const cur = aiRoomRef.current;
        applyWeaponSelection(cur, cur.fighters[0], msg.weaponIds, Boolean(msg.confirm));
        pushSnapshot(buildSimSnapshot(cur), true);
      } else if (msg.type === 'LEAVE_ROOM') {
        stopAiMatch();
      }
      return;
    }
    if (transportRef.current === 'webrtc' && webrtcRef.current) {
      webrtcRef.current.send(msg);
      return;
    }
    if (transportRef.current === 'ws' && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
      return;
    }
    if (transportRef.current === 'http' && httpSessionIdRef.current) {
      void fetch('/api/pvp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: httpSessionIdRef.current, msg }),
      }).catch(() => {});
    }
  }, [pushSnapshot, stopAiMatch]);

  const flushInput = useCallback(() => {
    const ph = snapshotRef.current?.phase;
    if (ph !== 'ROUND_ACTIVE' && ph !== 'COUNTDOWN') return;
    inputRef.current.activeSlot = activeSlotRef.current;
    inputRef.current.seq += 1;
    sendWs({ type: 'INPUT', input: inputRef.current });
  }, [sendWs]);

  const selectWeaponSlot = useCallback((slot: 0 | 1 | 2) => {
    if (activeSlotRef.current !== slot) {
      pvpSound.playWeaponSwap(slot);
    }
    activeSlotRef.current = slot;
    inputRef.current.activeSlot = slot;
    setActiveSlotUi(slot);
    flushInput();
  }, [flushInput]);

  const handleTouchMove = useCallback((vec: JoystickVector) => {
    const inp = inputRef.current;
    const nextLeft = vec.active && vec.dx < -0.25;
    const nextRight = vec.active && vec.dx > 0.25;
    const nextDown = vec.active && vec.dy > 0.45;
    stickMoveUpRef.current = vec.active && vec.dy < -0.36;
    const nextUp = stickMoveUpRef.current || jumpBtnRef.current;

    const changed =
      inp.left !== nextLeft ||
      inp.right !== nextRight ||
      inp.down !== nextDown ||
      inp.up !== nextUp;

    inp.left = nextLeft;
    inp.right = nextRight;
    inp.down = nextDown;
    inp.up = nextUp;
    if (changed) flushInput();
  }, [flushInput]);

  const handleTouchAimFire = useCallback((vec: JoystickVector) => {
    const inp = inputRef.current;
    if (vec.active && vec.mag > 0.14) {
      const snap = snapshotRef.current;
      const myUid = aiRoomRef.current
        ? aiPlayerUidRef.current
        : (authUser?.uid || aiPlayerUidRef.current);
      const meF = snap?.fighters.find((f) => f.uid === myUid) ?? snap?.fighters[0];
      if (meF) {
        const len = Math.hypot(vec.dx, vec.dy) || 1;
        const nx = vec.dx / len;
        const ny = vec.dy / len;
        inp.aimX = Math.max(0, Math.min(PVP_ARENA_WIDTH, meF.x + nx * 360));
        inp.aimY = Math.max(0, Math.min(PVP_ARENA_HEIGHT, meF.y - 18 + ny * 320));
      }
      const shouldFire = vec.mag > 0.24;
      const changed = aimStickFiringRef.current !== shouldFire;
      aimStickFiringRef.current = shouldFire;
      inp.firePrimary = shouldFire || canvasFirePtrRef.current !== null;
      if (changed) flushInput();
    } else {
      const wasFiring = aimStickFiringRef.current;
      aimStickFiringRef.current = false;
      inp.firePrimary = canvasFirePtrRef.current !== null;
      if (wasFiring) flushInput();
    }
  }, [authUser?.uid, flushInput]);

  const handleTouchJump = useCallback((down: boolean) => {
    jumpBtnRef.current = down;
    const nextUp = stickMoveUpRef.current || down;
    if (inputRef.current.up !== nextUp) {
      inputRef.current.up = nextUp;
      flushInput();
    }
  }, [flushInput]);

  const handleTouchCombo = useCallback((down: boolean) => {
    if (inputRef.current.fireSecondary !== down) {
      inputRef.current.fireSecondary = down;
      flushInput();
    }
  }, [flushInput]);

  const handleTouchSpecial = useCallback((down: boolean) => {
    if (inputRef.current.special !== down) {
      inputRef.current.special = down;
      flushInput();
    }
  }, [flushInput]);

  const handleTouchDash = useCallback((down: boolean) => {
    if (Boolean(inputRef.current.dash) !== down) {
      inputRef.current.dash = down;
      flushInput();
    }
  }, [flushInput]);

  // Subscribe to persistent incoming Firestore invites
  useEffect(() => {
    const fb = window.__RAGDOLL_FB__;
    if (!fb || !authUser || !authUser.emailVerified) {
      setIncomingFirestoreInvites([]);
      return;
    }
    return fb.subscribeIncomingInvites((invites) => {
      setIncomingFirestoreInvites(invites);
    });
  }, [authUser?.uid, authUser?.emailVerified]);

  // Connect via WebSocket first; automatically fall back to HTTP long-poll on proxies that block WS
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || !progress.username) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (httpSessionIdRef.current) {
        const sid = httpSessionIdRef.current;
        httpSessionIdRef.current = null;
        void fetch('/api/pvp/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid }),
        }).catch(() => {});
      }
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
        webrtcRef.current = null;
      }
      transportRef.current = null;
      setWsConnected(false);
      setWsAuthed(false);
      setConnError('');
      return;
    }

    let closedByEffect = false;
    let reconnectTimer: number | null = null;
    let wsOpenTimer: number | null = null;
    let pingTimer: number | null = null;
    let pollAbort: AbortController | null = null;

    const handleServerMessage = (msg: ServerToClientMsg) => {
      if (msg.type === 'AUTH_OK') {
        setWsConnected(true);
        setWsAuthed(true);
        setOnlineCount(msg.onlineCount);
        setConnError('');
        setRoomError('');
      } else if (msg.type === 'AUTH_ERROR') {
        setWsAuthed(false);
        setConnError(msg.message);
        setRoomError(msg.message);
      } else if (msg.type === 'PRESENCE') {
        setOnlineCount(msg.onlineCount);
        setQueueCount(msg.queueCount);
      } else if (msg.type === 'QUEUE_JOINED') {
        setOnlineCount(msg.onlineCount);
        setLobbyView('QUEUEING');
        setRoomError('');
      } else if (msg.type === 'QUEUE_LEFT') {
        setLobbyView((prev) => (prev === 'QUEUEING' ? 'MENU' : prev));
      } else if (msg.type === 'LIVE_INVITE') {
        setLiveSocketInvites((prev) => {
          const filtered = prev.filter((x) => x.roomId !== msg.invite.roomId);
          return [msg.invite, ...filtered].slice(0, 6);
        });
      } else if (msg.type === 'ROOM_WAITING') {
        setActiveRoomId(msg.roomId);
        setLobbyView('WAITING_INVITE');
        setRoomError('');
      } else if (msg.type === 'MATCH_FOUND') {
        setActiveRoomId(msg.roomId);
        setMatchResultBanner(null);
        setSnapshot(null);
        snapshotRef.current = null;
        rendererRef.current.reset();
        playedEventIdsRef.current.clear();
        setLobbyView('BATTLE');
        setRoomError('');
      } else if (msg.type === 'STATE') {
        pushSnapshot(msg.snapshot);
        rendererRef.current.ingestSnapshotEvents(msg.snapshot);
        for (const ev of msg.snapshot.events) {
          if (!playedEventIdsRef.current.has(ev.id)) {
            playedEventIdsRef.current.add(ev.id);
            if (playedEventIdsRef.current.size > 300) {
              const first = playedEventIdsRef.current.values().next().value;
              if (first !== undefined) playedEventIdsRef.current.delete(first);
            }
            pvpSound.playBlast(ev.kind, ev);
          }
        }
      } else if (msg.type === 'MATCH_RESULT') {
        pvpSound.playVictoryFanfare(msg.won);
        const alreadyRecorded = recordedRoomsRef.current.has(msg.roomId);
        if (!alreadyRecorded) {
          recordedRoomsRef.current.add(msg.roomId);
          const fbApi = window.__RAGDOLL_FB__;
          if (fbApi) {
            fbApi
              .recordPvpMatchResult(msg.won, progressRef.current)
              .then((updated) => {
                onProgressUpdated(updated);
              })
              .catch(() => {});
          }
        }
        setMatchResultBanner({
          won: msg.won,
          winnerUid: msg.winnerUid,
          p1Rounds: msg.p1Rounds,
          p2Rounds: msg.p2Rounds,
          reason: msg.reason,
          headAwarded: msg.won,
        });
      } else if (msg.type === 'ROOM_ERROR') {
        setRoomError(msg.message);
        setLobbyView('MENU');
      }
    };

    const scheduleReconnect = (delayMs: number) => {
      if (closedByEffect) return;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(() => {
        void startSmartConnect();
      }, delayMs);
    };

    const cleanupHttp = () => {
      if (pollAbort) {
        pollAbort.abort();
        pollAbort = null;
      }
      if (httpSessionIdRef.current) {
        const sid = httpSessionIdRef.current;
        httpSessionIdRef.current = null;
        void fetch('/api/pvp/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid }),
        }).catch(() => {});
      }
    };

    const connectHttpFallback = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(2000);
        return;
      }
      try {
        const token = await fb.getIdToken();
        if (!token || closedByEffect) {
          setConnError('Waiting for sign-in...');
          scheduleReconnect(2500);
          return;
        }
        const sessionRes = await fetch('/api/pvp/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            username: progressRef.current.username,
            heroId: selectedHero,
          }),
        });
        if (!sessionRes.ok) {
          void connectWebRtcFallback();
          return;
        }
        const data = (await sessionRes.json()) as {
          ok?: boolean;
          sessionId?: string;
          auth?: ServerToClientMsg;
        };
        if (!data.ok || !data.sessionId || closedByEffect) {
          scheduleReconnect(3500);
          return;
        }
        transportRef.current = 'http';
        httpSessionIdRef.current = data.sessionId;
        if (data.auth) {
          handleServerMessage(data.auth);
        } else {
          setWsConnected(true);
          setWsAuthed(true);
          setConnError('');
        }

        const sid = data.sessionId;
        while (!closedByEffect && httpSessionIdRef.current === sid) {
          pollAbort = new AbortController();
          const pollRes = await fetch(`/api/pvp/poll?sessionId=${encodeURIComponent(sid)}`, {
            cache: 'no-store',
            signal: pollAbort.signal,
          });
          if (closedByEffect || httpSessionIdRef.current !== sid) break;
          if (!pollRes.ok) {
            cleanupHttp();
            transportRef.current = null;
            setWsConnected(false);
            setWsAuthed(false);
            scheduleReconnect(1500);
            return;
          }
          const pollJson = (await pollRes.json()) as {
            ok?: boolean;
            messages?: ServerToClientMsg[];
          };
          if (Array.isArray(pollJson.messages)) {
            for (const m of pollJson.messages) {
              handleServerMessage(m);
            }
          }
        }
      } catch {
        if (!closedByEffect) {
          cleanupHttp();
          transportRef.current = null;
          setWsConnected(false);
          setWsAuthed(false);
          setConnError('Reconnecting Arena...');
          scheduleReconnect(3500);
        }
      }
    };

    const connectWs = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(1000);
        return;
      }
      try {
        const token = await fb.getIdToken();
        if (!token || closedByEffect) {
          scheduleReconnect(2000);
          return;
        }
        let wsOpened = false;
        let fellBack = false;
        const triggerHttpFallback = () => {
          if (fellBack || closedByEffect || wsOpened) return;
          fellBack = true;
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          if (wsRef.current) {
            const oldWs = wsRef.current;
            wsRef.current = null;
            oldWs.onopen = null;
            oldWs.onmessage = null;
            oldWs.onerror = null;
            oldWs.onclose = null;
            oldWs.close();
          }
          void connectHttpFallback();
        };

        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/ws/pvp`);
        wsRef.current = ws;

        wsOpenTimer = window.setTimeout(triggerHttpFallback, 3500);

        ws.onopen = () => {
          if (closedByEffect || fellBack) {
            ws.close();
            return;
          }
          wsOpened = true;
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          transportRef.current = 'ws';
          setWsConnected(true);
          setConnError('');
          ws.send(
            JSON.stringify({
              type: 'AUTH',
              token,
              username: progressRef.current.username,
              heroId: selectedHeroRef.current,
              customLook: selectedHeroRef.current === 'custom' ? rosterRef.current.customLook : undefined,
              statLevels: selectedHeroRef.current === 'custom' ? rosterRef.current.customLevels : undefined,
            } satisfies ClientToServerMsg)
          );
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'PING', t: Date.now() }));
            }
          }, 15000);
        };

        ws.onmessage = (evt) => {
          let msg: ServerToClientMsg;
          try {
            msg = JSON.parse(String(evt.data)) as ServerToClientMsg;
          } catch {
            return;
          }
          handleServerMessage(msg);
        };

        ws.onerror = () => {
          if (!wsOpened) {
            triggerHttpFallback();
          }
        };

        ws.onclose = () => {
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          if (pingTimer) {
            clearInterval(pingTimer);
            pingTimer = null;
          }
          if (!wsOpened) {
            triggerHttpFallback();
            return;
          }
          if (transportRef.current === 'ws') {
            transportRef.current = null;
          }
          setWsConnected(false);
          setWsAuthed(false);
          scheduleReconnect(2500);
        };
      } catch {
        if (!closedByEffect) {
          void connectHttpFallback();
        }
      }
    };

    const connectWebRtcFallback = () => {
      if (closedByEffect || webrtcRef.current) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb || !authUser) {
        scheduleReconnect(1200);
        return;
      }
      cleanupHttp();
      transportRef.current = 'webrtc';
      setConnError('');
      const client = new FirebaseWebRtcPvpClient({
        fb,
        uid: authUser.uid,
        username: progressRef.current.username,
        heroId: selectedHeroRef.current,
        customLook: selectedHeroRef.current === 'custom' ? rosterRef.current.customLook : undefined,
        statLevels: selectedHeroRef.current === 'custom' ? rosterRef.current.customLevels : undefined,
        onMessage: handleServerMessage,
      });
      webrtcRef.current = client;
      void client.start().catch(() => {
        if (!closedByEffect) {
          setConnError('Could not connect to Arena.');
          webrtcRef.current?.destroy();
          webrtcRef.current = null;
          transportRef.current = null;
        }
      });
    };

    const startSmartConnect = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(1000);
        return;
      }
      // Probe whether a live Node Arena backend exists on this origin.
      // On static hosts (e.g. Cloudflare Workers), /api/pvp/health returns 404 or HTML,
      // so we switch directly to Firebase Firestore + WebRTC Arena with zero delay.
      let hasNodeArena = false;
      const probeCtrl = new AbortController();
      const probeTimer = window.setTimeout(() => probeCtrl.abort(), 1400);
      try {
        const res = await fetch('/api/pvp/health', { cache: 'no-store', signal: probeCtrl.signal });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const j = (await res.json()) as { ok?: boolean; transports?: unknown };
          hasNodeArena = Boolean(j.ok && Array.isArray(j.transports));
        }
      } catch {
        hasNodeArena = false;
      } finally {
        clearTimeout(probeTimer);
      }

      if (closedByEffect) return;
      if (hasNodeArena) {
        void connectWs();
      } else {
        connectWebRtcFallback();
      }
    };

    const onFbReady = () => {
      if (!wsRef.current && !httpSessionIdRef.current && !webrtcRef.current && !closedByEffect) {
        void startSmartConnect();
      }
    };
    window.addEventListener('ragdoll-fb-ready', onFbReady);
    void startSmartConnect();

    return () => {
      closedByEffect = true;
      window.removeEventListener('ragdoll-fb-ready', onFbReady);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsOpenTimer) clearTimeout(wsOpenTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      cleanupHttp();
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
        webrtcRef.current = null;
      }
      transportRef.current = null;
    };
  }, [authUser?.uid, authUser?.emailVerified, progress.username]);

  // Keep server synced when hero selection or custom appearance/stats change in lobby
  useEffect(() => {
    if (wsAuthed && lobbyView === 'MENU') {
      sendWs({
        type: 'UPDATE_HERO',
        heroId: selectedHero,
        customLook: selectedHero === 'custom' ? pvpRoster.customLook : undefined,
        statLevels: selectedHero === 'custom' ? pvpRoster.customLevels : undefined,
      });
    }
  }, [selectedHero, pvpRoster.customLook, pvpRoster.customLevels, wsAuthed, lobbyView, sendWs]);

  // Battle Input + 60fps Canvas Render Loop
  useEffect(() => {
    if (lobbyView !== 'BATTLE') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        if (!e.repeat && !inputRef.current.left) {
          const nowT = performance.now();
          if (lastTapRef.current.dir === 'L' && nowT - lastTapRef.current.time < 240) {
            inputRef.current.dash = true;
            flushInput();
          }
          lastTapRef.current = { dir: 'L', time: nowT };
        }
        inputRef.current.left = true;
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        if (!e.repeat && !inputRef.current.right) {
          const nowT = performance.now();
          if (lastTapRef.current.dir === 'R' && nowT - lastTapRef.current.time < 240) {
            inputRef.current.dash = true;
            flushInput();
          }
          lastTapRef.current = { dir: 'R', time: nowT };
        }
        inputRef.current.right = true;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') inputRef.current.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = true;
      if (e.code === 'Digit1') selectWeaponSlot(0);
      if (e.code === 'Digit2') selectWeaponSlot(1);
      if (e.code === 'Digit3') selectWeaponSlot(2);
      if (e.code === 'KeyQ') {
        selectWeaponSlot(((activeSlotRef.current + 1) % 3) as 0 | 1 | 2);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!inputRef.current.dash) {
          inputRef.current.dash = true;
          flushInput();
        }
      }
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        if (!inputRef.current.special) {
          inputRef.current.special = true;
          flushInput();
        }
      }
      if (e.code === 'KeyJ') {
        if (!inputRef.current.firePrimary) {
          inputRef.current.firePrimary = true;
          flushInput();
        }
      }
      if (e.code === 'KeyK') {
        if (!inputRef.current.fireSecondary) {
          inputRef.current.fireSecondary = true;
          flushInput();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (snapshotRef.current?.phase === 'WEAPON_SELECT') return;
      if (Math.abs(e.deltaY) < 4) return;
      const dir = e.deltaY > 0 ? 1 : 2;
      selectWeaponSlot(((activeSlotRef.current + dir) % 3) as 0 | 1 | 2);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        inputRef.current.left = false;
        if (inputRef.current.dash) {
          inputRef.current.dash = false;
          flushInput();
        }
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        inputRef.current.right = false;
        if (inputRef.current.dash) {
          inputRef.current.dash = false;
          flushInput();
        }
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') inputRef.current.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.dash = false;
        flushInput();
      }
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        inputRef.current.special = false;
        flushInput();
      }
      if (e.code === 'KeyJ') {
        inputRef.current.firePrimary = false;
        flushInput();
      }
      if (e.code === 'KeyK') {
        inputRef.current.fireSecondary = false;
        flushInput();
      }
    };

    const onWindowPointerUp = (e: PointerEvent | MouseEvent) => {
      if (e.button === 2) {
        if (inputRef.current.fireSecondary) {
          inputRef.current.fireSecondary = false;
          flushInput();
        }
      } else if (
        e.button === 0 ||
        (e.type === 'pointerup' && (e as PointerEvent).pointerType === 'touch')
      ) {
        const ptrId = 'pointerId' in e ? e.pointerId : null;
        if (ptrId !== null && canvasFirePtrRef.current !== null && ptrId !== canvasFirePtrRef.current) {
          return;
        }
        canvasFirePtrRef.current = null;
        if (!aimStickFiringRef.current && inputRef.current.firePrimary) {
          inputRef.current.firePrimary = false;
          flushInput();
        }
      }
    };

    const onBlur = () => {
      stickMoveUpRef.current = false;
      jumpBtnRef.current = false;
      aimStickFiringRef.current = false;
      canvasFirePtrRef.current = null;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.firePrimary = false;
      inputRef.current.fireSecondary = false;
      inputRef.current.special = false;
      inputRef.current.dash = false;
      flushInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('mouseup', onWindowPointerUp);
    window.addEventListener('blur', onBlur);

    // Send input packets at 30Hz only during active gameplay/countdown
    const inputTimer = window.setInterval(() => {
      const ph = snapshotRef.current?.phase;
      if (ph !== 'ROUND_ACTIVE' && ph !== 'COUNTDOWN') return;
      inputRef.current.activeSlot = activeSlotRef.current;
      inputRef.current.seq += 1;
      sendWs({ type: 'INPUT', input: inputRef.current });
    }, 33);

    // Crisp native DPR scaling (capped at 2.0 for blazing 60fps, never drops below 1.0 so visuals stay razor-sharp!)
    const isTouchOrSmall =
      window.innerWidth < 900 ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 1100);
    const nativeDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const maxDpr = Math.min(nativeDpr, isTouchOrSmall ? 1.85 : 2.0);
    const minDpr = 1.0;
    let cachedW = 0;
    let cachedH = 0;
    let cachedDpr = maxDpr;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    let avgFrameMs = 16.6;
    let lastDprAdjustAt = 0;
    let lastDraftDrawDone = false;

    const updateCanvasRect = () => {
      const c = canvasRef.current;
      if (!c) return;
      canvasRectRef.current = c.getBoundingClientRect();
    };

    const syncSize = () => {
      const c = canvasRef.current;
      if (!c) return;
      cachedW = Math.max(1, c.clientWidth || window.innerWidth);
      cachedH = Math.max(1, c.clientHeight || window.innerHeight);
      const pw = Math.max(1, Math.round(cachedW * cachedDpr));
      const ph = Math.max(1, Math.round(cachedH * cachedDpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      if (!cachedCtx) {
        try {
          cachedCtx =
            c.getContext('2d', { alpha: false, desynchronized: true }) ||
            c.getContext('2d', { alpha: false });
        } catch {
          cachedCtx = c.getContext('2d', { alpha: false });
        }
      }
      if (cachedCtx) {
        cachedCtx.imageSmoothingEnabled = true;
        cachedCtx.imageSmoothingQuality = 'high';
      }
      canvasRectRef.current = c.getBoundingClientRect();
      lastDraftDrawDone = false;
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    window.addEventListener('scroll', updateCanvasRect, { passive: true });

    // Unified rAF loop: fixed-timestep AI simulation (1/30s) + 60fps canvas rendering
    let rafId = 0;
    let lastTime = performance.now();
    let aiAccum = 0;
    const AI_STEP = 1 / 30;

    const loop = (now: number) => {
      const rawMs = now - lastTime;
      const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
      lastTime = now;

      // Gentle adaptive DPR scaler (keeps 60fps smooth while staying crisp >= 1.0!)
      if (rawMs > 4 && rawMs < 120) {
        avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
        if (now - lastDprAdjustAt > 1600) {
          if (avgFrameMs > 28 && cachedDpr > minDpr) {
            cachedDpr = Math.max(minDpr, Math.round((cachedDpr - 0.15) * 100) / 100);
            lastDprAdjustAt = now;
            syncSize();
          } else if (avgFrameMs < 15 && cachedDpr < maxDpr) {
            cachedDpr = Math.min(maxDpr, Math.round((cachedDpr + 0.1) * 100) / 100);
            lastDprAdjustAt = now;
            syncSize();
          }
        }
      }

      // Run local AI simulation inside the same rAF frame (zero setInterval timer fighting!)
      const curRoom = aiRoomRef.current;
      if (curRoom && !aiMatchEndedRef.current) {
        aiAccum = Math.min(AI_STEP * 2, aiAccum + dt);
        let ranStep = false;
        let matchEndedNow = false;
        while (aiAccum >= AI_STEP) {
          aiAccum -= AI_STEP;
          ranStep = true;
          const meF = curRoom.fighters[0];
          const aiF = curRoom.fighters[1];
          if (aiF) {
            if (curRoom.phase === 'WEAPON_SELECT' && !aiF.weaponsConfirmed) {
              if (meF.weaponsConfirmed || curRoom.phaseTimer <= 8.6) {
                const pool = [...getTierWeapons(curRoom.tier)];
                pool.sort(() => Math.random() - 0.5);
                applyWeaponSelection(
                  curRoom,
                  aiF,
                  pool.slice(0, 3).map((w) => w.id),
                  true
                );
              }
            }
            if (curRoom.phase === 'ROUND_ACTIVE') {
              aiF.input = computeAiInput(curRoom, aiF, meF, aiBrainRef.current, aiDiffRef.current, AI_STEP);
            }
          }
          const { matchEnded } = stepSimRoom(curRoom, AI_STEP);
          if (matchEnded) {
            matchEndedNow = true;
            aiMatchEndedRef.current = true;
            break;
          }
        }
        if (ranStep) {
          const nextSnap = buildSimSnapshot(curRoom);
          pushSnapshot(nextSnap, matchEndedNow);
          rendererRef.current.ingestSnapshotEvents(nextSnap);
          for (const ev of nextSnap.events) {
            if (!playedEventIdsRef.current.has(ev.id)) {
              playedEventIdsRef.current.add(ev.id);
              if (playedEventIdsRef.current.size > 300) {
                const first = playedEventIdsRef.current.values().next().value;
                if (first !== undefined) playedEventIdsRef.current.delete(first);
              }
              pvpSound.playBlast(ev.kind, ev);
            }
          }
          if (matchEndedNow) {
            const meF = curRoom.fighters[0];
            const aiF = curRoom.fighters[1];
            const wonNow = curRoom.matchWinnerUid === meF.uid;
            pvpSound.playVictoryFanfare(wonNow);
            setMatchResultBanner({
              won: wonNow,
              winnerUid: curRoom.matchWinnerUid,
              p1Rounds: meF.roundWins,
              p2Rounds: aiF?.roundWins ?? 0,
              reason: curRoom.winReason || 'rounds',
              headAwarded: false,
              isAi: true,
            });
          }
        }
      }

      const snap = snapshotRef.current;
      if (!cachedCtx && canvasRef.current) syncSize();

      // Skip heavy 60fps canvas rendering while WEAPON_SELECT modal covers the arena (render once!)
      if (snap?.phase === 'WEAPON_SELECT') {
        if (!lastDraftDrawDone && cachedCtx && cachedW > 0 && cachedH > 0) {
          cachedCtx.setTransform(cachedDpr, 0, 0, cachedDpr, 0, 0);
          rendererRef.current.render(
            cachedCtx,
            cachedW,
            cachedH,
            snap,
            aiRoomRef.current ? aiPlayerUidRef.current : (authUser?.uid || aiPlayerUidRef.current),
            { x: inputRef.current.aimX, y: inputRef.current.aimY },
            now / 1000
          );
          lastDraftDrawDone = true;
        }
        rafId = requestAnimationFrame(loop);
        return;
      }

      lastDraftDrawDone = false;
      const isRound3 = snap ? ((snap.round - 1) % 3) + 1 === 3 : false;
      rendererRef.current.stepParticles(dt, isRound3);

      if (cachedCtx && snap && cachedW > 0 && cachedH > 0) {
        cachedCtx.setTransform(cachedDpr, 0, 0, cachedDpr, 0, 0);
        rendererRef.current.render(
          cachedCtx,
          cachedW,
          cachedH,
          snap,
          aiRoomRef.current ? aiPlayerUidRef.current : (authUser?.uid || aiPlayerUidRef.current),
          { x: inputRef.current.aimX, y: inputRef.current.aimY },
          now / 1000
        );
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('mouseup', onWindowPointerUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('scroll', updateCanvasRect);
      clearInterval(inputTimer);
      cancelAnimationFrame(rafId);
    };
  }, [lobbyView, authUser, sendWs, selectWeaponSlot, flushInput, pushSnapshot]);

  const handleClaimUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const fb = window.__RAGDOLL_FB__;
    if (!fb || usernameBusy) return;
    setUsernameBusy(true);
    setUsernameError('');
    const res = await fb.claimUsername(usernameInput, progress);
    setUsernameBusy(false);
    if (!res.ok || !res.username) {
      setUsernameError(res.error || 'Could not claim username.');
      return;
    }
    onProgressUpdated(res.updatedProgress || { ...progress, username: res.username });
  };

  const handleLookupPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const fb = window.__RAGDOLL_FB__;
    if (!fb || lookupBusy) return;
    const clean = fb.normalizeUsername(searchInput);
    if (!fb.isValidUsernameFormat(clean)) {
      setLookupError('Enter a valid username (3-20 lowercase letters, numbers, or _).');
      setLookupResult(null);
      return;
    }
    if (clean === progress.username) {
      setLookupError('You cannot invite yourself.');
      setLookupResult(null);
      return;
    }
    setLookupBusy(true);
    setLookupError('');
    setInviteStatusMsg('');
    try {
      const found = await fb.lookupPlayerByUsername(clean);
      if (!found) {
        setLookupError(`No player found with @${clean}.`);
        setLookupResult(null);
      } else {
        setLookupResult(found);
      }
    } catch {
      setLookupError('Lookup failed. Check your connection.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSendInvite = async () => {
    const fb = window.__RAGDOLL_FB__;
    if (!fb || !lookupResult || !authUser || !progress.username || !wsAuthed) return;
    const roomId = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      setInviteStatusMsg('Sending invite...');
      const inviteId = await fb.sendPvpInvite(
        progress.username,
        { uid: lookupResult.uid, username: lookupResult.username },
        selectedHero,
        roomId
      );
      setWaitingTargetName(lookupResult.username);
      sendWs({
        type: 'CREATE_INVITE_ROOM',
        roomId,
        heroId: selectedHero,
        targetUid: lookupResult.uid,
        inviteId,
        customLook: selectedHero === 'custom' ? pvpRoster.customLook : undefined,
        statLevels: selectedHero === 'custom' ? pvpRoster.customLevels : undefined,
      });
      setInviteStatusMsg('');
    } catch (err) {
      setInviteStatusMsg(err instanceof Error ? err.message : 'Failed to send invite.');
    }
  };

  const handleAcceptInvite = async (invite: {
    inviteId?: string;
    roomId: string;
    fromUsername: string;
  }) => {
    if (invite.inviteId && window.__RAGDOLL_FB__) {
      await window.__RAGDOLL_FB__.respondToPvpInvite(invite.inviteId, 'accepted');
    }
    setLiveSocketInvites((prev) => prev.filter((x) => x.roomId !== invite.roomId));
    window.dispatchEvent(new CustomEvent('avengers-pvp-open'));
    sendWs({
      type: 'JOIN_INVITE_ROOM',
      roomId: invite.roomId,
      heroId: selectedHero,
      customLook: selectedHero === 'custom' ? pvpRoster.customLook : undefined,
      statLevels: selectedHero === 'custom' ? pvpRoster.customLevels : undefined,
    });
  };

  const handleDeclineInvite = async (invite: { inviteId?: string; roomId: string }) => {
    if (invite.inviteId && window.__RAGDOLL_FB__) {
      await window.__RAGDOLL_FB__.respondToPvpInvite(invite.inviteId, 'declined');
    }
    setLiveSocketInvites((prev) => prev.filter((x) => x.roomId !== invite.roomId));
  };

  const handleFindRandom = () => {
    if (!wsAuthed) return;
    stopAiMatch();
    setRoomError('');
    sendWs({
      type: 'FIND_RANDOM',
      heroId: selectedHero,
      customLook: selectedHero === 'custom' ? pvpRoster.customLook : undefined,
      statLevels: selectedHero === 'custom' ? pvpRoster.customLevels : undefined,
    });
  };

  const handleUpdateDraftSelection = useCallback(
    (weaponIds: string[], confirm: boolean) => {
      selectWeaponSlot(0);
      sendWs({ type: 'SELECT_WEAPONS', weaponIds, confirm });
    },
    [selectWeaponSlot, sendWs]
  );

  const handleStartAiMatch = useCallback(
    (diffOverride?: AiDifficulty, heroChoiceOverride?: AvengerHeroId | 'random') => {
      stopAiMatch();
      if (lobbyView === 'QUEUEING') {
        sendWs({ type: 'CANCEL_QUEUE' });
      }
      const diff = diffOverride ?? aiDifficulty;
      const botHero = pickAiHero(heroChoiceOverride ?? aiHeroChoice, selectedHero);
      const playerUid = authUser?.uid || 'local_player';
      const playerName = progress.username || 'player';
      const botName = `${botHero}_ai_${diff}`;
      aiPlayerUidRef.current = playerUid;

      const roomId = `ai_${Date.now().toString(36)}`;
      const room = createSimRoom(
        roomId,
        {
          uid: playerUid,
          username: playerName,
          heroId: selectedHero,
          customLook: selectedHero === 'custom' ? pvpRoster.customLook : undefined,
          statLevels: selectedHero === 'custom' ? pvpRoster.customLevels : undefined,
        },
        { uid: 'ai_bot', username: botName, heroId: botHero }
      );
      aiRoomRef.current = room;
      aiDiffRef.current = diff;
      aiMatchEndedRef.current = false;
      aiBrainRef.current = createAiBrainState();
      setIsAiMatch(true);
      setActiveRoomId(roomId);
      setMatchResultBanner(null);
      setRoomError('');
      rendererRef.current.reset();
      playedEventIdsRef.current.clear();

      const firstSnap = buildSimSnapshot(room);
      snapshotRef.current = firstSnap;
      setSnapshot(firstSnap);
      setLobbyView('BATTLE');
    },
    [aiDifficulty, aiHeroChoice, authUser?.uid, lobbyView, progress.username, pvpRoster.customLevels, pvpRoster.customLook, selectedHero, sendWs, stopAiMatch]
  );

  const handleCancelQueueOrWait = () => {
    if (aiRoomRef.current) {
      stopAiMatch();
    } else if (lobbyView === 'QUEUEING') {
      sendWs({ type: 'CANCEL_QUEUE' });
    } else if (lobbyView === 'WAITING_INVITE' || lobbyView === 'BATTLE') {
      sendWs({ type: 'LEAVE_ROOM' });
    }
    setLobbyView('MENU');
    setSnapshot(null);
    snapshotRef.current = null;
    setMatchResultBanner(null);
  };

  const mergedInvites = useMemo(() => {
    const byRoom = new Map<
      string,
      { inviteId?: string; roomId: string; fromUsername: string; heroId: string }
    >();
    for (const inv of liveSocketInvites) {
      byRoom.set(inv.roomId, {
        inviteId: inv.inviteId,
        roomId: inv.roomId,
        fromUsername: inv.fromUsername,
        heroId: inv.heroId,
      });
    }
    for (const inv of incomingFirestoreInvites) {
      if (!byRoom.has(inv.roomId)) {
        byRoom.set(inv.roomId, {
          inviteId: inv.id,
          roomId: inv.roomId,
          fromUsername: inv.fromUsername,
          heroId: inv.heroId,
        });
      }
    }
    return Array.from(byRoom.values());
  }, [liveSocketInvites, incomingFirestoreInvites]);

  // 1. Mandatory Post-Sign-In Username Gate (only after cloud profile hydration completes)
  const needsUsername = Boolean(
    authUser && authUser.emailVerified && state.cloudHydrated !== false && !progress.username
  );

  if (needsUsername) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
        <form
          onSubmit={handleClaimUsername}
          className="w-full max-w-md rounded-2xl bg-[#141720] border border-sky-400/35 shadow-2xl overflow-hidden text-neutral-100"
        >
          <div className="px-6 py-5 bg-[#0e1118] border-b border-white/10">
            <div className="flex items-center gap-2.5 text-sky-400 text-xs font-bold uppercase tracking-wider">
              <UserCheck className="w-4 h-4" />
              <span>Player Identity Setup</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-wide text-white mt-1">
              CHOOSE YOUR USERNAME
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Players use this unique handle to send and accept Online PvP invites.
            </p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Unique Handle (@username)
              </label>
              <div className="flex items-center rounded-xl bg-[#0c0e14] border border-white/15 px-3.5 py-2.5 focus-within:border-sky-400">
                <span className="text-sky-400 font-mono font-bold mr-1">@</span>
                <input
                  type="text"
                  autoFocus
                  value={usernameInput}
                  onChange={(e) => {
                    const next = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
                    setUsernameInput(next);
                    setUsernameError('');
                  }}
                  placeholder="tony_stark_99"
                  className="w-full bg-transparent text-white font-mono text-sm outline-none placeholder:text-neutral-600"
                />
              </div>
              <p className="text-[11px] text-neutral-500 mt-1.5">
                3–20 characters · lowercase letters, numbers, and underscores only.
              </p>
            </div>
            {usernameError && (
              <div className="rounded-lg bg-red-500/15 border border-red-400/40 px-3.5 py-2 text-xs text-red-300">
                {usernameError}
              </div>
            )}
            <button
              type="submit"
              disabled={usernameBusy || usernameInput.length < 3}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-neutral-950 font-display text-xl font-extrabold tracking-wide transition-colors cursor-pointer"
            >
              {usernameBusy ? 'CLAIMING HANDLE...' : 'CLAIM USERNAME & CONTINUE'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Incoming Invite Toast Banner when user is in Title Menu / outside battle
  const inviteToast =
    !lobbyOpen && mergedInvites.length > 0 && lobbyView !== 'BATTLE' ? (
      <div className="fixed top-4 right-4 z-50 w-80 rounded-2xl bg-[#131722]/96 border border-sky-400/50 shadow-2xl p-4 text-neutral-100">
        <div className="flex items-center justify-between text-xs font-bold text-sky-400 uppercase tracking-wider">
          <span className="flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            Online PvP Invite
          </span>
          <span className="text-neutral-400 font-mono">@{mergedInvites[0].fromUsername}</span>
        </div>
        <p className="text-xs text-neutral-300 mt-1.5">
          <span className="font-bold text-white">@{mergedInvites[0].fromUsername}</span> challenged you to a 3-Round Brawler Battle!
        </p>
        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={() => void handleAcceptInvite(mergedInvites[0])}
            className="flex-1 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs cursor-pointer"
          >
            Accept & Fight
          </button>
          <button
            onClick={() => void handleDeclineInvite(mergedInvites[0])}
            className="px-3 py-2 rounded-lg bg-[#232836] hover:bg-[#2d3345] text-neutral-300 text-xs font-semibold cursor-pointer"
          >
            Decline
          </button>
        </div>
      </div>
    ) : null;

  if (!lobbyOpen) {
    return inviteToast;
  }

  // 2. Guest Gate inside Online PvP Lobby (still allows instant VS AI Bot practice!)
  if ((!authUser || !authUser.emailVerified) && lobbyView !== 'BATTLE') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#141720] border border-white/15 p-6 text-center space-y-4 text-neutral-100 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center mx-auto">
            <Globe className="w-6 h-6 text-sky-400" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">SIGN IN FOR ONLINE PVP</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Google Sign-In is required for online random matches, friend invites, and Player Heads. Or jump straight into local VS AI practice!
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => handleStartAiMatch()}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
            >
              <Bot className="w-5 h-5" />
              <span>PRACTICE VS AI BOT</span>
            </button>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  onCloseLobby();
                  onRequestGoogleSignIn();
                }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-sm cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
              <button
                onClick={onCloseLobby}
                className="px-4 py-2.5 rounded-xl bg-[#242834] hover:bg-[#2f3443] text-neutral-200 text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Active Fullscreen Battleground View
  if (lobbyView === 'BATTLE') {
    const myBattleUid = isAiMatch ? aiPlayerUidRef.current : (authUser?.uid || aiPlayerUidRef.current);
    const snap = snapshot;
    const f0 = snap?.fighters[0];
    const f1 = snap?.fighters[1];
    const me = snap?.fighters.find((f) => f.uid === myBattleUid) ?? f0;
    const opp = snap?.fighters.find((f) => f.uid !== myBattleUid) ?? f1;
    const myHero = AVENGER_HEROES[me?.heroId || selectedHero];
    const currentTier: WeaponTier = snap?.tier || 1;
    const defaultIds = getDefaultLoadout(currentTier);
    const chosenIds: string[] =
      me?.selectedWeaponIds && me.selectedWeaponIds.length > 0
        ? [0, 1, 2].map((i) => me.selectedWeaponIds?.[i] ?? defaultIds[i])
        : [...defaultIds];
    const chosenWeapons = chosenIds.map((id) => getWeaponById(id, currentTier));

    const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = canvasRectRef.current || e.currentTarget.getBoundingClientRect();
      canvasRectRef.current = rect;
      const pt = rendererRef.current.screenToWorld(e.clientX, e.clientY, rect);
      inputRef.current.aimX = pt.x;
      inputRef.current.aimY = pt.y;
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (snapshotRef.current?.phase === 'WEAPON_SELECT') return;
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      const rect = canvasRectRef.current || e.currentTarget.getBoundingClientRect();
      canvasRectRef.current = rect;
      const pt = rendererRef.current.screenToWorld(e.clientX, e.clientY, rect);
      inputRef.current.aimX = pt.x;
      inputRef.current.aimY = pt.y;
      inputRef.current.activeSlot = activeSlotRef.current;
      if (e.button === 2) {
        inputRef.current.fireSecondary = true;
      } else {
        canvasFirePtrRef.current = e.pointerId;
        inputRef.current.firePrimary = true;
      }
      flushInput();
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button === 2) {
        inputRef.current.fireSecondary = false;
      } else {
        if (canvasFirePtrRef.current === e.pointerId || e.pointerType === 'mouse') {
          canvasFirePtrRef.current = null;
        }
        inputRef.current.firePrimary = aimStickFiringRef.current;
      }
      flushInput();
    };

    return (
      <div
        className="fixed inset-0 z-50 bg-[#070b14] select-none overflow-hidden flex flex-col"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Exact Reference Battle HUD: Circular Portraits + Guaranteed Crisp White-Rimmed Red Health Bars + Crown Pips */}
        <header
          className="pointer-events-none"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 60,
            padding: '12px 16px 0',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {/* Left Player HUD */}
          {me && (() => {
            const safeMax = Math.max(1, me.maxHp || 460);
            const hpVal = Math.max(0, Math.round(me.hp ?? safeMax));
            const hpPct = Math.max(0, Math.min(100, (hpVal / safeMax) * 100));
            const safeMaxE = Math.max(1, me.maxEnergy || 100);
            const enPct = Math.max(0, Math.min(100, ((me.energy ?? 0) / safeMaxE) * 100));
            return (
              <div className="pointer-events-auto" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                <BrawlerAvatar heroId={me.heroId} customLook={me.customLook} size={64} />
                <div style={{ paddingTop: '6px' }}>
                  <div
                    style={{
                      position: 'relative',
                      width: 'clamp(150px, 24vw, 270px)',
                      height: '26px',
                      borderRadius: '9999px',
                      backgroundColor: '#1a223a',
                      border: '3px solid #ffffff',
                      overflow: 'hidden',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.55)',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: `${hpPct}%`,
                        backgroundColor: '#fde047',
                        transition: 'width 320ms ease-out',
                        borderRadius: '9999px',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: `${hpPct}%`,
                        background: hpPct > 30
                          ? 'linear-gradient(180deg, #ff5252 0%, #dc2626 100%)'
                          : 'linear-gradient(180deg, #ff7a00 0%, #b91c1c 100%)',
                        transition: 'width 90ms linear',
                        borderRadius: '9999px',
                      }}
                    />
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: '10px',
                        fontSize: '12px',
                        fontWeight: 900,
                        color: '#ffffff',
                        textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                      }}
                    >
                      {hpVal} / {safeMax}
                    </div>
                  </div>
                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '9999px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: me.roundWins > idx ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.4)',
                          backgroundColor: me.roundWins > idx ? '#312e81' : 'rgba(30,41,59,0.85)',
                          color: me.roundWins > idx ? '#facc15' : 'rgba(255,255,255,0.28)',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                        }}
                      >
                        <Crown className="w-4 h-4 fill-current" />
                      </div>
                    ))}
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 900,
                        color: '#ffffff',
                        textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                        marginLeft: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {AVENGER_HEROES[me.heroId].name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '5px', flexWrap: 'wrap' }}>
                    <div
                      style={{
                        width: '132px',
                        height: '9px',
                        borderRadius: '9999px',
                        backgroundColor: 'rgba(10,16,30,0.8)',
                        border: '1.5px solid rgba(255,255,255,0.55)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${enPct}%`,
                          backgroundColor: (me.overdriveTimer ?? 0) > 0 ? '#facc15' : '#22d3ee',
                          transition: 'width 80ms linear',
                        }}
                      />
                    </div>
                    {(me.comboCount ?? 0) >= 2 && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          color: '#0f172a',
                          backgroundColor: '#fde047',
                          padding: '1px 6px',
                          borderRadius: '6px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
                        }}
                      >
                        x{me.comboCount} COMBO
                      </span>
                    )}
                    {(me.overdriveTimer ?? 0) > 0 && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          color: '#0f172a',
                          backgroundColor: '#facc15',
                          padding: '1px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        2X OVERDRIVE
                      </span>
                    )}
                    {(me.shieldHp ?? 0) > 0 && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          color: '#082f49',
                          backgroundColor: '#38bdf8',
                          padding: '1px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        SHIELD {me.shieldHp}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Center Round & Arena Label */}
          <div
            className="pointer-events-auto hidden md:flex flex-col items-center text-center"
            style={{
              padding: '6px 18px',
              borderRadius: '16px',
              backgroundColor: snap?.suddenDeath ? 'rgba(127,29,29,0.92)' : 'rgba(13,21,42,0.88)',
              border: snap?.suddenDeath ? '2px solid #fca5a5' : '2px solid rgba(255,255,255,0.45)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.1em', color: snap?.suddenDeath ? '#fecaca' : '#fde047', textTransform: 'uppercase' }}>
              {snap?.suddenDeath
                ? `SUDDEN DEATH · 1.35X DMG`
                : `R${snap?.round || 1}/${snap?.totalRounds || 5} · ${ARENA_ROUND_LABELS[((snap?.round || 1) - 1) % 3]}`}
            </div>
            <div className="font-display" style={{ fontSize: '24px', fontWeight: 800, color: '#ffffff', lineHeight: 1.05, marginTop: '2px' }}>
              {snap?.phase === 'ROUND_ACTIVE'
                ? `${Math.ceil(snap.phaseTimer)}s`
                : snap?.phase === 'WEAPON_SELECT'
                  ? `DRAFT ${Math.ceil(snap.phaseTimer)}s`
                  : snap?.phase === 'COUNTDOWN'
                    ? 'READY'
                    : '—'}
            </div>
          </div>

          {/* Right Opponent HUD + Exit */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            {opp && (() => {
              const safeMax = Math.max(1, opp.maxHp || 460);
              const hpVal = Math.max(0, Math.round(opp.hp ?? safeMax));
              const hpPct = Math.max(0, Math.min(100, (hpVal / safeMax) * 100));
              return (
                <div className="pointer-events-auto" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                  <div style={{ paddingTop: '6px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div
                      style={{
                        position: 'relative',
                        width: 'clamp(150px, 24vw, 270px)',
                        height: '26px',
                        borderRadius: '9999px',
                        backgroundColor: '#1a223a',
                        border: '3px solid #ffffff',
                        overflow: 'hidden',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.55)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${hpPct}%`,
                          backgroundColor: '#fde047',
                          transition: 'width 320ms ease-out',
                          borderRadius: '9999px',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${hpPct}%`,
                          background: hpPct > 30
                            ? 'linear-gradient(180deg, #ff5252 0%, #dc2626 100%)'
                            : 'linear-gradient(180deg, #ff7a00 0%, #b91c1c 100%)',
                          transition: 'width 90ms linear',
                          borderRadius: '9999px',
                        }}
                      />
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingRight: '10px',
                          fontSize: '12px',
                          fontWeight: 900,
                          color: '#ffffff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                        }}
                      >
                        {hpVal} / {safeMax}
                      </div>
                    </div>
                    <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 900,
                          color: '#ffffff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                          marginRight: '4px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {AVENGER_HEROES[opp.heroId].name}
                      </span>
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '9999px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: opp.roundWins > idx ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.4)',
                            backgroundColor: opp.roundWins > idx ? '#312e81' : 'rgba(30,41,59,0.85)',
                            color: opp.roundWins > idx ? '#facc15' : 'rgba(255,255,255,0.28)',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                          }}
                        >
                          <Crown className="w-4 h-4 fill-current" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <BrawlerAvatar heroId={opp.heroId} customLook={opp.customLook} size={64} flip />
                </div>
              );
            })()}
            <button
              onClick={handleCancelQueueOrWait}
              className="pointer-events-auto px-3 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{
                backgroundColor: 'rgba(22,27,40,0.92)',
                border: '2px solid rgba(255,255,255,0.35)',
              }}
            >
              Exit
            </button>
          </div>
        </header>

        {/* Battle Canvas */}
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointer}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className="w-full h-full cursor-none block touch-none"
        />

        {/* 10-Second Per-Round 3-Weapon Draft Menu */}
        {snap && snap.phase === 'WEAPON_SELECT' && (
          <WeaponDraftModal
            round={snap.round}
            tier={currentTier}
            phaseTimer={snap.phaseTimer}
            initialIds={me?.selectedWeaponIds}
            confirmed={Boolean(me?.weaponsConfirmed)}
            opponentConfirmed={Boolean(opp?.weaponsConfirmed)}
            opponentName={opp ? AVENGER_HEROES[opp.heroId].name : 'RIVAL'}
            meFighter={me}
            oppFighter={opp}
            onUpdateSelection={handleUpdateDraftSelection}
          />
        )}

        {/* Countdown / Round Over Banner (Zero Dialogue) */}
        {snap && (snap.phase === 'COUNTDOWN' || snap.phase === 'ROUND_OVER') && (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
            <div className="px-8 py-5 rounded-2xl bg-[#0c111d]/92 border border-sky-400/45 text-center shadow-2xl">
              <p className="text-xs font-mono uppercase tracking-widest text-amber-300 font-bold">
                {snap.phase === 'COUNTDOWN'
                  ? `MATCH ${snap.round} OF ${snap.totalRounds} · TIER ${snap.tier} ARSENAL`
                  : `MATCH ${snap.round} COMPLETE`}
              </p>
              <h2 className="font-display text-5xl font-extrabold text-white mt-1 tracking-wide">
                {snap.phase === 'COUNTDOWN'
                  ? Math.ceil(snap.phaseTimer) > 1
                    ? `STARTING IN ${Math.ceil(snap.phaseTimer)}`
                    : 'FIGHT!'
                  : snap.roundWinnerUid === myBattleUid
                    ? 'ROUND WON'
                    : snap.roundWinnerUid
                      ? 'ROUND LOST'
                      : 'ROUND DRAW'}
              </h2>
              <p className="text-xs text-neutral-300 mt-1.5 font-mono">
                {chosenWeapons.map((w) => w.shortLabel).join(' · ')}
              </p>
            </div>
          </div>
        )}

        {/* Match Over Victory / Head Reward Overlay */}
        {matchResultBanner && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#121724] border border-amber-400/45 p-7 text-center shadow-2xl space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center mx-auto">
                {matchResultBanner.isAi ? (
                  <Bot className="w-8 h-8 text-emerald-400" />
                ) : (
                  <Trophy className="w-8 h-8 text-amber-400" />
                )}
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-sky-400 font-bold">
                  {matchResultBanner.isAi ? `AI Practice (${aiDifficulty.toUpperCase()}) Complete` : '3-Match Battle Complete'}
                </p>
                <h2 className="font-display text-5xl font-extrabold text-white mt-1">
                  {matchResultBanner.won ? 'VICTORY!' : matchResultBanner.winnerUid ? 'DEFEATED' : 'DRAW'}
                </h2>
                <p className="text-sm font-mono text-neutral-300 mt-1">
                  Rounds Score: {matchResultBanner.p1Rounds} – {matchResultBanner.p2Rounds}
                </p>
              </div>
              {matchResultBanner.headAwarded && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex items-center justify-center gap-2.5 text-amber-300 font-bold text-sm">
                  <Skull className="w-5 h-5 text-amber-400" />
                  <span>+1 PLAYER HEAD COLLECTED (Total: {progress.pvpHeads})</span>
                </div>
              )}
              {matchResultBanner.isAi && (
                <p className="text-xs text-neutral-400 font-mono">
                  Practice match · No online Player Heads affected
                </p>
              )}
              <div className="flex items-center gap-2.5 pt-2">
                {matchResultBanner.isAi && (
                  <button
                    onClick={() => handleStartAiMatch()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>REMATCH AI</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    stopAiMatch();
                    sendWs({ type: 'LEAVE_ROOM' });
                    setLobbyView('MENU');
                    setSnapshot(null);
                    snapshotRef.current = null;
                    setMatchResultBanner(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
                >
                  PVP LOBBY
                </button>
                <button
                  onClick={() => {
                    handleCancelQueueOrWait();
                    onCloseLobby();
                  }}
                  className="px-4 py-3 rounded-xl bg-[#242a38] hover:bg-[#31394b] text-neutral-200 font-bold text-sm cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom 3-Slot Drafted Weapons Dock + Special */}
        <div
          className="pointer-events-none"
          style={{
            position: 'fixed',
            bottom: '10px',
            left: 0,
            right: 0,
            zIndex: 45,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            padding: '0 10px',
          }}
        >
          <div
            className="pointer-events-auto"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '7px 10px',
              borderRadius: '16px',
              backgroundColor: 'rgba(10, 16, 36, 0.94)',
              border: '2px solid rgba(255,255,255,0.22)',
              boxShadow: '0 10px 28px rgba(0,0,0,0.65)',
            }}
          >
            {([0, 1, 2] as const).map((slotIdx) => {
              const w = chosenWeapons[slotIdx];
              const isActive = activeSlotUi === slotIdx;
              const cdVal =
                slotIdx === 0
                  ? me?.primaryCd ?? 0
                  : slotIdx === 1
                    ? me?.secondaryCd ?? 0
                    : me?.tertiaryCd ?? 0;
              const cdPct = Math.max(0, Math.min(100, (cdVal / Math.max(0.1, w.cooldownSec)) * 100));
              return (
                <button
                  key={`${slotIdx}_${w.id}`}
                  type="button"
                  onClick={() => selectWeaponSlot(slotIdx)}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 10px',
                    borderRadius: '12px',
                    backgroundColor: isActive ? '#172554' : '#0f172a',
                    border: isActive ? '2.5px solid #facc15' : '2px solid rgba(255,255,255,0.18)',
                    boxShadow: isActive ? '0 0 14px rgba(250,204,21,0.38)' : 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    minWidth: '130px',
                  }}
                >
                  {cdPct > 1 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        bottom: 0,
                        top: 0,
                        width: `${cdPct}%`,
                        backgroundColor: 'rgba(0,0,0,0.52)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      width: '20px',
                      height: '20px',
                      borderRadius: '6px',
                      backgroundColor: isActive ? '#facc15' : '#1e293b',
                      color: isActive ? '#0f172a' : '#cbd5e1',
                      fontSize: '11px',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {slotIdx + 1}
                  </div>
                  <div style={{ position: 'relative', zIndex: 1, width: '48px', height: '28px', flexShrink: 0 }}>
                    <WeaponIllustration gunStyle={w.gunStyle} animated={false} />
                  </div>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ fontSize: '11px', fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>
                      {w.shortLabel}
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }}>
                      {cdVal > 0.05 ? `CD ${cdVal.toFixed(1)}s` : `${w.damage} DMG · ${w.energyCost} EN`}
                    </div>
                  </div>
                </button>
              );
            })}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '6px 11px',
                borderRadius: '12px',
                backgroundColor: me && me.specialCd <= 0 ? '#4c1d95' : '#1e1b4b',
                border: me && me.specialCd <= 0 ? '2px solid #fde047' : '2px solid rgba(192,132,252,0.55)',
                boxShadow: me && me.specialCd <= 0 ? '0 0 14px rgba(250,204,21,0.35)' : 'none',
              }}
            >
              <Zap className="w-4 h-4 text-purple-200 shrink-0" />
              <div>
                <div style={{ fontSize: '11px', fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>
                  [E] {myHero.specialName}
                </div>
                <div style={{ fontSize: '9px', fontWeight: 700, color: me && me.specialCd <= 0 ? '#fde047' : '#d8b4fe', fontFamily: 'monospace' }}>
                  {me && me.specialCd > 0 ? `CD ${me.specialCd.toFixed(1)}s` : 'READY!'}
                </div>
              </div>
            </div>
          </div>

          {!isTouchDevice && (
            <p
              style={{
                fontSize: '10px',
                color: '#cbd5e1',
                backgroundColor: 'rgba(10,16,36,0.82)',
                padding: '3px 10px',
                borderRadius: '8px',
              }}
            >
              WASD Move · Shift / Double-Tap Dash · 1/2/3/Q/Wheel Swap · LMB Fire · RMB Combo · E Special
            </p>
          )}
        </div>

        {/* Translucent Dual Joysticks — ONLY on Apple (iOS/iPadOS), Android, or non-Windows touch screens */}
        {isTouchDevice && snap?.phase !== 'WEAPON_SELECT' && (
          <PvpTouchControls
            canFly={Boolean(myHero.canFly)}
            onMoveVector={handleTouchMove}
            onAimFireVector={handleTouchAimFire}
            onJumpPress={handleTouchJump}
            onComboPress={handleTouchCombo}
            onSpecialPress={handleTouchSpecial}
            onDashPress={handleTouchDash}
          />
        )}
      </div>
    );
  }

  // 4. Online PvP Lobby Modal (Invite Any Player + Random Player Online + Custom Builder & Readymade Shop)

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl bg-[#111520] border border-sky-400/25 shadow-2xl overflow-hidden text-neutral-100 flex flex-col max-h-[92vh]">
        {/* Lobby Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#0b0e17] border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold tracking-wide text-white leading-none">
                BRAWL ARENA PVP
              </h2>
              <p className="text-xs text-neutral-400 mt-1 font-mono flex flex-wrap items-center gap-2">
                <span className={wsAuthed ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                  {wsAuthed ? `${onlineCount} Online` : wsConnected ? 'Authenticating...' : connError || 'Connecting Arena...'}
                </span>
                <span className="text-neutral-600" aria-hidden="true">·</span>
                <span className="text-sky-300 font-bold">@{progress.username}</span>
                <span className="text-neutral-600" aria-hidden="true">·</span>
                <span>Best of 5 · First to 3 Crowns · 3 Arenas</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181f2e] border border-cyan-400/40 text-cyan-200 text-xs font-mono font-bold">
              <Skull className="w-4 h-4 text-cyan-300" />
              <span>{progress.skulls || 0} Skulls</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181f2e] border border-amber-400/35 text-amber-300 text-xs font-mono font-bold">
              <Crown className="w-4 h-4 text-amber-400" />
              <span>{progress.pvpHeads} Heads</span>
            </div>
            <button
              onClick={() => {
                handleCancelQueueOrWait();
                onCloseLobby();
              }}
              className="p-2 rounded-lg bg-[#1a2030] hover:bg-[#252d42] border border-white/10 text-neutral-300 cursor-pointer"
              aria-label="Close Online PvP"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lobby Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: 2 Options — CUSTOM CHARACTER (Builder + Skull Upgrades) & READYMADE HEROES (Buy w/ Skulls) */}
          <div className="lg:col-span-6 space-y-3">
            {/* Primary 2-Option Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0b0e17] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setPvpTab('custom');
                  setShopNotice('');
                  commitRoster({ ...pvpRoster, activeMode: 'custom' });
                }}
                className={`py-2.5 px-3 rounded-lg text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  pvpTab === 'custom'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-neutral-300 hover:bg-[#171e30]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Custom Character
              </button>
              <button
                type="button"
                onClick={() => {
                  setPvpTab('readymade');
                  setShopNotice('');
                }}
                className={`py-2.5 px-3 rounded-lg text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  pvpTab === 'readymade'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-neutral-300 hover:bg-[#171e30]'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                Readymade Heroes
              </button>
            </div>

            {shopNotice && (
              <div className="rounded-lg bg-cyan-500/15 border border-cyan-400/35 px-3 py-1.5 text-[11px] font-bold text-cyan-200 flex items-center justify-between">
                <span>{shopNotice}</span>
                <button
                  type="button"
                  onClick={() => setShopNotice('')}
                  className="text-cyan-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {pvpTab === 'custom' ? (
              <div className="rounded-xl bg-[#0d111b] border border-cyan-400/25 p-3.5 space-y-3">
                {/* Showcase Hero Card: Live In-Game Ragdoll Fighter + Gender + Stats */}
                <div className="flex items-stretch gap-3.5 bg-[#090d16] rounded-xl p-2.5 border border-white/10">
                  <div
                    className="relative w-[108px] h-[146px] rounded-xl border border-cyan-400/35 flex items-center justify-center shrink-0 overflow-hidden"
                    style={{
                      backgroundColor: matchedOutfit ? matchedOutfit.backdropHex : '#111a2e',
                    }}
                  >
                    <CustomCharacterSvg look={curLook} size={86} />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="min-w-0">
                        <div className="font-display text-xl font-extrabold text-white leading-tight truncate">
                          {matchedOutfit ? matchedOutfit.name : 'Custom Mix'}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {curGender === 'girl' ? 'Girls Wardrobe' : 'Boys Wardrobe'}
                          <span aria-hidden="true"> · </span>
                          <span className="text-emerald-400 font-semibold">
                            {selectedHero === 'custom' ? 'Equipped' : 'Ready'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1 bg-[#141b2d] p-0.5 rounded-lg border border-white/10 shrink-0">
                        {(['boy', 'girl'] as CustomGender[]).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => handleSelectGender(g)}
                            className={`px-3 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              curGender === g
                                ? g === 'boy'
                                  ? 'bg-sky-500 text-slate-950'
                                  : 'bg-pink-500 text-white'
                                : 'text-neutral-400 hover:text-white'
                            }`}
                          >
                            {g === 'boy' ? 'Boy' : 'Girl'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Live Computed Stats */}
                    <div className="grid grid-cols-3 gap-1.5 text-center font-mono tabular-nums mt-2">
                      <div className="rounded-lg bg-[#141c2f] border border-rose-500/20 py-1.5 px-1">
                        <div className="text-[9px] text-rose-300 font-semibold">Health</div>
                        <div className="text-sm font-extrabold text-white">
                          {computeMaxHp(AVENGER_HEROES.custom.maxHp, pvpRoster.customLevels.health)}
                        </div>
                        <div className="text-[9px] text-slate-400">Lv.{pvpRoster.customLevels.health}</div>
                      </div>
                      <div className="rounded-lg bg-[#141c2f] border border-sky-500/20 py-1.5 px-1">
                        <div className="text-[9px] text-sky-300 font-semibold">Stamina</div>
                        <div className="text-sm font-extrabold text-white">
                          {computeMaxEnergy(AVENGER_HEROES.custom.maxEnergy, pvpRoster.customLevels.stamina)}
                        </div>
                        <div className="text-[9px] text-slate-400">
                          {computeEnergyRegen(AVENGER_HEROES.custom.energyRegenPerSec, pvpRoster.customLevels.stamina)}/s
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#141c2f] border border-amber-500/20 py-1.5 px-1">
                        <div className="text-[9px] text-amber-300 font-semibold">Armor</div>
                        <div className="text-sm font-extrabold text-white">
                          {getArmorPercent(pvpRoster.customLevels.armor)}%
                        </div>
                        <div className="text-[9px] text-slate-400">Lv.{pvpRoster.customLevels.armor}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inner Sub-Tabs: Outfits / Mix & Match / Update Stats */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCustomSubTab('outfits')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                      customSubTab === 'outfits'
                        ? curGender === 'girl'
                          ? 'bg-pink-500/20 border-pink-400 text-pink-100'
                          : 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-[#141a29] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {curGender === 'girl' ? 'Girl Outfits' : 'Boy Outfits'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomSubTab('mix')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                      customSubTab === 'mix'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-[#141a29] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    Mix &amp; Match
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomSubTab('upgrade')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                      customSubTab === 'upgrade'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-[#141a29] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Skull className="w-3 h-3" />
                    Update Stats
                  </button>
                </div>

                {customSubTab === 'outfits' ? (
                  /* Exclusive Gender Ragdoll Outfit Gallery — 100% Gameplay Match */
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2 max-h-[390px] overflow-y-auto pr-0.5">
                      {genderOutfits.map((outfit) => {
                        const isEquipped = matchedOutfit?.id === outfit.id;
                        return (
                          <button
                            key={outfit.id}
                            type="button"
                            onClick={() => applySignatureOutfit(outfit)}
                            className={`group relative rounded-xl overflow-hidden text-left border-2 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer bg-[#0f172a] ${
                              isEquipped
                                ? curGender === 'girl'
                                  ? 'border-pink-400'
                                  : 'border-cyan-400'
                                : 'border-white/15 hover:border-white/40'
                            }`}
                          >
                            <div className="aspect-[3/4] w-full overflow-hidden">
                              <SignatureOutfitCardArt
                                outfit={outfit}
                                skinTone={curLook.skinTone}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/85 to-transparent pt-6 pb-1.5 px-2">
                              <div className="text-[11px] font-extrabold text-white leading-tight truncate">
                                {outfit.name}
                              </div>
                              <div className="text-[9px] text-slate-300 leading-tight truncate mt-0.5">
                                {outfit.styleNote}
                              </div>
                            </div>
                            {isEquipped && (
                              <div
                                className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-slate-950"
                                style={{ backgroundColor: outfit.accentHex }}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
                      <span>
                        {curGender === 'girl'
                          ? '8 Girl Presets · 40 Hairs · 30 Tops · 20 Bottoms · 18 Shoes'
                          : '8 Boy Presets · 40 Hairs · 30 Tops · 20 Bottoms · 18 Shoes'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCustomSubTab('mix')}
                        className="text-cyan-300 hover:text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Customize pieces →
                      </button>
                    </div>
                  </div>
                ) : customSubTab === 'mix' ? (
                  /* Mega Outfit Sheet Mix & Match with Ragdoll-Exact Thumbnails */
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-5 gap-1 bg-[#141a29] p-1 rounded-lg border border-white/10">
                      {([
                        { id: 'hair' as const, label: 'Hair' },
                        { id: 'shirt' as const, label: 'Tops' },
                        { id: 'pant' as const, label: 'Bottoms' },
                        { id: 'shoe' as const, label: 'Shoes' },
                        { id: 'skin' as const, label: 'Skin' },
                      ]).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setMixCat(cat.id)}
                          className={`py-1 rounded-md text-[10px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                            mixCat === cat.id
                              ? 'bg-white text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {mixCat === 'skin' && (
                      <div className="grid grid-cols-3 gap-2">
                        {SKIN_TONE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateCustomLook({ skinTone: opt.hex })}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                              curLook.skinTone === opt.hex
                                ? 'bg-cyan-500/20 border-cyan-300 text-white'
                                : 'bg-[#121828] border-white/10 text-slate-300 hover:border-white/30'
                            }`}
                          >
                            <span
                              className="w-7 h-7 rounded-full border border-white/30 shrink-0"
                              style={{ backgroundColor: opt.hex }}
                            />
                            <span className="text-[11px] font-bold truncate">{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {mixCat === 'hair' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[250px] overflow-y-auto pr-0.5">
                          {genderHair.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateCustomLook({ hairStyle: opt.id })}
                              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl border cursor-pointer transition-colors ${
                                curLook.hairStyle === opt.id
                                  ? 'bg-cyan-500/20 border-cyan-300 text-white'
                                  : 'bg-[#121828] border-white/10 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              <div className="w-full aspect-square flex items-center justify-center rounded-lg bg-[#1e293b]/80 p-1">
                                <OutfitItemThumbSvg
                                  category="hair"
                                  styleId={opt.id}
                                  color={curLook.hairColor}
                                  gender={curGender}
                                  size={50}
                                />
                              </div>
                              <span className="text-[9.5px] font-bold leading-tight truncate w-full text-center">
                                {opt.label}
                              </span>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {HAIR_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              onClick={() => updateCustomLook({ hairColor: opt.hex })}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                curLook.hairColor === opt.hex ? 'border-white scale-110' : 'border-white/20'
                              }`}
                              style={{ backgroundColor: opt.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {mixCat === 'shirt' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                          {genderShirts.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateCustomLook({ shirtStyle: opt.id })}
                              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl border cursor-pointer transition-colors ${
                                curLook.shirtStyle === opt.id
                                  ? 'bg-cyan-500/20 border-cyan-300 text-white'
                                  : 'bg-[#121828] border-white/10 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              <div className="w-full aspect-square flex items-center justify-center rounded-lg bg-[#1e293b]/80 p-1">
                                <OutfitItemThumbSvg
                                  category="shirt"
                                  styleId={opt.id}
                                  color={curLook.shirtColor}
                                  gender={curGender}
                                  size={50}
                                />
                              </div>
                              <span className="text-[9.5px] font-bold leading-tight truncate w-full text-center">
                                {opt.label}
                              </span>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {OUTFIT_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              onClick={() => updateCustomLook({ shirtColor: opt.hex })}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                curLook.shirtColor === opt.hex ? 'border-white scale-110' : 'border-white/20'
                              }`}
                              style={{ backgroundColor: opt.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {mixCat === 'pant' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                          {genderPants.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateCustomLook({ pantStyle: opt.id })}
                              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl border cursor-pointer transition-colors ${
                                curLook.pantStyle === opt.id
                                  ? 'bg-cyan-500/20 border-cyan-300 text-white'
                                  : 'bg-[#121828] border-white/10 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              <div className="w-full aspect-square flex items-center justify-center rounded-lg bg-[#1e293b]/80 p-1">
                                <OutfitItemThumbSvg
                                  category="pant"
                                  styleId={opt.id}
                                  color={curLook.pantColor}
                                  gender={curGender}
                                  size={50}
                                />
                              </div>
                              <span className="text-[9.5px] font-bold leading-tight truncate w-full text-center">
                                {opt.label}
                              </span>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PANT_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              onClick={() => updateCustomLook({ pantColor: opt.hex })}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                curLook.pantColor === opt.hex ? 'border-white scale-110' : 'border-white/20'
                              }`}
                              style={{ backgroundColor: opt.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {mixCat === 'shoe' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                          {genderShoes.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateCustomLook({ shoeStyle: opt.id })}
                              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl border cursor-pointer transition-colors ${
                                curLook.shoeStyle === opt.id
                                  ? 'bg-cyan-500/20 border-cyan-300 text-white'
                                  : 'bg-[#121828] border-white/10 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              <div className="w-full aspect-square flex items-center justify-center rounded-lg bg-[#1e293b]/80 p-1">
                                <OutfitItemThumbSvg
                                  category="shoe"
                                  styleId={opt.id}
                                  color={curLook.shoeColor}
                                  gender={curGender}
                                  size={50}
                                />
                              </div>
                              <span className="text-[9.5px] font-bold leading-tight truncate w-full text-center">{opt.label}</span>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SHOE_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              onClick={() => updateCustomLook({ shoeColor: opt.hex })}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                curLook.shoeColor === opt.hex ? 'border-white scale-110' : 'border-white/20'
                              }`}
                              style={{ backgroundColor: opt.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Custom Character Skull Upgrade ("Update") Section */
                  <div className="space-y-2.5">
                    {([
                      {
                        key: 'health' as const,
                        label: 'Health',
                        desc: '+28 Max HP per level',
                        color: 'bg-rose-500',
                        text: 'text-rose-300',
                        icon: <Heart className="w-4 h-4 text-rose-400" />,
                        curVal: `${computeMaxHp(AVENGER_HEROES.custom.maxHp, pvpRoster.customLevels.health)} HP`,
                      },
                      {
                        key: 'stamina' as const,
                        label: 'Stamina',
                        desc: '+10 Energy & +5% regen/lv',
                        color: 'bg-sky-500',
                        text: 'text-sky-300',
                        icon: <Zap className="w-4 h-4 text-sky-400" />,
                        curVal: `${computeMaxEnergy(AVENGER_HEROES.custom.maxEnergy, pvpRoster.customLevels.stamina)} EN`,
                      },
                      {
                        key: 'armor' as const,
                        label: 'Armor',
                        desc: '+4% damage shield/lv (max 40%)',
                        color: 'bg-amber-400',
                        text: 'text-amber-300',
                        icon: <Shield className="w-4 h-4 text-amber-400" />,
                        curVal: `${getArmorPercent(pvpRoster.customLevels.armor)}% DEF`,
                      },
                    ]).map((row) => {
                      const lv = pvpRoster.customLevels[row.key];
                      const isMax = lv >= CUSTOM_UPGRADE_MAX_LEVEL;
                      const cost = getCustomUpgradeCost(row.key, lv);
                      const canAfford = (progress.skulls || 0) >= cost;
                      return (
                        <div
                          key={row.key}
                          className="rounded-xl bg-[#131a2a] border border-white/10 p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              {row.icon}
                              <span className="font-bold text-sm text-white">{row.label}</span>
                              <span className={`text-xs font-mono font-extrabold ${row.text}`}>
                                Lv.{lv}/{CUSTOM_UPGRADE_MAX_LEVEL}
                              </span>
                              <span className="text-[10px] font-mono text-neutral-400 ml-auto">
                                {row.curVal}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-800 mt-2 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${row.color}`}
                                style={{ width: `${(lv / CUSTOM_UPGRADE_MAX_LEVEL) * 100}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-neutral-400 mt-1">{row.desc}</div>
                          </div>
                          <button
                            type="button"
                            disabled={isMax || !canAfford}
                            onClick={() => handleUpgradeCustomStat(row.key)}
                            className={`px-3 py-2 rounded-lg text-[11px] font-extrabold uppercase shrink-0 flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              isMax
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                                : canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'bg-slate-800 text-neutral-400 border border-white/10'
                            }`}
                          >
                            {isMax ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                MAX
                              </>
                            ) : (
                              <>
                                <Skull className="w-3.5 h-3.5" />
                                {cost}
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                    <div className="text-[10px] text-neutral-400 text-center pt-1">
                      Earn more Skulls in Solo Archery to upgrade Health, Stamina &amp; Armor!
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* READYMADE HEROES SHOP (Buy using Skulls · Pre-Upgraded Stats!) */
              <div className="rounded-xl bg-[#0d111b] border border-amber-400/25 p-3 space-y-2 max-h-[455px] overflow-y-auto">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300 px-1">
                  <span>Pre-Upgraded Heroes</span>
                  <span>Buy with Skulls</span>
                </div>
                {READYMADE_HERO_ORDER.map((hid) => {
                  const h = AVENGER_HEROES[hid];
                  const shop = READYMADE_HERO_SHOP[hid];
                  const unlocked = pvpRoster.unlockedReadymadeHeroes.includes(hid);
                  const equipped = selectedHero === hid;
                  const canAfford = (progress.skulls || 0) >= shop.priceSkulls;
                  return (
                    <div
                      key={hid}
                      className={`rounded-xl border p-2.5 flex items-center gap-3 ${
                        equipped
                          ? 'bg-amber-500/15 border-amber-300'
                          : unlocked
                            ? 'bg-[#141b2c] border-emerald-400/30'
                            : 'bg-[#121724] border-white/10'
                      }`}
                    >
                      <div className="w-[52px] h-[72px] rounded-lg bg-[#090f1d] border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                        <ReadymadeFullBodySvg heroId={hid} size={44} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display text-lg font-extrabold text-white leading-none">
                            {h.name}
                          </span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-300 font-bold">
                            {shop.roleTag}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1.5 font-mono text-[10px] font-bold">
                          <span className="text-rose-300">
                            HP Lv.{shop.presetLevels.health} ({computeMaxHp(h.maxHp, shop.presetLevels.health)})
                          </span>
                          <span className="text-sky-300">
                            STA Lv.{shop.presetLevels.stamina}
                          </span>
                          <span className="text-amber-300">
                            ARM Lv.{shop.presetLevels.armor} ({getArmorPercent(shop.presetLevels.armor)}%)
                          </span>
                        </div>
                        <div className="text-[10px] text-neutral-400 truncate mt-0.5">
                          Special: {h.specialName}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => handleSelectReadymadeHero(hid)}
                            className={`px-3 py-2 rounded-lg text-[11px] font-extrabold uppercase cursor-pointer ${
                              equipped
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-cyan-500/20 border border-cyan-300 text-cyan-200 hover:bg-cyan-500/35'
                            }`}
                          >
                            {equipped ? 'EQUIPPED' : 'SELECT'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyReadymadeHero(hid)}
                            className={`px-3 py-2 rounded-lg text-[11px] font-extrabold uppercase flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'bg-slate-800 text-neutral-400 border border-white/10'
                            }`}
                          >
                            {canAfford ? (
                              <Skull className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            {shop.priceSkulls}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Two Match Options (Random Player Online + Invite Any Player) */}
          <div className="lg:col-span-6 space-y-4">
            {roomError && (
              <div className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-2.5 text-xs text-red-200">
                {roomError}
              </div>
            )}

            {/* Incoming Invites Inbox */}
            {mergedInvites.length > 0 && lobbyView === 'MENU' && (
              <div className="rounded-xl bg-sky-500/12 border border-sky-400/45 p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Incoming Battle Invites ({mergedInvites.length})</span>
                </div>
                {mergedInvites.map((inv) => (
                  <div
                    key={inv.roomId}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#0d121d] border border-white/10 px-3 py-2"
                  >
                    <div className="text-xs">
                      <span className="font-bold text-white">@{inv.fromUsername}</span>
                      <span className="text-neutral-400"> · Hero: {AVENGER_HEROES[inv.heroId as AvengerHeroId]?.name || inv.heroId}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => void handleAcceptInvite(inv)}
                        className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => void handleDeclineInvite(inv)}
                        className="px-2.5 py-1 rounded-lg bg-[#22293a] text-neutral-300 text-xs cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Queueing / Waiting Active State */}
            {lobbyView === 'QUEUEING' || lobbyView === 'WAITING_INVITE' ? (
              <div className="rounded-2xl bg-[#161d2d] border border-sky-400/45 p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full border-2 border-sky-400 border-t-transparent animate-spin mx-auto" />
                <div>
                  <h3 className="font-display text-3xl font-extrabold text-white">
                    {lobbyView === 'QUEUEING'
                      ? 'SEARCHING RANDOM OPPONENT...'
                      : `INVITED @${waitingTargetName}`}
                  </h3>
                  <p className="text-xs text-neutral-300 mt-1 font-mono">
                    {lobbyView === 'QUEUEING'
                      ? `${queueCount} in queue · ${onlineCount} players online`
                      : `Waiting for @${waitingTargetName} to accept Room ${activeRoomId}`}
                  </p>
                </div>
                <button
                  onClick={handleCancelQueueOrWait}
                  className="px-6 py-2.5 rounded-xl bg-[#252d3f] hover:bg-[#313b52] text-white text-xs font-bold border border-white/15 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                {/* Option 1: VS AI Bot (Instant Practice) */}
                <div className="rounded-xl bg-[#121c22] border border-emerald-400/35 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-emerald-400" />
                      <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                        VS AI BOT
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-300">Instant Solo Match</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Difficulty</div>
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b1116] border border-white/10">
                        {(['easy', 'normal', 'boss'] as AiDifficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setAiDifficulty(d)}
                            className={`flex-1 py-1 text-[11px] font-bold uppercase rounded-md transition-colors cursor-pointer ${
                              aiDifficulty === d
                                ? d === 'boss'
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-emerald-500 text-neutral-950'
                                : 'text-neutral-400 hover:text-white'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">AI Brawler</div>
                      <select
                        value={aiHeroChoice}
                        onChange={(e) => setAiHeroChoice(e.target.value as AvengerHeroId | 'random')}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#0b1116] border border-white/10 text-xs text-white font-semibold outline-none focus:border-emerald-400 cursor-pointer"
                      >
                        <option value="random">Random Brawler</option>
                        {AVENGER_HERO_ORDER.map((hid) => (
                          <option key={hid} value={hid}>
                            {AVENGER_HEROES[hid].name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartAiMatch()}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-2xl font-extrabold tracking-wide transition-colors cursor-pointer"
                  >
                    FIGHT AI BOT
                  </button>
                </div>

                {/* Option 2: Random Player Online */}
                <div className="rounded-xl bg-[#151b28] border border-amber-400/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-amber-400" />
                      <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                        RANDOM PLAYER ONLINE
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-neutral-400">
                      {queueCount} waiting
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Instantly pair against a live online challenger for 3 escalating rounds. Winner claims +1 Player Head.
                  </p>
                  <button
                    disabled={!wsAuthed}
                    onClick={handleFindRandom}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-display text-2xl font-extrabold tracking-wide transition-colors cursor-pointer"
                  >
                    FIND RANDOM MATCH
                  </button>
                </div>

                {/* Option 2: Invite Any Player */}
                <div className="rounded-xl bg-[#151b28] border border-sky-400/30 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Send className="w-5 h-5 text-sky-400" />
                    <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                      INVITE ANY PLAYER
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Search any registered player by their @username and send a direct battle invite.
                  </p>
                  <form onSubmit={handleLookupPlayer} className="flex items-center gap-2">
                    <div className="flex-1 flex items-center rounded-xl bg-[#0c101a] border border-white/15 px-3 py-2 focus-within:border-sky-400">
                      <span className="text-sky-400 font-mono text-sm mr-1">@</span>
                      <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => {
                          setSearchInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20));
                          setLookupError('');
                        }}
                        placeholder="enter rival username"
                        className="w-full bg-transparent text-white text-xs font-mono outline-none placeholder:text-neutral-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={lookupBusy}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222a3c] hover:bg-[#2c374f] border border-white/15 text-xs font-bold text-white cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Find</span>
                    </button>
                  </form>

                  {lookupError && (
                    <p className="text-xs text-red-300">{lookupError}</p>
                  )}

                  {lookupResult && (
                    <div className="rounded-xl bg-[#0d121d] border border-sky-400/35 p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">@{lookupResult.username}</div>
                        <div className="text-[11px] font-mono text-neutral-400">
                          {lookupResult.displayName} · {lookupResult.pvpHeads} Player Heads
                        </div>
                      </div>
                      <button
                        disabled={!wsAuthed}
                        onClick={() => void handleSendInvite()}
                        className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-neutral-950 font-bold text-xs cursor-pointer"
                      >
                        Send Invite
                      </button>
                    </div>
                  )}

                  {inviteStatusMsg && (
                    <p className="text-xs text-sky-300 font-mono">{inviteStatusMsg}</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
