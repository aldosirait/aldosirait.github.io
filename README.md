# Portofolio 3D — Aldo Alfredo Sirait

Website portofolio statis (HTML + CSS + JS murni) berbentuk **simulator mobil 3D
bergaya game mobile**. Pengunjung memilih bahasa (Indonesia / English), lalu
mengemudikan mobil di sirkuit oval. Tiap **stasiun** di sepanjang lintasan membuka
kartu isi portofolio: profil, keahlian, pengalaman kerja, proyek, pendidikan, dan
kontak. Isi portofolio mengikuti CV terbaru (Software Engineer / Backend Developer).

Dibangun dengan **Three.js r147** (WebGL), tanpa framework, backend, atau build tool.
Bisa dibuka dengan dobel-klik `index.html` (`file://`) maupun di-deploy ke GitHub Pages.
Butuh koneksi internet untuk memuat Three.js (CDN unpkg) dan font Google Fonts.

Arsitektur game (lintasan oval, chase cam, joystick analog, fisika 2D) diadaptasi dari
proyek simulator mobil `aldoalfredosirait.github.io`; seluruh konten personal proyek itu
(foto, surat, kata sandi) TIDAK dibawa ke sini.

## Struktur File

```
aldosirait.github.io/
├── index.html      # markup: canvas WebGL, HUD, joystick, layar pilih bahasa,
│                     kartu stasiun, menu loncat, loading + <script> CDN Three.js r147
├── styles.css      # seluruh styling (tema pastel "game mobile")
├── script.js       # seluruh logic game, dibagi per SECTION (lihat di bawah)
├── lang/
│   ├── id.js       # SEMUA teks portofolio dalam Bahasa Indonesia (const LANG_ID)
│   └── en.js       # SEMUA teks portofolio dalam English (const LANG_EN)
├── images/         # screenshot proyek, foto profil, sampul buku (dipakai di kartu)
├── cv/             # CV format DOCX (ID & EN), ditautkan dari kartu Kontak
└── README.md       # dokumen ini
```

`script.js` adalah satu classic script (bukan ES module — lihat Log Keputusan Desain)
yang dipisah dengan komentar `SECTION n`:

0. Konfigurasi global (`STATION_DEFS`, palet warna, bahasa)
1. State global
2. Renderer / scene / kamera / cahaya
3. Lintasan sirkuit (waypoint, jarak kumulatif, `pointAtDistance`, aspal, curb, garis, gerbang START)
4. Stasiun portofolio (gerbang + banner, pad cahaya, bilik di tepi jalan, trigger)
5. Dekorasi dunia (danau, dinding batu, pohon, awan)
6. Suara (Web Audio API, disintesis)
7. Mobil (geometry primitif)
8. Fisika & kolisi 2D + koridor lintasan (`applyRouteLock`)
9. Kamera chase cam
10. Input (keyboard digital + joystick analog sentuh)
11. UI: bahasa, HUD, kartu stasiun, menu loncat
12. Loop utama & bootstrap

## Cara Pakai

- **Desktop:** panah / `WASD` untuk mengemudi, `C` ganti jarak kamera, `M` buka menu
  bagian, `Esc` tutup kartu/menu.
- **Mobile (layar sentuh):** geser joystick analog di kanan bawah.
- Mobil otomatis berhenti dan membuka kartu saat mendekati pad cahaya sebuah stasiun.
  Tombol **☰ Menu** (atau `M`) melompatkan langsung ke bagian mana pun tanpa mengemudi.
- Di stasiun terakhir (🏁 Kontak), menutup kartu mengaktifkan **jelajah bebas**
  (mobil tidak lagi dikunci di lintasan).
- Bahasa bisa diganti kapan saja lewat tombol 🌐 (di HUD, dan di dalam kartu).

## Cara Mengubah Konten

- **Teks portofolio:** edit `lang/id.js` dan `lang/en.js`. Struktur `stations` HARUS
  punya key yang sama di kedua file dan di `STATION_DEFS` (`script.js`).
  Tipe blok konten: `p`, `h`, `ul`, `tags`, `facts`, `job`, `links`.
