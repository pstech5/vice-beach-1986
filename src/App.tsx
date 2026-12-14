import { useEffect, useRef, useState } from "react";
import { ControlMode, Game, HudState, detectAndroid } from "./game/engine";
import { AIRPORT, ActionKey, BARS, CHEAT_LIST, DEFAULT_SETTINGS, GANG_TURFS, HOSPITAL, MAP, MISSION_PADS, OUTFITS, POLICE_STATION, PROPERTIES, WARDROBE, WEAPONS, WEAPON_ORDER, WeaponId } from "./game/constants";
import { AndroidControls } from "./components/AndroidControls";

const outline: React.CSSProperties = {
  textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 3px 0 #000, 3px 0 0 #000, 0 -3px 0 #000, -3px 0 0 #000, 4px 5px 6px rgba(0,0,0,.6)",
};

const PAINT_COLORS = [
  { name: "Hot Pink", hex: "#ff3fa4" },
  { name: "Miami Cyan", hex: "#2ff3ff" },
  { name: "Sunset Gold", hex: "#ffe93d" },
  { name: "Vice Red", hex: "#e8203a" },
  { name: "Midnight", hex: "#1c1f2e" },
  { name: "Pearl White", hex: "#f4f4f8" },
  { name: "Neon Violet", hex: "#9b30ff" },
  { name: "Mint Green", hex: "#4fe3a0" },
];

const NEON_COLORS = [
  { name: "Pink", hex: "#ff3fa4" },
  { name: "Cyan", hex: "#2ff3ff" },
  { name: "Lime", hex: "#7dff6b" },
  { name: "Gold", hex: "#ffe93d" },
  { name: "Violet", hex: "#b57bff" },
];

function Star({ on, flash }: { on: boolean; flash: boolean }) {
  return (
    <span
      className={flash && on ? "wanted-flash" : ""}
      style={{
        fontSize: 34,
        lineHeight: 1,
        color: on ? "#ffd21f" : "#5a5560",
        WebkitTextStroke: "2px #000",
        filter: on ? "drop-shadow(0 0 6px rgba(255,200,0,.6))" : "none",
      }}
    >
      ★
    </span>
  );
}

function Bar({ value, color, label }: { value: number; color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 justify-end">
      <span className="text-[11px] font-bold tracking-widest text-white/90" style={outline}>
        {label}
      </span>
      <div className="relative h-[14px] w-[150px] border-2 border-black bg-black/60 skew-x-[-14deg]">
        <div className="h-full transition-all duration-150" style={{ width: `${Math.min(100, value)}%`, background: color, boxShadow: `0 0 8px ${color}` }} />
      </div>
      <span className="w-8 text-right text-sm text-white font-['Bowlby_One']" style={outline}>
        {value}
      </span>
    </div>
  );
}

