import React, { useEffect, useRef, useState } from 'react';

/**
 * Returns true on Apple (iPhone/iPad/iPod), Android, or non-Windows touch-screen web devices.
 * Always returns false on Windows desktop browsers so mouse/keyboard PC players never see touch joysticks.
 */
export function useIsTouchGameDevice(): boolean {
  const detect = (): boolean => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const platform = navigator.platform || '';
    const maxTouch = navigator.maxTouchPoints || 0;

    const isWindows = /Windows/i.test(ua) || /Win/i.test(platform);
    const isAndroid = /Android/i.test(ua);
    const isAppleTouch =
      /iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);

    if (isAppleTouch || isAndroid) return true;
    if (isWindows) return false;

    const coarsePrimary = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
    return coarsePrimary || (maxTouch > 0 && noHover);
  };

  const [isTouch, setIsTouch] = useState<boolean>(detect);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setIsTouch(detect());
    sync();

    const mqCoarse = window.matchMedia?.('(pointer: coarse)');
    const mqHover = window.matchMedia?.('(hover: none)');
    mqCoarse?.addEventListener?.('change', sync);
    mqHover?.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mqCoarse?.removeEventListener?.('change', sync);
      mqHover?.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  return isTouch;
}

export interface JoystickVector {
  /** Normalized -1..1 horizontal deflection */
  dx: number;
  /** Normalized -1..1 vertical deflection */
  dy: number;
  /** Normalized 0..1 push magnitude */
  mag: number;
  /** True while finger is actively holding this joystick */
  active: boolean;
}

interface TranslucentJoystickProps {
  size?: number;
  knobSize?: number;
  accentColor?: string;
  label?: string;
  showArrows?: boolean;
  onChange: (vec: JoystickVector) => void;
}

/**
 * Zero-rerender, GPU-composited translucent virtual joystick.
 * Updates thumb knob directly via transform: translate3d(...) so 60–120Hz touch drag stays silky smooth.
 */
