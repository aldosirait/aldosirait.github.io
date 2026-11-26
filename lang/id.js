// Bahasa: Indonesia. Seluruh teks portofolio yang tampil ke pengunjung ada di sini.
// Struktur `stations` HARUS punya key yang sama dengan STATION_DEFS di script.js.
// Tipe blok konten: p (paragraf), h (sub-judul), ul (daftar), tags (chip),
// facts (angka ringkas), job (peran + poin), links (tautan).
const LANG_ID = {
  ui: {
    htmlLang: "id",
    langBtn: "ID",
    loading: "Menyiapkan sirkuit portofolio... 🏁",
    speed: "KECEPATAN",
    next: "Berikutnya",
    allDone: "Semua stasiun sudah dikunjungi 🎉",
    free: "Bebas jelajah — keliling sesukamu!",
    menu: "Daftar Bagian",
    menuHint: "Pilih bagian untuk langsung melompat ke sana.",
    menuStart: "Kembali ke Start",
    menuClose: "Tutup",
    cont: "Lanjut Berkendara",
    contFinish: "Jelajah Bebas",
    hintDesktop: "Panah / WASD untuk mengemudi · C untuk ganti kamera",
    hintTouch: "Geser joystick untuk mengemudi",
    cam: ["Dekat", "Sedang", "Jauh"],
    step: (i, n) => `Stasiun ${i} dari ${n}`,
    close: "Tutup",
  },
  stations: {
    profile: {
      tag: "PROFIL", title: "Tentang Saya",
      blocks: [
        { t: "p", v: "Software Engineer berfokus Backend dengan pengalaman 3+ tahun merancang dan membangun REST API, microservices, dan sistem bisnis multi-tenant dengan Go dan PHP (Laravel)." },
        { t: "facts", v: [["3+", "Tahun pengalaman"], ["10+", "Perusahaan dilayani"], ["1.000+", "Karyawan pengguna"]] },
        { t: "p", v: "Kuat dalam optimasi database, RBAC dan keamanan berbasis token, pemrosesan background job, integrasi sistem, dan CI/CD, di seluruh siklus SDLC dari desain arsitektur hingga dukungan production." },
        { t: "p", v: "Berbasis di Medan, Indonesia." },
      ],
    },
    skills: {
      tag: "KEAHLIAN", title: "Keahlian Teknis",
      blocks: [
        { t: "h", v: "Bahasa Pemrograman" }, { t: "tags", v: ["Go (Golang)", "PHP", "Dart", "TypeScript"] },
        { t: "h", v: "Framework & Library" }, { t: "tags", v: ["Fiber (Go)", "GORM", "Laravel", "Filament", "CodeIgniter 4", "Flutter", "React"] },
        { t: "h", v: "Basis Data" }, { t: "tags", v: ["MySQL", "Redis", "SQLite"] },
        { t: "h", v: "Teknologi & Konsep" }, { t: "tags", v: ["REST API", "OpenAPI/Swagger", "JWT (RS256)", "OAuth 2.0", "RBAC", "WebSocket", "Asynq", "Laravel Queue", "Sinkronisasi Offline-first", "Multi-tenancy", "Vertex AI / Gemini API"] },
        { t: "h", v: "DevOps & Tools" }, { t: "tags", v: ["Docker", "Jenkins", "GitHub Actions", "Nginx", "Linux (systemd)", "Git", "Postman", "Jira", "PHPUnit / Pest"] },
      ],
    },
    experience: {
      tag: "PENGALAMAN", title: "Pengalaman Kerja",
      blocks: [
        { t: "job", role: "Backend Engineer", org: "BISAGROUP", period: "Sep 2023 – Sekarang", place: "Medan, Indonesia", bullets: [
          "Membangun modul manajemen cuti otomatis dengan rantai persetujuan berjenjang dan ekspor Excel, mempersingkat siklus persetujuan dari 3 hari menjadi hari yang sama.",
          "Meningkatkan performa API dengan mengeliminasi query N+1, Preload yang strategis, dan penyetelan indeks MySQL pada jalur bertrafik tinggi.",
          "Memimpin dokumentasi OpenAPI 3.0: merestrukturisasi Swagger monolitik menjadi 150+ file YAML modular yang mencakup 120+ endpoint.",
          "Mengotomatiskan deployment production dengan pipeline Jenkins berbasis rilis symlink dan rollback.",
          "Mengerjakan sistem HRIS & payroll, Billing, Queue, dan Recruitment (lihat stasiun proyek berikutnya).",
        ] },
        { t: "job", role: "IT Programmer Intern", org: "Pusat Pengembangan Sistem, Universitas Katolik Santo Thomas", period: "Jul 2022 – Sep 2022", place: "Medan, Indonesia", bullets: [
          "Membangun Sistem Informasi Akademik lintas platform (Android) dengan Flutter dan Laravel REST API, memusatkan data akademik mahasiswa dan mengurangi permintaan administratif manual.",
        ] },
        { t: "job", role: "Staf Operasional", org: "Apotik Rogate", period: "Mei 2021 – Des 2021", place: "Medan, Indonesia", bullets: [
          "Mendigitalisasi dan memigrasikan seluruh katalog produk ke sistem POS Loyverse, meningkatkan akurasi inventaris.",
          "Berpartisipasi dalam rekrutmen karyawan baru secara end-to-end, termasuk seleksi berkas dan wawancara.",
        ] },
      ],
    },
    hris: {
      tag: "HRIS", title: "HRIS & Payroll Multi-Perusahaan",
      blocks: [
        { t: "ul", v: [
          "Merancang platform HRIS dan payroll multi-perusahaan dengan Go (Fiber, GORM, MySQL, Redis) berarsitektur berlapis handler–service–repository, melayani 1.000+ karyawan di 10+ perusahaan. Mencakup absensi, lembur, cuti, dan reimbursement; menghasilkan slip gaji PDF, file transfer bank, dan laporan gaji Excel.",
          "Mendesain struktur gaji multi-tenant untuk pengguna dengan beberapa posisi lintas perusahaan; skema slot_index mengeliminasi duplikasi data pada 3 tabel turunan. Komponen gaji per periode (tunjangan dan potongan dibawa ke periode berikutnya) berjalan dalam database transaction.",
          "Mengimplementasikan import Excel berskala besar lewat worker Asynq (Redis) dan scheduler cron untuk tugas rutin seperti auto-close pengajuan dan pembersihan data.",
          "Mengamankan API dengan JWT (RS256) dan RBAC dengan cache permission di Redis.",
          "Mengintegrasikan onboarding dari sistem Recruitment: token antarsistem RS256, idempotensi lewat external_ref, dan penyalinan dokumen terenkripsi.",
        ] },
      ],
    },
    billing: {
      tag: "BILLING", title: "BISA Group Billing System",
      blocks: [
        { t: "p", v: "Otomatisasi procurement dan invoice supplier untuk jaringan restoran multi-outlet." },
        { t: "ul", v: [
          "Mengotomatiskan alur Purchase Invoice → Bon Merah → Invoice Supplier → Goods Receipt → verifikasi → Payment Voucher (PDF), dengan three-way matching bertoleransi nominal, rekomendasi pencocokan berbasis skor, dan penautan dokumen.",
          "Mengintegrasikan Vertex AI / Gemini API untuk mengekstrak data terstruktur (JSON schema) dari invoice dan foto dokumen fisik lewat database queue dengan retry, rate limit, kuota harian, dan deteksi file duplikat SHA-256. Import Excel background yang idempoten: 5.241 baris diproses menjadi 1.980 GR dalam sekitar 1 menit.",
          "Merancang keamanan dan arsitektur data: RBAC 6 role, global scope Eloquent untuk isolasi data per PT, penyimpanan file privat dengan otorisasi per role, dan audit log dengan alur koreksi \"void lalu buat ulang\", diuji dengan PHPUnit.",
        ] },
      ],
    },
    queue: {
      tag: "QUEUE", title: "BISA Online Queue",
      blocks: [
        { t: "p", v: "Sistem antrian multi-outlet: backend dan aplikasi desktop operator." },
        { t: "ul", v: [
          "Backend Laravel dengan panel admin Filament (brand, outlet, perangkat, iklan, rilis aplikasi) dan aplikasi operator Flutter Windows dengan SQLite lokal, cetak tiket ESC/POS, dan layar kedua untuk pelanggan.",
          "Sinkronisasi offline-first: perangkat mencatat event ke outbox lokal lalu sinkron ke REST API v1; server memprosesnya secara idempoten (applied/duplicate/stale/rejected) dalam database transaction dan menyiarkan perubahan realtime lewat Laravel Reverb. Aktivasi perangkat memakai kode sekali pakai, token ter-hash terikat fingerprint, dan rate limiting.",
          "Dashboard analitik (konversi, waktu tunggu rata-rata/median/P90, no-show, performa per outlet dan shift, monitoring keterlambatan sinkronisasi) dengan ekspor Excel; auto-update (WinSparkle appcast, installer Inno Setup); 104 tes backend dan 255 tes Flutter.",
        ] },
      ],
    },
    recruitment: {
      tag: "REKRUTMEN", title: "Sistem Rekrutmen & Onboarding",
      blocks: [
        { t: "ul", v: [
          "Fitur rekrutmen di Laravel REST API dan UI React: pipeline kandidat multi-stage, filter screening dinamis multi-kriteria, daftar kandidat berbasis card, ekspor ZIP dan batch PDF (isolasi error per pengguna), serta dashboard untuk admin dan recruiter.",
          "RBAC granular (Spatie Permission), autentikasi JWT dual-token, login Google OAuth 2.0 dengan penanganan race condition, dan audit log aktivitas, dengan manajemen dokumen terenkripsi (9+ tipe file) lewat file microservice.",
          "Integrasi onboarding dengan HRIS Go lewat alur transfer berbasis queue dengan monitoring status, penanganan transfer macet, dan saran NIP serta finger ID otomatis, plus endpoint duplikasi file yang diamankan dengan JWT RS256 antarlayanan.",
        ] },
      ],
    },
    helpdesk: {
      tag: "HELPDESK", title: "Sistem Helpdesk & Tiket",
      blocks: [
        { t: "ul", v: [
          "Alur kerja tiket berbasis peran dengan pelacakan SLA, integrasi API vendor, penjadwalan dinamis, dan tema UI gelap/terang, digunakan oleh 200+ staf internal.",
        ] },
      ],
    },
    education: {
      tag: "PENDIDIKAN", title: "Pendidikan & Publikasi",
      blocks: [
        { t: "job", role: "S1 Sistem Informasi", org: "Universitas Katolik Santo Thomas", period: "2019 – 2023", place: "Medan, Indonesia · IPK 3.72 / 4.00", bullets: [] },
        { t: "h", v: "Publikasi" },
        { t: "ul", v: [
          "Sistem E-report Manajemen Pengaduan menggunakan Metode Prototyping (International Journal of Advances in Computer Science and Technology).",
          "Berkontribusi konten pada buku Teori dan Praktik Desain Grafis Menggunakan CorelDraw.",
        ] },
        { t: "links", v: [{ label: "📖 Lihat buku di Google Books", url: "https://books.google.co.id/books?hl=en&lr=&id=dCmWEAAAQBAJ&oi=fnd&pg=PA34&dq=info:vIWAGe5XbqYJ:scholar.google.com&ots=QEXfzQGqdt&sig=6795DRf5EcxRO0hkquX3NMl5H0s&redir_esc=y" }] },
      ],
    },
    contact: {
      tag: "KONTAK", title: "Terima Kasih Sudah Mampir!",
      blocks: [
        { t: "p", v: "Anda sampai di garis finish 🏁 Tertarik berkolaborasi atau punya lowongan Software Engineer / Backend Developer? Hubungi saya lewat tautan berikut." },
        { t: "links", v: [
          { label: "✉️ aldoalfredosirait@email.com", url: "mailto:aldoalfredosirait@email.com" },
          { label: "💼 LinkedIn", url: "https://linkedin.com/in/aldo-alfredo-moloan" },
          { label: "🐙 GitHub", url: "https://github.com/aldosirait" },
          { label: "📄 Unduh CV (Bahasa Indonesia)", url: "cv/CV_Aldo_Alfredo_Sirait_ID.docx" },
          { label: "📄 Download CV (English)", url: "cv/CV_Aldo_Alfredo_Sirait_EN.docx" },
        ] },
      ],
    },
  },
};
