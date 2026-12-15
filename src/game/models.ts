import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { WeaponId } from "./constants";

export interface VehSpec {
  key: string;
  name: string;
  kind: "car" | "bike" | "jetski" | "boat" | "heli" | "plane" | "tank";
  L: number;
  W: number;
  hb: number;
  hc: number;
  cabin: [number, number, number, number];
  maxSpeed: number;
  accel: number;
  steer: number;
  grip: number;
  mass: number;
  hp: number;
  wheelbase: number;
  colors: string[];
  traffic: number; // spawn weight
  police?: boolean;
  taxi?: boolean;
  wing?: boolean;
  sport?: boolean;
  van?: boolean;
  armed?: boolean;
}

export const SPECS: Record<string, VehSpec> = {
  infernus: { key: "infernus", name: "Infernus", kind: "car", L: 4.55, W: 1.98, hb: 0.36, hc: 0.34, cabin: [-0.24, -0.1, 0.04, 0.22], maxSpeed: 47, accel: 27, steer: 0.52, grip: 7.5, mass: 1300, hp: 110, wheelbase: 2.75, colors: ["#e8203a", "#ffd23a", "#f4f4f4", "#22c8d8", "#ff4fa0"], traffic: 2, wing: true, sport: true },
  cheetah: { key: "cheetah", name: "Cheetah", kind: "car", L: 4.6, W: 1.96, hb: 0.4, hc: 0.36, cabin: [-0.26, -0.12, 0.05, 0.22], maxSpeed: 43, accel: 24, steer: 0.5, grip: 7, mass: 1400, hp: 115, wheelbase: 2.8, colors: ["#ff7ab8", "#f4f4f4", "#7fc6ff", "#222233", "#ff8a2b"], traffic: 3, sport: true },
  admiral: { key: "admiral", name: "Admiral", kind: "car", L: 5.0, W: 1.95, hb: 0.54, hc: 0.44, cabin: [-0.33, -0.23, 0.06, 0.2], maxSpeed: 33, accel: 15, steer: 0.5, grip: 6, mass: 1700, hp: 130, wheelbase: 3.0, colors: ["#4fc9c4", "#fff1cf", "#8fc7f0", "#d8b98a", "#c9a8f0", "#ff9fa0"], traffic: 10 },
  taxi: { key: "taxi", name: "Taxi", kind: "car", L: 5.0, W: 1.95, hb: 0.54, hc: 0.44, cabin: [-0.33, -0.23, 0.06, 0.2], maxSpeed: 34, accel: 16, steer: 0.5, grip: 6, mass: 1700, hp: 130, wheelbase: 3.0, colors: ["#ffd800"], traffic: 4, taxi: true },
  police: { key: "police", name: "Police Car", kind: "car", L: 5.0, W: 1.95, hb: 0.54, hc: 0.44, cabin: [-0.33, -0.23, 0.06, 0.2], maxSpeed: 42, accel: 22, steer: 0.52, grip: 7, mass: 1800, hp: 160, wheelbase: 3.0, colors: ["#15151f"], traffic: 0, police: true },
  burrito: { key: "burrito", name: "Burrito", kind: "car", L: 5.2, W: 2.1, hb: 0.88, hc: 0.82, cabin: [-0.47, -0.44, 0.18, 0.32], maxSpeed: 29, accel: 12, steer: 0.45, grip: 5.5, mass: 2400, hp: 170, wheelbase: 3.2, colors: ["#f4f4f4", "#ff9fc4", "#9fe8d2", "#ffe27a"], traffic: 4, van: true },
  gls580: { key: "gls580", name: "Mercedes-Benz GLS 580", kind: "car", L: 5.25, W: 2.17, hb: 0.72, hc: 0.56, cabin: [-0.36, -0.26, 0.1, 0.24], maxSpeed: 46, accel: 25, steer: 0.54, grip: 7.4, mass: 2250, hp: 190, wheelbase: 3.15, colors: ["#f4f4f8", "#181a22", "#ff3fa4", "#2ff3ff", "#203b74"], traffic: 2 },
  pcj: { key: "pcj", name: "PCJ-600", kind: "bike", L: 2.1, W: 0.7, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 50, accel: 30, steer: 0.7, grip: 5.5, mass: 250, hp: 60, wheelbase: 1.5, colors: ["#e8203a", "#2ff3ff", "#ff3fa4", "#f4f4f4", "#ffd23a"], traffic: 3 },
  freeway: { key: "freeway", name: "Freeway", kind: "bike", L: 2.3, W: 0.7, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 41, accel: 22, steer: 0.65, grip: 5, mass: 300, hp: 70, wheelbase: 1.7, colors: ["#222233", "#8a2be2", "#ff7a2b", "#27c9c0"], traffic: 2 },
  jetski: { key: "jetski", name: "Sea Shark", kind: "jetski", L: 2.85, W: 1.05, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 44, accel: 28, steer: 0.75, grip: 3.8, mass: 320, hp: 95, wheelbase: 1.85, colors: ["#ff3fa4", "#2ff3ff", "#ffe93d", "#ff6b2b", "#f4f4f4"], traffic: 0 },
  boat: { key: "boat", name: "Squalo Speedboat", kind: "boat", L: 6.4, W: 2.25, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 48, accel: 24, steer: 0.55, grip: 3.2, mass: 1600, hp: 220, wheelbase: 3.6, colors: ["#f4f4f8", "#ff3fa4", "#2ff3ff", "#ffe93d"], traffic: 0 },
  heli: { key: "heli", name: "Sparrow Chopper", kind: "heli", L: 5.6, W: 2.0, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 46, accel: 24, steer: 0.8, grip: 2.5, mass: 1200, hp: 200, wheelbase: 2.6, colors: ["#2ff3ff", "#ff3fa4", "#ffe93d", "#20202e"], traffic: 0 },
  hunter: { key: "hunter", name: "Hunter Apache", kind: "heli", L: 6.4, W: 2.4, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 54, accel: 28, steer: 0.9, grip: 2.6, mass: 1800, hp: 320, wheelbase: 2.8, colors: ["#3e4a34", "#1b1d26"], traffic: 0, armed: true },
  skimmer: { key: "skimmer", name: "Skimmer Seaplane", kind: "plane", L: 6.8, W: 7.4, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 64, accel: 26, steer: 0.65, grip: 4.0, mass: 1100, hp: 180, wheelbase: 3.4, colors: ["#f4f4f8", "#ffe93d", "#2ff3ff"], traffic: 0 },
  tank: { key: "tank", name: "Rhino Tank", kind: "tank", L: 6.2, W: 3.25, hb: 0, hc: 0, cabin: [0, 0, 0, 0], maxSpeed: 28, accel: 16, steer: 0.52, grip: 8, mass: 12000, hp: 1200, wheelbase: 3.4, colors: ["#4b5838"], traffic: 0 },
};

