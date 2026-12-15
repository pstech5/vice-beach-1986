import * as THREE from "three";
import { AIRPORT, BARS, BOUNDS, DEFAULT_KEYBINDS, DEFAULT_SETTINGS, DEFAULT_STATS, GANG_TURFS, GameSettings, GameStats, HOSPITAL, MAP, MISSION_PADS, MissionKind, NR, OUTFITS, P, POLICE_STATION, PROPERTIES, PropertyDef, ROADS, WARDROBE, WEAPONS, WEAPON_ORDER, WeaponId, WeatherKind, XL, ZL, clamp, districtName, isWater, pick, rnd, wrapAngle } from "./constants";
import { buildWorld, World, AABB, Circle } from "./world";
import { SPECS, VehSpec, VehMesh, buildVehicle, buildPed, makeRider, PedModel, PedLook } from "./models";
import { GameAudio, STATIONS } from "./audio";
import * as TX from "./textures";

export type ControlMode = "auto" | "pc" | "android";

export function detectAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return true;
  const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
  const touch = navigator.maxTouchPoints > 0;
  const mobileUa = /Mobile|Tablet|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  return !!(mobileUa || (coarse && touch && window.innerWidth <= 1024));
}

export interface GarageVehInfo {
  name: string;
  hp: number;
  maxHp: number;
  engineLv: number;
  armorLv: number;
  nitro: boolean;
  neonColor: string;
  spoilerMod: boolean;
  isCar: boolean;
  hasWing: boolean;
}

export interface HudState {
  money: number;
  health: number;
  armor: number;
  wanted: number;
  wantedFlash: boolean;
  clock: string;
  dayPhase: string;
  ammo: number;
  weapon: WeaponId;
  weaponName: string;
  ownedWeapons: Record<WeaponId, boolean>;
  ownedProps: Record<string, boolean>;
  ammoMap: Record<WeaponId, number>;
  zooming: boolean;
  scoped: boolean;
  sniperZoom: number;
  swimming: boolean;
  pointerLocked: boolean;
  controlMode: ControlMode;
  androidMode: boolean;
  isNearVehicle: boolean;
  touchAim: boolean;
  settings: GameSettings;
  weather: WeatherKind;
  outfitId: string;
  ownedOutfits: Record<string, boolean>;
  ownedTurfs: Record<string, boolean>;
  stats: GameStats;
  jobText: string;
  canStartJob: string;
  shopMode: "" | "garage" | "gunshop" | "cheat" | "map" | "property" | "wardrobe";
  pendingProp: PropertyDef | null;
  garageVeh: GarageVehInfo | null;
  nitroReady: boolean;
  waypoint: { x: number; z: number } | null;
  mapCanvas: HTMLCanvasElement;
  playerPos: { x: number; z: number; h: number };
  vehicleName: string;
  vehicleKind: string;
  vehicleHp: number;
  speed: number;
  district: string;
  radio: string;
  objective: string;
  message: string;
  banner: string;
  bannerKind: "" | "wasted" | "passed" | "info";
  bannerSub: string;
  hint: string;
  onFoot: boolean;
  started: boolean;
}

interface VehAI {
  ni: number;
  nj: number;
  dx: number;
  dz: number;
  ndx: number;
  ndz: number;
  direct: boolean;
  stuck: number;
  rev: number;
  ghost: number;
  cruise: number;
}

interface Veh {
  id: number;
  spec: VehSpec;
  m: VehMesh;
  x: number;
  y: number;
  z: number;
  h: number;
  vx: number;
  vy: number;
  vz: number;
  yawRate: number;
  turretYaw: number;
  rotorSpeed: number;
  stuntAirT: number;
  onRamp: boolean;
  hp: number;
  maxHp: number;
  engineLv: number;
  armorLv: number;
  nitro: boolean;
  neonColor: string;
  spoilerMod: boolean;
  driver: "none" | "player" | "npc" | "cop";
  wreck: boolean;
  wreckT: number;
  burn: number;
  thr: number;
  str: number;
  hand: boolean;
  vf: number;
  vl: number;
  steerVis: number;
  wheelRot: number;
  pitch: number;
  smokeT: number;
  ai: VehAI | null;
  isCop: boolean;
  officers: number;
  hitCd: number;
  remove: boolean;
  lean: number;
  doorOpen: number;
}

interface Rocket {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  scale?: number;
}

interface Grenade {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
}

interface VehAnim {
  mode: "enter" | "exit";
  veh: Veh;
  t: number;
  dur: number;
  sx: number;
  sz: number;
  sh: number;
  tx: number;
  tz: number;
  jacked?: boolean;
}

interface Ped {
  id: number;
  model: PedModel;
  x: number;
  z: number;
  h: number;
  state: "walk" | "flee" | "dead" | "idle" | "chase";
  isCop: boolean;
  hostile?: boolean;
  hp: number;
  a: number;
  b: number;
  ta: number;
  tb: number;
  da: number;
  db: number;
  phase: number;
  timer: number;
  fx: number;
  fz: number;
  vx: number;
  vz: number;
  fall: number;
  shootT: number;
  speed: number;
  gone: boolean;
}

interface Pickup {
  kind: "cash" | "heart" | "armor" | "ammo";
  x: number;
  z: number;
  value: number;
  sprite: THREE.Sprite;
  active: boolean;
  respawn: number;
  life: number;
}

interface Part {
  s: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  s0: number;
  s1: number;
  a0: number;
}

const PLAYER_LOOK: PedLook = { shirt: "#35c4c0", shirt2: "#ff6fb0", pants: "#e8e4d8", skin: "#e0a878", hair: "#4a3020", gun: true };
const SHIRTS = ["#ff6fb0", "#35c4c0", "#ffe27a", "#9fe8d2", "#ff8f5a", "#8fc7f0", "#c9a8f0", "#f4f4f4", "#7dff9b", "#ff4f6a"];
const PANTS = ["#e8e4d8", "#3a5a9a", "#2a2a38", "#c9b28a", "#8a5a9a", "#f4f4f4", "#4fc9c4"];
const SKINS = ["#e0a878", "#f1c7a0", "#b9784a", "#8a5634", "#6a3e24", "#f5d5b8"];
const HAIRS = ["#2a1a10", "#4a3020", "#d8b050", "#111111", "#a0522d", "#cfcfcf"];
const COP_LOOK: PedLook = { shirt: "#1f3a7a", pants: "#1a2a55", skin: "#e0a878", hair: "#222", cap: true, gun: true };

const SUN_OFFSET = new THREE.Vector3(110, 62, 40);
const isOnPier = (x: number, z: number) => x >= 420 && x <= 462 && Math.abs(z - 12) <= 3.7;
const inDeepWater = (x: number, z: number) => isWater(x, z) && !isOnPier(x, z);

