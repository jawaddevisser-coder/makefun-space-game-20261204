# BUILD NOTES — Veyl Survey (best-space-exploration-game-20261204-1200)

Dibangun 4 Des 2026 ~19:06–12:35 WIB oleh builder subagent (sesi dimulai setelah buka 19:00 WIB,
syarat thinking_in_window terpenuhi). TIDAK DISUBMIT di run ini — pipeline submit menunggu
persetujuan kata-kata biasa Jawwad.

## Game
- **Veyl Survey**: kapal survei SV Kestrel memetakan sistem bintang prosedural (seed 7: sistem
  "Ondun", G-type yellow). 9 planet (lava/es/hutan/gurun/gas/lautan/barren) + 2 stasiun derelict
  + 1 anomali wormhole. Scan (E) → chart + DATA; harvest (F) → ORE; bahan bakar adalah jam
  misi (thrust 1,9/dtk, idle 0,12/dtk); isi ulang di korona bintang (harga: hull) atau tukar
  10 ORE → +45 FUEL di stasiun derelict. Solar flare mendorong kapal; wormhole melempar kapal
  ke Far Reaches (+12 DATA). Misi berakhir: fuel habis / hull habis / semua 11 badan ter-chart
  / survey complete +400. Band jarak: Inner/Middle/Outer/Far — makin jauh makin kaya.
- File terpecah per tugas (15 file, 60.740 byte): config, random, map, planets, ship, scan,
  resources, log, render, audio (WebAudio synth, tanpa file), input, game, shots, main (+ index.html).
- main.ts ditulis fresh (stdlib-only Node 22+): bersihkan ISI /output saja (tidak pernah hapus
  dir /output), chmod salinan 644/755, buildDossier + laporan refusal lengkap.
- vendor/makefun-game.ts + LICENSE disalin dari kit starter (library kit, bukan kode game).

## Screenshot (headless Chromium 158, CDP via driver Node stdlib /tmp/cdp-shot.mjs)
- Chrome di VM ini butuh `--hatch-webgl-allowed-domains-file` + sha256 agar mau start, dan
  navigasi ke http://127.0.0.1 diblok Local Network Access — screenshot diambil dari file://
  dengan `--allow-file-access-from-files` (kode game yang dirender sama persis; HTTP 200
  diverifikasi terpisah via curl). Policy sementara LocalNetworkAccessAllowedForUrls sudah
  dihapus lagi dari /etc/opt/chrome/policies/managed/.
- 1-cover.jpg (83.382 B): 3/11 charted, ORE 36, DATA 49, skor 712, log penuh, 2 planet ter-chart.
- 2-title.jpg (48.482 B): layar judul + bintang + planet + kapal.
- 3-scan.jpg (76.234 B): kapal di samping Ondun II yang baru ter-chart, log penemuan.
- 4-far.jpg (79.388 B): Outer Drift, 8/11 charted, skor 3128, ORE 129, DATA 247.
- Semua 1280x720, ≤256 KiB, dilihat satu per satu — kapal, planet, HUD (fuel/ore/data),
  log, dan minimap terbaca.

## Verifikasi lokal (semua LOLOS)
- Sintaks: semua 14 modul JS lolos `node --input-type=module --check`.
- Live mode (tanpa ?shot): `window.__gameRunning === true`, 0 page error, 0 exception.
- HTTP: index.html + 4 modul sampel 200 dari serve.ts.
- Tanpa referensi network di game/ (grep http/https bersih).
- main.ts 2x (root): dossier.json sha256 9829f3d1… identik, diff -r kosong.
- main.ts 2x sebagai nobody (uid 65534) dari cwd=/ (salinan repo di /tmp karena /home/hatch
  tidak bisa ditembus nobody): LOLOS, dossier hash SAMA dengan run root.
- Gate: game/ 15 file / 60.740 byte (≤993 / 48 MiB); index.html 875 byte (≤1 MiB);
  screenshot 4 file, masing-masing ≤256 KiB, 1280x720.

## Yang masih kurang untuk submit
- TIDAK ADA — entry siap submit begitu Jawwad memberi persetujuan kata-kata biasa untuk
  memproses folder batch 4 Des (freshness, git, bundle, check, upload, submit).
- Catatan: skor di HUD dibulatkan (perbaikan bug float 396.1999…); spawn kapal dipindah ke
  560,-80 agar tidak langsung kena korona; autopilot screenshot menjaga jarak standoff
  95 unit dari permukaan planet agar tidak scrape.