const matCache = new Map<string, THREE.MeshLambertMaterial>();
export function lam(c: string) {
  let m = matCache.get(c);
  if (!m) matCache.set(c, (m = new THREE.MeshLambertMaterial({ color: c })));
  return m;
}

const phongCache = new Map<string, THREE.MeshPhongMaterial>();
function pho(c: string, shininess = 80, specular = "#888888") {
  const k = `${c}_${shininess}_${specular}`;
  let m = phongCache.get(k);
  if (!m) phongCache.set(k, (m = new THREE.MeshPhongMaterial({ color: c, shininess, specular })));
  return m;
}

function shared<T extends THREE.BufferGeometry>(g: T): T {
  g.userData.shared = true;
  return g;
}

export interface PedLook {
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  cap?: boolean;
  gun?: boolean;
  shirt2?: string;
}

export interface PedModel {
  root: THREE.Group;
  body: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  torso: THREE.Mesh;
  weaponMount: THREE.Group;
  setWeapon: (id: WeaponId | "none") => void;
}

// Shared sculpted pedestrian geometries
const PED_GEO = {
  thigh: shared(new THREE.CylinderGeometry(0.095, 0.08, 0.42, 10)),
  knee: shared(new THREE.SphereGeometry(0.08, 8, 6)),
  calf: shared(new THREE.CylinderGeometry(0.078, 0.06, 0.38, 10)),
  shoeBody: shared(new THREE.BoxGeometry(0.16, 0.09, 0.24)),
  shoeToe: shared(new THREE.SphereGeometry(0.08, 8, 6).scale(1, 0.56, 1.15)),
  pelvis: shared(new THREE.CylinderGeometry(0.18, 0.16, 0.16, 10).scale(1.18, 1, 0.72)),
  torso: shared(new THREE.CylinderGeometry(0.24, 0.185, 0.52, 12).scale(1.12, 1, 0.66)),
  chestBand: shared(new THREE.CylinderGeometry(0.245, 0.225, 0.12, 12).scale(1.13, 1, 0.67)),
  belt: shared(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 12).scale(1.15, 1, 0.7)),
  shoulder: shared(new THREE.SphereGeometry(0.088, 10, 8)),
  upperArm: shared(new THREE.CylinderGeometry(0.076, 0.064, 0.27, 9)),
  elbow: shared(new THREE.SphereGeometry(0.064, 8, 6)),
  foreArm: shared(new THREE.CylinderGeometry(0.062, 0.048, 0.27, 9)),
  hand: shared(new THREE.SphereGeometry(0.055, 8, 8)),
  neck: shared(new THREE.CylinderGeometry(0.065, 0.078, 0.12, 8)),
  head: shared(new THREE.SphereGeometry(0.145, 14, 12).scale(0.92, 1.08, 0.98)),
  nose: shared(new THREE.ConeGeometry(0.028, 0.06, 5).rotateX(Math.PI / 2)),
  ear: shared(new THREE.SphereGeometry(0.032, 6, 6).scale(0.5, 1, 0.8)),
  shades: shared(new THREE.BoxGeometry(0.22, 0.048, 0.06)),
  hairTop: shared(new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58).scale(0.94, 1.02, 1.0)),
  hairBack: shared(new THREE.SphereGeometry(0.148, 10, 8).scale(0.94, 0.9, 0.65)),
  capDome: shared(new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.95, 0.9, 1.02)),
  capBrim: shared(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 12, 1, false, -Math.PI * 0.38, Math.PI * 0.76)),
  collar: shared(new THREE.CylinderGeometry(0.12, 0.15, 0.06, 10).scale(1.1, 1, 0.8)),
  eye: shared(new THREE.SphereGeometry(0.017, 6, 6)),
};

