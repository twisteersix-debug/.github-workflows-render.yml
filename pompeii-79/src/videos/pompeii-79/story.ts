// Timeline film Pompeii 79 M (16:9, 30 fps): 16 shot mengikuti 8 beat naskah Indonesia
// (voice/words.json, 191 kata terkoreksi, terakhir 95.2 s). TOTAL 2859 frame = 95.3 s.
// Tata bahasa kamera mengikuti skill: glide smootherstep 18-40 f, cut untuk reframe besar,
// setiap hold merayap maju (pushK), kick benturan habis dalam 7 f, reaksi 0-3 f sebelum kata.
// Teks layar (permintaan eksplisit Gogon, override aturan default skill): TEXT_CUES, pin ke
// waktu kata pertama frasa kuncinya di words.json.
import * as THREE from "three";
import { W as FW, H as FH } from "./format";

export const FPS = 30;
export const TOTAL = 2859; // 95.3 s (VO 95.28 s)
export const D0 = 2.2; // permukaan tanah di atas air (m)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};
/** cosine-eased keyframes: smooth through every key */
export const ease = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], u = (x - x0) / (x1 - x0);
    return y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  }
  return pts[pts.length - 1][1];
};

// ---------------- places ----------------
export const STREET_Z = -14;                 // jalan batu utama (sumbu x)
export const FORUM: V3 = [-15, D0, -15];     // lapangan pasar
export const VESUVIUS = { x: 20, z: -320 };  // kerucut gunung (jauh di utara)
export const MISENUM: V3 = [-170, D0, 34];   // teras vila Plinius di tepi teluk
export const QUAY: V3 = [-120, D0, 28];      // dermaga kecil tempat Plinius Tua
export const SHIP_AT: V3 = [-88, 0, 72];     // kapal di teluk
export const RUINS = { x: 170, z: -20 };     // area galian reruntuhan
export const COLLAPSE_HOUSE: V3 = [-70, D0, -27]; // rumah yang atapnya runtuh (beat 5; pindah dari -20, r1)