function WeaponIcon({ id }: { id: WeaponId }) {
  if (id === "pistol") {
    return (
      <svg viewBox="0 0 64 40" width="52" height="32">
        <path d="M8 10h40v8H32l-4 14H16l3-14H8z M48 11h10v5H48z" fill="#fff" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "smg") {
    return (
      <svg viewBox="0 0 64 40" width="54" height="32">
        <path d="M4 13h36v8H27l-2 11h-7l2-11H12l-3 7H4z M40 15h18v4H40z M29 21h5v14h-5z" fill="#fff" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "ak47") {
    return (
      <svg viewBox="0 0 64 40" width="56" height="32">
        <path d="M2 14l14-2v7l-12 6z M16 12h24v7H16z M40 14h22v3H40z M24 19l-3 12h6l2-12z M32 19c1 6 4 12 7 14l5-2c-3-3-5-7-6-12z" fill="#fff" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "sniper") {
    return (
      <svg viewBox="0 0 64 40" width="58" height="32">
        <path d="M2 17l16-2v6l-14 5z M18 15h22v5H18z M40 16h22v2.5H40z M22 9h16v4H22z M25 20l-2 10h5l2-10z" fill="#fff" stroke="#000" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "katana") {
    return (
      <svg viewBox="0 0 64 40" width="56" height="32">
        <path d="M6 28l12-4 2 4-12 4z M18 22l4 7-3 2-4-7z M22 22L56 7l3 2L24 26z" fill="#fff" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "grenade") {
    return (
      <svg viewBox="0 0 64 40" width="50" height="32">
        <ellipse cx="32" cy="23" rx="11" ry="12" fill="#8ee05a" stroke="#000" strokeWidth="2.4" />
        <rect x="27" y="7" width="10" height="6" fill="#ccc" stroke="#000" strokeWidth="2" />
        <path d="M37 9l8 4" stroke="#ffe93d" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 40" width="58" height="32">
      <path d="M4 15h40v8H4z M44 14l14 5-14 5z M16 23l-2 10h5l2-10z M28 23l-1 8h4l1-8z" fill="#fff" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

const ANDROID_CONTROLS: [string, string][] = [
  ["Left Joystick", "Walk · Swim · Steer & Drive Vehicles"],
  ["Swipe Screen", "Camera Look · Aim · Turret Aim"],
  ["FIRE / CANNON", "Shoot · Slash · Drive-by · Tank Cannon"],
  ["JEEP / CAR", "Enter / Exit Car · Boat · Jet Ski · Heli · Tank"],
  ["⇄ GUN / Slots", "Switch Unlocked Weapons (1 - 7)"],
  ["AIM / SCOPE", "Zoom · Open Sniper Scope (+ / - Zoom)"],
  ["JUMP / RUN", "Jump on Foot · Sprint / Nitro Boost"],
  ["GAS / BRAKE", "Throttle · Brake / Reverse · Heli Up / Down"],
];

function PlatformSelector({
  mode,
  androidActive,
  onChange,
}: {
  mode: ControlMode;
  androidActive: boolean;
  onChange: (m: ControlMode) => void;
}) {
  const autoDet = detectAndroid();
  const opts: { id: ControlMode; label: string; sub: string }[] = [
    { id: "auto", label: "AUTO DETECT", sub: autoDet ? "Android Phone" : "PC Browser" },
    { id: "pc", label: "PLAY IN PC", sub: "Keyboard & Mouse" },
    { id: "android", label: "PLAY IN ANDROID", sub: "Joystick & Touch" },
  ];
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto flex flex-col items-center gap-2 rounded-lg border-2 border-[#2ff3ff]/70 bg-[#12062a]/90 px-4 py-3 font-sans shadow-[0_0_24px_rgba(47,243,255,0.2)]"
    >
      <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#7ff4ff]">
        <span>CONTROL SETTINGS</span>
        <span className="rounded bg-[#ff3fa4] px-2 py-0.5 text-[10px] text-black">
          ACTIVE: {androidActive ? "ANDROID TOUCH" : "PC KEYBOARD"}
        </span>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {opts.map((o) => {
          const sel = mode === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(o.id);
              }}
              className={`flex flex-col items-center rounded-md border-2 px-3 py-1.5 text-center transition ${
                sel
                  ? "border-[#ffe93d] bg-[#ffe93d] text-black shadow-[0_0_12px_rgba(255,233,61,0.5)]"
                  : "border-white/25 bg-black/50 text-white/85 hover:border-[#2ff3ff]"
              }`}
            >
              <span className="text-xs font-extrabold">{o.label}</span>
              <span className={`text-[10px] ${sel ? "text-black/75" : "text-white/55"}`}>{o.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CONTROLS: [string, string][] = [
  ["Mouse", "Look / Aim · Drive-by / Tank Turret"],
  ["Left Click / J", "Fire · Katana · Grenade · Tank Cannon"],
  ["Right Click", "Zoom / Open Sniper Scope"],
  ["Scroll Wheel", "Sniper Zoom · Camera Distance"],
  ["1 - 7 / TAB", "Pistol · SMG · AK47 · Sniper · RPG · Katana · Grenade"],
  ["SPACE", "Jump (Foot) · Brake (Car) · Heli Ascend"],
  ["W A S D / Arrows", "Walk · Swim · Drive · Jet Ski / Boat / Heli"],
  ["SHIFT", "Sprint · Nitro Boost · Heli Descend"],
  ["F", "Enter / Exit Car · Boat · Jet Ski · Heli · Tank"],
  ["T / M / ESC", "Cheat Codes · Full Map · Pause"],
];

function FullMapModal({ h, game, onClose }: { h: HudState; game: Game; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, MAP.w, MAP.h);
    g.drawImage(h.mapCanvas, 0, 0);

    const X = (wx: number) => wx - MAP.x0;
    const Z = (wz: number) => wz - MAP.z0;

    const badge = (wx: number, wz: number, bg: string, fg: string, txt: string, kind: "car" | "gun" | "house" | "text") => {
      const sx = X(wx),
        sy = Z(wz);
      g.save();
      g.translate(sx, sy);
      g.fillStyle = bg;
      g.strokeStyle = "#000";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = fg;
      if (kind === "car") {
        g.fillRect(-8, -2, 16, 6);
        g.fillRect(-5, -7, 10, 5);
        g.fillStyle = "#000";
        g.fillRect(-6, 4, 3.5, 3);
        g.fillRect(2.5, 4, 3.5, 3);
      } else if (kind === "gun") {
        g.fillRect(-7, -5, 14, 4);
        g.fillRect(-7, -1, 4.5, 7);
      } else if (kind === "house") {
        g.beginPath();
        g.moveTo(0, -8);
        g.lineTo(8, 0);
        g.lineTo(5, 0);
        g.lineTo(5, 7);
        g.lineTo(-5, 7);
        g.lineTo(-5, 0);
        g.lineTo(-8, 0);
        g.closePath();
        g.fill();
      } else {
        g.font = "bold 15px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(txt, 0, 1);
      }
      g.restore();
    };

    badge(40, 0, "#ffe93d", "#000", "", "car");
    badge(186.5, 0, "#ff3a4a", "#fff", "", "gun");
    for (const bar of BARS) badge(bar.x, bar.z, "#b57bff", "#fff", "B", "text");
    badge(POLICE_STATION.x, POLICE_STATION.z, "#2060ff", "#fff", "P", "text");
    badge(HOSPITAL.x, HOSPITAL.z, "#ffffff", "#e8203a", "+", "text");
    badge(WARDROBE.x, WARDROBE.z, "#2ff3ff", "#000", "W", "text");
    badge(AIRPORT.x, AIRPORT.z, "#4a5068", "#fff", "✈", "text");
    for (const gt of GANG_TURFS) badge(gt.x, gt.z, h.ownedTurfs?.[gt.id] ? "#2ec95c" : gt.color, "#000", "G", "text");
    badge(334, -210, "#304060", "#ffe93d", "H", "text");
    for (const pr of PROPERTIES) badge(pr.x, pr.z, h.ownedProps[pr.id] ? "#2ec95c" : "#7dff6b", "#000", "", "house");
    for (const mp of MISSION_PADS) badge(mp.x, mp.z, mp.color, "#000", mp.letter, "text");
    if (h.waypoint) badge(h.waypoint.x, h.waypoint.z, "#2ff3ff", "#000", "X", "text");

    // Player marker
    g.save();
    g.translate(X(h.playerPos.x), Z(h.playerPos.z));
    g.rotate(-h.playerPos.h + Math.PI);
    g.beginPath();
    g.moveTo(0, -13);
    g.lineTo(9, 10);
    g.lineTo(0, 5);
    g.lineTo(-9, 10);
    g.closePath();
    g.fillStyle = "#ffffff";
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = "#000";
    g.stroke();
    g.restore();
  }, [h]);

  const onMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const rz = (e.clientY - rect.top) / rect.height;
    const wx = MAP.x0 + rx * MAP.w;
    const wz = MAP.z0 + rz * MAP.h;
    game.setWaypoint(wx, wz);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090414]/85 backdrop-blur-sm">
      <div className="flex flex-col gap-3 rounded-lg border-2 border-[#2ff3ff] bg-[#140826]/95 p-5 text-white shadow-[0_0_50px_rgba(47,243,255,0.35)]">
        <div className="flex items-center justify-between gap-6">
          <div>
            <div className="text-3xl text-[#2ff3ff]" style={outline}>
              VICE BEACH MAP
            </div>
            <div className="font-sans text-xs text-white/75">
              Click map to set Waypoint (X) · Car = Garage · Gun = Ammu-Nation · B = Bars · P = Police · + = Hospital · W = Wardrobe · ✈ = Airport · G = Gang Turfs
            </div>
          </div>
          <div className="flex gap-2">
            {h.waypoint && (
              <button
                onClick={() => game.setWaypoint(null, null)}
                className="rounded border border-[#ff3fa4] bg-black/50 px-3 py-1.5 font-sans text-xs font-bold text-[#ff3fa4] hover:bg-[#ff3fa4] hover:text-black"
              >
                CLEAR WAYPOINT
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded border-2 border-[#2ff3ff] bg-black/50 px-4 py-1.5 font-sans text-xs font-bold text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
            >
              CLOSE (M / ESC)
            </button>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={MAP.w}
          height={MAP.h}
          onClick={onMapClick}
          className="max-h-[75vh] w-auto cursor-crosshair rounded border-2 border-black"
        />
      </div>
    </div>
  );
}

const KEY_LABELS: [ActionKey, string][] = [
  ["forward", "Move Forward / Gas"],
  ["backward", "Move Backward / Brake"],
  ["left", "Steer / Strafe Left"],
  ["right", "Steer / Strafe Right"],
  ["jump", "Jump / Handbrake / Heli Up"],
  ["sprint", "Sprint / Nitro / Heli Down"],
  ["vehicle", "Enter / Exit Vehicle"],
  ["horn", "Vehicle Horn"],
  ["radio", "Switch Radio Station"],
  ["fireKey", "Fire Weapon (Keyboard)"],
  ["jobKey", "Start / Cancel Vehicle Job"],
  ["cheats", "Open Cheat Terminal"],
  ["map", "Open Full Map"],
];

function prettyKey(code: string) {
  return code.replace(/^Key/, "").replace(/^Digit/, "").replace("ShiftLeft", "L-SHIFT").replace("Space", "SPACE");
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const radarRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const cheatInputRef = useRef<HTMLInputElement>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pauseTab, setPauseTab] = useState<"main" | "settings" | "stats">("main");
  const [settingsTab, setSettingsTab] = useState<"graphics" | "audio" | "controls">("graphics");
  const [rebindingKey, setRebindingKey] = useState<ActionKey | null>(null);
  const [saveToast, setSaveToast] = useState("");
  const [cheatCode, setCheatCode] = useState("");
  const [cheatFeedback, setCheatFeedback] = useState("");
  const [bootError, setBootError] = useState("");

  useEffect(() => {
    try {
      const game = new Game(mountRef.current!, radarRef.current!, setHud);
      game.hudPausedCb = setPaused;
      gameRef.current = game;
      (window as unknown as { __game: Game }).__game = game;
      return () => {
        game.dispose();
        gameRef.current = null;
      };
    } catch (err) {
      setBootError(err instanceof Error ? err.message : String(err));
      return undefined;
    }
  }, []);

  const start = () => {
    if (started) return;
    gameRef.current?.begin();
    setStarted(true);
  };

  useEffect(() => {
    if (started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started]);

  useEffect(() => {
    if (!paused) {
      setPauseTab("main");
      setRebindingKey(null);
      setSaveToast("");
    }
  }, [paused]);

  useEffect(() => {
    if (!rebindingKey) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape") {
        setRebindingKey(null);
        return;
      }
      const cur = gameRef.current;
      if (cur && hud) {
        cur.updateSettings({ keybinds: { ...hud.settings.keybinds, [rebindingKey]: e.code } });
      }
      setRebindingKey(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [rebindingKey, hud]);

  useEffect(() => {
    if (hud?.shopMode === "cheat") {
      setCheatCode("");
      setCheatFeedback("");
      setTimeout(() => cheatInputRef.current?.focus(), 40);
    }
  }, [hud?.shopMode]);

  const resume = () => {
    gameRef.current?.setPaused(false);
    if (!gameRef.current?.isAndroidControls) gameRef.current?.lockPointer();
    setPaused(false);
  };

  const submitCheat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameRef.current) return;
    const msg = gameRef.current.applyCheat(cheatCode);
    setCheatFeedback(msg);
    setCheatCode("");
  };

  const h = hud;
  const g = gameRef.current;
  const inShop = !!h?.shopMode;
  const isAndroid = h ? h.androidMode : detectAndroid();
  const ctrlList = isAndroid ? ANDROID_CONTROLS : CONTROLS;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black select-none" style={{ fontFamily: "'Bowlby One', Impact, sans-serif" }}>
      <div ref={mountRef} className="absolute inset-0" />
      {bootError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#12062a] p-6 text-center text-white">
          <div className="text-3xl text-[#ff3fa4]">GRAPHICS / WEBGL ERROR</div>
          <div className="mt-2 max-w-lg font-sans text-sm text-white/80">{bootError}</div>
        </div>
      )}

      {/* Sniper Scope Overlay */}
      {started && !paused && !inShop && h?.scoped && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{
              background: "radial-gradient(circle at center, transparent 29%, rgba(0,0,0,0.92) 33%, rgba(0,0,0,0.99) 55%)",
            }}
          />
          <div className="relative h-[62vmin] w-[62vmin] rounded-full border-[4px] border-black shadow-[0_0_40px_rgba(0,0,0,0.9)]">
            <div className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-black/85" />
            <div className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-black/85" />
            <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff2a55] shadow-[0_0_8px_#ff2a55]" />
            {[-3, -2, -1, 1, 2, 3].map((n) => (
              <div
                key={`hx${n}`}
                className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black"
                style={{ left: `${50 + n * 7}%` }}
              />
            ))}
            {[-3, -2, -1, 1, 2, 3].map((n) => (
              <div
                key={`vy${n}`}
                className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black"
                style={{ top: `${50 + n * 7}%` }}
              />
            ))}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/75 px-3 py-1 font-sans text-xs font-bold tracking-wider text-[#7ff4ff]">
              ZOOM {h.sniperZoom.toFixed(1)}x · {h.androidMode ? "TAP + / - TO ADJUST" : "SCROLL TO ADJUST"}
            </div>
          </div>
        </div>
      )}

      {/* Tactical Crosshair (on foot or tank/drive-by) */}
      {started && !paused && !inShop && ((h?.onFoot && !h.swimming && !h.scoped) || h?.vehicleKind === "tank") && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className={`relative transition-all duration-100 ${h?.zooming ? "h-5 w-5" : "h-7 w-7"}`}>
            <div className="absolute left-1/2 top-0 h-1.5 w-[2px] -translate-x-1/2 bg-[#7ff4ff] shadow-[0_0_4px_#000]" />
            <div className="absolute bottom-0 left-1/2 h-1.5 w-[2px] -translate-x-1/2 bg-[#7ff4ff] shadow-[0_0_4px_#000]" />
            <div className="absolute left-0 top-1/2 h-[2px] w-1.5 -translate-y-1/2 bg-[#7ff4ff] shadow-[0_0_4px_#000]" />
            <div className="absolute right-0 top-1/2 h-[2px] w-1.5 -translate-y-1/2 bg-[#7ff4ff] shadow-[0_0_4px_#000]" />
            <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff3fa4]" />
          </div>
        </div>
      )}

      {/* HUD */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${started ? "opacity-100" : "opacity-0"}`}>
        {h && (
          <>
            {/* top right */}
            <div
              className={`absolute flex flex-col items-end gap-1 ${
                h.androidMode ? "right-2 top-2 origin-top-right scale-[0.74] sm:right-4 sm:top-3 sm:scale-90" : "right-5 top-4"
              }`}
            >
              <div className="flex items-baseline gap-2">
                <span className="font-sans text-[10px] font-extrabold tracking-widest text-[#7ff4ff]" style={outline}>
                  {h.weather.toUpperCase()}
                </span>
                <span className="font-sans text-xs font-bold tracking-widest text-[#ffe93d]" style={outline}>
                  {h.dayPhase}
                </span>
                <div className="text-3xl text-white" style={outline}>
                  {h.clock}
                </div>
              </div>
              <div
                className={`flex items-center gap-3 ${h.androidMode && started && !paused && !inShop ? "pointer-events-auto cursor-pointer" : ""}`}
                onClick={() => h.androidMode && g?.triggerTouchAction("nextWeapon")}
              >
                <div className="flex flex-col items-end">
                  <div className="text-xs tracking-wider text-[#7ff4ff]" style={outline}>
                    {h.weaponName}
                  </div>
                  <div className="text-lg text-[#ffe27a]" style={outline}>
                    {WEAPONS[h.weapon].melee ? "∞" : h.ammo}
                  </div>
                </div>
                <div className="flex h-[64px] w-[72px] items-center justify-center rounded-sm border-[3px] border-black bg-black/50">
                  <WeaponIcon id={h.weapon} />
                </div>
              </div>
              {/* Weapon slots 1-7 */}
              {(h.settings?.hudMode ?? "full") === "full" && (
                <div className={`flex max-w-[360px] flex-wrap justify-end gap-1 ${h.androidMode && started && !paused && !inShop ? "pointer-events-auto" : ""}`}>
                  {WEAPON_ORDER.map((id) => {
                    const sp = WEAPONS[id];
                    const active = h.weapon === id;
                    const owned = h.ownedWeapons[id];
                    return (
                      <button
                        type="button"
                        key={id}
                        onClick={() => owned && g?.selectWeapon(id)}
                        className={`rounded-sm border px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-wide ${
                          active
                            ? "border-[#ff3fa4] bg-[#ff3fa4] text-black"
                            : owned
                              ? "border-white/30 bg-black/60 text-white/85"
                              : "border-white/10 bg-black/40 text-white/30 line-through"
                        }`}
                      >
                        {sp.slot}:{sp.short}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="text-5xl tracking-wide" style={{ ...outline, color: "#8ee05a" }}>
                ${h.money.toLocaleString()}
              </div>
              <Bar value={h.health} color="linear-gradient(#ff7a9c,#e8203a)" label="HEALTH" />
              <Bar value={h.armor} color="linear-gradient(#8fd0ff,#2a7de0)" label="ARMOR" />
              <div className="mt-1 flex gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} on={i < h.wanted} flash={h.wantedFlash} />
                ))}
              </div>
            </div>

            {/* objective */}
            <div
              className={`absolute left-1/2 -translate-x-1/2 rounded-sm border-2 border-black bg-black/45 px-3 py-1 text-center text-[#ffb3dc] ${
                h.androidMode ? "top-[122px] max-w-[90vw] text-[11px] sm:top-14 sm:text-xs" : "top-4 text-sm"
              }`}
              style={outline}
            >
              {h.jobText ? h.jobText : h.objective}
              {!h.jobText && h.canStartJob && (
                <span className="ml-2 rounded bg-[#8ee05a] px-1.5 py-0.5 font-sans text-[10px] font-extrabold text-black">
                  [{prettyKey(h.settings?.keybinds?.jobKey ?? "KeyG")}] {h.canStartJob} JOB
                </span>
              )}
            </div>

            {!h.androidMode && !h.pointerLocked && !paused && !inShop && (
              <div className="pointer-events-auto absolute left-1/2 top-12 flex -translate-x-1/2 items-center gap-2 rounded bg-black/65 px-3 py-0.5 font-sans text-[11px] font-semibold text-[#7ff4ff]">
                <span>Click anywhere to lock mouse · T: Cheats · M: Map</span>
                <button
                  type="button"
                  onClick={() => {
                    g?.setPaused(true);
                    setPaused(true);
                  }}
                  className="rounded border border-[#ff3fa4]/80 bg-[#ff3fa4]/20 px-2 py-0.5 text-[10px] font-bold text-[#ff5fb0] hover:bg-[#ff3fa4] hover:text-black"
                >
                  ⚙ SETTINGS (PC / ANDROID)
                </button>
              </div>
            )}

            {/* district + vehicle */}
            <div
              className={`absolute ${h.androidMode ? "bottom-[156px] left-4 sm:bottom-[175px] sm:left-6" : "bottom-3 left-[232px]"}`}
              style={{ fontFamily: "'Yellowtail', cursive" }}
            >
              <div key={h.district} className={`district-in text-[#ff5fb0] ${h.androidMode ? "text-3xl sm:text-4xl" : "text-5xl"}`} style={outline}>
                {h.district}
              </div>
            </div>
            {h.vehicleName && (
              <div
                className={`absolute flex flex-col items-end ${
                  h.androidMode ? "bottom-[156px] right-3 origin-bottom-right scale-75 sm:bottom-[180px] sm:right-5 sm:scale-90" : "bottom-4 right-6"
                }`}
              >
                <div className="text-4xl text-[#ff7ac0]" style={{ ...outline, fontFamily: "'Yellowtail', cursive" }}>
                  {h.vehicleName}
                </div>
                <div className="text-2xl text-white" style={outline}>
                  {h.speed} <span className="text-sm">km/h</span>
                </div>
                {h.vehicleKind === "heli" && (
                  <div className="font-sans text-[11px] font-bold tracking-wider text-[#ffe93d]" style={outline}>
                    {h.androidMode ? "▲ UP / ▼ DOWN: ALTITUDE" : "SPACE: ASCEND · SHIFT: DESCEND"}
                  </div>
                )}
                {h.vehicleKind === "tank" && (
                  <div className="font-sans text-[11px] font-bold tracking-wider text-[#8ee05a]" style={outline}>
                    {h.androidMode ? "SWIPE: AIM TURRET · CANNON: FIRE" : "MOUSE: AIM TURRET · LMB: FIRE CANNON"}
                  </div>
                )}
                {h.nitroReady && (
                  <div className="font-sans text-[11px] font-bold tracking-wider text-[#2ff3ff]" style={outline}>
                    {h.androidMode ? "NITRO READY · HOLD NITRO" : "NITRO READY · HOLD SHIFT"}
                  </div>
                )}
                <div className="mt-1 h-[8px] w-[140px] border-2 border-black bg-black/60">
                  <div className="h-full" style={{ width: `${h.vehicleHp * 100}%`, background: h.vehicleHp > 0.35 ? "#8ee05a" : "#ff3a4a" }} />
                </div>
                <div className="mt-1 text-xs tracking-widest text-[#7ff4ff]" style={outline}>
                  ♪ {h.radio}
                </div>
              </div>
            )}

            {/* messages */}
            {h.message && (
              <div
                className={`absolute left-1/2 max-w-[82vw] -translate-x-1/2 text-center text-white ${
                  h.androidMode ? "bottom-[175px] text-sm sm:bottom-[195px] sm:text-base" : "bottom-24 text-xl"
                }`}
                style={outline}
              >
                {h.message}
              </div>
            )}
            {h.hint && (
              <div
                className={`absolute left-1/2 max-w-[92vw] -translate-x-1/2 text-center text-xs tracking-wider text-[#ffe27a] ${
                  h.androidMode ? "top-[150px] sm:top-22" : "top-20 whitespace-nowrap"
                }`}
                style={outline}
              >
                {h.hint}
              </div>
            )}
            {h.banner && (
              <div className="absolute inset-x-0 top-[34%] flex flex-col items-center banner-pop">
                <div
                  className="text-[clamp(56px,11vw,150px)] leading-none"
                  style={{
                    ...outline,
                    color: h.bannerKind === "wasted" ? "#e8203a" : "#ff5fb0",
                    letterSpacing: "0.04em",
                  }}
                >
                  {h.banner}
                </div>
                {h.bannerSub && (
                  <div className="mt-2 text-5xl" style={{ ...outline, color: "#8ee05a" }}>
                    {h.bannerSub}
                  </div>
                )}
              </div>
            )}
          </>
        )}
        <div
          onClick={() => h?.androidMode && started && !paused && !inShop && g?.triggerTouchAction("map")}
          className={`absolute ${
            h?.androidMode
              ? "pointer-events-auto left-2.5 top-2.5 h-[106px] w-[106px] cursor-pointer sm:left-3 sm:top-3 sm:h-[132px] sm:w-[132px]"
              : "bottom-3 left-4 h-[200px] w-[200px]"
          }`}
        >
          <canvas
            ref={radarRef}
            width={400}
            height={400}
            className={`h-full w-full shadow-[0_0_20px_rgba(255,63,164,0.5)] ${
              h?.settings?.minimapShape === "round" ? "rounded-full" : "rounded-md"
            }`}
          />
        </div>
      </div>

      {/* Android Touch Controls */}
      {started && !paused && !inShop && h?.androidMode && g && <AndroidControls game={g} hud={h} />}

      {/* Cheat Code Terminal (Press T) */}
      {h?.shopMode === "cheat" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c051c]/80 backdrop-blur-sm">
          <div className="w-[min(640px,92vw)] rounded-lg border-2 border-[#ff3fa4] bg-[#16092c]/95 p-6 text-white shadow-[0_0_45px_rgba(255,63,164,0.4)]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <div className="text-3xl text-[#ff3fa4]" style={outline}>
                  VICE CHEAT TERMINAL
                </div>
                <div className="font-sans text-xs text-[#7ff4ff]">Enter a Vice City cheat code or numeric code below</div>
              </div>
              <button
                onClick={() => g?.closeShop()}
                className="rounded border-2 border-[#2ff3ff] bg-black/50 px-3 py-1.5 font-sans text-xs font-bold text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
              >
                CLOSE (ESC)
              </button>
            </div>

            <form onSubmit={submitCheat} className="mt-4 flex gap-2 font-sans">
              <input
                ref={cheatInputRef}
                value={cheatCode}
                onChange={(e) => setCheatCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    g?.closeShop();
                  }
                }}
                placeholder="Type code or number (e.g. PANZER or 9999)..."
                className="flex-1 rounded border-2 border-[#ff3fa4]/70 bg-black/70 px-4 py-2.5 text-sm font-bold uppercase tracking-widest text-[#ffe93d] outline-none focus:border-[#2ff3ff]"
              />
              <button type="submit" className="rounded bg-[#ff3fa4] px-5 py-2.5 text-sm font-bold text-black hover:bg-[#ff66b6]">
                ACTIVATE
              </button>
            </form>
            {cheatFeedback && <div className="mt-2 font-sans text-xs font-bold text-[#8ee05a]">{cheatFeedback}</div>}

            <div className="mt-4 grid max-h-[42vh] grid-cols-1 gap-1.5 overflow-y-auto pr-1 font-sans text-xs sm:grid-cols-2">
              {CHEAT_LIST.map((ch) => (
                <button
                  key={ch.num}
                  type="button"
                  onClick={() => setCheatCode(ch.num)}
                  className="flex flex-col rounded border border-white/15 bg-black/45 px-3 py-2 text-left hover:border-[#ffe93d]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#ffe93d]">{ch.code}</span>
                    <span className="rounded bg-[#2ff3ff]/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#2ff3ff]">{ch.num}</span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-white/75">{ch.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full Map Modal (Press M) */}
      {h?.shopMode === "map" && g && <FullMapModal h={h} game={g} onClose={() => g.closeShop()} />}

      {/* Vice Threads Clothing / Wardrobe Shop */}
      {h?.shopMode === "wardrobe" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090418]/80 backdrop-blur-sm">
          <div className="w-[min(540px,92vw)] rounded-lg border-2 border-[#2ff3ff] bg-[#140826]/95 p-6 font-sans text-white shadow-[0_0_45px_rgba(47,243,255,0.35)]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <div className="text-3xl text-[#2ff3ff]" style={{ ...outline, fontFamily: "'Bowlby One', Impact, sans-serif" }}>
                  VICE THREADS
                </div>
                <div className="text-xs text-[#ff5fb0]">Change Outfit · Cash: ${h.money.toLocaleString()}</div>
              </div>
              <button
                onClick={() => g?.closeShop()}
                className="rounded border-2 border-[#2ff3ff] bg-black/50 px-3 py-1.5 text-xs font-bold text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
              >
                EXIT (ESC)
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {OUTFITS.map((o) => {
                const owned = !!h.ownedOutfits?.[o.id];
                const equipped = h.outfitId === o.id;
                return (
                  <div key={o.id} className="flex items-center justify-between rounded border border-white/15 bg-black/45 px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="h-6 w-6 rounded-full border-2 border-white/50" style={{ background: o.shirt }} />
                      <div>
                        <div className="text-sm font-bold text-white">{o.name}</div>
                        <div className="text-xs text-white/60">{equipped ? "Currently Equipped" : owned ? "Owned" : `$${o.price}`}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => g?.buyOutfit(o.id)}
                      disabled={equipped}
                      className={`rounded px-4 py-1.5 text-xs font-bold ${
                        equipped
                          ? "bg-white/15 text-white/60"
                          : owned
                            ? "bg-[#2ff3ff] text-black hover:bg-[#7ff4ff]"
                            : "bg-[#ff3fa4] text-black hover:bg-[#ff66b6]"
                      }`}
                    >
                      {equipped ? "EQUIPPED" : owned ? "WEAR" : `BUY ($${o.price})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Property Purchase Modal */}
      {h?.shopMode === "property" && h.pendingProp && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c1410]/80 backdrop-blur-sm">
          <div className="w-[min(460px,90vw)] rounded-lg border-2 border-[#7dff6b] bg-[#102216]/95 p-6 text-white shadow-[0_0_40px_rgba(125,255,107,0.35)]">
            <div className="text-3xl text-[#7dff6b]" style={outline}>
              SAFEHOUSE FOR SALE
            </div>
            <div className="mt-2 font-sans text-sm text-white/90">
              Property: <span className="font-bold text-[#ffe93d]">{h.pendingProp.name}</span>
            </div>
            <div className="mt-1 font-sans text-xs text-white/70">
              Buying a Safehouse saves your progress automatically (Cash, Weapons, Properties) and restores Health when visited!
            </div>
            <div className="mt-4 flex items-center justify-between rounded border border-white/15 bg-black/50 px-4 py-3 font-sans">
              <span className="text-xs text-white/70">Price</span>
              <span className="text-lg font-bold text-[#8ee05a]">${h.pendingProp.price.toLocaleString()}</span>
            </div>
            <div className="mt-5 flex justify-end gap-3 font-sans">
              <button onClick={() => g?.closeShop()} className="rounded border border-white/30 bg-black/50 px-4 py-2 text-xs font-bold text-white/80 hover:bg-white/10">
                CANCEL (ESC)
              </button>
              <button onClick={() => g?.buyProperty()} className="rounded bg-[#7dff6b] px-5 py-2 text-xs font-bold text-black hover:bg-[#9eff8f]">
                BUY &amp; SAVE GAME
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mod Garage UI Modal */}
      {h?.shopMode === "garage" && h.garageVeh && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#100622]/75 backdrop-blur-sm">
          <div className="w-[min(680px,92vw)] rounded-lg border-2 border-[#ffe93d] bg-[#160a2c]/95 p-6 text-white shadow-[0_0_40px_rgba(255,233,61,0.35)]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <div className="text-3xl text-[#ffe93d]" style={outline}>
                  MODS &amp; PAY &apos;N&apos; SPRAY
                </div>
                <div className="font-sans text-xs text-[#7ff4ff]">
                  Vehicle: <span className="font-bold text-white">{h.garageVeh.name}</span> · HP {h.garageVeh.hp}/{h.garageVeh.maxHp} · Cash:{" "}
                  <span className="font-bold text-[#8ee05a]">${h.money.toLocaleString()}</span>
                </div>
              </div>
              <button
                onClick={() => g?.closeShop()}
                className="rounded border-2 border-[#2ff3ff] bg-black/50 px-4 py-1.5 font-sans text-xs font-bold text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
              >
                EXIT GARAGE (ESC)
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 font-sans sm:grid-cols-2">
              <button
                onClick={() => g?.garageRepairAndPaint()}
                className="flex items-center justify-between rounded border border-white/20 bg-black/45 px-4 py-3 text-left hover:border-[#ffe93d]"
              >
                <div>
                  <div className="text-sm font-bold text-white">Repair &amp; Clear Wanted</div>
                  <div className="text-xs text-white/60">Restore full HP &amp; lose cops</div>
                </div>
                <span className="rounded bg-[#8ee05a] px-2 py-0.5 text-xs font-bold text-black">
                  {h.garageVeh.hp < h.garageVeh.maxHp ? "$50" : "FREE"}
                </span>
              </button>

              <button
                onClick={() => g?.garageUpgradeEngine()}
                disabled={h.garageVeh.engineLv >= 3}
                className="flex items-center justify-between rounded border border-white/20 bg-black/45 px-4 py-3 text-left hover:border-[#2ff3ff] disabled:opacity-45"
              >
                <div>
                  <div className="text-sm font-bold text-white">Engine Tuning (Lv {h.garageVeh.engineLv}/3)</div>
                  <div className="text-xs text-white/60">+15% Top Speed &amp; +22% Accel</div>
                </div>
                <span className="rounded bg-[#2ff3ff] px-2 py-0.5 text-xs font-bold text-black">
                  {h.garageVeh.engineLv >= 3 ? "MAX" : `$${[300, 600, 1000][h.garageVeh.engineLv]}`}
                </span>
              </button>

              <button
                onClick={() => g?.garageUpgradeArmor()}
                disabled={h.garageVeh.armorLv >= 2}
                className="flex items-center justify-between rounded border border-white/20 bg-black/45 px-4 py-3 text-left hover:border-[#8fd0ff] disabled:opacity-45"
              >
                <div>
                  <div className="text-sm font-bold text-white">Chassis Armor (Lv {h.garageVeh.armorLv}/2)</div>
                  <div className="text-xs text-white/60">+70 Max Vehicle HP</div>
                </div>
                <span className="rounded bg-[#8fd0ff] px-2 py-0.5 text-xs font-bold text-black">
                  {h.garageVeh.armorLv >= 2 ? "MAX" : `$${[350, 700][h.garageVeh.armorLv]}`}
                </span>
              </button>

              <button
                onClick={() => g?.garageInstallNitro()}
                disabled={h.garageVeh.nitro}
                className="flex items-center justify-between rounded border border-white/20 bg-black/45 px-4 py-3 text-left hover:border-[#ff3fa4] disabled:opacity-45"
              >
                <div>
                  <div className="text-sm font-bold text-white">Nitrous Boost (NOS)</div>
                  <div className="text-xs text-white/60">Hold SHIFT for turbo flame surge</div>
                </div>
                <span className="rounded bg-[#ff3fa4] px-2 py-0.5 text-xs font-bold text-black">
                  {h.garageVeh.nitro ? "OWNED" : "$500"}
                </span>
              </button>

              {h.garageVeh.isCar && !h.garageVeh.hasWing && (
                <button
                  onClick={() => g?.garageInstallSpoiler()}
                  disabled={h.garageVeh.spoilerMod}
                  className="flex items-center justify-between rounded border border-white/20 bg-black/45 px-4 py-3 text-left hover:border-[#ffe93d] disabled:opacity-45 sm:col-span-2"
                >
                  <div>
                    <div className="text-sm font-bold text-white">Carbon Racing Spoiler</div>
                    <div className="text-xs text-white/60">Custom rear aero wing attachment</div>
                  </div>
                  <span className="rounded bg-[#ffe93d] px-2 py-0.5 text-xs font-bold text-black">
                    {h.garageVeh.spoilerMod ? "INSTALLED" : "$300"}
                  </span>
                </button>
              )}
            </div>

            <div className="mt-4 font-sans">
              <div className="mb-1.5 text-xs font-bold tracking-wider text-white/80">RESPRAY PAINT ($100 · Repairs &amp; Clears Wanted)</div>
              <div className="flex flex-wrap gap-2">
                {PAINT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => g?.garageRepairAndPaint(c.hex)}
                    className="flex items-center gap-1.5 rounded border border-white/25 bg-black/50 px-2.5 py-1 text-xs hover:border-white"
                  >
                    <span className="h-3.5 w-3.5 rounded-full border border-black" style={{ background: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {h.garageVeh.isCar && (
              <div className="mt-4 font-sans">
                <div className="mb-1.5 text-xs font-bold tracking-wider text-white/80">
                  NEON UNDERGLOW ({h.garageVeh.neonColor ? "$100 change" : "$250 install"})
                </div>
                <div className="flex flex-wrap gap-2">
                  {NEON_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      onClick={() => g?.garageSetNeon(c.hex)}
                      className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs ${
                        h.garageVeh?.neonColor === c.hex ? "border-white bg-white/15" : "border-white/25 bg-black/50 hover:border-white"
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}` }} />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ammu-Nation Gun Shop Modal */}
      {h?.shopMode === "gunshop" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#180610]/75 backdrop-blur-sm">
          <div className="w-[min(700px,92vw)] rounded-lg border-2 border-[#ff3a4a] bg-[#1a0814]/95 p-6 text-white shadow-[0_0_40px_rgba(255,58,74,0.4)]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <div className="text-3xl text-[#ff3a4a]" style={outline}>
                  AMMU-NATION
                </div>
                <div className="font-sans text-xs text-[#ffe93d]">
                  Weapons, Ammo &amp; Body Armor · Cash:{" "}
                  <span className="font-bold text-[#8ee05a]">${h.money.toLocaleString()}</span>
                </div>
              </div>
              <button
                onClick={() => g?.closeShop()}
                className="rounded border-2 border-[#2ff3ff] bg-black/50 px-4 py-1.5 font-sans text-xs font-bold text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
              >
                LEAVE SHOP (ESC)
              </button>
            </div>

            <div className="mt-3 flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1 font-sans">
              {WEAPON_ORDER.map((id) => {
                const sp = WEAPONS[id];
                const owned = h.ownedWeapons[id];
                const curAmmo = h.ammoMap[id];
                return (
                  <div key={id} className="flex items-center justify-between rounded border border-white/15 bg-black/45 px-4 py-2">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-14 items-center justify-center rounded border border-white/15 bg-black/60">
                        <WeaponIcon id={id} />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">
                          [{sp.slot}] {sp.name}
                        </div>
                        <div className="text-xs text-white/60">
                          Damage {sp.damage} · {owned ? (sp.melee ? "Melee Weapon" : `Ammo: ${curAmmo}`) : "Not Owned"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!owned ? (
                        <button
                          onClick={() => g?.buyWeapon(id)}
                          className="rounded bg-[#ff3a4a] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#ff5a68]"
                        >
                          BUY (${sp.price})
                        </button>
                      ) : sp.melee ? (
                        <span className="rounded bg-white/15 px-3 py-1 text-xs font-bold text-white/75">OWNED</span>
                      ) : (
                        <button
                          onClick={() => g?.buyAmmo(id)}
                          className="rounded bg-[#ffe93d] px-3.5 py-1.5 text-xs font-bold text-black hover:bg-[#fff27a]"
                        >
                          +{sp.pickupAmmo} AMMO (${sp.ammoPrice})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="mt-1 flex items-center justify-between rounded border border-[#8fd0ff]/40 bg-[#0d1c36]/60 px-4 py-2.5">
                <div>
                  <div className="text-sm font-bold text-[#8fd0ff]">Heavy Body Armor</div>
                  <div className="text-xs text-white/70">Current Armor: {h.armor}/100</div>
                </div>
                <button
                  onClick={() => g?.buyArmor()}
                  disabled={h.armor >= 100}
                  className="rounded bg-[#2a7de0] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#4998f5] disabled:opacity-45"
                >
                  {h.armor >= 100 ? "FULL" : "REFILL ARMOR ($150)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* wasted vignette */}
      {h?.bannerKind === "wasted" && <div className="pointer-events-none absolute inset-0 wasted-fx" />}

      {/* Title */}
      {!started && (
        <div className="title-bg absolute inset-0 z-30 flex cursor-pointer flex-col items-center justify-between overflow-y-auto px-4 py-6" onClick={start}>
          <div className="mt-2 flex flex-col items-center text-center sm:mt-6">
            <div className="neon-title text-[clamp(44px,11vw,160px)] leading-none" style={{ fontFamily: "Monoton, Impact, sans-serif" }}>
              VICE BEACH
            </div>
            <div className="-mt-1 text-[clamp(22px,4.5vw,58px)] text-[#7ff4ff]" style={{ fontFamily: "'Yellowtail', cursive", textShadow: "0 0 12px #2ff3ff, 0 0 30px #2ff3ff" }}>
              the city of sun, neon &amp; trouble · 1986
            </div>
          </div>

          <div className="my-4 flex max-w-[94vw] flex-col items-center gap-4">
            <PlatformSelector
              mode={h?.controlMode ?? "auto"}
              androidActive={isAndroid}
              onChange={(m) => g?.setControlMode(m)}
            />
            <div className="grid grid-cols-1 gap-x-8 gap-y-1 rounded-md border-2 border-[#ff3fa4]/70 bg-[#12062a]/75 px-4 py-3 text-xs backdrop-blur-sm sm:grid-cols-2 sm:px-6 sm:py-4 sm:text-sm">
              {ctrlList.map(([k, d]) => (
                <div key={k} className="flex items-center gap-3 font-sans">
                  <span className="min-w-[120px] rounded bg-[#ff3fa4] px-2 py-0.5 text-center text-[11px] font-bold text-black sm:min-w-[140px] sm:text-xs">{k}</span>
                  <span className="text-white/90">{d}</span>
                </div>
              ))}
            </div>
            <div className="blink text-center text-2xl text-white sm:text-3xl" style={{ ...outline, letterSpacing: "0.1em" }}>
              {isAndroid ? "TAP ANYWHERE TO START" : "PRESS ENTER OR CLICK TO START"}
            </div>
          </div>
        </div>
      )}

      {/* GTA Vice City Pause & Settings Menu */}
      {paused && !inShop && (
        <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#100424]/88 px-4 py-6 backdrop-blur-sm">
          {pauseTab === "main" ? (
            <div className="flex w-[min(860px,96vw)] flex-col items-center gap-5">
              <div className="neon-title text-5xl sm:text-7xl" style={{ fontFamily: "Monoton, Impact, sans-serif" }}>
                PAUSED
              </div>
              {saveToast && (
                <div className="rounded border border-[#8ee05a] bg-[#102616] px-4 py-1.5 font-sans text-xs font-extrabold text-[#8ee05a]">
                  {saveToast}
                </div>
              )}
              <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
                {/* Left Vice City Menu List */}
                <div className="flex flex-col gap-2 rounded-lg border-2 border-[#ff3fa4]/70 bg-black/65 p-3 font-sans">
                  <button
                    onClick={resume}
                    className="rounded border-2 border-[#2ff3ff] bg-[#2ff3ff]/15 px-4 py-2.5 text-left text-sm font-extrabold tracking-wider text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
                  >
                    ▶ RESUME
                  </button>
                  <button
                    onClick={() => {
                      g?.startNewGame();
                      setPaused(false);
                    }}
                    className="rounded border border-white/25 bg-black/50 px-4 py-2.5 text-left text-sm font-bold tracking-wider text-white hover:border-[#ffe93d] hover:text-[#ffe93d]"
                  >
                    ★ START NEW GAME
                  </button>
                  <button
                    onClick={() => {
                      g?.saveGame();
                      setSaveToast("GAME SAVED SUCCESSFULLY!");
                    }}
                    className="rounded border border-white/25 bg-black/50 px-4 py-2.5 text-left text-sm font-bold tracking-wider text-[#8ee05a] hover:border-[#8ee05a]"
                  >
                    💾 SAVE GAME
                  </button>
                  <button
                    onClick={() => g?.openMapFromMenu()}
                    className="rounded border border-white/25 bg-black/50 px-4 py-2.5 text-left text-sm font-bold tracking-wider text-white hover:border-[#2ff3ff] hover:text-[#2ff3ff]"
                  >
                    🗺 MAP
                  </button>
                  <button
                    onClick={() => setPauseTab("settings")}
                    className="rounded border-2 border-[#ff3fa4]/80 bg-[#ff3fa4]/15 px-4 py-2.5 text-left text-sm font-extrabold tracking-wider text-[#ff5fb0] hover:bg-[#ff3fa4] hover:text-black"
                  >
                    ⚙ SETTINGS
                  </button>
                  <button
                    onClick={() => setPauseTab("stats")}
                    className="rounded border border-white/25 bg-black/50 px-4 py-2.5 text-left text-sm font-bold tracking-wider text-[#ffe93d] hover:border-[#ffe93d]"
                  >
                    📊 PLAYER STATS
                  </button>
                  <button
                    onClick={() => {
                      g?.resetSave();
                      setSaveToast("SAVED DATA CLEARED!");
                    }}
                    className="rounded border border-[#ff3a4a]/60 bg-black/50 px-4 py-2 text-left text-xs font-bold tracking-wider text-[#ff5a68] hover:bg-[#ff3a4a] hover:text-black"
                  >
                    🗑 RESET SAVE DATA
                  </button>
                </div>

                {/* Right Controls Quick Reference */}
                <div className="flex flex-col justify-between gap-3 rounded-lg border border-white/20 bg-black/55 p-4 font-sans">
                  <div>
                    <div className="mb-2 text-xs font-extrabold tracking-widest text-[#ffe93d]">
                      ACTIVE CONTROLS ({isAndroid ? "ANDROID TOUCH" : "PC KEYBOARD & MOUSE"})
                    </div>
                    <div className="grid grid-cols-1 gap-y-1.5 text-xs sm:grid-cols-2 sm:gap-x-4">
                      {ctrlList.map(([k, d]) => (
                        <div key={k} className="flex items-center gap-2">
                          <span className="min-w-[105px] rounded bg-[#ff3fa4] px-1.5 py-0.5 text-center text-[10px] font-bold text-black">{k}</span>
                          <span className="text-white/85">{d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="text-[11px] text-[#7ff4ff]/80">
                    Tip: Open <b>SETTINGS</b> to configure Graphics, Resolution, Audio Volumes, HUD, and Key Mapping.
                  </div>
                </div>
              </div>
            </div>
          ) : pauseTab === "stats" ? (
            /* CAREER STATS TAB */
            <div className="flex w-[min(640px,96vw)] flex-col gap-4 rounded-lg border-2 border-[#ffe93d] bg-[#14072b]/95 p-5 font-sans text-white shadow-[0_0_45px_rgba(255,233,61,0.3)]">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="text-3xl text-[#ffe93d]" style={{ ...outline, fontFamily: "'Bowlby One', Impact, sans-serif" }}>
                  CAREER STATS
                </div>
                <button
                  onClick={() => setPauseTab("main")}
                  className="rounded border-2 border-[#ff3fa4] bg-black/50 px-4 py-1.5 text-xs font-extrabold text-[#ff5fb0] hover:bg-[#ff3fa4] hover:text-black"
                >
                  ← BACK TO MENU
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  ["Total Kills", String(h?.stats?.kills ?? 0)],
                  ["Vehicles Stolen", String(h?.stats?.carsStolen ?? 0)],
                  ["Missions Passed", String(h?.stats?.missionsDone ?? 0)],
                  ["Side Jobs Completed", String(h?.stats?.jobsDone ?? 0)],
                  ["Unique Stunt Jumps", String(h?.stats?.stuntsDone ?? 0)],
                  ["Gang Turfs Captured", `${Object.values(h?.ownedTurfs ?? {}).filter(Boolean).length} / ${GANG_TURFS.length}`],
                  ["Properties Owned", `${Object.values(h?.ownedProps ?? {}).filter(Boolean).length} / ${PROPERTIES.length}`],
                  ["Highest Wanted Stars", `${h?.stats?.maxWanted ?? 0} ★`],
                  ["Times Busted", String(h?.stats?.busted ?? 0)],
                  ["Times Wasted", String(h?.stats?.wasted ?? 0)],
                  ["Play Time", `${Math.floor((h?.stats?.playTimeSec ?? 0) / 60)}m ${Math.floor((h?.stats?.playTimeSec ?? 0) % 60)}s`],
                  ["Current Cash", `$${(h?.money ?? 0).toLocaleString()}`],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between rounded border border-white/15 bg-black/45 px-3 py-2 text-xs">
                    <span className="text-white/80">{label}</span>
                    <span className="font-mono text-sm font-extrabold text-[#2ff3ff]">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* SETTINGS SUBMENU */
            <div className="flex w-[min(780px,96vw)] flex-col gap-4 rounded-lg border-2 border-[#2ff3ff] bg-[#14072b]/95 p-5 font-sans text-white shadow-[0_0_45px_rgba(47,243,255,0.3)]">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="text-3xl text-[#2ff3ff]" style={{ ...outline, fontFamily: "'Bowlby One', Impact, sans-serif" }}>
                  SETTINGS
                </div>
                <button
                  onClick={() => setPauseTab("main")}
                  className="rounded border-2 border-[#ff3fa4] bg-black/50 px-4 py-1.5 text-xs font-extrabold text-[#ff5fb0] hover:bg-[#ff3fa4] hover:text-black"
                >
                  ← BACK TO MENU
                </button>
              </div>

              {/* Submenu Tabs */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["graphics", "DISPLAY & GRAPHICS"],
                    ["audio", "AUDIO & RADIO"],
                    ["controls", "CONTROLS & KEY MAPPING"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setSettingsTab(id)}
                    className={`rounded-md border-2 px-4 py-2 text-xs font-extrabold tracking-wider ${
                      settingsTab === id
                        ? "border-[#ffe93d] bg-[#ffe93d] text-black"
                        : "border-white/25 bg-black/50 text-white/80 hover:border-[#2ff3ff]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* GRAPHICS TAB */}
              {settingsTab === "graphics" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(() => {
                    const st = h?.settings ?? DEFAULT_SETTINGS;
                    return (
                      <>
                        <div className="rounded border border-white/15 bg-black/45 p-3">
                          <div className="mb-2 text-xs font-bold text-[#7ff4ff]">RESOLUTION PRESET</div>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              ["Native", 1],
                              ["1920x1080", 1],
                              ["1600x900", 0.85],
                              ["1280x720", 0.65],
                              ["800x600", 0.5],
                            ].map(([label, sc]) => (
                              <button
                                key={String(label)}
                                onClick={() => g?.updateSettings({ resPreset: String(label), resScale: Number(sc) })}
                                className={`rounded border px-2.5 py-1 text-xs font-bold ${
                                  st.resPreset === label ? "border-[#ffe93d] bg-[#ffe93d] text-black" : "border-white/20 bg-black/50 text-white/80"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded border border-white/15 bg-black/45 p-3">
                          <div className="mb-2 text-xs font-bold text-[#7ff4ff]">RENDER QUALITY SCALE</div>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              ["50% (Fast)", 0.5],
                              ["65%", 0.65],
                              ["85%", 0.85],
                              ["100% (Crisp)", 1],
                            ].map(([label, val]) => (
                              <button
                                key={String(label)}
                                onClick={() => g?.updateSettings({ resScale: Number(val) })}
                                className={`rounded border px-2.5 py-1 text-xs font-bold ${
                                  st.resScale === val ? "border-[#2ff3ff] bg-[#2ff3ff] text-black" : "border-white/20 bg-black/50 text-white/80"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded border border-white/15 bg-black/45 p-3">
                          <div className="mb-2 text-xs font-bold text-[#7ff4ff]">DRAW DISTANCE</div>
                          <div className="flex gap-2">
                            {(["low", "medium", "high"] as const).map((dd) => (
                              <button
                                key={dd}
                                onClick={() => g?.updateSettings({ drawDistance: dd })}
                                className={`flex-1 rounded border py-1.5 text-xs font-bold uppercase ${
                                  st.drawDistance === dd ? "border-[#ff3fa4] bg-[#ff3fa4] text-black" : "border-white/20 bg-black/50 text-white/80"
                                }`}
                              >
                                {dd}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded border border-white/15 bg-black/45 p-3">
                          <div className="mb-2 text-xs font-bold text-[#7ff4ff]">SHADOWS &amp; HUD</div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => g?.updateSettings({ shadows: !st.shadows })}
                              className={`rounded border px-3 py-1.5 text-xs font-bold ${
                                st.shadows ? "border-[#8ee05a] bg-[#8ee05a] text-black" : "border-white/25 bg-black/50 text-white/75"
                              }`}
                            >
                              SHADOWS: {st.shadows ? "ON" : "OFF"}
                            </button>
                            <button
                              onClick={() => g?.updateSettings({ hudMode: st.hudMode === "full" ? "minimal" : "full" })}
                              className="rounded border border-[#2ff3ff]/70 bg-black/50 px-3 py-1.5 text-xs font-bold text-[#7ff4ff]"
                            >
                              HUD: {st.hudMode.toUpperCase()}
                            </button>
                            <button
                              onClick={() => g?.updateSettings({ minimapShape: st.minimapShape === "square" ? "round" : "square" })}
                              className="rounded border border-[#ffe93d]/70 bg-black/50 px-3 py-1.5 text-xs font-bold text-[#ffe93d]"
                            >
                              RADAR: {st.minimapShape.toUpperCase()}
                            </button>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* AUDIO TAB */}
              {settingsTab === "audio" && (
                <div className="flex flex-col gap-3 rounded border border-white/15 bg-black/45 p-4">
                  {(() => {
                    const st = h?.settings ?? DEFAULT_SETTINGS;
                    const Slider = ({ label, val, onChg }: { label: string; val: number; onChg: (n: number) => void }) => (
                      <div className="flex items-center justify-between gap-4">
                        <span className="w-40 text-xs font-bold text-white/90">{label}</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(val * 100)}
                          onChange={(e) => onChg(Number(e.target.value) / 100)}
                          className="flex-1 accent-[#ff3fa4]"
                        />
                        <span className="w-12 text-right font-mono text-xs font-bold text-[#ffe93d]">{Math.round(val * 100)}%</span>
                      </div>
                    );
                    return (
                      <>
                        <Slider label="MASTER VOLUME" val={st.masterVol} onChg={(v) => g?.updateSettings({ masterVol: v })} />
                        <Slider label="SFX VOLUME" val={st.sfxVol} onChg={(v) => g?.updateSettings({ sfxVol: v })} />
                        <Slider label="RADIO / MUSIC" val={st.musicVol} onChg={(v) => g?.updateSettings({ musicVol: v })} />
                        <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
                          <span className="text-xs font-bold text-[#7ff4ff]">CURRENT RADIO STATION: {h?.radio ?? "NEON WAVE 98.3"}</span>
                          <button
                            onClick={() => g?.cycleRadio()}
                            className="rounded border border-[#ffe93d] bg-[#ffe93d]/15 px-3 py-1.5 text-xs font-bold text-[#ffe93d] hover:bg-[#ffe93d] hover:text-black"
                          >
                            ♪ SWITCH STATION
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* CONTROLS & KEY MAPPING TAB */}
              {settingsTab === "controls" && (
                <div className="flex flex-col gap-3">
                  <PlatformSelector
                    mode={h?.controlMode ?? "auto"}
                    androidActive={isAndroid}
                    onChange={(m) => g?.setControlMode(m)}
                  />
                  {(() => {
                    const st = h?.settings ?? DEFAULT_SETTINGS;
                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-white/15 bg-black/45 px-4 py-2.5">
                          <div className="flex flex-1 items-center gap-3">
                            <span className="text-xs font-bold text-[#7ff4ff]">MOUSE / LOOK SENSITIVITY</span>
                            <input
                              type="range"
                              min={40}
                              max={200}
                              value={Math.round(st.mouseSens * 100)}
                              onChange={(e) => g?.updateSettings({ mouseSens: Number(e.target.value) / 100 })}
                              className="w-36 accent-[#2ff3ff]"
                            />
                            <span className="font-mono text-xs font-bold text-[#ffe93d]">{st.mouseSens.toFixed(1)}x</span>
                          </div>
                          <button
                            onClick={() => g?.updateSettings({ invertY: !st.invertY })}
                            className={`rounded border px-3 py-1 text-xs font-bold ${
                              st.invertY ? "border-[#ff3fa4] bg-[#ff3fa4] text-black" : "border-white/25 bg-black/50 text-white/80"
                            }`}
                          >
                            INVERT Y: {st.invertY ? "ON" : "OFF"}
                          </button>
                        </div>

                        <div className="grid max-h-[34vh] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                          {KEY_LABELS.map(([act, label]) => {
                            const waiting = rebindingKey === act;
                            return (
                              <div key={act} className="flex items-center justify-between rounded border border-white/15 bg-black/50 px-3 py-1.5 text-xs">
                                <span className="text-white/85">{label}</span>
                                <button
                                  onClick={() => setRebindingKey(waiting ? null : act)}
                                  className={`min-w-[92px] rounded border px-2 py-1 font-mono text-[11px] font-bold ${
                                    waiting
                                      ? "animate-pulse border-[#ffe93d] bg-[#ffe93d] text-black"
                                      : "border-[#2ff3ff]/70 bg-[#12062a] text-[#2ff3ff] hover:bg-[#2ff3ff] hover:text-black"
                                  }`}
                                >
                                  {waiting ? "PRESS KEY..." : prettyKey(st.keybinds[act])}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-end">
                          <button
                            onClick={() => {
                              setRebindingKey(null);
                              g?.resetKeybinds();
                            }}
                            className="rounded border border-[#ff3a4a]/80 bg-black/50 px-4 py-1.5 text-xs font-bold text-[#ff5a68] hover:bg-[#ff3a4a] hover:text-black"
                          >
                            RESET DEFAULT KEYS
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