function buildWeaponMesh(id: WeaponId): THREE.Group {
  const g = new THREE.Group();
  const metal = lam("#1b1b22");
  const steel = lam("#505460");
  const wood = lam("#7a4a24");
  const dark = lam("#101014");
  const rocketGreen = lam("#3d5a35");
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  if (id === "pistol") {
    mk(new THREE.BoxGeometry(0.045, 0.065, 0.24), metal, 0, 0.03, 0.1);
    mk(new THREE.BoxGeometry(0.04, 0.11, 0.055), dark, 0, -0.04, 0.01, 0.22);
    mk(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6).rotateX(Math.PI / 2), steel, 0, 0.03, 0.22);
  } else if (id === "smg") {
    mk(new THREE.BoxGeometry(0.06, 0.09, 0.34), metal, 0, 0.03, 0.14);
    mk(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8).rotateX(Math.PI / 2), steel, 0, 0.035, 0.37);
    mk(new THREE.BoxGeometry(0.04, 0.12, 0.055), dark, 0, -0.05, 0.03, 0.18);
    mk(new THREE.BoxGeometry(0.032, 0.18, 0.045), dark, 0, -0.09, 0.18, -0.15);
    mk(new THREE.BoxGeometry(0.04, 0.06, 0.16), dark, 0, 0.02, -0.08);
  } else if (id === "ak47") {
    mk(new THREE.BoxGeometry(0.06, 0.085, 0.36), metal, 0, 0.03, 0.14);
    mk(new THREE.BoxGeometry(0.055, 0.09, 0.24), wood, 0, 0.005, -0.14, 0.08);
    mk(new THREE.BoxGeometry(0.064, 0.075, 0.2), wood, 0, 0.025, 0.38);
    mk(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8).rotateX(Math.PI / 2), steel, 0, 0.04, 0.58);
    mk(new THREE.BoxGeometry(0.04, 0.12, 0.05), dark, 0, -0.05, 0.03, 0.25);
    mk(new THREE.BoxGeometry(0.035, 0.2, 0.06), lam("#8a582b"), 0, -0.1, 0.22, -0.28);
  } else if (id === "sniper") {
    mk(new THREE.BoxGeometry(0.058, 0.075, 0.45), lam("#252d28"), 0, 0.02, 0.16);
    mk(new THREE.BoxGeometry(0.052, 0.095, 0.28), lam("#252d28"), 0, 0.0, -0.18);
    mk(new THREE.CylinderGeometry(0.016, 0.022, 0.62, 8).rotateX(Math.PI / 2), steel, 0, 0.035, 0.65);
    mk(new THREE.BoxGeometry(0.038, 0.04, 0.07), metal, 0, 0.035, 0.96);
    // telescopic scope
    mk(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 10).rotateX(Math.PI / 2), dark, 0, 0.105, 0.18);
    mk(new THREE.CylinderGeometry(0.032, 0.026, 0.07, 10).rotateX(Math.PI / 2), pho("#32a8d8", 120), 0, 0.105, 0.34);
    mk(new THREE.BoxGeometry(0.025, 0.04, 0.16), metal, 0, 0.07, 0.18);
  } else if (id === "rpg") {
    // RPG-7 launcher tube
    mk(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 12).rotateX(Math.PI / 2), rocketGreen, 0, 0.07, 0.18);
    mk(new THREE.CylinderGeometry(0.068, 0.058, 0.18, 12).rotateX(Math.PI / 2), dark, 0, 0.07, -0.36);
    mk(new THREE.BoxGeometry(0.05, 0.13, 0.055), wood, 0, -0.02, 0.12, 0.2);
    mk(new THREE.BoxGeometry(0.045, 0.11, 0.05), wood, 0, -0.01, 0.32);
    // warhead
    mk(new THREE.CylinderGeometry(0.04, 0.075, 0.2, 10).rotateX(Math.PI / 2), lam("#384a2a"), 0, 0.07, 0.78);
    mk(new THREE.ConeGeometry(0.075, 0.22, 10).rotateX(Math.PI / 2), lam("#4e6438"), 0, 0.07, 0.98);
  } else if (id === "katana") {
    mk(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8).rotateX(Math.PI / 2), dark, 0, 0.01, -0.02);
    mk(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10).rotateX(Math.PI / 2), lam("#d4af37"), 0, 0.01, 0.13);
    mk(new THREE.BoxGeometry(0.014, 0.045, 0.92), pho("#eef4ff", 150, "#ffffff"), 0, 0.015, 0.6);
  } else if (id === "grenade") {
    mk(new THREE.SphereGeometry(0.075, 10, 8), lam("#3e5932"), 0, 0.03, 0.08);
    mk(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 8), steel, 0, 0.11, 0.08);
  }
  return g;
}

export function buildPed(look: PedLook): PedModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mShirt = lam(look.shirt);
  const mPants = lam(look.pants);
  const mSkin = lam(look.skin);
  const mHair = lam(look.hair);
  const mShoe = lam("#24242c");

  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // Legs
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.85, 0);
    part(PED_GEO.thigh, mPants, 0, -0.21, 0, g);
    part(PED_GEO.knee, mPants, 0, -0.42, 0, g);
    part(PED_GEO.calf, mPants, 0, -0.61, 0, g);
    part(PED_GEO.shoeBody, mShoe, 0, -0.8, 0.04, g);
    part(PED_GEO.shoeToe, mShoe, 0, -0.805, 0.15, g);
    body.add(g);
    return g;
  };
  const legL = makeLeg(-0.12);
  const legR = makeLeg(0.12);

  // Pelvis & Torso
  part(PED_GEO.pelvis, mPants, 0, 0.9, 0);
  part(PED_GEO.belt, lam("#1a1a22"), 0, 0.96, 0);
  const torso = part(PED_GEO.torso, mShirt, 0, 1.22, 0);
  if (look.shirt2) {
    part(PED_GEO.chestBand, lam(look.shirt2), 0, 1.32, 0);
  }

  // Head & Neck
  part(PED_GEO.collar, mShirt, 0, 1.47, 0);
  part(PED_GEO.neck, mSkin, 0, 1.49, 0);
  part(PED_GEO.head, mSkin, 0, 1.65, 0);
  part(PED_GEO.nose, mSkin, 0, 1.64, 0.14);
  part(PED_GEO.eye, lam("#141418"), -0.048, 1.67, 0.128);
  part(PED_GEO.eye, lam("#141418"), 0.048, 1.67, 0.128);
  part(PED_GEO.ear, mSkin, -0.14, 1.65, 0);
  part(PED_GEO.ear, mSkin, 0.14, 1.65, 0);
  if (look.cap) {
    part(PED_GEO.capDome, lam("#172038"), 0, 1.70, 0);
    part(PED_GEO.capBrim, lam("#111728"), 0, 1.71, 0.05);
  } else {
    part(PED_GEO.hairTop, mHair, 0, 1.68, -0.01);
    part(PED_GEO.hairBack, mHair, 0, 1.63, -0.085);
    if (!look.shirt2 && Math.random() < 0.35) {
      part(PED_GEO.shades, lam("#111118"), 0, 1.67, 0.115);
    }
  }

  // Arms
  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.42, 0);
    part(PED_GEO.shoulder, mShirt, 0, 0, 0, g);
    part(PED_GEO.upperArm, mShirt, 0, -0.14, 0, g);
    part(PED_GEO.elbow, mSkin, 0, -0.28, 0, g);
    part(PED_GEO.foreArm, mSkin, 0, -0.42, 0, g);
    part(PED_GEO.hand, mSkin, 0, -0.57, 0, g);
    body.add(g);
    return g;
  };
  const armL = makeArm(-0.31);
  const armR = makeArm(0.31);

  // Weapon mount oriented so +Z is forward & +Y is up when armR.rotation.x = -Math.PI/2
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.58, 0.04);
  weaponMount.rotation.x = Math.PI / 2;
  armR.add(weaponMount);

  const weaponMeshes: Partial<Record<WeaponId, THREE.Group>> = {};
  const setWeapon = (id: WeaponId | "none") => {
    for (const k of Object.keys(weaponMeshes) as WeaponId[]) {
      const m = weaponMeshes[k];
      if (m) m.visible = false;
    }
    if (id === "none") return;
    let m = weaponMeshes[id];
    if (!m) {
      m = buildWeaponMesh(id);
      weaponMeshes[id] = m;
      weaponMount.add(m);
    }
    m.visible = true;
  };

  if (look.gun) setWeapon("pistol");

  return { root, body, legL, legR, armL, armR, torso, weaponMount, setWeapon };
}

