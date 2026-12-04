// Tokoh Hindenburg sebagai kartu datar bercahaya di dunia 3D (mesin sama seperti Vasa/Pompeii):
// pool kanvas, yaw billboard dengan cardShade(), blob bayangan kontak, kartu efek di layer NOINK.
// stage(id, t, cam) memilih siapa yang tampil di shot `id` pada waktu t: penonton di lapangan,
// awak darat di tiang tambat, penumpang di lounge, Morrison + mikrofon radio, warga yang lari
// saat kapal runtuh, dan penonton bangkai yang berasap.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, INK, SKINS, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, rainU, LOUNGE, MORRISON } from "./story";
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

// ---------------- pakaian 1930-an (setelan, fedora, gaun, topi) ----------------
const SUITS = ["#3f4a5a", "#5a4a3a", "#6a3a3a", "#2f5f6a", "#4a3f52", "#7a5a3a"];
const DRESSES = ["#c25a7a", "#5a8fc2", "#d9a441", "#6aa05a", "#8c3b4a"];
const HAIRS = ["#2a201a", "#4a3426", "#5a3b2a", "#8a8078", "#c9a24a"];
const SPECTATOR = (v: number): Outfit => {
  const o: Outfit = { jacket: SUITS[v % 6], pants: "#3b3f52", boots: "#2a201a", skin: SKINS[v % 4] };
  if (v % 2) return { ...o, hat: "hair", hair: HAIRS[v % 5], dress: DRESSES[v % 5] };
  return { ...o, hat: "brim", hatCol: ["#2e2a36", "#4a3a2a", "#3a3a3a"][v % 3], cap: "#c9a24a", ...(v % 4 === 0 ? { moustache: "#4a3426" } : {}) };
};
const GROUND_CREW = (v: number): Outfit => ({ jacket: "#2f4a6a", pants: "#3b3f52", boots: "#2a201a", hat: "cap", cap: "#2f4a6a", skin: SKINS[v % 4] });
const PASSENGER = (v: number): Outfit => {
  const o: Outfit = { jacket: ["#6a4a5a", "#3f6fb5", "#7a6a3a"][v % 3], pants: "#3b3f52", boots: "#2a201a", skin: SKINS[v % 4] };
  if (v % 2) return { ...o, hat: "hair", hair: HAIRS[v % 5], dress: DRESSES[(v + 1) % 5] };
  return { ...o, hat: "brim", hatCol: "#2e2a36", cap: "#c9a24a" };
};
const KID_1930: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#f4f1ea", hat: "cap", cap: "#2f6fb5", build: "kid" };
const MORRISON_O: Outfit = { jacket: "#4a3a2a", pants: "#3b3f52", boots: "#2a201a", hat: "brim", hatCol: "#3a2a1a", cap: "#c9a24a", skin: SKINS[0] };
const ENGINEER: Outfit = { jacket: "#5a4a3a", pants: "#3b3f52", boots: "#2a201a", hat: "cap", cap: "#5a4a3a", skin: SKINS[1] };
const FIREFIGHTER: Outfit = { jacket: "#2a2a2a", pants: "#2a2a2a", boots: "#1a1a1a", hat: "cap", cap: "#c8323a", skin: SKINS[2] };
const SPECTATORS = Array.from({ length: 16 }, (_, v) => SPECTATOR(v));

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
/** lidah api: halo oranye lembut sampai ke tepi kartu (menyembunyikan batas), inti kuning-putih.
 *  Gambar 300x400, pusat api di (150, 250); u = intensitas 0..1. */
