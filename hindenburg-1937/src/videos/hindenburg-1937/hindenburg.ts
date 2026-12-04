// Set Lakehurst 1937: zeppelin LZ 129 (tokoh utama), tiang tambat, hangar, lapangan,
// ruang lounge interior, truk radio, dan bangkai setelah kebakaran.
// Skala dunia film: kapal 120 m (asli 244 m — dikecilkan agar muat frame bersama tiang & hangar,
// tetap raksasa dibanding manusia 1,8 m dan hangar 26 m).
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam, Kit, Ray, prop, setSight } from "./build";
import { ctex, planksHD, grassHD, stoneHD, rng } from "./paint";
import { D0, MAST_H, ZEPPELIN_LEN, ZEPPELIN_R, HANGAR, LOUNGE, TRUCK } from "./story";

// ---------------- tekstur ----------------
const hullTex = () => ctex("hullHD", 1024, 512, (g) => {
  g.fillStyle = "#c9ced6"; g.fillRect(0, 0, 1024, 512);
  // panel memanjang (garis vertikal tekstur = sepanjang lambung)
  for (let i = 0; i < 24; i++) { g.fillStyle = "rgba(90,100,115,0.35)"; g.fillRect(i * 1024 / 24, 0, 2, 512); }
  // cincin rangka (garis horizontal tekstur)
  for (let j = 1; j < 10; j++) { g.fillStyle = "rgba(90,100,115,0.28)"; g.fillRect(0, j * 512 / 10, 1024, 2); }
  // pita merah dekat ekor (v 0.06-0.10 = ujung ekor) + hidung lebih gelap
  g.fillStyle = "#a83a32"; g.fillRect(0, 30, 1024, 22);
  g.fillStyle = "rgba(70,78,90,0.55)"; g.fillRect(0, 470, 1024, 42);
  // bayangan halus di bawah
  const gr = g.createLinearGradient(0, 300, 0, 512);
  gr.addColorStop(0, "rgba(60,70,85,0)"); gr.addColorStop(1, "rgba(60,70,85,0.25)");
  g.fillStyle = gr; g.fillRect(0, 300, 1024, 212);
});
const hangarTex = () => ctex("hangarHD", 512, 512, (g) => {
  g.fillStyle = "#9aa0a8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? "rgba(60,68,80,0.25)" : "rgba(200,205,212,0.25)"; g.fillRect(i * 16, 0, 8, 512); }
  g.fillStyle = "rgba(60,68,80,0.35)"; g.fillRect(0, 0, 512, 10); g.fillRect(0, 502, 512, 10);
});
const steel = () => lam("steelDark", () => ({ color: "#3a3f47" }));
const steelLight = () => lam("steelLight", () => ({ color: "#7a828e" }));

// ---------------- zeppelin ----------------
/** lambung lathe: sumbu +x = hidung, -x = ekor; profil tetes air (runcing di kedua ujung) */
const hullGeo = () => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28, s = -ZEPPELIN_LEN / 2 + ZEPPELIN_LEN * u;
    const r = Math.max(0.01, ZEPPELIN_R * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.65));
    pts.push(new THREE.Vector2(r, s));
  }
  const g = new THREE.LatheGeometry(pts, 28);
  g.rotateZ(-Math.PI / 2); // sumbu lathe +y -> +x (hidung di +x)
  return g;
};