function pickupTex(symbol: string, bg: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 10, 64, 64, 62);
  grd.addColorStop(0, bg);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  g.font = "bold 70px Impact, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 8;
  g.strokeStyle = "#000";
  g.strokeText(symbol, 64, 68);
  g.fillStyle = "#fff";
  g.fillText(symbol, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const nearestRoad = (v: number) => clamp(Math.round(v / P + 3.5), 0, NR - 1);

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private world: World;
  private audio = new GameAudio();
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private headLight: THREE.PointLight;
  private flashLight: THREE.PointLight;
  private policeHeli: { mesh: VehMesh; x: number; y: number; z: number; h: number; shootT: number; active: boolean } | null = null;
  private flashT = 0;
  private raf = 0;
  private last = 0;
  private t = 0;
  private paused = false;
  private started = false;
  private keys = new Set<string>();
  private pressed = new Set<string>();
  private mouseDown = false;
  private rmb = false;

  private vehicles: Veh[] = [];
  private peds: Ped[] = [];
  private pickups: Pickup[] = [];
  private fire: Part[] = [];
  private smoke: Part[] = [];
  private tracers: { line: THREE.Line; life: number }[] = [];
  private rockets: Rocket[] = [];
  private grenades: Grenade[] = [];
  private idc = 1;

  private player = {
    x: 265,
    y: 0,
    z: 4,
    h: Math.PI / 2,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    hp: 100,
    armor: 0,
    money: 1200,
    weapon: "pistol" as WeaponId,
    ownedWeapons: {
      pistol: true,
      smg: false,
      ak47: false,
      sniper: false,
      rpg: false,
      katana: false,
      grenade: false,
    } as Record<WeaponId, boolean>,
    ownedProps: {} as Record<string, boolean>,
    ammoMap: {
      pistol: WEAPONS.pistol.startAmmo,
      smg: 0,
      ak47: 0,
      sniper: 0,
      rpg: 0,
      katana: 1,
      grenade: 0,
    } as Record<WeaponId, number>,
    cd: 0,
    inVeh: null as Veh | null,
    vehAnim: null as VehAnim | null,
    model: buildPed(PLAYER_LOOK),
    phase: 0,
    lastStepIdx: 0,
    dead: false,
    deadT: 0,
    aiming: 0,
    fall: 0,
    stairs: 0,
    swimming: false,
    splashT: 0,
  };
  private crimePts = 0;
  private wanted = 0;
  private copTimer = 0;
  private lastCopSeen = 0;
  private roadblockT = 0;
  private inSpray = false;
  private inGunShop = false;
  private inMissionPad = false;
  private inPropPad = false;
  private barCd = 0;
  private inWardrobe = false;
  private pendingProp: PropertyDef | null = null;
  private shopMode: "" | "garage" | "gunshop" | "cheat" | "map" | "property" | "wardrobe" = "";
  private waypoint: { x: number; z: number } | null = null;
  private dayFactor = 0.85;
  private weather: WeatherKind = "clear";
  private weatherT = 85;
  private lightningT = 7;
  private rainMesh!: THREE.LineSegments;
  private rainPos!: Float32Array;
  private bustedT = 0;
  private outfitId = "hawaiian";
  private ownedOutfits: Record<string, boolean> = { hawaiian: true };
  private ownedTurfs: Record<string, boolean> = {};
  private turfIncomeT = 45;
  private activeTurfId = "";
  private turfEnemies: Ped[] = [];
  private stats: GameStats = { ...DEFAULT_STATS };
  private job = {
    active: false,
    kind: "" as "" | "taxi" | "vigilante" | "pizza",
    stage: 0,
    x: 0,
    z: 0,
    timer: 0,
    streak: 0,
    target: null as Ped | null,
  };
  private jobMarker!: THREE.Group;

  private camYaw = Math.PI / 2;
  private camPitch = 0.14;
  private camOffset = 0;
  private camDist = 6.2;
  private camZoom = 1;
  private zooming = false;
  private scoped = false;
  private sniperZoom = 4;
  private pointerLocked = false;
  private controlMode: ControlMode = "auto";
  private settings: GameSettings = { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFire = false;
  private touchAim = false;
  private touchSprint = false;
  private touchGas = false;
  private touchBrake = false;
  private touchHandbrake = false;
  private touchHeliUp = false;
  private touchHeliDown = false;
  private touchHorn = false;
  private touchCamT = 0;
  private shake = 0;
  private camPos = new THREE.Vector3();

  private clockMin = 17 * 60 + 40;
  private msg = "";
  private msgT = 0;
  private banner = "";
  private bannerKind: HudState["bannerKind"] = "";
  private bannerSub = "";
  private bannerT = 0;
  private hintT = 14;
  private radioIdx = 0;
  private district = "";
  private hudT = 0;
  private radarT = 0;
  private obj = {
    kind: "courier" as MissionKind,
    cycle: 0,
    x: 0,
    z: 0,
    active: false,
    wait: 0,
    timer: 0,
    cpIdx: 0,
    cps: [] as [number, number][],
    targets: [] as Ped[],
    targetVeh: null as Veh | null,
    stage: 0,
  };
  private objGroup = new THREE.Group();
  private objBeam!: THREE.Mesh;
  private objRing!: THREE.Mesh;
  private spawnT = 0;
  private pedSpawnT = 0;
  private flashStars = false;

  private tmpA: AABB[] = [];
  private tmpC: Circle[] = [];
  private pushRes = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  private rctx: CanvasRenderingContext2D;
  private disposed = false;
  private cleanup: (() => void)[] = [];

  constructor(container: HTMLElement, private radar: HTMLCanvasElement, private onHud: (s: HudState) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = "block";

    this.scene.fog = new THREE.Fog(0xffc0a8, 90, 560);
    this.camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, 0.5, 1400);
    this.hemi = new THREE.HemisphereLight(0xffd6ec, 0x7a5a9a, 1.25);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffc690, 2.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -75;
    sc.right = 75;
    sc.top = 75;
    sc.bottom = -75;
    sc.near = 1;
    sc.far = 400;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);
    this.headLight = new THREE.PointLight(0xfff4c8, 0, 48, 1.4);
    this.scene.add(this.headLight);
    this.flashLight = new THREE.PointLight(0xffa040, 0, 70, 1.5);
    this.scene.add(this.flashLight);

    this.world = buildWorld(this.scene);
    this.rctx = radar.getContext("2d")!;

    // player model
    this.player.model.root.rotation.order = "YXZ";
    this.scene.add(this.player.model.root);

    // Rain particle lines
    const rainN = 320;
    this.rainPos = new Float32Array(rainN * 6);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#b6e6ff", transparent: true, opacity: 0.55 }));
    this.rainMesh.visible = false;
    this.rainMesh.frustumCulled = false;
    this.scene.add(this.rainMesh);

    // Side job marker beacon
    this.jobMarker = new THREE.Group();
    const jmRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe93d", side: THREE.DoubleSide }));
    const jmBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 24, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe93d", transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    jmBeam.position.y = 12;
    this.jobMarker.add(jmRing, jmBeam);
    this.jobMarker.visible = false;
    this.scene.add(this.jobMarker);

    // particle pools
    const glow = TX.makeGlowTexture();
    for (let i = 0; i < 140; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff9a30", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      s.visible = false;
      this.scene.add(s);
      this.fire.push({ s, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, a0: 1 });
      const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#222", transparent: true, depthWrite: false }));
      s2.visible = false;
      this.scene.add(s2);
      this.smoke.push({ s: s2, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, a0: 1 });
    }
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#ffe9a0" }));
      line.visible = false;
      line.frustumCulled = false;
      this.scene.add(line);
      this.tracers.push({ line, life: 0 });
    }

    // objective marker
    this.objBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 90, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#ff3fa4", transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.objBeam.position.y = 45;
    this.objRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff3fa4", transparent: true, opacity: 0.8, depthWrite: false }));
    this.objRing.position.y = 0.15;
    this.objGroup.add(this.objBeam, this.objRing);
    this.objGroup.visible = false;
    this.scene.add(this.objGroup);

    this.populateStart();
    this.bindInput();
    const onResize = () => {
      const w = container.clientWidth,
        h = container.clientHeight;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    this.cleanup.push(() => window.removeEventListener("resize", onResize));
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  /* ------------------------------------------------------------------ */
  /* setup                                                               */
  /* ------------------------------------------------------------------ */

  private populateStart() {
    // showroom row at start (Mercedes-Benz GLS 580 right in front of player!)
    this.spawnVehicle("gls580", 272.2, 4, Math.PI, "#f4f4f8");
    this.spawnVehicle("infernus", 272.2, -10, Math.PI, "#ff3fa4");
    this.spawnVehicle("pcj", 272.5, 16, Math.PI, "#2ff3ff");
    this.spawnVehicle("cheetah", 272.2, -26, Math.PI, "#f4f4f4");
    this.spawnVehicle("freeway", 272.5, 28, Math.PI, "#8a2be2");
    this.spawnVehicle("taxi", 272.2, -44, Math.PI);
    // jet skis along the pier & ocean beach shoreline
    this.spawnVehicle("jetski", 442, 6.2, Math.PI / 2, "#ff3fa4");
    this.spawnVehicle("jetski", 452, 6.2, Math.PI / 2, "#2ff3ff");
    this.spawnVehicle("jetski", 446, 17.8, Math.PI / 2, "#ffe93d");
    this.spawnVehicle("jetski", 436, -32, 0, "#ff6b2b");
    this.spawnVehicle("jetski", 436, 68, Math.PI, "#f4f4f4");
    // drivable speedboats offshore
    this.spawnVehicle("boat", 472, -100, Math.PI / 2, "#f4f4f8");
    this.spawnVehicle("boat", 476, 18, 0, "#ff3fa4");
    this.spawnVehicle("boat", 480, 140, Math.PI, "#2ff3ff");
    // drivable Sparrow helicopter on Ocean Beach helipad
    this.spawnVehicle("heli", this.world.helipad.x, this.world.helipad.z, Math.PI / 2, "#2ff3ff");
    // parked VCPD cruisers outside Police Station
    this.spawnVehicle("police", POLICE_STATION.x - 10, POLICE_STATION.z + 8, Math.PI / 2);
    this.spawnVehicle("police", POLICE_STATION.x + 10, POLICE_STATION.z + 8, -Math.PI / 2);
    // Airport Hunter Chopper & Skimmer Seaplane
    this.spawnVehicle("hunter", AIRPORT.helipadX, AIRPORT.helipadZ, Math.PI / 2, "#3e4a34");
    this.spawnVehicle("skimmer", AIRPORT.x, AIRPORT.z - 80, 0, "#f4f4f8");
    // initial traffic & pedestrians (NO Tank spawned anywhere — Tank is Cheat-only!)
    for (let i = 0; i < 26; i++) this.spawnTraffic(true);
    for (let i = 0; i < 55; i++) this.spawnWalker(true);
    // pickups
    this.world.heartSpots.forEach(([x, z]) => this.addPickup("heart", x, z, 50, true));
    this.world.armorSpots.forEach(([x, z]) => this.addPickup("armor", x, z, 50, true));
    this.addPickup("armor", 262, 12, 50, true);
    this.addPickup("heart", 262, -10, 50, true);
    this.addPickup("ammo", 262, 22, 1, true);
    this.addPickup("ammo", 418, 12, 1, true);
    // Police helicopter mesh (hidden until 5-star wanted)
    const phm = buildVehicle(SPECS.heli, "#151a2e");
    phm.root.visible = false;
    this.scene.add(phm.root);
    this.policeHeli = { mesh: phm, x: 0, y: 36, z: 0, h: 0, shootT: 0, active: false };
    // Load saved progress if available; NO mission started by default!
    this.loadSave();
    try {
      const m = localStorage.getItem("vice_beach_ctrl_mode_v1");
      if (m === "auto" || m === "pc" || m === "android") this.controlMode = m;
    } catch {
      // ignore
    }
    try {
      const rawSet = localStorage.getItem("vice_beach_settings_v1");
      if (rawSet) {
        const parsed = JSON.parse(rawSet);
        this.settings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.keybinds || {}) },
        };
      }
    } catch {
      // ignore
    }
    this.applySettingsToEngine();
  }

  private applySettingsToEngine() {
    const s = this.settings;
    const baseDpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(baseDpr * s.resScale);
    const parent = this.renderer.domElement.parentElement;
    if (parent) {
      this.renderer.setSize(parent.clientWidth, parent.clientHeight);
    }
    this.renderer.shadowMap.enabled = s.shadows;
    this.sun.castShadow = s.shadows;
    const far = s.drawDistance === "low" ? 480 : s.drawDistance === "medium" ? 900 : 1400;
    const fogFar = s.drawDistance === "low" ? 320 : s.drawDistance === "medium" ? 560 : 860;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.far = fogFar;
    }
    this.audio.setVolumes(s.masterVol, s.sfxVol, s.musicVol);
  }

  updateSettings(patch: Partial<GameSettings>) {
    this.settings = {
      ...this.settings,
      ...patch,
      keybinds: patch.keybinds ? { ...this.settings.keybinds, ...patch.keybinds } : this.settings.keybinds,
    };
    try {
      localStorage.setItem("vice_beach_settings_v1", JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.applySettingsToEngine();
    this.emitHud();
  }

  equipOutfit(id: string, silent = false) {
    const out = OUTFITS.find((o) => o.id === id);
    if (!out || !this.ownedOutfits[id]) return;
    this.outfitId = id;
    const pl = this.player;
    const oldRoot = pl.model.root;
    this.scene.remove(oldRoot);
    pl.model = buildPed({
      shirt: out.shirt,
      shirt2: out.shirt2,
      pants: out.pants,
      skin: "#d89c78",
      hair: out.hair,
      cap: out.cap,
    });
    pl.model.root.rotation.order = "YXZ";
    pl.model.root.position.set(pl.x, pl.y, pl.z);
    pl.model.root.rotation.set(0, pl.h, 0);
    if (!pl.swimming && !pl.inVeh) pl.model.setWeapon(pl.weapon);
    else pl.model.root.visible = !pl.inVeh;
    this.scene.add(pl.model.root);
    if (!silent) {
      this.audio.pickup();
      this.say(`Equipped: ${out.name}`, 2.5);
      this.emitHud();
    }
  }

  buyOutfit(id: string) {
    const out = OUTFITS.find((o) => o.id === id);
    if (!out) return;
    if (this.ownedOutfits[id]) {
      this.equipOutfit(id);
      return;
    }
    if (this.player.money < out.price) {
      this.say(`Need $${out.price} for ${out.name}!`, 2.5);
      return;
    }
    this.player.money -= out.price;
    this.ownedOutfits[id] = true;
    this.equipOutfit(id);
    this.saveGame();
  }
  resetKeybinds() {
    this.updateSettings({ keybinds: { ...DEFAULT_KEYBINDS } });
    this.say("Key bindings reset to defaults.", 2.5);
  }

  cycleRadio() {
    this.radioIdx = this.radioIdx + 1 > STATIONS.length - 1 ? -1 : this.radioIdx + 1;
    this.audio.setStation(this.radioIdx);
    this.say(this.radioIdx >= 0 ? `♪ ${STATIONS[this.radioIdx].name}` : "Radio off", 2.5);
    this.emitHud();
  }

  openMapFromMenu() {
    this.paused = false;
    this.hudPausedCb?.(false);
    this.openShop("map");
  }

  startNewGame() {
    if (this.player.inVeh) this.exitVehicle(true);
    this.clearWanted();
    this.resetSave();
    this.player.hp = 100;
    this.player.dead = false;
    this.player.x = 265;
    this.player.y = 0;
    this.player.z = 4;
    this.player.h = Math.PI / 2;
    this.player.vx = this.player.vy = this.player.vz = 0;
    this.obj.active = false;
    this.objBeam.visible = false;
    this.objRing.visible = false;
    this.waypoint = null;
    this.camYaw = Math.PI / 2;
    this.camPitch = 0.12;
    this.paused = false;
    this.hudPausedCb?.(false);
    this.lockPointer();
    this.say("New Game Started! Explore Vice Beach & visit C, R, V, S for missions.", 5);
    this.emitHud();
  }

  get isAndroidControls(): boolean {
    return this.controlMode === "android" || (this.controlMode === "auto" && detectAndroid());
  }

  private clearTouchControls() {
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchFire = false;
    this.touchAim = false;
    this.touchSprint = false;
    this.touchGas = false;
    this.touchBrake = false;
    this.touchHandbrake = false;
    this.touchHeliUp = false;
    this.touchHeliDown = false;
    this.touchHorn = false;
  }

  setControlMode(mode: ControlMode) {
    this.controlMode = mode;
    try {
      localStorage.setItem("vice_beach_ctrl_mode_v1", mode);
    } catch {
      // ignore
    }
    this.clearTouchControls();
    if (this.isAndroidControls && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  setTouchMove(x: number, y: number) {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveY = clamp(y, -1, 1);
  }

  setTouchButton(btn: "fire" | "sprint" | "gas" | "brake" | "handbrake" | "heliUp" | "heliDown" | "horn", down: boolean) {
    if (btn === "fire") this.touchFire = down;
    else if (btn === "sprint") this.touchSprint = down;
    else if (btn === "gas") this.touchGas = down;
    else if (btn === "brake") this.touchBrake = down;
    else if (btn === "handbrake") this.touchHandbrake = down;
    else if (btn === "heliUp") this.touchHeliUp = down;
    else if (btn === "heliDown") this.touchHeliDown = down;
    else if (btn === "horn") this.touchHorn = down;
  }

  triggerTouchAction(act: "jump" | "vehicle" | "nextWeapon" | "prevWeapon" | "toggleAim" | "radio" | "pause" | "map" | "cheat" | "zoomIn" | "zoomOut") {
    if (act === "pause") {
      if (this.shopMode) this.closeShop();
      else if (this.started) {
        this.setPaused(!this.paused);
        this.hudPausedCb?.(this.paused);
      }
      return;
    }
    if (!this.started || this.paused) return;
    if (act === "map") {
      if (this.shopMode === "map") this.closeShop();
      else if (!this.shopMode) this.openShop("map");
      return;
    }
    if (act === "cheat") {
      if (this.shopMode === "cheat") this.closeShop();
      else if (!this.shopMode) this.openShop("cheat");
      return;
    }
    if (this.shopMode) return;
    if (act === "jump") {
      this.pressed.add(this.settings.keybinds.jump);
    } else if (act === "vehicle") {
      this.pressed.add(this.settings.keybinds.vehicle);
    } else if (act === "radio") {
      this.pressed.add(this.settings.keybinds.radio);
    } else if (act === "toggleAim") {
      if (!this.player.inVeh && !this.player.swimming) this.touchAim = !this.touchAim;
      else this.touchAim = false;
    } else if (act === "zoomIn") {
      if (this.scoped) this.sniperZoom = clamp(this.sniperZoom + 2, 2, 12);
      else this.camZoom = clamp(this.camZoom - 0.15, 0.6, 1.8);
    } else if (act === "zoomOut") {
      if (this.scoped) this.sniperZoom = clamp(this.sniperZoom - 2, 2, 12);
      else this.camZoom = clamp(this.camZoom + 0.15, 0.6, 1.8);
    } else if (act === "nextWeapon" || act === "prevWeapon") {
      if (this.player.inVeh) return;
      const owned = WEAPON_ORDER.filter((id) => this.player.ownedWeapons[id]);
      if (owned.length > 1) {
        const cur = owned.indexOf(this.player.weapon);
        const step = act === "nextWeapon" ? 1 : -1;
        const nextIdx = (cur + step + owned.length) % owned.length;
        this.selectWeapon(owned[nextIdx]);
      }
    }
  }

  panCamera(dx: number, dy: number) {
    if (!this.started || this.paused || this.shopMode) return;
    const baseSens = this.scoped ? 0.0024 / (this.sniperZoom * 0.45) : this.zooming ? 0.0032 : 0.0052;
    const sens = baseSens * this.settings.mouseSens;
    const ySign = this.settings.invertY ? -1 : 1;
    this.touchCamT = 2.0;
    if (this.player.inVeh) {
      this.camOffset = clamp(this.camOffset - dx * sens * 1.15, -3.2, 3.2);
      this.camPitch = clamp(this.camPitch + dy * ySign * sens * 0.8, -0.15, 0.55);
    } else {
      this.camYaw -= dx * sens;
      this.camPitch = clamp(this.camPitch + dy * ySign * sens, -0.58, 0.72);
    }
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem("vice_beach_save_v1");
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.money === "number") this.player.money = d.money;
      if (typeof d.armor === "number") this.player.armor = d.armor;
      if (d.ownedWeapons) Object.assign(this.player.ownedWeapons, d.ownedWeapons);
      if (d.ammoMap) Object.assign(this.player.ammoMap, d.ammoMap);
      if (d.ownedProps) Object.assign(this.player.ownedProps, d.ownedProps);
      if (d.ownedOutfits) Object.assign(this.ownedOutfits, d.ownedOutfits);
      if (typeof d.outfitId === "string" && OUTFITS.some((o) => o.id === d.outfitId)) this.equipOutfit(d.outfitId, true);
      if (d.ownedTurfs) Object.assign(this.ownedTurfs, d.ownedTurfs);
      if (d.stats) Object.assign(this.stats, d.stats);
    } catch {
      // ignore corrupted save
    }
  }

  saveGame() {
    try {
      localStorage.setItem(
        "vice_beach_save_v1",
        JSON.stringify({
          money: this.player.money,
          armor: this.player.armor,
          ownedWeapons: this.player.ownedWeapons,
          ammoMap: this.player.ammoMap,
          ownedProps: this.player.ownedProps,
          ownedOutfits: this.ownedOutfits,
          outfitId: this.outfitId,
          ownedTurfs: this.ownedTurfs,
          stats: this.stats,
        })
      );
      this.say("Game Saved!", 3);
    } catch {
      // ignore storage errors
    }
  }

  resetSave() {
    try {
      localStorage.removeItem("vice_beach_save_v1");
    } catch {
      // ignore
    }
    this.player.money = 1200;
    this.player.armor = 0;
    this.player.ownedProps = {};
    this.player.ownedWeapons = { pistol: true, smg: false, ak47: false, sniper: false, rpg: false, katana: false, grenade: false };
    this.player.ammoMap = { pistol: WEAPONS.pistol.startAmmo, smg: 0, ak47: 0, sniper: 0, rpg: 0, katana: 1, grenade: 0 };
    this.player.weapon = "pistol";
    this.ownedOutfits = { hawaiian: true };
    this.equipOutfit("hawaiian", true);
    this.ownedTurfs = {};
    this.stats = { ...DEFAULT_STATS };
    this.say("Save data reset!", 3);
    this.emitHud();
  }

  lockPointer() {
    if (this.isAndroidControls) return;
    const el = this.renderer.domElement;
    if (document.pointerLockElement !== el) {
      try {
        const res = el.requestPointerLock?.() as unknown as Promise<void> | undefined;
        res?.catch?.(() => {});
      } catch {
        // ignore pointer lock rejection
      }
    }
  }

  begin() {
    if (this.started) return;
    this.started = true;
    this.audio.init();
    this.audio.setStation(this.radioIdx);
    this.audio.setMusicDuck(0);
    this.player.x = 265;
    this.player.z = 4;
    this.camYaw = Math.PI / 2;
    this.camPitch = 0.12;
    this.hintT = 16;
    this.lockPointer();
    this.say("Welcome to Vice Beach! Visit Ammu-Nation (red) for guns, Mod Garage (yellow), & Jet Skis at the east pier.", 6);
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.audio.setEngine(false, 0, 0, false);
      this.mouseDown = false;
      this.rmb = false;
      this.zooming = false;
      this.scoped = false;
      this.clearTouchControls();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.cleanup.forEach((f) => f());
    this.audio.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private bindInput() {
    const kd = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.repeat) {
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
        return;
      }
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => {
      this.keys.clear();
      this.mouseDown = false;
      this.rmb = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", blur);
    const el = this.renderer.domElement;
    const md = (e: MouseEvent) => {
      if (this.isAndroidControls) return;
      if (this.started && !this.paused && document.pointerLockElement !== el) {
        this.lockPointer();
      }
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.rmb = true;
    };
    const mu = (e: MouseEvent) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.rmb = false;
    };
    const mm = (e: MouseEvent) => {
      if (this.isAndroidControls) return;
      if (this.started && !this.paused && (this.pointerLocked || this.rmb || (e.buttons & 4) !== 0)) {
        const baseSens = this.scoped ? 0.0022 / (this.sniperZoom * 0.45) : this.zooming ? 0.0028 : 0.0042;
        const sens = baseSens * this.settings.mouseSens;
        const ySign = this.settings.invertY ? -1 : 1;
        if (this.player.inVeh) {
          this.camOffset = clamp(this.camOffset - e.movementX * sens * 1.1, -3.2, 3.2);
          this.camPitch = clamp(this.camPitch + e.movementY * ySign * sens * 0.8, -0.15, 0.55);
        } else {
          this.camYaw -= e.movementX * sens;
          this.camPitch = clamp(this.camPitch + e.movementY * ySign * sens, -0.58, 0.72);
        }
      }
    };
    const wh = (e: WheelEvent) => {
      if (this.scoped) {
        this.sniperZoom = clamp(this.sniperZoom - Math.sign(e.deltaY) * 1.5, 2, 12);
      } else {
        this.camZoom = clamp(this.camZoom + Math.sign(e.deltaY) * 0.1, 0.6, 1.8);
      }
    };
    const plc = () => {
      const wasLocked = this.pointerLocked;
      this.pointerLocked = document.pointerLockElement === el;
      if (wasLocked && !this.pointerLocked && !this.isAndroidControls && this.started && !this.paused && !this.shopMode) {
        this.setPaused(true);
        this.hudPausedCb?.(true);
      }
    };
    const cm = (e: Event) => e.preventDefault();
    el.addEventListener("mousedown", md);
    window.addEventListener("mouseup", mu);
    window.addEventListener("mousemove", mm);
    el.addEventListener("wheel", wh, { passive: true });
    el.addEventListener("contextmenu", cm);
    document.addEventListener("pointerlockchange", plc);
    this.cleanup.push(() => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", blur);
      window.removeEventListener("mouseup", mu);
      window.removeEventListener("mousemove", mm);
      document.removeEventListener("pointerlockchange", plc);
    });
  }

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */

  private say(text: string, secs = 4) {
    this.msg = text;
    this.msgT = secs;
  }

  private showBanner(text: string, kind: HudState["bannerKind"], sub = "", secs = 3) {
    this.banner = text;
    this.bannerKind = kind;
    this.bannerSub = sub;
    this.bannerT = secs;
  }

  private pushOut(x: number, z: number, r: number) {
    const o = this.pushRes;
    o.x = x;
    o.z = z;
    o.hit = false;
    o.nx = 0;
    o.nz = 0;
    const grid = this.world.grid;
    grid.queryA(x, z, r + 1, this.tmpA);
    for (const b of this.tmpA) {
      const cx = clamp(o.x, b.x0, b.x1);
      const cz = clamp(o.z, b.z0, b.z1);
      const dx = o.x - cx,
        dz = o.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        let nx: number, nz: number, pen: number;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          nx = dx / d;
          nz = dz / d;
          pen = r - d;
        } else {
          const l = o.x - b.x0,
            rr = b.x1 - o.x,
            t = o.z - b.z0,
            bt = b.z1 - o.z;
          const m = Math.min(l, rr, t, bt);
          nx = m === l ? -1 : m === rr ? 1 : 0;
          nz = m === t ? -1 : m === bt ? 1 : 0;
          if (nx !== 0) nz = 0;
          pen = m + r;
        }
        o.x += nx * pen;
        o.z += nz * pen;
        o.nx = nx;
        o.nz = nz;
        o.hit = true;
      }
    }
    grid.queryC(x, z, r + 2, this.tmpC);
    for (const c of this.tmpC) {
      const dx = o.x - c.x,
        dz = o.z - c.z;
      const rr = r + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.001;
        const nx = dx / d,
          nz = dz / d;
        o.x += nx * (rr - d);
        o.z += nz * (rr - d);
        o.nx = nx;
        o.nz = nz;
        o.hit = true;
      }
    }
    return o;
  }

  private addCrime(pts: number) {
    this.crimePts += pts;
    const p = this.crimePts;
    const w = p >= 14 ? 5 : p >= 9 ? 4 : p >= 5 ? 3 : p >= 2 ? 2 : p >= 1 ? 1 : 0;
    if (w > this.wanted) {
      this.wanted = w;
      this.lastCopSeen = this.t;
      this.say(`Wanted level ${w}! Lose the cops or hit the Pay 'n' Spray.`, 4);
    }
  }

  private clearWanted() {
    this.wanted = 0;
    this.crimePts = 0;
    for (const v of this.vehicles)
      if (v.driver === "cop") {
        v.driver = "npc";
        if (v.ai) v.ai.direct = false;
        this.snapToGraph(v);
      }
    for (const p of this.peds)
      if (p.isCop && p.state === "chase") {
        p.state = "flee";
        p.timer = 4;
        p.fx = p.x - this.player.x;
        p.fz = p.z - this.player.z;
        const l = Math.hypot(p.fx, p.fz) || 1;
        p.fx /= l;
        p.fz /= l;
      }
  }

  private hurtPlayer(a: number) {
    if (this.player.dead) return;
    const pl = this.player;
    if (pl.armor > 0) {
      const ab = Math.min(pl.armor, a * 0.8);
      pl.armor -= ab;
      a -= ab;
    }
    pl.hp -= a;
    this.shake = Math.max(this.shake, 0.25);
    if (pl.hp <= 0) this.die();
  }

  private die() {
    const pl = this.player;
    pl.hp = 0;
    pl.dead = true;
    pl.deadT = 0;
    this.stats.wasted++;
    pl.vehAnim = null;
    this.zooming = false;
    this.scoped = false;
    if (pl.inVeh) this.exitVehicle(true);
    this.showBanner("WASTED", "wasted", "", 4);
    this.audio.stinger(false);
  }

  private respawn() {
    const pl = this.player;
    pl.hp = 100;
    pl.armor = 0;
    pl.dead = false;
    pl.money = Math.floor(pl.money * 0.9);
    pl.x = 265;
    pl.y = 0;
    pl.z = 4;
    pl.h = Math.PI / 2;
    pl.vx = pl.vy = pl.vz = 0;
    pl.grounded = true;
    pl.fall = 0;
    pl.swimming = false;
    pl.vehAnim = null;
    pl.model.body.position.y = 0;
    pl.model.body.rotation.x = 0;
    pl.model.setWeapon(pl.weapon);
    if (pl.ammoMap.pistol < 50) pl.ammoMap.pistol = 50;
    this.camYaw = Math.PI / 2;
    this.camPitch = 0.12;
    this.clearWanted();
    this.say("You were patched up at Ocean Beach Hospital. -10% cash.", 5);
  }

  /* ------------------------------------------------------------------ */
  /* vehicles                                                            */
  /* ------------------------------------------------------------------ */

  private spawnVehicle(key: string, x: number, z: number, h: number, color?: string, driver: Veh["driver"] = "none") {
    const spec = SPECS[key];
    const col = color ?? pick(spec.colors);
    const m = buildVehicle(spec, col);
    m.root.position.set(x, 0, z);
    m.root.rotation.y = h;
    this.scene.add(m.root);
    const v: Veh = {
      id: this.idc++,
      spec,
      m,
      x,
      y: 0,
      z,
      h,
      vx: 0,
      vy: 0,
      vz: 0,
      yawRate: 0,
      turretYaw: 0,
      rotorSpeed: 0,
      stuntAirT: 0,
      onRamp: false,
      hp: spec.hp,
      maxHp: spec.hp,
      engineLv: 0,
      armorLv: 0,
      nitro: false,
      neonColor: "",
      spoilerMod: false,
      driver,
      wreck: false,
      wreckT: 0,
      burn: 0,
      thr: 0,
      str: 0,
      hand: false,
      vf: 0,
      vl: 0,
      steerVis: 0,
      wheelRot: 0,
      pitch: 0,
      smokeT: 0,
      ai: null,
      isCop: !!spec.police,
      officers: 0,
      hitCd: 0,
      remove: false,
      lean: 0,
      doorOpen: 0,
    };
    if (driver === "npc" || driver === "cop") {
      v.ai = { ni: 0, nj: 0, dx: 0, dz: 1, ndx: 0, ndz: 1, direct: false, stuck: 0, rev: 0, ghost: 0, cruise: spec.maxSpeed * rnd(0.34, 0.5) };
      if (spec.kind === "bike") this.setRider(v, this.randomLook(false));
    }
    this.vehicles.push(v);
    return v;
  }

  private setRider(v: Veh, look: PedLook) {
    if (!v.m.rider) return;
    v.m.tilt.remove(v.m.rider.root);
    v.m.rider = makeRider(look);
    v.m.rider.root.traverse((o) => (o.castShadow = true));
    v.m.tilt.add(v.m.rider.root);
  }

  private randomLook(cop: boolean): PedLook {
    if (cop) return COP_LOOK;
    const hawaiian = Math.random() < 0.4;
    return {
      shirt: pick(SHIRTS),
      shirt2: hawaiian ? pick(SHIRTS) : undefined,
      pants: pick(PANTS),
      skin: pick(SKINS),
      hair: pick(HAIRS),
    };
  }

  private removeVehicle(v: Veh) {
    this.scene.remove(v.m.root);
    v.m.root.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.geometry.userData.shared) o.geometry.dispose();
    });
    v.remove = true;
  }

  private spawnTraffic(initial = false, cop = false) {
    const px = this.player.x,
      pz = this.player.z;
    for (let attempt = 0; attempt < 12; attempt++) {
      const ni = Math.floor(Math.random() * NR),
        nj = Math.floor(Math.random() * NR);
      const dirs: [number, number][] = [];
      for (const d of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as [number, number][])
        if (ni + d[0] >= 0 && ni + d[0] < NR && nj + d[1] >= 0 && nj + d[1] < NR) dirs.push(d);
      const [dx, dz] = pick(dirs);
      const t = rnd(16, 62);
      const rx = -dz,
        rz = dx;
      const x = ROADS[ni] + dx * t + rx * 5;
      const z = ROADS[nj] + dz * t + rz * 5;
      const dist = Math.hypot(x - px, z - pz);
      if (cop) {
        if (dist < 110 || dist > 240) continue;
      } else if (initial ? dist < 40 : dist < 100 || dist > 230) continue;
      if (x > 288) continue;
      let blocked = false;
      for (const o of this.vehicles) if (Math.hypot(o.x - x, o.z - z) < 9) blocked = true;
      if (blocked) continue;
      let key: string;
      if (cop) key = "police";
      else {
        const keys = Object.keys(SPECS).filter((k) => SPECS[k].traffic > 0);
        const total = keys.reduce((s, k) => s + SPECS[k].traffic, 0);
        let r = Math.random() * total;
        key = keys[0];
        for (const k of keys) {
          r -= SPECS[k].traffic;
          if (r <= 0) {
            key = k;
            break;
          }
        }
      }
      const v = this.spawnVehicle(key, x, z, Math.atan2(dx, dz), undefined, cop ? "cop" : "npc");
      const ai = v.ai!;
      ai.ni = ni + dx;
      ai.nj = nj + dz;
      ai.dx = dx;
      ai.dz = dz;
      [ai.ndx, ai.ndz] = this.chooseNext(v);
      if (cop) {
        ai.cruise = v.spec.maxSpeed * 0.75;
        v.isCop = true;
      }
      return v;
    }
    return null;
  }

  private chooseNext(v: Veh): [number, number] {
    const ai = v.ai!;
    const opts: [number, number, number][] = [];
    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const chase = v.driver === "cop";
    for (const [dx, dz] of dirs) {
      if (dx === -ai.dx && dz === -ai.dz) continue;
      const ni = ai.ni + dx,
        nj = ai.nj + dz;
      if (ni < 0 || ni >= NR || nj < 0 || nj >= NR) continue;
      let w = dx === ai.dx && dz === ai.dz ? 3 : 1.3;
      if (chase) {
        const d = Math.hypot(ROADS[ni] - this.player.x, ROADS[nj] - this.player.z);
        w = 1000 / (d + 20) ** 1.6 * 1e3;
      }
      opts.push([dx, dz, w]);
    }
    if (!opts.length) return [-ai.dx, -ai.dz];
    let total = 0;
    for (const o of opts) total += o[2];
    let r = Math.random() * total;
    for (const o of opts) {
      r -= o[2];
      if (r <= 0) return [o[0], o[1]];
    }
    return [opts[0][0], opts[0][1]];
  }

  private snapToGraph(v: Veh) {
    if (!v.ai) return;
    const ai = v.ai;
    const fx = Math.sin(v.h),
      fz = Math.cos(v.h);
    let dx = 0,
      dz = 0;
    if (Math.abs(fx) > Math.abs(fz)) dx = Math.sign(fx) || 1;
    else dz = Math.sign(fz) || 1;
    let ni = nearestRoad(v.x),
      nj = nearestRoad(v.z);
    if (dx !== 0) {
      if (dx > 0 && ROADS[ni] < v.x + 4) ni++;
      if (dx < 0 && ROADS[ni] > v.x - 4) ni--;
      if (ni < 0 || ni >= NR) {
        dx = -dx;
        ni = nearestRoad(v.x);
        if (dx > 0 && ROADS[ni] < v.x + 4) ni++;
        if (dx < 0 && ROADS[ni] > v.x - 4) ni--;
      }
    } else {
      if (dz > 0 && ROADS[nj] < v.z + 4) nj++;
      if (dz < 0 && ROADS[nj] > v.z - 4) nj--;
      if (nj < 0 || nj >= NR) {
        dz = -dz;
        nj = nearestRoad(v.z);
        if (dz > 0 && ROADS[nj] < v.z + 4) nj++;
        if (dz < 0 && ROADS[nj] > v.z - 4) nj--;
      }
    }
    ai.ni = clamp(ni, 0, NR - 1);
    ai.nj = clamp(nj, 0, NR - 1);
    ai.dx = dx;
    ai.dz = dz;
    [ai.ndx, ai.ndz] = this.chooseNext(v);
  }

  private aiControl(v: Veh, dt: number) {
    const ai = v.ai!;
    const pl = this.player;
    const spec = v.spec;
    let aimX: number, aimZ: number;
    let ts = ai.cruise;
    const cop = v.driver === "cop";
    const fx = Math.sin(v.h),
      fz = Math.cos(v.h);
    const speed = v.vf;
    const dPlayer = Math.hypot(pl.x - v.x, pl.z - v.z);

    if (cop) {
      ts = spec.maxSpeed * (0.6 + this.wanted * 0.07);
      if (!ai.direct && dPlayer < 42) ai.direct = true;
      if (ai.direct && dPlayer > 70) {
        ai.direct = false;
        this.snapToGraph(v);
      }
    }

    if (cop && ai.direct) {
      const tx = pl.inVeh ? pl.inVeh.vx : pl.vx;
      const tz = pl.inVeh ? pl.inVeh.vz : pl.vz;
      aimX = pl.x + tx * 0.5;
      aimZ = pl.z + tz * 0.5;
      ts = Math.min(spec.maxSpeed * 0.9, 6 + dPlayer * 1.1);
      if (!pl.inVeh && dPlayer < 9) {
        ts = 0;
        if (v.officers === 0 && Math.abs(speed) < 3) {
          v.officers = 2;
          for (let i = 0; i < 2; i++) {
            const side = i === 0 ? 1 : -1;
            const rx = -Math.cos(v.h),
              rz = Math.sin(v.h);
            this.spawnCopPed(v.x + rx * side * 2.2, v.z + rz * side * 2.2);
          }
          v.driver = "none";
          v.ai = null;
          return;
        }
      }
    } else {
      // lane following
      const rx = -ai.dz,
        rz = ai.dx;
      const p0x = ROADS[ai.ni] + rx * 5,
        p0z = ROADS[ai.nj] + rz * 5;
      const s = (v.x - p0x) * ai.dx + (v.z - p0z) * ai.dz;
      const turning = ai.ndx !== ai.dx || ai.ndz !== ai.dz;
      if (cop && s > -45) [ai.ndx, ai.ndz] = this.chooseNext(v);
      if (s > -7) {
        ai.dx = ai.ndx;
        ai.dz = ai.ndz;
        ai.ni += ai.dx;
        ai.nj += ai.dz;
        [ai.ndx, ai.ndz] = this.chooseNext(v);
      }
      const rx2 = -ai.dz,
        rz2 = ai.dx;
      const q0x = ROADS[ai.ni] + rx2 * 5,
        q0z = ROADS[ai.nj] + rz2 * 5;
      const s2 = (v.x - q0x) * ai.dx + (v.z - q0z) * ai.dz;
      const look = 9 + Math.abs(speed) * 0.35;
      aimX = q0x + ai.dx * (s2 + look);
      aimZ = q0z + ai.dz * (s2 + look);
      if (turning && s > -28) ts = Math.min(ts, cop ? 14 : 8);
      if (!cop && !this.world.signalNSGreen && Math.abs(ai.dz) > 0 && s > -22 && s < -6) {
        ts = 0; // Respect red traffic signal at intersections
      }
      if (!cop && this.world.signalNSGreen && Math.abs(ai.dx) > 0 && s > -22 && s < -6) {
        ts = 0;
      }
    }

    // steering
    const want = Math.atan2(aimX - v.x, aimZ - v.z);
    const diff = wrapAngle(want - v.h);
    let str = clamp(diff * 2.0, -1, 1);
    if (Math.abs(diff) > 0.9) ts = Math.min(ts, 7);

    // obstacle avoidance
    if (ai.ghost > 0) ai.ghost -= dt;
    let blocked = false;
    if (ai.ghost <= 0) {
      const look = 7 + Math.max(0, speed) * 0.9;
      for (const o of this.vehicles) {
        if (o === v || o.remove) continue;
        const dx = o.x - v.x,
          dz = o.z - v.z;
        if (dx * dx + dz * dz > 40 * 40) continue;
        const f = dx * fx + dz * fz;
        if (f < 0 || f > look) continue;
        const l = Math.abs(dx * -fz + dz * fx);
        if (l < spec.W / 2 + o.spec.W / 2 + 0.7) {
          ts = Math.min(ts, Math.max(0, (f - spec.L / 2 - o.spec.L / 2 - 1.5) * 1.3));
          blocked = true;
        }
      }
      if (!(cop && ai.direct)) {
        const pxs = pl.inVeh ? [] : [pl];
        for (const o of pxs) {
          const dx = o.x - v.x,
            dz = o.z - v.z;
          const f = dx * fx + dz * fz;
          if (f > 0 && f < look + 3 && Math.abs(dx * -fz + dz * fx) < 1.8) {
            ts = Math.min(ts, Math.max(0, (f - 4) * 1.3));
            blocked = true;
          }
        }
      }
      if (!cop) {
        for (const p of this.peds) {
          if (p.state === "dead") continue;
          const dx = p.x - v.x,
            dz = p.z - v.z;
          if (dx * dx + dz * dz > 400) continue;
          const f = dx * fx + dz * fz;
          if (f > 0 && f < 6 + Math.max(0, speed) * 0.6 && Math.abs(dx * -fz + dz * fx) < 1.7) {
            ts = Math.min(ts, Math.max(0, (f - 3.5) * 1.2));
            blocked = true;
          }
        }
      }
    }
    if (Math.abs(speed) < 0.6 && ts > 3) {
      ai.stuck += dt;
      if (blocked && ai.stuck > 3.5) ai.ghost = 2.5;
      if (!blocked && ai.stuck > 1.6 && ai.rev <= 0) {
        ai.rev = 1.3;
        ai.stuck = 0;
      }
      if (ai.stuck > 12 && !cop) v.remove = true;
    } else ai.stuck = Math.max(0, ai.stuck - dt * 2);

    if (ai.rev > 0) {
      ai.rev -= dt;
      v.thr = -1;
      v.str = -str;
      v.hand = false;
      return;
    }
    v.str = str;
    v.hand = false;
    const err = ts - speed;
    v.thr = ts < 0.3 && speed > 0.5 ? -1 : clamp(err * 0.45, -1, 1);
  }

  private driveVehicle(v: Veh, dt: number) {
    const spec = v.spec;
    const fx = Math.sin(v.h),
      fz = Math.cos(v.h);
    const rx = -fz,
      rz = fx;
    let vf = v.vx * fx + v.vz * fz;
    let vl = v.vx * rx + v.vz * rz;
    let thr = v.thr;
    const occupied = v.driver !== "none";
    if (!occupied || (v.burn > 0 && v.driver === "none")) thr = 0;
    const kb = this.settings.keybinds;
    const boost = v.driver === "player" && v.nitro && (this.keys.has(kb.sprint) || this.keys.has("ShiftRight") || this.touchSprint) && thr > 0;
    const engSpeedMul = 1 + v.engineLv * 0.15;
    const engAccelMul = 1 + v.engineLv * 0.22;

    if (spec.kind === "heli") {
      // Helicopter flight physics
      const k = this.keys;
      const targetRotor = v.driver === "player" ? 1 : v.y > 0.3 ? 0.8 : 0;
      v.rotorSpeed += (targetRotor - v.rotorSpeed) * Math.min(1, dt * 2.5);
      if (v.driver === "player" && this.started && !this.paused && !this.player.dead) {
        const up = k.has(kb.jump) || this.touchHeliUp ? 1 : 0;
        const dn = k.has(kb.sprint) || k.has("ShiftRight") || this.touchHeliDown ? 1 : 0;
        if (up) v.vy += 20 * dt;
        else if (dn) v.vy -= 18 * dt;
        else if (v.y > 0.2) v.vy *= Math.exp(-3.0 * dt);
      } else {
        v.vy -= 12 * dt;
      }
      v.vy = clamp(v.vy, -18, 18);
      v.y += v.vy * dt;
      if (v.y <= 0) {
        v.y = 0;
        v.vy = 0;
      } else if (v.y > 95) {
        v.y = 95;
        v.vy = Math.min(0, v.vy);
      }
      const airborne = v.y > 0.35;
      if (airborne) {
        vf += thr * spec.accel * engAccelMul * dt;
        vf *= Math.exp(-0.65 * dt);
        vl *= Math.exp(-1.5 * dt);
        v.yawRate += (v.str * 1.65 - v.yawRate) * Math.min(1, dt * 6);
        v.h += v.yawRate * dt;
      } else {
        vf *= Math.exp(-4 * dt);
        vl *= Math.exp(-4 * dt);
        v.yawRate *= Math.exp(-5 * dt);
      }
      const nfx = Math.sin(v.h),
        nfz = Math.cos(v.h);
      const nrx = -nfz,
        nrz = nfx;
      v.vx = nfx * vf + nrx * vl;
      v.vz = nfz * vf + nrz * vl;
      v.x += v.vx * dt;
      v.z += v.vz * dt;
      v.vf = vf;
      v.vl = vl;
      v.pitch += (clamp(-thr * 0.22, -0.25, 0.25) - v.pitch) * Math.min(1, dt * 5);
      return;
    }

    if (spec.kind === "plane") {
      // Skimmer Seaplane flight physics (takes off on runway or water)
      const k = this.keys;
      v.rotorSpeed += ((v.driver === "player" ? 1 : 0) - v.rotorSpeed) * Math.min(1, dt * 3);
      if (thr > 0) vf += spec.accel * engAccelMul * thr * dt;
      else if (thr < 0) vf -= 18 * dt;
      else vf *= Math.exp(-0.4 * dt);
      vf = clamp(vf, -6, spec.maxSpeed * engSpeedMul);
      vl *= Math.exp(-3.2 * dt);
      if (v.driver === "player" && this.started && !this.paused && !this.player.dead) {
        const climb = k.has(kb.jump) || this.touchHeliUp ? 1 : 0;
        const dive = k.has(kb.sprint) || k.has("ShiftRight") || this.touchHeliDown ? 1 : 0;
        if (vf > 18 && climb) v.vy += 18 * dt;
        else if (v.y > 0.2 && dive) v.vy -= 18 * dt;
        else if (v.y > 0.2) v.vy += (vf > 22 ? 0 : -8) * dt;
        else v.vy = 0;
      } else if (v.y > 0) {
        v.vy -= 9 * dt;
      }
      v.vy = clamp(v.vy, -18, 18);
      v.y += v.vy * dt;
      if (v.y <= 0) {
        v.y = 0;
        v.vy = 0;
      } else if (v.y > 105) {
        v.y = 105;
        v.vy = Math.min(0, v.vy);
      }
      v.yawRate += (v.str * (v.y > 0.4 ? 1.25 : 0.85) - v.yawRate) * Math.min(1, dt * 5);
      v.h += v.yawRate * dt;
      const nfx = Math.sin(v.h),
        nfz = Math.cos(v.h);
      const nrx = -nfz,
        nrz = nfx;
      v.vx = nfx * vf + nrx * vl;
      v.vz = nfz * vf + nrz * vl;
      v.x += v.vx * dt;
      v.z += v.vz * dt;
      v.vf = vf;
      v.vl = vl;
      v.pitch += (clamp(-v.vy * 0.025, -0.3, 0.3) - v.pitch) * Math.min(1, dt * 5);
      return;
    }

    const watercraft = spec.kind === "jetski" || spec.kind === "boat";
    const max = (watercraft && !isWater(v.x, v.z) ? 7 : spec.maxSpeed * engSpeedMul) * (boost ? 1.32 : 1);
    const accel = spec.accel * engAccelMul * (boost ? 1.45 : 1);

    if (thr > 0) {
      if (vf < -1) vf += 30 * dt;
      else vf += accel * thr * Math.max(0, 1 - vf / max) * dt;
    } else if (thr < 0) {
      if (vf > 0.8) vf -= (spec.kind === "bike" ? 24 : 28) * dt;
      else vf += accel * 0.6 * thr * Math.max(0, 1 + vf / (max * 0.3)) * dt;
    } else {
      vf *= Math.exp((occupied ? -0.35 : -2.2) * dt);
    }
    if (boost && Math.random() < dt * 40) {
      const ex = -Math.sin(v.h) * (spec.L / 2 + 0.1);
      const ez = -Math.cos(v.h) * (spec.L / 2 + 0.1);
      this.emit(this.fire, v.x + ex + rnd(-0.2, 0.2), v.y + 0.38, v.z + ez + rnd(-0.2, 0.2), -v.vx * 0.2, rnd(0.2, 1), -v.vz * 0.2, 0.18, 0.55, 0.1, 0.95, Math.random() < 0.6 ? "#2ff3ff" : "#ff9a30");
    }
    if (watercraft && !isWater(v.x, v.z)) {
      vf *= Math.exp(-3.5 * dt);
    }
    vf *= Math.exp(-0.012 * Math.abs(vf) * dt * 0.5);
    if (v.hand) {
      const dec = (spec.kind === "bike" ? 20 : 24) * dt;
      vf = Math.abs(vf) < dec ? 0 : vf - Math.sign(vf) * dec;
    }
    const grip = v.hand ? 1.6 : spec.grip;
    vl *= Math.exp(-grip * dt);

    const ratio = Math.min(1, Math.abs(vf) / Math.max(1, max));
    if (spec.kind === "bike") {
      // Realistic motorcycle counter-steering, progressive lean inertia & wheelie/stoppie pitch
      const targetLean = v.str * clamp(Math.abs(vf) / 14, 0, 1) * 0.64;
      v.lean += (targetLean - v.lean) * Math.min(1, dt * 5.2);
      const steerAngle = v.str * spec.steer * (1 - Math.min(0.82, ratio * 0.92));
      v.steerVis += (steerAngle - v.steerVis) * Math.min(1, dt * 8);
      const speedFactor = Math.min(1, Math.abs(vf) / 2.5);
      const leanYaw = v.lean * 2.15 * Math.sign(vf || 1) * speedFactor;
      const geoYaw = (vf / spec.wheelbase) * Math.tan(steerAngle) * 0.72 * speedFactor;
      const yaw = leanYaw * 0.55 + geoYaw * 0.45;
      v.yawRate += (yaw - v.yawRate) * Math.min(1, dt * 9);
      v.h += v.yawRate * dt;
      const wheelie = thr > 0 && vf > 2 && vf < 18 && v.y <= 0.05 ? -0.14 * thr * (1 - vf / 18) : 0;
      const dive = thr < 0 && vf > 3 ? 0.1 : 0;
      v.pitch += (wheelie + dive - v.pitch) * Math.min(1, dt * 6);
    } else if (spec.kind === "tank") {
      // Tank tracks turn in place too
      const steerAngle = v.str * spec.steer;
      v.steerVis += (steerAngle - v.steerVis) * Math.min(1, dt * 8);
      const yaw = v.str * 1.15;
      v.yawRate += (yaw - v.yawRate) * Math.min(1, dt * 8);
      v.h += v.yawRate * dt;
      v.turretYaw = wrapAngle(this.camYaw - v.h);
      v.pitch += ((-thr * 0.015) - v.pitch) * Math.min(1, dt * 6);
    } else {
      const steerAngle = v.str * spec.steer * (1 - Math.min(0.7, ratio * 0.9));
      v.steerVis += (steerAngle - v.steerVis) * Math.min(1, dt * 10);
      const speedFactor = Math.min(1, Math.abs(vf) / 3);
      let yaw = (vf / spec.wheelbase) * Math.tan(steerAngle) * (watercraft ? 1.15 : 1);
      if (v.hand && Math.abs(vf) > 6) yaw *= 1.45;
      yaw *= speedFactor > 0 ? 1 : 0;
      v.yawRate += (yaw - v.yawRate) * Math.min(1, dt * 12);
      v.h += v.yawRate * dt;
      v.pitch += ((-thr * 0.02 * (vf > 0 ? 1 : 0.4) + (v.thr < 0 && vf > 2 ? 0.025 : 0)) - v.pitch) * Math.min(1, dt * 5);
    }

    const nfx = Math.sin(v.h),
      nfz = Math.cos(v.h);
    const nrx = -nfz,
      nrz = nfx;
    v.vx = nfx * vf + nrx * vl;
    v.vz = nfz * vf + nrz * vl;
    v.x += v.vx * dt;
    v.z += v.vz * dt;
    v.vf = vf;
    v.vl = vl;
    v.wheelRot += (vf / 0.37) * dt;

    // Stunt ramp & airborne jump physics
    if (!watercraft) {
      const rm = this.world.rampHeight(v.x, v.z);
      if (rm && v.y <= rm.y + 0.5) {
        v.y = rm.y;
        const alongSp = v.vx * rm.dirX + v.vz * rm.dirZ;
        v.vy = Math.max(0, alongSp * rm.slope);
        v.onRamp = true;
        v.stuntAirT = 0;
        v.pitch = -Math.atan(rm.slope) * 0.7;
      } else {
        if (v.onRamp && v.vy > 2) {
          v.onRamp = false;
        }
        if (v.y > 0 || v.vy > 0) {
          v.vy -= 22 * dt;
          v.y += v.vy * dt;
          v.stuntAirT += dt;
          if (v.y <= 0) {
            v.y = 0;
            v.vy = 0;
            if (v.stuntAirT > 0.72 && v.driver === "player") {
              const bonus = Math.min(750, Math.round(v.stuntAirT * 260));
              this.player.money += bonus;
              this.stats.stuntsDone++;
              this.showBanner("STUNT JUMP!", "passed", `+$${bonus}`, 2.5);
              this.audio.pickup();
            }
            v.stuntAirT = 0;
            v.onRamp = false;
          }
        }
      }
    }

    if (watercraft && isWater(v.x, v.z) && Math.abs(vf) > 4 && Math.random() < dt * (spec.kind === "boat" ? 36 : 28)) {
      const rx = -Math.sin(v.h) * (spec.L * 0.48);
      const rz = -Math.cos(v.h) * (spec.L * 0.48);
      this.emit(this.smoke, v.x + rx + rnd(-0.35, 0.35), -0.1, v.z + rz + rnd(-0.35, 0.35), -v.vx * 0.12 + rnd(-1, 1), rnd(0.8, 2.0), -v.vz * 0.12 + rnd(-1, 1), 0.65, 0.6, 2.2, 0.55, "#e6fbff");
    }
  }

  private circleOffsets(v: Veh): number[] {
    if (v.spec.kind === "bike") return [0.65, -0.65];
    const e = v.spec.L / 2 - v.spec.W / 2;
    return [e, 0, -e];
  }

  private collideStatic(v: Veh) {
    const r = v.spec.kind === "bike" ? 0.42 : v.spec.W / 2 + 0.03;
    const fx = Math.sin(v.h),
      fz = Math.cos(v.h);
    const rx = -fz,
      rz = fx;
    const colY = v.y + 1.2;
    for (const o of this.circleOffsets(v)) {
      const cx = v.x + fx * o,
        cz = v.z + fz * o;
      // Use height-aware point check if airborne/heli; otherwise full pushOut on ground
      if (v.y > 1.5 && !this.world.grid.pointSolid(cx, cz, r, colY)) continue;
      const res = this.pushOut(cx, cz, r);
      if (res.hit) {
        v.x += res.x - cx;
        v.z += res.z - cz;
        const vn = v.vx * res.nx + v.vz * res.nz;
        if (vn < 0) {
          const impact = -vn;
          v.vx -= (1 + 0.2) * vn * res.nx;
          v.vz -= (1 + 0.2) * vn * res.nz;
          v.vx *= 0.985;
          v.vz *= 0.985;
          v.h -= o * (res.nx * rx + res.nz * rz) * impact * 0.012;
          if (impact > 3 && v.spec.kind !== "tank") this.impactEffect(v, impact, cx, cz);
        }
      }
    }
    // world bounds
    const waterSafe = v.spec.kind === "jetski" || v.spec.kind === "boat" || v.spec.kind === "heli";
    if (!waterSafe && v.x > 434 && !isOnPier(v.x, v.z)) {
      // land vehicle drove into deep ocean
      v.vx *= 0.85;
      v.vz *= 0.85;
      if (!v.wreck) {
        v.wreck = true;
        v.hp = 0;
        if (v.driver === "player") {
          this.exitVehicle(true);
          this.audio.splash(0.6);
          this.say("Your vehicle sank in Vice Ocean!", 3.5);
        } else {
          v.driver = "none";
          v.ai = null;
        }
      }
    }
    if (v.x < BOUNDS.minX || v.x > BOUNDS.maxX) {
      v.x = clamp(v.x, BOUNDS.minX, BOUNDS.maxX);
      v.vx *= -0.3;
    }
    if (v.z < BOUNDS.minZ || v.z > BOUNDS.maxZ) {
      v.z = clamp(v.z, BOUNDS.minZ, BOUNDS.maxZ);
      v.vz *= -0.3;
    }
  }

  private impactEffect(v: Veh, impact: number, x: number, z: number) {
    const dmg = (impact - 3) * 2.2;
    this.damageVeh(v, dmg);
    this.audio.crash(impact);
    if (v.driver === "player") {
      this.shake = Math.max(this.shake, Math.min(0.9, impact * 0.05));
      if (v.spec.kind === "bike" && impact > 8) {
        this.hurtPlayer(impact * 1.2);
        this.exitVehicle(true);
      }
    }
    if (impact > 5) for (let i = 0; i < 4; i++) this.emit(this.fire, x, 0.8, z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), 0.3, 0.5, 0.1, 1, "#ffd070");
  }

  private damageVeh(v: Veh, amt: number) {
    if (v.wreck || v.hp <= 0) return;
    v.hp -= amt;
    if (v.hp <= 0) this.startBurn(v);
  }

  private startBurn(v: Veh) {
    v.hp = 0;
    v.burn = 3 + Math.random() * 1.2;
    if (v.driver === "npc" || v.driver === "cop") {
      // driver bails out
      const rx = -Math.cos(v.h),
        rz = Math.sin(v.h);
      const p = this.spawnPed(v.x + rx * 2, v.z + rz * 2, v.driver === "cop");
      p.state = "flee";
      p.timer = 8;
      p.fx = rx;
      p.fz = rz;
      if (v.driver === "cop") {
        p.state = "chase";
      }
      v.driver = "none";
      v.ai = null;
    }
  }

  private explode(v: Veh) {
    v.wreck = true;
    v.burn = 0;
    v.hp = 0;
    if (v.driver === "player") {
      this.exitVehicle(true);
      this.hurtPlayer(55);
    }
    v.driver = "none";
    v.ai = null;
    v.m.paint.forEach((m) => m.color.set("#151515"));
    v.m.head.color.set("#222");
    v.m.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const mat = o.material as THREE.MeshLambertMaterial;
        if (mat && mat.color && o.parent) {
          // darken everything slightly
          if (!(mat instanceof THREE.MeshBasicMaterial) && mat.color.getHex() > 0x333333) {
            o.material = new THREE.MeshLambertMaterial({ color: "#222226" });
          }
        }
      }
    });
    if (v.m.siren) {
      v.m.siren.a.color.set("#222");
      v.m.siren.b.color.set("#222");
    }
    v.vx += rnd(-2, 2);
    v.vz += rnd(-2, 2);
    this.boom(v.x, v.z, 1);
    this.addCrime(v.isCop ? 3 : 1);
    // area damage
    for (const o of this.vehicles) {
      if (o === v || o.wreck) continue;
      const d = Math.hypot(o.x - v.x, o.z - v.z);
      if (d < 11) {
        this.damageVeh(o, (1 - d / 11) * 90);
        const l = d || 1;
        o.vx += ((o.x - v.x) / l) * (1 - d / 11) * 14;
        o.vz += ((o.z - v.z) / l) * (1 - d / 11) * 14;
      }
    }
    for (const p of this.peds) {
      if (p.state === "dead") continue;
      const d = Math.hypot(p.x - v.x, p.z - v.z);
      if (d < 9) this.killPed(p, (p.x - v.x) / (d || 1) * 8, (p.z - v.z) / (d || 1) * 8, true);
      else if (d < 40) this.scare(p, v.x, v.z);
    }
    const pd = Math.hypot(this.player.x - v.x, this.player.z - v.z);
    if (!this.player.inVeh && pd < 8) this.hurtPlayer((1 - pd / 8) * 60);
  }

  private boom(x: number, z: number, scale: number) {
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rnd(2, 9) * scale;
      this.emit(this.fire, x + rnd(-1, 1), rnd(0.5, 2), z + rnd(-1, 1), Math.cos(a) * sp, rnd(2, 9), Math.sin(a) * sp, rnd(0.5, 1.1), 2.5 * scale, 6 * scale, 1, i % 3 ? "#ff9a30" : "#ffe070");
    }
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rnd(1, 5) * scale;
      this.emit(this.smoke, x, rnd(1, 2.5), z, Math.cos(a) * sp, rnd(2, 6), Math.sin(a) * sp, rnd(1.6, 3.2), 3, 9, 0.7, "#2a2a30");
    }
    this.flashLight.position.set(x, 4, z);
    this.flashLight.intensity = 60;
    this.flashLight.color.set("#ff9a40");
    this.flashT = 0.5;
    this.audio.explosion(clamp(1 - Math.hypot(x - this.player.x, z - this.player.z) / 200, 0.2, 1));
    const d = Math.hypot(x - this.player.x, z - this.player.z);
    this.shake = Math.max(this.shake, clamp(1 - d / 60, 0, 1) * 1.2);
  }

  private emit(pool: Part[], x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, a0: number, color: string) {
    for (const p of pool) {
      if (p.life > 0) continue;
      p.life = p.max = life;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.s0 = s0;
      p.s1 = s1;
      p.a0 = a0;
      p.s.position.set(x, y, z);
      (p.s.material as THREE.SpriteMaterial).color.set(color);
      p.s.visible = true;
      return;
    }
  }

  private updateParticles(dt: number) {
    for (const pool of [this.fire, this.smoke]) {
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.s.visible = false;
          continue;
        }
        const k = 1 - p.life / p.max;
        p.s.position.x += p.vx * dt;
        p.s.position.y += p.vy * dt;
        p.s.position.z += p.vz * dt;
        p.vx *= 1 - dt * 1.5;
        p.vz *= 1 - dt * 1.5;
        p.vy *= 1 - dt * 0.8;
        const s = p.s0 + (p.s1 - p.s0) * k;
        p.s.scale.set(s, s, 1);
        (p.s.material as THREE.SpriteMaterial).opacity = p.a0 * (1 - k) * (pool === this.fire ? 1 : 0.8);
      }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 120);
      if (this.flashT <= 0) this.flashLight.intensity = 0;
    }
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        if (t.life <= 0) t.line.visible = false;
      }
    }
  }

  private tracer(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    for (const t of this.tracers) {
      if (t.life > 0) continue;
      const pos = t.line.geometry.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, x0, y0, z0);
      pos.setXYZ(1, x1, y1, z1);
      pos.needsUpdate = true;
      t.line.visible = true;
      t.life = 0.07;
      return;
    }
  }

  private spawnRocket(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, speed = 58, scale = 1.35) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 8).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#3d5a35" }));
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#4f6b3c" }));
    head.position.z = 0.34;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: "#ffb840" }));
    glow.position.z = -0.26;
    g.add(body, head, glow);
    g.position.set(ox, oy, oz);
    g.lookAt(ox + dx, oy + dy, oz + dz);
    this.scene.add(g);
    this.rockets.push({ mesh: g, x: ox, y: oy, z: oz, vx: dx * speed, vy: dy * speed, vz: dz * speed, life: 3.2, scale });
  }

  private spawnGrenade(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshLambertMaterial({ color: "#3e5932" }));
    mesh.position.set(ox, oy, oz);
    this.scene.add(mesh);
    const speed = 18;
    this.grenades.push({
      mesh,
      x: ox,
      y: oy,
      z: oz,
      vx: dx * speed,
      vy: Math.max(4.5, dy * speed + 5.5),
      vz: dz * speed,
      fuse: 1.6,
    });
  }

  private updateGrenades(dt: number) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= 20 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      if (this.world.grid.pointSolid(g.x, g.z, 0.12, g.y)) {
        g.vx *= -0.45;
        g.vz *= -0.45;
      }
      if (g.y <= 0.12) {
        g.y = 0.12;
        g.vy = Math.abs(g.vy) * 0.4;
        g.vx *= 0.68;
        g.vz *= 0.68;
      }
      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += dt * 8;
      g.mesh.rotation.z += dt * 6;
      if (g.fuse <= 0) {
        this.rocketExplode(g.x, g.z, 1.15);
        this.scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        this.grenades.splice(i, 1);
      }
    }
  }

  private updateRockets(dt: number) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      const steps = 4;
      let hit = false;
      for (let s = 0; s < steps; s++) {
        r.x += (r.vx * dt) / steps;
        r.y += (r.vy * dt) / steps;
        r.z += (r.vz * dt) / steps;
        if (r.y <= 0.12 || this.world.grid.pointSolid(r.x, r.z, 0.1, r.y)) {
          hit = true;
          break;
        }
        for (const v of this.vehicles) {
          if (v.remove || v === this.player.inVeh) continue;
          if (r.y > 2.4) continue;
          const dx = r.x - v.x,
            dz = r.z - v.z;
          if (dx * dx + dz * dz < (v.spec.L * 0.55) ** 2) {
            hit = true;
            break;
          }
        }
        if (hit) break;
        for (const p of this.peds) {
          if (p.state === "dead" || r.y > 1.9) continue;
          if ((p.x - r.x) ** 2 + (p.z - r.z) ** 2 < 0.65) {
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
      r.mesh.position.set(r.x, r.y, r.z);
      if (Math.random() < dt * 55) {
        this.emit(this.fire, r.x, r.y, r.z, rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1), 0.18, 0.45, 0.1, 0.9, "#ffaa40");
        this.emit(this.smoke, r.x, r.y, r.z, rnd(-0.8, 0.8), rnd(0.5, 1.8), rnd(-0.8, 0.8), 0.7, 0.4, 1.6, 0.6, "#888890");
      }
      if (hit || r.life <= 0) {
        this.rocketExplode(r.x, r.z, r.scale ?? 1.35);
        this.scene.remove(r.mesh);
        r.mesh.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
        this.rockets.splice(i, 1);
      }
    }
  }

  private rocketExplode(x: number, z: number, scale = 1.35) {
    this.boom(x, z, scale);
    this.addCrime(2);
    for (const v of this.vehicles) {
      if (v.wreck) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < 13) {
        this.damageVeh(v, (1 - d / 13) * 180);
        const l = d || 1;
        v.vx += ((v.x - x) / l) * (1 - d / 13) * 16;
        v.vz += ((v.z - z) / l) * (1 - d / 13) * 16;
      }
    }
    for (const p of this.peds) {
      if (p.state === "dead") continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < 11) this.killPed(p, ((p.x - x) / (d || 1)) * 10, ((p.z - z) / (d || 1)) * 10, true);
      else if (d < 45) this.scare(p, x, z);
    }
    const pd = Math.hypot(this.player.x - x, this.player.z - z);
    if (!this.player.inVeh && pd < 8) this.hurtPlayer((1 - pd / 8) * 65);
  }

  private updateVehicles(dt: number) {
    const pl = this.player;
    const inputsOn = this.started && !pl.dead && !this.paused;
    for (const v of this.vehicles) {
      if (v.remove) continue;
      v.hitCd -= dt;
      if (v.wreck) {
        v.thr = 0;
        v.str = 0;
        v.hand = true;
        v.wreckT += dt;
        v.vx *= Math.exp(-1.5 * dt);
        v.vz *= Math.exp(-1.5 * dt);
        v.x += v.vx * dt;
        v.z += v.vz * dt;
        if (v.wreckT % 0.2 < dt && v.wreckT < 30) this.emit(this.smoke, v.x + rnd(-1, 1), 1.2, v.z + rnd(-1, 1), rnd(-0.5, 0.5), rnd(2, 3.5), rnd(-0.5, 0.5), 2.2, 1.6, 5, 0.5, "#1a1a1e");
        if (v.wreckT < 18 && Math.random() < dt * 8) this.emit(this.fire, v.x + rnd(-0.8, 0.8), 1, v.z + rnd(-0.8, 0.8), 0, rnd(1, 2.5), 0, 0.5, 1.2, 0.4, 0.9, "#ff8a2a");
        this.collideStatic(v);
        continue;
      }
      if (v.burn > 0) {
        v.burn -= dt;
        if (Math.random() < dt * 30) this.emit(this.fire, v.x + rnd(-0.6, 0.6), 1, v.z + rnd(-0.6, 0.6), 0, rnd(2, 4), 0, 0.45, 1.3, 0.4, 0.9, "#ff8a2a");
        if (Math.random() < dt * 20) this.emit(this.smoke, v.x, 1.4, v.z, rnd(-0.4, 0.4), rnd(2, 4), rnd(-0.4, 0.4), 1.6, 1.2, 4, 0.6, "#18181c");
        if (v.burn <= 0) {
          this.explode(v);
          continue;
        }
      } else if (v.hp < v.spec.hp * 0.35) {
        v.smokeT -= dt;
        if (v.smokeT <= 0) {
          v.smokeT = 0.12;
          this.emit(this.smoke, v.x + Math.sin(v.h) * v.spec.L * 0.35, 1.1, v.z + Math.cos(v.h) * v.spec.L * 0.35, 0, 1.6, 0, 1.3, 0.8, 2.6, 0.5, "#8a8a92");
        }
      }
      if (v.driver === "player") {
        if (inputsOn) {
          const k = this.keys;
          const kb = this.settings.keybinds;
          const kbThr = (k.has(kb.forward) || k.has("ArrowUp") ? 1 : 0) - (k.has(kb.backward) || k.has("ArrowDown") ? 1 : 0);
          const kbStr = (k.has(kb.left) || k.has("ArrowLeft") ? 1 : 0) - (k.has(kb.right) || k.has("ArrowRight") ? 1 : 0);
          const pedalThr = (this.touchGas ? 1 : 0) - (this.touchBrake ? 1 : 0);
          const stickThr = this.touchGas || this.touchBrake || Math.abs(this.touchMoveY) < 0.2 ? 0 : this.touchMoveY;
          v.thr = clamp(kbThr + (pedalThr !== 0 ? pedalThr : stickThr), -1, 1);
          v.str = clamp(kbStr - this.touchMoveX, -1, 1);
          v.hand = k.has(kb.jump) || this.touchHandbrake;
        } else {
          v.thr = 0;
          v.str = 0;
          v.hand = true;
        }
      } else if ((v.driver === "npc" || v.driver === "cop") && v.ai) {
        this.aiControl(v, dt);
        if (v.remove) continue;
      } else {
        v.thr = 0;
        v.str = 0;
        v.hand = false;
      }
      this.driveVehicle(v, dt);
      this.collideStatic(v);
    }
    // vehicle-vehicle
    const vs = this.vehicles;
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i];
      if (a.remove) continue;
      for (let j = i + 1; j < vs.length; j++) {
        const b = vs[j];
        if (b.remove) continue;
        const dx = a.x - b.x,
          dz = a.z - b.z;
        const lim = a.spec.L / 2 + b.spec.L / 2 + 1;
        if (dx * dx + dz * dz > lim * lim) continue;
        this.collidePair(a, b);
      }
    }
    // cleanup
    for (const v of this.vehicles) {
      if (v.remove) continue;
      if (v.driver !== "player") {
        const d = Math.hypot(v.x - pl.x, v.z - pl.z);
        if (d > 300 || (v.wreck && v.wreckT > 35 && d > 40)) this.removeVehicle(v);
      }
    }
    this.vehicles = this.vehicles.filter((v) => {
      if (v.remove) {
        this.scene.remove(v.m.root);
        return false;
      }
      return true;
    });
  }

  private collidePair(a: Veh, b: Veh) {
    if (Math.abs(a.y - b.y) > 2.8) return;
    const ra = a.spec.kind === "bike" ? 0.42 : a.spec.W / 2 + 0.03;
    const rb = b.spec.kind === "bike" ? 0.42 : b.spec.W / 2 + 0.03;
    const afx = Math.sin(a.h),
      afz = Math.cos(a.h);
    const bfx = Math.sin(b.h),
      bfz = Math.cos(b.h);
    const ma = a.wreck ? a.spec.mass * 1.5 : a.spec.mass;
    const mb = b.wreck ? b.spec.mass * 1.5 : b.spec.mass;
    const offA = this.circleOffsets(a);
    const offB = this.circleOffsets(b);
    let maxImpact = 0;
    for (const oa of offA)
      for (const ob of offB) {
        const pax = a.x + afx * oa,
          paz = a.z + afz * oa;
        const pbx = b.x + bfx * ob,
          pbz = b.z + bfz * ob;
        const dx = pax - pbx,
          dz = paz - pbz;
        const minD = ra + rb;
        const d2 = dx * dx + dz * dz;
        if (d2 >= minD * minD) continue;
        const d = Math.sqrt(d2) || 0.001;
        const nx = dx / d,
          nz = dz / d;
        const pen = minD - d;
        const wa = mb / (ma + mb);
        a.x += nx * pen * wa;
        a.z += nz * pen * wa;
        b.x -= nx * pen * (1 - wa);
        b.z -= nz * pen * (1 - wa);
        const rvn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (rvn < 0) {
          const j = (-(1 + 0.3) * rvn) / (1 / ma + 1 / mb);
          a.vx += (nx * j) / ma;
          a.vz += (nz * j) / ma;
          b.vx -= (nx * j) / mb;
          b.vz -= (nz * j) / mb;
          maxImpact = Math.max(maxImpact, -rvn);
          a.h -= oa * (nx * -afz + nz * afx) * -rvn * 0.004 * wa;
          b.h += ob * (nx * -bfz + nz * bfx) * -rvn * 0.004 * (1 - wa);
        }
      }
    if (maxImpact > 2.5) {
      const tankA = a.spec.kind === "tank";
      const tankB = b.spec.kind === "tank";
      const dA = tankA ? 0 : (maxImpact - 2) * 2.0 * (mb / (ma + mb) + 0.35) * (tankB ? 6 : 1);
      const dB = tankB ? 0 : (maxImpact - 2) * 2.0 * (ma / (ma + mb) + 0.35) * (tankA ? 6 : 1);
      if (dA > 0) this.damageVeh(a, dA);
      if (dB > 0) this.damageVeh(b, dB);
      const dist = Math.hypot(a.x - this.player.x, a.z - this.player.z);
      if (dist < 60) this.audio.crash(maxImpact * (dist < 15 ? 1 : 0.5));
      if (a.driver === "player" || b.driver === "player") {
        this.shake = Math.max(this.shake, Math.min(0.8, maxImpact * 0.05));
        const other = a.driver === "player" ? b : a;
        const me = a.driver === "player" ? a : b;
        if (other.isCop && other.hitCd < 0 && me.spec.kind !== "bike") {
          other.hitCd = 3;
          if (this.wanted === 0 && maxImpact > 5) this.addCrime(2);
        }
        if (me.spec.kind === "bike" && maxImpact > 6) {
          this.hurtPlayer(maxImpact * 1.5);
          this.exitVehicle(true);
        }
      }
    }
  }

  private syncVehicleMeshes(dt: number) {
    for (const v of this.vehicles) {
      const m = v.m;
      const inSea = isWater(v.x, v.z);
      const watercraft = v.spec.kind === "jetski" || v.spec.kind === "boat";
      const yPos =
        v.spec.kind === "heli"
          ? v.y
          : watercraft
            ? inSea
              ? -0.35 + Math.sin(this.t * 2.6 + v.id) * 0.06
              : 0.02
            : inSea && v.x > 433.5 && !isOnPier(v.x, v.z)
              ? -0.65
              : v.y;
      m.root.position.set(v.x, yPos, v.z);
      m.root.rotation.y = v.h;
      for (const s of m.spinners) s.rotation.x = v.wheelRot;
      for (const g of m.steerGroups) g.rotation.y = v.steerVis;
      if (m.doorL) {
        m.doorL.rotation.y = -v.doorOpen * 1.15;
      }
      if (m.turret) {
        m.turret.rotation.y = v.turretYaw;
      }
      if (m.rotorMain) {
        m.rotorMain.rotation.y += v.rotorSpeed * dt * 26;
      }
      if (m.rotorTail) {
        m.rotorTail.rotation.x += v.rotorSpeed * dt * 32;
      }
      if (v.spec.kind === "bike" || v.spec.kind === "jetski") {
        if (v.spec.kind === "jetski") {
          const target = v.str * clamp(Math.abs(v.vf) / 18, 0, 1) * 0.35;
          v.lean += (target - v.lean) * Math.min(1, dt * 6);
        }
        m.tilt.rotation.z = -v.lean;
        m.tilt.rotation.x = v.spec.kind === "jetski" ? v.pitch * 2.4 - clamp(Math.abs(v.vf) * 0.004, 0, 0.14) : v.pitch;
        if (m.fork) m.fork.rotation.y = v.steerVis;
        if (m.rider) m.rider.root.visible = v.driver !== "none" && !v.wreck;
      } else {
        m.tilt.rotation.x = v.pitch;
        m.tilt.rotation.z = clamp(-v.yawRate * v.vf * 0.0035, -0.08, 0.08);
      }
      const braking = (v.thr < 0 && v.vf > 1) || v.hand;
      m.brake.color.set(braking ? "#ff2040" : v.driver !== "none" ? "#a01428" : "#6a0e1c");
      if (m.siren) {
        const on = !v.wreck && this.wanted > 0 && (v.driver === "cop" || v.officers > 0);
        const ph = Math.floor(this.t * 6) % 2 === 0;
        m.siren.a.color.set(on && ph ? "#ff1030" : "#4a0a14");
        m.siren.b.color.set(on && !ph ? "#2a60ff" : "#0a1440");
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* pedestrians                                                         */
  /* ------------------------------------------------------------------ */

  private spawnPed(x: number, z: number, cop: boolean): Ped {
    const model = buildPed(this.randomLook(cop));
    model.root.rotation.order = "YXZ";
    model.root.position.set(x, 0, z);
    this.scene.add(model.root);
    const p: Ped = {
      id: this.idc++,
      model,
      x,
      z,
      h: Math.random() * Math.PI * 2,
      state: cop ? "chase" : "walk",
      isCop: cop,
      hp: cop ? 70 : 30,
      a: 0,
      b: 0,
      ta: 0,
      tb: 0,
      da: 0,
      db: 0,
      phase: Math.random() * 6,
      timer: 0,
      fx: 0,
      fz: 0,
      vx: 0,
      vz: 0,
      fall: 0,
      shootT: rnd(0.3, 1),
      speed: rnd(1.3, 1.9),
      gone: false,
    };
    this.peds.push(p);
    return p;
  }

  private spawnCopPed(x: number, z: number) {
    const p = this.spawnPed(x, z, true);
    p.state = "chase";
    p.speed = 5.2;
    return p;
  }

  private spawnWalker(initial = false) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const a = Math.floor(Math.random() * XL.length),
        b = Math.floor(Math.random() * ZL.length);
      const dirs: [number, number][] = [];
      for (const d of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as [number, number][])
        if (a + d[0] >= 0 && a + d[0] < XL.length && b + d[1] >= 0 && b + d[1] < ZL.length) dirs.push(d);
      const [da, db] = pick(dirs);
      const t = Math.random();
      const x = XL[a] + (XL[a + da] - XL[a]) * t;
      const z = ZL[b] + (ZL[b + db] - ZL[b]) * t;
      const d = Math.hypot(x - this.player.x, z - this.player.z);
      if (initial ? d < 12 : d < 45 || d > 150) continue;
      const p = this.spawnPed(x, z, false);
      p.a = a;
      p.b = b;
      p.ta = a + da;
      p.tb = b + db;
      p.da = da;
      p.db = db;
      p.h = Math.atan2(XL[p.ta] - x, ZL[p.tb] - z);
      return p;
    }
    return null;
  }

  private pedPickNext(p: Ped) {
    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const opts: [number, number, number][] = [];
    for (const [da, db] of dirs) {
      const na = p.ta + da,
        nb = p.tb + db;
      if (na < 0 || na >= XL.length || nb < 0 || nb >= ZL.length) continue;
      if (da === -p.da && db === -p.db) continue;
      let w = da === p.da && db === p.db ? 3 : 1;
      const crossing = da !== 0 ? Math.min(p.ta, na) % 2 === 0 : Math.min(p.tb, nb) % 2 === 0;
      if (crossing) w *= 0.3;
      opts.push([da, db, w]);
    }
    if (!opts.length) opts.push([-p.da, -p.db, 1]);
    let total = 0;
    for (const o of opts) total += o[2];
    let r = Math.random() * total;
    let ch = opts[0];
    for (const o of opts) {
      r -= o[2];
      if (r <= 0) {
        ch = o;
        break;
      }
    }
    p.a = p.ta;
    p.b = p.tb;
    p.da = ch[0];
    p.db = ch[1];
    p.ta = clamp(p.ta + ch[0], 0, XL.length - 1);
    p.tb = clamp(p.tb + ch[1], 0, ZL.length - 1);
  }

  private nearestNode(x: number, z: number): [number, number] {
    let ba = 0,
      bb = 0,
      bd = 1e9;
    for (let a = 0; a < XL.length; a++) if (Math.abs(XL[a] - x) < bd) ((bd = Math.abs(XL[a] - x)), (ba = a));
    bd = 1e9;
    for (let b = 0; b < ZL.length; b++) if (Math.abs(ZL[b] - z) < bd) ((bd = Math.abs(ZL[b] - z)), (bb = b));
    return [ba, bb];
  }

  private scare(p: Ped, fromX: number, fromZ: number) {
    if (p.state === "dead" || p.isCop) return;
    p.state = "flee";
    p.timer = rnd(4, 8);
    p.fx = p.x - fromX;
    p.fz = p.z - fromZ;
    const l = Math.hypot(p.fx, p.fz) || 1;
    p.fx /= l;
    p.fz /= l;
  }

  private killPed(p: Ped, vx: number, vz: number, byPlayer: boolean) {
    if (p.state === "dead") return;
    p.state = "dead";
    p.hp = 0;
    p.fall = 0;
    p.vx = vx;
    p.vz = vz;
    p.timer = 0;
    this.audio.thud();
    if (byPlayer) {
      this.stats.kills++;
      if (!p.hostile) this.addCrime(p.isCop ? 3 : 1);
    }
    if (p.isCop || p.hostile) this.addPickup("ammo", p.x, p.z, 30, false);
    else if (Math.random() < 0.75) this.addPickup("cash", p.x, p.z, Math.floor(rnd(15, 90)), false);
    // witnesses
    for (const o of this.peds) {
      if (o === p || o.state === "dead" || o.isCop) continue;
      if (Math.hypot(o.x - p.x, o.z - p.z) < 28) this.scare(o, p.x, p.z);
    }
  }

  private updatePeds(dt: number) {
    const pl = this.player;
    const moving = this.vehicles.filter((v) => Math.abs(v.vf) > 2.5 && !v.wreck);
    for (const p of this.peds) {
      if (p.gone) continue;
      const m = p.model.root;
      if (p.state === "dead") {
        p.timer += dt;
        p.fall = Math.min(1, p.fall + dt * 4);
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.vx *= Math.exp(-4 * dt);
        p.vz *= Math.exp(-4 * dt);
        m.rotation.x = -Math.PI / 2 * p.fall;
        m.position.set(p.x, 0.12 * p.fall, p.z);
        m.rotation.y = p.h;
        if (p.timer > 25) p.gone = true;
        continue;
      }
      let speed = 0;
      if (p.state === "walk" || p.state === "idle") {
        if (p.state === "idle") {
          p.timer -= dt;
          if (p.timer <= 0) p.state = "walk";
        } else {
          const tx = XL[p.ta],
            tz = ZL[p.tb];
          const dx = tx - p.x,
            dz = tz - p.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.35) {
            this.pedPickNext(p);
            if (Math.random() < 0.08) {
              p.state = "idle";
              p.timer = rnd(2, 6);
            }
          } else {
            speed = p.speed;
            p.x += (dx / d) * speed * dt;
            p.z += (dz / d) * speed * dt;
            p.h += wrapAngle(Math.atan2(dx, dz) - p.h) * Math.min(1, dt * 8);
          }
        }
        // fear of fast vehicles
        for (const v of moving) {
          const dx = p.x - v.x,
            dz = p.z - v.z;
          if (dx * dx + dz * dz < 64 && Math.abs(v.vf) > 6 && !p.isCop) {
            this.scare(p, v.x, v.z);
            break;
          }
        }
      } else if (p.state === "flee") {
        p.timer -= dt;
        speed = 5.6;
        p.x += p.fx * speed * dt;
        p.z += p.fz * speed * dt;
        p.h += wrapAngle(Math.atan2(p.fx, p.fz) - p.h) * Math.min(1, dt * 10);
        const r = this.pushOut(p.x, p.z, 0.35);
        if (r.hit) {
          p.x = r.x;
          p.z = r.z;
          // slide along wall
          const dot = p.fx * r.nx + p.fz * r.nz;
          p.fx -= dot * r.nx;
          p.fz -= dot * r.nz;
          const l = Math.hypot(p.fx, p.fz) || 1;
          p.fx /= l;
          p.fz /= l;
        }
        if (p.timer <= 0) {
          p.state = "walk";
          [p.ta, p.tb] = this.nearestNode(p.x, p.z);
          p.da = 0;
          p.db = 0;
        }
      } else if (p.state === "chase") {
        const dx = pl.x - p.x,
          dz = pl.z - p.z;
        const d = Math.hypot(dx, dz);
        p.h += wrapAngle(Math.atan2(dx, dz) - p.h) * Math.min(1, dt * 8);
        if (this.wanted === 0 && !p.hostile) {
          p.state = "walk";
          [p.ta, p.tb] = this.nearestNode(p.x, p.z);
        } else if (p.hostile && d > 55) {
          // gang target waits until player is within engagement range
          speed = 0;
        } else if (d > 13) {
          speed = p.speed;
          p.x += (dx / d) * speed * dt;
          p.z += (dz / d) * speed * dt;
          const r = this.pushOut(p.x, p.z, 0.35);
          if (r.hit) {
            p.x = r.x;
            p.z = r.z;
          }
        } else if (!pl.dead) {
          p.shootT -= dt;
          if (p.shootT <= 0) {
            p.shootT = rnd(0.8, 1.4);
            this.tracer(p.x, 1.3, p.z, pl.x + rnd(-0.6, 0.6), 1.3, pl.z + rnd(-0.6, 0.6));
            const dist = Math.hypot(p.x - pl.x, p.z - pl.z);
            this.audio.shot(clamp(1 - dist / 80, 0.15, 0.6));
            if (Math.random() < (pl.inVeh ? 0.25 : 0.45)) this.hurtPlayer(rnd(4, 8));
          }
        }
        if (p.isCop && d < 150) this.lastCopSeen = Math.max(this.lastCopSeen, this.t - (d > 60 ? 6 : 0));
        p.model.armR.rotation.x = -1.4;
      }

      // hit by vehicles
      if ((p.state as string) !== "dead") {
        for (const v of moving) {
          const dx = p.x - v.x,
            dz = p.z - v.z;
          if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
          const fx = Math.sin(v.h),
            fz = Math.cos(v.h);
          const lf = dx * fx + dz * fz;
          const ll = dx * -fz + dz * fx;
          if (Math.abs(lf) < v.spec.L / 2 + 0.25 && Math.abs(ll) < v.spec.W / 2 + 0.3) {
            const sp = Math.abs(v.vf);
            const byPlayer = v.driver === "player";
            if (sp > 5.5 || p.hp <= 30 * (sp / 8)) {
              this.killPed(p, v.vx * 0.8 + rnd(-1, 1), v.vz * 0.8 + rnd(-1, 1), byPlayer);
              v.vx *= 0.97;
              v.vz *= 0.97;
              if (byPlayer) this.shake = Math.max(this.shake, 0.25);
            } else {
              p.hp -= 20;
              this.scare(p, v.x, v.z);
            }
            break;
          }
        }
      }

      // anim
      if ((p.state as string) !== "dead") {
        const mv = Math.min(1, speed / 1.5);
        p.phase += speed * dt * 3.2;
        const amp = speed > 3 ? 0.9 : 0.55;
        p.model.legL.rotation.x = Math.sin(p.phase) * amp * mv;
        p.model.legR.rotation.x = -Math.sin(p.phase) * amp * mv;
        if (p.state !== "chase") {
          p.model.armL.rotation.x = -Math.sin(p.phase) * amp * 0.8 * mv;
          p.model.armR.rotation.x = Math.sin(p.phase) * amp * 0.8 * mv;
        }
        m.position.set(p.x, 0, p.z);
        m.rotation.y = p.h;
        m.rotation.x = 0;
      }
    }
    // despawn
    for (const p of this.peds) {
      if (p.gone) continue;
      const d = Math.hypot(p.x - pl.x, p.z - pl.z);
      if ((d > 175 && p.state !== "chase" && !p.hostile) || (p.isCop && d > 200)) p.gone = true;
    }
    this.peds = this.peds.filter((p) => {
      if (p.gone) {
        this.scene.remove(p.model.root);
        p.model.root.traverse((o) => {
          if (o instanceof THREE.Mesh && !o.geometry.userData.shared) o.geometry.dispose();
        });
        return false;
      }
      return true;
    });
  }

  /* ------------------------------------------------------------------ */
  /* pickups / objectives                                                */
  /* ------------------------------------------------------------------ */

  private texCache = new Map<string, THREE.Texture>();
  private addPickup(kind: Pickup["kind"], x: number, z: number, value: number, permanent: boolean) {
    const cfg = {
      cash: ["$", "rgba(60,220,90,0.9)"],
      heart: ["♥", "rgba(255,60,120,0.9)"],
      armor: ["◆", "rgba(60,150,255,0.9)"],
      ammo: ["A", "rgba(255,190,60,0.9)"],
    }[kind];
    let tex = this.texCache.get(kind);
    if (!tex) this.texCache.set(kind, (tex = pickupTex(cfg[0], cfg[1])));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.position.set(x, 1.1, z);
    sprite.scale.set(1.4, 1.4, 1);
    this.scene.add(sprite);
    this.pickups.push({ kind, x, z, value, sprite, active: true, respawn: permanent ? 1 : 0, life: permanent ? 1e9 : 60 });
  }

  private updatePickups(dt: number) {
    const pl = this.player;
    for (const k of this.pickups) {
      if (!k.active) {
        if (k.respawn > 0) {
          k.respawn -= dt;
          if (k.respawn <= 0 && k.life > 1e8) {
            k.active = true;
            k.sprite.visible = true;
          }
        }
        continue;
      }
      k.life -= dt;
      k.sprite.position.y = 1.1 + Math.sin(this.t * 3 + k.x) * 0.2;
      if (k.life <= 0) {
        k.active = false;
        k.sprite.visible = false;
        k.respawn = 0;
        continue;
      }
      if (pl.dead) continue;
      if (Math.hypot(k.x - pl.x, k.z - pl.z) < 2.0) {
        if (k.kind === "heart" && pl.hp >= 100) continue;
        if (k.kind === "armor" && pl.armor >= 100) continue;
        if (k.kind === "cash") pl.money += k.value;
        else if (k.kind === "heart") pl.hp = Math.min(100, pl.hp + k.value);
        else if (k.kind === "armor") pl.armor = Math.min(100, pl.armor + k.value);
        else {
          for (const id of WEAPON_ORDER) {
            if (pl.ownedWeapons[id]) pl.ammoMap[id] += WEAPONS[id].pickupAmmo;
          }
        }
        k.active = false;
        k.sprite.visible = false;
        k.respawn = k.life > 1e8 ? 60 : 0;
        this.audio.pickup();
      }
    }
    this.pickups = this.pickups.filter((k) => {
      if (!k.active && k.respawn === 0) {
        this.scene.remove(k.sprite);
        return false;
      }
      return true;
    });
  }

  private setObjColor(hex: string) {
    (this.objBeam.material as THREE.MeshBasicMaterial).color.set(hex);
    (this.objRing.material as THREE.MeshBasicMaterial).color.set(hex);
  }

  private completeMission(reward: number, title = "MISSION PASSED!") {
    this.player.money += reward;
    this.stats.missionsDone++;
    this.obj.active = false;
    this.obj.wait = 3.0;
    this.obj.targets = [];
    this.obj.targetVeh = null;
    this.objGroup.visible = false;
    this.showBanner(title, "passed", `+$${reward}`, 3.5);
    this.audio.stinger(true);
  }

  private failMission(reason: string) {
    this.obj.active = false;
    this.obj.wait = 3.0;
    this.obj.targets.forEach((p) => (p.hostile = false));
    this.obj.targets = [];
    this.obj.targetVeh = null;
    this.objGroup.visible = false;
    this.showBanner("MISSION FAILED", "wasted", reason, 3.0);
    this.audio.stinger(false);
  }

  private pickRoadSpot(minDist: number, maxDist: number): [number, number] {
    for (let i = 0; i < 24; i++) {
      const a = 1 + Math.floor(Math.random() * 14);
      const b = 1 + Math.floor(Math.random() * 14);
      const x = XL[a],
        z = ZL[b];
      const d = Math.hypot(x - this.player.x, z - this.player.z);
      if (d >= minDist && d <= maxDist) return [x, z];
    }
    return [XL[3], ZL[3]];
  }

  private startMission(kind: MissionKind) {
    this.obj.kind = kind;
    this.obj.active = true;
    this.obj.stage = 0;
    this.obj.targets = [];
    this.obj.targetVeh = null;
    this.obj.cps = [];
    this.obj.cpIdx = 0;

    if (kind === "courier") {
      const [x, z] = this.pickRoadSpot(160, 440);
      this.obj.x = x;
      this.obj.z = z;
      this.setObjColor("#ff3fa4");
      this.objGroup.position.set(x, 0, z);
      this.objGroup.visible = true;
      this.say("Courier Run: Deliver the package to the pink beacon!", 4.5);
    } else if (kind === "checkpoints") {
      let cx = this.player.x;
      let cz = this.player.z;
      for (let i = 0; i < 4; i++) {
        let best: [number, number] = [ROADS[Math.floor(Math.random() * NR)], ROADS[Math.floor(Math.random() * NR)]];
        for (let k = 0; k < 20; k++) {
          const rx = ROADS[Math.floor(Math.random() * NR)];
          const rz = ROADS[Math.floor(Math.random() * NR)];
          const d = Math.hypot(rx - cx, rz - cz);
          if (d >= 110 && d <= 230) {
            best = [rx, rz];
            break;
          }
        }
        this.obj.cps.push(best);
        cx = best[0];
        cz = best[1];
      }
      this.obj.x = this.obj.cps[0][0];
      this.obj.z = this.obj.cps[0][1];
      this.obj.timer = 75;
      this.setObjColor("#2ff3ff");
      this.objGroup.position.set(this.obj.x, 0, this.obj.z);
      this.objGroup.visible = true;
      this.say("Vice Street Race: Hit all 4 cyan checkpoints before time runs out!", 4.5);
    } else if (kind === "hit") {
      const [hx, hz] = this.pickRoadSpot(130, 300);
      this.obj.x = hx;
      this.obj.z = hz;
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const gx = hx + Math.cos(ang) * 4;
        const gz = hz + Math.sin(ang) * 4;
        const gangLook: PedLook = { shirt: "#9b30ff", shirt2: "#ffe93d", pants: "#1c1c28", skin: pick(SKINS), hair: pick(HAIRS), gun: true };
        const model = buildPed(gangLook);
        model.root.rotation.order = "YXZ";
        model.root.position.set(gx, 0, gz);
        this.scene.add(model.root);
        const p: Ped = {
          id: this.idc++,
          model,
          x: gx,
          z: gz,
          h: Math.random() * Math.PI * 2,
          state: "chase",
          isCop: false,
          hostile: true,
          hp: 85,
          a: 0,
          b: 0,
          ta: 0,
          tb: 0,
          da: 0,
          db: 0,
          phase: Math.random() * 6,
          timer: 0,
          fx: 0,
          fz: 0,
          vx: 0,
          vz: 0,
          fall: 0,
          shootT: rnd(0.4, 1.1),
          speed: 3.8,
          gone: false,
        };
        this.peds.push(p);
        this.obj.targets.push(p);
      }
      this.setObjColor("#ff3a4a");
      this.objGroup.position.set(hx, 0, hz);
      this.objGroup.visible = true;
      this.say("Vercetti Hit Contract: Eliminate the 3 armed rival gangsters!", 4.5);
    } else {
      let sx = XL[3],
        sz = ZL[3];
      for (let i = 0; i < 20; i++) {
        const rx = ROADS[1 + Math.floor(Math.random() * (NR - 2))];
        const rz = ROADS[1 + Math.floor(Math.random() * (NR - 2))];
        const d = Math.hypot(rx - this.player.x, rz - this.player.z);
        if (d > 140 && d < 340) {
          sx = rx + 5;
          sz = rz;
          break;
        }
      }
      const key = Math.random() < 0.5 ? "infernus" : "cheetah";
      const tv = this.spawnVehicle(key, sx, sz, Math.PI / 2, "#ffe93d", "none");
      this.obj.targetVeh = tv;
      this.obj.x = sx;
      this.obj.z = sz;
      this.setObjColor("#ffe93d");
      this.objGroup.position.set(sx, 0, sz);
      this.objGroup.visible = true;
      this.say(`Sunshine Autos: Steal the gold ${tv.spec.name} and deliver it to the Garage!`, 4.5);
    }
    this.audio.pickup();
  }

  private updateObjective(dt: number) {
    const pl = this.player;
    if (!this.obj.active) {
      // Check if player stepped/drove onto a Mission Start Pad (NO auto-start!)
      if (!pl.dead && !pl.vehAnim) {
        let onPad = false;
        for (const mp of MISSION_PADS) {
          if (Math.hypot(pl.x - mp.x, pl.z - mp.z) < 4.2) {
            onPad = true;
            if (!this.inMissionPad) {
              this.inMissionPad = true;
              this.startMission(mp.kind);
            }
            break;
          }
        }
        if (!onPad) this.inMissionPad = false;
      }
      return;
    }
    this.objGroup.rotation.y += dt;
    if (pl.dead) return;

    if (this.obj.kind === "courier") {
      const d = Math.hypot(this.obj.x - pl.x, this.obj.z - pl.z);
      if (d < 5.5) {
        const reward = 350 + Math.floor(Math.hypot(this.obj.x, this.obj.z) * 0.9);
        this.completeMission(reward);
      }
    } else if (this.obj.kind === "checkpoints") {
      this.obj.timer -= dt;
      if (this.obj.timer <= 0) {
        this.failMission("Time ran out!");
        return;
      }
      const d = Math.hypot(this.obj.x - pl.x, this.obj.z - pl.z);
      if (d < 7.5) {
        this.audio.pickup();
        this.obj.cpIdx++;
        if (this.obj.cpIdx >= this.obj.cps.length) {
          this.completeMission(800, "RACE WON!");
        } else {
          this.obj.x = this.obj.cps[this.obj.cpIdx][0];
          this.obj.z = this.obj.cps[this.obj.cpIdx][1];
          this.objGroup.position.set(this.obj.x, 0, this.obj.z);
          this.say(`Checkpoint ${this.obj.cpIdx}/4!`, 2);
        }
      }
    } else if (this.obj.kind === "hit") {
      const alive = this.obj.targets.filter((t) => t.state !== "dead" && !t.gone);
      if (alive.length === 0) {
        this.completeMission(950, "CONTRACT COMPLETE!");
        return;
      }
      this.obj.x = alive[0].x;
      this.obj.z = alive[0].z;
      this.objGroup.position.set(this.obj.x, 0, this.obj.z);
    } else if (this.obj.kind === "steal") {
      const tv = this.obj.targetVeh;
      if (!tv || tv.wreck || tv.remove) {
        this.failMission("Target vehicle destroyed!");
        return;
      }
      if (this.obj.stage === 0) {
        this.obj.x = tv.x;
        this.obj.z = tv.z;
        this.objGroup.position.set(tv.x, 0, tv.z);
        if (pl.inVeh === tv) {
          this.obj.stage = 1;
          this.obj.x = this.world.payNSpray.x;
          this.obj.z = this.world.payNSpray.z;
          this.objGroup.position.set(this.obj.x, 0, this.obj.z);
          this.say("Drive the stolen ride to the Mod Garage drop zone!", 4);
          this.audio.pickup();
        }
      } else {
        if (pl.inVeh === tv && Math.hypot(tv.x - this.obj.x, tv.z - this.obj.z) < 7.5) {
          this.inSpray = true; // don't also pop garage menu immediately on turn-in
          this.completeMission(1100, "VEHICLE DELIVERED!");
        }
      }
    }
  }

  private openShop(mode: "garage" | "gunshop" | "cheat" | "map" | "property" | "wardrobe") {
    this.shopMode = mode;
    this.paused = true;
    this.mouseDown = false;
    this.rmb = false;
    this.zooming = false;
    this.scoped = false;
    this.clearTouchControls();
    this.audio.setEngine(false, 0, 0, false);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  closeShop() {
    if (!this.shopMode) return;
    this.shopMode = "";
    this.pendingProp = null;
    this.paused = false;
    this.lockPointer();
    this.emitHud();
  }

  buyProperty() {
    const p = this.pendingProp;
    if (!p || this.player.ownedProps[p.id]) return;
    if (this.player.money < p.price) {
      this.say(`Need $${p.price.toLocaleString()} for ${p.name}!`, 3);
      return;
    }
    this.player.money -= p.price;
    this.player.ownedProps[p.id] = true;
    this.player.hp = 100;
    this.saveGame();
    this.audio.stinger(true);
    this.say(`Purchased ${p.name}! Game Saved.`, 4);
    this.closeShop();
  }

  setWaypoint(x: number | null, z: number | null) {
    this.waypoint = x !== null && z !== null ? { x, z } : null;
    this.emitHud();
  }

  applyCheat(raw: string): string {
    const c = raw.trim().toUpperCase().replace(/\s+/g, "");
    const pl = this.player;
    if (!c) return "Enter a cheat code or number.";
    if (c === "ASPIRINE" || c === "1111") {
      pl.hp = 100;
      if (pl.inVeh) {
        pl.inVeh.hp = pl.inVeh.maxHp;
        pl.inVeh.burn = 0;
      }
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Health Restored!", 3);
      this.emitHud();
      return "Health restored to 100" + (pl.inVeh ? " & vehicle repaired!" : "!");
    }
    if (c === "PRECIOUSPROTECTION" || c === "2222") {
      pl.armor = 100;
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Full Armor!", 3);
      this.emitHud();
      return "Armor set to 100!";
    }
    if (c === "PROFESSIONALTOOLS" || c === "NUTTERTOOLS" || c === "3333") {
      for (const id of WEAPON_ORDER) {
        pl.ownedWeapons[id] = true;
        pl.ammoMap[id] = Math.max(pl.ammoMap[id], WEAPONS[id].startAmmo * 2);
      }
      if (!pl.swimming) pl.model.setWeapon(pl.weapon);
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: All Weapons & Max Ammo!", 3.5);
      this.emitHud();
      return "All 7 weapons unlocked with double ammo!";
    }
    if (c === "HESOYAM" || c === "CASH999" || c === "4444") {
      pl.money += 10000;
      pl.hp = 100;
      pl.armor = 100;
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: +$10,000 Cash!", 3.5);
      this.emitHud();
      return "+$10,000 added + Health & Armor full!";
    }
    if (c === "LEAVEMEALONE" || c === "0000") {
      this.clearWanted();
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Wanted Level Cleared!", 3);
      this.emitHud();
      return "All police wanted stars cleared!";
    }
    if (c === "YOUWONTTAKEMEALIVE" || c === "5555") {
      this.addCrime(5);
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Wanted Level Raised!", 3);
      this.emitHud();
      return `Wanted level increased to ${this.wanted} stars!`;
    }
    if (c === "PANZER" || c === "9999") {
      const fx = Math.sin(pl.h),
        fz = Math.cos(pl.h);
      this.spawnVehicle("tank", pl.x + fx * 6.5, pl.z + fz * 6.5, pl.h, "#4b5838");
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Rhino Tank Spawned!", 4);
      this.emitHud();
      return "Rhino Tank spawned right ahead! Left Click fires cannon.";
    }
    if (c === "BENZ" || c === "1616") {
      const fx = Math.sin(pl.h),
        fz = Math.cos(pl.h);
      this.spawnVehicle("gls580", pl.x + fx * 6.5, pl.z + fz * 6.5, pl.h, "#f4f4f8");
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Mercedes-Benz GLS 580 Spawned!", 3.5);
      this.emitHud();
      return "Mercedes-Benz GLS 580 spawned right ahead!";
    }
    if (c === "COMEFLYWITHME" || c === "7777") {
      const fx = Math.sin(pl.h),
        fz = Math.cos(pl.h);
      this.spawnVehicle("heli", pl.x + fx * 7, pl.z + fz * 7, pl.h, "#2ff3ff");
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Sparrow Helicopter Spawned!", 3.5);
      this.emitHud();
      return "Sparrow Helicopter spawned nearby! (SPACE Up, SHIFT Down)";
    }
    if (c === "OHDUDE" || c === "1414") {
      const fx = Math.sin(pl.h),
        fz = Math.cos(pl.h);
      this.spawnVehicle("hunter", pl.x + fx * 7.5, pl.z + fz * 7.5, pl.h, "#3e4a34");
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Hunter Apache Spawned!", 3.5);
      this.emitHud();
      return "Hunter Attack Chopper spawned! Left Click fires rockets!";
    }
    if (c === "FLYINGWAYS" || c === "1515") {
      const fx = Math.sin(pl.h),
        fz = Math.cos(pl.h);
      this.spawnVehicle("skimmer", pl.x + fx * 8, pl.z + fz * 8, pl.h, "#f4f4f8");
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Skimmer Seaplane Spawned!", 3.5);
      this.emitHud();
      return "Skimmer Seaplane spawned! Accelerate & press SPACE to fly!";
    }
    if (c === "ALOVELYDAY" || c === "1212") {
      this.weather = "clear";
      this.weatherT = 120;
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Clear Sunny Sky!", 3);
      this.emitHud();
      return "Weather set to Clear Sunny!";
    }
    if (c === "CATSANDDOGS" || c === "1313") {
      this.weather = "storm";
      this.weatherT = 120;
      this.audio.thunder();
      this.say("CHEAT ACTIVATED: Tropical Storm!", 3);
      this.emitHud();
      return "Weather set to Tropical Storm!";
    }
    if (c === "SPEEDFREAK" || c === "8888") {
      if (!pl.inVeh) return "Get inside a vehicle first for Nitro Boost!";
      pl.inVeh.nitro = true;
      pl.inVeh.engineLv = 3;
      this.audio.pickup();
      this.say("CHEAT ACTIVATED: Max Engine + Nitro Boost!", 3.5);
      this.emitHud();
      return "Max Engine & Nitro Boost installed on your current ride!";
    }
    if (c === "BIGBANG" || c === "6666") {
      let count = 0;
      for (const v of this.vehicles) {
        if (v !== pl.inVeh && !v.wreck && Math.hypot(v.x - pl.x, v.z - pl.z) < 75) {
          this.explode(v);
          count++;
        }
      }
      this.say("CHEAT ACTIVATED: Big Bang!", 3);
      return `Exploded ${count} nearby vehicles!`;
    }
    return `Unknown cheat "${c}". Check the cheat list below.`;
  }

  garageRepairAndPaint(color?: string) {
    const v = this.player.inVeh;
    if (!v) return;
    const cost = color ? 100 : v.hp < v.maxHp ? 50 : 0;
    if (this.player.money < cost) {
      this.say(`Need $${cost}!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.hp = v.maxHp;
    v.burn = 0;
    if (color) {
      const c = new THREE.Color(color);
      v.m.paint.forEach((m) => m.color.copy(c));
    }
    this.clearWanted();
    this.audio.pickup();
    this.say(color ? "Repaired & Resprayed!" : "Vehicle Repaired!", 3);
    this.emitHud();
  }

  garageUpgradeEngine() {
    const v = this.player.inVeh;
    if (!v || v.engineLv >= 3) return;
    const cost = [300, 600, 1000][v.engineLv];
    if (this.player.money < cost) {
      this.say(`Need $${cost} for Engine Lv ${v.engineLv + 1}!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.engineLv++;
    this.audio.pickup();
    this.say(`Engine upgraded to Level ${v.engineLv}!`, 3);
    this.emitHud();
  }

  garageUpgradeArmor() {
    const v = this.player.inVeh;
    if (!v || v.armorLv >= 2) return;
    const cost = [350, 700][v.armorLv];
    if (this.player.money < cost) {
      this.say(`Need $${cost} for Armor Lv ${v.armorLv + 1}!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.armorLv++;
    v.maxHp += 70;
    v.hp = v.maxHp;
    this.audio.pickup();
    this.say(`Armor upgraded to Level ${v.armorLv}!`, 3);
    this.emitHud();
  }

  garageInstallNitro() {
    const v = this.player.inVeh;
    if (!v || v.nitro) return;
    const cost = 500;
    if (this.player.money < cost) {
      this.say(`Need $${cost} for Nitro Boost!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.nitro = true;
    this.audio.pickup();
    this.say("Nitrous Boost installed! Hold SHIFT while driving.", 3.5);
    this.emitHud();
  }

  garageSetNeon(color: string) {
    const v = this.player.inVeh;
    if (!v || !v.m.underglow) return;
    const cost = v.neonColor ? 100 : 250;
    if (this.player.money < cost) {
      this.say(`Need $${cost} for Neon Underglow!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.neonColor = color;
    v.m.underglow.visible = true;
    (v.m.underglow.material as THREE.MeshBasicMaterial).color.set(color);
    this.audio.pickup();
    this.say("Neon Underglow installed!", 3);
    this.emitHud();
  }

  garageInstallSpoiler() {
    const v = this.player.inVeh;
    if (!v || !v.m.modSpoiler || v.spoilerMod) return;
    const cost = 300;
    if (this.player.money < cost) {
      this.say(`Need $${cost} for Racing Spoiler!`, 2.5);
      return;
    }
    this.player.money -= cost;
    v.spoilerMod = true;
    v.m.modSpoiler.visible = true;
    this.audio.pickup();
    this.say("Racing Spoiler installed!", 3);
    this.emitHud();
  }

  buyWeapon(id: WeaponId) {
    const pl = this.player;
    const sp = WEAPONS[id];
    if (pl.ownedWeapons[id]) return;
    if (pl.money < sp.price) {
      this.say(`Need $${sp.price} for ${sp.name}!`, 2.5);
      return;
    }
    pl.money -= sp.price;
    pl.ownedWeapons[id] = true;
    pl.ammoMap[id] += sp.startAmmo;
    pl.weapon = id;
    if (!pl.swimming) pl.model.setWeapon(id);
    this.audio.pickup();
    this.say(`Bought ${sp.name}!`, 3);
    this.emitHud();
  }

  buyAmmo(id: WeaponId) {
    const pl = this.player;
    const sp = WEAPONS[id];
    if (!pl.ownedWeapons[id]) return;
    if (pl.money < sp.ammoPrice) {
      this.say(`Need $${sp.ammoPrice} for ${sp.short} ammo!`, 2.5);
      return;
    }
    pl.money -= sp.ammoPrice;
    pl.ammoMap[id] += sp.pickupAmmo;
    this.audio.pickup();
    this.emitHud();
  }

  buyArmor() {
    const pl = this.player;
    if (pl.armor >= 100) return;
    if (pl.money < 150) {
      this.say("Need $150 for Body Armor!", 2.5);
      return;
    }
    pl.money -= 150;
    pl.armor = 100;
    this.audio.pickup();
    this.say("Body Armor equipped!", 3);
    this.emitHud();
  }

  private updateSpray() {
    const pl = this.player;
    const v = pl.inVeh;
    if (!v || (v.spec.kind !== "car" && v.spec.kind !== "bike" && v.spec.kind !== "tank") || v.y > 1.5) {
      this.inSpray = false;
      return;
    }
    const s = this.world.payNSpray;
    const inside = Math.hypot(v.x - s.x, v.z - s.z) < s.r - 1;
    if (inside && !this.inSpray && !this.shopMode) {
      this.inSpray = true;
      this.openShop("garage");
    } else if (!inside) {
      this.inSpray = false;
    }
  }

  private updateGunShop() {
    const pl = this.player;
    if (pl.inVeh || pl.vehAnim || pl.dead) {
      this.inGunShop = false;
      return;
    }
    const g = this.world.gunShop;
    const inside = Math.hypot(pl.x - g.x, pl.z - g.z) < g.r;
    if (inside && !this.inGunShop && !this.shopMode) {
      this.inGunShop = true;
      this.openShop("gunshop");
    } else if (!inside) {
      this.inGunShop = false;
    }
  }

  private updateProperties() {
    const pl = this.player;
    if (pl.inVeh || pl.vehAnim || pl.dead) {
      this.inPropPad = false;
      return;
    }
    let insideProp: PropertyDef | null = null;
    for (const p of PROPERTIES) {
      if (Math.hypot(pl.x - p.x, pl.z - p.z) < 3.4) {
        insideProp = p;
        break;
      }
    }
    if (insideProp && !this.inPropPad && !this.shopMode) {
      this.inPropPad = true;
      if (pl.ownedProps[insideProp.id]) {
        pl.hp = 100;
        this.saveGame();
        this.audio.pickup();
        this.say(`${insideProp.name}: Health restored & Game Saved!`, 3.5);
      } else {
        this.pendingProp = insideProp;
        this.openShop("property");
      }
    } else if (!insideProp) {
      this.inPropPad = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* player                                                              */
  /* ------------------------------------------------------------------ */

  private nearestVehicle(maxDist: number) {
    const pl = this.player;
    let best: Veh | null = null;
    let bd = maxDist;
    for (const v of this.vehicles) {
      if (v.wreck || v.burn > 0) continue;
      if (pl.swimming && v.spec.kind !== "jetski" && v.spec.kind !== "boat") continue;
      const d = Math.hypot(v.x - pl.x, v.z - pl.z) - v.spec.L * 0.25;
      if (d < bd) {
        bd = d;
        best = v;
      }
    }
    return best;
  }

  private startEnterVehicle(v: Veh) {
    const pl = this.player;
    const lx = Math.cos(v.h),
      lz = -Math.sin(v.h);
    const off = v.spec.W / 2 + 0.82;
    let tx = v.x + lx * off,
      tz = v.z + lz * off;
    if (v.spec.kind === "car" && this.world.grid.pointSolid(tx, tz, 0.45)) {
      tx = v.x - lx * off;
      tz = v.z - lz * off;
    }
    const jacked = v.driver === "npc" || v.driver === "cop";
    if (jacked) {
      this.stats.carsStolen++;
      v.ai = null;
      v.thr = 0;
      v.str = 0;
      v.hand = true;
      v.vx *= 0.25;
      v.vz *= 0.25;
    }
    this.zooming = false;
    this.scoped = false;
    pl.vehAnim = {
      mode: "enter",
      veh: v,
      t: 0,
      dur: v.spec.kind === "car" ? 0.62 : 0.38,
      sx: pl.x,
      sz: pl.z,
      sh: pl.h,
      tx,
      tz,
      jacked,
    };
  }

  private finishEnterVehicle(v: Veh) {
    const pl = this.player;
    v.driver = "player";
    v.ai = null;
    v.hand = false;
    v.doorOpen = 0;
    pl.inVeh = v;
    pl.vehAnim = null;
    pl.swimming = false;
    pl.model.body.position.y = 0;
    pl.model.body.rotation.x = 0;
    pl.model.root.visible = false;
    if (v.spec.kind === "bike" || v.spec.kind === "jetski") {
      this.setRider(v, PLAYER_LOOK);
      v.m.rider!.root.visible = true;
    }
    this.camOffset = 0;
    this.camYaw = v.h;
    this.camPitch = 0.16;
    this.audio.setMusicDuck(1);
    this.say(v.spec.name, 2.5);
  }

  private startExitVehicle() {
    const pl = this.player;
    const v = pl.inVeh;
    if (!v) return;
    if (Math.abs(v.vf) > 14) {
      this.exitVehicle(false);
      return;
    }
    const lx = Math.cos(v.h),
      lz = -Math.sin(v.h);
    const off = v.spec.W / 2 + 0.9;
    let tx = v.x + lx * off,
      tz = v.z + lz * off;
    if (this.world.grid.pointSolid(tx, tz, 0.5)) {
      tx = v.x - lx * off;
      tz = v.z - lz * off;
    }
    v.driver = "none";
    v.thr = 0;
    v.str = 0;
    v.hand = true;
    pl.inVeh = null;
    if (v.m.rider) v.m.rider.root.visible = false;
    this.audio.setMusicDuck(0);
    this.audio.setEngine(false, 0, 0, false);
    this.audio.horn(false);
    pl.vehAnim = {
      mode: "exit",
      veh: v,
      t: 0,
      dur: v.spec.kind === "car" ? 0.48 : 0.32,
      sx: v.x,
      sz: v.z,
      sh: v.h,
      tx,
      tz,
    };
  }

  private ejectDriver(v: Veh) {
    const pl = this.player;
    const rx = -Math.cos(v.h),
      rz = Math.sin(v.h);
    const was = v.driver;
    const ped = this.spawnPed(v.x - rx * 2.2, v.z - rz * 2.2, false);
    ped.state = "flee";
    ped.timer = 7;
    ped.fx = -rx;
    ped.fz = -rz;
    if (was === "cop") this.addCrime(2);
    else if (this.peds.some((p) => p.isCop && Math.hypot(p.x - pl.x, p.z - pl.z) < 60) || this.vehicles.some((o) => o.driver === "cop" && Math.hypot(o.x - pl.x, o.z - pl.z) < 80)) this.addCrime(1);
    this.say(was === "cop" ? "You stole a police car!" : "Carjacked!", 2.5);
    v.driver = "none";
  }

  private exitVehicle(forced = false) {
    const pl = this.player;
    const v = pl.inVeh;
    if (!v) return;
    const lx = Math.cos(v.h),
      lz = -Math.sin(v.h);
    const off = v.spec.W / 2 + 0.9;
    let x = v.x + lx * off,
      z = v.z + lz * off;
    if (this.world.grid.pointSolid(x, z, 0.5)) {
      x = v.x - lx * off;
      z = v.z - lz * off;
    }
    pl.x = x;
    pl.z = z;
    pl.h = v.h;
    pl.vx = v.vx * 0.4;
    pl.vz = v.vz * 0.4;
    pl.model.root.visible = true;
    v.driver = "none";
    v.thr = 0;
    v.str = 0;
    v.doorOpen = 0;
    pl.inVeh = null;
    pl.vehAnim = null;
    if (v.m.rider) v.m.rider.root.visible = false;
    this.audio.setMusicDuck(0);
    this.audio.setEngine(false, 0, 0, false);
    this.audio.horn(false);
    if (!forced && Math.abs(v.vf) > 14) this.hurtPlayer((Math.abs(v.vf) - 12) * 2);
  }

  private stepVehAnim(dt: number) {
    const pl = this.player;
    const anim = pl.vehAnim!;
    const v = anim.veh;
    if (v.remove || v.wreck) {
      v.doorOpen = 0;
      pl.vehAnim = null;
      pl.model.root.visible = true;
      pl.model.body.position.y = 0;
      return;
    }
    anim.t += dt;
    const u = clamp(anim.t / anim.dur, 0, 1);
    const m = pl.model;
    const smooth = (a: number, b: number, t: number) => {
      const k = clamp((t - a) / (b - a), 0, 1);
      return k * k * (3 - 2 * k);
    };

    if (anim.mode === "enter") {
      const lx = Math.cos(v.h),
        lz = -Math.sin(v.h);
      const off = v.spec.W / 2 + 0.82;
      const doorX = v.x + lx * off,
        doorZ = v.z + lz * off;
      if (v.spec.kind === "car") {
        if (u < 0.45) {
          const k = smooth(0, 0.45, u);
          pl.x = anim.sx + (doorX - anim.sx) * k;
          pl.z = anim.sz + (doorZ - anim.sz) * k;
          pl.h = Math.atan2(v.x - pl.x, v.z - pl.z);
          v.doorOpen = smooth(0.14, 0.45, u);
          pl.phase += dt * 10;
          m.legL.rotation.x = Math.sin(pl.phase) * 0.65;
          m.legR.rotation.x = -Math.sin(pl.phase) * 0.65;
          m.armL.rotation.x = -Math.sin(pl.phase) * 0.5;
          m.armR.rotation.x = u > 0.25 ? -0.9 : Math.sin(pl.phase) * 0.5;
          m.body.position.y = inDeepWater(pl.x, pl.z) ? -0.5 : 0;
          m.root.visible = true;
          if (anim.jacked && u > 0.3) {
            anim.jacked = false;
            this.ejectDriver(v);
          }
        } else if (u < 0.78) {
          const k = smooth(0.45, 0.78, u);
          pl.x = doorX + (v.x - doorX) * k;
          pl.z = doorZ + (v.z - doorZ) * k;
          pl.h = v.h;
          v.doorOpen = 1;
          m.body.position.y = -0.24 * k;
          m.legL.rotation.x = -0.9 * k;
          m.legR.rotation.x = -0.9 * k;
          m.armL.rotation.x = -0.7 * k;
          m.armR.rotation.x = -0.7 * k;
          m.root.visible = true;
        } else {
          m.root.visible = false;
          pl.x = v.x;
          pl.z = v.z;
          v.doorOpen = 1 - smooth(0.78, 1.0, u);
        }
      } else {
        // bike or jetski hop-on animation
        if (u < 0.52) {
          const k = smooth(0, 0.52, u);
          pl.x = anim.sx + (doorX - anim.sx) * k;
          pl.z = anim.sz + (doorZ - anim.sz) * k;
          pl.h = Math.atan2(v.x - pl.x, v.z - pl.z);
          m.body.position.y = v.spec.kind === "jetski" && inDeepWater(pl.x, pl.z) ? -0.65 * (1 - k) : 0;
          m.root.visible = true;
          if (anim.jacked && u > 0.35) {
            anim.jacked = false;
            this.ejectDriver(v);
          }
        } else {
          const k = smooth(0.52, 1.0, u);
          pl.x = doorX + (v.x - doorX) * k;
          pl.z = doorZ + (v.z - doorZ) * k;
          pl.h = v.h;
          m.body.position.y = Math.sin(k * Math.PI) * 0.48 + 0.15 * k;
          m.legL.rotation.x = -0.9 * k;
          m.legR.rotation.x = -0.5 * k;
          m.root.visible = true;
        }
      }
      m.root.position.set(pl.x, 0, pl.z);
      m.root.rotation.set(0, pl.h, 0);
      if (u >= 1) this.finishEnterVehicle(v);
    } else {
      // exit animation
      const lx = Math.cos(v.h),
        lz = -Math.sin(v.h);
      const off = v.spec.W / 2 + 0.9;
      let doorX = v.x + lx * off,
        doorZ = v.z + lz * off;
      if (this.world.grid.pointSolid(doorX, doorZ, 0.5)) {
        doorX = v.x - lx * off;
        doorZ = v.z - lz * off;
      }
      if (v.spec.kind === "car") {
        if (u < 0.25) {
          v.doorOpen = smooth(0, 0.25, u);
          m.root.visible = false;
          pl.x = v.x;
          pl.z = v.z;
        } else if (u < 0.78) {
          const k = smooth(0.25, 0.78, u);
          v.doorOpen = 1;
          m.root.visible = true;
          pl.x = v.x + (doorX - v.x) * k;
          pl.z = v.z + (doorZ - v.z) * k;
          pl.h = v.h;
          m.body.position.y = -0.22 * (1 - k);
          pl.phase += dt * 10;
          m.legL.rotation.x = Math.sin(pl.phase) * 0.55;
          m.legR.rotation.x = -Math.sin(pl.phase) * 0.55;
        } else {
          v.doorOpen = 1 - smooth(0.78, 1.0, u);
          m.root.visible = true;
          pl.x = doorX;
          pl.z = doorZ;
          m.body.position.y = 0;
        }
      } else {
        const k = smooth(0, 1, u);
        m.root.visible = true;
        pl.x = v.x + (doorX - v.x) * k;
        pl.z = v.z + (doorZ - v.z) * k;
        pl.h = v.h;
        m.body.position.y = Math.sin(k * Math.PI) * 0.42;
      }
      m.root.position.set(pl.x, 0, pl.z);
      m.root.rotation.set(0, pl.h, 0);
      if (u >= 1) {
        v.doorOpen = 0;
        pl.vehAnim = null;
        pl.vx = v.vx * 0.35;
        pl.vz = v.vz * 0.35;
        m.body.position.y = 0;
        if (inDeepWater(pl.x, pl.z)) this.audio.splash(0.45);
      }
    }
  }

  selectWeapon(id: WeaponId) {
    const pl = this.player;
    if (!pl.ownedWeapons[id]) {
      this.say(`Buy ${WEAPONS[id].name} at Ammu-Nation (Red marker on radar)!`, 2.5);
      return;
    }
    if (pl.weapon === id) return;
    pl.weapon = id;
    if (!pl.swimming) pl.model.setWeapon(id);
    this.say(`${WEAPONS[id].name} (${pl.ammoMap[id]})`, 2);
  }

  private updatePlayer(dt: number) {
    const pl = this.player;
    const k = this.keys;
    const kb = this.settings.keybinds;
    if (this.firstStep && this.pressed.has(kb.radio) && this.started) {
      this.cycleRadio();
    }
    if (pl.dead) {
      pl.deadT += dt;
      pl.fall = Math.min(1, pl.fall + dt * 3);
      pl.vx *= Math.exp(-5 * dt);
      pl.vz *= Math.exp(-5 * dt);
      pl.x += pl.vx * dt;
      pl.z += pl.vz * dt;
      const m = pl.model.root;
      m.position.set(pl.x, 0.12 * pl.fall, pl.z);
      m.rotation.set(-Math.PI / 2 * pl.fall, pl.h, 0);
      if (pl.deadT > 4) this.respawn();
      return;
    }
    // weapon switching
    if (this.started && this.firstStep && !pl.inVeh && !pl.vehAnim) {
      for (let i = 0; i < WEAPON_ORDER.length; i++) {
        if (this.pressed.has(`Digit${i + 1}`)) this.selectWeapon(WEAPON_ORDER[i]);
      }
      if (this.pressed.has("Tab")) {
        const owned = WEAPON_ORDER.filter((id) => pl.ownedWeapons[id]);
        if (owned.length > 1) {
          const nextIdx = (owned.indexOf(pl.weapon) + 1) % owned.length;
          this.selectWeapon(owned[nextIdx]);
        }
      }
    }
    if (pl.vehAnim) {
      this.zooming = false;
      this.scoped = false;
      this.stepVehAnim(dt);
      this.audio.setEngine(false, 0, 0, false);
      return;
    }
    // enter / exit
    if (this.started && this.firstStep && this.pressed.has(kb.vehicle)) {
      if (pl.inVeh) this.startExitVehicle();
      else {
        const v = this.nearestVehicle(pl.swimming ? 5.0 : 4.2);
        if (v) this.startEnterVehicle(v);
      }
    }
    const v = pl.inVeh;
    this.audio.horn(!!v && (k.has(kb.horn) || this.touchHorn) && this.started);
    if (v) {
      this.zooming = false;
      this.scoped = false;
      this.touchAim = false;
      pl.x = v.x;
      pl.y = v.y;
      pl.z = v.z;
      pl.h = v.h;
      pl.model.root.visible = false;
      const sr = Math.min(1, Math.abs(v.vf) / v.spec.maxSpeed);
      this.audio.setEngine(true, sr, Math.max(0, v.thr), v.spec.kind);
      // Tank Cannon OR Drive-By Shooting with Left Click
      pl.cd -= dt;
      if ((this.mouseDown || this.touchFire) && this.started && pl.cd <= 0) {
        if (v.spec.kind === "tank") {
          pl.cd = 1.1;
          const tYaw = v.h + v.turretYaw;
          const cp = Math.cos(clamp(this.camPitch, -0.35, 0.25));
          const sp = Math.sin(clamp(this.camPitch, -0.35, 0.25));
          const dx = Math.sin(tYaw) * cp;
          const dy = -sp;
          const dz = Math.cos(tYaw) * cp;
          const ox = v.x + Math.sin(tYaw) * 4.9;
          const oy = v.y + 1.85;
          const oz = v.z + Math.cos(tYaw) * 4.9;
          this.spawnRocket(ox, oy, oz, dx, dy, dz, 82, 1.8);
          this.audio.cannonShot();
          this.flashLight.position.set(ox, oy, oz);
          this.flashLight.intensity = 22;
          this.flashLight.color.set("#ffb860");
          this.flashT = 0.12;
          this.shake = Math.max(this.shake, 0.45);
          v.vx -= Math.sin(tYaw) * 2.5;
          v.vz -= Math.cos(tYaw) * 2.5;
        } else if (v.spec.kind === "heli" && v.spec.armed) {
          pl.cd = 0.28;
          const dx = Math.sin(v.h),
            dy = -0.18,
            dz = Math.cos(v.h);
          this.spawnRocket(v.x + dx * 3.2, v.y + 1.0, v.z + dz * 3.2, dx, dy, dz, 78, 1.0);
          this.audio.shot(0.8, "rpg");
        } else if (v.spec.kind !== "heli" && v.spec.kind !== "plane") {
          const driveByGun: WeaponId | null =
            pl.ownedWeapons.smg && pl.ammoMap.smg > 0 ? "smg" : pl.ammoMap.pistol > 0 ? "pistol" : null;
          if (driveByGun) {
            const w = WEAPONS[driveByGun];
            pl.cd = w.cd;
            pl.ammoMap[driveByGun]--;
            const cp = Math.cos(this.camPitch),
              sp = Math.sin(this.camPitch);
            const dx = Math.sin(this.camYaw) * cp;
            const dy = -sp;
            const dz = Math.cos(this.camYaw) * cp;
            const ox = v.x + dx * 1.1;
            const oy = v.y + 1.15;
            const oz = v.z + dz * 1.1;
            this.fireRay(ox, oy, oz, dx, dy, dz, w, false);
          }
        }
      }
      return;
    }
    // on foot or swimming
    const wasSwimming = pl.swimming;
    pl.swimming = inDeepWater(pl.x, pl.z) && pl.y <= 0.15;
    if (pl.swimming && !wasSwimming) {
      this.audio.splash(0.55);
      pl.y = 0;
      pl.vy = 0;
      pl.grounded = true;
      pl.model.setWeapon("none");
      this.say("Swimming — swim to a Jet Ski or back to the beach!", 3.5);
    } else if (!pl.swimming && wasSwimming) {
      pl.model.body.rotation.x = 0;
      pl.model.body.position.y = 0;
      pl.y = isOnPier(pl.x, pl.z) ? 0.45 : 0;
      pl.grounded = true;
      pl.model.setWeapon(pl.weapon);
    }

    // Spacebar Jump (on foot) + Stunt Ramp height
    const rm = this.world.rampHeight(pl.x, pl.z);
    const groundY = rm ? rm.y : isOnPier(pl.x, pl.z) ? 0.45 : 0;
    if (!pl.swimming && this.started && this.firstStep && this.pressed.has(kb.jump) && pl.grounded) {
      pl.vy = 8.4;
      pl.grounded = false;
      this.audio.footstep(true, isOnPier(pl.x, pl.z) ? "wood" : pl.x > 292 ? "sand" : "pavement");
    }
    if (!pl.swimming) {
      pl.vy -= 22 * dt;
      pl.y += pl.vy * dt;
      if (pl.y <= groundY && !inDeepWater(pl.x, pl.z)) {
        pl.y = groundY;
        pl.vy = 0;
        pl.grounded = true;
      } else if (pl.y <= 0 && inDeepWater(pl.x, pl.z)) {
        pl.y = 0;
        pl.vy = 0;
      }
    }

    this.zooming = !pl.swimming && (this.rmb || this.touchAim) && this.started;
    this.scoped = this.zooming && pl.weapon === "sniper";
    pl.model.root.visible = !this.scoped;

    const cyaw = this.camYaw;
    const fx = Math.sin(cyaw),
      fz = Math.cos(cyaw);
    const rx = -fz,
      rz = fx;
    const kbY = (k.has(kb.forward) || k.has("ArrowUp") ? 1 : 0) - (k.has(kb.backward) || k.has("ArrowDown") ? 1 : 0);
    const kbX = (k.has(kb.right) || k.has("ArrowRight") ? 1 : 0) - (k.has(kb.left) || k.has("ArrowLeft") ? 1 : 0);
    const iy = clamp(kbY + this.touchMoveY, -1, 1);
    const ix = clamp(kbX + this.touchMoveX, -1, 1);
    let dx = fx * iy + rx * ix,
      dz = fz * iy + rz * ix;
    const rawLen = Math.hypot(dx, dz);
    const mag = clamp(Math.hypot(ix, iy), 0, 1);
    const sprint = k.has(kb.sprint) || k.has("ShiftRight") || this.touchSprint;
    const baseSpeed = pl.swimming ? (sprint ? 6.0 : 3.8) : this.zooming ? 3.2 : sprint ? 8.2 : 4.8;
    const speed = baseSpeed * (rawLen > 0 ? mag : 0);
    if (rawLen > 0) {
      dx /= rawLen;
      dz /= rawLen;
    }
    const tvx = dx * speed,
      tvz = dz * speed;
    pl.vx += (tvx - pl.vx) * Math.min(1, dt * (pl.swimming ? 6 : 12));
    pl.vz += (tvz - pl.vz) * Math.min(1, dt * (pl.swimming ? 6 : 12));
    const sp = Math.hypot(pl.vx, pl.vz);
    pl.x += pl.vx * dt;
    pl.z += pl.vz * dt;
    const res = this.pushOut(pl.x, pl.z, 0.4);
    if (res.hit) {
      pl.x = res.x;
      pl.z = res.z;
    }
    pl.x = clamp(pl.x, BOUNDS.minX, BOUNDS.maxX);
    pl.z = clamp(pl.z, BOUNDS.minZ, BOUNDS.maxZ);

    // hit by vehicles
    for (const o of this.vehicles) {
      if (Math.abs(o.vf) < 4 || o.wreck) continue;
      const ddx = pl.x - o.x,
        ddz = pl.z - o.z;
      if (Math.abs(ddx) > 5 || Math.abs(ddz) > 5) continue;
      const ofx = Math.sin(o.h),
        ofz = Math.cos(o.h);
      const lf = ddx * ofx + ddz * ofz;
      const ll = ddx * -ofz + ddz * ofx;
      if (Math.abs(lf) < o.spec.L / 2 + 0.3 && Math.abs(ll) < o.spec.W / 2 + 0.35) {
        this.hurtPlayer(Math.abs(o.vf) * 1.8);
        pl.vx = o.vx * 0.9;
        pl.vz = o.vz * 0.9;
        o.vx *= 0.9;
        o.vz *= 0.9;
        this.audio.thud();
      }
    }

    // shooting (Left Click or J — Space is Jump)
    pl.cd -= dt;
    pl.aiming = Math.max(0, pl.aiming - dt);
    const wSpec = WEAPONS[pl.weapon];
    const ammo = pl.ammoMap[pl.weapon];
    const fire = !pl.swimming && (this.mouseDown || k.has(kb.fireKey) || this.touchFire);
    if (fire && pl.cd <= 0 && ammo > 0 && this.started) this.shoot();
    else if (fire && ammo <= 0 && pl.cd <= 0) {
      pl.cd = 0.5;
      this.say(`Out of ${wSpec.short} ammo!`, 1.5);
    }

    // facing & animation
    if (this.zooming || pl.aiming > 0) {
      pl.h += wrapAngle(this.camYaw - pl.h) * Math.min(1, dt * 18);
    } else if (sp > 0.5) {
      pl.h += wrapAngle(Math.atan2(pl.vx, pl.vz) - pl.h) * Math.min(1, dt * 14);
    }

    const m = pl.model;
    if (pl.swimming) {
      pl.phase += (sp * 1.8 + 1.8) * dt;
      const moving = sp > 0.6;
      m.body.rotation.x = moving ? 1.18 : 0.15;
      m.body.position.y = (moving ? -0.78 : -0.92) + Math.sin(this.t * 3.2) * 0.05;
      m.legL.rotation.x = Math.sin(pl.phase * 1.4) * (moving ? 0.7 : 0.35);
      m.legR.rotation.x = -Math.sin(pl.phase * 1.4) * (moving ? 0.7 : 0.35);
      m.armL.rotation.x = moving ? -Math.PI * 0.65 + Math.sin(pl.phase) * 0.8 : -0.5 + Math.sin(pl.phase) * 0.35;
      m.armR.rotation.x = moving ? -Math.PI * 0.65 - Math.sin(pl.phase) * 0.8 : -0.5 - Math.sin(pl.phase) * 0.35;
      pl.splashT -= dt;
      if (moving && pl.splashT <= 0) {
        pl.splashT = 0.18;
        this.emit(this.smoke, pl.x + rnd(-0.3, 0.3), -0.35, pl.z + rnd(-0.3, 0.3), rnd(-0.8, 0.8), rnd(0.5, 1.3), rnd(-0.8, 0.8), 0.6, 0.4, 1.4, 0.55, "#dff9ff");
      }
    } else {
      m.body.rotation.x = 0;
      m.body.position.y = 0;
      if (!pl.grounded) {
        m.legL.rotation.x = -0.5;
        m.legR.rotation.x = 0.38;
        m.armL.rotation.x = -0.65;
        m.armR.rotation.x = pl.aiming > 0 || this.zooming ? -1.45 - this.camPitch * 0.7 : -0.65;
      } else {
        pl.phase += sp * dt * 2.6;
        const amp = sp > 6 ? 1.0 : 0.6;
        const mv = Math.min(1, sp / 3);
        m.legL.rotation.x = Math.sin(pl.phase) * amp * mv;
        m.legR.rotation.x = -Math.sin(pl.phase) * amp * mv;
        m.armL.rotation.x = -Math.sin(pl.phase) * amp * 0.8 * mv;
        m.armR.rotation.x = pl.aiming > 0 || this.zooming ? -1.45 - this.camPitch * 0.7 : Math.sin(pl.phase) * amp * 0.8 * mv;
        if (sp > 0.9) {
          const stepIdx = Math.floor(pl.phase / Math.PI);
          if (stepIdx !== pl.lastStepIdx) {
            pl.lastStepIdx = stepIdx;
            const surf = isOnPier(pl.x, pl.z) ? "wood" : pl.x > 292 ? "sand" : "pavement";
            this.audio.footstep(sprint, surf);
          }
        }
      }
    }
    m.root.position.set(pl.x, pl.y, pl.z);
    m.root.rotation.set(0, pl.h, 0);
    this.audio.setEngine(false, 0, 0, false);
  }

  private shoot() {
    const pl = this.player;
    const w = WEAPONS[pl.weapon];
    pl.cd = w.cd;
    pl.ammoMap[pl.weapon]--;
    pl.aiming = 0.65;
    pl.h = this.camYaw;

    // Aim direction from camera yaw & pitch
    const cy = Math.sin(this.camYaw),
      cz = Math.cos(this.camYaw);
    const cp = Math.cos(this.camPitch),
      sp = Math.sin(this.camPitch);
    let camDirX = cy * cp;
    let camDirY = -sp;
    let camDirZ = cz * cp;

    // Gentle hip-fire auto-aim when not zooming & not scoped
    if (!this.zooming && !w.explosive) {
      let best: Ped | null = null;
      let bs = 1e9;
      for (const p of this.peds) {
        if (p.state === "dead") continue;
        const dx = p.x - pl.x,
          dz = p.z - pl.z;
        const d = Math.hypot(dx, dz);
        if (d > 42) continue;
        const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - this.camYaw));
        if (ang > 0.35) continue;
        const score = d + ang * 30 - (p.isCop ? 8 : 0);
        if (score < bs) {
          bs = score;
          best = p;
        }
      }
      if (best) {
        const dx = best.x - pl.x,
          dz = best.z - pl.z;
        const d = Math.hypot(dx, dz) || 1;
        pl.h = Math.atan2(dx, dz);
        camDirX = dx / d;
        camDirZ = dz / d;
        camDirY = 0;
      }
    }

    const baseY = isOnPier(pl.x, pl.z) ? 1.8 : 1.38;
    const ox = pl.x + Math.sin(pl.h) * 0.72;
    const oy = baseY;
    const oz = pl.z + Math.cos(pl.h) * 0.72;

    // If zooming with 3rd-person shoulder cam, trace camera ray first so shot hits exact crosshair target
    let dirx = camDirX,
      diry = camDirY,
      dirz = camDirZ;
    if (this.zooming && !this.scoped) {
      const cpos = this.camera.position;
      let tx = cpos.x + camDirX * w.range;
      let ty = cpos.y + camDirY * w.range;
      let tz = cpos.z + camDirZ * w.range;
      for (let s = 2.0; s < w.range; s += 1.0) {
        const x = cpos.x + camDirX * s;
        const y = cpos.y + camDirY * s;
        const z = cpos.z + camDirZ * s;
        if (y <= 0.08 || this.world.grid.pointSolid(x, z, 0, y)) {
          tx = x;
          ty = y;
          tz = z;
          break;
        }
        let found = false;
        for (const p of this.peds) {
          if (p.state === "dead" || y > 1.85 || y < 0) continue;
          if ((p.x - x) ** 2 + (p.z - z) ** 2 < 0.5) {
            tx = p.x;
            ty = 1.25;
            tz = p.z;
            found = true;
            break;
          }
        }
        if (found) break;
        for (const v of this.vehicles) {
          if (y > 2.2 || y < 0) continue;
          const dx = x - v.x,
            dz = z - v.z;
          if (dx * dx + dz * dz < (v.spec.W * 0.7) ** 2) {
            tx = x;
            ty = y;
            tz = z;
            found = true;
            break;
          }
        }
        if (found) break;
      }
      const vx = tx - ox,
        vy = ty - oy,
        vz = tz - oz;
      const vl = Math.hypot(vx, vy, vz) || 1;
      dirx = vx / vl;
      diry = vy / vl;
      dirz = vz / vl;
    }

    const spread = this.scoped ? 0 : this.zooming ? w.spread * 0.35 : w.spread;
    if (spread > 0) {
      dirx += (Math.random() - 0.5) * spread;
      diry += (Math.random() - 0.5) * spread * 0.6;
      dirz += (Math.random() - 0.5) * spread;
      const dl = Math.hypot(dirx, diry, dirz) || 1;
      dirx /= dl;
      diry /= dl;
      dirz /= dl;
    }

    if (w.melee) {
      this.audio.katanaSwing();
      pl.model.armR.rotation.x = -2.2;
      for (const p of this.peds) {
        if (p.state === "dead") continue;
        const dx = p.x - pl.x,
          dz = p.z - pl.z;
        const d = Math.hypot(dx, dz);
        if (d < w.range && Math.abs(wrapAngle(Math.atan2(dx, dz) - pl.h)) < 1.1) {
          p.hp -= w.damage;
          this.emit(this.fire, p.x, pl.y + 1.2, p.z, 0, 0.8, 0, 0.2, 0.7, 0.1, 1, "#ff3a4a");
          if (p.hp <= 0) this.killPed(p, Math.sin(pl.h) * 4, Math.cos(pl.h) * 4, true);
        }
      }
      return;
    }

    if (w.thrown) {
      this.spawnGrenade(ox, oy + 0.15, oz, dirx, diry, dirz);
      this.audio.katanaSwing();
      return;
    }

    if (w.explosive) {
      this.spawnRocket(ox, oy + 0.08, oz, dirx, diry, dirz);
      this.audio.shot(1, "rpg");
      this.flashLight.position.set(ox, oy + 0.2, oz);
      this.flashLight.intensity = 10;
      this.flashLight.color.set("#ff9a40");
      this.flashT = 0.09;
      this.shake = Math.max(this.shake, 0.14);
      for (let i = 0; i < 6; i++) this.emit(this.smoke, ox, oy, oz, -dirx * 3 + rnd(-1, 1), rnd(0, 1.5), -dirz * 3 + rnd(-1, 1), 0.45, 0.4, 1.2, 0.5, "#cccccc");
      for (const p of this.peds) {
        if (p.state !== "dead" && !p.isCop && Math.hypot(p.x - pl.x, p.z - pl.z) < 40 && p.state !== "flee") this.scare(p, pl.x, pl.z);
      }
      if (this.wanted === 0 && Math.random() < 0.2) this.addCrime(1);
      return;
    }

    this.fireRay(ox, oy, oz, dirx, diry, dirz, w, true);
  }

  private fireRay(ox: number, oy: number, oz: number, dirx: number, diry: number, dirz: number, w: (typeof WEAPONS)[WeaponId], applyShake: boolean) {
    const pl = this.player;
    let ex = ox + dirx * w.range;
    let ey = oy + diry * w.range;
    let ez = oz + dirz * w.range;
    let hitDone = false;
    const stepSize = w.id === "sniper" ? 0.5 : 0.6;
    for (let s = 0.8; s < w.range && !hitDone; s += stepSize) {
      const x = ox + dirx * s;
      const y = oy + diry * s;
      const z = oz + dirz * s;
      if (y <= 0.05 || this.world.grid.pointSolid(x, z, 0, y)) {
        ex = x;
        ey = Math.max(0.08, y);
        ez = z;
        this.emit(this.fire, x, ey, z, 0, 0.5, 0, 0.2, 0.5, 0.1, 1, "#ffe9a0");
        break;
      }
      if (y >= 0 && y <= 1.95) {
        for (const p of this.peds) {
          if (p.state === "dead") continue;
          if (Math.abs(p.x - x) > 0.7 || Math.abs(p.z - z) > 0.7) continue;
          if ((p.x - x) ** 2 + (p.z - z) ** 2 < 0.48) {
            p.hp -= w.damage;
            ex = x;
            ey = y;
            ez = z;
            hitDone = true;
            this.emit(this.fire, x, y, z, 0, 0.5, 0, 0.25, 0.6, 0.1, 1, "#ff3a4a");
            if (p.hp <= 0) this.killPed(p, dirx * 3.5, dirz * 3.5, true);
            else {
              if (p.isCop) {
                this.addCrime(2);
                p.state = "chase";
              } else this.scare(p, pl.x, pl.z);
            }
            break;
          }
        }
      }
      if (hitDone) break;
      if (y >= 0 && y <= 2.3) {
        for (const v of this.vehicles) {
          if (v === pl.inVeh) continue;
          if (Math.abs(v.x - x) > 4 || Math.abs(v.z - z) > 4) continue;
          const dx = x - v.x,
            dz = z - v.z;
          const fx = Math.sin(v.h),
            fz = Math.cos(v.h);
          const lf = dx * fx + dz * fz,
            ll = dx * -fz + dz * fx;
          if (Math.abs(lf) < v.spec.L / 2 && Math.abs(ll) < v.spec.W / 2) {
            if (!v.wreck) {
              this.damageVeh(v, w.id === "sniper" ? 55 : w.damage * 0.28);
              if (v.isCop) this.addCrime(1);
            }
            ex = x;
            ey = y;
            ez = z;
            hitDone = true;
            for (let i = 0; i < 3; i++) this.emit(this.fire, x, y, z, rnd(-2, 2), rnd(0, 2), rnd(-2, 2), 0.2, 0.4, 0.1, 1, "#ffe070");
            break;
          }
        }
      }
    }
    if (!this.scoped) this.tracer(ox, oy, oz, ex, ey, ez);
    this.audio.shot(1, w.id);
    this.flashLight.position.set(ox, oy + 0.2, oz);
    this.flashLight.intensity = w.id === "sniper" ? 10 : 6;
    this.flashLight.color.set("#ffd080");
    this.flashT = 0.06;
    if (applyShake) this.shake = Math.max(this.shake, w.id === "sniper" ? 0.14 : w.id === "ak47" ? 0.05 : 0.03);
    for (const p of this.peds) {
      if (p.state !== "dead" && !p.isCop && Math.hypot(p.x - pl.x, p.z - pl.z) < 30 && p.state !== "flee") this.scare(p, pl.x, pl.z);
    }
    if (this.wanted === 0 && Math.random() < 0.08) this.addCrime(1);
  }

  /* ------------------------------------------------------------------ */
  /* world management                                                    */
  /* ------------------------------------------------------------------ */

  private manage(dt: number) {
    const pl = this.player;
    // traffic
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.7;
      const traffic = this.vehicles.filter((v) => v.driver === "npc").length;
      if (traffic < 26) this.spawnTraffic(false);
    }
    this.pedSpawnT -= dt;
    if (this.pedSpawnT <= 0) {
      this.pedSpawnT = 0.35;
      const walkers = this.peds.filter((p) => !p.isCop && p.state !== "dead").length;
      if (walkers < 55) this.spawnWalker(false);
    }
    // police + SWAT (4★) + Police Chopper (5★)
    if (this.wanted > 0 && !pl.dead) {
      this.copTimer -= dt;
      this.roadblockT -= dt;
      const desired = [0, 2, 3, 5, 7, 9][this.wanted];
      const active = this.vehicles.filter((v) => v.driver === "cop").length;
      if (active < desired && this.copTimer <= 0) {
        this.copTimer = this.wanted >= 4 ? 1.5 : 2.2;
        this.spawnTraffic(false, true);
      }
      if (this.wanted >= 4 && this.roadblockT <= 0) {
        this.roadblockT = 10;
        const fx = Math.sin(pl.h),
          fz = Math.cos(pl.h);
        const bx = clamp(pl.x + fx * 65, -260, 260);
        const bz = clamp(pl.z + fz * 65, -260, 260);
        if (!this.world.grid.pointSolid(bx, bz, 3)) {
          const swat = this.spawnPed(bx, bz, true);
          swat.hp = 135;
          swat.speed = 5.6;
          swat.state = "chase";
        }
      }
      if (this.policeHeli) {
        if (this.wanted >= 5) {
          this.policeHeli.active = true;
          this.policeHeli.mesh.root.visible = true;
          const a = this.t * 0.55;
          const tx = pl.x + Math.cos(a) * 32;
          const tz = pl.z + Math.sin(a) * 32;
          this.policeHeli.x += (tx - this.policeHeli.x) * Math.min(1, dt * 1.6);
          this.policeHeli.z += (tz - this.policeHeli.z) * Math.min(1, dt * 1.6);
          this.policeHeli.y = 32;
          this.policeHeli.h = Math.atan2(pl.x - this.policeHeli.x, pl.z - this.policeHeli.z);
          const pm = this.policeHeli.mesh;
          pm.root.position.set(this.policeHeli.x, this.policeHeli.y, this.policeHeli.z);
          pm.root.rotation.y = this.policeHeli.h;
          if (pm.rotorMain) pm.rotorMain.rotation.y += dt * 28;
          if (pm.rotorTail) pm.rotorTail.rotation.x += dt * 34;
          this.policeHeli.shootT -= dt;
          if (this.policeHeli.shootT <= 0) {
            this.policeHeli.shootT = 0.65;
            this.tracer(this.policeHeli.x, this.policeHeli.y - 0.5, this.policeHeli.z, pl.x + rnd(-2.5, 2.5), pl.y + 1, pl.z + rnd(-2.5, 2.5));
            this.audio.shot(0.35, "smg");
            if (Math.random() < 0.28) this.hurtPlayer(rnd(4, 7));
          }
        } else if (this.policeHeli.active) {
          this.policeHeli.active = false;
          this.policeHeli.mesh.root.visible = false;
        }
      }
      // seen logic
      let seen = this.wanted >= 5;
      for (const v of this.vehicles) if (v.driver === "cop" && Math.hypot(v.x - pl.x, v.z - pl.z) < 75) seen = true;
      for (const p of this.peds) if (p.isCop && p.state === "chase" && Math.hypot(p.x - pl.x, p.z - pl.z) < 60) seen = true;
      this.flashStars = seen;
      if (seen) this.lastCopSeen = this.t;
      else if (this.t - this.lastCopSeen > 14) {
        this.lastCopSeen = this.t;
        this.wanted--;
        const thr = [0, 1, 2, 5, 9, 14];
        this.crimePts = thr[this.wanted];
        if (this.wanted === 0) {
          this.crimePts = 0;
          this.clearWanted();
          this.say("The cops have lost you.", 3);
        }
      }
    } else {
      this.flashStars = false;
      if (this.policeHeli?.active) {
        this.policeHeli.active = false;
        this.policeHeli.mesh.root.visible = false;
      }
    }
    // siren
    let sv = 0;
    for (const v of this.vehicles) {
      if (v.isCop && !v.wreck && (v.driver === "cop" || v.officers > 0) && this.wanted > 0) {
        const d = Math.hypot(v.x - pl.x, v.z - pl.z);
        sv = Math.max(sv, 1 - d / 140);
      }
    }
    this.audio.setSiren(Math.max(0, sv));
    // Day-Night Cycle progression
    this.clockMin += dt * 0.45;
    const hr = (this.clockMin % 1440) / 60;
    this.dayFactor = clamp(0.5 - 0.5 * Math.cos((hr / 24) * Math.PI * 2), 0, 1);
    const sunset = Math.max(0, 1 - Math.abs(hr - 18) / 3) + Math.max(0, 1 - Math.abs(hr - 6) / 3);
    const dayCol = new THREE.Color("#fff4dc");
    const sunsetCol = new THREE.Color("#ffae78");
    const nightCol = new THREE.Color("#3b4488");
    this.sun.color.copy(nightCol).lerp(dayCol, this.dayFactor).lerp(sunsetCol, clamp(sunset * 0.7, 0, 0.7));
    this.sun.intensity = 0.4 + this.dayFactor * 1.9;
    this.hemi.intensity = 0.48 + this.dayFactor * 0.85;
    const fogDay = new THREE.Color("#a8d8ff");
    const fogSunset = new THREE.Color("#ffc0a8");
    const fogNight = new THREE.Color("#140b2e");
    (this.scene.fog as THREE.Fog).color.copy(fogNight).lerp(fogDay, this.dayFactor).lerp(fogSunset, clamp(sunset * 0.85, 0, 0.85));
    // Player car headlights at night
    const pv = pl.inVeh;
    if (pv && this.dayFactor < 0.55) {
      this.headLight.position.set(pv.x + Math.sin(pv.h) * 6, pv.y + 1.2, pv.z + Math.cos(pv.h) * 6);
      this.headLight.intensity = (0.55 - this.dayFactor) * 45;
    } else {
      this.headLight.intensity = 0;
    }
  }

  /* ------------------------------------------------------------------ */
  /* camera                                                              */
  /* ------------------------------------------------------------------ */

  private updateCamera(dt: number) {
    const pl = this.player;
    const cam = this.camera;
    if (!this.started) {
      const a = this.t * 0.08 + 1.2;
      const cx = 240,
        cz = 10;
      this.camPos.set(cx + Math.sin(a) * 85, 32 + Math.sin(this.t * 0.2) * 4, cz + Math.cos(a) * 85);
      cam.position.copy(this.camPos);
      cam.lookAt(cx, 8, cz);
      cam.fov = 60;
      cam.updateProjectionMatrix();
      return;
    }
    const v = pl.inVeh;
    const fx = Math.sin(this.camYaw),
      fz = Math.cos(this.camYaw);
    const rx = -fz,
      rz = fx;
    const k = this.keys;
    const rot = (k.has("KeyE") ? 1 : 0) - (k.has("KeyQ") ? 1 : 0);

    // Sniper scope first-person camera
    if (this.scoped && !v) {
      const eyeY = pl.y + 1.58;
      const cp = Math.cos(this.camPitch),
        sp = Math.sin(this.camPitch);
      const ex = pl.x + fx * 0.35;
      const ez = pl.z + fz * 0.35;
      const shx = (Math.random() - 0.5) * this.shake * 0.3;
      const shy = (Math.random() - 0.5) * this.shake * 0.3;
      this.shake *= Math.exp(-dt * 6);
      this.camPos.set(ex + shx, eyeY + shy, ez);
      cam.position.copy(this.camPos);
      cam.lookAt(ex + fx * cp * 80, eyeY - sp * 80, ez + fz * cp * 80);
      const targetFov = clamp(62 / this.sniperZoom, 4.5, 32);
      cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 12);
      cam.updateProjectionMatrix();
      return;
    }

    let tx = pl.x,
      tz = pl.z,
      ty = pl.swimming ? 0.5 : pl.y + 1.5,
      dist: number,
      shoulder = 0;

    if (this.touchCamT > 0) this.touchCamT = Math.max(0, this.touchCamT - dt);
    if (v) {
      const bike = v.spec.kind === "bike" || v.spec.kind === "jetski";
      const big = v.spec.kind === "heli" || v.spec.kind === "tank" || v.spec.kind === "boat";
      dist = (bike ? 6.5 : big ? 12.5 : 9) + Math.abs(v.vf) * 0.045;
      ty = v.y + (bike ? 1.3 : v.spec.kind === "heli" ? 2.2 : 1.25);
      if (rot !== 0) this.camOffset = clamp(this.camOffset - rot * dt * 2.2, -3.2, 3.2);
      else if (!this.rmb && !this.pointerLocked && this.touchCamT <= 0) this.camOffset *= Math.exp(-dt * 2.5);
      const back = k.has("KeyC") ? Math.PI : 0;
      const target = v.h + this.camOffset + back;
      const rate = v.spec.kind === "tank" ? 1.5 : 3.0 + Math.min(4, Math.abs(v.vf) * 0.12);
      if (v.spec.kind !== "tank" || (!this.pointerLocked && this.touchCamT <= 0)) {
        this.camYaw += wrapAngle(target - this.camYaw) * Math.min(1, dt * rate);
      }
      tx = v.x;
      tz = v.z;
    } else if (this.zooming) {
      dist = 2.6;
      shoulder = 0.65;
      ty = isOnPier(pl.x, pl.z) ? 1.95 : 1.52;
      this.camYaw -= rot * dt * 1.4;
    } else {
      dist = 5.8;
      this.camYaw -= rot * dt * 2.2;
    }
    if (!this.zooming) dist *= this.camZoom;

    const cp = Math.cos(this.camPitch),
      sp = Math.sin(this.camPitch);
    const sxOff = rx * shoulder,
      szOff = rz * shoulder;
    // obstruction
    let allowed = dist;
    for (let s = 0.15; s <= 1.0; s += 0.1) {
      const sx = tx + sxOff - fx * cp * dist * s,
        sz = tz + szOff - fz * cp * dist * s;
      if (this.world.grid.pointSolid(sx, sz, 0.55)) {
        allowed = Math.max(1.6, dist * (s - 0.1));
        break;
      }
    }
    if (allowed < this.camDist) this.camDist = allowed;
    else this.camDist += (allowed - this.camDist) * Math.min(1, dt * (this.zooming ? 12 : 4));
    const d = this.camDist;
    const shx = (Math.random() - 0.5) * this.shake,
      shy = (Math.random() - 0.5) * this.shake;
    this.shake *= Math.exp(-dt * 6);
    const camY = Math.max(0.35, ty + sp * d + (v ? 1.4 : 0.75) + shy);
    this.camPos.set(tx + sxOff - fx * cp * d + shx, camY, tz + szOff - fz * cp * d);
    cam.position.copy(this.camPos);
    cam.lookAt(tx + sxOff + fx * cp * 12, ty - sp * 12 + 0.15, tz + szOff + fz * cp * 12);

    const wSpec = WEAPONS[pl.weapon];
    const targetFov = this.zooming
      ? wSpec.zoomFov
      : 62 + (v ? Math.min(14, (Math.abs(v.vf) / v.spec.maxSpeed) * 16) : 0);
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * (this.zooming ? 10 : 4));
    cam.updateProjectionMatrix();
  }

  /* ------------------------------------------------------------------ */
  /* radar & hud                                                         */
  /* ------------------------------------------------------------------ */

  private updateLandmarks(dt: number) {
    if (this.barCd > 0) this.barCd -= dt;
    const pl = this.player;
    if (pl.inVeh || pl.dead) return;
    if (this.barCd <= 0) {
      for (const bar of BARS) {
        if (Math.hypot(pl.x - bar.x, pl.z - bar.z) < 3.4) {
          this.barCd = 4;
          if (pl.hp >= 100) {
            this.say(`${bar.name}: Full health! Enjoy the neon vibes.`, 2.5);
          } else if (pl.money >= 25) {
            pl.money -= 25;
            pl.hp = Math.min(100, pl.hp + 35);
            this.audio.drink();
            this.say(`${bar.name}: Vice Cocktail +35 HP (-$25)`, 3);
          } else {
            this.say(`${bar.name}: Drinks cost $25!`, 2.5);
          }
          break;
        }
      }
      if (Math.hypot(pl.x - HOSPITAL.x, pl.z - HOSPITAL.z) < 3.6 && pl.hp < 100) {
        this.barCd = 5;
        pl.hp = 100;
        this.audio.pickup();
        this.say(`${HOSPITAL.name}: Health fully restored!`, 3);
      }
    }
    const nearW = Math.hypot(pl.x - WARDROBE.x, pl.z - WARDROBE.z) < 3.2;
    if (nearW && !this.inWardrobe) {
      this.inWardrobe = true;
      this.openShop("wardrobe");
    } else if (!nearW) {
      this.inWardrobe = false;
    }
  }

  toggleSideJob() {
    const pl = this.player;
    const v = pl.inVeh;
    if (this.job.active) {
      this.job.active = false;
      this.jobMarker.visible = false;
      this.say("Side Job cancelled.", 2.5);
      this.emitHud();
      return;
    }
    if (!v) return;
    if (v.spec.taxi) {
      this.job.kind = "taxi";
      this.job.streak = 0;
      this.startNextJobStep();
      this.say("Taxi Driver Job started! Pick up the fare.", 3.5);
    } else if (v.spec.police || v.spec.kind === "tank") {
      this.job.kind = "vigilante";
      this.job.streak = 0;
      this.startNextJobStep();
      this.say("Vigilante Mission started! Eliminate the suspect.", 3.5);
    } else if (v.spec.kind === "bike") {
      this.job.kind = "pizza";
      this.job.streak = 0;
      this.startNextJobStep();
      this.say("Pizza Express Job started! Deliver before time runs out!", 3.5);
    }
  }

  private startNextJobStep() {
    const [rx, rz] = this.pickRoadSpot(75, 220);
    this.job.active = true;
    this.job.stage = 0;
    this.job.x = rx;
    this.job.z = rz;
    this.job.timer = 55;
    this.jobMarker.position.set(rx, 0.2, rz);
    this.jobMarker.visible = true;
    if (this.job.kind === "vigilante") {
      const crim = this.spawnPed(rx, rz, false);
      crim.model.setWeapon("pistol");
      crim.hostile = true;
      crim.state = "chase";
      crim.hp = 120;
      this.job.target = crim;
    } else {
      this.job.target = null;
    }
  }

  private updateSideJob(dt: number) {
    if (!this.job.active) return;
    const pl = this.player;
    if (pl.dead || !pl.inVeh) {
      this.job.active = false;
      this.jobMarker.visible = false;
      return;
    }
    this.jobMarker.rotation.y += dt * 1.4;
    this.job.timer -= dt;
    if (this.job.timer <= 0) {
      this.job.active = false;
      this.jobMarker.visible = false;
      this.showBanner("JOB FAILED", "wasted", "Time expired!", 2.5);
      return;
    }
    if (this.job.kind === "vigilante") {
      const tg = this.job.target;
      if (!tg || tg.state === "dead" || tg.gone) {
        this.job.streak++;
        const reward = 200 + this.job.streak * 100;
        pl.money += reward;
        this.stats.jobsDone++;
        this.audio.pickup();
        this.showBanner("SUSPECT ELIMINATED!", "passed", `+$${reward}`, 2.5);
        this.startNextJobStep();
        return;
      }
      this.job.x = tg.x;
      this.job.z = tg.z;
      this.jobMarker.position.set(tg.x, 0.2, tg.z);
    } else {
      const d = Math.hypot(pl.x - this.job.x, pl.z - this.job.z);
      if (d < 6.5) {
        if (this.job.kind === "taxi" && this.job.stage === 0) {
          this.job.stage = 1;
          const [dx, dz] = this.pickRoadSpot(90, 240);
          this.job.x = dx;
          this.job.z = dz;
          this.job.timer = 60;
          this.jobMarker.position.set(dx, 0.2, dz);
          this.audio.pickup();
          this.say("Passenger picked up! Drive to drop-off!", 3);
        } else {
          this.job.streak++;
          const reward = (this.job.kind === "taxi" ? 180 : 160) + this.job.streak * 40;
          pl.money += reward;
          this.stats.jobsDone++;
          this.audio.pickup();
          this.showBanner(this.job.kind === "taxi" ? "FARE COMPLETE!" : "PIZZA DELIVERED!", "passed", `+$${reward}`, 2.5);
          this.startNextJobStep();
        }
      }
    }
  }

  private updateWeather(dt: number) {
    this.weatherT -= dt;
    if (this.weatherT <= 0) {
      this.weatherT = rnd(70, 120);
      const r = Math.random();
      this.weather = r < 0.62 ? "clear" : r < 0.85 ? "rain" : "storm";
    }
    const raining = this.weather === "rain" || this.weather === "storm";
    this.rainMesh.visible = raining;
    if (raining) {
      const cx = this.camera.position.x,
        cy = this.camera.position.y,
        cz = this.camera.position.z;
      const arr = this.rainPos;
      for (let i = 0; i < arr.length; i += 6) {
        if (arr[i + 1] <= 0 || Math.abs(arr[i] - cx) > 38 || Math.abs(arr[i + 2] - cz) > 38) {
          const rx = cx + rnd(-34, 34);
          const rz = cz + rnd(-34, 34);
          const ry = Math.max(4, cy + rnd(8, 26));
          arr[i] = rx;
          arr[i + 1] = ry;
          arr[i + 2] = rz;
          arr[i + 3] = rx - 0.12;
          arr[i + 4] = ry - 1.3;
          arr[i + 5] = rz - 0.08;
        } else {
          const dy = 34 * dt;
          arr[i + 1] -= dy;
          arr[i + 4] -= dy;
        }
      }
      this.rainMesh.geometry.attributes.position.needsUpdate = true;
    }
    if (this.weather === "storm") {
      this.lightningT -= dt;
      if (this.lightningT <= 0) {
        this.lightningT = rnd(7, 16);
        this.flashLight.position.set(this.player.x, 45, this.player.z);
        this.flashLight.color.set("#d8f0ff");
        this.flashLight.intensity = 28;
        this.flashT = 0.14;
        this.audio.thunder();
      }
    }
  }

  private updateHydrants(dt: number) {
    const pl = this.player;
    for (const h of this.world.hydrants) {
      if (!h.broken) {
        let hit = !pl.inVeh && Math.hypot(pl.x - h.x, pl.z - h.z) < 0.85 && Math.hypot(pl.vx, pl.vz) > 4;
        if (!hit) {
          for (const v of this.vehicles) {
            if (!v.wreck && Math.hypot(v.x - h.x, v.z - h.z) < 2.2) {
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          h.broken = true;
          h.sprayT = 6.5;
          h.mesh.visible = false;
          this.audio.splash(0.6);
        }
      } else if (h.sprayT > 0) {
        h.sprayT -= dt;
        if (Math.random() < dt * 45) {
          this.emit(this.smoke, h.x + rnd(-0.2, 0.2), 0.3, h.z + rnd(-0.2, 0.2), rnd(-1.5, 1.5), rnd(7, 11), rnd(-1.5, 1.5), 0.55, 0.45, 1.6, 0.65, "#cff5ff");
        }
      }
    }
  }

  private updateTurfs(dt: number) {
    const ownedCount = Object.values(this.ownedTurfs).filter(Boolean).length;
    if (ownedCount > 0) {
      this.turfIncomeT -= dt;
      if (this.turfIncomeT <= 0) {
        this.turfIncomeT = 45;
        const inc = ownedCount * 200;
        this.player.money += inc;
        this.audio.pickup();
        this.say(`Gang Turf Income: +$${inc} (${ownedCount} turfs)`, 3.5);
      }
    }
    const pl = this.player;
    if (pl.dead) return;
    if (this.activeTurfId) {
      const alive = this.turfEnemies.filter((p) => p.state !== "dead" && !p.gone);
      if (alive.length === 0) {
        const gt = GANG_TURFS.find((t) => t.id === this.activeTurfId);
        this.ownedTurfs[this.activeTurfId] = true;
        this.activeTurfId = "";
        this.turfEnemies = [];
        this.player.money += 600;
        this.saveGame();
        this.audio.stinger(true);
        this.showBanner("TURF CAPTURED!", "passed", `${gt?.name ?? "District"} · +$600`, 3.5);
      }
      return;
    }
    for (const gt of GANG_TURFS) {
      if (this.ownedTurfs[gt.id]) continue;
      if (Math.hypot(pl.x - gt.x, pl.z - gt.z) < gt.r * 0.72) {
        this.activeTurfId = gt.id;
        this.turfEnemies = [];
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const gp = this.spawnPed(gt.x + Math.cos(a) * 14, gt.z + Math.sin(a) * 14, false);
          gp.model.setWeapon("smg");
          gp.hostile = true;
          gp.state = "chase";
          gp.hp = 85;
          this.turfEnemies.push(gp);
        }
        this.say(`Turf War! Eliminate ${gt.gang} to capture ${gt.name}!`, 4);
        break;
      }
    }
  }

  private updateBusted(dt: number) {
    const pl = this.player;
    if (pl.dead || this.wanted <= 0) {
      this.bustedT = 0;
      return;
    }
    const slowOrFoot = !pl.inVeh || Math.abs(pl.inVeh.vf) < 2.2;
    let copNear = false;
    if (slowOrFoot) {
      for (const p of this.peds) {
        if (p.isCop && p.state !== "dead" && Math.hypot(p.x - pl.x, p.z - pl.z) < 3.4) {
          copNear = true;
          break;
        }
      }
    }
    if (copNear && !this.mouseDown && !this.touchFire) {
      this.bustedT += dt;
      if (this.bustedT >= 2.2) {
        this.bustedT = 0;
        this.stats.busted++;
        if (pl.inVeh) this.exitVehicle(true);
        this.clearWanted();
        const fine = Math.min(pl.money, Math.max(100, Math.floor(pl.money * 0.1)));
        pl.money = Math.max(0, pl.money - fine);
        pl.x = POLICE_STATION.x;
        pl.z = POLICE_STATION.z + 6;
        pl.y = 0;
        pl.vx = pl.vy = pl.vz = 0;
        this.showBanner("BUSTED!", "wasted", fine > 0 ? `-$${fine} Bail` : "Released", 3.5);
        this.audio.stinger(false);
      }
    } else {
      this.bustedT = Math.max(0, this.bustedT - dt * 2);
    }
  }

  private drawRadar() {
    const g = this.rctx;
    const S = this.radar.width;
    const R = S / 2;
    const pl = this.player;
    const zoom = pl.inVeh ? S / 340 : S / 245;
    const yaw = this.camYaw;
    const theta = -Math.PI + yaw;
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath();
    if (this.settings.minimapShape === "round") g.arc(R, R, R - 4, 0, Math.PI * 2);
    else g.rect(4, 4, S - 8, S - 8);
    g.clip();
    g.fillStyle = "#2b7fa4";
    g.fillRect(0, 0, S, S);
    g.translate(R, R);
    g.rotate(theta);
    g.scale(zoom, zoom);
    g.translate(-pl.x, -pl.z);
    g.drawImage(this.world.mapCanvas, MAP.x0, MAP.z0);
    g.restore();

    const cos = Math.cos(theta),
      sin = Math.sin(theta);
    const lim = R - 18;
    const toScreen = (x: number, z: number, clampEdge: boolean): [number, number, boolean] => {
      const dx = (x - pl.x) * zoom,
        dz = (z - pl.z) * zoom;
      let sx = dx * cos - dz * sin,
        sy = dx * sin + dz * cos;
      const m = Math.max(Math.abs(sx), Math.abs(sy));
      let edge = false;
      if (m > lim) {
        if (!clampEdge) return [0, 0, true];
        const k = lim / m;
        sx *= k;
        sy *= k;
        edge = true;
      }
      return [R + sx, R + sy, edge];
    };
    const dot = (x: number, z: number, col: string, r: number, clampEdge = false) => {
      const [sx, sy, edge] = toScreen(x, z, clampEdge);
      if (edge && !clampEdge) return;
      g.beginPath();
      g.arc(sx, sy, r * (S / 180), 0, Math.PI * 2);
      g.fillStyle = col;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = "#000";
      g.stroke();
    };
    for (const k of this.pickups) if (k.active && k.kind === "heart") dot(k.x, k.z, "#ff4f8a", 3);

    const drawBadge = (x: number, z: number, bg: string, fg: string, label: string, kind: "car" | "gun" | "house" | "text") => {
      const [sx, sy] = toScreen(x, z, true);
      const sc = S / 180;
      g.save();
      g.translate(sx, sy);
      g.fillStyle = bg;
      g.strokeStyle = "#000";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 8.5 * sc, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = fg;
      if (kind === "car") {
        // Clear Car icon for Repair / Mod Garage
        g.fillRect(-5 * sc, -1 * sc, 10 * sc, 3.5 * sc);
        g.fillRect(-3.2 * sc, -4 * sc, 6.4 * sc, 3 * sc);
        g.fillStyle = "#000";
        g.fillRect(-4 * sc, 2 * sc, 2.2 * sc, 2 * sc);
        g.fillRect(1.8 * sc, 2 * sc, 2.2 * sc, 2 * sc);
      } else if (kind === "gun") {
        // Clear Gun icon for Ammu-Nation
        g.fillRect(-4.5 * sc, -3.5 * sc, 9 * sc, 2.6 * sc);
        g.fillRect(-4.5 * sc, -1 * sc, 2.8 * sc, 4.2 * sc);
      } else if (kind === "house") {
        g.beginPath();
        g.moveTo(0, -5 * sc);
        g.lineTo(5 * sc, 0);
        g.lineTo(3.5 * sc, 0);
        g.lineTo(3.5 * sc, 4.5 * sc);
        g.lineTo(-3.5 * sc, 4.5 * sc);
        g.lineTo(-3.5 * sc, 0);
        g.lineTo(-5 * sc, 0);
        g.closePath();
        g.fill();
      } else {
        g.font = `bold ${10 * sc}px Arial`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(label, 0, 0.5);
      }
      g.restore();
    };

    // Mod Garage (Car Icon), Ammu-Nation (Gun Icon), Bars (B), Police (P), Hospital (+), Helipad (H), Safehouses
    drawBadge(this.world.payNSpray.x, this.world.payNSpray.z, "#ffe93d", "#000", "", "car");
    drawBadge(this.world.gunShop.x, this.world.gunShop.z, "#ff3a4a", "#fff", "", "gun");
    for (const bar of BARS) drawBadge(bar.x, bar.z, "#b57bff", "#fff", "B", "text");
    drawBadge(POLICE_STATION.x, POLICE_STATION.z, "#2060ff", "#fff", "P", "text");
    drawBadge(HOSPITAL.x, HOSPITAL.z, "#ffffff", "#e8203a", "+", "text");
    drawBadge(WARDROBE.x, WARDROBE.z, "#2ff3ff", "#000", "W", "text");
    drawBadge(AIRPORT.x, AIRPORT.z, "#4a5068", "#fff", "✈", "text");
    for (const gt of GANG_TURFS) {
      drawBadge(gt.x, gt.z, this.ownedTurfs[gt.id] ? "#2ec95c" : gt.color, "#000", "G", "text");
    }
    if (this.job.active) {
      dot(this.job.x, this.job.z, "#ffe93d", 6, true);
    }
    drawBadge(this.world.helipad.x, this.world.helipad.z, "#304060", "#ffe93d", "H", "text");
    for (const pr of PROPERTIES) {
      drawBadge(pr.x, pr.z, pl.ownedProps[pr.id] ? "#2ec95c" : "#7dff6b", "#000", "", "house");
    }
    if (!this.obj.active) {
      for (const mp of MISSION_PADS) drawBadge(mp.x, mp.z, mp.color, "#000", mp.letter, "text");
    } else {
      const col = this.obj.kind === "checkpoints" ? "#2ff3ff" : this.obj.kind === "hit" ? "#ff3a4a" : this.obj.kind === "steal" ? "#ffe93d" : "#ff3fa4";
      dot(this.obj.x, this.obj.z, col, 6, true);
      if (this.obj.kind === "hit") {
        for (const t of this.obj.targets) if (t.state !== "dead" && !t.gone) dot(t.x, t.z, "#ff3a4a", 4);
      }
    }
    if (this.waypoint) {
      drawBadge(this.waypoint.x, this.waypoint.z, "#2ff3ff", "#000", "X", "text");
    }
    const blink = Math.floor(this.t * 4) % 2 === 0;
    if (this.wanted > 0) {
      for (const v of this.vehicles) if (v.isCop && !v.wreck) dot(v.x, v.z, blink ? "#ff2040" : "#2a60ff", 4);
      for (const p of this.peds) if (p.isCop && p.state !== "dead") dot(p.x, p.z, blink ? "#ff2040" : "#2a60ff", 3);
    }
    // player arrow
    g.save();
    g.translate(R, R);
    g.rotate(yaw - pl.h);
    g.beginPath();
    g.moveTo(0, -9 * (S / 180));
    g.lineTo(6 * (S / 180), 7 * (S / 180));
    g.lineTo(0, 3 * (S / 180));
    g.lineTo(-6 * (S / 180), 7 * (S / 180));
    g.closePath();
    g.fillStyle = "#ffffff";
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = "#000";
    g.stroke();
    g.restore();
    // north marker
    const [nx, ny] = toScreen(pl.x, pl.z - 1000, true);
    g.beginPath();
    g.arc(nx, ny, 9 * (S / 180), 0, Math.PI * 2);
    g.fillStyle = "#ff3fa4";
    g.fill();
    g.fillStyle = "#fff";
    g.font = `bold ${12 * (S / 180)}px Arial`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("N", nx, ny + 1);
    // crisp GTA minimap border
    if (this.settings.minimapShape === "round") {
      g.beginPath();
      g.arc(R, R, R - 3, 0, Math.PI * 2);
      g.lineWidth = 6;
      g.strokeStyle = "#111";
      g.stroke();
      g.beginPath();
      g.arc(R, R, R - 7, 0, Math.PI * 2);
      g.lineWidth = 2;
      g.strokeStyle = "#ff3fa4";
      g.stroke();
    } else {
      g.lineWidth = 8;
      g.strokeStyle = "#111";
      g.strokeRect(4, 4, S - 8, S - 8);
      g.lineWidth = 3;
      g.strokeStyle = "#ff3fa4";
      g.strokeRect(8, 8, S - 16, S - 16);
    }
  }

  private emitHud() {
    const pl = this.player;
    const v = pl.inVeh;
    const mins = Math.floor(this.clockMin) % 1440;
    const hh = Math.floor(mins / 60) % 24;
    const mm = mins % 60;
    const dayPhase = hh >= 6 && hh < 17 ? "DAY" : hh >= 17 && hh < 20 ? "SUNSET" : hh >= 20 || hh < 5 ? "NIGHT" : "DAWN";
    const d = this.obj.active ? Math.round(Math.hypot(this.obj.x - pl.x, this.obj.z - pl.z)) : 0;
    let objText = "Free Roam — Visit a Mission Marker (C, R, V, S) on radar";
    if (this.obj.active) {
      if (this.obj.kind === "courier") objText = `Courier Run: deliver package — ${d}m`;
      else if (this.obj.kind === "checkpoints") objText = `Street Race (${this.obj.cpIdx + 1}/4): ${d}m · ${Math.max(0, Math.ceil(this.obj.timer))}s`;
      else if (this.obj.kind === "hit") {
        const alive = this.obj.targets.filter((t) => t.state !== "dead" && !t.gone).length;
        objText = `Vercetti Hit: eliminate ${alive} targets — ${d}m`;
      } else {
        objText = this.obj.stage === 0 ? `Sunshine Autos: steal target ride — ${d}m` : `Deliver target ride to Mod Garage — ${d}m`;
      }
    }
    const nearVeh = !v && !pl.vehAnim && !!this.nearestVehicle(pl.swimming ? 5.0 : 4.2);
    if (this.wanted > this.stats.maxWanted) this.stats.maxWanted = this.wanted;
    const canStartJob = !v ? "" : v.spec.taxi ? "TAXI" : v.spec.police || v.spec.kind === "tank" ? "VIGILANTE" : v.spec.kind === "bike" ? "PIZZA" : "";
    const jd = this.job.active ? Math.round(Math.hypot(this.job.x - pl.x, this.job.z - pl.z)) : 0;
    const jobText = !this.job.active
      ? ""
      : this.job.kind === "taxi"
        ? `Taxi ${this.job.stage === 0 ? "Pickup" : "Drop-off"}: ${jd}m · ${Math.ceil(this.job.timer)}s`
        : this.job.kind === "vigilante"
          ? `Vigilante Target: ${jd}m · ${Math.ceil(this.job.timer)}s`
          : `Pizza Delivery: ${jd}m · ${Math.ceil(this.job.timer)}s`;
    this.onHud({
      money: pl.money,
      health: Math.max(0, Math.round(pl.hp)),
      armor: Math.round(pl.armor),
      wanted: this.wanted,
      wantedFlash: this.flashStars,
      clock: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
      dayPhase,
      ammo: pl.ammoMap[pl.weapon],
      weapon: pl.weapon,
      weaponName: WEAPONS[pl.weapon].name,
      ownedWeapons: { ...pl.ownedWeapons },
      ownedProps: { ...pl.ownedProps },
      ammoMap: { ...pl.ammoMap },
      zooming: this.zooming,
      scoped: this.scoped,
      sniperZoom: this.sniperZoom,
      swimming: pl.swimming,
      pointerLocked: this.pointerLocked,
      controlMode: this.controlMode,
      androidMode: this.isAndroidControls,
      isNearVehicle: nearVeh,
      touchAim: this.touchAim,
      settings: { ...this.settings, keybinds: { ...this.settings.keybinds } },
      weather: this.weather,
      outfitId: this.outfitId,
      ownedOutfits: { ...this.ownedOutfits },
      ownedTurfs: { ...this.ownedTurfs },
      stats: { ...this.stats },
      jobText,
      canStartJob,
      shopMode: this.shopMode,
      pendingProp: this.pendingProp,
      garageVeh: v
        ? {
            name: v.spec.name,
            hp: Math.round(v.hp),
            maxHp: v.maxHp,
            engineLv: v.engineLv,
            armorLv: v.armorLv,
            nitro: v.nitro,
            neonColor: v.neonColor,
            spoilerMod: v.spoilerMod,
            isCar: v.spec.kind === "car",
            hasWing: !!v.spec.wing,
          }
        : null,
      nitroReady: !!(v && v.nitro),
      waypoint: this.waypoint,
      mapCanvas: this.world.mapCanvas,
      playerPos: { x: pl.x, z: pl.z, h: pl.h },
      vehicleName: v ? v.spec.name : "",
      vehicleKind: v ? v.spec.kind : "",
      vehicleHp: v ? Math.max(0, v.hp / v.maxHp) : 0,
      speed: v ? Math.round(Math.abs(v.vf) * 3.6) : 0,
      district: this.district,
      radio: this.radioIdx >= 0 ? STATIONS[this.radioIdx].name : "RADIO OFF",
      objective: objText,
      message: this.msgT > 0 ? this.msg : "",
      banner: this.bannerT > 0 ? this.banner : "",
      bannerKind: this.bannerT > 0 ? this.bannerKind : "",
      bannerSub: this.bannerSub,
      hint:
        this.hintT > 0 && this.started
          ? this.isAndroidControls
            ? "Joystick: Move · Swipe Screen: Look · Jeep: Enter/Exit · Fire · Aim/Scope · Gun Switch"
            : "T: Cheats · M: Full Map · 1-7: Weapons · SPACE: Jump · LMB: Fire · RMB: Zoom/Scope"
          : "",
      onFoot: !v,
      started: this.started,
    });
  }

  /* ------------------------------------------------------------------ */
  /* main loop                                                           */
  /* ------------------------------------------------------------------ */

  private frame = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.pressed.has("Escape") || this.pressed.has("KeyP")) {
      if (this.shopMode) {
        this.closeShop();
      } else if (this.started) {
        this.setPaused(!this.paused);
        this.hudPausedCb?.(this.paused);
      }
    }
    const kb = this.settings.keybinds;
    if (this.started && this.pressed.has(kb.cheats) && !this.paused && !this.shopMode) {
      this.openShop("cheat");
    }
    if (this.started && this.pressed.has(kb.map)) {
      if (this.shopMode === "map") this.closeShop();
      else if (!this.paused && !this.shopMode) this.openShop("map");
    }
    if (this.started && this.pressed.has(kb.jobKey) && !this.paused && !this.shopMode) {
      this.toggleSideJob();
    }
    if (!this.paused) {
      this.t += dt;
      if (this.started) {
        const sub = dt > 0.026 ? 2 : 1;
        for (let i = 0; i < sub; i++) this.step(dt / sub, i === 0, dt);
      } else {
        this.stepIdle(dt);
      }
      this.updateCamera(dt);
      this.syncVehicleMeshes(dt);
      this.updateRockets(dt);
      this.updateGrenades(dt);
      this.world.update(this.t, dt, this.camera.position, this.dayFactor);
      // sun follow
      const fx = this.started ? this.player.x : 240;
      const fz = this.started ? this.player.z : 10;
      this.sun.target.position.set(fx, 0, fz);
      this.sun.position.set(fx + SUN_OFFSET.x, SUN_OFFSET.y, fz + SUN_OFFSET.z);
      this.updateParticles(dt);
      if (this.msgT > 0) this.msgT -= dt;
      if (this.bannerT > 0) this.bannerT -= dt;
      if (this.hintT > 0 && this.started) this.hintT -= dt;
      if (this.started) {
        const dn = districtName(this.player.x, this.player.z);
        if (dn !== this.district) this.district = dn;
      }
    }
    this.pressed.clear();
    this.renderer.render(this.scene, this.camera);
    this.radarT += dt;
    if (this.radarT > 0.033 && this.started) {
      this.radarT = 0;
      this.drawRadar();
    }
    this.hudT += dt;
    const nearV = !this.player.inVeh && !this.player.vehAnim && this.nearestVehicle(this.player.swimming ? 5.0 : 4.2) ? 1 : 0;
    const hudKey = `${this.scoped ? 1 : 0}_${this.zooming ? 1 : 0}_${this.sniperZoom}_${this.player.weapon}_${this.pointerLocked ? 1 : 0}_${this.shopMode}_${this.controlMode}_${this.isAndroidControls ? 1 : 0}_${nearV}_${this.touchAim ? 1 : 0}`;
    if (this.hudT > 0.06 || hudKey !== this.lastHudKey) {
      this.lastHudKey = hudKey;
      this.hudT = 0;
      this.emitHud();
    }
  };

  private lastHudKey = "";
  hudPausedCb?: (p: boolean) => void;

  private stepIdle(dt: number) {
    this.updateVehicles(dt);
    this.updatePeds(dt);
    this.manage(dt);
  }

  private firstStep = true;
  private step(dt: number, first: boolean, frameDt: number) {
    this.firstStep = first;
    this.updatePlayer(dt);
    this.updateVehicles(dt);
    this.updatePeds(dt);
    if (first) {
      this.updatePickups(frameDt);
      this.updateObjective(frameDt);
      this.updateSpray();
      this.updateGunShop();
      this.updateProperties();
      this.updateLandmarks(frameDt);
      this.updateWeather(frameDt);
      this.updateHydrants(frameDt);
      this.updateSideJob(frameDt);
      this.updateTurfs(frameDt);
      this.updateBusted(frameDt);
      this.stats.playTimeSec += frameDt;
      this.manage(frameDt);
    }
  }
}