export const fxFlame = (p: Pen, u: number) => {
  // R2c: alpha lama = u (0.07 di awal api = nyaris tak terlihat). Lantai 0.35 agar api kecil pun terbaca.
  const a = 0.35 + 0.65 * u;
  p.ell(150, 250, 145, 165, `rgba(255,110,20,${(0.22 * a).toFixed(3)})`, 0);
  p.ell(150, 250, 110, 130, `rgba(255,140,30,${(0.5 * a).toFixed(3)})`, 0);
  p.ell(150, 250, 78, 105, `rgba(255,180,50,${(0.75 * a).toFixed(3)})`, 0);
  p.ell(150, 275, 52, 78, `rgba(255,220,110,${(0.9 * a).toFixed(3)})`, 0);
  p.ell(150, 295, 26, 42, `rgba(255,245,200,${(0.95 * a).toFixed(3)})`, 0);
};
/** gumpalan asap gelap, memudar ke tepi. Gambar 300x300, u = kepekatan 0..1. */
export const fxSmoke = (p: Pen, u: number) => {
  p.ell(150, 150, 145, 120, `rgba(52,48,46,${(0.18 * u).toFixed(3)})`, 0);
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + 0.4, d = 55 + 40 * (i % 3) / 2, r = 55 + 25 * (i % 3);
    p.ell(150 + d * Math.cos(ang), 150 + d * 0.6 * Math.sin(ang), r, r * 0.75, `rgba(48,44,42,${(0.4 * u).toFixed(3)})`, 0);
  }
  p.ell(150, 160, 95, 80, `rgba(40,36,34,${(0.5 * u).toFixed(3)})`, 0);
};
/** garis hujan miring (badai). Gambar 100x300. */
export const fxRain = (p: Pen) => {
  // R2b: garis lama 5 px di kanvas 100 px = ~3 cm di dunia — tak terlihat di jarak 100 m.
  // Ditebalkan (14 px, alpha 0.8) + 5 garis agar hujan terbaca.
  for (const [x, y0, len] of [[20, 20, 200], [45, 60, 180], [68, 0, 220], [85, 90, 160], [35, 120, 140]] as const)
    p.stroke([[x, y0], [x - 14, y0 + len]], 14, "rgba(190,205,225,0.8)");
};
/** mikrofon radio 1930-an (bulat + gagang) di depan mulut Morrison. Gambar 200x200. */
export const fxMic = (p: Pen) => {
  p.line([[100, 110], [100, 190]], "#2a2a2a", 16);
  p.ell(100, 72, 52, 52, "#3a3a3a", 7);
  p.ell(100, 72, 38, 38, "#555", 0);
  for (let i = -2; i <= 2; i++) p.stroke([[100 + i * 14, 38], [100 + i * 14, 106]], 3, "rgba(200,200,200,0.5)");
};

// ---------------- penonton di lapangan ----------------
const FIELD_FOLK: { x: number; z: number; o: number; s: number }[] = [];
for (let i = 0; i < 14; i++) {
  const x = -25 + (i / 14) * 70 + (hh(i) - 0.5) * 5;
  const z = 12 + hh(i, 2) * 26;
  FIELD_FOLK.push({ x, z, o: (i * 5 + 2) % 16, s: hh(i, 5) < 0.2 ? 0.72 : 1 });
}
const fieldCrowd = (t: number, cam: CamInfo, out: Stage, mood: "calm" | "storm" | "fire") => {
  FIELD_FOLK.forEach((c, i) => {
    const kid = c.s < 1, o = kid ? KID_1930 : SPECTATORS[c.o];
    let expr: Expr = "smile", arms: FrontOpts["arms"] = undefined, look = i % 3 - 1;
    if (mood === "storm") { expr = i % 2 ? "nervous" : "shock"; arms = i % 4 === 0 ? "up" : undefined; }
    if (mood === "fire") { expr = i % 2 ? "shock" : "nervous"; arms = i % 3 === 0 ? "point" : undefined; look = 0; }
    if (i % 5 === 0 && mood === "calm") { expr = "grin"; arms = "cheer"; } // melambaikan ke kapal
    const fo: FrontOpts = { mode: "stand", expr, arms, blink: lidAt(t, i + 40), look };
    out.places.push(person(cam, { i: i + 200, o, okey: kid ? "kid" : `s${c.o}` }, c.x, D0, c.z, front, fo, {}, c.s));
    blob(out, c.x, D0, c.z, c.s);
  });
};

