// Tokoh Pompeii sebagai kartu datar bercahaya di dunia 3D (mesin sama seperti Vasa):
// pool kanvas, yaw billboard dengan cardShade(), blob bayangan kontak, kartu efek di layer NOINK.
// stage(id, t, cam) memilih siapa yang tampil di shot `id` pada waktu t: warga di jalan batu,
// pedagang di forum, warga gemetar saat gempa, menengadah saat letusan, lari saat hujan batu
// dan awan panas, Plinius Muda di Misenum, Plinius Tua di dermaga, arkeolog di reruntuhan.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, INK, SKINS, fxPuff, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, eruptionU, surgeZ, pumiceU, collapseU, COLLAPSE_HOUSE, MISENUM, QUAY, RUINS, STREET_Z } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = rt ? Math.min(rt.width, rt.height) / 1080 : Math.min(r.domElement.width, r.domElement.height) / 1080; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : d < 45 ? [240, 400, 0.4] : [150, 250, 0.25];

// ---------------- pakaian Romawi (tunika, sandal, topi jerami, toga putih) ----------------
const TUNICS = ["#b5653f", "#3f6fb5", "#5d7a3a", "#8c3b4a", "#2f5f6a", "#c98a3a", "#7b5ac9", "#a8742e"];
const HAIRS = ["#2a201a", "#4a3426", "#5a3b2a", "#8a8078", "#c9a24a"];
const ROMAN = (v: number): Outfit => {
  const o: Outfit = { jacket: TUNICS[v % 8], pants: "#e8dcc0", boots: "#5a3b2a", skin: SKINS[v % 4] };
  if (v % 2) return { ...o, hat: "hair", hair: HAIRS[v % 5], dress: ["#c25a7a", "#5a8fc2", "#d9a441", "#6aa05a"][v % 4] };
  if (v % 4 === 0) return { ...o, hat: "brim", hatCol: "#d9b45a", cap: "#c9a24a", ...(v % 8 === 0 ? { moustache: "#4a3426" } : {}) };
  return { ...o, hat: "hair", hair: HAIRS[v % 5], ...(v % 3 === 0 ? { moustache: "#4a3426" } : {}) };
};
const ROMANS = Array.from({ length: 16 }, (_, v) => ROMAN(v));
const MERCHANT: Outfit = { jacket: "#b5653f", pants: "#e8dcc0", boots: "#5a3b2a", hat: "brim", hatCol: "#d9b45a", cap: "#c9a24a", moustache: "#4a3426", skin: SKINS[1] };
const KID_ROMAN: Outfit = { jacket: "#e07a2c", pants: "#e8dcc0", boots: "#5a3b2a", hat: "hair", hair: "#2a201a", build: "kid" };
const PLINY_YOUNG: Outfit = { jacket: "#f2ece0", pants: "#e8dcc0", boots: "#5a3b2a", hat: "hair", hair: "#2a201a", skin: SKINS[0] };
const PLINY_ELDER: Outfit = { jacket: "#7a2a3a", pants: "#3b3f52", boots: INK, hat: "brim", hatCol: "#2a2630", cap: "#c9a24a", sash: "#e8c45a", buttons: "#e8c45a", moustache: "#cfc8bd", build: "stout", sword: true, skin: SKINS[2] };
const SAILOR_ROMAN = (v: number): Outfit => ({ jacket: ["#3f6fb5", "#5d7a3a"][v % 2], pants: "#e8dcc0", boots: "#5a3b2a", hat: "hair", hair: HAIRS[v % 5], skin: SKINS[v % 4] });
const ARCHAEOLOGIST = (v: number): Outfit => ({ jacket: v % 2 ? "#3f6fb5" : "#5d7a3a", pants: "#3b3f52", boots: "#3a2a22", hat: "cap", cap: "#c9a24a", skin: SKINS[v % 4] });
const TOURIST = (v: number): Outfit => ({ jacket: ["#e85d75", "#3fb0c9", "#f2c14e", "#6bbf59"][v % 4], pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: ["#2f6fb5", "#e2453c"][v % 2], skin: SKINS[(v + 1) % 4] });

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: Math.abs(c) < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** the expression in force at time t from a cue list [[time, expr], ...] (changes land LEAD before the word) */
const cue = <T,>(t: number, list: [number, T][]): T => { let e = list[0][1]; for (const [ts, x] of list) if (t >= ts - LEAD) e = x; return e; };

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i * 5 + 3) % 7 + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, roll, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};
const front = { side: false, mirror: false };

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1, tail = true) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" && tail) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- extra effect drawings ----------------
/** batu apung kecil yang jatuh (gelap, padat) */
const fxPumice = (p: Pen) => { p.ell(100, 100, 70, 56, "#5a5048", 9); p.ell(80, 80, 22, 14, "#8a7d70", 0); };
/** butir abu yang melayang turun (lembut, abu-abu) */
const fxAsh = (p: Pen) => { p.ell(100, 100, 46, 40, "rgba(160,155,148,0.85)", 0); p.ell(100, 100, 24, 20, "rgba(200,195,188,0.9)", 0); };
/** dinding awan panas: gumpalan asap besar cokelat-abu.
 * R1: kartu 110x55 terlalu besar & tepi perseginya terlihat seperti dinding.
 * Gambar dibuat memudar ke tepi (alfa rendah di luar) agar kartu menyatu. */