export interface VehMesh {
  root: THREE.Group;
  tilt: THREE.Group;
  paint: THREE.MeshPhongMaterial[];
  steerGroups: THREE.Group[];
  spinners: THREE.Object3D[];
  brake: THREE.MeshBasicMaterial;
  head: THREE.MeshBasicMaterial;
  siren?: { a: THREE.MeshBasicMaterial; b: THREE.MeshBasicMaterial };
  rider?: PedModel;
  fork?: THREE.Group;
  doorL?: THREE.Group;
  underglow?: THREE.Mesh;
  modSpoiler?: THREE.Group;
  turret?: THREE.Group;
  rotorMain?: THREE.Object3D;
  rotorTail?: THREE.Object3D;
}

function extrudeProfile(pts: [number, number][], width: number) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  g.translate(0, 0, -width / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

export function buildVehicle(spec: VehSpec, color: string): VehMesh {
  if (spec.kind === "bike") return buildBike(spec, color);
  if (spec.kind === "jetski") return buildJetSki(spec, color);
  if (spec.kind === "boat") return buildBoat(spec, color);
  if (spec.kind === "heli") return buildHeli(spec, color);
  if (spec.kind === "plane") return buildPlane(spec, color);
  if (spec.kind === "tank") return buildTank(spec, color);
  return buildCar(spec, color);
}

const WHEEL_TIRE_GEO = shared(new THREE.CylinderGeometry(0.37, 0.37, 0.31, 18).rotateZ(Math.PI / 2));
const WHEEL_BARREL_GEO = shared(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 14).rotateZ(Math.PI / 2));
const WHEEL_HUB_GEO = shared(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 10).rotateZ(Math.PI / 2));
const WHEEL_SPOKE_GEO = shared(new THREE.BoxGeometry(0.33, 0.055, 0.42));

let glsCache: Promise<THREE.Group> | null = null;
function loadGlsTemplate(): Promise<THREE.Group> {
  if (!glsCache) {
    const loader = new GLTFLoader();
    glsCache = loader.loadAsync("./models/gls580.glb").then((gltf) => {
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.userData.shared = true;
          m.castShadow = true;
        }
      });
      return gltf.scene;
    });
  }
  return glsCache;
}

