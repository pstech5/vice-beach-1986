import React, { useEffect, useRef, useState } from "react";
import { WEAPONS } from "../game/constants";
import type { Game, HudState } from "../game/engine";

interface Props {
  game: Game;
  hud: HudState;
}

function HoldButton({
  onDown,
  onUp,
  className,
  children,
}: {
  onDown: () => void;
  onUp: () => void;
  className: string;
  children: React.ReactNode;
}) {
  const ptrId = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  const release = (e?: React.PointerEvent) => {
    if (e && ptrId.current !== null && e.pointerId !== ptrId.current) return;
    if (ptrId.current !== null) {
      ptrId.current = null;
      setActive(false);
      onUp();
    }
  };

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        ptrId.current = e.pointerId;
        setActive(true);
        onDown();
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        release(e);
      }}
      onPointerCancel={(e) => {
        e.stopPropagation();
        release(e);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-pad flex select-none flex-col items-center justify-center transition-transform ${
        active ? "scale-95 brightness-125" : ""
      } ${className}`}
    >
      {children}
    </button>
  );
}

function TapButton({
  onTap,
  className,
  children,
}: {
  onTap: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onTap();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-pad flex select-none flex-col items-center justify-center active:scale-95 ${className}`}
    >
      {children}
    </button>
  );
}

