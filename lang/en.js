// Language: English. All visitor-facing portfolio text lives here.
// The `stations` keys MUST match STATION_DEFS in script.js.
// Content block types: p (paragraph), h (sub-heading), ul (list), tags (chips),
// facts (headline numbers), job (role + bullets), links (links).
const LANG_EN = {
  ui: {
    htmlLang: "en",
    langBtn: "EN",
    loading: "Preparing the portfolio circuit... 🏁",
    speed: "SPEED",
    next: "Next",
    allDone: "All stations visited 🎉",
    free: "Free roam — drive wherever you like!",
    menu: "Sections",
    menuHint: "Pick a section to jump straight to it.",
    menuStart: "Back to Start",
    menuClose: "Close",
    cont: "Keep Driving",
    contFinish: "Free Roam",
    hintDesktop: "Arrow keys / WASD to drive · C to change camera",
    hintTouch: "Drag the joystick to drive",
    cam: ["Close", "Medium", "Far"],
    step: (i, n) => `Station ${i} of ${n}`,
    close: "Close",
  },
  stations: {
    profile: {
      tag: "PROFILE", title: "About Me",
      blocks: [
        { t: "p", v: "Backend-focused Software Engineer with 3+ years of experience designing and building REST APIs, microservices, and multi-tenant business systems in Go and PHP (Laravel)." },
        { t: "facts", v: [["3+", "Years of experience"], ["10+", "Companies served"], ["1,000+", "Employees using the systems"]] },
        { t: "p", v: "Strong in database optimization, RBAC and token-based security, background job processing, system integration, and CI/CD, across the full SDLC from architecture to production support." },
        { t: "p", v: "Based in Medan, Indonesia." },
      ],
    },
    skills: {
      tag: "SKILLS", title: "Technical Skills",
      blocks: [
        { t: "h", v: "Programming Languages" }, { t: "tags", v: ["Go (Golang)", "PHP", "Dart", "TypeScript"] },
        { t: "h", v: "Frameworks & Libraries" }, { t: "tags", v: ["Fiber (Go)", "GORM", "Laravel", "Filament", "CodeIgniter 4", "Flutter", "React"] },
        { t: "h", v: "Databases" }, { t: "tags", v: ["MySQL", "Redis", "SQLite"] },
        { t: "h", v: "Technologies & Concepts" }, { t: "tags", v: ["REST API", "OpenAPI/Swagger", "JWT (RS256)", "OAuth 2.0", "RBAC", "WebSocket", "Asynq", "Laravel Queue", "Offline-first Sync", "Multi-tenancy", "Vertex AI / Gemini API"] },
        { t: "h", v: "DevOps & Tools" }, { t: "tags", v: ["Docker", "Jenkins", "GitHub Actions", "Nginx", "Linux (systemd)", "Git", "Postman", "Jira", "PHPUnit / Pest"] },
      ],
    },
    experience: {
      tag: "EXPERIENCE", title: "Work Experience",
      blocks: [
        { t: "job", role: "Backend Engineer", org: "BISAGROUP", period: "Sep 2023 – Present", place: "Medan, Indonesia", bullets: [
          "Built an automated leave management module with multi-level approval chains and Excel export, shortening the approval cycle from 3 days to same-day.",
          "Improved API response times by eliminating N+1 queries, applying strategic Preload, and tuning MySQL indexes on high-traffic query paths.",
          "Led OpenAPI 3.0 documentation, restructuring a monolithic Swagger file into 150+ modular YAML files covering 120+ endpoints.",
          "Automated production deployment with a Jenkins pipeline using symlink-based releases and rollback.",
          "Delivered the HRIS & payroll, Billing, Queue, and Recruitment systems (see the next project stations).",
        ] },
        { t: "job", role: "IT Programmer Intern", org: "Pusat Pengembangan Sistem, Universitas Katolik Santo Thomas", period: "Jul 2022 – Sep 2022", place: "Medan, Indonesia", bullets: [
          "Built a cross-platform (Android) Academic Information System with Flutter and a Laravel REST API, centralizing student academic data and reducing manual administrative requests.",
        ] },
        { t: "job", role: "Operations Staff", org: "Apotik Rogate", period: "May 2021 – Dec 2021", place: "Medan, Indonesia", bullets: [
          "Digitized and migrated the full product catalog into the Loyverse POS system, improving inventory accuracy.",
          "Participated in end-to-end employee recruitment, including résumé screening and interviews.",
        ] },
      ],
    },
    hris: {
      tag: "HRIS", title: "HRIS & Payroll (Multi-Company)",
      blocks: [
        { t: "ul", v: [
          "Designed a multi-company HRIS and payroll platform in Go (Fiber, GORM, MySQL, Redis) with a layered handler–service–repository architecture, serving 1,000+ employees across 10+ companies. Covers attendance, overtime, leave, and reimbursement; generates PDF payslips, bank transfer files, and Excel salary reports.",
          "Designed a multi-tenant salary structure for users holding multiple positions across companies; the slot_index schema eliminated data duplication across 3 derived tables. Per-period salary components (allowances and deductions carried forward) run inside database transactions.",
          "Implemented large-scale Excel import via Asynq (Redis) workers, plus cron schedulers for recurring tasks such as auto-closing requests and data cleanup.",
          "Secured the API with JWT (RS256) and RBAC with Redis-cached permissions.",
          "Integrated onboarding from the Recruitment system with inter-system RS256 tokens, idempotency via external_ref, and encrypted document copying.",
        ] },
      ],
    },
    billing: {
      tag: "BILLING", title: "BISA Group Billing System",
      blocks: [
        { t: "p", v: "Procurement and supplier invoice automation for a multi-outlet restaurant network." },
        { t: "ul", v: [
          "Automated the Purchase Invoice → Bon Merah → Supplier Invoice → Goods Receipt → verification → Payment Voucher (PDF) flow, with tolerance-based three-way matching, score-based match recommendations, and document linking.",
          "Integrated Vertex AI / Gemini API to extract structured data (JSON schema) from invoices and photos of physical documents, using a database queue with retries, rate limiting, daily quotas, and SHA-256 duplicate detection. Idempotent background Excel imports: 5,241 rows processed into 1,980 GRs in about 1 minute.",
          "Designed the security and data architecture: RBAC with 6 roles, Eloquent global scopes for per-company data isolation, private file storage with role-based authorization, and audit logging with a void-and-recreate correction flow, covered by PHPUnit tests.",
        ] },
      ],
    },
    queue: {
      tag: "QUEUE", title: "BISA Online Queue",
      blocks: [
        { t: "p", v: "A multi-outlet queue system: backend plus operator desktop app." },
        { t: "ul", v: [
          "Laravel backend with a Filament admin panel (brands, outlets, devices, ads, app releases) and a Flutter Windows operator app with local SQLite, ESC/POS ticket printing, and a customer-facing second display.",
          "Offline-first sync: devices record events in a local outbox and sync to a versioned REST API (v1); the server processes them idempotently (applied/duplicate/stale/rejected) inside database transactions and broadcasts changes in real time via Laravel Reverb. Device activation uses one-time codes, hashed fingerprint-bound tokens, and rate limiting.",
          "Analytics dashboard (conversion, average/median/P90 wait time, no-show, per-outlet and per-shift performance, sync-lag monitoring) with Excel export; auto-update delivery (WinSparkle appcast, Inno Setup installer); 104 backend and 255 Flutter automated tests.",
        ] },
      ],
    },
    recruitment: {
      tag: "RECRUITMENT", title: "Recruitment & Onboarding System",
      blocks: [
        { t: "ul", v: [
          "Recruitment features across a Laravel REST API and React UI: multi-stage candidate pipeline, dynamic multi-criteria screening filters, card-based candidate list, ZIP and batch PDF export (per-user error isolation), and a dashboard for admins and recruiters.",
          "Granular RBAC (Spatie Permission), JWT dual-token authentication, Google OAuth 2.0 login with race-condition handling, and activity audit logging, with encrypted document management (9+ file types) via a file microservice.",
          "Onboarding integration with the Go HRIS through a queue-based transfer flow with status monitoring, stuck-transfer handling, and automatic NIP and finger-ID suggestions, plus a file-duplication endpoint secured with inter-service RS256 JWT.",
        ] },
      ],
    },
    helpdesk: {
      tag: "HELPDESK", title: "Helpdesk & Ticketing System",
      blocks: [
        { t: "ul", v: [
          "Role-based ticket workflow with SLA tracking, vendor API integration, dynamic scheduling, and dark/light UI themes, used by 200+ internal staff.",
        ] },
      ],
    },
    education: {
      tag: "EDUCATION", title: "Education & Publications",
      blocks: [
        { t: "job", role: "Bachelor of Information Systems (S1)", org: "Universitas Katolik Santo Thomas", period: "2019 – 2023", place: "Medan, Indonesia · GPA 3.72 / 4.00", bullets: [] },
        { t: "h", v: "Publications" },
        { t: "ul", v: [
          "Developing an E-report System for Complaint Management Using the Prototyping Method (International Journal of Advances in Computer Science and Technology).",
          "Contributed content to the book Teori dan Praktik Desain Grafis Menggunakan CorelDraw (Theory and Practice of Graphic Design Using CorelDraw).",
        ] },
        { t: "links", v: [{ label: "📖 View the book on Google Books", url: "https://books.google.co.id/books?hl=en&lr=&id=dCmWEAAAQBAJ&oi=fnd&pg=PA34&dq=info:vIWAGe5XbqYJ:scholar.google.com&ots=QEXfzQGqdt&sig=6795DRf5EcxRO0hkquX3NMl5H0s&redir_esc=y" }] },
      ],
    },
    contact: {
      tag: "CONTACT", title: "Thanks for Stopping By!",
      blocks: [
        { t: "p", v: "You made it to the finish line 🏁 Interested in collaborating, or have a Software Engineer / Backend Developer opening? Reach me through the links below." },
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
