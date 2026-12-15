export const P = 80; // road pitch
export const ROAD_HALF = 10;
export const NR = 8; // number of roads in each direction
export const ROADS: number[] = Array.from({ length: NR }, (_, i) => (i - 3.5) * P);
export const SIDE = 12; // sidewalk center line offset from road center
export const XL: number[] = [];
export const ZL: number[] = [];
ROADS.forEach((r) => {
  XL.push(r - SIDE, r + SIDE);
  ZL.push(r - SIDE, r + SIDE);
});
export const CITY = 290;
export const SHORE_X = 430;
export const LAND_BOUNDS = { minX: -540, maxX: 430, minZ: -520, maxZ: 520 };
export const BOUNDS = { minX: -540, maxX: 680, minZ: -520, maxZ: 520 };
export const MAP = { x0: -480, z0: -480, w: 1020, h: 960 };

export type WeatherKind = "clear" | "rain" | "storm";

export interface OutfitDef {
  id: string;
  name: string;
  price: number;
  shirt: string;
  shirt2?: string;
  pants: string;
  hair: string;
  cap?: boolean;
}

export const OUTFITS: OutfitDef[] = [
  { id: "hawaiian", name: "Tommy Hawaiian", price: 0, shirt: "#28b8c8", shirt2: "#2094a4", pants: "#2b426a", hair: "#1c1816" },
  { id: "vercetti", name: "Mr. Vercetti Suit", price: 350, shirt: "#2f1b4a", shirt2: "#f4f4f8", pants: "#181822", hair: "#1c1816" },
  { id: "cop", name: "VCPD Uniform", price: 600, shirt: "#203b74", shirt2: "#16264d", pants: "#1a2234", hair: "#1c1816", cap: true },
  { id: "neon", name: "Vice Neon Jacket", price: 450, shirt: "#ff3fa4", shirt2: "#1a1826", pants: "#1e1e2b", hair: "#1c1816" },
  { id: "tropics", name: "Beach Tropics", price: 250, shirt: "#ffe93d", shirt2: "#ff6b4a", pants: "#f0e4c8", hair: "#1c1816" },
];

export interface GangTurf {
  id: string;
  name: string;
  gang: string;
  color: string;
  x: number;
  z: number;
  r: number;
}

export const GANG_TURFS: GangTurf[] = [
  { id: "sharks", name: "Downtown Plaza", gang: "Street Sharks", color: "#ff7a2b", x: -200, z: -120, r: 34 },
  { id: "cobras", name: "Coral Park", gang: "Coral Cobras", color: "#b57bff", x: 40, z: 200, r: 34 },
  { id: "vipers", name: "Little Havana", gang: "Havana Vipers", color: "#7dff6b", x: -200, z: 120, r: 34 },
];

export const AIRPORT = {
  x: -405,
  z: 20,
  runwayW: 28,
  runwayLen: 340,
  helipadX: -358,
  helipadZ: -155,
};

export interface GameStats {
  kills: number;
  carsStolen: number;
  missionsDone: number;
  stuntsDone: number;
  jobsDone: number;
  busted: number;
  wasted: number;
  maxWanted: number;
  playTimeSec: number;
}

export const DEFAULT_STATS: GameStats = {
  kills: 0,
  carsStolen: 0,
  missionsDone: 0,
  stuntsDone: 0,
  jobsDone: 0,
  busted: 0,
  wasted: 0,
  maxWanted: 0,
  playTimeSec: 0,
};

export type ActionKey =
  | "forward"
  | "backward"
  | "left"
  | "right"
  | "jump"
  | "sprint"
  | "vehicle"
  | "horn"
  | "radio"
  | "fireKey"
  | "jobKey"
  | "cheats"
  | "map";

export type KeyBindings = Record<ActionKey, string>;

export const DEFAULT_KEYBINDS: KeyBindings = {
  forward: "KeyW",
  backward: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  sprint: "ShiftLeft",
  vehicle: "KeyF",
  horn: "KeyH",
  radio: "KeyR",
  fireKey: "KeyJ",
  jobKey: "KeyG",
  cheats: "KeyT",
  map: "KeyM",
};