const fxSurge = (p: Pen, t: number) => {
  // halo luar lembut sampai ke tepi kanvas (menyembunyikan batas kartu)
  p.ell(250, 300, 245, 175, "rgba(96,88,80,0.30)", 0);
  p.ell(250, 320, 210, 150, "rgba(88,80,72,0.42)", 0);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + 0.3, d = 60 + 110 * (i % 3) / 2, r = (80 + 40 * (i % 4)) * (0.8 + 0.4 * t);
    p.ell(250 + d * Math.cos(ang), 300 + d * 0.5 * Math.sin(ang) - 40 * t, r, r * 0.7, `rgba(96,88,80,${(0.62 - 0.2 * t).toFixed(3)})`, 0);
  }
  p.ell(250, 320, 150, 110, "rgba(74,66,60,0.68)", 0);
};
/** genteng yang jatuh berputar */
const fxTile = (p: Pen) => { p.poly([[60, 90], [340, 60], [360, 160], [80, 190]], "#b8644f", 8); p.poly([[70, 120], [350, 95], [355, 130], [75, 155]], "#8a4a38", 0); };

// ---------------- warga di jalan batu ----------------
const STREET_FOLK: { x: number; z: number; o: number; s: number }[] = [];
for (let i = 0; i < 40; i++) {
  const x = -100 + (i / 40) * 200 + (hh(i) - 0.5) * 4;
  const z = i % 2 ? STREET_Z + 2.5 + hh(i, 2) * 2 : STREET_Z - 2.5 - hh(i, 2) * 2;
  STREET_FOLK.push({ x, z, o: (i * 5 + 2) % 16, s: hh(i, 5) < 0.15 ? 0.72 : 1 });
}
const streetCrowd = (id: number, t: number, cam: CamInfo, out: Stage, mood: "calm" | "quake" | "erupt" | "rain" | "surge") => {
  STREET_FOLK.forEach((c, i) => {
    const kid = c.s < 1, o = kid ? KID_ROMAN : ROMANS[c.o];
    let expr: Expr = "smile", arms: FrontOpts["arms"] = undefined, look = i % 3 - 1;
    if (mood === "quake") { expr = i % 2 ? "nervous" : "shock"; arms = i % 3 === 0 ? "up" : undefined; }
    if (mood === "erupt") { expr = i % 2 ? "shock" : "nervous"; arms = i % 4 === 0 ? "point" : undefined; look = 0; }
    if (mood === "rain") { expr = i % 2 ? "shock" : "nervous"; arms = i % 3 === 0 ? "up" : "shrug"; }
    if (mood === "surge") { expr = "shock"; arms = i % 3 === 0 ? "up" : undefined; }
    if (id === 2 && i % 6 === 0) { expr = "laugh"; arms = "cheer"; } // makan siang riang
    const fo: FrontOpts = { mode: "stand", expr, arms, blink: lidAt(t, i + 40), look };
    out.places.push(person(cam, { i: i + 200, o, okey: kid ? "kid" : `r${c.o}` }, c.x, D0, c.z, front, fo, {}, c.s));
    blob(out, c.x, D0, c.z, c.s);
    // genteng jatuh di sekitar warga saat gempa
    if (mood === "quake" && i % 9 === 0) {
      const u = clamp01((t - 24.6 - hh(i) * 0.4) / 0.7);
      if (u > 0 && u < 1) out.fx.push({ key: "tile", cw: 400, ch: 200, draw: fxTile, x: c.x + 1.2, y: D0 + 6.5 - 6.2 * u * u, z: c.z + 0.5, w: 0.55, h: 0.28, rot: u * 2.4 });
    }
  });
};