- **Ikon, warna, gambar, chip teknologi per stasiun:** `STATION_DEFS` di `script.js`
  (SECTION 0). Urutan array = urutan stasiun di lintasan.
- **Menambah/menghapus stasiun:** tambah/hapus entri di `STATION_DEFS` dan entri
  dengan key yang sama di kedua file `lang/`. Jarak antar stasiun dihitung otomatis
  (`buildStations()` membagi panjang lintasan secara merata).
- **Kontak:** tautan ada di blok `links` pada `stations.contact` (kedua file `lang/`).
  Nomor telepon sengaja tidak dipublikasikan.
- **Gambar:** taruh di `images/` lalu isi `img` di `STATION_DEFS`.

## Arsitektur & Konvensi Kunci

### Satu sumber data lintasan
`TRACK_WAYPOINTS` (oval/stadion, lebar `TRACK_WIDTH = 14`) dipakai bersama oleh aspal
(`buildRaceTrack()`), koridor kolisi mobil (`applyRouteLock()`), penempatan stasiun
(`pointAtDistance(s)`), dan penempatan pohon (`nearestOnTrack()`), sehingga jalan yang
terlihat, koridor mobil, dan posisi stasiun selalu selaras. Ujung aspal = FINISH.

### Stasiun
Tiap entri `STATION_DEFS` menghasilkan: gerbang dengan banner kanvas (teks mengikuti
bahasa aktif, digambar ulang lewat `redrawStationBanners()`), pad cahaya + tiang cahaya
(berubah hijau-mint setelah dikunjungi), dan bilik kecil di tepi jalan (kiri/kanan
bergantian). Trigger: jarak mobil ke pad < 9 unit → `openStation()`; pad "aktif lagi"
(`armed`) setelah mobil menjauh > 24 unit agar kartu tidak terbuka berulang.

### Kartu & status
`modalOpen` menghentikan mobil dan menyembunyikan joystick selama kartu/menu terbuka.
Seluruh teks dirender lewat `textContent` (bukan `innerHTML`) agar konten aman.

### Kolisi
2D top-down (x/z). Hanya lingkaran (danau, bilik) + batas dunia (`clamp`). Pohon
massal (`InstancedMesh`) tidak punya collider demi performa mobile.

### Input
Keyboard tetap digital (`keys`); joystick analog (Pointer Events + `setPointerCapture`)
memberi nilai kontinu −1..1. Fisika membaca keduanya lewat
`getThrottleAxis()` / `getSteerAxis()`.

## Deploy (GitHub Pages)

Repo bernama `aldosirait.github.io` → push ke branch `main`, aktifkan Pages (root).
Tidak ada langkah build.

## Status Pengujian

Logika dan UI (pilih bahasa, trigger stasiun, koridor lintasan, menu, joystick, tampilan
mobile) diuji otomatis di Chromium dengan Three.js tiruan. **Rendering 3D asli (WebGL)
belum diverifikasi secara visual** — cek di browser setelah deploy, terutama tampilan
gerbang, bilik, dan performa di HP.

## Log Keputusan Desain

### 2026-11-26 — Konsep portofolio diganti total jadi simulator mobil 3D bergaya game mobile
Permintaan: tampilan portofolio diganti menyeluruh menjadi seperti proyek simulator
mobil 3D (referensi), tetapi khusus untuk portofolio dengan isi dari CV terbaru.
Halaman scroll lama (hero, about, skills, projects) diganti kanvas 3D. Arsitektur
game diadaptasi dari referensi; semua konten pribadi referensi (foto, surat, PIN,
nama) tidak dibawa.

### 2026-11-26 — Tidak ada kata sandi; layar awal = pilihan bahasa
Permintaan: pilihan bahasa Indonesia/English di awal dan tanpa pop-up kata sandi.
Layar kunci PIN referensi (beserta tombol "jahil" yang menghindar) dihapus total;
diganti `#lang-screen` dengan dua tombol. `started` baru `true` setelah bahasa dipilih,
sehingga mobil tidak bisa bergerak sebelum itu. Audio context dibuka dari klik pilihan
bahasa (gesture asli, sesuai kebijakan autoplay browser).

