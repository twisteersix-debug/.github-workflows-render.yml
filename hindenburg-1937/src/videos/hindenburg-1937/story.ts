// Timeline film Hindenburg 1937 (16:9, 30 fps): 16 shot mengikuti 8 beat naskah Indonesia
// (voice/words.json, 192 kata terkoreksi, terakhir 86.46 s). TOTAL 2600 frame = 86.67 s.
// Tata bahasa kamera mengikuti skill: glide smootherstep 18-40 f, cut untuk reframe besar,
// setiap hold merayap maju (pushK), kick benturan habis dalam 7 f, reaksi 0-3 f sebelum kata.
// Teks layar (permintaan eksplisit Gogon, override aturan default skill): TEXT_CUES, pin ke
// waktu kata pertama frasa kuncinya di words.json.
import * as THREE from "three";
import { W as FW, H as FH } from "./format";

export const FPS = 30;
export const TOTAL = 2600; // 86.67 s (VO 86.60 s)
export const D0 = 0; // permukaan lapangan Lakehurst (m)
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
export const MAST: V3 = [0, D0, 0];                 // tiang tambat Lakehurst (kepala di D0+26)
export const MAST_H = 26;                            // tinggi tiang tambat (m)
export const ZEPPELIN_LEN = 120;                     // panjang kapal di dunia film (m, skala baca: raksasa)
export const ZEPPELIN_R = 10;                        // radius lambung (m)
export const DOCK: V3 = [62, D0 + 26, 0];            // pusat kapal saat tertambat (hidung di tiang)
export const HANGAR: V3 = [190, D0, -190];           // hangar besar Lakehurst (R2: dipindah jauh dari jalur terbang + direndahkan — atap lama y 42 memenuhi frame shot 4)
export const LOUNGE: V3 = [0, D0, 200];              // ruang lounge interior (set terpisah, menghadap +z)
export const MORRISON: V3 = [28, D0, 20];            // posisi Herbert Morrison + mikrofon radio
export const TRUCK: V3 = [38, D0, 27];               // truk radio WLS di belakang Morrison
export const WRECK: V3 = [62, D0, 0];                // bangkai di tanah (posisi kapal yang jatuh)

// ---------------- api (fisika cerita) ----------------
export const FIRE_T0 = 47.2;    // "muncul api kecil" di ekor kapal
export const COLLAPSE_T = 53.42; // "Dalam tiga puluh empat detik" — kapal mulai runtuh
export const WRECK_T = 63.74;   // beat 7: kapal sudah jadi bangkai di tanah
export const LIGHTNING_T = 35.0; // kilat saat badai (beat 4)
/** 0 = belum ada api, 1 = lambung penuh api. Tumbuh 47.2 -> 54.2 dtk. */
export const fireU = (t: number) => smooth((t - FIRE_T0) / 5.5); // R2c: /7 terlalu lambat — api kecil tak terlihat sampai akhir shot 9
/** kemajuan kapal runtuh (0 -> 1) */
export const collapseU = (t: number) => smooth((t - COLLAPSE_T) / 9.5);
/** asap bangkai setelah kebakaran (1 -> 0 selama 70-86 dtk) */
export const smokeU = (t: number) => (t < WRECK_T ? 0 : 1 - smooth((t - 70) / 16));
/** hujan aktif saat beat 4 (badai) */
export const rainU = (t: number) => (t >= 34.32 && t < 43.92 ? 1 : 0);
/** goyangan badai halus selama beat 4 */
export const stormU = (t: number) => (t > 34.32 && t < 43.92 ? 1 : 0) * (0.5 + 0.5 * Math.max(0, 1 - Math.abs(t - 39) / 5));

/** pose kapal pada waktu t: pendekatan dari timur jauh, berputar saat badai, tertambat di tiang,
 *  lalu runtuh (ekor jatuh dulu, lalu hidung menukik) sampai menyentuh tanah. */