// ---------------- pasar (forum) ----------------
const STALLS: [number, number][] = [[-34, -20], [-24, -12], [2, -18], [8, -11]];
const marketCrowd = (id: number, t: number, cam: CamInfo, out: Stage) => {
  STALLS.forEach(([sx, sz], k) => {
    const expr = cue<Expr>(t, [[0, "smile"], [13.5, "grin"]]);
    out.places.push(person(cam, { i: 100 + k, o: MERCHANT, okey: "merch" }, sx, D0, sz - 1.6, front,
      { mode: "stand", expr, arms: k % 2 ? "point" : undefined, blink: lidAt(t, 100 + k) }, {}));
    blob(out, sx, D0, sz - 1.6);
  });
  // pembeli + anak bermain di sekitar air mancur
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = -15 + Math.cos(a) * (3.5 + hh(i) * 2), z = -14 + Math.sin(a) * (2.5 + hh(i, 2) * 1.5);
    const kid = i % 3 === 0, o = kid ? KID_ROMAN : ROMANS[(i * 3 + 1) % 16];
    const walk = kid && i % 2 === 0;
    const phase = q((t * 2.1 + hh(i)) % 1, 40);
    const view = walk ? viewOf(cam, x, z, Math.cos(a + 1.2), Math.sin(a + 1.2)) : front;
    const expr: Expr = kid ? "laugh" : "smile";
    out.places.push(person(cam, { i: 120 + i, o, okey: kid ? "kid" : `r${(i * 3 + 1) % 16}` }, x, D0, z, view,
      { mode: walk ? "stroll" : "stand", phase, expr, blink: lidAt(t, 120 + i) },
      { mode: "march", phase, expr, stomp: 0.6, stride: 0.9 }, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1);
  }
};

// ---------------- hujan batu + abu (efek cuaca) ----------------
const weatherFx = (t: number, out: Stage) => {
  const pu = pumiceU(t);
  if (pu > 0.02) {
    for (let i = 0; i < 18; i++) {
      const x = -70 + ((i * 37) % 140), z = STREET_Z - 8 + ((i * 23) % 16);
      const y = D0 + 9 - (((t * 7 + i * 1.7) % 9));
      out.fx.push({ key: "pum", cw: 200, ch: 200, draw: fxPumice, x, y, z, w: 0.28, h: 0.28, rot: (t * 3 + i) % 3 });
    }
  }
  const eu = eruptionU(t);
  if (eu > 0.05 && t < 72.3) {
    for (let i = 0; i < 14; i++) {
      const x = -80 + ((i * 53) % 160), z = STREET_Z - 10 + ((i * 29) % 20);
      const y = D0 + 7 - (((t * 0.9 + i * 0.7) % 7));
      out.fx.push({ key: "ash", cw: 200, ch: 200, draw: fxAsh, x, y, z, w: 0.3, h: 0.3, soft: true });
    }
  }
  // debu runtuhnya atap rumah x -20
  const cu = collapseU(t);
  if (cu > 0 && cu < 0.9) {
    const u = q(cu, 30);
    out.fx.push({ key: `dust${u}`, cw: 500, ch: 500, draw: (p) => fxPuff(p, u), x: COLLAPSE_HOUSE[0], y: D0 + 3.5, z: COLLAPSE_HOUSE[2] + 4, w: 7, h: 7, soft: true });
  }
};