export interface GameSettings {
  resScale: number;
  resPreset: string;
  shadows: boolean;
  drawDistance: "low" | "medium" | "high";
  hudMode: "full" | "minimal";
  minimapShape: "square" | "round";
  masterVol: number;
  sfxVol: number;
  musicVol: number;
  mouseSens: number;
  invertY: boolean;
  keybinds: KeyBindings;
}

export const DEFAULT_SETTINGS: GameSettings = {
  resScale: 1,
  resPreset: "Native",
  shadows: true,
  drawDistance: "high",
  hudMode: "full",
  minimapShape: "square",
  masterVol: 0.85,
  sfxVol: 0.9,
  musicVol: 0.65,
  mouseSens: 1,
  invertY: false,
  keybinds: { ...DEFAULT_KEYBINDS },
};

export type WeaponId = "pistol" | "smg" | "ak47" | "sniper" | "rpg" | "katana" | "grenade";

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  short: string;
  damage: number;
  cd: number;
  range: number;
  spread: number;
  zoomFov: number;
  auto: boolean;
  startAmmo: number;
  pickupAmmo: number;
  price: number;
  ammoPrice: number;
  scoped?: boolean;
  explosive?: boolean;
  melee?: boolean;
  thrown?: boolean;
}

export const WEAPON_ORDER: WeaponId[] = ["pistol", "smg", "ak47", "sniper", "rpg", "katana", "grenade"];

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  pistol: { id: "pistol", slot: 1, name: "9mm Pistol", short: "PISTOL", damage: 36, cd: 0.24, range: 80, spread: 0.008, zoomFov: 44, auto: false, startAmmo: 150, pickupAmmo: 45, price: 0, ammoPrice: 30 },
  smg: { id: "smg", slot: 2, name: "MP5 SMG", short: "SMG", damage: 22, cd: 0.085, range: 70, spread: 0.028, zoomFov: 42, auto: true, startAmmo: 240, pickupAmmo: 90, price: 300, ammoPrice: 50 },
  ak47: { id: "ak47", slot: 3, name: "AK-47", short: "AK-47", damage: 35, cd: 0.115, range: 105, spread: 0.015, zoomFov: 36, auto: true, startAmmo: 180, pickupAmmo: 60, price: 600, ammoPrice: 75 },
  sniper: { id: "sniper", slot: 4, name: "Sniper Rifle", short: "SNIPER", damage: 140, cd: 0.9, range: 260, spread: 0.0004, zoomFov: 16, auto: false, startAmmo: 25, pickupAmmo: 10, price: 950, ammoPrice: 120, scoped: true },
  rpg: { id: "rpg", slot: 5, name: "RPG-7", short: "RPG", damage: 160, cd: 1.2, range: 170, spread: 0.003, zoomFov: 40, auto: false, startAmmo: 8, pickupAmmo: 4, price: 1400, ammoPrice: 200, explosive: true },
  katana: { id: "katana", slot: 6, name: "Katana", short: "KATANA", damage: 85, cd: 0.42, range: 2.8, spread: 0, zoomFov: 52, auto: false, startAmmo: 1, pickupAmmo: 1, price: 250, ammoPrice: 0, melee: true },
  grenade: { id: "grenade", slot: 7, name: "Grenades", short: "GRENADE", damage: 150, cd: 0.65, range: 35, spread: 0, zoomFov: 48, auto: false, startAmmo: 6, pickupAmmo: 4, price: 400, ammoPrice: 150, thrown: true },
};

export type MissionKind = "courier" | "checkpoints" | "hit" | "steal";

export interface MissionPad {
  kind: MissionKind;
  letter: string;
  title: string;
  color: string;
  x: number;
  z: number;
}

export const MISSION_PADS: MissionPad[] = [
  { kind: "courier", letter: "C", title: "Courier Run", color: "#ff3fa4", x: 252, z: -26 },
  { kind: "checkpoints", letter: "R", title: "Vice Street Race", color: "#2ff3ff", x: 188, z: 120 },
  { kind: "hit", letter: "V", title: "Vercetti Hit Contract", color: "#ff3a4a", x: 28, z: -120 },
  { kind: "steal", letter: "S", title: "Sunshine Autos Import", color: "#ffe93d", x: -132, z: 40 },
];