function buildCar(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const { L, W, hb, hc } = spec;
  const g = 0.33;
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 110, specular: "#aaaaaa" });
  const glass = new THREE.MeshPhongMaterial({ color: "#13223b", shininess: 150, specular: "#ffffff", transparent: true, opacity: 0.78 });
  const dark = lam("#15151c");
  const chrome = pho("#d8dce6", 120, "#ffffff");
  const alloy = pho("#cfd4df", 110, "#ffffff");
  const brake = new THREE.MeshBasicMaterial({ color: "#8a1020" });
  const head = new THREE.MeshBasicMaterial({ color: "#fff6cc" });
  const amber = new THREE.MeshBasicMaterial({ color: "#ff9b20" });

  // Sculpted lower body profile with sloped hood & rear deck
  const bodyPts: [number, number][] = spec.van
    ? [
        [-L / 2, g + 0.08],
        [L / 2, g + 0.08],
        [L / 2, g + hb * 0.65],
        [L * 0.42, g + hb],
        [-L * 0.48, g + hb],
        [-L / 2, g + hb * 0.85],
      ]
    : spec.sport
      ? [
          [-L / 2, g + 0.06],
          [L / 2, g + 0.04],
          [L / 2, g + hb * 0.48],
          [L * 0.36, g + hb * 0.86],
          [L * 0.16, g + hb],
          [-L * 0.42, g + hb + 0.05],
          [-L / 2, g + hb * 0.9],
        ]
      : [
          [-L / 2, g + 0.08],
          [L / 2, g + 0.08],
          [L / 2, g + hb * 0.65],
          [L * 0.4, g + hb * 0.92],
          [L * 0.15, g + hb],
          [-L * 0.44, g + hb],
          [-L / 2, g + hb * 0.85],
        ];
  tilt.add(mesh(extrudeProfile(bodyPts, W), paint));

  // Side skirts & wheel arch flares
  tilt.add(mesh(new THREE.BoxGeometry(W + 0.04, 0.12, L * 0.68), dark, 0, g + 0.08, 0));
  const wz = spec.wheelbase / 2;
  for (const sz of [1, -1]) {
    for (const sx of [-1, 1]) {
      // dark wheel well backing
      tilt.add(mesh(new THREE.BoxGeometry(0.18, 0.46, 0.92), dark, sx * (W / 2 - 0.14), 0.39, sz * wz));
      // flared fender arch
      const arch = mesh(new THREE.BoxGeometry(0.12, 0.14, 0.96), paint, sx * (W / 2 + 0.015), g + 0.34, sz * wz);
      tilt.add(arch);
    }
  }

  // Cabin with tinted glass + interior silhouette + A/B/C pillars + roof
  const [cr0, cr1, cf1, cf0] = spec.cabin;
  tilt.add(mesh(new THREE.BoxGeometry(W * 0.7, hc * 0.55, (cf0 - cr0) * L * 0.65), dark, 0, g + hb + hc * 0.28, ((cf0 + cr0) / 2) * L));
  const cab = extrudeProfile(
    [
      [cr0 * L, g + hb],
      [cr1 * L, g + hb + hc],
      [cf1 * L, g + hb + hc],
      [cf0 * L, g + hb],
    ],
    W * 0.88
  );
  tilt.add(mesh(cab, glass));
  const roofLen = (cf1 - cr1) * L;
  const roofZ = ((cf1 + cr1) / 2) * L;
  tilt.add(mesh(new THREE.BoxGeometry(W * 0.89, 0.065, roofLen + 0.05), paint, 0, g + hb + hc + 0.02, roofZ));

  // Roof pillars (A-pillars & C-pillars) in body paint
  for (const sx of [-1, 1]) {
    const ap = mesh(new THREE.BoxGeometry(0.07, hc * 1.15, 0.08), paint, sx * (W * 0.43), g + hb + hc * 0.5, ((cf0 + cf1) / 2) * L);
    ap.rotation.x = Math.atan2((cf0 - cf1) * L, hc);
    tilt.add(ap);
    const cp = mesh(new THREE.BoxGeometry(0.08, hc * 1.12, 0.1), paint, sx * (W * 0.43), g + hb + hc * 0.5, ((cr0 + cr1) / 2) * L);
    cp.rotation.x = Math.atan2((cr0 - cr1) * L, hc);
    tilt.add(cp);
    // side mirror
    tilt.add(mesh(new THREE.BoxGeometry(0.18, 0.09, 0.11), paint, sx * (W * 0.52), g + hb + 0.1, cf0 * L - 0.15));
  }

  // Articulated driver-side door (+X side) for enter/exit animation
  const doorLen = (cf0 - cr0) * L * 0.52;
  const doorH = hb * 0.65;
  const doorFrontZ = cf0 * L - 0.06;
  const doorL = new THREE.Group();
  doorL.position.set(W / 2 + 0.012, g + hb * 0.5, doorFrontZ);
  const doorPanel = mesh(new THREE.BoxGeometry(0.05, doorH, doorLen), paint, 0, 0, -doorLen / 2);
  const doorTrim = mesh(new THREE.BoxGeometry(0.065, 0.05, doorLen * 0.94), dark, 0.005, -doorH * 0.1, -doorLen / 2);
  const doorHandle = mesh(new THREE.BoxGeometry(0.07, 0.035, 0.14), chrome, 0.01, doorH * 0.28, -doorLen * 0.8);
  doorL.add(doorPanel, doorTrim, doorHandle);
  tilt.add(doorL);

  // Passenger-side door seam & handle (-X side)
  tilt.add(mesh(new THREE.BoxGeometry(0.02, 0.04, doorLen * 0.94), dark, -W / 2 - 0.005, g + hb * 0.4, doorFrontZ - doorLen / 2));
  tilt.add(mesh(new THREE.BoxGeometry(0.04, 0.035, 0.14), chrome, -W / 2 - 0.01, g + hb * 0.65, doorFrontZ - doorLen * 0.8));

  // Front grille, bumper & splitter
  tilt.add(mesh(new THREE.BoxGeometry(W + 0.06, 0.2, 0.18), dark, 0, g + 0.16, L / 2 + 0.02));
  tilt.add(mesh(new THREE.BoxGeometry(W * 0.52, hb * 0.34, 0.06), dark, 0, g + hb * 0.42, L / 2 + 0.01));
  tilt.add(mesh(new THREE.BoxGeometry(W * 0.48, 0.03, 0.07), chrome, 0, g + hb * 0.42, L / 2 + 0.02));
  if (spec.sport) {
    tilt.add(mesh(new THREE.BoxGeometry(W + 0.08, 0.05, 0.26), dark, 0, g + 0.05, L / 2 + 0.06));
    tilt.add(mesh(new THREE.BoxGeometry(W * 0.34, 0.055, L * 0.22), dark, 0, g + hb * 0.92, L * 0.22));
  }

  // Rear bumper, diffuser, license plate & dual exhausts
  tilt.add(mesh(new THREE.BoxGeometry(W + 0.06, 0.22, 0.18), dark, 0, g + 0.18, -L / 2 - 0.02));
  tilt.add(mesh(new THREE.BoxGeometry(0.46, 0.2, 0.04), lam("#f2edd8"), 0, g + hb * 0.48, -L / 2 - 0.02));
  for (const sx of [-1, 1]) {
    const ex = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 8).rotateX(Math.PI / 2), chrome, sx * W * 0.28, g + 0.12, -L / 2 - 0.08);
    tilt.add(ex);
    // Headlights + amber turn signals
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.07), dark);
    hlHousing.position.set(sx * W * 0.34, g + hb * 0.52, L / 2);
    tilt.add(hlHousing);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.08), head);
    hl.position.set(sx * W * 0.32, g + hb * 0.52, L / 2 + 0.015);
    tilt.add(hl);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.08), amber);
    ind.position.set(sx * W * 0.44, g + hb * 0.52, L / 2 + 0.01);
    tilt.add(ind);
    // Taillights
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.07), brake);
    tl.position.set(sx * W * 0.32, g + hb * 0.68, -L / 2 - 0.015);
    tilt.add(tl);
  }

  // Wheels with multi-spoke alloy rims & brake caliper
  const r = 0.37;
  const steerGroups: THREE.Group[] = [];
  const spinners: THREE.Object3D[] = [];
  for (const sz of [1, -1])
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * (W / 2 - 0.06), r, sz * wz);
      const spin = new THREE.Group();
      spin.add(mesh(WHEEL_TIRE_GEO, lam("#111116")), mesh(WHEEL_BARREL_GEO, dark), mesh(WHEEL_HUB_GEO, alloy));
      for (let k = 0; k < 3; k++) {
        const sp = mesh(WHEEL_SPOKE_GEO, alloy);
        sp.rotation.x = (k * Math.PI) / 3;
        spin.add(sp);
      }
      pivot.add(spin);
      const caliper = mesh(new THREE.BoxGeometry(0.08, 0.16, 0.14), lam("#c81e2b"), sx * -0.05, 0.04, -0.11);
      pivot.add(caliper);
      tilt.add(pivot);
      spinners.push(spin);
      if (sz === 1) steerGroups.push(pivot);
    }

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 0.55, L + 0.35).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#ff3fa4", transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  underglow.position.set(0, 0.06, 0);
  underglow.visible = false;
  root.add(underglow);

  const out: VehMesh = { root, tilt, paint: [paint], steerGroups, spinners, brake, head, doorL, underglow };
  if (spec.key === "gls580") {
    void loadGlsTemplate()
      .then((tpl) => {
        const clone = tpl.clone();
        const interiorMat = lam("#1a1c24");
        const trimMat = new THREE.MeshPhongMaterial({ color: "#13223b", shininess: 140, specular: "#ffffff" });
        const underMat = lam("#14151a");
        clone.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const m = o as THREE.Mesh;
            m.castShadow = true;
            const nm = m.name || (Array.isArray(m.material) ? m.material[0]?.name : m.material?.name) || "";
            if (nm.includes("Polar_White")) m.material = paint;
            else if (nm.includes("Interior")) m.material = interiorMat;
            else if (nm.includes("Color_M02")) m.material = trimMat;
            else m.material = underMat;
          }
        });
        for (const ch of tilt.children) ch.visible = false;
        tilt.add(clone);
      })
      .catch(() => {
        // fallback to procedural body if model fails to load
      });
  }
  if (spec.wing) {
    tilt.add(mesh(new THREE.BoxGeometry(W * 0.94, 0.06, 0.42), paint, 0, g + hb + 0.44, -L / 2 + 0.22));
    for (const s of [-1, 1]) {
      tilt.add(mesh(new THREE.BoxGeometry(0.05, 0.38, 0.18), dark, s * W * 0.36, g + hb + 0.25, -L / 2 + 0.25));
      // rear side intake vents
      tilt.add(mesh(new THREE.BoxGeometry(0.06, 0.24, 0.6), dark, s * (W / 2 + 0.005), g + hb * 0.56, -L * 0.16));
    }
  } else {
    const modSpoiler = new THREE.Group();
    modSpoiler.add(mesh(new THREE.BoxGeometry(W * 0.95, 0.06, 0.44), paint, 0, g + hb + 0.42, -L / 2 + 0.22));
    for (const s of [-1, 1]) {
      modSpoiler.add(mesh(new THREE.BoxGeometry(0.05, 0.38, 0.18), dark, s * W * 0.36, g + hb + 0.23, -L / 2 + 0.24));
    }
    modSpoiler.visible = false;
    tilt.add(modSpoiler);
    out.modSpoiler = modSpoiler;
  }
  if (spec.taxi) {
    const sign = mesh(new THREE.BoxGeometry(0.7, 0.22, 0.28), new THREE.MeshBasicMaterial({ color: "#fff4a0" }), 0, g + hb + hc + 0.17, roofZ);
    tilt.add(sign);
    tilt.add(mesh(new THREE.BoxGeometry(W + 0.02, 0.09, L * 0.52), dark, 0, g + hb * 0.52, 0));
  }
  if (spec.police) {
    const white = lam("#f4f4f8");
    for (const s of [-1, 1]) tilt.add(mesh(new THREE.BoxGeometry(0.04, hb * 0.56, L * 0.42), white, s * (W / 2 + 0.015), g + hb * 0.54, 0.1));
    tilt.add(mesh(new THREE.BoxGeometry(W * 0.85, 0.04, 0.9), white, 0, g + hb + 0.03, L * 0.34));
    // push bar
    tilt.add(mesh(new THREE.BoxGeometry(W * 0.45, 0.34, 0.16), dark, 0, g + 0.28, L / 2 + 0.12));
    const a = new THREE.MeshBasicMaterial({ color: "#ff1030" });
    const b = new THREE.MeshBasicMaterial({ color: "#2050ff" });
    const ly = g + hb + hc + 0.14;
    tilt.add(mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), a, -0.35, ly, roofZ));
    tilt.add(mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), b, 0.35, ly, roofZ));
    tilt.add(mesh(new THREE.BoxGeometry(1.3, 0.06, 0.34), dark, 0, ly - 0.1, roofZ));
    out.siren = { a, b };
  }
  return out;
}

