# Pompeii 79 M — film 3d-stickman ke-2 (setelah Vasa 1628)

Tujuan: film 95 detik, 16:9, VO Indonesia + teks layar kata kunci (permintaan eksplisit Gogon).
Format: 16:9 (format.ts "16:9", seperti Vasa). TOTAL 2859 frame = 95,3 dtk (VO 95,28 dtk).
Status naskah: DISETUJUI Gogon 2026-11-30 15:30 WIB ("Lanjut, bangun filmnya").
Versi panjang 8–10 menit DITUNDA atas pilihan Gogon ("selesain yang 95 detik dulu").

## Bahan
- SCRIPT.md: 8 beat, ~210 kata naskah, fakta terverifikasi (Wikipedia, pompeii.museum, HISTORY.com).
- VO: voice/voice.wav — 95,28 dtk, 24 kHz mono, TTS Helio, Indonesia.
- words.json: 191 kata (stt.py faster-whisper medium CPU, ~10 menit). DIKOREKSI dengan tangan
  terhadap SCRIPT.md (asli di voice/words-raw.json, 182 kata): angka dinormalisasi Whisper dipecah
  ke kata yang diucapkan (79 -> tujuh puluh sembilan, 1700 -> seribu tujuh ratus,
  1748. -> seribu tujuh ratus empat puluh delapan), ejaan salah dengar diperbaiki
  (raksaksa -> raksasa, berterbangan -> beterbangan, berracun -> beracun), token terpecah
  digabung (anak-anak, berjam-jam, Atap-atap, Satu-satunya). Transkrip akhir cocok dengan naskah.

## Beat (dari words.json, frame = detik x 30)
| Beat | Detik | Frame | Isi | Teks layar (pin ke kata pertama frasa) |
|---|---|---|---|---|
| 1 | 0,0–7,3 | 0–219 | Hook: kota hilang dalam dua hari | POMPEII • 79 M (f 0) |
| 2 | 7,56–19,64 | 227–589 | Latar: pasar di kaki Vesuvius | KOTA PELABUHAN DI KAKI VESUVIUS (f 227) |
| 3 | 19,76–31,26 | 593–938 | Gempa besar 17 tahun sebelumnya | GEMPA BESAR • 17 TAHUN SEBELUMNYA (f 736) |
| 4 | 31,7–46,78 | 951–1403 | Letusan, kolom abu 33 km | AWAN 33 KM • SEPERTI POHON PINUS (f 1075) |
| 5 | 47,08–60,36 | 1412–1811 | Hujan batu apung, atap runtuh | HUJAN BATU • ATAP RUNTUH (f 1435) |
| 6 | 60,92–72,22 | 1828–2167 | Awan panas (BUKAN lava) | BUKAN LAVA • AWAN PANAS (f 1928) |
| 7 | 72,22–84,04 | 2167–2521 | Plinius Muda + Plinius Tua | PLINIUS MUDA • SAKSI 17 TAHUN (f 2257) |
| 8 | 84,54–95,2 | 2536–2856 | Ditemukan lagi 1748 | DITEMUKAN LAGI • 1748 (f 2644) |

## Proyek
- Basis: salinan ~/workspace/vasa-1628/ (rsync, tanpa node_modules, out/, audio/out, __pycache__,
  voice/, github-artifact, verify, *.mp4, render-vasa-workflow.yml, NOTES.md).
  Adaptasi Vasa yang terbukti jalan ikut tersalin: swangle + browserExecutable Chrome Headless
  Shell manual di scripts/stills.mjs + scripts/render.mjs + remotion.config.ts.
- npm install: OK (exit 0). npx tsc --noEmit: exit 0.
- File baru: src/videos/pompeii-79/story.ts (16 shot, TEXT_CUES, fisika letusan),
  pompeii.ts (set: jalan batu, rumah genteng, forum+kuil, Vesuvius, vila Misenum, dermaga,
  reruntuhan), cast.ts (tokoh Romawi + efek hujan batu/abu/awan panas), world.ts (kolom abu
  animasi, pijar kawah, panel atap runtuh, kapal Romawi).
- File dihapus: harbour.ts, ship.ts (diganti pompeii.ts). Root.tsx -> ./videos/pompeii-79/Film.
- Film.tsx: overlay teks layar kuning #FFC93C (font 58px, outline hitam), fade 6 frame,
  tampil hanya pada rentang TEXT_CUES.
- audio/film_audio.py: ditulis ulang untuk Pompeii (tema orisinal A minor, SFX gempa/letusan/
  hujan batu/awan panas/ombak; VO asli dipakai, bukan -23 LUFS fallback).

