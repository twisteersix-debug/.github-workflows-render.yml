# Hindenburg 1937 — build log (3D-stickman, 16:9)

Film: **Hindenburg 1937** — LZ 129 Hindenburg terbakar di Lakehurst, 6 Mei 1937.
Basis: proyek Pompeii 79 M (disalin via rsync, lihat §0). Format **16:9**, VO Indonesia TTS Helio,
teks layar kuning #FFC93C overlay DOM di Film.tsx. Render via GitHub Actions (JANGAN render lokal).

## §0 Basis & setup
- rsync `~/workspace/pompeii-79/` → `~/workspace/hindenburg-1937/`, kecuali: node_modules, out/,
  audio/out/, voice/, github-artifact/, verify/, *.mp4, NOTES.md, SCRIPT.md, render-*-workflow.yml,
  audio/__pycache__/. SCRIPT.md + voice/voice.wav Hindenburg dipertahankan.
- `npm install` OK. `npx tsc --noEmit` exit 0 (setelah perbaikan sintaks story.ts: 8× `};},` → `}},`).
- `src/videos/pompeii-79/` → `src/videos/hindenburg-1937/`; `pompeii.ts` dihapus; Root.tsx →
  `./videos/hindenburg-1937/Film`; format.ts tetap "16:9".
- render.mjs di `scripts/` (generik, tanpa referensi Pompeii). `loadKit()` mengembalikan kit kosong
  (tidak ada direktori kit Kenney); nama vegetasi VEG tetap jalan via `prop()`.

## §1 Fakta terverifikasi (SCRIPT.md)
6 Mei 1937 Lakehurst NJ; LZ 129 Hindenburg 244 m; 97 orang (36 penumpang + 61 awak); berangkat
Frankfurt 3 Mei 1937; ruang makan, 25 kabin ganda, lounge + piano; hidrogen — AS menolak menjual
helium (Helium Control Act 1927); badai petir, kapal berputar menunggu; api 19:25 di ekor saat tali
tambat dilempar; hancur dalam ~32–37 detik (umumnya 34 detik); 36 tewas (13 penumpang, 22 awak,
1 petugas darat); 62 selamat; penyebab diduga kebocoran hidrogen tersulut listrik statis (tulis
"diduga", bukan pasti); reporter Herbert Morrison (WLS Chicago): "Oh, the humanity!"; akhir era
zeppelin penumpang. Sumber: https://en.wikipedia.org/wiki/Hindenburg_disaster,
https://www.smithsonianmag.com/smithsonian-institution/80th-anniversary-hindenburg-disaster-mysteries-remain-180963107/.

## §2 VO & words.json
- `voice/voice.wav`: TTS Helio, **86,60 detik**.
- STT: `scripts/stt.py` (faster-whisper medium, CPU int8 — CUDA gagal: driver insufficient),
  prompt awal "Hindenburg, Lakehurst, Herbert Morrison, zeppelin, hidrogen, helium".
  Mentah: 171 kata, kata terakhir berakhir 86,46 detik → `voice/words-raw.json`.
- Koreksi tangan (`scripts/fix_words.py`, konvensi Pompeii: angka dipecah ke kata yang diucapkan):
  "6"→"Enam"; "1937,"→"seribu sembilan ratus tiga puluh tujuh,"; "34"→"Tiga puluh empat"/"tiga puluh
  empat"; "244"→"dua ratus empat puluh empat"; "97"→"sembilan puluh tujuh"; "menyebrangi"→
  "menyeberangi"; "Didalamnya"→"Di dalamnya"; "berputar"+"-putar"→"berputar-putar"; "7"→"tujuh";
  "25,"→"dua puluh lima,"; "36"→"Tiga puluh enam"; "62"→"Enam puluh dua".
  Hasil: **192 kata, kata terakhir berakhir 86,46 detik** → `voice/words.json`.
- Kata kunci: "Enam" 0,00; "Namanya" 10,76; "hidrogen" 29,92 (juga 49,20); "Pukul" 39,06;
  "Lakehurst" 42,10; "api" 47,56 (juga 62,38); "Dalam" 53,42; "tiga" (B6 "34") 53,78;
  "Oh," 67,48; "Setelah" 74,54.