function buildBike(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 100, specular: "#999999" });
  const dark = lam("#17171d");
  const metal = pho("#c2c6d4", 100);
  const brake = new THREE.MeshBasicMaterial({ color: "#8a1020" });
  const head = new THREE.MeshBasicMaterial({ color: "#fff2b8" });
  const r = 0.36;
  const wz = spec.wheelbase / 2;
  const tire = new THREE.CylinderGeometry(r, r, 0.17, 16).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.19, 10).rotateZ(Math.PI / 2);
  const spinners: THREE.Object3D[] = [];
  const rear = new THREE.Group();
  rear.position.set(0, r, -wz);
  rear.add(mesh(tire, lam("#101014")), mesh(hub, metal), mesh(new THREE.BoxGeometry(0.2, 0.07, 0.45), lam("#7a7a88")));
  tilt.add(rear);
  spinners.push(rear);

  const fork = new THREE.Group();
  fork.position.set(0, 0, wz);
  const front = new THREE.Group();
  front.position.set(0, r, 0);
  front.add(mesh(tire, lam("#101014")), mesh(hub, metal), mesh(new THREE.BoxGeometry(0.2, 0.07, 0.45), lam("#7a7a88")));
  fork.add(front);
  spinners.push(front);
  const stem = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), metal, 0, 0.85, -0.12);
  stem.rotation.x = -0.3;
  fork.add(stem);
  fork.add(mesh(new THREE.BoxGeometry(0.75, 0.05, 0.05), dark, 0, 1.28, -0.28));
  fork.add(mesh(new THREE.SphereGeometry(0.15, 10, 8), head, 0, 1.0, 0.1));
  fork.add(mesh(new THREE.BoxGeometry(0.36, 0.42, 0.16), paint, 0, 1.08, -0.05));
  tilt.add(fork);

  tilt.add(mesh(new THREE.BoxGeometry(0.24, 0.32, 1.1), dark, 0, 0.65, 0));
  tilt.add(mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.65, 10).rotateX(Math.PI / 2), paint, 0, 0.98, 0.3));
  tilt.add(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.75), dark, 0, 0.9, -0.35));
  tilt.add(mesh(new THREE.BoxGeometry(0.3, 0.2, 0.5), paint, 0, 0.95, -0.82));
  tilt.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 8).rotateX(Math.PI / 2), metal, 0.2, 0.42, -0.45));
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.05), brake);
  tl.position.set(0, 0.98, -1.08);
  tilt.add(tl);

  const rider = makeRider({ shirt: "#35c4c0", pants: "#e8e4d8", skin: "#e0a878", hair: "#4a3020", shirt2: "#ff6fb0" });
  tilt.add(rider.root);
  rider.root.visible = false;
  return { root, tilt, paint: [paint], steerGroups: [], spinners, brake, head, rider, fork };
}