## Keputusan / penyimpangan dari skill
- Teks layar: skill default melarang teks; Gogon eksplisit minta "teks timbul di videonya juga".
  Implementasi: overlay DOM di Film.tsx (bukan kartu 3D), pin ke word times.
- Langit saat letusan: TIDAK dibuat preset cahaya "ash" baru (butuh ubah 6 file: lights, grade,
  world, cast, story). Shot letusan tetap "day"; suasana gelap dibawa kolom abu + awan panas
  + kartu asap. Dicatat sebagai batasan, bisa ditambah nanti kalau stills terlihat terlalu cerah.
- Panel atap runtuh: rumah di x -20 dibuat berukuran tetap (w 9, d 8, h 7,8) agar panel di
  world.ts sejajar dengan lereng atapnya; deret rumah acak menyisakan tempat itu.
- Kapal Plinius Tua: galley sederhana prosedural (lambung + tiang + layar), bukan kapal detail
  seperti Vasa — hanya terlihat dari jauh di shot 14.

## Stills r1 — 8 frame, 4 GAGAL, 4 lolos
- Frame dicek visual (bukan sekadar ada): 40, 300, 680, 1050, 1500, 1900, 2260, 2600 (960x540).
- LOLOS: 300 (pasar, teks OK), 680 (kuil + air mancur, warga terbaca).
- GAGAL r1:
  1. f40 hook: kamera terlalu jauh — kota sekecil semut, lapangan hijau kosong mendominasi.
  2. f1050 kolom abu: kerucut pucat berlapis seperti ziggurat (tekstur stoneHD diregang 300 m);
     kolom abu putih tipis seperti menara air, kanopi piringan datar; pijar kawah hampir tak terlihat.
  3. f1500 atap runtuh: kuil menutupi rumah runtuh sepenuhnya (satu garis pandang); panel tidak terlihat.
  4. f1900 awan panas: 3 kartu 110x55 menutupi frame seperti dinding abu-abu, tepi persegi terlihat.
  5. f2260 Plinius: Plinius di belakang kamera (tak terlihat); bukit (100,-280) menutupi Vesuvius;
     hanya pelayan + meja + bukit hijau di frame.
  6. f2600 reruntuhan: batu greige pucat berubah UNGU di bayangan emas; kamera terlalu dekat
     (dinding menutupi frame, arkeolog tertutup dinding/kolom).