## §3 Beat & shot
TOTAL **2600 frame = 86,67 detik** @30 fps, 16 shot, 8 beat. D0 = 0 (tanah).
Fisika cerita: FIRE_T0 47,2 ("muncul api kecil"), COLLAPSE_T 53,42, WRECK_T 63,74,
LIGHTNING_T 35,0; fireU = smooth((t−47,2)/5,5) (R2c: /7 terlalu lambat, api tak terlihat);
collapseU = smooth((t−53,42)/9,5); smokeU = 1 − smooth((t−70)/16) setelah WRECK_T;
rainU = 1 selama 34,32–43,92; stormU serupa.

| Beat | Detik | Frame | Teks layar | Isi |
|---|---|---|---|---|
| B1 | 0,00–10,76 | 0–322 | HINDENBURG • 1937 | Enam Mei 1937, kapal raksasa mendekat |
| B2 | 10,76–23,46 | 323–703 | 244 METER • 97 ORANG | Namanya Hindenburg, 244 m, 97 orang |
| B3 | 23,46–34,32 | 704–1029 | HIDROGEN, BUKAN HELIUM | Lounge: hidrogen, bukan helium |
| B4 | 34,32–43,92 | 1030–1317 | LAKEHURST • 19:25 | Badai, berputar menunggu, tambat 19:25 |
| B5 | 43,92–53,42 | 1318–1602 | API DI EKOR KAPAL | Api kecil di ekor, lalu menyebar |
| B6 | 53,42–63,74 | 1603–1911 | 34 DETIK • 36 TEWAS | Kapal runtuh dalam 34 detik |
| B7 | 63,74–74,54 | 1912–2235 | OH, THE HUMANITY! | Morrison bersiaran di depan bangkai |
| B8 | 74,54–86,46 | 2236–2599 | AKHIR ERA ZEPPELIN | Bangkai berasap, akhir era zeppelin |

Shot (2 per beat): S1 0–161, S2 161–323, S3 323–513, S4 513–704, S5 704–880 (lounge interior),
S6 880–1030, S7 1030–1180 (badai), S8 1180–1318, S9 1318–1465 (golden, api kecil), S10 1465–1603,
S11 1603–1760, S12 1760–1912, S13 1912–2080 (Morrison), S14 2080–2236, S15 2236–2420, S16 2420–2600.
XFADE {5:10, 6:10, 15:12}; FLASH_AT 1050 (kilat); KICKS [[35,0; 0,6],[47,2; 0,8],[53,42; 0,9],
[57,0; 0,5],[62,0; 0,4]] + goyangan badai. TEXT_CUES dipin ke frame kata (lihat story.ts).

