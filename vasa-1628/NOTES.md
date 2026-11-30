# Vasa 1628 — test render skill 3d-stickman (30 Nov 2026)

Tujuan: uji end-to-end template contoh Kapal Vasa 1628 apa adanya (tanpa VO asli).
Format: 16:9 (story.ts: 21 shot, 16:9, 30 fps, TOTAL 2705 frame = 90,17 dtk).
Catatan: file format.ts bawaan template default "9:16"; diubah ke "16:9" sesuai SKILL.md
(contoh Vasa 16:9 2K) dan instruksi tugas.

## Yang sudah dilakukan
1. Proyek dibuat di ~/workspace/vasa-1628/; template disalin sesuai SKILL.md langkah 2.
   Root.tsx: ./videos/film/Film -> ./videos/vasa/Film.
2. npm install: 278 packages, @remotion/cli 4.0.539 (sesuai pin template). OK.
3. npx tsc --noEmit: exit 0, tanpa error.
4. Adaptasi mesin (hanya di salinan proyek, BUKAN di folder skill):
   - scripts/stills.mjs + scripts/render.mjs: tambah `browserExecutable` ke
     selectComposition/renderStill/renderMedia, menunjuk ke binary Chrome Headless
     Shell yang sudah diunduh manual
     (~/workspace/remotion-test/browser/chrome-headless-shell-linux64/chrome-headless-shell,
     Chromium 158). Remotion tidak bisa unduh otomatis (timeout 20 dtk).
   - `gl: "angle"` -> `gl: "swangle"` di kedua skrip + remotion.config.ts.
     Alasan: dengan `angle`, Chrome gagal membuat konteks WebGL
     ("Could not create a WebGL context ... BindToCurrentSequence failed").
     Dengan `swangle` (--use-gl=angle --use-angle=swiftshader) WebGL jalan via SwiftShader.
5. Uji still (0.5): frame 380 dan 1430 berhasil. Frame 380: raja + tokoh bertopi di depan
   lambung Vasa (meriam, jalan batu). Frame 1430: kapal berlayar miring di pelabuhan
   Stockholm (air biru, rumah-rumah, langit). BUKAN langit polos — gaya kartun tinta
   sesuai deskripsi skill. Tiap still ~100 dtk (kompilasi shader + bangun dunia per still).
   File: out/uji/v_00380.jpg, out/uji/v_01430.jpg, out/uji/v_sheet.jpg.
6. Audio: voice/voice.wav = sunyi 90,17 dtk (TIDAK ADA VO asli, tidak dibuat VO palsu),
   voice/words.json = []. film_audio.py butuh voice.wav + words.json dan level VO untuk
   gain musik/SFX (integrated() sunyi = -inf -> musik/SFX jadi 0). Patch minimal di
   salinan proyek audio/film_audio.py: kalau Lv tidak finite, pakai Lv = -23.0 LUFS
   sebagai acuan (standar mix skill: musik 8 LU di bawah VO, SFX 14 LU di bawah VO).
   Hasil: mix.wav 90,17 dtk, voice_LUFS -23.0 (acuan; stem voice sunyi), music -30.97,
   sfx -37.0, mix -30.25 LUFS, -15.38 dBTP. Stems + cues.md di audio/out/.

## HASIL AKHIR — render video GAGAL / BUNTU (30 Nov 2026, ~04:00 UTC / 11:00 WIB)

**Tidak ada file video final.** out/preview.mp4 tidak pernah terbentuk; out/ hanya berisi
out/uji/ (stills) + out/shots.json + out/_chunks/ (kosong).

**Yang BERHASIL:**
- Setup + npm install + tsc (exit 0). Stills 4/4: frame 0 (singa figurehead mahkota di
  haluan Vasa, rumah pelabuhan di belakang), frame 1, frame 380 (raja + tokoh bertopi
  merah di depan lambung meriam), frame 1430 (Vasa berlayar miring di Stockholm).
  Semua 960x540, bukan langit polos, gaya kartun tinta sesuai skill.
  Tiap still ~100 dtk. File: out/uji/v0_00000.jpg, v0_00001.jpg, v_00380.jpg, v_01430.jpg
  (+ sheet).
- Audio: mix.wav 90,17 dtk 48 kHz stereo terverifikasi berisi audio asli (loudnorm
  input_tp -15,38, LRA 10,70). Stem music mean -34,8 dB, stem SFX -40,0 dB,
  stem voice sunyi -91,0 dB (TIDAK ADA VO palsu — sesuai instruksi).
- out/shots.json ada (cuts, flash, 21 shot starts, xfade).

**Yang GAGAL — render video (renderMedia) 0 frame di 5 percobaan:**
1. Preview penuh 2705 frame, concurrency 2, 0.5 — 16 menit, 0% terus, pre-encode.mp4
   48 byte (header saja), _chunks/ kosong. Dibunuh SIGTERM.
2. Diagnostik 30 frame, concurrency 2 — 4,5 menit, 0 frame. Dibunuh.
3. Diagnostik 30 frame, concurrency 1 — 5 menit, 0 frame. Dibunuh.
4. Diagnostik 30 frame, concurrency 1, post comp=false — ~4 menit, 0 frame. Dibunuh.
   (Post chain BUKAN penyebab.)
5. Diagnostik 30 frame, concurrency 1, scale 0.25 (480x270) — ~4 menit, 0 frame. Dibunuh.
   (Biaya piksel BUKAN penyebab — ini hang, bukan lambat.)
Pola sama di semua percobaan: proses GPU Chrome (SwiftShader) membakar ~138% CPU dan
~20-37% MEM tanpa henti, proses renderer ~0 CPU, RAM bebas sempat turun ke ~116 MB
dengan swap 483/1023 MB terpakai di percobaan 1 (membaik setelah dibunuh: ~3,4 GB bebas).

**Pembuktian jalur video mesin ini sehat:** proyek Remotion 2D biasa (remotion-test,
komposisi Test10s) merender 30 frame dalam 13 detik dengan binary headless shell yang
sama — jadi yang macet spesifik scene three.js Vasa di jalur video, bukan Remotion/Chrome
secara umum. renderStill dan renderMedia sama-sama memakai shared-memory capture, jadi
bukan perbedaan mekanisme capture. loadKit() = Promise.resolve({}) (instant) — bukan
delayRender. Tidak ada error/timeout di log mana pun (waitForReady 243 dtk tidak pernah
meledak), jadi halaman tidak macet di kesiapan — macetnya setelah frame siap, di
penangkapan/encoding frame.

**QA (langkah 9) TIDAK BISA dijalankan** — butuh out/preview.mp4 yang tidak ada.
Tidak ada file final untuk diverifikasi ffprobe.

**Kesimpulan:** skill 3d-stickman TERBUKTI di level scene + stills + audio sintesis,
tapi render video Vasa 1628 TIDAK BISA jalan di mesin ini (CPU bersama 1,5 core, RAM
6 GB, SwiftShader tanpa GPU). Opsi lanjut (butuh keputusan parent/Gogon): (a) coba
render di mesin ber-GPU / GitHub Actions, (b) coba Remotion CLI langsung pada proyek
Vasa (peluang kecil, mesin render sama), atau (c) terima hasil stills + audio saja.
TIDAK diunggah ke Drive, TIDAK dibuat goal/tracker, TIDAK ada pesan ke user.