export const zepPose = (t: number) => {
  const cu = collapseU(t);
  const x = ease([[0, 300], [12, 220], [24, 130], [34.32, 90], [39, 75], [43.92, 62]], t);
  const y = D0 + ease([[0, 70], [20, 48], [34.32, 34], [43.92, 26]], t) - 16 * cu;
  const z = ease([[0, -180], [12, -120], [24, -50], [34.32, 40], [39, 18], [43.92, 0]], t);
  const yaw = Math.PI + 0.12 * Math.sin(t * 0.5) * (1 - smooth((t - 39) / 4.9));
  const pitch = -0.17 * cu + 0.1 * smooth((t - COLLAPSE_T) / 2) * (1 - smooth((t - 57) / 3));
  const roll = 0.05 * cu + 0.03 * Math.sin(t * 0.7) * (1 - smooth((t - 43.92) / 2));
  return { x, y, z, yaw, pitch, roll };
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "none" | "field" | "lounge" | "storm" | "fire" | "flee" | "morrison" | "wreck";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number };
const T0 = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 161, light: "day", crowd: "field", tau: T0 },     // hook: raksasa mendekat di langit sore
  { id: 2, a: 161, b: 323, light: "day", crowd: "field", tau: T0 },   // kerumunan menengadah, kapal turun
  { id: 3, a: 323, b: 513, light: "day", crowd: "field", tau: T0 },   // profil penuh: "244 meter"
  { id: 4, a: 513, b: 704, light: "day", crowd: "field", tau: T0 },   // gondola dekat, "97 orang"
  { id: 5, a: 704, b: 880, light: "day", crowd: "lounge", tau: T0 },  // interior: ruang makan + piano
  { id: 6, a: 880, b: 1030, light: "day", crowd: "field", tau: T0 },  // sirip ekor + tali tambat, "hidrogen"
  { id: 7, a: 1030, b: 1180, light: "day", crowd: "storm", tau: T0 }, // berputar di badai, hujan + kilat
  { id: 8, a: 1180, b: 1318, light: "day", crowd: "storm", tau: T0 }, // turun ke Lakehurst, "19:25"
  { id: 9, a: 1318, b: 1465, light: "golden", crowd: "fire", tau: T0 }, // tali dilempar, api kecil di ekor
  { id: 10, a: 1465, b: 1603, light: "golden", crowd: "fire", tau: T0 }, // api menjalar, awak berhamburan
  { id: 11, a: 1603, b: 1760, light: "golden", crowd: "flee", tau: T0 }, // "Dalam 34 detik, raksasa itu runtuh"
  { id: 12, a: 1760, b: 1912, light: "golden", crowd: "flee", tau: T0 }, // bangkai di tanah, yang selamat lari
  { id: 13, a: 1912, b: 2080, light: "golden", crowd: "morrison", tau: T0 }, // Morrison + mikrofon, bangkai membara
  { id: 14, a: 2080, b: 2236, light: "golden", crowd: "morrison", tau: T0 }, // close-up: "Oh, the humanity!"
  { id: 15, a: 2236, b: 2420, light: "golden", crowd: "wreck", tau: T0 }, // bangkai berasap, "era berakhir"
  { id: 16, a: 2420, b: TOTAL, light: "golden", crowd: "wreck", tau: T0 }, // penutup wide: tiang kosong, langit kosong
];
/** crossfades (frame) saat pindah tempat/waktu; kilat putih 4 frame saat badai (f 1050) */
export const XFADE: Record<number, number> = { 5: 10, 6: 10, 15: 12 };
export const FLASH_AT = 1050;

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
  { a: 0, b: 322, text: "HINDENBURG • 1937" },                        // "Enam" 0.00 dtk
  { a: 323, b: 703, text: "244 METER • 97 ORANG" },                   // "Namanya" 10.76 dtk
  { a: 898, b: 1029, text: "HIDROGEN, BUKAN HELIUM" },                // "hidrogen" 29.92 dtk
  { a: 1172, b: 1317, text: "LAKEHURST • 19:25" },                    // "Pukul" 39.06 dtk
  { a: 1427, b: 1602, text: "API DI EKOR KAPAL" },                    // "api" 47.56 dtk
  { a: 1613, b: 1911, text: "34 DETIK • 36 TEWAS" },                  // "tiga" (34) 53.78 dtk
  { a: 2024, b: 2235, text: "OH, THE HUMANITY!" },                    // "Oh," 67.48 dtk
  { a: 2236, b: 2599, text: "AKHIR ERA ZEPPELIN" },                   // "Setelah" 74.54 dtk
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
/** posisi kapal pada frame f (pusat lambung) */
const ZP = (f: number) => { const p = zepPose(T(f)); return [p.x, p.y, p.z] as V3; };
/** ekor kapal pada frame f: ujung lokal -x; yaw ~180 deg -> ekor di +x dari pusat */
const TAIL = (f: number) => { const p = zepPose(T(f)); return [p.x - 58 * Math.cos(p.yaw), p.y, p.z + 58 * Math.sin(p.yaw)] as V3; };