// ---------------- letusan (fisika cerita) ----------------
export const ERUPT_T0 = 31.7;   // "langit terbelah"
export const SURGE_T0 = 61.0;   // awan panas mulai meluncur dari kaki gunung
export const SURGE_SPEED = 45;  // m/detik -> sampai di kota (~z -14) sekitar 67.2 dtk
export const COLLAPSE_T = 51.0; // atap runtuh
/** 0 = tenang, 1 = kolom abu penuh. Tumbuh 31.7 -> 40 dtk, tenang lagi saat beat 8 (84.5 dtk). */
export const eruptionU = (t: number) => {
  const up = smooth((t - ERUPT_T0) / 8.3);
  const down = 1 - smooth((t - 84.5) / 3.5);
  return up * down;
};
/** posisi depan awan panas (z) pada waktu t; -280 = kaki gunung */
export const surgeZ = (t: number) => -280 + SURGE_SPEED * Math.max(0, t - SURGE_T0);
/** hujan batu apung aktif pada beat 5 */
export const pumiceU = (t: number) => smooth((t - 47.08) / 1.5) * (1 - smooth((t - 59.5) / 1.0));
/** kemajuan atap runtuh (0 -> 1) */
export const collapseU = (t: number) => smooth((t - COLLAPSE_T) / 1.2);
/** gempa: guncangan tanah kecil yang berkelanjutan selama beat 3 (untuk goyangan kamera halus) */
export const quakeU = (t: number) => (t > 19.76 && t < 31.26 ? 1 : 0) * (0.4 + 0.6 * Math.max(0, 1 - Math.abs(t - 24.6) / 5));

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "none" | "street" | "market" | "quake" | "erupt" | "rain" | "flee" | "surge" | "pliny" | "elder" | "ruin" | "final";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number };
const T0 = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 148, light: "day", crowd: "street", tau: T0 },      // hook: kota + Vesuvius di kejauhan
  { id: 2, a: 148, b: 227, light: "day", crowd: "street", tau: T0 },    // makan siang di jalan batu
  { id: 3, a: 227, b: 410, light: "day", crowd: "market", tau: T0 },    // pasar ramai, kaki Vesuvius
  { id: 4, a: 410, b: 593, light: "day", crowd: "market", tau: T0 },    // pedagang + anak bermain
  { id: 5, a: 593, b: 760, light: "day", crowd: "quake", tau: T0 },     // gempa besar 17 tahun sebelumnya
  { id: 6, a: 760, b: 951, light: "day", crowd: "street", tau: T0 },    // "gempa kecil memang sering terjadi"
  { id: 7, a: 951, b: 1150, light: "day", crowd: "erupt", tau: T0 },    // langit terbelah: kolom abu 33 km
  { id: 8, a: 1150, b: 1403, light: "day", crowd: "erupt", tau: T0 },   // kota menengadah, matahari tertutup abu
  { id: 9, a: 1412, b: 1600, light: "day", crowd: "rain", tau: T0 },    // hujan batu apung, atap runtuh
  { id: 10, a: 1600, b: 1811, light: "day", crowd: "flee", tau: T0 },   // warga melarikan diri di jalan batu
  { id: 11, a: 1828, b: 2000, light: "day", crowd: "surge", tau: T0 },  // awan panas meluncur
  { id: 12, a: 2000, b: 2167, light: "day", crowd: "surge", tau: T0 },  // awan panas menelan kota
  { id: 13, a: 2167, b: 2350, light: "day", crowd: "pliny", tau: T0 },  // Plinius Muda di Misenum, menulis
  { id: 14, a: 2350, b: 2521, light: "day", crowd: "elder", tau: T0 },  // Plinius Tua berlayar menyelamatkan
  { id: 15, a: 2521, b: 2700, light: "golden", crowd: "ruin", tau: T0 }, // reruntuhan digali, 1748
  { id: 16, a: 2700, b: TOTAL, light: "golden", crowd: "final", tau: T0 }, // kota yang hilang, bercerita selamanya
];
/** crossfades (frame) saat pindah tempat/waktu; kilat putih 4 frame setelah hook (akhir "dalam dua hari") */
export const XFADE: Record<number, number> = { 13: 10, 15: 12 };
export const FLASH_AT = 219;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- teks layar (kata kunci per beat, pin ke waktu kata di words.json) ----------------
export type TextCue = { a: number; b: number; text: string };
export const TEXT_CUES: TextCue[] = [
  { a: 0, b: 219, text: "POMPEII • 79 M" },                              // "Tahun" 0.00 dtk
  { a: 227, b: 589, text: "KOTA PELABUHAN DI KAKI VESUVIUS" },          // "Namanya" 7.56 dtk
  { a: 736, b: 938, text: "GEMPA BESAR • 17 TAHUN SEBELUMNYA" },        // "gempa" 24.52 dtk
  { a: 1075, b: 1403, text: "AWAN 33 KM • SEPERTI POHON PINUS" },       // "Awan" 35.82 dtk
  { a: 1435, b: 1811, text: "HUJAN BATU • ATAP RUNTUH" },               // "batu" 47.84 dtk
  { a: 1928, b: 2167, text: "BUKAN LAVA • AWAN PANAS" },                // "Awan" 64.28 dtk
  { a: 2257, b: 2521, text: "PLINIUS MUDA • SAKSI 17 TAHUN" },          // "Plinius" 75.24 dtk
  { a: 2644, b: 2856, text: "DITEMUKAN LAGI • 1748" },                  // "ditemukan" 88.12 dtk
];
/** teks yang tampil pada frame f (dengan fade masuk/keluar 6 frame) */
export const textAt = (f: number): { text: string; alpha: number } | null => {
  for (const c of TEXT_CUES) {
    if (f >= c.a && f < c.b) {
      const aIn = smooth((f - c.a) / 6), aOut = smooth((c.b - f) / 6);
      return { text: c.text, alpha: Math.min(aIn, aOut) };
    }
  }
  return null;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 36, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const CAMS: Record<number, Key[]> = {
  1: [
    // R1: kamera lama (70,20,55) terlalu jauh — kota sekecil semut, lapangan kosong mendominasi.
    { f: 0, s: (f) => dolly([48, 13, 32], [0, 7, -70], pushK(f, 0, 0.0018), { fov: 38, roll: -0.02 }) },
    { f: 78, dur: 40, s: (f) => dolly([36, 9, 18], [0, 6, -80], pushK(f, 78, 0.0018), { fov: 36, roll: 0.02 }) }, // kota + Vesuvius
  ],
  2: [
    { f: 148, s: (f) => dolly([-8, D0 + 1.7, -4], [-14, D0 + 1.4, -16], pushK(f, 148, 0.0022), { fov: 34 }) },
    { f: 190, dur: 24, s: (f) => dolly([-10, D0 + 1.5, -7], [-15, D0 + 1.3, -17], pushK(f, 190, 0.002, 0.005, 30), { fov: 32, roll: -0.03 }) }, // "makan siang"
  ],
  3: [
    { f: 227, s: (f) => zoom([38, 22, 42], [-15, 2, -15], 38, pushK(f, 227, 0.0018)) },
    { f: 320, dur: 30, s: (f) => dolly([18, 10, 18], [-15, 3, -16], pushK(f, 320, 0.002), { fov: 36, roll: 0.03 }) }, // pasar ramai
  ],
  4: [
    { f: 410, s: (f) => dolly([-28, D0 + 1.6, -6], [-24, D0 + 1.2, -18], pushK(f, 410, 0.0022), { fov: 34 }) },
    { f: 500, dur: 26, s: (f) => dolly([-30, D0 + 1.4, -9], [-20, D0 + 1.0, -18], pushK(f, 500, 0.002, 0.005, 28), { fov: 32, roll: -0.03 }) }, // anak bermain
  ],
  5: [
    { f: 593, s: (f) => dolly([6, D0 + 2.2, -2], [-8, D0 + 3, -24], pushK(f, 593, 0.0015), { fov: 36, roll: 0.04 }) },
    { f: 680, cut: true, s: (f) => dolly([-62, D0 + 4.0, 2], [-70, D0 + 3.5, -27], pushK(f, 680, 0.002, 0.006, 30), { fov: 34, roll: -0.04 }) }, // "gempa besar" — rumah yang akan runtuh (r3: kamera mundur, warga terdekat 15 m, tidak lagi blur raksasa di depan lensa)
  ],
  6: [
    { f: 760, s: (f) => dolly([-2, D0 + 1.7, -5], [-12, D0 + 1.2, -16], pushK(f, 760, 0.0022), { fov: 34 }) },
    { f: 850, dur: 30, s: (f) => dolly([2, D0 + 2.4, 2], [-6, D0 + 1.5, -18], pushK(f, 850, 0.002), { fov: 36, roll: 0.03 }) }, // kembali biasa
  ],
  7: [
    { f: 951, s: (f) => dolly([60, 26, 60], [VESUVIUS.x, 60, VESUVIUS.z], pushK(f, 951, 0.0015), { fov: 34 }) },
    { f: 1050, dur: 40, s: (f) => dolly([40, 20, 20], [VESUVIUS.x, 80, VESUVIUS.z], pushK(f, 1050, 0.0018), { fov: 30, roll: -0.03 }) }, // kolom abu menjulang
  ],
  8: [
    { f: 1150, s: (f) => dolly([-4, D0 + 1.8, -2], [VESUVIUS.x, 70, VESUVIUS.z], pushK(f, 1150, 0.0018), { fov: 36 }) },
    { f: 1260, cut: true, s: (f) => dolly([-14, D0 + 1.5, -4], [-6, D0 + 1.6, -20], pushK(f, 1260, 0.002, 0.006, 30), { fov: 32, roll: 0.04 }) }, // warga menengadah (r5: kamera lama (10,-6) tepat di belakang kios (8,-11) — kios menutupi frame)
  ],
  9: [
    // R1: rumah pindah ke x -70; kamera ikut — kuil tidak lagi menutupi.
    { f: 1412, s: (f) => dolly([-80, D0 + 3.0, -2], [-70, D0 + 4, -27], pushK(f, 1412, 0.0018), { fov: 36, roll: -0.03 }) },
    { f: 1500, dur: 30, s: (f) => dolly([-76, D0 + 2.2, -8], [-70, D0 + 3.0, -27], pushK(f, 1500, 0.002, 0.006, 30), { fov: 34, roll: 0.03 }) }, // atap runtuh
  ],
  10: [
    { f: 1600, s: (f) => dolly([-52, D0 + 2.0, -6], [-30, D0 + 1.5, -14], pushK(f, 1600, 0.0015), { fov: 38 }) },
    { f: 1700, dur: 30, s: (f) => dolly([-40, D0 + 2.2, -4], [-18, D0 + 1.5, -14], pushK(f, 1700, 0.0018), { fov: 38, roll: -0.02 }) }, // lari menyamping
  ],
  11: [
    { f: 1828, s: (f) => dolly([30, D0 + 4, 10], [VESUVIUS.x, 25, -160], pushK(f, 1828, 0.0015), { fov: 36 }) },
    { f: 1910, dur: 30, s: (f) => dolly([14, D0 + 3, 2], [VESUVIUS.x, 18, -120], pushK(f, 1910, 0.002), { fov: 34, roll: 0.03 }) }, // awan panas datang
  ],
  12: [
    { f: 2000, s: (f) => dolly([-6, D0 + 2.0, -4], [0, D0 + 6, -60], pushK(f, 2000, 0.0015), { fov: 38, roll: -0.04 }) },
  ],
  13: [
    // R6: kunci 1 r5b (-155,44) membuat pelayan tepat menutupi Plinius (satu garis pandang)
    // + kolom vila blur jadi hantu di depan lensa. Kunci 1 baru dari utara teras (Plinius di
    // tengah, pelayan terpisah 11° di kanan, vila di latar). Kunci 2: dari teras barat,
    // Plinius di tepi kanan + kolom di tepi kiri — butuh fov 40 agar keduanya masuk frame.
    { f: 2167, s: (f) => dolly(add(MISENUM, [0, 2.5, -12]), add(MISENUM, [0, 1.5, 3]), pushK(f, 2167, 0.0022), { fov: 34 }) },
    { f: 2260, dur: 30, s: (f) => dolly(add(MISENUM, [-12, 1.8, 6]), [-103, D0 + 10, -21], pushK(f, 2260, 0.0018), { fov: 40, roll: 0.03 }) }, // menengok kolom abu
  ],
  14: [
    { f: 2350, s: (f) => dolly(add(QUAY, [10, 2.0, 12]), add(QUAY, [0, 1.6, 0]), pushK(f, 2350, 0.0022), { fov: 34 }) },
    { f: 2440, dur: 30, s: (f) => dolly([-70, 6, 100], [SHIP_AT[0], 4, SHIP_AT[2]], pushK(f, 2440, 0.0018), { fov: 36, roll: -0.03 }) }, // kapal berlayar
  ],
  15: [
    // R1: kamera lama terlalu dekat — dinding terdekat menutupi frame & arkeolog.
    { f: 2521, s: (f) => dolly([RUINS.x + 34, D0 + 8, RUINS.z + 30], [RUINS.x - 4, D0 + 1, RUINS.z - 6], pushK(f, 2521, 0.0022), { fov: 34 }) },
    { f: 2610, dur: 30, s: (f) => dolly([RUINS.x + 26, D0 + 6, RUINS.z + 22], [RUINS.x - 8, D0 + 1.2, RUINS.z - 10], pushK(f, 2610, 0.002, 0.005, 28), { fov: 32, roll: 0.03 }) }, // "ditemukan lagi"
  ],
  16: [
    { f: 2700, s: (f) => dolly([RUINS.x + 60, 26, RUINS.z + 70], [RUINS.x - 20, 8, RUINS.z - 60], pushK(f, 2700, 0.0015), { fov: 38 }) },
    { f: 2790, dur: 50, s: (f) => dolly([RUINS.x + 44, 18, RUINS.z + 52], [VESUVIUS.x, 40, VESUVIUS.z], pushK(f, 2790, 0.0012), { fov: 36, roll: -0.02 }) }, // Vesuvius tenang
  ],
};

// impact kicks: gempa, letusan, atap runtuh, awan panas tiba
const KICKS: [number, number][] = [[24.6, 0.7], [25.4, 0.5], [29.5, 0.3], [31.7, 0.9], [34.5, 0.4], [51.0, 0.8], [67.2, 1.0], [72.0, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  // goyangan tanah halus selama beat 3 (gempa)
  const q = quakeU(t);
  if (q > 0) a += q * 0.12 * Math.sin(t * 31.0);
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / (360 * FH / Math.min(FW, FH))) * Math.tan((c.fov * Math.PI) / 360) * L * a; // ~3 px x a at 720p short side
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },                                                          // hook wide
  { f: 148, cInf: 11, focus: () => [-14, D0 + 1.4, -16] },                  // makan siang MS
  { f: 227, cInf: 0 },                                                       // pasar wide
  { f: 410, cInf: 10, focus: () => [-24, D0 + 1.2, -18] },                 // pedagang
  { f: 593, cInf: 8 },                                                       // gempa
  { f: 760, cInf: 10, focus: () => [-12, D0 + 1.2, -16] },
  { f: 951, cInf: 0 },                                                       // kolom abu
  { f: 1150, cInf: 6 },
  { f: 1260, cInf: 11, focus: () => [-6, D0 + 1.6, -20] },
  { f: 1412, cInf: 8 },                                                      // hujan batu
  { f: 1600, cInf: 0 },                                                      // lari
  { f: 1828, cInf: 0 },                                                      // awan panas
  { f: 2000, cInf: 4 },
  { f: 2167, cInf: 12, focus: () => [MISENUM[0], MISENUM[1] + 1.5, MISENUM[2]] }, // Plinius
  { f: 2350, cInf: 10, focus: () => [QUAY[0], QUAY[1] + 1.6, QUAY[2]] },    // Plinius Tua
  { f: 2521, cInf: 10, focus: () => [RUINS.x, D0 + 1.5, RUINS.z] },         // galian
  { f: 2700, cInf: 0 },                                                      // penutup wide
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