/** satu sirip ekor: pelat datar (DoubleSide) di bidang x-y lokal, menunjuk +y; diputar mengelilingi sumbu x */
const finGeo = (tip: boolean) => {
  const g = new THREE.BufferGeometry();
  // segi empat: pangkal di lambung (y 4) melebar ke ujung (y 15), tali 16 -> 8 m
  const pts = tip
    ? [V(-56, 10, 0), V(-48, 11, 0), V(-46, 15, 0), V(-54, 15, 0)]
    : [V(-58, 3, 0), V(-46, 4, 0), V(-48, 11, 0), V(-56, 10, 0)];
  g.setAttribute("position", new THREE.Float32BufferAttribute([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  return g;
};

export type Zeppelin = { group: THREE.Group; props: THREE.Mesh[] };
export const buildZeppelin = (): Zeppelin => {
  const g = new THREE.Group();
  const hullMat = lam("hullHD", () => ({ map: hullTex() }));
  const hull = new THREE.Mesh(hullGeo(), hullMat);
  hull.castShadow = true; hull.receiveShadow = true;
  g.add(hull);
  // kerucut hidung + ujung tambat
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6, 16).rotateZ(-Math.PI / 2), steel());
  nose.position.set(ZEPPELIN_LEN / 2 + 2, 0, 0); nose.castShadow = true;
  g.add(nose);
  // sirip ekor: 4 arah (atas, bawah, kiri, kanan), ujung merah
  const finMat = lam("finDark", () => ({ color: "#4a4f58", side: THREE.DoubleSide }));
  const finTip = lam("finRed", () => ({ color: "#a83a32", side: THREE.DoubleSide }));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, holder = new THREE.Group();
    holder.rotation.x = a;
    const f1 = new THREE.Mesh(finGeo(false), finMat), f2 = new THREE.Mesh(finGeo(true), finTip);
    f1.castShadow = true; f2.castShadow = true;
    holder.add(f1, f2);
    g.add(holder);
  }
  // gondola utama di bawah lambung (tengah): badan + strip jendela menyala + jendela depan
  const gondola = new THREE.Mesh(boxGeo(V(-7, -13.5, -2), V(7, -10, 2), 2), lam("gondola", () => ({ color: "#8a7a5c" })));
  gondola.castShadow = true;
  g.add(gondola);
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.6) });
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 0.1), winMat);
    strip.position.set(0, -11.6, s * 2.05);
    g.add(strip);
  }
  const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 3), winMat);
  winFront.position.set(7.05, -11.6, 0);
  g.add(winFront);
  // gondola mesin (2x) + baling-baling
  const props: THREE.Mesh[] = [];
  for (const sx of [-26, 26]) {
    const car = new THREE.Mesh(boxGeo(V(sx - 2.5, -12.5, -1.4), V(sx + 2.5, -10, 1.4), 2), lam("engineCar", () => ({ color: "#6a6258" })));
    car.castShadow = true;
    g.add(car);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 5.5, 0.5), steel());
    prop.position.set(sx + (sx < 0 ? -2.8 : 2.8), -11.2, 0);
    prop.castShadow = true;
    g.add(prop);
    props.push(prop);
  }
  return { group: g, props };
};

// ---------------- bangkai ----------------
export const buildWreck = (): THREE.Group => {
  const g = new THREE.Group();
  const r = rng(1937);
  const charMat = lam("charred", () => ({ color: "#241f1c" }));
  const charMat2 = lam("charred2", () => ({ color: "#33291f" }));
  // lambung gepeng menghitam
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), charMat);
  hull.scale.set(55, 3.5, 8.5); hull.position.set(0, 3.2, 0);
  hull.castShadow = true; hull.receiveShadow = true;
  g.add(hull);
  // rangka melengkung yang tersisa
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.28, 6, 12, Math.PI), charMat2);
    rib.position.set(-40 + i * 16, 3.4, 0); rib.rotation.y = Math.PI / 2;
    rib.castShadow = true;
    g.add(rib);
  }
  // sirip bengkok + gondola remuk
  const fin = new THREE.Mesh(finGeo(false), charMat2);
  fin.position.set(-48, 4, 0); fin.rotation.set(0.4, 0, 1.1); fin.scale.setScalar(0.9);
  g.add(fin);
  const gon = new THREE.Mesh(boxGeo(V(-6, 0.5, -1.8), V(6, 2.5, 1.8), 2), charMat);
  gon.position.set(8, 0, 4); gon.rotation.set(0.1, 0.7, 0.15);
  g.add(gon);
  // puing berserakan
  for (let i = 0; i < 26; i++) {
    const s = 0.4 + r() * 1.6;
    const d = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.4, s), r() < 0.5 ? charMat : charMat2);
    d.position.set(-55 + r() * 110, 0.2, -14 + r() * 28);
    d.rotation.y = r() * 6.28;
    d.castShadow = true;
    g.add(d);
  }
  // bara yang masih menyala (emissive -> bloom)
  const emberMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.8, 0.15) });
  for (const [x, z] of [[-30, 2], [5, -3], [28, 4], [-8, 5]] as const) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), emberMat);
    e.position.set(x, 5.2, z);
    g.add(e);
  }
  g.position.set(62, D0, 0);
  return g;
};