function buildJetSki(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 120, specular: "#ffffff" });
  const hullMat = pho("#f5f6fa", 90);
  const dark = lam("#191b24");
  const chrome = pho("#cdd2df", 120);
  const brake = new THREE.MeshBasicMaterial({ color: "#ff3050" });
  const head = new THREE.MeshBasicMaterial({ color: "#a8f8ff" });

  // Sculpted watercraft hull
  const hull = extrudeProfile(
    [
      [-spec.L / 2, 0.12],
      [spec.L * 0.25, 0.05],
      [spec.L / 2, 0.46],
      [spec.L * 0.35, 0.62],
      [-spec.L * 0.48, 0.52],
    ],
    spec.W
  );
  tilt.add(mesh(hull, hullMat, 0, 0.22, 0));
  // Top deck & colorful cowling
  tilt.add(mesh(new THREE.BoxGeometry(spec.W * 0.92, 0.2, spec.L * 0.72), paint, 0, 0.72, -0.05));
  tilt.add(mesh(new THREE.BoxGeometry(spec.W * 0.68, 0.24, 0.75), paint, 0, 0.85, 0.62));
  // Padded saddle seat
  tilt.add(mesh(new THREE.BoxGeometry(0.42, 0.22, 1.15), dark, 0, 0.9, -0.35));
  // Side rub rails
  tilt.add(mesh(new THREE.BoxGeometry(spec.W + 0.06, 0.1, spec.L * 0.88), dark, 0, 0.58, 0));
  // Steering column & handlebars
  const fork = new THREE.Group();
  fork.position.set(0, 0.88, 0.62);
  const stem = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.4, 8), dark, 0, 0.2, -0.08);
  stem.rotation.x = -0.35;
  fork.add(stem);
  fork.add(mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), chrome, 0, 0.38, -0.18));
  for (const s of [-1, 1]) fork.add(mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), dark, s * 0.34, 0.38, -0.18));
  tilt.add(fork);

  // Front accent light & rear jet nozzle
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), head);
  hl.position.set(0, 0.84, spec.L * 0.36);
  tilt.add(hl);
  tilt.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10).rotateX(Math.PI / 2), dark, 0, 0.38, -spec.L / 2 - 0.05));

  const rider = makeRider({ shirt: "#35c4c0", pants: "#e8e4d8", skin: "#e0a878", hair: "#4a3020", shirt2: "#ff6fb0" });
  rider.root.position.set(0, 0.32, -0.35);
  rider.root.rotation.x = 0.22;
  tilt.add(rider.root);
  rider.root.visible = false;

  return { root, tilt, paint: [paint], steerGroups: [], spinners: [], brake, head, rider, fork };
}

function buildBoat(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 110, specular: "#ffffff" });
  const hullMat = pho("#f5f6fb", 100);
  const dark = lam("#191b24");
  const glass = new THREE.MeshPhongMaterial({ color: "#152a48", shininess: 140, specular: "#ffffff" });
  const brake = new THREE.MeshBasicMaterial({ color: "#ff3050" });
  const head = new THREE.MeshBasicMaterial({ color: "#a8f8ff" });

  const hull = extrudeProfile(
    [
      [-spec.L / 2, 0.12],
      [spec.L * 0.25, 0.05],
      [spec.L / 2, 0.72],
      [spec.L * 0.3, 0.92],
      [-spec.L * 0.48, 0.85],
    ],
    spec.W
  );
  tilt.add(mesh(hull, hullMat, 0, 0.2, 0));
  tilt.add(mesh(new THREE.BoxGeometry(spec.W * 0.96, 0.18, spec.L * 0.78), paint, 0, 1.02, -0.18));
  tilt.add(mesh(new THREE.BoxGeometry(spec.W * 0.82, 0.42, 0.95), glass, 0, 1.3, 0.55));
  tilt.add(mesh(new THREE.BoxGeometry(spec.W * 0.76, 0.25, 1.9), lam("#f4efe2"), 0, 1.15, -1.25));
  // dual outboard motors
  for (const sx of [-0.45, 0.45]) {
    tilt.add(mesh(new THREE.BoxGeometry(0.36, 0.75, 0.42), dark, sx, 0.85, -spec.L / 2 - 0.18));
  }
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.1), head);
  hl.position.set(0, 1.0, spec.L * 0.42);
  tilt.add(hl);
  return { root, tilt, paint: [paint], steerGroups: [], spinners: [], brake, head };
}

function buildHeli(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 110, specular: "#cccccc" });
  const dark = lam("#1a1c24");
  const metal = pho("#c5cad6", 120);
  const glass = new THREE.MeshPhongMaterial({ color: "#152b4a", shininess: 140, specular: "#ffffff" });
  const brake = new THREE.MeshBasicMaterial({ color: "#ff2040" });
  const head = new THREE.MeshBasicMaterial({ color: "#fff8c8" });

  // landing skids
  for (const sx of [-0.88, 0.88]) {
    tilt.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 8).rotateX(Math.PI / 2), metal, sx, 0.1, 0.1));
    tilt.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), metal, sx, 0.4, 0.85));
    tilt.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), metal, sx, 0.4, -0.75));
  }
  // main fuselage & bubble cockpit
  tilt.add(mesh(new THREE.BoxGeometry(1.6, 1.2, 2.5), paint, 0, 1.25, 0.1));
  tilt.add(mesh(new THREE.SphereGeometry(0.92, 14, 12).scale(0.88, 0.72, 1.25), glass, 0, 1.28, 1.12));
  // tail boom & vertical fin
  tilt.add(mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.1, 10).rotateX(Math.PI / 2), paint, 0, 1.38, -2.55));
  tilt.add(mesh(new THREE.BoxGeometry(0.1, 0.95, 0.55), paint, 0, 1.72, -3.95));
  tilt.add(mesh(new THREE.BoxGeometry(1.1, 0.08, 0.35), paint, 0, 1.4, -3.55));
  // main rotor mast & spinning blades
  tilt.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 8), dark, 0, 2.08, 0));
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.36, 0);
  rotorMain.add(mesh(new THREE.BoxGeometry(7.2, 0.04, 0.22), dark, 0, 0, 0));
  rotorMain.add(mesh(new THREE.BoxGeometry(0.22, 0.04, 7.2), dark, 0, 0, 0));
  rotorMain.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10), metal, 0, 0, 0));
  tilt.add(rotorMain);
  // tail rotor
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.15, 1.85, -4.05);
  rotorTail.add(mesh(new THREE.BoxGeometry(0.04, 1.15, 0.12), dark, 0, 0, 0));
  rotorTail.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 1.15), dark, 0, 0, 0));
  tilt.add(rotorTail);
  // searchlight nose
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), head);
  hl.position.set(0, 0.85, 2.15);
  tilt.add(hl);
  if (spec.armed) {
    for (const sx of [-1, 1]) {
      tilt.add(mesh(new THREE.BoxGeometry(1.1, 0.12, 0.7), dark, sx * 1.15, 1.35, 0.2));
      tilt.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 10).rotateX(Math.PI / 2), lam("#20242c"), sx * 1.45, 1.2, 0.35));
    }
    tilt.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8).rotateX(Math.PI / 2), dark, 0, 0.65, 2.35));
  }

  return { root, tilt, paint: [paint], steerGroups: [], spinners: [], brake, head, rotorMain, rotorTail };
}

