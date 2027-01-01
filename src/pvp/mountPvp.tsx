import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { AuthUserSummary, PlayerProgress } from '../services/firebaseBridge';
import { PvpOverlay, type PvpBridgeState } from './components/PvpOverlay';

const PvpMountApp: React.FC = () => {
  const [bridgeState, setBridgeState] = useState<PvpBridgeState>(() => ({
    authUser: null,
    progress: {
      username: '',
      skulls: 0,
      highScore: 0,
      bestWave: 1,
      totalKills: 0,
      pvpHeads: 0,
      pvpWins: 0,
      pvpMatches: 0,
      upgrades: {
        maxHpLevel: 0,
        staminaLevel: 0,
        damageLevel: 0,
        drawSpeedLevel: 0,
        unlockedArrows: ['standard', 'fire', 'ice', 'deagle', 'sword'],
        selectedAvatar: 'ronin',
        unlockedAvatars: ['ronin'],
        unlockedHelmets: ['none'],
        equippedHelmet: 'none',
        unlockedChests: ['none'],
        equippedChest: 'none',
        unlockedArms: ['none'],
        equippedArms: 'none',
        replayEnabled: true,
      },
    },
    lobbyOpen: false,
    muted: false,
    cloudHydrated: false,
  }));

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<Partial<PvpBridgeState>>).detail;
      if (!detail) return;
      setBridgeState((prev) => ({ ...prev, ...detail }));
    };
    const onOpen = () => {
      setBridgeState((prev) => ({ ...prev, lobbyOpen: true }));
    };
    const onClose = () => {
      setBridgeState((prev) => ({ ...prev, lobbyOpen: false }));
    };

    window.addEventListener('avengers-pvp-sync', onSync);
    window.addEventListener('avengers-pvp-open', onOpen);
    window.addEventListener('avengers-pvp-close', onClose);
    return () => {
      window.removeEventListener('avengers-pvp-sync', onSync);
      window.removeEventListener('avengers-pvp-open', onOpen);
      window.removeEventListener('avengers-pvp-close', onClose);
    };
  }, []);

  const handleCloseLobby = () => {
    setBridgeState((prev) => ({ ...prev, lobbyOpen: false }));
    window.dispatchEvent(new CustomEvent('avengers-pvp-closed'));
  };

  const handleRequestGoogleSignIn = () => {
    window.dispatchEvent(new CustomEvent('avengers-pvp-request-signin'));
  };

  const handleProgressUpdated = (next: PlayerProgress) => {
    setBridgeState((prev) => ({ ...prev, progress: next }));
    window.dispatchEvent(new CustomEvent('avengers-pvp-progress-updated', { detail: next }));
  };

  return (
    <PvpOverlay
      state={bridgeState}
      onCloseLobby={handleCloseLobby}
      onRequestGoogleSignIn={handleRequestGoogleSignIn}
      onProgressUpdated={handleProgressUpdated}
    />
  );
};

export function mountPvpOverlay(): void {
  if (typeof document === 'undefined') return;
  let container = document.getElementById('pvp-root');
  if (!container) {
    container = document.createElement('div');
    container.id = 'pvp-root';
    document.body.appendChild(container);
  }
  createRoot(container).render(<PvpMountApp />);
}

declare global {
  interface Window {
    __AVENGERS_PVP__?: {
      sync: (payload: {
        authUser: AuthUserSummary | null;
        progress: PlayerProgress;
        muted: boolean;
        cloudHydrated?: boolean;
      }) => void;
      openLobby: () => void;
      closeLobby: () => void;
    };
  }
}

if (typeof window !== 'undefined') {
  window.__AVENGERS_PVP__ = {
    sync: (payload) => {
      window.dispatchEvent(new CustomEvent('avengers-pvp-sync', { detail: payload }));
    },
    openLobby: () => {
      window.dispatchEvent(new CustomEvent('avengers-pvp-open'));
    },
    closeLobby: () => {
      window.dispatchEvent(new CustomEvent('avengers-pvp-close'));
    },
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountPvpOverlay());
  } else {
    mountPvpOverlay();
  }
}