## §4 Set & tokoh
- `hindenburg.ts` (15.064 B): `buildZeppelin()` — LatheGeometry lambung (profil tetes air, sumbu +x =
  hidung; tekstur hullHD: perak #c9ced6, garis panel + cincin, pita merah dekat ekor, hidung lebih
  gelap), kerucut hidung, 4 sirip salib (gelap #4a4f58 + ujung merah, quad DoubleSide), gondola di
  bawah lambung dengan strip jendela emissive (MeshBasicMaterial (1,6; 1,2; 0,6), bloom >1,0),
  2 mobil mesin + baling-baling berputar; `buildWreck()` — lambung pipih hangus (sphere 55×3,5×8,5),
  6 rusuk torus, sirip bengkok, gondola remuk, 26 kotak puing, 4 bola bara emissive (2,2; 0,8; 0,15)
  di (62,0,0); `buildField()` — lingkaran tanah r=90, jalan di z=70, tiang tambat (4 kaki meruncing,
  cincin di 8/16/23, platform, kabin, windsock, 3 tali), hangar (R2: dipindah ke (190,0,-190) +
  direndahkan — dinding 16 m, atap radius 20, puncak y 36; atap lama y 42 memenuhi frame shot 4),
  truk radio WLS (bodi, kabin, 4 roda, antena 8 m), lounge interior di (0,0,200) (lantai papan,
  dinding, karpet, 2 jendela bercahaya, meja makan + taplak putih + 4 kursi, piano tegak + tuts
  putih, lampu gantung), baris pohon (tree_cone z≈−210, tree_oak x≈±270) via `prop()` + culling
  garis pandang.
- Skala film: kapal 120 m (asli 244 m — dikecilkan agar muat frame bersama tiang & hangar, tetap
  raksasa dibanding manusia 1,8 m). **Tanpa swastika / simbol politik** di lambung/sirip (perak polos
  + pita/ujung merah).
- `world.ts` (16.054 B): sky shader + cakram/halo matahari + lampu hemi/matahari + 12 awan (palet
  day/golden/**storm** {lit:"#8a8f9a", mid:"#6a6f7a", shade:"#4a4f5a"} — dipilih saat crowd shot
  "storm"), lapangan rumput −450..450, `buildField()` + `sightLines()`, grup zeppelin (rotasi YXZ,
  baling-baling `rotation.x = t*25`), grup bangkai (terlihat t ≥ WRECK_T; zeppelin disembunyikan
  t ≥ WRECK_T), PointLight oranye di api ekor (intensitas fu·1200, jarak 220, decay 1,5),
  `fireFx(t)` (4 klaster api di x lokal −61/−30/0/+30, ambang 0,02/0,35/0,6/0,85, membesar
  dengan fireU; 4 kartu asap naik dari lambung) + `wreckSmokeFx(t)` (5 kartu, memudar via smokeU)
  digabung ke loop staging Fx. Tanpa air, tanpa Vesuvius, tanpa galeri, tanpa panel runtuh.
- `cast.ts` (21.137 B): mesin Pool/Actor/Fx/person/blob/light disalin verbatim dari Pompeii (generik);
  outfit 1930-an (SPECTATOR jas/fedora "brim" atau rambut+gaun, GROUND_CREW navy + "cap", PASSENGER,
  KID_1930, MORRISON_O tweed + fedora, ENGINEER, FIREFIGHTER); scene: `fieldCrowd` (14 penonton
  x −25..45, z 12..38; mood tenang/badai/api; tiap ke-5 bersorak saat tenang), `groundCrew` (6 awak
  di kaki tiang; shot 2, 6, 8 tenang; mood badai/api), `loungeScene` (4 duduk di meja mode "sit" +
  pianis berdiri di piano + tamu di jendela), `morrisonScene` (Morrison di (28,0,20) lengan "hold",
  ekspresi netral→kaget 67,48→gugup 69,66→tegas 72,0; kartu `fxMic` di (28,45; 1,5; 20,35); insinyur
  + reporter kedua di belakang), `fleeCrowd` (10 pelari dari x −20..88 ke +x 2,5–3,7 m/detik setelah
  53,42), `wreckScene` (4 penonton + 2 pemadam lengan "up"), `weatherFx` hujan (36 kartu `fxRain`
  saat rainU>0; R2b: kartu 1,2×6 m di y 16..40 + garis kanvas ditebalkan 14 px alpha 0,8 — versi lama
  0,18×1,8 m tak terlihat di jarak 100 m); gambar efek `fxFlame` (300×400, halo oranye→inti kuning
  putih; R2c: lantai alpha 0,35 agar api kecil terbaca), `fxSmoke` (300×300), `fxRain`, `fxMic`.
- `Film.tsx` (7.968 B): rantai post Pompeii (InkPass → lens blur pre+main → bloom + tone map NEUTRAL
  + grade, MSAA 4, HDR half-float); import surgeZ + overlay abu dihapus; overlay DOM badai
  `rgba(38,44,58)` opacity 0,22 selama f 1030–1318 (shot 7–8); flash di FLASH_AT 1050 (4 frame
  [1; 0,75; 0,45; 0,2]).
- Keputusan desain: preset cahaya hanya "day"/"golden" yang terbukti (menambah preset "storm" butuh
  menyentuh lights.ts, LOOK, grade.ts, story.ts, world.ts); mood badai disampaikan lewat palet awan
  badai + Fx hujan + kilat + overlay DOM. Tanpa teks layar kecuali 8 TEXT_CUES.
- `zepPose(t)`: keyframe pendekatan x [(0,300),(12,220),(24,130),(34,32; 90),(39,75),(43,92; 62)],
  y D0 + [(0,70),(20,48),(34,32; 34),(43,92; 26)] − 16·collapseU, z [(0,−180),(12,−120),(24,−50),
  (34,32; 40),(39,18),(43,92; 0)], yaw π + goyangan 0,12·sin yang mereda setelah 39 detik,
  pitch −0,17·cu + tonjolan ekor jatuh, roll 0,05·cu + goyangan.
- Kamera: S3/S4/S6/S7/S9/S10 mengikuti kapal via ZP(f)/TAIL(f); TAIL memakai rotasi-Y
  (z = p.z + 58·sin(yaw)). DOF per shot (fokus: gondola, lounge, ekor, tiang, api ekor, bangkai,
  Morrison).

## §5 Stills (maks 6 frame per proses — pelajaran Pompeii: proses dibunuh RAM di ~417 detik)
Perintah: `BROWSER_EXECUTABLE=.../chrome-headless-shell node scripts/stills.mjs out/rN/v_ <frame,...> 0.5`

### Ronde 1 — f80, 400, 600, 780, 950, 1100 (254 detik, 6/6 ter-render)
- S1 f80: GAGAL (ringan) — kapal terlalu kecil di langit, lapangan kosong mendominasi.
- S3 f400: **LOLOS** — profil penuh kapal: hidung, pita merah, sirip merah, gondola + mobil mesin.
- S4 f600: **GAGAL** — kamera tepat di bawah lambung: perut kapal 2/3 frame, gondola kecil.
- S5 f780: **GAGAL** — kamera 13 m dari ruangan: ruangan kecil, lapangan hijau 1/4 frame, tokoh tak terbaca.
- S6 f950: **GAGAL** — kamera 32 m dari ekor: sirip raksasa memenuhi frame, abstrak.
- S7 f1100: **LOLOS** (catatan) — profil kapal bagus, awan badai abu-abu; hujan TAK terlihat
  (kartu 0,18×1,8 m = sub-pixel).

### Ronde 2 — f80, 600, 780 (terputus restart runtime; 3/6 selesai)
Perbaikan: S1 mengikuti kapal (ZP), S4 mundur (+60 z), S5 maju ke 11 m fov 32, S6 mundur (+52 z),
hujan diperbesar 0,6×5 m.
- S1 f80: **LOLOS** — kapal kini menonjol di langit, hidung + pita merah + sirip terbaca.
- S4 f600: **GAGAL** — gondola kini terbaca, tapi atap hangar (y 42, hanya 6 m di bawah kapal)
  memenuhi 2/3 bawah frame.
- S5 f780: **LOLOS** — ruangan memenuhi frame; 4 penumpang bermuka + fedora di meja, tamu di
  jendela, pianis di piano, lampu gantung menyala; jendela putih terang.

### Ronde 2b — f600, 950, 1100, 1250, 1400, 1550 (286 detik, 6/6)
Perbaikan: hangar dipindah (190,0,-190) + direndahkan (puncak y 36); S6 mundur ke ~60 m.
- S4 f600: **LOLOS** — atap hangar hilang; gondola emas + jendela menyala terbaca, hangar kecil
  di kejauhan. Perut kapal masih dominan di atas (wajar untuk close-up gondola).
- S6 f950: **GAGAL** — masih terlalu dekat: sirip memenuhi frame.
- S7 f1100: **LOLOS** (catatan) — hujan masih tak terlihat (garis kanvas 5 px = ~3 cm di dunia).
- S8 f1250: **LOLOS** — tiang tambat + hidung kapal di puncaknya, pita merah, teks LAKEHURST • 19:25.
- S9 f1400: **GAGAL** — kamera 53 m dari ekor, sirip memenuhi frame; api belum menyala
  (FIRE_T0 47,2 = f1416, frame ini f1400).
- S10 f1550: **GAGAL** — kamera di bawah kapal menengadah: perut gelap memenuhi frame; api hanya
  kilau oranye di tepi kanan bawah (di luar frame).

### Ronde 2c — f950, 1100, 1450, 1550, 1700, 1850 (263 detik, 6/6)
Perbaikan: S6 mundur ke ~100 m fov 40; S9/S10 mengikuti ekor (TAIL) dari ~110/93 m; hujan: kartu
1,2×6 m di y 16..40 + garis kanvas 14 px alpha 0,8.
- S6 f950: **LOLOS** — ekor + sirip terbaca dengan langit & lapangan di sekelilingnya.
- S7 f1100: **LOLOS** — hujan kini TERLIHAT (garis putih tipis menyeberangi lambung & lapangan).
- S9 f1450: **GAGAL** — api kecil tak terlihat: fireU baru ~0,07 (alpha fxFlame = u) + klaster ekor
  di x −58 tertutup sirip samping.
- S10 f1550: **LOLOS** — api oranye/kuning TERLIHAT di ekor di balik sirip, asap di atas; lambung
  biru gelap (sisi bayangan, dramatis).
- S11 f1700: **LOLOS** — kapal miring runtuh, tanah oranye (cahaya api), tiang di kiri,
  teks 34 DETIK • 36 TEWAS.
- S12 f1850: **GAGAL** — kamera 40 m dari bangkai 110 m: bangkai memenuhi frame tanpa konteks;
  tokoh kecil di bawah terbaca.

### Ronde 3 — f1450, 1850, 2000, 2150, 2300, 2500 (290 detik, 6/6)
Perbaikan: fireU /5,5 (bukan /7); fxFlame lantai alpha 0,35; klaster ekor −61 (di luar ujung sirip);
S12 mundur ke ~160 m.
- S9 f1450: **GAGAL** — api kecil tetap tak terlihat: di ujung ekor yang meruncing, latarnya langit
  oranye (kontras nol); kartu api 9×13 m terlalu kecil.
- S12 f1850: **LOLOS** — bangkai panjang tergeletak di tanah + tiang + truk + asap + lingkaran tanah
  oranye, teks 34 DETIK • 36 TEWAS.
- S13 f2000: **LOLOS** — 3 tokoh (Morrison tengah + insinyur + reporter) berdiri di depan bangkai
  yang menjulang; komposisi dramatis, tokoh kecil tapi terbaca.
- S14 f2150: **LOLOS** — close-up Morrison: fedora, jas tweed, wajah cemas, mikrofon radio di
  bahu; bangkai biru gelap menjulang di belakang; teks OH, THE HUMANITY!
- S15 f2300: **LOLOS** — wide bangkai fajar: rusuk melengkung terbaca, asap kuning, tiang + truk +
  tokoh kecil, teks AKHIR ERA ZEPPELIN.
- S16 f2500: **LOLOS** — wide penutup: bangkai + tiang + lapangan + pepohonan + langit, teks sama.

### Ronde 4 — f240, 1050, 1460, 2000 (187 detik, 4/4)
Perbaikan: klaster ekor −52 (menempel lambung gelap) + kartu api diperbesar (12+12fu × 16+16fu).
- S2 f240: **GAGAL** — kerumunan tetap tak terlihat: kamera (10,2,5;52) menengadah, kerumunan di
  belakang kamera / di luar frame.
- Kilat f1050: **LOLOS** — frame putih penuh = flash kilat (opacity 1,0, 1 frame) sesuai desain.
- S9 f1460: **LOLOS** — api oranye/kuning TERLIHAT di ekor di balik sirip (akhir shot 9,
  fu≈0,18), langit golden + matahari, teks API DI EKOR KAPAL.
- S13 f2000: **LOLOS** (konfirmasi) — Morrison + 2 tokoh di depan bangkai, terbaca.

### Ronde 5 — f240, 300 (107 detik, 2/2)
Perbaikan S2: kamera rendah di belakang kerumunan (10,2,5;52), fov 36.
- S2 f240/f300: **GAGAL** — kerumunan tetap tak terlihat: tilt ke atas 13° + fov 36 memotong
  kerumunan di tepi bawah frame; yang terlihat hanya jalan tanah + hangar + truk.

### Ronde 6 — f240, 300 (109 detik, 2/2)
Perbaikan S2: fov 44 + titik lihat lebih rendah.
- S2 f240: **GAGAL** — kerumunan ternyata 56° di kiri arah lihat (azimut kerumunan ≈ −108° vs
  arah lihat −52°): di luar frame horizontal. Yang terlihat: kapal + hangar + truk radio.

### Ronde 7 — f240 (69 detik, 1/1)
Perbaikan S2: kamera dipindah ke (−48,3,65) agar kamera–kerumunan–kapal segaris (azimut ≈ −35°).
- S2 f240: **LOLOS** — kerumunan TERLIHAT (tokoh-tokoh kecil tersebar di lapangan tanah di depan),
  tiang tambat + windsock di kiri, hangar di tengah, truk radio di kanan, kapal di langit,
  teks HINDENBURG • 1937. Tokoh kecil + sedikit blur DOF (fokus di kapal) — wajar untuk wide.

**Rekap stills: 16/16 shot LOLOS** (S1 r2, S2 r7, S3 r1, S4 r2b, S5 r2, S6 r2c, S7 r2c, S8 r2b,
S9 r4, S10 r2c, S11 r2c, S12 r3, S13 r4, S14 r3, S15 r3, S16 r3; kilat f1050 LOLOS r4).
Total frame stills: 6+3+6+6+6+4+2+2+1 = 36 frame.

## §6 Audio — `audio/film_audio.py` (ditulis ulang dari Pompeii)
Tema orisinal D minor 96 bpm (kuartal 0,625 detik): kuningan + pluck + vibes/musicbox (piano lounge).
Bagian per beat: hook 0–10,76 (tema bar 1–3 + drone mesin + angin), latar 10,76–23,46 (tema hangat +
pizzicato + murmur), lounge 23,46–34,32 (vibes + clink 25,9/28,3), badai 34,32–43,92 (pizzicato
gelisah + guntur 35,0 + angin/hujan), api 43,92–53,42 (whoosh tali 44,3 + crackle dari 47,2 +
gasp 48,0), runtuh 53,42–63,74 (boom 53,42 + timber_tear + crash 61,5 + turun kromatik + snare roll
57–60 + teriakan 54,5 + langkah lari 55–62), Morrison 63,74–74,54 (musicbox muram + statik radio
64,2/66,0/67,2/69,0/71,0/73,0 + gasp 67,9; musik merunduk saat "Oh, the humanity!" 67,2–69,2),
penutup 74,54–86,67 (reprise tema + kadens akhir 85,3 + angin + burung).
Mix (standar Pompeii): VO tanpa ubah gain, musik ~Lv−8 + ducking −3 dB saat bicara, SFX ~Lv−14,
limiter −1,2 dBTP. Whoosh di semua potongan shot.
- Hasil render (run ke-2, limiter −1,5 dBTP): **VO −19,96 LUFS, musik −30,74 LUFS,
  SFX −33,96 LUFS, mix −19,85 LUFS, true peak −1,45 dBTP, durasi 86,667 detik** (48 kHz stereo).
  Run ke-1 limiter −1,2 dBTP menghasilkan −1,21 dBTP (margin 0,01 dB terlalu tipis) → ceiling
  diturunkan ke −1,5 dBTP, angka lain tidak berubah.
- Verifikasi stem (ffprobe + RMS): mix.wav, stem_voice.wav, stem_music.wav, stem_sfx.wav —
  semua 48 kHz stereo 86,667 detik; RMS (skala int16) mix 4708, VO 4497, musik 1154, SFX 818;
  RMS minimum per segmen 8,67 detik: mix 3881, VO 3459, musik 431, SFX 126 — **tidak ada segmen
  yang sunyi**; semua stem berisi audio nyata.
- Target tercapai semua: VO ~−20 ✓, musik ~−31 ✓, SFX ~−34 ✓, mix ~−20 ✓, true peak < −1,2 ✓,
  durasi mix ≈ durasi VO (86,667 vs 86,60) ✓.
- `audio/out/cues.md` berisi daftar cue suara per detik.
- Catatan: `audio/out/mix.wav` (24.960.044 B) dan `voice/voice.wav` (4.156.844 B) TIDAK di-push
  (seperti Pompeii: preview GitHub tanpa audio; mux lokal setelah artifact diunduh).

## §7 File siap push (pola Pompeii: 33 file teks, tanpa node_modules/out/audio-out/voice.wav/*.mp4)
Total: **559.846 byte** (33 file — dihitung setelah NOTES.md final; angka ini ditulis dengan
panjang digit yang sama agar total tidak bergeser).

```
hindenburg-1937/NOTES.md
hindenburg-1937/SCRIPT.md
hindenburg-1937/package.json
hindenburg-1937/package-lock.json
hindenburg-1937/remotion.config.ts
hindenburg-1937/tsconfig.json
hindenburg-1937/audio/dsp.py
hindenburg-1937/audio/film_audio.py
hindenburg-1937/audio/instruments.py
hindenburg-1937/audio/sfx_gen.py
hindenburg-1937/scripts/qa.py
hindenburg-1937/scripts/render.mjs
hindenburg-1937/scripts/stills.mjs
hindenburg-1937/scripts/stt.py
hindenburg-1937/src/Root.tsx
hindenburg-1937/src/index.ts
hindenburg-1937/src/videos/hindenburg-1937/Film.tsx
hindenburg-1937/src/videos/hindenburg-1937/build.ts
hindenburg-1937/src/videos/hindenburg-1937/cardshade.ts
hindenburg-1937/src/videos/hindenburg-1937/cast.ts
hindenburg-1937/src/videos/hindenburg-1937/format.ts
hindenburg-1937/src/videos/hindenburg-1937/grade.ts
hindenburg-1937/src/videos/hindenburg-1937/hindenburg.ts
hindenburg-1937/src/videos/hindenburg-1937/ink.ts
hindenburg-1937/src/videos/hindenburg-1937/lensblur.ts
hindenburg-1937/src/videos/hindenburg-1937/lights.ts
hindenburg-1937/src/videos/hindenburg-1937/paint.ts
hindenburg-1937/src/videos/hindenburg-1937/shade.ts
hindenburg-1937/src/videos/hindenburg-1937/story.ts
hindenburg-1937/src/videos/hindenburg-1937/toon.ts
hindenburg-1937/src/videos/hindenburg-1937/world.ts
hindenburg-1937/voice/words.json
hindenburg-1937/voice/words-raw.json
```
Tidak di-push (seperti Pompeii): `scripts/fix_words.py` (skrip koreksi kata, hanya dokumentasi lokal),
`audio/__pycache__/`, `out/` (stills), `audio/out/` (mix + stem), `voice/voice.wav`, `*.mp4`.

## §8 Yang belum beres / untuk parent agent
- **Belum di-push ke GitHub** (tugas parent agent): 33 file di §7 + workflow
  `.github/workflows/render-hindenburg.yml` (dibuat via browser, seperti Pompeii).
- **Belum di-render** (GitHub Actions, ~3,5 jam, seperti Pompeii run #1: 3 jam 31 menit).
  JANGAN render lokal (Vasa: 0 frame, hang SwiftShader).
- Preview GitHub akan TANPA audio (seperti Pompeii); mux lokal dengan `audio/out/mix.wav`
  setelah artifact diunduh + verifikasi SHA-256.
- Catatan visual (diterima apa adanya, bukan blocker): lambung kapal di shot golden (S9–S12)
  tampak biru gelap dari sisi bayangan — dramatis dan terbaca; hujan di S7 tipis tapi terbaca;
  kerumunan di S2 kecil + sedikit blur DOF (fokus di kapal) — wajar untuk wide.
- Ronde 2 stills terputus di tengah (restart runtime, 3/6 frame selesai); frame yang hilang
  di-render ulang di ronde 2b — tidak ada yang terlewat: 16/16 shot terverifikasi LOLOS.