const CAMS: Record<number, Key[]> = {
  1: [
    // R1: kamera lama terlalu jauh — kapal sekecil semut di langit. Kunci baru mengikuti kapal (ZP).
    { f: 0, s: (f) => { const z = ZP(f); return dolly([z[0] - 160, z[1] - 25, z[2] + 280], [z[0], z[1], z[2]], pushK(f, 0, 0.0018), { fov: 38, roll: -0.02 }); } },
    { f: 78, dur: 40, s: (f) => { const z = ZP(f); return dolly([z[0] - 140, z[1] - 20, z[2] + 240], [z[0], z[1], z[2]], pushK(f, 78, 0.0018), { fov: 36, roll: 0.02 }); } },
  ],
  2: [
    // R4: kamera lama di (90,18,90) menengadah — kerumunan di belakang kamera. R5: kamera rendah di
    // belakang kerumunan, tapi tilt memotong kerumunan. R6: fov 44 — kerumunan ternyata 56° di kiri
    // arah lihat (di luar frame). R7: kamera dipindah ke (-48,3,65) agar kamera–kerumunan–kapal
    // segaris (azimut ≈ −35°): kerumunan di bawah-tengah, kapal di atas-tengah, tiang di kiri.
    { f: 161, s: (f) => dolly([-48, 3, 65], [120, 30, -60], pushK(f, 161, 0.0022), { fov: 44 }) },
    { f: 240, dur: 30, s: (f) => dolly([-40, 2.5, 60], [110, 32, -55], pushK(f, 240, 0.002), { fov: 42, roll: -0.03 }) },
  ],
  3: [
    { f: 323, s: (f) => { const z = ZP(f); return dolly([z[0] - 10, z[1] + 3, z[2] + 185], [z[0], z[1], z[2]], pushK(f, 323, 0.0018), { fov: 32 }); } },
    { f: 420, dur: 30, s: (f) => { const z = ZP(f); return dolly([z[0] - 20, z[1], z[2] + 165], [z[0], z[1] - 2, z[2]], pushK(f, 420, 0.002), { fov: 30, roll: 0.03 }); } },
  ],
  4: [
    // R1: kamera lama tepat di bawah lambung — perut kapal memenuhi 2/3 frame, gondola kecil.
    // Mundur + naik: gondola + lambung terbaca dengan langit di sekelilingnya.
    { f: 513, s: (f) => { const z = ZP(f); return dolly([z[0] - 30, z[1] - 14, z[2] + 60], [z[0], z[1] - 11, z[2]], pushK(f, 513, 0.0022), { fov: 34 }); } },
    { f: 610, dur: 26, s: (f) => { const z = ZP(f); return dolly([z[0] - 20, z[1] - 12, z[2] + 48], [z[0] + 5, z[1] - 11, z[2]], pushK(f, 610, 0.002, 0.005, 28), { fov: 32, roll: -0.03 }); } },
  ],
  5: [
    // R1: kamera lama 13 m dari ruangan — ruangan kecil, lapangan hijau memenuhi 1/4 frame,
    // tokoh tak terbaca. Maju ke 11 m + fov 32.
    { f: 704, s: (f) => dolly([0, 3.0, 211], [0, 2, 200], pushK(f, 704, 0.0022), { fov: 32 }) },
    { f: 790, dur: 30, s: (f) => dolly([5, 2.8, 210], [-1.5, 2.0, 200], pushK(f, 790, 0.002), { fov: 32, roll: 0.03 }) },
  ],
  6: [
    // R1+R2b: kamera lama 32 m lalu 60 m dari ekor — sirip raksasa memenuhi frame, abstrak.
    // Mundur ke ~100 m + fov 40 agar ekor + langit terbaca.
    { f: 880, s: (f) => { const t = TAIL(f); return dolly([t[0] - 45, t[1] - 14, t[2] + 85], [t[0], t[1] + 2, t[2]], pushK(f, 880, 0.002), { fov: 40 }); } },
    { f: 960, dur: 26, s: (f) => { const t = TAIL(f); return dolly([t[0] - 35, t[1] - 10, t[2] + 70], [t[0], t[1] + 2, t[2]], pushK(f, 960, 0.002, 0.005, 28), { fov: 38, roll: -0.03 }); } },
  ],
  7: [
    { f: 1030, s: (f) => { const z = ZP(f); return dolly([z[0] - 60, z[1] + 8, z[2] + 90], [z[0], z[1], z[2]], pushK(f, 1030, 0.0015), { fov: 36 }); } },
    { f: 1110, dur: 30, s: (f) => { const z = ZP(f); return dolly([z[0] - 40, z[1] + 5, z[2] + 70], [z[0], z[1] - 2, z[2]], pushK(f, 1110, 0.0018), { fov: 34, roll: 0.03 }); } },
  ],
  8: [
    { f: 1180, s: (f) => dolly([60, 12, 80], [30, 24, 0], pushK(f, 1180, 0.0022), { fov: 34 }) },
    { f: 1250, dur: 30, s: (f) => dolly([45, 8, 60], [10, 25, 0], pushK(f, 1250, 0.002), { fov: 32, roll: -0.03 }) },
  ],
  9: [
    // R2b: kamera lama 53 m dari ekor — sirip memenuhi frame, api kecil (mulai f1416) di luar frame.
    // Mundur ke ~110 m, ikuti ekor.
    { f: 1318, s: (f) => { const t = TAIL(f); return dolly([t[0] - 60, t[1] - 6, t[2] + 95], [t[0], t[1], t[2]], pushK(f, 1318, 0.0018), { fov: 40, roll: -0.03 }); } },
    { f: 1390, dur: 26, s: (f) => { const t = TAIL(f); return dolly([t[0] - 45, t[1] - 4, t[2] + 80], [t[0], t[1] + 1, t[2]], pushK(f, 1390, 0.002, 0.006, 30), { fov: 38, roll: 0.03 }); } },
  ],
  10: [
    // R2b: kamera lama di bawah kapal, menengadah — perut gelap memenuhi frame, api di tepi kanan.
    // Pindah ke samping-belakang sejajar kapal, ekor + api di tengah frame.
    { f: 1465, s: (f) => { const t = TAIL(f); return dolly([t[0] - 55, t[1] - 2, t[2] + 75], [t[0], t[1] + 2, t[2]], pushK(f, 1465, 0.0018), { fov: 40 }); } },
    { f: 1530, dur: 30, s: (f) => { const t = TAIL(f); return dolly([t[0] - 45, t[1], t[2] + 62], [t[0], t[1] + 2, t[2]], pushK(f, 1530, 0.002), { fov: 38, roll: -0.03 }); } },
  ],
  11: [
    { f: 1603, s: (f) => dolly([110, 30, 90], [62, 18, 0], pushK(f, 1603, 0.0015), { fov: 36 }) },
    { f: 1690, dur: 30, s: (f) => dolly([90, 22, 70], [62, 12, 0], pushK(f, 1690, 0.0018), { fov: 34, roll: 0.03 }) },
  ],
  12: [
    // R2c: kamera lama 40 m dari bangkai 110 m — bangkai memenuhi frame, tak ada konteks.
    // Mundur ke ~160 m: seluruh bangkai + tiang + petugas + asap terbaca.
    { f: 1760, s: (f) => dolly([150, 22, 130], [50, 3, 0], pushK(f, 1760, 0.0022), { fov: 38 }) },
    { f: 1840, dur: 26, s: (f) => dolly([120, 15, 100], [45, 3, 0], pushK(f, 1840, 0.002, 0.005, 28), { fov: 36, roll: -0.03 }) },
  ],
  13: [
    { f: 1912, s: (f) => dolly([28, 2.2, 38], [28, 1.6, 20], pushK(f, 1912, 0.0022), { fov: 34 }) },
    { f: 2000, dur: 30, s: (f) => dolly([34, 2.5, 34], [28, 1.5, 20], pushK(f, 2000, 0.0018), { fov: 32, roll: 0.03 }) },
  ],
  14: [
    { f: 2080, s: (f) => dolly([28, 2.0, 30], [28, 1.6, 20], pushK(f, 2080, 0.0022), { fov: 30 }) },
  ],
  15: [
    { f: 2236, s: (f) => dolly([140, 25, 110], [40, 5, 0], pushK(f, 2236, 0.0022), { fov: 36 }) },
    { f: 2330, dur: 30, s: (f) => dolly([120, 18, 90], [30, 4, 0], pushK(f, 2330, 0.002, 0.005, 28), { fov: 34, roll: 0.03 }) },
  ],
  16: [
    { f: 2420, s: (f) => dolly([170, 40, 150], [20, 10, -20], pushK(f, 2420, 0.0015), { fov: 38 }) },
    { f: 2510, dur: 50, s: (f) => dolly([150, 32, 130], [0, 15, 0], pushK(f, 2510, 0.0012), { fov: 36, roll: -0.02 }) },
  ],
};