// ---------------- awak darat di tiang tambat ----------------
const groundCrew = (t: number, cam: CamInfo, out: Stage, mood: "calm" | "fire") => {
  for (let k = 0; k < 6; k++) {
    const x = -12 + k * 4 + hh(k, 3) * 2, z = 4 + (k % 2) * 5;
    const expr: Expr = mood === "fire" ? (k % 2 ? "shock" : "nervous") : "neutral";
    const arms: FrontOpts["arms"] = mood === "fire" ? (k % 3 === 0 ? "up" : "point") : (k % 2 ? "hold" : "up");
    out.places.push(person(cam, { i: 50 + k, o: GROUND_CREW(k), okey: `gc${k}` }, x, D0, z, front,
      { mode: "stand", expr, arms, blink: lidAt(t, 50 + k) }, {}));
    blob(out, x, D0, z);
  }
};

// ---------------- lounge interior ----------------
const loungeScene = (t: number, cam: CamInfo, out: Stage) => {
  const [lx, lz] = [LOUNGE[0], LOUNGE[2]];
  // 4 penumpang duduk di meja makan
  const seats: [number, number, number][] = [[lx - 3.4, lz - 0.6, 0], [lx + 3.4, lz - 0.6, 1], [lx - 1, lz + 1.6, 2], [lx + 1, lz + 1.6, 3]];
  seats.forEach(([x, z, k], i) => {
    const expr = cue<Expr>(t, [[0, "smile"], [26.5, "grin"]]);
    out.places.push(person(cam, { i: 100 + i, o: PASSENGER(k), okey: `p${k}` }, x, D0, z, front,
      { mode: "sit", expr, arms: i % 2 ? "hold" : undefined, blink: lidAt(t, 100 + i) }, {}));
    blob(out, x, D0, z);
  });
  // pianis di piano tegak
  out.places.push(person(cam, { i: 110, o: PASSENGER(4), okey: "p4" }, lx + 5.1, D0, lz - 4.2, front,
    { mode: "stand", expr: "smile", arms: "hold", blink: lidAt(t, 110) }, {}));
  blob(out, lx + 5.1, D0, lz - 4.2);
  // tamu berdiri di dekat jendela
  out.places.push(person(cam, { i: 111, o: PASSENGER(5), okey: "p5" }, lx - 5, D0, lz - 3, front,
    { mode: "stand", expr: "relief", arms: "hold", blink: lidAt(t, 111) }, {}));
  blob(out, lx - 5, D0, lz - 3);
};

// ---------------- Morrison + mikrofon ----------------
const morrisonScene = (t: number, cam: CamInfo, out: Stage) => {
  const [mx, my, mz] = [MORRISON[0], MORRISON[1], MORRISON[2]];
  const expr = cue<Expr>(t, [[0, "neutral"], [67.48, "shock"], [69.66, "nervous"], [72.0, "stern"]]);
  out.places.push(person(cam, { i: 60, o: MORRISON_O, okey: "morrison" }, mx, my, mz, front,
    { mode: "stand", expr, arms: "hold", blink: lidAt(t, 60) }, {}));
  blob(out, mx, my, mz);
  // mikrofon di depan mulutnya
  out.fx.push({ key: "mic", cw: 200, ch: 200, draw: fxMic, x: mx + 0.45, y: my + 1.5, z: mz + 0.35, w: 0.32, h: 0.32 });
  // teknisi radio + reporter kedua di belakang
  out.places.push(person(cam, { i: 61, o: ENGINEER, okey: "eng" }, mx + 3.5, my, mz + 2, front,
    { mode: "stand", expr: t > 67.48 ? "shock" : "neutral", arms: "hold", blink: lidAt(t, 61) }, {}));
  blob(out, mx + 3.5, my, mz + 2);
  out.places.push(person(cam, { i: 62, o: SPECTATORS[7], okey: "s7" }, mx - 3.5, my, mz + 2.5, front,
    { mode: "stand", expr: t > 67.48 ? "shock" : "neutral", arms: t > 67.48 ? "up" : undefined, blink: lidAt(t, 62) }, {}));
  blob(out, mx - 3.5, my, mz + 2.5);
};

