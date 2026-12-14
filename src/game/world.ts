import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AIRPORT, BARS, CITY, GANG_TURFS, HOSPITAL, MAP, MISSION_PADS, NR, P, POLICE_STATION, PROPERTIES, ROADS, WARDROBE, XL, ZL, mulberry32, shoreX } from "./constants";
import * as TX from "./textures";

export interface AABB {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h?: number;
}
export interface Circle {
  x: number;
  z: number;
  r: number;
}

export class StaticGrid {
  cell = 40;
  aabbs: AABB[] = [];
  circles: Circle[] = [];
  private ga = new Map<number, AABB[]>();
  private gc = new Map<number, Circle[]>();
  private key(cx: number, cz: number) {
    return (cx + 200) * 1000 + (cz + 200);
  }
  addAABB(b: AABB) {
    this.aabbs.push(b);
    for (let cx = Math.floor(b.x0 / this.cell); cx <= Math.floor(b.x1 / this.cell); cx++)
      for (let cz = Math.floor(b.z0 / this.cell); cz <= Math.floor(b.z1 / this.cell); cz++) {
        const k = this.key(cx, cz);
        let a = this.ga.get(k);
        if (!a) this.ga.set(k, (a = []));
        a.push(b);
      }
  }
  addCircle(c: Circle) {
    this.circles.push(c);
    const k = this.key(Math.floor(c.x / this.cell), Math.floor(c.z / this.cell));
    let a = this.gc.get(k);
    if (!a) this.gc.set(k, (a = []));
    a.push(c);
  }
  queryA(x: number, z: number, r: number, out: AABB[]) {
    out.length = 0;
    for (let cx = Math.floor((x - r) / this.cell); cx <= Math.floor((x + r) / this.cell); cx++)
      for (let cz = Math.floor((z - r) / this.cell); cz <= Math.floor((z + r) / this.cell); cz++) {
        const a = this.ga.get(this.key(cx, cz));
        if (a) for (const b of a) if (out.indexOf(b) < 0) out.push(b);
      }
    return out;
  }
  queryC(x: number, z: number, r: number, out: Circle[]) {
    out.length = 0;
    for (let cx = Math.floor((x - r) / this.cell); cx <= Math.floor((x + r) / this.cell); cx++)
      for (let cz = Math.floor((z - r) / this.cell); cz <= Math.floor((z + r) / this.cell); cz++) {
        const a = this.gc.get(this.key(cx, cz));
        if (a) for (const c of a) out.push(c);
      }
    return out;
  }
  private tmp: AABB[] = [];
  private tmpC: Circle[] = [];
  pointSolid(x: number, z: number, pad = 0, y = 1.2) {
    for (const b of this.queryA(x, z, 1, this.tmp)) {
      if (b.h !== undefined && y > b.h) continue;
      if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true;
    }
    if (y <= 7) {
      for (const c of this.queryC(x, z, 2, this.tmpC)) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + pad) ** 2) return true;
    }
    return false;
  }
}

export interface Ramp {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  w: number;
  len: number;
  h: number;
}

export interface Hydrant {
  x: number;
  z: number;
  broken: boolean;
  sprayT: number;
  mesh: THREE.Group;
}

export interface World {
  grid: StaticGrid;
  payNSpray: { x: number; z: number; r: number };
  gunShop: { x: number; z: number; r: number };
  helipad: { x: number; z: number };
  ramps: Ramp[];
  hydrants: Hydrant[];
  signalNSGreen: boolean;
  rampHeight(x: number, z: number): { y: number; slope: number; dirX: number; dirZ: number } | null;
  mapCanvas: HTMLCanvasElement;
  heartSpots: [number, number][];
  armorSpots: [number, number][];
  update(t: number, dt: number, camPos: THREE.Vector3, dayFactor?: number): void;
}

const WALL_PASTEL = ["#ff9fc4", "#f2638f", "#ffc9a3", "#9fe8d2", "#4fc9c4", "#8fc7f0", "#c9a8f0", "#fff1cf", "#f4f4f4", "#ffe27a", "#ff8f7a"];
const WALL_DOWNTOWN = ["#8fa9c8", "#b8c4d4", "#6fb3c8", "#d9c3e6", "#f4f4f4", "#9fe8d2", "#ffc9a3"];
const NEON = ["#ff3fa4", "#2ff3ff", "#ffe93d", "#7dff6b", "#ff8a2b", "#b57bff"];
const SIGNS = ["HOTEL", "CLUB", "MOTEL", "DINER", "PALMS", "LOUNGE", "CAFE", "NEON", "TROPICS", "BAR", "MIAMI", "FLAMINGO", "OCEAN", "PARADISE", "DISCO", "LIQUOR", "SUNSET", "CASINO", "VIDEO", "PIZZA", "ARCADE", "TIKI", "SPLASH", "COCKTAILS"];

function palmGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, col: THREE.Color, col2?: THREE.Color) => {
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    const pos = g.attributes.position;
    let miny = Infinity,
      maxy = -Infinity;
    for (let i = 0; i < n; i++) {
      miny = Math.min(miny, pos.getY(i));
      maxy = Math.max(maxy, pos.getY(i));
    }
    for (let i = 0; i < n; i++) {
      const t = col2 ? (pos.getY(i) - miny) / Math.max(0.001, maxy - miny) : 0;
      const c = col2 ? col.clone().lerp(col2, t) : col;
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    if (g.getAttribute("uv")) g.deleteAttribute("uv");
    return g;
  };
  let px = 0,
    py = 0;
  const segs = 6,
    h = 1.3;
  for (let i = 0; i < segs; i++) {
    const lean = 0.06 * i + 0.04;
    const cyl = new THREE.CylinderGeometry(0.2 - i * 0.015, 0.26 - i * 0.015, h, 6);
    cyl.translate(0, h / 2, 0);
    cyl.rotateZ(-lean);
    cyl.translate(px, py, 0);
    px += Math.sin(lean) * h;
    py += Math.cos(lean) * h;
    parts.push(paint(cyl.toNonIndexed(), new THREE.Color(i % 2 ? "#7a5a3a" : "#8c6a45")));
  }
  const frondCount = 9;
  for (let f = 0; f < frondCount; f++) {
    const seg = 5;
    const verts: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const d = t * 3.6;
      const drop = -t * t * 2.4 + t * 0.5;
      const w = 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1)) + 0.05;
      verts.push(d, drop, -w, d, drop, w);
      if (i < seg) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const ng = g.toNonIndexed();
    paint(ng, new THREE.Color("#2b8a45"), new THREE.Color("#7fd98a"));
    ng.rotateY((f / frondCount) * Math.PI * 2 + (f % 2) * 0.2);
    ng.rotateZ(0);
    ng.translate(px, py, 0);
    parts.push(ng);
  }
  const m = mergeGeometries(parts, false)!;
  return m;
}

function lampGeometries() {
  const pole = new THREE.CylinderGeometry(0.12, 0.16, 8, 6);
  pole.translate(0, 4, 0);
  const arm = new THREE.BoxGeometry(2.2, 0.14, 0.14);
  arm.translate(1.0, 8, 0);
  const col = new THREE.Color("#4a4a58");
  const parts = [pole.toNonIndexed(), arm.toNonIndexed()];
  parts.forEach((g) => {
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  });
  const head = new THREE.BoxGeometry(0.9, 0.18, 0.4);
  head.translate(2.0, 7.9, 0);
  return { body: mergeGeometries(parts, false)!, head };
}