// impact kicks: kilat, api menyala, kapal mulai runtuh, badan menghantam tanah
const KICKS: [number, number][] = [[35.0, 0.6], [47.2, 0.8], [53.42, 0.9], [57.0, 0.5], [62.0, 0.4]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  // goyangan badai halus selama beat 4
  const q = stormU(t);
  if (q > 0) a += q * 0.12 * Math.sin(t * 27.0);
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
  { f: 161, cInf: 8 },
  { f: 323, cInf: 0 },                                                       // profil penuh
  { f: 513, cInf: 10, focus: () => { const z = ZP(600); return [z[0], z[1] - 11, z[2]]; } }, // gondola
  { f: 704, cInf: 10, focus: () => [LOUNGE[0], LOUNGE[1] + 2, LOUNGE[2]] }, // lounge
  { f: 880, cInf: 8, focus: () => { const t = TAIL(950); return [t[0], t[1] + 2, t[2]]; } }, // sirip ekor
  { f: 1030, cInf: 0 },                                                      // badai
  { f: 1180, cInf: 8, focus: () => [MAST[0], MAST[1] + 25, MAST[2]] },      // tiang tambat
  { f: 1318, cInf: 8, focus: () => [122, 26, 0] },                          // api di ekor
  { f: 1465, cInf: 6 },
  { f: 1603, cInf: 0 },                                                      // runtuh
  { f: 1760, cInf: 6, focus: () => [WRECK[0], WRECK[1] + 4, WRECK[2]] },    // bangkai
  { f: 1912, cInf: 12, focus: () => [MORRISON[0], MORRISON[1] + 1.5, MORRISON[2]] }, // Morrison
  { f: 2080, cInf: 12, focus: () => [MORRISON[0], MORRISON[1] + 1.5, MORRISON[2]] },
  { f: 2236, cInf: 10, focus: () => [WRECK[0], WRECK[1] + 4, WRECK[2]] },   // bangkai berasap
  { f: 2420, cInf: 0 },                                                      // penutup wide
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