function buildPlane(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 90, specular: "#aaaaaa" });
  const accent = lam("#ff3fa4");
  const dark = lam("#1a1c24");
  const glass = new THREE.MeshPhongMaterial({ color: "#152b4a", shininess: 140, specular: "#ffffff", transparent: true, opacity: 0.8 });
  const brake = new THREE.MeshBasicMaterial({ color: "#ff2040" });
  const head = new THREE.MeshBasicMaterial({ color: "#fff8d0" });

  // Fuselage
  tilt.add(mesh(new THREE.BoxGeometry(1.1, 1.05, 4.6), paint, 0, 1.25, 0));
  tilt.add(mesh(new THREE.BoxGeometry(0.7, 0.7, 2.1), paint, 0, 1.28, -3.1));
  tilt.add(mesh(new THREE.BoxGeometry(1.02, 0.72, 1.65), glass, 0, 1.85, 0.45));
  // High main wings + tailplane
  tilt.add(mesh(new THREE.BoxGeometry(7.4, 0.12, 1.45), paint, 0, 2.18, 0.35));
  tilt.add(mesh(new THREE.BoxGeometry(7.42, 0.13, 0.28), accent, 0, 2.18, -0.2));
  tilt.add(mesh(new THREE.BoxGeometry(2.4, 0.09, 0.75), paint, 0, 1.45, -3.8));
  tilt.add(mesh(new THREE.BoxGeometry(0.12, 1.15, 0.95), accent, 0, 1.95, -3.75));
  // Twin seaplane floats + struts
  for (const sx of [-1, 1]) {
    tilt.add(mesh(new THREE.BoxGeometry(0.45, 0.42, 4.4), lam("#e4e8f0"), sx * 0.95, 0.28, 0.35));
    tilt.add(mesh(new THREE.BoxGeometry(0.08, 0.85, 0.12), dark, sx * 0.75, 0.72, 1.1));
    tilt.add(mesh(new THREE.BoxGeometry(0.08, 0.85, 0.12), dark, sx * 0.75, 0.72, -0.7));
  }
  // Nose propeller
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 1.28, 2.42);
  rotorMain.add(mesh(new THREE.BoxGeometry(2.1, 0.14, 0.06), dark, 0, 0, 0));
  rotorMain.add(mesh(new THREE.BoxGeometry(0.14, 2.1, 0.06), dark, 0, 0, 0));
  tilt.add(rotorMain);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), head);
  hl.position.set(0, 1.15, 2.34);
  tilt.add(hl);

  void spec;
  return { root, tilt, paint: [paint], steerGroups: [], spinners: [], brake, head, rotorMain };
}

function buildTank(spec: VehSpec, color: string): VehMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 45, specular: "#666655" });
  const armorDark = lam("#2a3222");
  const trackMat = lam("#141518");
  const wheelMat = lam("#3d4632");
  const brake = new THREE.MeshBasicMaterial({ color: "#ff2040" });
  const head = new THREE.MeshBasicMaterial({ color: "#fff2b8" });
  const { L, W } = spec;

  // Armored lower hull & sloped glacis
  tilt.add(mesh(new THREE.BoxGeometry(W * 0.72, 1.05, L * 0.9), paint, 0, 0.85, 0));
  const glacis = mesh(new THREE.BoxGeometry(W * 0.7, 0.45, 1.2), paint, 0, 1.05, L * 0.42);
  glacis.rotation.x = 0.42;
  tilt.add(glacis);

  // Heavy left & right caterpillar tracks + road wheels
  const spinners: THREE.Object3D[] = [];
  const wheelGeo = shared(new THREE.CylinderGeometry(0.36, 0.36, 0.56, 12).rotateZ(Math.PI / 2));
  for (const sx of [-1, 1]) {
    const tx = sx * (W * 0.43);
    tilt.add(mesh(new THREE.BoxGeometry(0.62, 0.85, L * 0.98), trackMat, tx, 0.52, 0));
    tilt.add(mesh(new THREE.BoxGeometry(0.68, 0.22, L * 1.02), armorDark, tx, 1.05, 0));
    for (let i = -2; i <= 2; i++) {
      const w = mesh(wheelGeo, wheelMat, tx, 0.42, i * 1.15);
      tilt.add(w);
      spinners.push(w);
    }
  }

  // Headlights
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), head);
    hl.position.set(sx * W * 0.28, 1.18, L * 0.46);
    tilt.add(hl);
  }

  // Rotating Turret + Long 120mm Cannon Barrel
  const turret = new THREE.Group();
  turret.position.set(0, 1.48, -0.15);
  turret.add(mesh(new THREE.BoxGeometry(2.1, 0.75, 2.65), paint, 0, 0.32, 0));
  turret.add(mesh(new THREE.BoxGeometry(1.65, 0.5, 1.2), armorDark, 0, 0.38, -1.3));
  turret.add(mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.26, 10), armorDark, -0.45, 0.78, -0.35));
  // Gun mantlet + barrel (+Z forward)
  turret.add(mesh(new THREE.BoxGeometry(0.65, 0.45, 0.6), armorDark, 0, 0.35, 1.35));
  turret.add(mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.85, 12).rotateX(Math.PI / 2), armorDark, 0, 0.36, 3.25));
  turret.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.45, 12).rotateX(Math.PI / 2), trackMat, 0, 0.36, 5.1));
  tilt.add(turret);

  return { root, tilt, paint: [paint], steerGroups: [], spinners, brake, head, turret };
}

export function makeRider(look: PedLook): PedModel {
  const rider = buildPed(look);
  rider.setWeapon("none");
  rider.root.position.set(0, 0.18, -0.3);
  rider.legL.rotation.x = -1.0;
  rider.legR.rotation.x = -1.0;
  rider.legL.position.x = -0.2;
  rider.legR.position.x = 0.2;
  rider.armL.rotation.x = -1.2;
  rider.armR.rotation.x = -1.2;
  rider.armL.position.x = -0.35;
  rider.armR.position.x = 0.35;
  rider.root.rotation.x = 0.35;
  return rider;
}