export function buildWorld(scene: THREE.Scene): World {
  const rng = mulberry32(1986);
  const R = (a: number, b: number) => a + rng() * (b - a);
  const RP = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const grid = new StaticGrid();

  /* ---------- sky ---------- */
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 16),
    new THREE.MeshBasicMaterial({ map: TX.makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  sky.renderOrder = -10;
  skyGroup.add(sky);
  const sunDir = new THREE.Vector3(0.93, 0.2, 0.3).normalize();
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.makeSunTexture(), fog: false, depthWrite: false, transparent: true }));
  sun.scale.set(380, 380, 1);
  sun.position.copy(sunDir).multiplyScalar(760);
  sun.renderOrder = -9;
  skyGroup.add(sun);
  // clouds
  const glow = TX.makeGlowTexture();
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: i % 2 ? "#ffb6d9" : "#ffe0c0", fog: false, transparent: true, opacity: 0.55, depthWrite: false })
    );
    const a = rng() * Math.PI * 2;
    const el = 0.08 + rng() * 0.28;
    s.position.set(Math.cos(a) * 700, el * 700, Math.sin(a) * 700);
    s.scale.set(R(160, 300), R(24, 40), 1);
    s.renderOrder = -8;
    skyGroup.add(s);
  }

  /* ---------- ground / one-sided east ocean ---------- */
  const waterTex = TX.makeWaterTexture();
  waterTex.repeat.set(90, 160);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 2600).rotateX(-Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: "#7fe0f0", map: waterTex, specular: "#ffd0a0", shininess: 70 })
  );
  // Ocean ONLY on the East side (x > ~395)
  water.position.set(1095, -0.45, 0);
  water.receiveShadow = true;
  scene.add(water);

  // Vast green/suburban Mainland terrain extending West, North, South (no ocean on 3 sides!)
  const mainlandGeo = new THREE.PlaneGeometry(1560, 2400).rotateX(-Math.PI / 2);
  const mainlandMat = new THREE.MeshLambertMaterial({ color: "#688e56" });
  const mainland = new THREE.Mesh(mainlandGeo, mainlandMat);
  mainland.position.set(-470, -0.05, 0);
  mainland.receiveShadow = true;
  scene.add(mainland);

  // Urban city asphalt/sand base inside city & beach
  const sandTex = TX.makeSandTexture();
  sandTex.repeat.set(65, 80);
  const cityBase = new THREE.Mesh(new THREE.BoxGeometry(660, 2, 700), new THREE.MeshLambertMaterial({ color: "#9c9488" }));
  cityBase.position.set(-20, -1.01, 0);
  cityBase.receiveShadow = true;
  scene.add(cityBase);

  // Organic curved East Beach & Coastline polygon
  const beachShape = new THREE.Shape();
  beachShape.moveTo(295, -900);
  for (let bz = -900; bz <= 900; bz += 25) {
    beachShape.lineTo(shoreX(bz), bz);
  }
  beachShape.lineTo(295, 900);
  beachShape.closePath();
  const beachGeo = new THREE.ShapeGeometry(beachShape);
  beachGeo.rotateX(Math.PI / 2);
  const beachMesh = new THREE.Mesh(beachGeo, new THREE.MeshLambertMaterial({ map: sandTex }));
  beachMesh.position.y = 0.01;
  beachMesh.receiveShadow = true;
  scene.add(beachMesh);

  // Curved wet sand / foam strip along shoreX(z)
  const foamPts: THREE.Vector3[] = [];
  for (let bz = -850; bz <= 850; bz += 25) {
    foamPts.push(new THREE.Vector3(shoreX(bz) + 1.2, 0.03, bz));
  }
  const foamGeo = new THREE.BufferGeometry().setFromPoints(foamPts);
  const foam = new THREE.Line(foamGeo, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 }));
  scene.add(foam);

  // Countryside exit highways extending West, North & South into Mainland
  const hwyMat = new THREE.MeshLambertMaterial({ color: "#34323f" });
  for (const hr of [-200, 40]) {
    // North & South exits
    const nh = new THREE.Mesh(new THREE.PlaneGeometry(20, 260).rotateX(-Math.PI / 2), hwyMat);
    nh.position.set(hr, 0.02, -420);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(20, 260).rotateX(-Math.PI / 2), hwyMat);
    sh.position.set(hr, 0.02, 420);
    // West exit
    const wh = new THREE.Mesh(new THREE.PlaneGeometry(260, 20).rotateX(-Math.PI / 2), hwyMat);
    wh.position.set(-420, 0.02, hr);
    scene.add(nh, sh, wh);
  }

  // Scenic low-poly Mainland hills on West / North / South outskirts
  for (let i = 0; i < 18; i++) {
    const side = i % 3;
    const hx = side === 0 ? R(-760, -490) : R(-480, 260);
    const hz = side === 0 ? R(-520, 520) : side === 1 ? R(-720, -490) : R(490, 720);
    const rad = R(40, 85);
    const ht = R(12, 34);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, ht, 8), new THREE.MeshLambertMaterial({ color: i % 2 ? "#557d47" : "#4b713f" }));
    hill.position.set(hx, ht / 2 - 1, hz);
    scene.add(hill);
  }

  /* ---------- roads ---------- */
  const roadTex = TX.makeRoadTexture();
  roadTex.repeat.set(1, 580 / 40);
  const roadMat = new THREE.MeshLambertMaterial({ map: roadTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const roadGeo = new THREE.PlaneGeometry(20, 580).rotateX(-Math.PI / 2);
  for (let i = 0; i < NR; i++) {
    const v = new THREE.Mesh(roadGeo, roadMat);
    v.position.set(ROADS[i], 0.03, 0);
    v.receiveShadow = true;
    scene.add(v);
    const hz = new THREE.Mesh(roadGeo, roadMat);
    hz.rotation.y = Math.PI / 2;
    hz.position.set(0, 0.03, ROADS[i]);
    hz.receiveShadow = true;
    scene.add(hz);
  }
  const asphaltTex = TX.makeAsphaltTexture();
  asphaltTex.repeat.set(5, 5);
  const interMat = new THREE.MeshLambertMaterial({ map: asphaltTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const inter = new THREE.InstancedMesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), interMat, NR * NR);
  inter.receiveShadow = true;
  const zebraMat = new THREE.MeshLambertMaterial({ map: TX.makeZebraTexture(), transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const zebra = new THREE.InstancedMesh(new THREE.PlaneGeometry(4, 20).rotateX(-Math.PI / 2), zebraMat, NR * NR * 4);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3(1, 1, 1);
  let ii = 0,
    zi = 0;
  for (let a = 0; a < NR; a++)
    for (let b = 0; b < NR; b++) {
      const x = ROADS[a],
        z = ROADS[b];
      m4.compose(new THREE.Vector3(x, 0.04, z), q.identity(), sc);
      inter.setMatrixAt(ii++, m4);
      for (const s of [-1, 1]) {
        m4.compose(new THREE.Vector3(x + s * 12, 0.05, z), q.identity(), sc);
        zebra.setMatrixAt(zi++, m4);
        const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
        m4.compose(new THREE.Vector3(x, 0.05, z + s * 12), qy, sc);
        zebra.setMatrixAt(zi++, m4);
      }
    }
  scene.add(inter, zebra);

  /* ---------- materials ---------- */
  const win = TX.makeWindowTextures();
  const wallCache = new Map<string, THREE.MeshLambertMaterial>();
  const wallMat = (c: string) => {
    let m = wallCache.get(c);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: c, map: win.map, emissive: 0xffffff, emissiveMap: win.emissive, emissiveIntensity: 0.75 });
      wallCache.set(c, m);
    }
    return m;
  };
  const roofMat = new THREE.MeshLambertMaterial({ color: "#8d8a99" });
  const basicCache = new Map<string, THREE.MeshBasicMaterial>();
  const basic = (c: string) => {
    let m = basicCache.get(c);
    if (!m) basicCache.set(c, (m = new THREE.MeshBasicMaterial({ color: c })));
    return m;
  };
  const lambertCache = new Map<string, THREE.MeshLambertMaterial>();
  const lambert = (c: string) => {
    let m = lambertCache.get(c);
    if (!m) lambertCache.set(c, (m = new THREE.MeshLambertMaterial({ color: c })));
    return m;
  };

  function boxGeo(w: number, h: number, d: number) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const rows = Math.max(1, Math.round(h / 4)) / 8;
    for (let f = 0; f < 6; f++) {
      let su = 1,
        sv = 1;
      if (f < 2) {
        su = Math.max(1, Math.round(d / 16));
        sv = rows;
      } else if (f >= 4) {
        su = Math.max(1, Math.round(w / 16));
        sv = rows;
      }
      for (let i = 0; i < 4; i++) {
        const idx = f * 4 + i;
        uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
      }
    }
    return g;
  }

  const G0 = 0.2; // slab top height

  function addBuilding(cx: number, cz: number, w: number, d: number, h: number, color: string, opts: { trim?: boolean; awning?: boolean; sign?: boolean; face?: number; downtown?: boolean }) {
    const mw = wallMat(color);
    const mesh = new THREE.Mesh(boxGeo(w, h, d), [mw, mw, roofMat, roofMat, mw, mw]);
    mesh.position.set(cx, G0 + h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    const totalH = G0 + h + (h > 30 ? h * 0.28 : 0.4);
    grid.addAABB({ x0: cx - w / 2 - 0.2, x1: cx + w / 2 + 0.2, z0: cz - d / 2 - 0.2, z1: cz + d / 2 + 0.2, h: totalH });
    // cornice
    const cor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.7, d + 0.7), lambert("#f5efe6"));
    cor.position.set(cx, G0 + h + 0.05, cz);
    scene.add(cor);
    let topY = G0 + h + 0.4;
    if (opts.trim) {
      const nc = RP(NEON);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.3, d + 0.9), basic(nc));
      strip.position.set(cx, G0 + h - 0.6, cz);
      scene.add(strip);
    }
    if (h > 30) {
      const th = h * 0.28,
        tw = w * 0.62,
        td = d * 0.62;
      const tier = new THREE.Mesh(boxGeo(tw, th, td), [mw, mw, roofMat, roofMat, mw, mw]);
      tier.position.set(cx, topY + th / 2, cz);
      tier.castShadow = true;
      scene.add(tier);
      if (opts.trim || rng() < 0.5) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.5, 0.3, td + 0.5), basic(RP(NEON)));
        strip.position.set(cx, topY + th - 0.4, cz);
        scene.add(strip);
      }
      topY += th;
      if (rng() < 0.6) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 10, 5), lambert("#cfcfd8"));
        ant.position.set(cx, topY + 5, cz);
        scene.add(ant);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 6), basic("#ff2a4a"));
        tip.position.set(cx, topY + 10, cz);
        scene.add(tip);
      }
    } else {
      const n = Math.floor(R(0, 3));
      for (let i = 0; i < n; i++) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(R(1.5, 3), R(1, 2), R(1.5, 3)), lambert("#b8b6c4"));
        ac.position.set(cx + R(-w / 3, w / 3), topY + 0.8, cz + R(-d / 3, d / 3));
        scene.add(ac);
      }
    }
    // face towards street
    const face = opts.face ?? Math.floor(rng() * 4); // 0:+x 1:-x 2:+z 3:-z
    const nx = face === 0 ? 1 : face === 1 ? -1 : 0;
    const nz = face === 2 ? 1 : face === 3 ? -1 : 0;
    const faceW = nx !== 0 ? d : w;
    if (opts.awning && h < 40) {
      const aw = new THREE.Mesh(
        new THREE.BoxGeometry(nx !== 0 ? 2.4 : faceW * 0.9, 0.3, nx !== 0 ? faceW * 0.9 : 2.4),
        lambert(RP(["#ff4fa0", "#27c9c0", "#ffd24a", "#ffffff", "#ff7a4a"]))
      );
      aw.position.set(cx + nx * (w / 2 + 1.1), G0 + 4.3, cz + nz * (d / 2 + 1.1));
      aw.castShadow = true;
      scene.add(aw);
    }
    if (opts.sign) {
      const label = RP(SIGNS);
      const col = RP(NEON);
      const sw = Math.min(faceW * 0.8, 12);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 4), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign(label, col), transparent: true }));
      const sy = Math.min(h - 2, h < 14 ? h - 2.2 : 7.5);
      sign.position.set(cx + nx * (w / 2 + 0.2), G0 + sy, cz + nz * (d / 2 + 0.2));
      sign.rotation.y = face === 0 ? Math.PI / 2 : face === 1 ? -Math.PI / 2 : face === 2 ? 0 : Math.PI;
      scene.add(sign);
    }
  }

  /* ---------- palms & lamps collections ---------- */
  const palmPos: [number, number, number][] = [];
  const lampPos: [number, number, number][] = [];
  const addPalm = (x: number, z: number, collide = true) => {
    palmPos.push([x, z, R(0.9, 1.4)]);
    if (collide) grid.addCircle({ x, z, r: 0.7 });
  };

  /* ---------- blocks ---------- */
  const slabGeo = new THREE.BoxGeometry(60, 0.2, 60);
  const sideTex = TX.makeSidewalkTexture();
  sideTex.repeat.set(3.75, 3.75);
  const slabMat = new THREE.MeshLambertMaterial({ map: sideTex });
  const grassTex = TX.makeGrassTexture();
  grassTex.repeat.set(6, 6);
  const grassMat = new THREE.MeshLambertMaterial({ map: grassTex });
  const parks = new Set(["1,5", "3,1", "5,5", "6,3", "0,0", "5,0"]);
  const parkBlocks: [number, number][] = [];
  const spawnVeh = { sprayX: 0, sprayZ: 0, gunX: 0, gunZ: 0 };
  const sprayBlock = "4,3";
  const gunBlock = "5,3";
  const policeBlock = "4,1";
  const malibuBlock = "5,2";
  const hospitalBlock = "5,4";
  const barBlock = "6,5";

  // Vice Canal bridge railings across bx = 2 (x = -108 .. -52)
  for (const rz of ROADS) {
    for (const side of [-1, 1]) {
      const bzPos = rz + side * 10.3;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(56, 1.0, 0.5), lambert("#b8b4c8"));
      rail.position.set(-80, 0.5, bzPos);
      rail.castShadow = true;
      scene.add(rail);
      grid.addAABB({ x0: -108, x1: -52, z0: bzPos - 0.3, z1: bzPos + 0.3, h: 1.2 });
    }
  }

  for (let bx = 0; bx < NR - 1; bx++)
    for (let bz = 0; bz < NR - 1; bz++) {
      const cx = (bx - 3) * P,
        cz = (bz - 3) * P;
      const key = `${bx},${bz}`;
      if (bx === 2) {
        // Vice Waterway / Canal separating Downtown & Ocean Beach
        const canalWater = new THREE.Mesh(new THREE.PlaneGeometry(54, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2b86ad" }));
        canalWater.position.set(cx, 0.03, cz);
        scene.add(canalWater);
        for (const bank of [-1, 1]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 0.45, 60), lambert("#9490a4"));
          wall.position.set(cx + bank * 28.5, 0.22, cz);
          wall.receiveShadow = true;
          scene.add(wall);
        }
        continue;
      }
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.set(cx, 0.1, cz);
      slab.receiveShadow = true;
      scene.add(slab);
      // lamps around the block
      for (const t of [-15, 15]) {
        lampPos.push([cx + t, cz + 28.5, Math.PI / 2]);
        lampPos.push([cx + t, cz - 28.5, -Math.PI / 2]);
        lampPos.push([cx + 28.5, cz + t, 0]);
        lampPos.push([cx - 28.5, cz + t, Math.PI]);
      }
      if (parks.has(key)) {
        parkBlocks.push([cx, cz]);
        const grass = new THREE.Mesh(new THREE.PlaneGeometry(52, 52).rotateX(-Math.PI / 2), grassMat);
        grass.position.set(cx, 0.22, cz);
        grass.receiveShadow = true;
        scene.add(grass);
        // paths
        const pathMat = lambert("#e8d8b8");
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(52, 0.05, 4), pathMat);
        p1.position.set(cx, 0.24, cz);
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.05, 52), pathMat);
        p2.position.set(cx, 0.24, cz);
        scene.add(p1, p2);
        // fountain
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 0.9, 20), lambert("#f2d7e6"));
        basin.position.set(cx, 0.65, cz);
        basin.castShadow = true;
        const wat = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.1, 20), new THREE.MeshPhongMaterial({ color: "#46d7e6", shininess: 80 }));
        wat.position.set(cx, 1.05, cz);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 3.2, 10), lambert("#f2d7e6"));
        col.position.set(cx, 2.2, cz);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), basic("#7ff4ff"));
        top.position.set(cx, 4, cz);
        scene.add(basin, wat, col, top);
        grid.addCircle({ x: cx, z: cz, r: 5.4 });
        for (let i = 0; i < 14; i++) {
          const px = cx + R(-24, 24),
            pz = cz + R(-24, 24);
          if (Math.abs(px - cx) < 5 && Math.abs(pz - cz) < 5) continue;
          addPalm(px, pz);
        }
        for (const [sx, sz] of [
          [-20, -20],
          [20, -20],
          [-20, 20],
          [20, 20],
        ])
          addPalm(cx + sx, cz + sz);
        continue;
      }
      // building lots
      const downtown = bx <= 1;
      const beach = bx === 6;
      const palette = downtown ? WALL_DOWNTOWN : WALL_PASTEL;
      type Lot = { x: number; z: number; w: number; d: number };
      let lots: Lot[] = [];
      if (key === sprayBlock) {
        lots = [{ x: cx + 6, z: cz, w: 23, d: 48 }, { x: cx + 18, z: cz, w: 0, d: 0 }];
        lots.pop();
        // garage handled separately + one tall building
        lots = [{ x: cx + 14, z: cz, w: 22, d: 48 }];
        // garage
        const gx = cx - 14,
          gz = cz;
        const gm = wallMat("#ffe27a");
        const garage = new THREE.Mesh(boxGeo(20, 7, 26), [gm, gm, roofMat, roofMat, gm, gm]);
        garage.position.set(gx, G0 + 3.5, gz);
        garage.castShadow = true;
        scene.add(garage);
        grid.addAABB({ x0: gx - 10, x1: gx + 10, z0: gz - 13, z1: gz + 13, h: G0 + 7 });
        const door = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshBasicMaterial({ color: "#5a2a8a" }));
        door.position.set(gx - 10.05, G0 + 2.6, gz);
        door.rotation.y = -Math.PI / 2;
        scene.add(door);
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("MODS & SPRAY", "#ffe93d", "#3a0f5a"), transparent: true }));
        sgn.position.set(gx - 10.1, G0 + 8.5, gz);
        sgn.rotation.y = -Math.PI / 2;
        scene.add(sgn);
        const sgnBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 16.4), basic("#ff3fa4"));
        sgnBack.position.set(gx - 10.0, G0 + 8.5, gz);
        scene.add(sgnBack);
        spawnVeh.sprayX = cx - 40;
        spawnVeh.sprayZ = cz;
      } else if (key === gunBlock) {
        lots = [{ x: cx - 13, z: cz, w: 22, d: 48 }];
        const gx = cx + 13,
          gz = cz;
        const gm = wallMat("#c94a5a");
        const shop = new THREE.Mesh(boxGeo(20, 8, 28), [gm, gm, roofMat, roofMat, gm, gm]);
        shop.position.set(gx, G0 + 4, gz);
        shop.castShadow = true;
        scene.add(shop);
        grid.addAABB({ x0: gx - 10, x1: gx + 10, z0: gz - 14, z1: gz + 14, h: G0 + 8 });
        const door = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), new THREE.MeshBasicMaterial({ color: "#1c0e24" }));
        door.position.set(gx + 10.06, G0 + 2.35, gz);
        door.rotation.y = Math.PI / 2;
        scene.add(door);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 18), lambert("#ff3a4a"));
        aw.position.set(gx + 11.4, G0 + 4.9, gz);
        scene.add(aw);
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("AMMU-NATION", "#ff3a4a", "#1e0712"), transparent: true }));
        sgn.position.set(gx + 10.15, G0 + 8.2, gz);
        sgn.rotation.y = Math.PI / 2;
        scene.add(sgn);
        const sgnBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.9, 18.4), basic("#ffe93d"));
        sgnBack.position.set(gx + 10.02, G0 + 8.2, gz);
        scene.add(sgnBack);
        spawnVeh.gunX = cx + 26.5;
        spawnVeh.gunZ = cz;
      } else if (key === policeBlock) {
        lots = [{ x: cx, z: cz - 14, w: 44, d: 18 }];
        const px = cx,
          pz = cz + 6;
        const pm = wallMat("#d9e4f5");
        const hq = new THREE.Mesh(boxGeo(34, 11, 20), [pm, pm, roofMat, roofMat, pm, pm]);
        hq.position.set(px, G0 + 5.5, pz);
        hq.castShadow = true;
        scene.add(hq);
        grid.addAABB({ x0: px - 17, x1: px + 17, z0: pz - 10, z1: pz + 10, h: G0 + 11 });
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(34.2, 1.4, 20.2), lambert("#1d3e7a"));
        stripe.position.set(px, G0 + 2.4, pz);
        scene.add(stripe);
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(18, 4), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("VCPD POLICE", "#2ff3ff", "#0e1d42"), transparent: true }));
        sgn.position.set(px, G0 + 9.2, pz + 10.15);
        scene.add(sgn);
        const beaconB = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.2), basic("#2060ff"));
        beaconB.position.set(px - 2, G0 + 11.4, pz + 7);
        const beaconR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.2), basic("#ff2040"));
        beaconR.position.set(px + 2, G0 + 11.4, pz + 7);
        scene.add(beaconB, beaconR);
      } else if (key === malibuBlock) {
        lots = [{ x: cx, z: cz - 15, w: 46, d: 16 }];
        const mx = cx,
          mz = cz + 7;
        const mm = wallMat("#33184a");
        const club = new THREE.Mesh(boxGeo(36, 10, 22), [mm, mm, roofMat, roofMat, mm, mm]);
        club.position.set(mx, G0 + 5, mz);
        club.castShadow = true;
        scene.add(club);
        grid.addAABB({ x0: mx - 18, x1: mx + 18, z0: mz - 11, z1: mz + 11, h: G0 + 10 });
        const neonBand = new THREE.Mesh(new THREE.BoxGeometry(36.3, 0.6, 22.3), basic("#ff3fa4"));
        neonBand.position.set(mx, G0 + 9.6, mz);
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("MALIBU CLUB", "#ff3fa4", "#1b0830"), transparent: true }));
        sgn.position.set(mx, G0 + 7.2, mz + 11.15);
        const carpet = new THREE.Mesh(new THREE.BoxGeometry(6, 0.06, 9), lambert("#b81840"));
        carpet.position.set(mx, G0 + 0.04, mz + 15.5);
        scene.add(neonBand, sgn, carpet);
      } else if (key === hospitalBlock) {
        lots = [{ x: cx, z: cz - 15, w: 46, d: 16 }];
        const hx = cx,
          hz = cz + 7;
        const hm = wallMat("#f2f6fb");
        const hosp = new THREE.Mesh(boxGeo(36, 12, 22), [hm, hm, roofMat, roofMat, hm, hm]);
        hosp.position.set(hx, G0 + 6, hz);
        hosp.castShadow = true;
        scene.add(hosp);
        grid.addAABB({ x0: hx - 18, x1: hx + 18, z0: hz - 11, z1: hz + 11, h: G0 + 12 });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 0.25), basic("#e8203a"));
        c1.position.set(hx, G0 + 8.5, hz + 11.15);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 0.25), basic("#e8203a"));
        c2.position.set(hx, G0 + 8.5, hz + 11.15);
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.6), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("HOSPITAL", "#ff3a4a", "#ffffff"), transparent: true }));
        sgn.position.set(hx, G0 + 4.4, hz + 11.15);
        scene.add(c1, c2, sgn);
      } else if (key === barBlock) {
        lots = [{ x: cx, z: cz - 15, w: 46, d: 16 }];
        const bxPos = cx,
          bzPos = cz + 7;
        const bm = wallMat("#4a2540");
        const bar = new THREE.Mesh(boxGeo(32, 8, 20), [bm, bm, roofMat, roofMat, bm, bm]);
        bar.position.set(bxPos, G0 + 4, bzPos);
        bar.castShadow = true;
        scene.add(bar);
        grid.addAABB({ x0: bxPos - 16, x1: bxPos + 16, z0: bzPos - 10, z1: bzPos + 10, h: G0 + 8 });
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("SUNSET BAR", "#ffe93d", "#2c0e28"), transparent: true }));
        sgn.position.set(bxPos, G0 + 6.4, bzPos + 10.15);
        scene.add(sgn);
      } else if (downtown) {
        if (rng() < 0.65) lots = [{ x: cx, z: cz, w: 46, d: 46 }];
        else if (rng() < 0.5) lots = [{ x: cx - 12.5, z: cz, w: 23, d: 48 }, { x: cx + 12.5, z: cz, w: 23, d: 48 }];
        else lots = [{ x: cx, z: cz - 12.5, w: 48, d: 23 }, { x: cx, z: cz + 12.5, w: 48, d: 23 }];
      } else if (beach) {
        lots = [{ x: cx, z: cz - 12.5, w: 48, d: 23 }, { x: cx, z: cz + 12.5, w: 48, d: 23 }];
      } else {
        const r = rng();
        if (r < 0.4)
          lots = [
            { x: cx - 12.5, z: cz - 12.5, w: 23, d: 23 },
            { x: cx + 12.5, z: cz - 12.5, w: 23, d: 23 },
            { x: cx - 12.5, z: cz + 12.5, w: 23, d: 23 },
            { x: cx + 12.5, z: cz + 12.5, w: 23, d: 23 },
          ];
        else if (r < 0.7) lots = [{ x: cx - 12.5, z: cz, w: 23, d: 48 }, { x: cx + 12.5, z: cz, w: 23, d: 48 }];
        else lots = [{ x: cx, z: cz, w: 46, d: 46 }];
      }
      for (const lot of lots) {
        let h: number;
        if (downtown) h = lots.length === 1 ? R(55, 125) : R(40, 95);
        else if (beach) h = R(10, 24);
        else h = lots.length === 4 ? R(10, 28) : R(14, 42);
        const ox = lot.x - cx,
          oz = lot.z - cz;
        let face: number;
        if (Math.abs(ox) < 1 && Math.abs(oz) < 1) face = Math.floor(rng() * 4);
        else if (beach) face = 0;
        else if (Math.abs(ox) > Math.abs(oz)) face = ox > 0 ? 0 : 1;
        else face = oz > 0 ? 2 : 3;
        addBuilding(lot.x, lot.z, lot.w, lot.d, h, RP(palette), {
          trim: beach || rng() < 0.45,
          awning: !downtown || rng() < 0.4,
          sign: rng() < (beach ? 0.95 : 0.6),
          face,
          downtown,
        });
      }
      // palms in sidewalks
      const pr = beach ? 0.9 : 0.35;
      for (const [sx, sz] of [
        [-28.5, -28.5],
        [28.5, -28.5],
        [-28.5, 28.5],
        [28.5, 28.5],
      ])
        if (rng() < pr) addPalm(cx + sx, cz + sz);
      if (beach) for (const t of [-6, 6]) addPalm(cx + 28.5, cz + t);
    }

  /* ---------- beach & boardwalk ---------- */
  const board = new THREE.Mesh(new THREE.BoxGeometry(14, 0.25, 580), lambert("#c99a68"));
  board.position.set(299, 0.12, 0);
  board.receiveShadow = true;
  scene.add(board);
  for (let z = -276; z <= 276; z += 24) addPalm(309, z + R(-3, 3));
  for (let i = 0; i < 26; i++) {
    const ux = R(322, 395),
      uz = R(-280, 280);
    const col = RP(["#ff4fa0", "#27c9c0", "#ffd24a", "#ffffff", "#ff7a4a"]);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 5), lambert("#eeeeee"));
    pole.position.set(ux, 1.4, uz);
    const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.9, 8), lambert(col));
    top.position.set(ux, 2.9, uz);
    top.castShadow = true;
    const towel = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 2), lambert(RP(["#ff9fc4", "#9fe8d2", "#ffe27a"])));
    towel.position.set(ux + 2, 0.04, uz + R(-1, 1));
    scene.add(pole, top, towel);
  }
  // lifeguard towers
  for (const lz of [-150, 90, 220]) {
    const tower = new THREE.Group();
    const legs = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), lambert("#ffffff"));
    legs.position.y = 1.1;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), lambert("#ff4fa0"));
    cab.position.y = 3.2;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6), lambert("#27c9c0"));
    roof.position.y = 4.3;
    tower.add(legs, cab, roof);
    tower.position.set(350, 0, lz);
    tower.traverse((o) => (o.castShadow = true));
    scene.add(tower);
    grid.addAABB({ x0: 348.5, x1: 351.5, z0: lz - 1.5, z1: lz + 1.5, h: 4.5 });
  }
  // ocean pier & marina dock
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(42, 0.35, 7), lambert("#b88652"));
  pierDeck.position.set(441, 0.28, 12);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  scene.add(pierDeck);
  for (let px = 424; px <= 460; px += 9) {
    for (const pz of [8.8, 15.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 8), lambert("#5e4126"));
      piling.position.set(px, -0.35, pz);
      scene.add(piling);
    }
  }
  const pierSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 2),
    new THREE.MeshBasicMaterial({ map: TX.makeNeonSign("JET SKI", "#2ff3ff", "#160a30"), transparent: true })
  );
  pierSign.position.set(421, 3.3, 12);
  pierSign.rotation.y = -Math.PI / 2;
  scene.add(pierSign);
  for (const pz of [8.8, 15.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6, 6), lambert("#4a3a2a"));
    post.position.set(421, 1.8, pz);
    scene.add(post);
  }
  // outskirts palms
  for (let i = 0; i < 50; i++) {
    const side = Math.floor(rng() * 3);
    let x: number, z: number;
    if (side === 0) {
      x = R(-330, -296);
      z = R(-330, 330);
    } else if (side === 1) {
      x = R(-290, 290);
      z = R(-330, -296);
    } else {
      x = R(-290, 290);
      z = R(296, 330);
    }
    addPalm(x, z);
  }

  /* ---------- instanced palms & lamps ---------- */
  const palmMesh = new THREE.InstancedMesh(palmGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), palmPos.length);
  palmMesh.castShadow = true;
  palmMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  palmPos.forEach(([x, z, s], i) => {
    dummy.position.set(x, G0, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s, s * R(0.95, 1.25), s);
    dummy.updateMatrix();
    palmMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(palmMesh);
  const lg = lampGeometries();
  const lampMesh = new THREE.InstancedMesh(lg.body, new THREE.MeshLambertMaterial({ vertexColors: true }), lampPos.length);
  const lampHead = new THREE.InstancedMesh(lg.head, new THREE.MeshBasicMaterial({ color: "#fff0c0" }), lampPos.length);
  lampMesh.frustumCulled = false;
  lampHead.frustumCulled = false;
  lampPos.forEach(([x, z, a], i) => {
    dummy.position.set(x, G0, z);
    dummy.rotation.set(0, -a + 0, 0);
    dummy.scale.set(1, 1, 1);
    // arm points +x locally; rotate so +x aims at (cos a, sin a)->world (x, z) outward
    dummy.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
    dummy.updateMatrix();
    lampMesh.setMatrixAt(i, dummy.matrix);
    lampHead.setMatrixAt(i, dummy.matrix);
  });
  scene.add(lampMesh, lampHead);

  /* ---------- pay n spray & gun shop markers + floating 3D icons ---------- */
  const payNSpray = { x: spawnVeh.sprayX, z: spawnVeh.sprayZ, r: 7 };
  const sprayGroup = new THREE.Group();
  const sprayDisc = new THREE.Mesh(new THREE.CircleGeometry(7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe93d", transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const sprayRing = new THREE.Mesh(new THREE.RingGeometry(6.4, 7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff3fa4", polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  sprayGroup.add(sprayDisc, sprayRing);
  sprayGroup.position.set(payNSpray.x, 0.08, payNSpray.z);
  scene.add(sprayGroup);

  // Floating 3D Car Emblem above Mod Garage
  const carEmblem = new THREE.Group();
  carEmblem.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 1.3), new THREE.MeshBasicMaterial({ color: "#ffe93d" })));
  const cabEmb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.1), new THREE.MeshBasicMaterial({ color: "#ff3fa4" }));
  cabEmb.position.set(-0.1, 0.55, 0);
  carEmblem.add(cabEmb);
  for (const wx of [-0.8, 0.8]) {
    for (const wz of [-0.65, 0.65]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10).rotateX(Math.PI / 2), basic("#111"));
      w.position.set(wx, -0.35, wz);
      carEmblem.add(w);
    }
  }
  carEmblem.position.set(payNSpray.x, 5.4, payNSpray.z);
  scene.add(carEmblem);

  const gunShop = { x: spawnVeh.gunX, z: spawnVeh.gunZ, r: 3.4 };
  const gunGroup = new THREE.Group();
  const gunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff3a4a", transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const gunRing = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe93d", polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  gunGroup.add(gunDisc, gunRing);
  gunGroup.position.set(gunShop.x, 0.24, gunShop.z);
  scene.add(gunGroup);

  // Floating 3D Gun Emblem above Ammu-Nation
  const gunEmblem = new THREE.Group();
  gunEmblem.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.35), basic("#ff3a4a")));
  const gripEmb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 0.32), basic("#ffe93d"));
  gripEmb.position.set(-0.65, -0.5, 0);
  gripEmb.rotation.z = -0.25;
  gunEmblem.add(gripEmb);
  gunEmblem.position.set(gunShop.x, 4.4, gunShop.z);
  scene.add(gunEmblem);

  /* ---------- stunt ramps ---------- */
  const ramps: Ramp[] = [
    { x: 398, z: -70, dirX: 1, dirZ: 0, w: 8, len: 14, h: 4.2 },
    { x: 280, z: 95, dirX: 0, dirZ: 1, w: 7, len: 14, h: 3.8 },
    { x: 40, z: -95, dirX: -1, dirZ: 0, w: 7, len: 14, h: 3.8 },
    { x: -200, z: 35, dirX: 0, dirZ: -1, w: 7, len: 14, h: 4.2 },
    { x: 302, z: 145, dirX: 1, dirZ: 0, w: 7, len: 12, h: 3.6 },
  ];
  for (const rm of ramps) {
    const sh = new THREE.Shape();
    sh.moveTo(-rm.len / 2, 0);
    sh.lineTo(rm.len / 2, 0);
    sh.lineTo(rm.len / 2, rm.h);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: rm.w, bevelEnabled: false });
    g.translate(0, 0, -rm.w / 2);
    const m = new THREE.Mesh(g, lambert("#e8b84b"));
    m.position.set(rm.x, 0.02, rm.z);
    m.rotation.y = Math.atan2(-rm.dirZ, rm.dirX);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, rm.w + 0.2), basic("#ff3fa4"));
    lip.position.set(rm.x + rm.dirX * (rm.len / 2 - 0.2), rm.h, rm.z + rm.dirZ * (rm.len / 2 - 0.2));
    lip.rotation.y = Math.atan2(-rm.dirZ, rm.dirX);
    scene.add(lip);
  }
  const rampHeight = (x: number, z: number) => {
    for (const rm of ramps) {
      const dx = x - rm.x;
      const dz = z - rm.z;
      const along = dx * rm.dirX + dz * rm.dirZ;
      const side = Math.abs(dx * -rm.dirZ + dz * rm.dirX);
      if (Math.abs(along) <= rm.len / 2 && side <= rm.w / 2) {
        const u = (along + rm.len / 2) / rm.len;
        return { y: u * rm.h, slope: rm.h / rm.len, dirX: rm.dirX, dirZ: rm.dirZ };
      }
    }
    return null;
  };

  /* ---------- helipad ---------- */
  const helipad = { x: 334, z: -210 };
  {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, 0.3, 24), lambert("#353644"));
    pad.position.set(helipad.x, 0.15, helipad.z);
    pad.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.2, 8.2, 32).rotateX(-Math.PI / 2), basic("#ffe93d"));
    ring.position.set(helipad.x, 0.32, helipad.z);
    const hMat = basic("#ffffff");
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 6.5), hMat);
    h1.position.set(helipad.x - 2.2, 0.32, helipad.z);
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 6.5), hMat);
    h2.position.set(helipad.x + 2.2, 0.32, helipad.z);
    const h3 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 1.2), hMat);
    h3.position.set(helipad.x, 0.32, helipad.z);
    scene.add(pad, ring, h1, h2, h3);
  }

  /* ---------- mission start pads & safehouse property markers ---------- */
  const floatIcons: THREE.Sprite[] = [];
  const badgeTex = (txt: string, bg: string, fg = "#fff") => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#000";
    g.stroke();
    g.font = "bold 66px Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = fg;
    g.fillText(txt, 64, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  for (const mp of MISSION_PADS) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mp.color, transparent: true, opacity: 0.4, depthWrite: false }));
    disc.position.set(mp.x, 0.25, mp.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.3, 28).rotateX(-Math.PI / 2), basic(mp.color));
    ring.position.set(mp.x, 0.26, mp.z);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(mp.letter, mp.color, "#000"), transparent: true, depthWrite: false }));
    sp.position.set(mp.x, 2.5, mp.z);
    sp.scale.set(2.0, 2.0, 1);
    scene.add(disc, ring, sp);
    floatIcons.push(sp);
  }
  for (const prop of PROPERTIES) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#7dff6b", transparent: true, opacity: 0.4, depthWrite: false }));
    disc.position.set(prop.x, 0.25, prop.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.3, 28).rotateX(-Math.PI / 2), basic("#7dff6b"));
    ring.position.set(prop.x, 0.26, prop.z);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex("⌂", "#4ec955", "#fff"), transparent: true, depthWrite: false }));
    sp.position.set(prop.x, 2.5, prop.z);
    sp.scale.set(2.0, 2.0, 1);
    scene.add(disc, ring, sp);
    floatIcons.push(sp);
  }
  // Bar / Club markers + Police Station + Hospital floating icons
  for (const bar of BARS) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.0, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#b57bff", transparent: true, opacity: 0.42, depthWrite: false }));
    disc.position.set(bar.x, 0.25, bar.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 28).rotateX(-Math.PI / 2), basic("#ff3fa4"));
    ring.position.set(bar.x, 0.26, bar.z);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex("B", "#b57bff", "#fff"), transparent: true, depthWrite: false }));
    sp.position.set(bar.x, 2.5, bar.z);
    sp.scale.set(2.0, 2.0, 1);
    scene.add(disc, ring, sp);
    floatIcons.push(sp);
  }
  {
    const spP = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex("P", "#2060ff", "#fff"), transparent: true, depthWrite: false }));
    spP.position.set(POLICE_STATION.x, 2.5, POLICE_STATION.z);
    spP.scale.set(2.0, 2.0, 1);
    const spH = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex("+", "#ffffff", "#e8203a"), transparent: true, depthWrite: false }));
    spH.position.set(HOSPITAL.x, 2.5, HOSPITAL.z);
    spH.scale.set(2.0, 2.0, 1);
    const spW = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex("W", "#2ff3ff", "#000"), transparent: true, depthWrite: false }));
    spW.position.set(WARDROBE.x, 2.5, WARDROBE.z);
    spW.scale.set(2.0, 2.0, 1);
    const wDisc = new THREE.Mesh(new THREE.CircleGeometry(3.0, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2ff3ff", transparent: true, opacity: 0.4, depthWrite: false }));
    wDisc.position.set(WARDROBE.x, 0.25, WARDROBE.z);
    scene.add(spP, spH, spW, wDisc);
    floatIcons.push(spP, spH, spW);
  }

  /* ---------- Vice International Airport (West Mainland) ---------- */
  {
    const rwy = new THREE.Mesh(new THREE.PlaneGeometry(AIRPORT.runwayW, AIRPORT.runwayLen).rotateX(-Math.PI / 2), lambert("#252530"));
    rwy.position.set(AIRPORT.x, 0.04, AIRPORT.z);
    rwy.receiveShadow = true;
    scene.add(rwy);
    for (let z = AIRPORT.z - 150; z <= AIRPORT.z + 150; z += 22) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 10).rotateX(-Math.PI / 2), basic("#f2f4f8"));
      dash.position.set(AIRPORT.x, 0.05, z);
      scene.add(dash);
    }
    // Control tower & Hangar
    const tower = new THREE.Mesh(new THREE.BoxGeometry(10, 24, 10), lambert("#d9e4f5"));
    tower.position.set(-370, 12, -105);
    tower.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(13, 4.5, 13), basic("#2ff3ff"));
    cab.position.set(-370, 25.5, -105);
    const hangar = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 32), lambert("#6b748a"));
    hangar.position.set(-370, 5, 115);
    hangar.castShadow = true;
    scene.add(tower, cab, hangar);
    grid.addAABB({ x0: -375, x1: -365, z0: -110, z1: -100, h: 28 });
    grid.addAABB({ x0: -382, x1: -358, z0: 99, z1: 131, h: 10 });
    // Airport Helipad
    const apad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, 0.3, 24), lambert("#353644"));
    apad.position.set(AIRPORT.helipadX, 0.15, AIRPORT.helipadZ);
    const aring = new THREE.Mesh(new THREE.RingGeometry(7.2, 8.2, 32).rotateX(-Math.PI / 2), basic("#2ff3ff"));
    aring.position.set(AIRPORT.helipadX, 0.32, AIRPORT.helipadZ);
    scene.add(apad, aring);
  }

  /* ---------- working traffic signals & destructible fire hydrants ---------- */
  const sigLights: { nsG: THREE.MeshBasicMaterial; nsR: THREE.MeshBasicMaterial; ewG: THREE.MeshBasicMaterial; ewR: THREE.MeshBasicMaterial }[] = [];
  for (const [sx, sz] of [
    [-40, 0],
    [40, 0],
    [120, 0],
    [40, -120],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.5, 6), lambert("#2c2e38"));
    pole.position.set(sx + 10.5, 2.75, sz + 10.5);
    const nsG = new THREE.MeshBasicMaterial({ color: "#30ff60" });
    const nsR = new THREE.MeshBasicMaterial({ color: "#330808" });
    const ewG = new THREE.MeshBasicMaterial({ color: "#083312" });
    const ewR = new THREE.MeshBasicMaterial({ color: "#ff2838" });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), nsG);
    b1.position.set(sx + 10.5, 5.1, sz + 10.5);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), nsR);
    b2.position.set(sx + 10.5, 4.5, sz + 10.5);
    scene.add(pole, b1, b2);
    sigLights.push({ nsG, nsR, ewG, ewR });
  }

  const hydrants: Hydrant[] = [];
  for (const [hx, hz] of [
    [51, 22],
    [131, -22],
    [211, 22],
    [-29, 22],
    [-109, -22],
    [51, -98],
    [131, 98],
    [-189, 22],
  ]) {
    const hm = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.85, 8), lambert("#e8203a"));
    cyl.position.y = 0.42;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lambert("#d8dce6"));
    cap.position.y = 0.85;
    hm.add(cyl, cap);
    hm.position.set(hx, 0.15, hz);
    scene.add(hm);
    hydrants.push({ x: hx, z: hz, broken: false, sprayT: 0, mesh: hm });
  }

  /* ---------- distant decorative cruise boats ---------- */
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 16), lambert("#ffffff"));
    hull.position.y = 0.4;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.3, 16.05), lambert(RP(["#ff3fa4", "#27c9c0"])));
    stripe.position.y = 0.8;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 7), lambert("#f6f6f6"));
    cab.position.set(0, 1.9, -1);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.7, 5), lambert("#2a3f66"));
    glass.position.set(0, 2.1, -0.5);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4, 4), lambert("#ffffff"));
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.4, 10);
    b.add(hull, stripe, cab, glass, bow);
    b.position.set(R(700, 790), -0.3, R(-280, 280));
    b.rotation.y = R(0, Math.PI * 2);
    b.traverse((o) => (o.castShadow = true));
    scene.add(b);
    boats.push(b);
  }

  /* ---------- radar map (Real GTA Vice City style: Mainland West/N/S + Curved East Ocean) ---------- */
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = MAP.w;
  mapCanvas.height = MAP.h;
  {
    const g = mapCanvas.getContext("2d")!;
    const X = (x: number) => x - MAP.x0;
    const Z = (z: number) => z - MAP.z0;
    // Mainland countryside (West, North, South)
    g.fillStyle = "#5f8550";
    g.fillRect(0, 0, MAP.w, MAP.h);
    // Suburban / City district ground
    g.fillStyle = "#8a857a";
    g.fillRect(X(-330), Z(-330), 635, 660);
    // Curved East Sandy Beach
    g.fillStyle = "#e8cb92";
    g.beginPath();
    g.moveTo(X(292), Z(-480));
    for (let mz = -480; mz <= 480; mz += 16) g.lineTo(X(shoreX(mz)), Z(mz));
    g.lineTo(X(292), Z(480));
    g.closePath();
    g.fill();
    // Ocean ONLY on East side of shoreX(z)
    g.fillStyle = "#2b7fa4";
    g.beginPath();
    g.moveTo(X(MAP.x0 + MAP.w), Z(-480));
    for (let mz = -480; mz <= 480; mz += 16) g.lineTo(X(shoreX(mz)), Z(mz));
    g.lineTo(X(MAP.x0 + MAP.w), Z(480));
    g.closePath();
    g.fill();
    // Vice River / Canal separating West Downtown & East Ocean Beach
    g.fillStyle = "#2b7fa4";
    g.fillRect(X(-106), Z(-290), 52, 580);
    // Countryside exit highways
    g.fillStyle = "#2f2d3a";
    for (const hr of [-200, 40]) {
      g.fillRect(X(hr - 10), Z(-480), 20, 190);
      g.fillRect(X(hr - 10), Z(290), 20, 190);
      g.fillRect(X(-480), Z(hr - 10), 190, 20);
    }
    // City sidewalk blocks
    g.fillStyle = "#5b556e";
    for (let bx = 0; bx < NR - 1; bx++) {
      if (bx === 2) continue; // canal column
      for (let bz = 0; bz < NR - 1; bz++) {
        g.fillRect(X((bx - 3) * P - 30), Z((bz - 3) * P - 30), 60, 60);
      }
    }
    // Building footprint detail inside blocks
    g.fillStyle = "#3f3952";
    for (let bx = 0; bx < NR - 1; bx++) {
      if (bx === 2) continue;
      for (let bz = 0; bz < NR - 1; bz++) {
        if (parks.has(`${bx},${bz}`)) continue;
        g.fillRect(X((bx - 3) * P - 22), Z((bz - 3) * P - 22), 44, 44);
      }
    }
    // Parks
    g.fillStyle = "#4fa863";
    parkBlocks.forEach(([cx, cz]) => g.fillRect(X(cx - 26), Z(cz - 26), 52, 52));
    // Asphalt Roads & Bridges
    g.fillStyle = "#262430";
    for (let i = 0; i < NR; i++) {
      g.fillRect(X(ROADS[i] - 10), Z(-290), 20, 580);
      g.fillRect(X(-290), Z(ROADS[i] - 10), 580, 20);
    }
    // Yellow road center lines
    g.strokeStyle = "#d9b44a";
    g.lineWidth = 1.4;
    g.setLineDash([8, 8]);
    for (let i = 0; i < NR; i++) {
      g.beginPath();
      g.moveTo(X(ROADS[i]), Z(-288));
      g.lineTo(X(ROADS[i]), Z(288));
      g.stroke();
      g.beginPath();
      g.moveTo(X(-288), Z(ROADS[i]));
      g.lineTo(X(288), Z(ROADS[i]));
      g.stroke();
    }
    g.setLineDash([]);
    // Bridge highlights over canal
    g.fillStyle = "#7a768a";
    for (let i = 0; i < NR; i++) {
      g.fillRect(X(-108), Z(ROADS[i] - 11), 56, 2);
      g.fillRect(X(-108), Z(ROADS[i] + 9), 56, 2);
    }
    // Vice International Airport Runway
    g.fillStyle = "#1c1d26";
    g.fillRect(X(AIRPORT.x - AIRPORT.runwayW / 2), Z(AIRPORT.z - AIRPORT.runwayLen / 2), AIRPORT.runwayW, AIRPORT.runwayLen);
    g.strokeStyle = "#f2f4f8";
    g.lineWidth = 2;
    g.setLineDash([10, 10]);
    g.beginPath();
    g.moveTo(X(AIRPORT.x), Z(AIRPORT.z - AIRPORT.runwayLen / 2 + 12));
    g.lineTo(X(AIRPORT.x), Z(AIRPORT.z + AIRPORT.runwayLen / 2 - 12));
    g.stroke();
    g.setLineDash([]);
    // Gang Turf zones
    for (const gt of GANG_TURFS) {
      g.save();
      g.strokeStyle = gt.color;
      g.fillStyle = gt.color + "28";
      g.lineWidth = 2;
      g.fillRect(X(gt.x - gt.r), Z(gt.z - gt.r), gt.r * 2, gt.r * 2);
      g.strokeRect(X(gt.x - gt.r), Z(gt.z - gt.r), gt.r * 2, gt.r * 2);
      g.restore();
    }
  }

  // hearts / armor spots
  const heartSpots: [number, number][] = [];
  const armorSpots: [number, number][] = [];
  for (let i = 0; i < 7; i++) heartSpots.push([XL[1 + Math.floor(rng() * 14)], ZL[1 + Math.floor(rng() * 14)]]);
  for (let i = 0; i < 4; i++) armorSpots.push([XL[1 + Math.floor(rng() * 14)], ZL[1 + Math.floor(rng() * 14)]]);

  const dayColor = new THREE.Color("#ffffff");
  const nightColor = new THREE.Color("#2a1d4f");
  const worldObj: World = {
    grid,
    payNSpray,
    gunShop,
    helipad,
    ramps,
    hydrants,
    signalNSGreen: true,
    rampHeight,
    mapCanvas,
    heartSpots,
    armorSpots,
    update(t, dt, camPos, dayFactor = 0.85) {
      worldObj.signalNSGreen = Math.floor(t / 11) % 2 === 0;
      const gCol = worldObj.signalNSGreen ? "#30ff60" : "#0a2a12";
      const rCol = worldObj.signalNSGreen ? "#2a0808" : "#ff2838";
      for (const s of sigLights) {
        s.nsG.color.set(gCol);
        s.nsR.color.set(rCol);
      }
      skyGroup.position.copy(camPos);
      (sky.material as THREE.MeshBasicMaterial).color.copy(nightColor).lerp(dayColor, dayFactor);
      (sun.material as THREE.SpriteMaterial).opacity = Math.max(0.15, dayFactor);
      const em = 1.25 - dayFactor * 0.9;
      wallCache.forEach((m) => (m.emissiveIntensity = em));
      waterTex.offset.x += dt * 0.004;
      waterTex.offset.y += dt * 0.002;
      boats.forEach((b, i) => {
        b.position.y = -0.3 + Math.sin(t * 0.8 + i) * 0.15;
        b.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.03;
      });
      sprayRing.rotation.y = t * 0.8;
      carEmblem.rotation.y = t * 1.3;
      carEmblem.position.y = 5.4 + Math.sin(t * 2.2) * 0.35;
      gunEmblem.rotation.y = -t * 1.4;
      gunEmblem.position.y = 4.4 + Math.cos(t * 2.2) * 0.3;
      floatIcons.forEach((sp, i) => {
        sp.position.y = 2.5 + Math.sin(t * 2.5 + i) * 0.25;
      });
      (sprayDisc.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 3) * 0.12;
      gunRing.rotation.y = -t * 1.1;
      (gunDisc.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.cos(t * 3) * 0.14;
      (foam.material as THREE.LineBasicMaterial).opacity = 0.45 + Math.sin(t * 1.3) * 0.25;
      foam.position.x = Math.sin(t * 0.9) * 1.5;
      void CITY;
    },
  };
  return worldObj;
}