// ---------------- awan panas ----------------
const surgeFx = (t: number, out: Stage) => {
  const sz = surgeZ(t);
  if (t < 61 || sz > 60) return;
  // R1: 3 kartu 110x55 menutupi seluruh frame seperti dinding. 5 kartu lebih kecil + rendah:
  // dinding awan tetap besar lewat lebar gabungan, tapi kota & pepohonan terlihat di bawahnya.
  for (const dx of [-80, -40, 0, 40, 80]) {
    const u = q(clamp01((t - 61) / 6), 20);
    out.fx.push({ key: `surge${u}`, cw: 500, ch: 500, draw: (p) => fxSurge(p, u), x: dx, y: D0 + 9, z: Math.min(sz + 6, 10), w: 60, h: 30, soft: true });
  }
};

// ---------------- lari menyelamatkan diri ----------------
const fleeCrowd = (t: number, cam: CamInfo, out: Stage) => {
  for (let i = 0; i < 12; i++) {
    const x0 = -90 + i * 15 + hh(i) * 4, x = x0 + (t - 53.3) * (2.2 + hh(i, 2) * 1.2);
    if (x > 120) continue;
    const z = STREET_Z + (i % 2 ? 2 : -2) + hh(i, 3) * 1.5;
    const kid = i % 4 === 3, o = kid ? KID_ROMAN : ROMANS[(i * 2 + 5) % 16];
    const phase = q((t * 2.6 + hh(i)) % 1, 40);
    const view = viewOf(cam, x, z, 1, 0);
    const expr: Expr = i % 3 ? "nervous" : "shock";
    out.places.push(person(cam, { i: 300 + i, o, okey: kid ? "kid" : `r${(i * 2 + 5) % 16}` }, x, D0, z, view,
      { mode: "march", phase, expr, blink: 0, lift: 90 }, { mode: "march", phase, expr, stomp: 1.2, stride: 1.5 * view.fs }, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1);
  }
};

// ---------------- Plinius Muda di Misenum ----------------
const plinyScene = (t: number, cam: CamInfo, out: Stage) => {
  // R7: Plinius BERDIRI DI DALAM meja tulis (meja di x -172..-168, z 36..38.5; Plinius di
  // (-170,37)) — hanya kepalanya yang terlihat di atas meja (stills r6). Pindah ke z 34.5,
  // 1,5 m di utara meja: berdiri di depan meja tulisnya, tubuh penuh terlihat.
  const [px, py, pz] = [MISENUM[0], MISENUM[1], MISENUM[2] + 0.5];
  const expr = cue<Expr>(t, [[0, "neutral"], [76.44, "shock"], [79.84, "nervous"], [82.0, "stern"]]);
  const arms = cue<FrontOpts["arms"] | undefined>(t, [[0, "hold"], [76.44, "point"], [79.84, undefined], [82.0, "hold"]]);
  out.places.push(person(cam, { i: 60, o: PLINY_YOUNG, okey: "pliny" }, px, py, pz, front, { mode: "stand", expr, arms, blink: lidAt(t, 60) }, {}));
  blob(out, px, py, pz);
  // seorang pelayan di belakangnya, menunjuk ke arah kolom abu
  const ex2 = cue<Expr>(t, [[0, "neutral"], [76.44, "shock"]]);
  out.places.push(person(cam, { i: 61, o: ROMANS[3], okey: "r3" }, px + 3.5, py, pz + 2, front,
    { mode: "stand", expr: ex2, arms: t > 76.44 ? "point" : undefined, blink: lidAt(t, 61) }, {}));
  blob(out, px + 3.5, py, pz + 2);
};

// ---------------- Plinius Tua di dermaga ----------------
const elderScene = (t: number, cam: CamInfo, out: Stage) => {
  const [ex, ey, ez] = [QUAY[0], QUAY[1], QUAY[2] - 2];
  const expr = cue<Expr>(t, [[0, "stern"], [80.3, "grin"], [82.66, "stern"]]);
  const arms = cue<FrontOpts["arms"] | undefined>(t, [[0, "point"], [80.3, "cheer"], [82.66, undefined]]);
  out.places.push(person(cam, { i: 70, o: PLINY_ELDER, okey: "elder" }, ex, ey, ez, front, { mode: "stand", expr, arms, blink: lidAt(t, 70) }, {}));
  blob(out, ex, ey, ez, 1.1);
  for (let k = 0; k < 2; k++) {
    const sx = ex + 4 + k * 3;
    out.places.push(person(cam, { i: 71 + k, o: SAILOR_ROMAN(k), okey: `sr${k}` }, sx, ey, ez + 1, front,
      { mode: "stand", expr: "nervous", arms: k ? "up" : undefined, blink: lidAt(t, 71 + k) }, {}));
    blob(out, sx, ey, ez + 1);
  }
};

// ---------------- reruntuhan (1748) ----------------
const ruinScene = (t: number, cam: CamInfo, out: Stage) => {
  // R1: posisi lama (162,-24) (172,-18) (179,-23) tertutup dinding/kolom dari kamera.
  // Titik baru di tanah terbuka tengah area (jarak >=3 m dari dinding & kolom terdekat).
  const spots: [number, number, number][] = [[RUINS.x - 2, RUINS.z + 0, 0], [RUINS.x + 4, RUINS.z - 3, 1], [RUINS.x + 0, RUINS.z + 6, 0]];
  spots.forEach(([x, z, k], i) => {
    const expr: Expr = i === 1 ? "grin" : "smile";
    const arms: FrontOpts["arms"] = i === 1 ? "point" : i === 2 ? "hold" : undefined;
    out.places.push(person(cam, { i: 80 + i, o: ARCHAEOLOGIST(i), okey: `a${i}` }, x, D0, z, front,
      { mode: i === 2 ? "sit" : "stand", expr, arms, blink: lidAt(t, 80 + i) }, {}));
    blob(out, x, D0, z);
  });
  // dua pengunjung modern memandang reruntuhan + Vesuvius
  for (let k = 0; k < 2; k++) {
    const x = RUINS.x + 14 + k * 3, z = RUINS.z + 8;
    out.places.push(person(cam, { i: 90 + k, o: TOURIST(k), okey: `t${k}` }, x, D0, z, front,
      { mode: "stand", expr: k ? "relief_open" : "smile", arms: k ? "point" : undefined, look: -1, blink: lidAt(t, 90 + k) }, {}));
    blob(out, x, D0, z);
  }
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  switch (s.crowd) {
    case "street": streetCrowd(id, t, cam, out, "calm"); break;
    case "market": marketCrowd(id, t, cam, out); streetCrowd(id, t, cam, out, "calm"); break;
    case "quake": streetCrowd(id, t, cam, out, "quake"); break;
    case "erupt": streetCrowd(id, t, cam, out, "erupt"); weatherFx(t, out); break;
    case "rain": streetCrowd(id, t, cam, out, "rain"); weatherFx(t, out); break;
    case "flee": fleeCrowd(t, cam, out); weatherFx(t, out); break;
    case "surge": surgeFx(t, out); streetCrowd(id, t, cam, out, "surge"); break;
    case "pliny": plinyScene(t, cam, out); break;
    case "elder": elderScene(t, cam, out); break;
    case "ruin": ruinScene(t, cam, out); break;
    case "final": ruinScene(t, cam, out); break;
    default: break;
  }
  return out;
};
export { FPS };