export interface PropertyDef {
  id: string;
  name: string;
  price: number;
  x: number;
  z: number;
}

export const PROPERTIES: PropertyDef[] = [
  { id: "hotel", name: "Ocean View Hotel", price: 1500, x: 252, z: 68 },
  { id: "mansion", name: "Vercetti Mansion", price: 4000, x: -12, z: 188 },
];

export interface LandmarkSpot {
  id: string;
  name: string;
  x: number;
  z: number;
}

export const BARS: LandmarkSpot[] = [
  { id: "malibu", name: "Malibu Club", x: 160, z: -53 },
  { id: "sunsetbar", name: "Ocean Beach Bar", x: 240, z: 187 },
];

export const POLICE_STATION: LandmarkSpot = { id: "vcpd", name: "VCPD Police Station", x: 80, z: -133 };
export const HOSPITAL: LandmarkSpot = { id: "hospital", name: "Ocean Beach Hospital", x: 160, z: 107 };
export const WARDROBE: LandmarkSpot = { id: "wardrobe", name: "Vice Threads", x: 252, z: -107 };

export interface CheatInfo {
  code: string;
  num: string;
  desc: string;
}

export const CHEAT_LIST: CheatInfo[] = [
  { code: "ASPIRINE", num: "1111", desc: "Full Health + Repair Current Vehicle" },
  { code: "PRECIOUSPROTECTION", num: "2222", desc: "Full Body Armor (100)" },
  { code: "PROFESSIONALTOOLS", num: "3333", desc: "Unlock All Guns + Max Ammo" },
  { code: "HESOYAM", num: "4444", desc: "+$10,000 Cash + Full Health/Armor" },
  { code: "LEAVEMEALONE", num: "0000", desc: "Clear Police Wanted Level" },
  { code: "YOUWONTTAKEMEALIVE", num: "5555", desc: "+2 Police Wanted Stars" },
  { code: "PANZER", num: "9999", desc: "Spawn Rhino Tank" },
  { code: "BENZ", num: "1616", desc: "Spawn Mercedes-Benz GLS 580" },
  { code: "COMEFLYWITHME", num: "7777", desc: "Spawn Sparrow Helicopter" },
  { code: "OHDUDE", num: "1414", desc: "Spawn Armed Hunter Chopper" },
  { code: "FLYINGWAYS", num: "1515", desc: "Spawn Skimmer Seaplane" },
  { code: "ALOVELYDAY", num: "1212", desc: "Clear Sunny Weather" },
  { code: "CATSANDDOGS", num: "1313", desc: "Tropical Thunder Storm" },
  { code: "SPEEDFREAK", num: "8888", desc: "Install Nitro Boost on Current Ride" },
  { code: "BIGBANG", num: "6666", desc: "Explode Nearby Vehicles" },
];

export function shoreX(z: number) {
  return SHORE_X + Math.sin(z * 0.011) * 16 + Math.cos(z * 0.023) * 8;
}

export function isCanalWater(x: number, z: number) {
  if (x < -106 || x > -54 || Math.abs(z) > 290) return false;
  for (const r of ROADS) {
    if (Math.abs(z - r) <= 10.5) return false; // on bridge road
  }
  return true;
}

export function isWater(x: number, z: number) {
  return x > shoreX(z) + 0.5 || isCanalWater(x, z);
}

export function blockCenter(i: number) {
  return (i - 3) * P;
}

export function isBlockArea(x: number, z: number) {
  if (Math.abs(x) > CITY || Math.abs(z) > CITY) return false;
  const lx = (((x + 290) % P) + P) % P;
  const lz = (((z + 290) % P) + P) % P;
  return lx >= 20 && lz >= 20;
}

export function districtName(x: number, z: number) {
  if (x > shoreX(z) + 2 || isCanalWater(x, z)) return "Vice Ocean";
  if (x < -340 || Math.abs(z) > 345) return "Vice Mainland";
  if (x > 200) return "Ocean Beach";
  if (x < -110) return "Downtown";
  if (z < -120) return "Palm Heights";
  if (z > 130) return "Coral Park";
  return "Sunset Strip";
}

export function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapAngle(a: number) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