// ---------------- lari menyelamatkan diri ----------------
const fleeCrowd = (t: number, cam: CamInfo, out: Stage) => {
  for (let i = 0; i < 10; i++) {
    const x0 = -20 + i * 12 + hh(i) * 4, x = x0 + (t - 53.42) * (2.5 + hh(i, 2) * 1.2);
    if (x > 130) continue;
    const z = 5 + (i % 3) * 5 + hh(i, 3) * 2;
    const kid = i % 5 === 4, o = kid ? KID_1930 : SPECTATORS[(i * 2 + 5) % 16];
    const phase = q((t * 2.6 + hh(i)) % 1, 40);
    const view = viewOf(cam, x, z, 1, 0);
    const expr: Expr = i % 3 ? "nervous" : "shock";
    out.places.push(person(cam, { i: 300 + i, o, okey: kid ? "kid" : `s${(i * 2 + 5) % 16}` }, x, D0, z, view,
      { mode: "march", phase, expr, blink: 0, lift: 90 }, { mode: "march", phase, expr, stomp: 1.2, stride: 1.5 * view.fs }, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1);
  }
};

// ---------------- penonton bangkai ----------------
const wreckScene = (t: number, cam: CamInfo, out: Stage) => {
  const spots: [number, number, number][] = [[88, 32, 0], [96, 38, 1], [92, 44, 2], [104, 34, 3]];
  spots.forEach(([x, z, k], i) => {
    const expr: Expr = i % 2 ? "nervous" : "stern";
    out.places.push(person(cam, { i: 80 + i, o: SPECTATORS[(k * 3 + 1) % 16], okey: `s${(k * 3 + 1) % 16}` }, x, D0, z, front,
      { mode: "stand", expr, blink: lidAt(t, 80 + i) }, {}));
    blob(out, x, D0, z);
  });
  // dua pemadam di dekat bangkai
  for (let k = 0; k < 2; k++) {
    const x = 76 + k * 8, z = 10 + k * 4;
    out.places.push(person(cam, { i: 90 + k, o: FIREFIGHTER, okey: "ff" }, x, D0, z, front,
      { mode: "stand", expr: "stern", arms: "up", blink: lidAt(t, 90 + k) }, {}));
    blob(out, x, D0, z);
  }
};

// ---------------- hujan badai (efek cuaca) ----------------
const weatherFx = (t: number, out: Stage) => {
  if (rainU(t) <= 0) return;
  // R1: kartu hujan lama 0.18 x 1.8 m = sub-pixel di jarak 100 m, tak terlihat. Diperbesar 0.6 x 5 m.
  // R2b: tetap tak terlihat — garis di kanvas terlalu tipis + hujan hanya di y 0..16 (di bawah kapal).
  // Kartu diperlebar 1.2 m, hujan jatuh dari y 16..40 (menyeberangi lambung di frame).
  for (let i = 0; i < 36; i++) {
    const x = -40 + ((i * 37) % 160), z = -20 + ((i * 23) % 80);
    const y = D0 + 16 + (((t * 9 + i * 1.7) % 24));
    out.fx.push({ key: "rain", cw: 100, ch: 300, draw: fxRain, x, y, z, w: 1.2, h: 6, rot: -0.12, soft: true });
  }
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  switch (s.crowd) {
    case "field":
      fieldCrowd(t, cam, out, "calm");
      if (id === 2 || id === 6 || id === 8) groundCrew(t, cam, out, "calm");
      break;
    case "lounge": loungeScene(t, cam, out); break;
    case "storm":
      fieldCrowd(t, cam, out, "storm");
      groundCrew(t, cam, out, "calm");
      weatherFx(t, out);
      break;
    case "fire":
      fieldCrowd(t, cam, out, "fire");
      groundCrew(t, cam, out, "fire");
      break;
    case "flee": fleeCrowd(t, cam, out); break;
    case "morrison": morrisonScene(t, cam, out); break;
    case "wreck": wreckScene(t, cam, out); break;
    default: break;
  }
  return out;
};
export { FPS };