export const TranslucentJoystick: React.FC<TranslucentJoystickProps> = React.memo(
  ({
    size = 118,
    knobSize = 50,
    accentColor = 'rgba(125, 211, 252, 0.85)',
    label,
    showArrows = false,
    onChange,
  }) => {
    const baseRef = useRef<HTMLDivElement | null>(null);
    const knobRef = useRef<HTMLDivElement | null>(null);
    const ringRef = useRef<HTMLDivElement | null>(null);
    const pointerIdRef = useRef<number | null>(null);
    const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const maxTravel = (size - knobSize) * 0.5 + 8;

    const setKnobVisual = (px: number, py: number, active: boolean) => {
      const knob = knobRef.current;
      const ring = ringRef.current;
      if (knob) {
        knob.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${active ? 1.06 : 1})`;
        knob.style.opacity = active ? '0.92' : '0.68';
        knob.style.borderColor = active ? accentColor : 'rgba(255,255,255,0.52)';
      }
      if (ring) {
        ring.style.borderColor = active ? accentColor : 'rgba(255,255,255,0.28)';
        ring.style.backgroundColor = active ? 'rgba(15,23,42,0.34)' : 'rgba(15,23,42,0.20)';
      }
    };

    const updateFromClient = (clientX: number, clientY: number) => {
      const rx = clientX - centerRef.current.x;
      const ry = clientY - centerRef.current.y;
      const dist = Math.hypot(rx, ry);
      const clamped = Math.min(dist, maxTravel);
      const angle = dist > 0.001 ? Math.atan2(ry, rx) : 0;
      const px = Math.cos(angle) * clamped;
      const py = Math.sin(angle) * clamped;
      const mag = Math.min(1, clamped / maxTravel);
      setKnobVisual(px, py, true);
      onChange({
        dx: maxTravel > 0 ? px / maxTravel : 0,
        dy: maxTravel > 0 ? py / maxTravel : 0,
        mag,
        active: true,
      });
    };

    const resetStick = () => {
      pointerIdRef.current = null;
      setKnobVisual(0, 0, false);
      onChange({ dx: 0, dy: 0, mag: 0, active: false });
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (pointerIdRef.current !== null) return;
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      pointerIdRef.current = e.pointerId;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore browsers that disallow capture for synthetic events
      }
      updateFromClient(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerId !== pointerIdRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      updateFromClient(e.clientX, e.clientY);
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerId !== pointerIdRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      try {
        baseRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Safe cleanup
      }
      resetStick();
    };

    return (
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={resetStick}
        className="touch-none select-none"
        style={{
          position: 'relative',
          width: `${size}px`,
          height: `${size}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          WebkitTapHighlightColor: 'transparent',
          WebkitUserSelect: 'none',
        }}
      >
        {/* Outer translucent ring (zero backdrop-blur for 60fps mobile perf) */}
        <div
          ref={ringRef}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '9999px',
            backgroundColor: 'rgba(15,23,42,0.20)',
            border: '2px solid rgba(255,255,255,0.28)',
            boxShadow: 'inset 0 0 18px rgba(255,255,255,0.08)',
            pointerEvents: 'none',
          }}
        />

        {/* Subtle inner guide circle */}
        <div
          style={{
            position: 'absolute',
            width: `${Math.round(size * 0.56)}px`,
            height: `${Math.round(size * 0.56)}px`,
            borderRadius: '9999px',
            border: '1px dashed rgba(255,255,255,0.18)',
            pointerEvents: 'none',
          }}
        />

        {/* Optional directional chevrons on Move stick */}
        {showArrows && (
          <>
            <span
              style={{
                position: 'absolute',
                top: '6px',
                fontSize: '10px',
                color: 'rgba(255,255,255,0.42)',
                fontWeight: 900,
                pointerEvents: 'none',
              }}
            >
              ▲
            </span>
            <span
              style={{
                position: 'absolute',
                bottom: '6px',
                fontSize: '10px',
                color: 'rgba(255,255,255,0.34)',
                fontWeight: 900,
                pointerEvents: 'none',
              }}
            >
              ▼
            </span>
            <span
              style={{
                position: 'absolute',
                left: '8px',
                fontSize: '10px',
                color: 'rgba(255,255,255,0.42)',
                fontWeight: 900,
                pointerEvents: 'none',
              }}
            >
              ◀
            </span>
            <span
              style={{
                position: 'absolute',
                right: '8px',
                fontSize: '10px',
                color: 'rgba(255,255,255,0.42)',
                fontWeight: 900,
                pointerEvents: 'none',
              }}
            >
              ▶
            </span>
          </>
        )}

        {/* Draggable translucent thumb knob */}
        <div
          ref={knobRef}
          style={{
            width: `${knobSize}px`,
            height: `${knobSize}px`,
            borderRadius: '9999px',
            backgroundColor: 'rgba(255,255,255,0.26)',
            border: '2px solid rgba(255,255,255,0.52)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.68,
            transform: 'translate3d(0px, 0px, 0)',
            willChange: 'transform',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: `${Math.round(knobSize * 0.36)}px`,
              height: `${Math.round(knobSize * 0.36)}px`,
              borderRadius: '9999px',
              backgroundColor: accentColor,
              opacity: 0.85,
            }}
          />
        </div>

        {label && (
          <span
            style={{
              position: 'absolute',
              bottom: '-16px',
              fontSize: '9px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: 'rgba(255,255,255,0.52)',
              textShadow: '0 1px 2px rgba(0,0,0,0.7)',
              pointerEvents: 'none',
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }
);

interface TouchActionButtonProps {
  label: string;
  size?: number;
  bg: string;
  border: string;
  color: string;
  onPressChange: (pressed: boolean) => void;
}

const TouchActionButton: React.FC<TouchActionButtonProps> = React.memo(
  ({ label, size = 46, bg, border, color, onPressChange }) => {
    const ptrRef = useRef<number | null>(null);
    const btnRef = useRef<HTMLButtonElement | null>(null);

    const setPressed = (down: boolean) => {
      if (btnRef.current) {
        btnRef.current.style.transform = down ? 'scale(0.92)' : 'scale(1)';
        btnRef.current.style.opacity = down ? '0.96' : '0.68';
      }
      onPressChange(down);
    };

    const handleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (ptrRef.current !== null) return;
      ptrRef.current = e.pointerId;
      try {
        btnRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore unsupported capture
      }
      setPressed(true);
    };

    const handleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerId !== ptrRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      ptrRef.current = null;
      try {
        btnRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      setPressed(false);
    };

    return (
      <button
        ref={btnRef}
        type="button"
        onPointerDown={handleDown}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onLostPointerCapture={() => {
          ptrRef.current = null;
          setPressed(false);
        }}
        className="touch-none select-none"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '9999px',
          backgroundColor: bg,
          border: `2px solid ${border}`,
          color,
          fontSize: '10px',
          fontWeight: 900,
          letterSpacing: '0.03em',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.68,
          boxShadow: '0 4px 12px rgba(0,0,0,0.28)',
          WebkitTapHighlightColor: 'transparent',
          WebkitUserSelect: 'none',
          willChange: 'transform',
        }}
      >
        {label}
      </button>
    );
  }
);