export function AndroidControls({ game, hud }: Props) {
  const joyRef = useRef<HTMLDivElement>(null);
  const joyPtr = useRef<number | null>(null);
  const lookPtr = useRef<number | null>(null);
  const lastLook = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      game.setTouchMove(0, 0);
      game.setTouchButton("fire", false);
      game.setTouchButton("sprint", false);
      game.setTouchButton("gas", false);
      game.setTouchButton("brake", false);
      game.setTouchButton("handbrake", false);
      game.setTouchButton("heliUp", false);
      game.setTouchButton("heliDown", false);
      game.setTouchButton("horn", false);
    };
  }, [game]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const clampD = Math.min(maxR, d);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clampD;
    const ky = Math.sin(ang) * clampD;
    setKnob({ x: kx, y: ky });
    const norm = clampD / maxR;
    if (norm < 0.08) {
      game.setTouchMove(0, 0);
    } else {
      game.setTouchMove(kx / maxR, -ky / maxR);
    }
  };

  const resetJoystick = () => {
    joyPtr.current = null;
    setKnob({ x: 0, y: 0 });
    game.setTouchMove(0, 0);
  };

  const wSpec = WEAPONS[hud.weapon];
  const isHeli = hud.vehicleKind === "heli";
  const isTank = hud.vehicleKind === "tank";

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Fullscreen Touch Camera Look Zone */}
      <div
        className="pointer-events-auto touch-pad absolute inset-0"
        onPointerDown={(e) => {
          if (lookPtr.current !== null) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          lookPtr.current = e.pointerId;
          lastLook.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (lookPtr.current !== e.pointerId) return;
          const dx = e.clientX - lastLook.current.x;
          const dy = e.clientY - lastLook.current.y;
          lastLook.current = { x: e.clientX, y: e.clientY };
          game.panCamera(dx, dy);
        }}
        onPointerUp={(e) => {
          if (lookPtr.current === e.pointerId) lookPtr.current = null;
        }}
        onPointerCancel={(e) => {
          if (lookPtr.current === e.pointerId) lookPtr.current = null;
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Top Quick Utility Bar (next to top-left radar) */}
      <div className="pointer-events-auto absolute left-[122px] top-2.5 z-20 flex flex-wrap items-center gap-1.5 sm:left-[148px] sm:top-3">
        <TapButton
          onTap={() => game.triggerTouchAction("pause")}
          className="h-9 rounded-md border border-[#2ff3ff]/75 bg-[#12062a]/80 px-2.5 font-sans text-[11px] font-bold text-[#2ff3ff] shadow"
        >
          ⚙ MENU
        </TapButton>
        <TapButton
          onTap={() => game.triggerTouchAction("map")}
          className="h-9 rounded-md border border-[#7ff4ff]/70 bg-[#12062a]/80 px-2.5 font-sans text-[11px] font-bold text-white shadow"
        >
          🗺 MAP
        </TapButton>
        <TapButton
          onTap={() => game.triggerTouchAction("cheat")}
          className="h-9 rounded-md border border-[#ff3fa4]/80 bg-[#12062a]/80 px-2.5 font-sans text-[11px] font-bold text-[#ff5fb0] shadow"
        >
          ⚡ CHEAT
        </TapButton>
        {!hud.onFoot && (
          <TapButton
            onTap={() => game.triggerTouchAction("radio")}
            className="h-9 rounded-md border border-[#ffe93d]/75 bg-[#12062a]/80 px-2.5 font-sans text-[11px] font-bold text-[#ffe93d] shadow"
          >
            ♪ RADIO
          </TapButton>
        )}
        {(hud.canStartJob || hud.jobText) && (
          <TapButton
            onTap={() => game.toggleSideJob()}
            className="h-9 rounded-md border border-[#8ee05a] bg-[#102616]/90 px-2.5 font-sans text-[11px] font-extrabold text-[#8ee05a] shadow"
          >
            ★ {hud.jobText ? "END JOB" : hud.canStartJob}
          </TapButton>
        )}
      </div>

      {/* Sniper Zoom Controls when Scoped */}
      {hud.scoped && (
        <div className="pointer-events-auto absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
          <TapButton
            onTap={() => game.triggerTouchAction("zoomIn")}
            className="h-12 w-12 rounded-full border-2 border-[#2ff3ff] bg-black/75 font-sans text-xl font-bold text-[#2ff3ff] shadow-lg"
          >
            +
          </TapButton>
          <TapButton
            onTap={() => game.triggerTouchAction("zoomOut")}
            className="h-12 w-12 rounded-full border-2 border-[#2ff3ff] bg-black/75 font-sans text-xl font-bold text-[#2ff3ff] shadow-lg"
          >
            −
          </TapButton>
        </div>
      )}

      {/* Left Bottom: Virtual Analog Joystick */}
      <div
        ref={joyRef}
        className="pointer-events-auto touch-pad absolute bottom-4 left-4 z-20 flex h-32 w-32 items-center justify-center rounded-full border-2 border-[#2ff3ff]/65 bg-[#12062a]/55 shadow-[0_0_24px_rgba(47,243,255,0.25)] backdrop-blur-xs sm:bottom-6 sm:left-6 sm:h-36 sm:w-36"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          joyPtr.current = e.pointerId;
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPtr.current !== e.pointerId) return;
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          if (joyPtr.current === e.pointerId) resetJoystick();
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          if (joyPtr.current === e.pointerId) resetJoystick();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-white/15" />
        <span className="pointer-events-none absolute top-1.5 font-sans text-[9px] font-bold text-white/45">▲</span>
        <span className="pointer-events-none absolute bottom-1.5 font-sans text-[9px] font-bold text-white/45">▼</span>
        <span className="pointer-events-none absolute left-2 font-sans text-[9px] font-bold text-white/45">◀</span>
        <span className="pointer-events-none absolute right-2 font-sans text-[9px] font-bold text-white/45">▶</span>
        <div
          className="pointer-events-none h-13 w-13 rounded-full border-2 border-[#ff3fa4] bg-gradient-to-br from-[#ff5fb0]/90 to-[#2ff3ff]/80 shadow-[0_0_16px_rgba(255,63,164,0.8)] sm:h-14 sm:w-14"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Bottom: Full Action / Driving Cluster */}
      <div className="pointer-events-auto absolute bottom-4 right-3 z-20 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
        {/* Top Row: Gun Switch + Aim/Scope + Jeep/Car Enter-Exit */}
        <div className="flex items-center gap-2">
          {hud.onFoot && !hud.swimming && (
            <>
              <TapButton
                onTap={() => game.triggerTouchAction("nextWeapon")}
                className="h-12 min-w-[74px] rounded-xl border-2 border-[#ffe93d]/85 bg-[#1a0d2e]/85 px-2.5 font-sans text-[11px] font-extrabold text-[#ffe93d] shadow-[0_0_14px_rgba(255,233,61,0.3)]"
              >
                <span className="text-[10px] text-white/75">⇄ GUN</span>
                <span>{wSpec.short}</span>
              </TapButton>
              <TapButton
                onTap={() => game.triggerTouchAction("toggleAim")}
                className={`h-12 w-14 rounded-xl border-2 font-sans text-[11px] font-extrabold shadow ${
                  hud.touchAim || hud.scoped
                    ? "border-[#2ff3ff] bg-[#2ff3ff] text-black shadow-[0_0_18px_rgba(47,243,255,0.85)]"
                    : "border-[#2ff3ff]/75 bg-[#12062a]/80 text-[#7ff4ff]"
                }`}
              >
                <span>◎</span>
                <span className="text-[10px]">{hud.weapon === "sniper" ? "SCOPE" : "AIM"}</span>
              </TapButton>
            </>
          )}

          {/* Jeep / Vehicle Enter-Exit Button */}
          <TapButton
            onTap={() => game.triggerTouchAction("vehicle")}
            className={`h-12 min-w-[66px] rounded-xl border-2 px-2.5 font-sans text-[10px] font-extrabold shadow transition-all ${
              !hud.onFoot
                ? "border-[#2ff3ff] bg-[#0f2b3a]/90 text-[#7ff4ff]"
                : hud.isNearVehicle
                  ? "animate-pulse border-[#ffe93d] bg-[#ffe93d] text-black shadow-[0_0_20px_rgba(255,233,61,0.85)]"
                  : "border-white/30 bg-black/55 text-white/55"
            }`}
          >
            <svg viewBox="0 0 36 20" className="h-4 w-7 fill-current">
              <path d="M4 11l3-6h18l4 6h3v5h-4a3 3 0 0 1-6 0H12a3 3 0 0 1-6 0H2v-5h2zm5-4l-2 4h8V7H9zm8 0v4h10l-2.5-4H17z" />
            </svg>
            <span>{!hud.onFoot ? "EXIT" : "JEEP/CAR"}</span>
          </TapButton>
        </div>

        {/* Bottom Primary Row */}
        {hud.onFoot ? (
          <div className="flex items-end gap-2.5">
            {!hud.swimming && (
              <TapButton
                onTap={() => game.triggerTouchAction("jump")}
                className="h-14 w-14 rounded-full border-2 border-[#7dff6b]/85 bg-[#102818]/80 font-sans text-[11px] font-extrabold text-[#7dff6b] shadow-[0_0_14px_rgba(125,255,107,0.3)]"
              >
                ▲
                <span className="text-[10px]">JUMP</span>
              </TapButton>
            )}
            <HoldButton
              onDown={() => game.setTouchButton("sprint", true)}
              onUp={() => game.setTouchButton("sprint", false)}
              className="h-14 w-14 rounded-full border-2 border-[#2ff3ff]/80 bg-[#0d1c36]/80 font-sans text-[10px] font-extrabold text-[#7ff4ff] shadow"
            >
              ⚡
              <span>{hud.swimming ? "SWIM+" : "RUN"}</span>
            </HoldButton>
            {!hud.swimming && (
              <HoldButton
                onDown={() => game.setTouchButton("fire", true)}
                onUp={() => game.setTouchButton("fire", false)}
                className="h-20 w-20 rounded-full border-[3px] border-[#ff3fa4] bg-gradient-to-br from-[#ff3a4a]/90 to-[#ff3fa4]/85 font-sans text-xs font-extrabold text-white shadow-[0_0_24px_rgba(255,63,164,0.75)]"
              >
                <span className="text-lg">⌖</span>
                <span>{wSpec.melee ? "SLASH" : wSpec.id === "grenade" ? "THROW" : "FIRE"}</span>
              </HoldButton>
            )}
          </div>
        ) : (
          <div className="flex items-end gap-2">
            {/* Drive-by / Tank Cannon Fire */}
            {!isHeli && (
              <HoldButton
                onDown={() => game.setTouchButton("fire", true)}
                onUp={() => game.setTouchButton("fire", false)}
                className="h-15 w-15 rounded-full border-2 border-[#ff3fa4] bg-[#ff3a4a]/85 font-sans text-[10px] font-extrabold text-white shadow-[0_0_18px_rgba(255,63,164,0.65)]"
              >
                <span className="text-base">⌖</span>
                <span>{isTank ? "CANNON" : "FIRE"}</span>
              </HoldButton>
            )}

            {/* Horn + Handbrake or Nitro */}
            <div className="flex flex-col gap-1.5">
              {hud.nitroReady ? (
                <HoldButton
                  onDown={() => game.setTouchButton("sprint", true)}
                  onUp={() => game.setTouchButton("sprint", false)}
                  className="h-10 w-15 rounded-lg border-2 border-[#2ff3ff] bg-[#0d2d45]/90 font-sans text-[10px] font-extrabold text-[#2ff3ff] shadow-[0_0_12px_rgba(47,243,255,0.5)]"
                >
                  NITRO
                </HoldButton>
              ) : (
                <HoldButton
                  onDown={() => game.setTouchButton("horn", true)}
                  onUp={() => game.setTouchButton("horn", false)}
                  className="h-10 w-14 rounded-lg border border-white/40 bg-black/70 font-sans text-[10px] font-bold text-white/85"
                >
                  HORN
                </HoldButton>
              )}
              {!isHeli && (
                <HoldButton
                  onDown={() => game.setTouchButton("handbrake", true)}
                  onUp={() => game.setTouchButton("handbrake", false)}
                  className="h-10 w-15 rounded-lg border border-[#ffe93d]/80 bg-black/75 font-sans text-[10px] font-extrabold text-[#ffe93d]"
                >
                  DRIFT
                </HoldButton>
              )}
            </div>

            {isHeli && (
              <div className="flex flex-col gap-1.5">
                <HoldButton
                  onDown={() => game.setTouchButton("heliUp", true)}
                  onUp={() => game.setTouchButton("heliUp", false)}
                  className="h-11 w-16 rounded-lg border-2 border-[#ffe93d] bg-[#2a2208]/85 font-sans text-[11px] font-extrabold text-[#ffe93d]"
                >
                  ▲ UP
                </HoldButton>
                <HoldButton
                  onDown={() => game.setTouchButton("heliDown", true)}
                  onUp={() => game.setTouchButton("heliDown", false)}
                  className="h-11 w-16 rounded-lg border-2 border-[#ff9a30] bg-[#2a1508]/85 font-sans text-[11px] font-extrabold text-[#ff9a30]"
                >
                  ▼ DOWN
                </HoldButton>
              </div>
            )}

            {/* Brake / Reverse Pedal */}
            <HoldButton
              onDown={() => game.setTouchButton("brake", true)}
              onUp={() => game.setTouchButton("brake", false)}
              className="h-16 w-14 rounded-xl border-2 border-[#ff3a4a]/85 bg-[#2c0b12]/85 font-sans text-[10px] font-extrabold text-[#ff7a8a]"
            >
              <span className="text-base">▼</span>
              <span>BRAKE</span>
            </HoldButton>

            {/* Gas / Throttle Pedal */}
            <HoldButton
              onDown={() => game.setTouchButton("gas", true)}
              onUp={() => game.setTouchButton("gas", false)}
              className="h-20 w-16 rounded-xl border-2 border-[#7dff6b] bg-[#102d16]/90 font-sans text-[11px] font-extrabold text-[#8ee05a] shadow-[0_0_16px_rgba(125,255,107,0.45)]"
            >
              <span className="text-lg">▲</span>
              <span>GAS</span>
            </HoldButton>
          </div>
        )}
      </div>
    </div>
  );
}