// ---------------- lapangan Lakehurst ----------------
export const buildField = (root: THREE.Object3D, kit: Kit, rays: Ray[] = []) => {
  const b = new Batch(), r = rng(1937);
  setSight(rays);
  // lingkaran pendaratan (tanah) + jalan
  const dirt = lam("dirtField", () => ({ color: "#a98a68" }));
  const circle = new THREE.Mesh(new THREE.CircleGeometry(90, 48).rotateX(-Math.PI / 2), dirt);
  circle.position.set(0, 0.02, 0); circle.receiveShadow = true;
  root.add(circle);
  const road = lam("roadGrey", () => ({ color: "#8a8a86" }));
  const roadM = new THREE.Mesh(new THREE.PlaneGeometry(620, 8).rotateX(-Math.PI / 2), road);
  roadM.position.set(0, 0.03, 70); roadM.receiveShadow = true;
  root.add(roadM);

  // ---- tiang tambat: 4 kaki meruncing + gelang + platform + kabin + windsock ----
  const legM = steel(), ringM = steelLight();
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, MAST_H + 1, 8), legM);
    leg.position.set(sx * 2.1, (MAST_H + 1) / 2, sz * 2.1);
    leg.rotation.z = -sx * 0.09; leg.rotation.x = sz * 0.09;
    leg.castShadow = true;
    root.add(leg);
  }
  for (const h of [8, 16, 23]) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(5.4 - h * 0.08, 0.3, 5.4 - h * 0.08), ringM);
    ring.position.set(0, h, 0); ring.castShadow = true;
    root.add(ring);
  }
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.5, 16), ringM);
  plat.position.set(0, MAST_H + 0.2, 0); plat.castShadow = true;
  root.add(plat);
  const cabin = new THREE.Mesh(boxGeo(V(-1.2, MAST_H + 0.5, -1.2), V(1.2, MAST_H + 2.6, 1.2), 1), lam("mastCabin", () => ({ color: "#7a6a52" })));
  cabin.castShadow = true;
  root.add(cabin);
  const sockPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), legM);
  sockPole.position.set(0, MAST_H + 4, 0);
  root.add(sockPole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 10).rotateZ(Math.PI / 2), lam("sock", () => ({ color: "#d8642a" })));
  sock.position.set(1.0, MAST_H + 5.2, 0);
  root.add(sock);
  // tali tambat dari kepala tiang ke tanah (2x) + ke hidung kapal (pendek)
  const ropeM = lam("rope", () => ({ color: "#c9b896" }));
  const rope = (a: THREE.Vector3, c: THREE.Vector3) => {
    const d = c.clone().sub(a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6), ropeM);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    root.add(m);
  };
  rope(V(0, MAST_H, 0), V(-14, 0, 8));
  rope(V(0, MAST_H, 0), V(-14, 0, -8));
  rope(V(0, MAST_H, 0), V(2.5, MAST_H, 0));

  // ---- hangar besar (R2: direndahkan — dinding 16 m, atap radius 20, puncak y 36) ----
  const [hx, hz] = [HANGAR[0], HANGAR[2]];
  const hangarM = lam("hangarHD", () => ({ map: hangarTex() }));
  b.add(boxGeo(V(hx - 35, D0, hz - 20), V(hx + 35, D0 + 16, hz + 20), 8), hangarM);
  const roofGeo = new THREE.CylinderGeometry(20, 20, 70, 20, 1, true, 0, Math.PI);
  roofGeo.rotateZ(Math.PI / 2); // sumbu sepanjang x
  const roofM = lam("hangarRoof", () => ({ color: "#7d838c", side: THREE.DoubleSide }));
  b.add(roofGeo, roofM, new THREE.Matrix4().makeTranslation(hx, D0 + 16, hz));
  // pintu hangar (sisi +z, menghadap lapangan)
  const doorM = lam("hangarDoor", () => ({ color: "#5a6068" }));
  b.add(quad(V(hx - 28, D0, hz + 20.1), V(hx + 28, D0, hz + 20.1), V(hx + 28, D0 + 14, hz + 20.1), V(hx - 28, D0 + 14, hz + 20.1)), doorM);
  for (let i = -3; i <= 3; i++) b.add(boxGeo(V(hx + i * 8 - 0.2, D0, hz + 20.2), V(hx + i * 8 + 0.2, D0 + 14, hz + 20.3), 1), ringM);

  // ---- truk radio WLS ----
  const [tx, tz] = [TRUCK[0], TRUCK[2]];
  const truckM = lam("truck", () => ({ color: "#3f5a3a" }));
  b.add(boxGeo(V(tx - 2.5, 0.8, tz - 1.2), V(tx + 2.5, 3.4, tz + 1.2), 2), truckM);
  b.add(boxGeo(V(tx + 2.5, 0.8, tz - 1.1), V(tx + 4.2, 2.6, tz + 1.1), 2), lam("truckCab", () => ({ color: "#2f4a2a" })));
  const wheelM = lam("wheel", () => ({ color: "#1a1a1a" }));
  for (const [wx, wz] of [[tx - 1.8, tz - 1.3], [tx - 1.8, tz + 1.3], [tx + 3.2, tz - 1.3], [tx + 3.2, tz + 1.3]] as const)
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 12).rotateX(Math.PI / 2), wheelM, new THREE.Matrix4().makeTranslation(wx, 0.55, wz));
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 8, 6), legM);
  ant.position.set(tx - 1, 7.2, tz); ant.castShadow = true;
  root.add(ant);

  // ---- ruang lounge interior (set terpisah, buka ke arah +z) ----
  const [lx, lz] = [LOUNGE[0], LOUNGE[2]];
  const floorM = lam("loungeFloor", () => ({ map: planksHD() }));
  b.add(boxGeo(V(lx - 8, -0.05, lz - 5), V(lx + 8, 0.12, lz + 5), 4), floorM);
  const wallM = lam("loungeWall", () => ({ color: "#c9a86a" }));
  b.add(boxGeo(V(lx - 8, 0, lz - 5.2), V(lx + 8, 5, lz - 4.9), 2), wallM); // dinding belakang
  b.add(boxGeo(V(lx - 8.2, 0, lz - 5), V(lx - 7.9, 5, lz + 5), 2), wallM); // dinding kiri
  b.add(boxGeo(V(lx + 7.9, 0, lz - 5), V(lx + 8.2, 5, lz + 5), 2), wallM); // dinding kanan
  const rugM = lam("rug", () => ({ color: "#8c2f2f" }));
  b.add(quad(V(lx - 4, 0.14, lz - 2.5), V(lx + 4, 0.14, lz - 2.5), V(lx + 4, 0.14, lz + 2.5), V(lx - 4, 0.14, lz + 2.5)), rugM);
  // jendela belakang (cahaya senja hangat)
  const winGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.0, 0.55) });
  for (const wx of [lx - 5, lx + 5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), winGlow);
    w.position.set(wx, 2.6, lz - 4.85);
    root.add(w);
  }
  // meja makan + taplak + kursi
  const tableM = lam("tableWood", () => ({ color: "#6a4a2c" }));
  b.add(boxGeo(V(lx - 2.2, 0.85, lz - 1.6), V(lx + 2.2, 1.0, lz + 0.4), 1), tableM);
  b.add(boxGeo(V(lx - 2.4, 0.6, lz - 1.8), V(lx + 2.4, 0.88, lz + 0.6), 1), lam("cloth", () => ({ color: "#f2ece0" })));
  for (const [px, pz] of [[-2, -1.4], [2, -1.4], [-2, 0.2], [2, 0.2]] as const)
    b.add(boxGeo(V(lx + px - 0.08, 0, lz + pz - 0.08), V(lx + px + 0.08, 0.85, lz + pz + 0.08), 1), tableM);
  const chairM = lam("chair", () => ({ color: "#7a3a2a" }));
  for (const [cx, cz, yaw] of [[lx - 3.4, lz - 0.6, Math.PI / 2], [lx + 3.4, lz - 0.6, -Math.PI / 2], [lx - 1, lz + 1.6, 0], [lx + 1, lz + 1.6, 0]] as const) {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, 0, cz);
    b.add(boxGeo(V(-0.3, 0.45, -0.3), V(0.3, 0.55, 0.3), 1), chairM, m);
    b.add(boxGeo(V(-0.3, 0.55, -0.3), V(0.3, 1.35, -0.22), 1), chairM, m);
  }
  // piano tegak di dinding belakang kanan + tuts
  const pianoM = lam("piano", () => ({ color: "#1e1a18" }));
  b.add(boxGeo(V(lx + 3.6, 0, lz - 4.8), V(lx + 6.6, 2.6, lz - 3.6), 1), pianoM);
  b.add(boxGeo(V(lx + 3.8, 1.15, lz - 3.55), V(lx + 6.4, 1.28, lz - 3.45), 1), lam("keys", () => ({ color: "#f2efe6" })));
  // lampu gantung hangat di atas meja
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.6) }));
  lampGlow.position.set(lx, 3.6, lz - 0.6);
  root.add(lampGlow);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), legM);
  cord.position.set(lx, 4.4, lz - 0.6);
  root.add(cord);

  // ---- pepohonan di tepi lapangan (jauh dari kamera) ----
  for (let x = -300; x <= 300; x += 42) prop(b, kit, "tree_cone", x + r() * 8, D0, -210 - r() * 20, 16 + r() * 8, r() * 6);
  for (const sx of [-1, 1]) for (let z = -180; z <= 160; z += 46) prop(b, kit, "tree_oak", sx * (270 + r() * 20), D0, z, 12 + r() * 6, r() * 6);

  b.build(root);
  setSight([]);
};