- PERBAIKAN r2 (sudah diterapkan, tsc exit 0):
  * Kerucut Vesuvius: material polos hangat "#7d6c59" tanpa tekstur + kerucut kawah gelap.
  * Kolom abu: gelap (#3a352f / #453f38), batang lebih lebar (26/14), kanopi 5 bola besar bentuk pinus,
    pijar kawah radius 10 & lebih terang.
  * Rumah runtuh pindah x -20 -> -70 (ujung barat jalan); COLLAPSE_HOUSE, COLLAPSE_PANEL, gap
    deret rumah, kamera shot 5 kunci 2 & shot 9 ikut pindah.
  * Surge: 5 kartu 60x30, y D0+9; gambar fxSurge memudar ke tepi (halo alfa rendah).
  * Shot 13: kamera dari barat daya (-198,59) memandang Plinius + teluk; kunci 2 ke arah kolom abu.
    Bukit (100,-280) dipindah ke (430,-300) agar tidak menutupi Vesuvius dari Misenum/kota.
  * Shot 15: kamera ditarik mundur (RUINS+34, D0+8, +30); arkeolog ke tanah terbuka
    (168,-20) (174,-23) (170,-14); batu reruntuhan lebih hangat/jenuh.
  * Shot 1: kamera hook didekatkan (48,13,32) -> (36,9,18).
- Stills r2 (40, 680, 1050, 1500, 1900, 2260, 2600) BERJALAN — hasil menyusul.
## Stills r2 — 7 frame: 3 LOLOS, 4 GAGAL
- LOLOS: 1050 (kerucut halus, kolom abu gelap bentuk pinus — letusan terbaca), 1900 (awan panas
  jadi bank awan rendah, kota & pohon terlihat di bawah; catatan minor: batang kolom agak pucat
  di kabut), 2600 (reruntuhan hangat oranye, tidak ungu lagi; arkeolog terlihat).
- GAGAL r2:
  1. f40 hook: kota masih kosong — hampir semua rumah di tengah dicabut inTheWay (7 sinar/kamera
     x 16 shot). Hanya kuil + kios + warga kecil yang terlihat; lapangan hijau mendominasi.
  2. f680 gempa: rumah runtuh TIDAK ADA (dicabut inTheWay — sinar shot 9 berakhir di dalam kotaknya);
     warga 5 m dari kamera jadi blur raksasa di sudut kiri bawah.
  3. f1500 atap runtuh: rumah TIDAK ADA, hanya panel atap merah melayang di langit + bayangannya.
  4. f2260 Plinius: dinding vila menutupi 2/3 frame (kamera -198,59 memandang menembus bangunan);
     Plinius tidak terlihat, hanya teluk + teras.
- AKAR MASALAH (r2): `house()` di build.ts memanggil `inTheWay()` tanpa coreOnly — sinar pandang
  yang berakhir DI DALAM kotak rumah (rumah = subjek shot) tetap mencabutnya. Mekanisme ini
  benar untuk rumah penghalang, salah untuk rumah subjek.
- PERBAIKAN r3 (sudah diterapkan, tsc exit 0):
  * `buildCollapseHouse()` baru di pompeii.ts: rumah runtuh dibangun SETELAH setSight([]) lewat
    Batch terpisah, dipanggil dari world.ts sesudah buildPompeii — tidak bisa dicabut inTheWay.
  * `house()` di build.ts: inTheWay(..., coreOnly=true) — hanya sinar TENGAH yang mencabut rumah;
    rumah di tepi frame tetap dibangun (membingkai shot, tidak menutupi subjek). Catatan: file
    build.ts ber-CRLF — edit teks biasa gagal, perbaikan dilakukan via Python.
  * Shot 5 kunci 2: kamera mundur ke (-62, D0+4, 2) — warga terdekat ~15 m, tidak blur raksasa.
  * Shot 13: kunci 1 dari (-200, D0+3, 62) di atas air (garis pandang menyamping sudut vila);
    kunci 2 dari teras (-178, D0+2.2, 44) memandang (-116, D0+15, -35) — Plinius + kolom abu.
- Stills r3 (40, 680, 1500, 2260) BERJALAN — hasil menyusul.
## Stills r3 — 4 frame: 3 LOLOS, 1 GAGAL
- LOLOS: 40 (rumah kembali — kota terbaca sebagai kota: rumah oranye, cerobong, jendela biru,
  Vesuvius di latar), 680 (rumah runtuh ADA di tengah frame, dikelilingi rumah tetangga; warga
  tidak lagi blur raksasa), 1500 (rumah runtuh ADA, atap utuh sebelum runtuh di f1530; panel
  kini menempel di atap, tidak melayang).
- GAGAL r3: 2260 Plinius — dinding vila menutupi 2/3 frame. Penyebab: f2260 adalah AWAL transisi
  (kunci 2 dur 30) sehingga kamera masih di posisi kunci 1 (-200,62); garis pandangnya menembus
  sudut bangunan vila (x -186..-154, z 48..52). Bukan salah kunci 2.
- PERBAIKAN r4: kunci 1 shot 13 pindah ke timur teras di atas air (-155, D0+2.5, 44),
  memandang Plinius dengan vila di belakangnya. Kunci 2 tetap dari teras ke kolom abu.
- Stills r4 (180, 500, 850, 1260, 1700, 2080, 2167, 2290, 2440, 2790) BERJALAN — ronde cakupan
  akhir: shot 2, 4, 6, 8, 10, 12, 14, 16 yang belum pernah dicek + shot 13 (kunci 1 & 2).
## Stills r4 — 6 dari 10 frame selesai, proses TERBUNUH (SIGTERM, ~417 dtk, RAM bebas 169 MB)
- 6 frame terverifikasi visual: 180, 500, 850, 1260, 1700, 2080. 4 frame belum sempat dirender
  (2167, 2290, 2440, 2790) — dilanjutkan di r5b. Pelajaran: jalankan stills maksimal 6 frame
  per proses di mesin ini.
- LOLOS: 500 (pedagang + kios melon, kuil di latar), 850 (air mancur + warga, komposisi bagus),
  1700 (warga lari menyusuri jalan, kuil + rumah membingkai, batu apung terlihat di langit).
- LOLOS minor: 180 (makan siang — warga berdiri di jalan, tidak ada meja/makanan sebagai properti;
  VO yang membawa info "makan siang"; kuil kanan blur berat oleh DOF).
- GAGAL r4:
  1. f1260 (shot 8 kunci 2, "warga menengadah"): kios (8,-11) tepat di antara kamera (10,-6)
     dan subjek — kios menutupi hampir seluruh frame, hanya 1 warga kecil di tepi kanan.
  2. f2080 (shot 12, awan menelan kota): awan panas TIDAK TERLIHAT. Pada t=69,3 dtk front awan
     sudah di z=93 (di belakang kamera) dan surgeFx berhenti menggambar kartu saat sz>60 —
     kota tampak normal lagi setelah awan lewat. Beat "menelan" tidak terbaca.
- PERBAIKAN r5 (sudah diterapkan, tsc menyusul):
  * Shot 8 kunci 2: kamera pindah ke (-14, D0+1.5, -4) memandang (-6, D0+1.6, -20) — garis
    pandang bersih dari kios; fokus DOF ikut pindah ke (-6, D0+1.6, -20).
  * Kabut abu (Film.tsx, overlay DOM seperti teks layar): selama shot 12 (f 2000-2167),
    opacity = clamp01((surgeZ+60)/80)*0.55 — layar berkabut abu-abu saat awan melewati kota.
    Misenum (shot 13) tetap jernih.
- Stills r5a (1260, 2080) BERJALAN; r5b (2167, 2290, 2440, 2790) menyusul.
## Stills r5a — 2 frame: 2 LOLOS
- 1260 (shot 8 kunci 2): kios tidak lagi menutupi — kuil + kerucut + warga terlihat. Catatan:
  hanya 1 warga kecil di tengah frame, tatapan menengadahnya tidak terbaca jelas; kolom abu
  tidak masuk frame (ditunjukkan di kunci 1 shot yang sama, f1150). DITERIMA apa adanya —
  VO + teks + kunci 1 membawa beat ini; tidak ada ronde perbaikan lagi untuk shot ini.
- 2080 (shot 12): kabut abu BEKERJA — seluruh frame berkabut abu-abu kecokelatan, kuil &
  kerucut samar di balik kabut, teks kuning tetap terang. Beat "awan menelan kota" terbaca.
- Stills r5b (2167, 2290, 2440, 2790) BERJALAN — verifikasi terakhir: shot 13 (kunci 1 & 2),
  shot 14 (kapal), shot 16 (penutup).
## Stills r5b — 4 frame: 2 LOLOS, 2 GAGAL (keduanya shot 13, Plinius tidak terlihat)
- LOLOS: 2440 (ternyata kunci 1 shot 14 — Plinius Tua + pelaut di dermaga kayu, teluk biru,
  bukit di latar; kapal (kunci 2) belum terverifikasi — perlu still f2480), 2790 (penutup emas:
  reruntuhan + rumah oranye + Vesuvius tenang; kolom abu sudah padam sesuai eruptionU
  yang turun ke 0 pada 84,5-88 dtk — jamur abu di atas kerucut hanyalah puncak gunung).
- GAGAL r5b:
  1. f2167 (shot 13 kunci 1): Plinius TIDAK TERLIHAT — pelayan (di timur Plinius) tepat satu
     garis pandang dari kamera (-155,44) sehingga menutupi Plinius sepenuhnya; kolom vila
     3 m dari kamera blur jadi hantu transparan di kiri frame; teras kosong mendominasi.
  2. f2290 (shot 13 kunci 2): Plinius TIDAK TERLIHAT — kamera menengadah ke kolom (look y
     D0+15) sehingga Plinius jatuh 14° di bawah pusat pandang, di bawah tepi frame. Kolomnya
     sendiri memutih oleh kabut (jarak ~400 m, mendekati fog far 420).
- PERBAIKAN r6: kunci 1 pindah ke utara teras (-170, D0+2.5, 22) — Plinius di tengah, pelayan
  terpisah 11° di kanan, vila di latar (kolom 24 m, tidak hantu). Kunci 2 dari teras barat
  (-182, D0+1.8, 40) memandang (-103, D0+10, -21) dengan fov 40 — Plinius di tepi kanan +
  kolom di tepi kiri, keduanya masuk frame (pemisahan sudut 47°, lebar frame 66°).
- Stills r6 (2167, 2290, 2480) BERJALAN — 2480 = kunci 2 shot 14 (kapal berlayar, setelah
  transisi 30 frame dari kunci 1).
## Stills r6 — 3 frame: 1 LOLOS, 2 GAGAL (lagi-lagi Plinius)
- LOLOS: 2480 (kapal Romawi BERLAYAR — lambung + tiang + layar putih garis merah di teluk biru,
  kota di latar; teks beat 7 masih "PLINIUS MUDA" selama shot 14 — teks itu milik beat, bukan
  shot, diterima).
- GAGAL r6:
  1. f2167: Plinius hanya kepalanya yang terlihat di atas meja — dia BERDIRI DI DALAM meja
     tulis (meja x -172..-168, z 36..38.5; Plinius di (-170,37)). Pelayan terlihat di ujung
     meja, kolom vila di kiri sudah tidak hantu (di tepi frame, blur wajar).
  2. f2290: Plinius tidak terlihat sama sekali (kepala kecil di tepi kanan, kemungkinan
     tertutup meja dari sudut ini). Kolom + kota terbaca baik.
- AKAR MASALAH: posisi Plinius di plinyScene (MISENUM[2]+3 = z 37) tepat di dalam kotak meja.
- PERBAIKAN r7: Plinius pindah ke MISENUM[2]+0.5 = z 34.5 (1,5 m di utara meja) — berdiri di
  depan meja tulisnya, tubuh penuh terlihat. Pelayan ikut ke (-166.5, 36.5), di samping meja.
- Stills r7 (2167, 2290) BERJALAN.
## Stills r7 — 2 frame: 2 LOLOS — SEMUA 16 SHOT TERVERIFIKASI
- 2167: Plinius TERLIHAT — tunika putih, tubuh penuh, berdiri di depan meja tulisnya;
  pelayan di kiri dekat kolom; kuil + kolom abu di latar. LOLOS.
- 2290: Plinius TERLIHAT — di tepi kanan bawah teras, tunika putih; kolom abu + kota di latar.
  LOLOS.
- Rekap verifikasi per shot (frame yang dicek): 1:40 r3 ✓, 2:180 r4 ✓(minor: tanpa properti
  makan siang), 3:300 r1 ✓, 4:500 r4 ✓, 5:680 r3 ✓, 6:850 r4 ✓, 7:1050 r2 ✓, 8:1260 r5a
  ✓(minor: 1 warga kecil), 9:1500 r3 ✓, 10:1700 r4 ✓, 11:1900 r2 ✓, 12:2080 r5a ✓,
  13:2167+2290 r7 ✓, 14:2440 r5b ✓ + 2480 r6 ✓, 15:2600 r2 ✓, 16:2790 r5b ✓.

## Siap push — terverifikasi
- 33 file teks, 555.881 byte: NOTES.md, SCRIPT.md, package.json + lock, remotion.config.ts,
  tsconfig.json, audio/*.py (4), scripts/* (4), src/Root.tsx + index.ts, src/videos/pompeii-79/*
  (14 file), voice/words.json + words-raw.json.
- DIKECUALIKAN dari push: node_modules (671 MB), out/ (2,6 MB: stills r1-r7 + shots.json),
  audio/out/ (105 MB: mix.wav + stems), voice/voice.wav (biner), audio/__pycache__.
- `npx tsc --noExit` terakhir: exit 0 (r7).
- out/shots.json HANYA input opsional qa.py (bukan dibaca render.mjs) — tetap lokal, dipakai
  nanti untuk QA video hasil render GitHub Actions.
- mix.wav: audio/out/mix.wav, 95,30 dtk, 48 kHz stereo 24-bit; VO -20,29 LUFS, musik -31,07,
  SFX -34,27, mix -20,18 LUFS, -2,53 dBTP. Semua stem berisi audio nyata (bukan sunyi).
- TIDAK ADA render video lokal (sesuai instruksi — render 3D menggantung di mesin ini).
  (satu frame per area beat). [HASIL MENYUSUL]

## Audio — SELESAI, terverifikasi
- python3 film_audio.py dari audio/ (205 dtk). mix.wav 95,30 dtk, 48 kHz stereo 24-bit, 27,4 MB.
- Loudness: VO -20,29 LUFS (ASLI, bukan fallback -23), musik -31,07 LUFS, SFX -34,27 LUFS
  (SFX tepat 14 LU di bawah VO), mix -20,18 LUFS, -2,53 dBTP (di bawah batas -1,2 dBTP).
- Stem terverifikasi berisi audio: voice mean -23,5 dB / max -2,6 dB; musik mean -36,1 dB;
  SFX mean -39,1 dB — VO jelas di atas musik + SFX. cues.md lengkap (13 cue).

## Render video
- JANGAN render lokal (Vasa: 0 frame dalam 5 percobaan, hang SwiftShader). Render via
  GitHub Actions — urusan parent agent, bukan subagent ini.