### 2026-11-26 — Bahasa bisa diganti kapan saja, termasuk dari dalam kartu
Tombol 🌐 di HUD tertutup overlay saat kartu terbuka (ditemukan saat pengujian), jadi
ditambah tombol bahasa kedua di dalam kartu. `setLang()` merender ulang HUD, menu,
kartu yang terbuka, dan banner gerbang 3D.

### 2026-11-26 — Konten dipisah ke `lang/id.js` & `lang/en.js` (struktur dipertahankan dari portofolio lama)
Portofolio lama sudah memakai `lang/id.js` dan `lang/en.js`. Konvensi itu dipertahankan
supaya mengedit konten tidak perlu menyentuh kode game. Variabel global diganti nama
(`LANG_ID`/`LANG_EN`) agar tidak bentrok dengan nama generik.

### 2026-11-26 — Isi mengikuti CV; proyek lama yang tidak ada di CV tidak ditampilkan
Karena portofolio harus sesuai CV, stasiun proyek = HRIS & Payroll, Billing, Queue,
Recruitment, Helpdesk. Proyek di portofolio lama yang tidak ada di CV (Pickup Waiting
List, Voucher, Tukar Faktur, Asset Management) tidak dibuat stasiun; file gambarnya
(`asset.jpg`, `invoice.jpeg`, `pickup.jpeg`, `voucher.jpg`) dibiarkan di `images/`
tanpa dihapus. Klaim lama "2 tahun" dan "400 user" juga tidak dipakai (CV: 3+ tahun).
Pengalaman jadi stasiun terpisah dari HRIS agar tidak mengulang kalimat yang sama.

### 2026-11-26 — Menu loncat ("☰ Menu") ditambahkan
Perekrut sering hanya ingin melihat isi, bukan mengemudi. Menu memungkinkan lompat
langsung ke stasiun mana pun (mobil diteleportasi 16 unit sebelum pad lalu kartu
dibuka), plus "Kembali ke Start". Keputusan ini menambah fitur di luar referensi.

### 2026-11-26 — Mobil dikunci di lintasan sampai FINISH, lalu jelajah bebas
Dipertahankan dari referensi (`applyRouteLock`): pengunjung tidak bisa melewatkan
stasiun karena tersesat. `freeRoam` aktif saat kartu FINISH (Kontak) ditutup.

### 2026-11-26 — Three.js r147 non-module tetap dipin
Alasan sama seperti referensi: supaya bisa dibuka lewat `file://` (ES module + import
diblokir CORS di `file://`) dan tetap ada build global. Gagal memuat CDN ditangani
dengan pesan di layar loading (bukan layar kosong).

### 2026-11-26 — Banner stasiun digambar di kanvas dan digambar ulang saat bahasa/font berubah
Teks banner 3D harus mengikuti bahasa. Tiap stasiun menyimpan kanvas + `CanvasTexture`
sendiri; `drawStationBanner()` dipanggil ulang saat `setLang()` dan saat
`document.fonts.ready` (font Baloo 2 dimuat async; tanpa ini teks memakai font cadangan).
Teks dikecilkan otomatis sampai muat. Banner memakai `MeshBasicMaterial` + `sRGBEncoding`
supaya warna dan teks tetap tajam (tidak ikut tone mapping).

### 2026-11-26 — Dekorasi referensi disederhanakan
Badut, pesawat, balon dialog, bangunan kota, hamparan bunga, kembang api, dan
penyapa dari referensi tidak dibawa (spesifik tema ulang tahun dan memberatkan
performa). Dipertahankan: danau, dinding batu batas dunia, pohon massal, awan, curb,
garis START/FINISH. Pohon tetap tanpa collider (keputusan referensi, demi performa HP).

### 2026-11-26 — Privasi kontak
Kartu Kontak menampilkan email, LinkedIn, GitHub, dan unduhan CV. Nomor telepon dari CV
sengaja tidak dipublikasikan di halaman publik. Email di CV terlihat seperti placeholder
(`aldoalfredosirait@email.com`) — ganti di kedua file `lang/` bila alamat aslinya berbeda.
