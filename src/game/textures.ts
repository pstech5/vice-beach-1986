import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function makeWindowTextures() {
  const W = 256,
    H = 512;
  const c = canvas(W, H);
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  const e = canvas(W, H);
  const eg = e.getContext("2d")!;
  eg.fillStyle = "#000";
  eg.fillRect(0, 0, W, H);
  const cols = 4,
    rows = 8,
    cw = W / cols,
    rh = H / rows;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = "rgba(0,0,0,0.14)";
    g.fillRect(0, r * rh + rh - 5, W, 3);
    for (let cI = 0; cI < cols; cI++) {
      const x = cI * cw + 12,
        y = r * rh + 14,
        w = cw - 24,
        h = rh - 32;
      const grd = g.createLinearGradient(x, y, x, y + h);
      grd.addColorStop(0, "#7fa8cf");
      grd.addColorStop(1, "#2a4666");
      g.fillStyle = grd;
      g.fillRect(x, y, w, h);
      g.strokeStyle = "rgba(255,255,255,0.8)";
      g.lineWidth = 2;
      g.strokeRect(x, y, w, h);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x + w * 0.5, y);
      g.lineTo(x + w * 0.8, y);
      g.lineTo(x + w * 0.3, y + h);
      g.fill();
      if (Math.random() < 0.3) {
        eg.fillStyle = Math.random() < 0.75 ? "#ffd48a" : Math.random() < 0.5 ? "#9fe0ff" : "#ff9bd0";
        eg.fillRect(x, y, w, h);
      }
    }
  }
  return { map: tex(c), emissive: tex(e) };
}

export function makeRoadTexture() {
  const c = canvas(128, 256);
  const g = c.getContext("2d")!;
  g.fillStyle = "#3a3a46";
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 3500; i++) {
    const v = 40 + Math.random() * 40;
    g.fillStyle = `rgba(${v},${v},${v + 8},0.35)`;
    g.fillRect(Math.random() * 128, Math.random() * 256, 2, 2);
  }
  // tire wear in lanes
  g.fillStyle = "rgba(0,0,0,0.12)";
  g.fillRect(24, 0, 10, 256);
  g.fillRect(44, 0, 8, 256);
  g.fillRect(76, 0, 8, 256);
  g.fillRect(94, 0, 10, 256);
  // edge lines
  g.fillStyle = "#e8e8e8";
  g.fillRect(6, 0, 3, 256);
  g.fillRect(119, 0, 3, 256);
  // center double yellow
  g.fillStyle = "#f2c230";
  g.fillRect(59, 0, 3, 256);
  g.fillRect(66, 0, 3, 256);
  // dashed lane hints
  g.fillStyle = "rgba(255,255,255,0.0)";
  return tex(c);
}

export function makeAsphaltTexture() {
  const c = canvas(64, 64);
  const g = c.getContext("2d")!;
  g.fillStyle = "#3a3a46";
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 600; i++) {
    const v = 40 + Math.random() * 40;
    g.fillStyle = `rgba(${v},${v},${v + 8},0.35)`;
    g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
  }
  return tex(c);
}

export function makeZebraTexture() {
  const c = canvas(64, 128);
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 64, 128);
  g.fillStyle = "rgba(240,240,240,0.92)";
  for (let i = 0; i < 8; i++) g.fillRect(0, i * 16 + 3, 64, 9);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function makeSidewalkTexture() {
  const c = canvas(256, 256);
  const g = c.getContext("2d")!;
  g.fillStyle = "#d9d0c8";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(120,110,100,${Math.random() * 0.12})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "#b3aaa1";
  g.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }
  return tex(c);
}

export function makeGrassTexture() {
  const c = canvas(128, 128);
  const g = c.getContext("2d")!;
  g.fillStyle = "#58b862";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2500; i++) {
    const l = Math.random();
    g.fillStyle = l < 0.5 ? "rgba(40,130,60,0.35)" : "rgba(140,220,110,0.3)";
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 3);
  }
  return tex(c);
}

export function makeSandTexture() {
  const c = canvas(128, 128);
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3dfae";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(200,160,100,0.25)" : "rgba(255,250,230,0.35)";
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  return tex(c);
}

export function makeWaterTexture() {
  const c = canvas(256, 256);
  const g = c.getContext("2d")!;
  g.fillStyle = "#2eb0cc";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256,
      y = Math.random() * 256;
    g.strokeStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(255,170,220,0.18)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 14, y - 5, x + 30, y);
    g.stroke();
  }
  return tex(c);
}

export function makeSkyTexture() {
  const c = canvas(16, 512);
  const g = c.getContext("2d")!;
  // top of canvas = top of sky. Horizon at 50%.
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "#2b2a8a");
  grd.addColorStop(0.35, "#6b49b8");
  grd.addColorStop(0.65, "#f26aa9");
  grd.addColorStop(0.88, "#ffa27a");
  grd.addColorStop(1, "#ffd0a0");
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 256);
  g.fillStyle = "#ffd0a0";
  g.fillRect(0, 256, 16, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeSunTexture() {
  const c = canvas(512, 512);
  const g = c.getContext("2d")!;
  const halo = g.createRadialGradient(256, 256, 40, 256, 256, 256);
  halo.addColorStop(0, "rgba(255,200,140,0.9)");
  halo.addColorStop(0.35, "rgba(255,120,170,0.35)");
  halo.addColorStop(1, "rgba(255,120,170,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 512, 512);
  const disc = g.createLinearGradient(0, 130, 0, 380);
  disc.addColorStop(0, "#fff2a0");
  disc.addColorStop(0.5, "#ffb050");
  disc.addColorStop(1, "#ff4f9a");
  g.fillStyle = disc;
  g.beginPath();
  g.arc(256, 256, 120, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 6; i++) {
    g.fillRect(120, 270 + i * 18, 280, 3 + i * 2);
  }
  return tex(c);
}

export function makeGlowTexture() {
  const c = canvas(64, 64);
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.4, "rgba(255,255,255,0.45)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeNeonSign(text: string, color: string, bg = "#1a1030") {
  const c = canvas(512, 128);
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(4, 4, 504, 120, 18);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 6;
  g.shadowColor = color;
  g.shadowBlur = 16;
  g.beginPath();
  g.roundRect(10, 10, 492, 108, 14);
  g.stroke();
  let size = 74;
  g.font = `bold ${size}px Impact, 'Arial Black', sans-serif`;
  while (g.measureText(text).width > 440 && size > 20) {
    size -= 4;
    g.font = `bold ${size}px Impact, 'Arial Black', sans-serif`;
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#ffffff";
  g.shadowBlur = 22;
  g.fillText(text, 256, 68);
  g.shadowBlur = 8;
  g.fillStyle = color;
  g.globalAlpha = 0.6;
  g.fillText(text, 256, 68);
  return tex(c);
}
