// Pompeii 79 M: kota Romawi di kaki Vesuvius — jalan batu dengan rumah beratap genteng,
// forum (lapangan pasar) dengan kuil dan kios, Gunung Vesuvius di utara, Teluk Napoli di
// selatan dengan vila Misenum dan dermaga, serta area reruntuhan (galian 1748) di timur.
// Rumah yang menghalangi garis pandang kamera mana pun dibuang (sight lines dari world.ts).
import * as THREE from "three";
import { Batch, V, lam, quad, tri, boxGeo, house, prop, Kit, Ray, setSight, roofMat } from "./build";
import { rng, ctex, stoneHD, cobbleHD, grassHD } from "./paint";
import { D0, VESUVIUS, RUINS } from "./story";

const inForumGap = (x: number) => x > -50 && x < 20;
const cylBetween = (a: THREE.Vector3, c: THREE.Vector3, rad: number) => {
  const g = new THREE.CylinderGeometry(rad, rad, a.distanceTo(c), 8);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1)));
};

export const buildPompeii = (root: THREE.Object3D, kit: Kit, rays: Ray[] = []) => {
  const b = new Batch(), r = rng(79);
  setSight(rays);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  const cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
  const stone = lam("wallHD", () => ({ map: stoneHD("wallHD", ["#c9bcaa", "#bfb19f", "#d1c5b4", "#b8aa97"], "#958776") }));
  const plaza = lam("plaza", () => ({ map: stoneHD("plazaHD", ["#d9d2c4", "#cfc8b8", "#e2dccf", "#c8c0ae"], "#a89f8e") }));

  // ---- jalan batu utama (x -130..130, z -20..-8) + lapangan forum ----
  b.add(quad(V(-130, D0 + 0.02, -20), V(130, D0 + 0.02, -20), V(130, D0 + 0.02, -8), V(-130, D0 + 0.02, -8), 65, 3), cobble);
  b.add(quad(V(-48, D0 + 0.02, -32), V(18, D0 + 0.02, -32), V(18, D0 + 0.02, -8), V(-48, D0 + 0.02, -8), 16, 6), plaza);
  // jalan samping ke reruntuhan (timur) dan ke Misenum (barat daya)
  b.add(quad(V(130, D0 + 0.02, -24), V(210, D0 + 0.02, -24), V(210, D0 + 0.02, -12), V(130, D0 + 0.02, -12), 20, 3), cobble);
  b.add(quad(V(-130, D0 + 0.02, -18), V(-180, D0 + 0.02, -6), V(-186, D0 + 0.02, 26), V(-136, D0 + 0.02, 14), 12, 8), cobble);

  // ---- deretan rumah beratap genteng di kedua sisi jalan (forum dibiarkan kosong) ----
  for (const [zc, yaw] of [[-27, 0], [-1, Math.PI]] as const) {
    let x = -118 + r() * 3;
    while (x < 118) {
      const w = pick([7, 8, 9, 10]), h = pick([6.5, 7.8, 9.2]), cx = x + w / 2;
      // sisakan tempat untuk rumah yang atapnya runtuh (x -70, deret utara, ukuran diketahui)
      const reserved = zc === -27 && cx > -76 && cx < -64;
      if (!reserved && !inForumGap(cx) && r() < 0.9) house(b, cx, zc, yaw, w, 8, h, Math.floor(r() * 8));
      x += w + (r() < 0.2 ? 2.5 : 0.2);
    }
  }
  // rumah yang atapnya runtuh di beat 5 dipindah ke akhir fungsi (setelah setSight([])) — lihat bawah.
  // beberapa rumah di sekitar forum (sisi barat/timur) dan dekat reruntuhan
  for (const [x, z, yaw] of [[-58, -20, Math.PI / 2], [26, -20, -Math.PI / 2], [130, -34, 0], [140, -6, Math.PI]] as const)
    house(b, x, z, yaw, 9, 8, 8.4, Math.floor(r() * 8));

  // ---- kuil di tepi utara forum: podium, 6 kolom, pedimen ----
  const templeX = -15, templeZ = -40;
  b.add(boxGeo(V(templeX - 9, D0, templeZ - 6), V(templeX + 9, D0 + 1.2, templeZ + 6)), stone);
  const colM = lam("templeCol", () => ({ map: stoneHD("templeCol", ["#efe3c8", "#e6d9bd", "#f2e9d2", "#ddd0b2"], "#b0a284") }));
  for (let k = 0; k < 6; k++) {
    const cx = templeX - 7.5 + k * 3;
    b.add(new THREE.CylinderGeometry(0.55, 0.65, 7.5, 12).translate(0, 3.75, 0), colM, new THREE.Matrix4().makeTranslation(cx, D0 + 1.2, templeZ + 4.5));
  }
  b.add(boxGeo(V(templeX - 9, D0 + 8.7, templeZ + 3.4), V(templeX + 9, D0 + 9.9, templeZ + 5.6)), stone);
  b.add(tri(V(templeX - 9, D0 + 9.9, templeZ + 5.6), V(templeX + 9, D0 + 9.9, templeZ + 5.6), V(templeX, D0 + 13.2, templeZ + 5.6)), stone);
  b.add(boxGeo(V(templeX - 8, D0 + 1.2, templeZ - 5), V(templeX + 8, D0 + 8.7, templeZ + 3.4)), lam("templeWall", () => ({ color: "#e4cfa2" })));

  // ---- kios pasar: meja + tiang + atap kain ----
  const awnR = lam("awnR", () => ({ color: "#c0353a", side: THREE.DoubleSide }));
  const awnW = lam("awnW", () => ({ color: "#f2ece0", side: THREE.DoubleSide }));
  const wood = lam("stallWood", () => ({ color: "#7a4a2c" }));
  for (const [sx, sz, yaw] of [[-34, -20, 0.2], [-24, -12, -0.15], [2, -18, 0.1], [8, -11, 0]] as const) {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(sx, D0, sz);
    b.add(boxGeo(V(-1.6, 0, -0.8), V(1.6, 0.9, 0.8)), wood, m);
    for (const [px, pz] of [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]] as const)
      b.add(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6).translate(0, 1.1, 0), wood, m.clone().multiply(new THREE.Matrix4().makeTranslation(px, 0, pz)));
    b.add(quad(V(-1.9, 2.2, -1.1), V(1.9, 2.2, -1.1), V(1.9, 2.6, 1.1), V(-1.9, 2.6, 1.1), 2, 1), (Math.abs(sx) % 2 < 1 ? awnR : awnW), m);
    // dagangan: buah-buahan di atas meja (bola kecil warna-warni)
    const fruit = lam("fruit", () => ({ color: pick(["#d23b3b", "#e8a83a", "#5d7a3a", "#8c3b4a"]) }));
    for (let k = 0; k < 5; k++)
      b.add(new THREE.SphereGeometry(0.16, 8, 6), fruit, m.clone().multiply(new THREE.Matrix4().makeTranslation(-1.1 + k * 0.55, 1.0, (k % 2 ? 0.3 : -0.3))));
  }
  // air mancur kecil di tengah forum
  b.add(new THREE.CylinderGeometry(1.6, 1.8, 0.9, 16).translate(0, 0.45, 0), stone, new THREE.Matrix4().makeTranslation(-15, D0, -14));
  b.add(new THREE.CylinderGeometry(1.3, 1.3, 0.12, 16).translate(0, 0.9, 0), lam("fountWater", () => ({ color: "#2f7fb5" })), new THREE.Matrix4().makeTranslation(-15, D0, -14));

  // ---- Gunung Vesuvius: kerucut besar di utara (kolom abu animasi ada di world.ts) ----
  // Material polos (tanpa tekstur batu): tekstur stoneHD yang diregang di kerucut 300 m
  // terlihat seperti garis-garis anak tangga. Warna hangat gelap agar tidak memutih di matahari.
  const rock = lam("vesRock", () => ({ color: "#7d6c59" }));
  const cone = new THREE.ConeGeometry(150, 105, 48);
  b.add(cone, rock, new THREE.Matrix4().makeTranslation(VESUVIUS.x, D0 + 52, VESUVIUS.z));
  // kerucut kawah yang lebih gelap di puncak
  const crater = new THREE.ConeGeometry(42, 20, 24);
  b.add(crater, lam("vesCrater", () => ({ color: "#54483c" })), new THREE.Matrix4().makeTranslation(VESUVIUS.x, D0 + 100, VESUVIUS.z));
  // pepohonan di lereng bawah gunung
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, y = 8 + r() * 18, rr = 150 * (1 - y / 105) * (0.92 + r() * 0.08);
    prop(b, kit, pick(["tree_oak", "tree_default", "tree_cone"]), VESUVIUS.x + Math.cos(a) * rr, D0 + y - 1, VESUVIUS.z + Math.sin(a) * rr, 7 + r() * 5, r() * 6);
  }

  // ---- vila Misenum: teras + dinding + kolom di tepi teluk ----
  b.add(boxGeo(V(-186, D0, 26), V(-154, D0 + 0.5, 52)), plaza);
  b.add(boxGeo(V(-186, D0, 48), V(-154, D0 + 9, 52)), lam("villaWall", () => ({ color: "#e4cfa2" })));
  for (let k = 0; k < 4; k++)
    b.add(new THREE.CylinderGeometry(0.5, 0.6, 8, 12).translate(0, 4, 0), colM, new THREE.Matrix4().makeTranslation(-182 + k * 10, D0 + 0.5, 46));
  b.add(boxGeo(V(-186, D0 + 8.5, 45.5), V(-154, D0 + 9.8, 47.5)), stone);
  b.add(quad(V(-186, D0 + 9.8, 45), V(-154, D0 + 9.8, 45), V(-154, D0 + 13, 51), V(-186, D0 + 13, 51), 8, 2), roofMat("#b8644f"));
  // meja tulis Plinius + gulungan di teras
  b.add(boxGeo(V(-172, D0 + 0.5, 36), V(-168, D0 + 1.3, 38.5)), wood);
  b.add(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8).rotateZ(Math.PI / 2), lam("scroll", () => ({ color: "#f3ecd8" })), new THREE.Matrix4().makeTranslation(-170, D0 + 1.45, 37.2));

  // ---- dermaga kayu kecil ke teluk (Plinius Tua) ----
  for (let k = 0; k < 10; k++)
    b.add(boxGeo(V(-124 + k * 1.1, D0 - 0.1, 27), V(-123 + k * 1.1, D0 + 0.15, 31)), wood);
  for (const [px, pz] of [[-123, 27.5], [-123, 30.5], [-113, 27.5], [-113, 30.5]] as const)
    b.add(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 8).translate(0, 1.3, 0), wood, new THREE.Matrix4().makeTranslation(px, -0.4, pz));

  // ---- reruntuhan (galian 1748): dinding patah, kolom berdiri + rebah, drum kolom ----
  // Batu reruntuhan HANGAT + jenuh: greige pucat berubah ungu di bayangan emas (lihat tampilan.md).
  const ruinStone = lam("ruinStone", () => ({ map: stoneHD("ruinStone", ["#c9a86a", "#b89858", "#d4b47e", "#a8894e"], "#8a6f4a") }));
  const RX = RUINS.x, RZ = RUINS.z;
  for (const [x0, z0, x1, z1, h] of [
    [RX - 14, RZ - 10, RX - 6, RZ - 8.5, 2.6], [RX - 6, RZ - 10, RX - 4.5, RZ - 2, 1.4], [RX + 2, RZ - 8, RX + 12, RZ - 6.5, 3.2],
    [RX + 12, RZ - 8, RX + 13.5, RZ + 2, 1.8], [RX - 12, RZ + 2, RX + 2, RZ + 3.5, 2.2], [RX + 6, RZ + 0, RX + 7.5, RZ + 6, 1.1],
  ] as const)
    b.add(boxGeo(V(x0, D0, z0), V(x1, D0 + h, z1)), ruinStone);
  for (const [cx, cz, h] of [[RX - 10, RZ - 4, 5.2], [RX - 2, RZ - 5, 4.4], [RX + 8, RZ - 2, 5.8], [RX + 4, RZ + 4, 3.6]] as const)
    b.add(new THREE.CylinderGeometry(0.55, 0.65, h, 12).translate(0, h / 2, 0), colM, new THREE.Matrix4().makeTranslation(cx, D0, cz));
  for (const [cx, cz, yaw] of [[RX - 6, RZ + 1, 0.4], [RX + 10, RZ + 3, 1.2], [RX - 1, RZ - 8, 2.2]] as const) {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, D0 + 0.6, cz);
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 12).rotateZ(Math.PI / 2), colM, m);
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 12).rotateZ(Math.PI / 2), colM, m.clone().multiply(new THREE.Matrix4().makeTranslation(2.4, 0.15, 0.3)));
  }
  // semak liar di reruntuhan
  for (let i = 0; i < 12; i++)
    prop(b, kit, pick(["plant_bush", "plant_bushLarge"]), RX - 16 + r() * 32, D0, RZ - 12 + r() * 20, 1.2 + r() * 1.2, r() * 6);

  // ---- pepohonan di sekitar kota + bukit jauh ----
  const trees = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round"];
  for (let i = 0; i < 40; i++) { const x = -260 + r() * 560, z = -120 - r() * 80; prop(b, kit, pick(trees), x, D0, z, 8 + r() * 5, r() * 6); }
  for (let i = 0; i < 24; i++) { const x = -260 + r() * 560, z = 60 + r() * 60; prop(b, kit, pick(trees), x, D0, z, 8 + r() * 5, r() * 6); }
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("rockA", () => ({ color: "#a89a86" }))];
  ([[-260, -380, 120, 26, 60, 0], [260, -360, 140, 30, 70, 1], [-380, -100, 160, 40, 100, 0], [420, -120, 180, 46, 110, 1],
    [-420, 120, 200, 50, 120, 0], [380, 160, 220, 54, 130, 1], [430, -300, 160, 34, 80, 0]] as const).forEach(([x, z, sx, sy, sz, m]) =>
    b.add(hill, hm[m], new THREE.Matrix4().compose(V(x, D0 - 2, z), new THREE.Quaternion(), V(sx, sy, sz))));
  b.build(root);
  setSight([]);
};

// Rumah yang atapnya runtuh (beat 5, shot 9) — ukuran tetap (w 9, d 8, h 7.8) agar panel di world.ts sejajar.
// PENTING: dibangun SETELAH setSight([]) di akhir buildPompeii. Rumah ini SUBJEK shot 5/9: sinar
// pandang kamera berakhir DI DALAM kotak rumah, sehingga inTheWay() di build.ts mencabutnya
// kalau sinar masih aktif (inilah penyebab rumah hilang di stills r1 & r2). Dipindah ke x -70
// (ujung barat jalan) agar kuil forum tidak menutupi dari kamera shot 9.
export const buildCollapseHouse = (root: THREE.Object3D) => {
  const b = new Batch();
  setSight([]);
  house(b, -70, -27, 0, 9, 8, 7.8, 1);
  b.build(root);
  setSight([]);
};

// panel atap yang runtuh (mesh terpisah di world.ts, ditempel di atas atap rumah COLLAPSE_HOUSE)
export const COLLAPSE_PANEL = { x: -70, z: -27, w: 9, d: 8 };