export interface PvpTouchControlsProps {
  canFly: boolean;
  onMoveVector: (vec: JoystickVector) => void;
  onAimFireVector: (vec: JoystickVector) => void;
  onJumpPress: (down: boolean) => void;
  onComboPress: (down: boolean) => void;
  onSpecialPress: (down: boolean) => void;
  onDashPress?: (down: boolean) => void;
}

/**
 * Dual-stick translucent mobile/tablet overlay:
 * - Bottom-left: Move / Jump / Drop translucent joystick
 * - Bottom-right: Aim & Auto-Fire translucent joystick + Jump/Dash/Combo/Special translucent buttons
 */
export const PvpTouchControls: React.FC<PvpTouchControlsProps> = React.memo(
  ({ canFly, onMoveVector, onAimFireVector, onJumpPress, onComboPress, onSpecialPress, onDashPress }) => {
    return (
      <div
        className="pointer-events-none"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 55,
        }}
      >
        {/* Bottom-Left Translucent Movement Joystick */}
        <div
          className="pointer-events-auto"
          style={{
            position: 'fixed',
            left: 'max(14px, env(safe-area-inset-left))',
            bottom: 'max(66px, env(safe-area-inset-bottom, 16px) + 52px)',
          }}
        >
          <TranslucentJoystick
            size={112}
            knobSize={48}
            accentColor="rgba(125, 211, 252, 0.9)"
            label="MOVE"
            showArrows
            onChange={onMoveVector}
          />
        </div>

        {/* Bottom-Right Translucent Aim & Fire Joystick + Arc Action Buttons */}
        <div
          className="pointer-events-auto"
          style={{
            position: 'fixed',
            right: 'max(14px, env(safe-area-inset-right))',
            bottom: 'max(66px, env(safe-area-inset-bottom, 16px) + 52px)',
            display: 'flex',
            alignItems: 'flex-end',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '8px',
              marginBottom: '6px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px' }}>
              {onDashPress && (
                <TouchActionButton
                  label="DASH"
                  size={44}
                  bg="rgba(14, 165, 233, 0.34)"
                  border="rgba(56, 189, 248, 0.78)"
                  color="#e0f2fe"
                  onPressChange={onDashPress}
                />
              )}
              <TouchActionButton
                label={canFly ? 'FLY' : 'JUMP'}
                size={48}
                bg="rgba(14, 165, 233, 0.30)"
                border="rgba(125, 211, 252, 0.72)"
                color="#e0f2fe"
                onPressChange={onJumpPress}
              />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <TouchActionButton
                label="SP"
                size={44}
                bg="rgba(168, 85, 247, 0.32)"
                border="rgba(216, 180, 254, 0.72)"
                color="#f3e8ff"
                onPressChange={onSpecialPress}
              />
              <TouchActionButton
                label="COMBO"
                size={48}
                bg="rgba(245, 158, 11, 0.30)"
                border="rgba(253, 224, 71, 0.72)"
                color="#fef9c3"
                onPressChange={onComboPress}
              />
            </div>
          </div>

          <TranslucentJoystick
            size={112}
            knobSize={48}
            accentColor="rgba(251, 146, 60, 0.92)"
            label="AIM / FIRE"
            onChange={onAimFireVector}
          />
        </div>
      </div>
    );
  }
);
