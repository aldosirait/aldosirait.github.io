/* =====================================================================
   PORTOFOLIO 3D — ALDO ALFREDO SIRAIT
   Simulator mobil 3D: kemudikan mobil melewati "stasiun" di sirkuit,
   tiap stasiun membuka kartu isi portofolio (profil, keahlian, pengalaman,
   proyek, pendidikan, kontak). Three.js r147 (build global, non-module).
   Satu classic script tanpa import/export & tanpa build tool, supaya bisa
   dibuka lewat file:// maupun GitHub Pages. Lihat README.md.
   ===================================================================== */

// =====================================================================
// SECTION 0 — KONFIGURASI GLOBAL
// =====================================================================

const WORLD_HALF = 320;

const PALETTE = {
  sky: 0x6bbdf2,
  fog: 0xbfe0fa,
  ground: 0x74d69e,
  road: 0x6d6585,
  roadLine: 0xffffff,
  water: 0x4fc3e0,
  curbA: 0xffffff,
  curbB: 0xff6f8f,
  visited: 0x3fcdb6,
};

// Isi teks ada di lang/id.js & lang/en.js (key harus sama dengan `key` di bawah).
// Di sini hanya data yang TIDAK bergantung bahasa: ikon, warna, gambar, teknologi.
const STATION_DEFS = [
  { key: "profile",     emoji: "👋", color: "#ff8fb8", img: "images/profile.jpeg", imgClass: "portrait" },
  { key: "skills",      emoji: "🛠️", color: "#2fb89f" },
  { key: "experience",  emoji: "💼", color: "#8f7cf0" },
  { key: "hris",        emoji: "👥", color: "#f08a3c", tech: ["Go", "Fiber", "GORM", "MySQL", "Redis", "Asynq", "JWT RS256"] },
  { key: "billing",     emoji: "🧾", color: "#3d9be0", tech: ["Laravel 13", "PHP 8.3", "MySQL", "Queue", "Vertex AI / Gemini", "PHPUnit"] },
  { key: "queue",       emoji: "🎫", color: "#e0556f", img: "images/waiting-list.jpeg", tech: ["Laravel 13", "Filament 5", "Laravel Reverb", "Flutter Windows", "SQLite (drift)", "REST API"] },
  { key: "recruitment", emoji: "📋", color: "#4fae6e", img: "images/recruitment.jpg", tech: ["Laravel 12", "React", "MySQL", "JWT", "Spatie Permission", "Go integration"] },
  { key: "helpdesk",    emoji: "🎧", color: "#c99a2e", img: "images/helpdesk.jpeg", tech: ["CodeIgniter 4", "MySQL", "REST API", "jQuery"] },
  { key: "education",   emoji: "🎓", color: "#6f86d9", img: "images/buku.jpeg", imgClass: "portrait" },
  { key: "contact",     emoji: "🏁", color: "#ff8fb8", finish: true },
];

const LANGS = { id: LANG_ID, en: LANG_EN };
let currentLang = "id";
const T = () => LANGS[currentLang];

const IS_TOUCH = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

// =====================================================================
// SECTION 1 — STATE GLOBAL
// =====================================================================

let scene, camera, renderer, clock;
let carGroup, carState;
let carEnvMap = null;
let started = false;     // true setelah pengunjung memilih bahasa
let modalOpen = false;   // true selama kartu stasiun terbuka (mobil berhenti)
let freeRoam = false;    // true setelah kartu FINISH ditutup (koridor lintasan dilepas)
let activeStation = -1;
const visited = new Set();
const STATIONS = [];
const clouds = [];

const CIRCLE_COLLIDERS = []; // { x, z, r }
const keys = { forward: false, backward: false, left: false, right: false };

const CAM_PRESETS = [
  { dist: 6,  height: 3.0, look: 1.2 },
  { dist: 9,  height: 4.6, look: 1.6 },
  { dist: 13, height: 6.6, look: 2.1 },
];
// Perangkat sentuh default kamera "Jauh", desktop "Sedang".
let camPresetIndex = IS_TOUCH ? 2 : 1;
let camCurrent, camTargetCurrent;

const $ = (id) => document.getElementById(id);

// =====================================================================
// SECTION 2 — RENDERER / SCENE / KAMERA / CAHAYA
// =====================================================================

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $("app-canvas"), antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  renderer.outputEncoding = THREE.sRGBEncoding;
}

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0019);
  camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1200);
  camera.position.set(0, 8, 16);
  camCurrent = new THREE.Vector3();
  camTargetCurrent = new THREE.Vector3();
}

// Env map gradien prosedural: hanya dipasang ke bodi mobil (bukan scene.environment)
// supaya seluruh dunia tidak ikut memantulkan & terlihat pudar.
function initProceduralEnvMap() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const top = new THREE.Color(0xfff2f8), bottom = new THREE.Color(0xd9c9ff);
  for (let y = 0; y < size; y++) {
    const c = top.clone().lerp(bottom, y / (size - 1));
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      data[i] = c.r * 255; data[i + 1] = c.g * 255; data[i + 2] = c.b * 255; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  carEnvMap = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
}

function initLights() {
  scene.add(new THREE.AmbientLight(0xfff8ea, 0.2));
  scene.add(new THREE.HemisphereLight(0xaee0ff, 0xcdeedd, 0.28));

  const sun = new THREE.DirectionalLight(0xfff6da, 1.2);
  sun.position.set(80, 120, 40);
  sun.castShadow = true;
  const sm = IS_TOUCH ? 1024 : 1536;
  sun.shadow.mapSize.set(sm, sm);
  sun.shadow.camera.left = -200; sun.shadow.camera.right = 200;
  sun.shadow.camera.top = 200; sun.shadow.camera.bottom = -200;
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0015;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0xcfe8ff, 0.12);
  fill.position.set(-60, 40, -60);
  scene.add(fill);

  const disc = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  disc.position.copy(sun.position).multiplyScalar(4.2);
  scene.add(disc);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(24, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.28 }));
  glow.position.copy(disc.position);
  scene.add(glow);
}

function buildGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_HALF * 2.4, WORLD_HALF * 2.4, 1, 1),
    new THREE.MeshStandardMaterial({ color: PALETTE.ground, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}

// =====================================================================
// SECTION 3 — LINTASAN SIRKUIT (SATU SUMBER DATA: aspal, koridor, stasiun)
// =====================================================================
// Oval/stadion cembung: dua lurus panjang + dua tikungan setengah lingkaran.
// Bentuk cembung dipilih agar pencarian "segmen terdekat" untuk koridor mobil
// tidak ambigu. Lintasan berhenti di 5/6 tikungan kiri; ujung aspal itu
// sendiri adalah FINISH (selalu ada jalan sampai ke sana).

const TRACK_L = 120;
const TRACK_R = 90;
const TRACK_ARC_STEPS = 40;
const TRACK_FINISH_ARC_STEPS = Math.round(TRACK_ARC_STEPS * 5 / 6);
const TRACK_WIDTH = 14;
const TRACK_HALF_WIDTH = TRACK_WIDTH / 2;

function buildOvalTrackWaypoints() {
  const L = TRACK_L, R = TRACK_R, N = TRACK_ARC_STEPS;
  const pts = [{ x: -L, z: -R }, { x: L, z: -R }];
  for (let i = 1; i <= N; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI;
    pts.push({ x: L + R * Math.cos(a), z: R * Math.sin(a) });
  }
  pts.push({ x: -L, z: R });
  for (let i = 1; i <= TRACK_FINISH_ARC_STEPS; i++) {
    const a = Math.PI / 2 + (i / N) * Math.PI;
    pts.push({ x: -L + R * Math.cos(a), z: R * Math.sin(a) });
  }
  return pts;
}

const TRACK_WAYPOINTS = buildOvalTrackWaypoints();
const TRACK_CUM = [0]; // jarak kumulatif di tiap waypoint
for (let i = 1; i < TRACK_WAYPOINTS.length; i++) {
  const a = TRACK_WAYPOINTS[i - 1], b = TRACK_WAYPOINTS[i];
  TRACK_CUM.push(TRACK_CUM[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
}
const TRACK_LEN = TRACK_CUM[TRACK_CUM.length - 1];

// Titik + arah lintasan pada jarak `s` dari START. angle = atan2(dx, dz).
function pointAtDistance(s) {
  s = Math.max(0, Math.min(TRACK_LEN, s));
  let i = 0;
  while (i < TRACK_WAYPOINTS.length - 2 && TRACK_CUM[i + 1] < s) i++;
  const p1 = TRACK_WAYPOINTS[i], p2 = TRACK_WAYPOINTS[i + 1];
  const segLen = TRACK_CUM[i + 1] - TRACK_CUM[i] || 1;
  const t = (s - TRACK_CUM[i]) / segLen;
  return {
    x: p1.x + (p2.x - p1.x) * t,
    z: p1.z + (p2.z - p1.z) * t,
    angle: Math.atan2(p2.x - p1.x, p2.z - p1.z),
  };
}

// Titik terdekat di lintasan (dipakai koridor mobil & penempatan pohon).
function nearestOnTrack(x, z) {
  let best = Infinity, bx = x, bz = z;
  for (let i = 0; i < TRACK_WAYPOINTS.length - 1; i++) {
    const p1 = TRACK_WAYPOINTS[i], p2 = TRACK_WAYPOINTS[i + 1];
    const dx = p2.x - p1.x, dz = p2.z - p1.z;
    const lenSq = dx * dx + dz * dz;
    let t = lenSq > 0 ? ((x - p1.x) * dx + (z - p1.z) * dz) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = p1.x + dx * t, cz = p1.z + dz * t;
    const d = Math.hypot(x - cx, z - cz);
    if (d < best) { best = d; bx = cx; bz = cz; }
  }
  return { d: best, cx: bx, cz: bz };
}

let roadMat, lineMat;
function addRoadSegment(x1, z1, x2, z2, width) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = -angle;
  road.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
  road.receiveShadow = true;
  scene.add(road);

  [-1, 1].forEach((side) => {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.4, len), lineMat);
    edge.rotation.x = -Math.PI / 2;
    edge.rotation.z = -angle;
    edge.position.set(
      (x1 + x2) / 2 + Math.cos(angle) * (width / 2 - 0.2) * side, 0.03,
      (z1 + z2) / 2 - Math.sin(angle) * (width / 2 - 0.2) * side
    );
    scene.add(edge);
  });

  const dashLen = 2.2, gap = 2.2;
  const count = Math.floor(len / (dashLen + gap));
  for (let i = 0; i < count; i++) {
    const t = (i * (dashLen + gap) + dashLen / 2) / len;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, dashLen), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.rotation.z = -angle;
    dash.position.set(x1 + dx * t, 0.03, z1 + dz * t);
    scene.add(dash);
  }
}

function buildRaceTrack() {
  roadMat = new THREE.MeshStandardMaterial({ color: PALETTE.road, roughness: 1 });
  lineMat = new THREE.MeshBasicMaterial({ color: PALETTE.roadLine });

  for (let i = 0; i < TRACK_WAYPOINTS.length - 1; i++) {
    const p1 = TRACK_WAYPOINTS[i], p2 = TRACK_WAYPOINTS[i + 1];
    addRoadSegment(p1.x, p1.z, p2.x, p2.z, TRACK_WIDTH);
  }
  // Tambalan bundar di tiap sudut supaya tidak ada celah di sisi luar tikungan.
  const patchGeo = new THREE.CircleGeometry(TRACK_WIDTH / 2, 20);
  for (let i = 1; i < TRACK_WAYPOINTS.length - 1; i++) {
    const p = TRACK_WAYPOINTS[i];
    const patch = new THREE.Mesh(patchGeo, roadMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(p.x, 0.021, p.z);
    patch.receiveShadow = true;
    scene.add(patch);
  }
  buildCurbs();
  buildStartFinishLines();
  buildStartGate();
}

// Curb merah-putih di tepi luar kedua tikungan.
function buildCurbs() {
  const curbOut = TRACK_HALF_WIDTH + 0.5;
  const geo = new THREE.BoxGeometry(3.4, 0.28, 1.1);
  const matA = new THREE.MeshStandardMaterial({ color: PALETTE.curbA, roughness: 0.7 });
  const matB = new THREE.MeshStandardMaterial({ color: PALETTE.curbB, roughness: 0.7 });

  function arc(startIdx, endIdx, center) {
    for (let i = startIdx; i <= endIdx; i++) {
      const p = TRACK_WAYPOINTS[i];
      const ox = p.x - center.x, oz = p.z - center.z;
      const len = Math.hypot(ox, oz) || 1;
      const nx = ox / len, nz = oz / len;
      const curb = new THREE.Mesh(geo, i % 2 === 0 ? matA : matB);
      curb.position.set(p.x + nx * curbOut, 0.14, p.z + nz * curbOut);
      curb.rotation.y = Math.atan2(-nz, nx);
      curb.castShadow = true;
      curb.receiveShadow = true;
      scene.add(curb);
    }
  }
  const rightStart = 2, rightEnd = rightStart + TRACK_ARC_STEPS - 1;
  const leftStart = rightEnd + 2, leftEnd = leftStart + TRACK_FINISH_ARC_STEPS - 1;
  arc(rightStart, rightEnd, { x: TRACK_L, z: 0 });
  arc(leftStart, leftEnd, { x: -TRACK_L, z: 0 });
}

function makeCheckerTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const n = 8, cell = c.width / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#4a4056";
    ctx.fillRect(x * cell, y * cell, cell, cell);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}

function buildStartFinishLines() {
  const mat = new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.6 });
  function line(x, z, angle) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_WIDTH - 0.6, 3), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -angle;
    m.position.set(x, 0.025, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  const p0 = TRACK_WAYPOINTS[0], p1 = TRACK_WAYPOINTS[1];
  line(p0.x, p0.z, Math.atan2(p1.x - p0.x, p1.z - p0.z));

  const end = pointAtDistance(TRACK_LEN - 3);
  line(end.x, end.z, end.angle);
}

// Banner kain polos untuk gerbang START (teks statis, tidak perlu bahasa).
function buildStartGate() {
  const p0 = TRACK_WAYPOINTS[0], p1 = TRACK_WAYPOINTS[1];
  const angle = Math.atan2(p1.x - p0.x, p1.z - p0.z);
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ff8fb8"; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 60px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("START", 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  addGateFrame(p0.x + Math.sin(angle) * 9, p0.z + Math.cos(angle) * 9, angle, tex);
}

// Dua tiang + banner di atas jalan. rotation.y = angle + PI supaya sisi depan
// banner (teks tidak cermin) menghadap mobil yang DATANG.
function addGateFrame(x, z, angle, bannerTex) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const poleGeo = new THREE.CylinderGeometry(0.28, 0.32, 6.5, 10);
  [-6.2, 6.2].forEach((px) => {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(px, 3.25, 0);
    pole.castShadow = true;
    group.add(pole);
  });
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(12.8, 3.2),
    new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })
  );
  banner.position.set(0, 5.4, 0);
  group.add(banner);
  group.position.set(x, 0, z);
  group.rotation.y = angle + Math.PI;
  scene.add(group);
  return group;
}

// =====================================================================
// SECTION 4 — STASIUN PORTOFOLIO (gerbang + pad cahaya + bilik di tepi jalan)
// =====================================================================

function drawStationBanner(st) {
  const ctx = st.canvas.getContext("2d"), W = 512, H = 128;
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.fillStyle = st.color;
  ctx.fillRect(0, 0, W, H);
  const cs = 16;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let r = 0; r < H / cs; r++) for (let c = 0; c < 2; c++) {
    if ((r + c) % 2 === 0) {
      ctx.fillRect(c * cs, r * cs, cs, cs);
      ctx.fillRect(W - (c + 1) * cs, r * cs, cs, cs);
    }
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 6;
  ctx.fillStyle = "#ffffff";
  ctx.font = "62px sans-serif";
  ctx.fillText(st.emoji, 88, 68);

  const text = T().stations[st.key].tag;
  let size = 60;
  while (size > 24) {
    ctx.font = `700 ${size}px "Baloo 2", sans-serif`;
    if (ctx.measureText(text).width <= 300) break;
    size -= 4;
  }
  ctx.fillText(text, 296, 70);
  st.tex.needsUpdate = true;
}

function redrawStationBanners() {
  STATIONS.forEach(drawStationBanner);
}

function makeEmojiTexture(emoji) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "92px sans-serif";
  ctx.fillText(emoji, 64, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function buildStations() {
  const n = STATION_DEFS.length;
  const sFirst = 70, sLast = TRACK_LEN - 22;

  STATION_DEFS.forEach((def, i) => {
    const s = sFirst + (sLast - sFirst) * (i / (n - 1));
    const p = pointAtDistance(s);
    const st = Object.assign({}, def, { index: i, s, x: p.x, z: p.z, angle: p.angle, armed: true });

    // --- Gerbang dengan banner (teks dari bahasa aktif, digambar ulang saat bahasa berganti) ---
    st.canvas = document.createElement("canvas");
    st.canvas.width = 512; st.canvas.height = 128;
    st.tex = new THREE.CanvasTexture(st.canvas);
    st.tex.encoding = THREE.sRGBEncoding;
    drawStationBanner(st);
    addGateFrame(st.x, st.z, st.angle, st.tex);

    // --- Pad cahaya di aspal + tiang cahaya yang terlihat dari jauh ---
    st.ringMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    st.ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.4, 40), st.ringMat);
    st.ring.rotation.x = -Math.PI / 2;
    st.ring.position.set(st.x, 0.06, st.z);
    scene.add(st.ring);

    st.discMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), st.discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(st.x, 0.055, st.z);
    scene.add(disc);

    st.beamMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 34, 24, 1, true), st.beamMat);
    beam.position.set(st.x, 17, st.z);
    scene.add(beam);

    // --- Bilik kecil di tepi jalan, bergantian kiri/kanan, menghadap jalan ---
    const side = i % 2 === 0 ? 1 : -1;
    const latX = Math.cos(st.angle) * side, latZ = -Math.sin(st.angle) * side;
    const bx = st.x + latX * 17, bz = st.z + latZ * 17;
    buildBooth(st, bx, bz, Math.atan2(-latX, -latZ));
    CIRCLE_COLLIDERS.push({ x: bx, z: bz, r: 6.5 });
    st.boothX = bx; st.boothZ = bz;

    STATIONS.push(st);
  });
}

function buildBooth(st, x, z, rotY) {
  const g = new THREE.Group();
  const baseCol = new THREE.Color(st.color);
  const base = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 7), new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.7 }));
  base.position.y = 2.5;
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 3.2, 4),
    new THREE.MeshStandardMaterial({ color: baseCol.clone().multiplyScalar(0.75), roughness: 0.8 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.6;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  door.position.set(2.6, 1.5, 3.55);
  g.add(door);

  const icon = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({ map: makeEmojiTexture(st.emoji), transparent: true })
  );
  icon.position.set(-1.2, 2.7, 3.55);
  g.add(icon);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
}

function updateStationAnimations(t) {
  STATIONS.forEach((st, i) => {
    const k = 1 + 0.07 * Math.sin(t * 3 + i);
    st.ring.scale.set(k, k, 1);
    st.ringMat.opacity = 0.65 + 0.3 * Math.sin(t * 3 + i);
  });
}

function markStationVisited(st) {
  const col = new THREE.Color(PALETTE.visited);
  st.ringMat.color.copy(col);
  st.discMat.color.copy(col);
  st.beamMat.color.copy(col);
}

// Pad "aktif kembali" setelah mobil menjauh, supaya kartu tidak terbuka berulang
// saat mobil masih berada di atas pad.
function checkStations() {
  if (!started || modalOpen) return;
  for (const st of STATIONS) {
    const d = Math.hypot(carState.x - st.x, carState.z - st.z);
    if (st.armed && d < 9) {
      st.armed = false;
      openStation(st.index);
      return;
    }
    if (!st.armed && d > 24) st.armed = true;
  }
}

// =====================================================================
// SECTION 5 — DEKORASI DUNIA (danau, dinding batu, pohon, awan)
// =====================================================================

const LAKE = { x: 0, z: -170, r: 38 };

function buildLake() {
  const mat = new THREE.MeshStandardMaterial({ color: PALETTE.water, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.92 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 32), mat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(LAKE.x, 0.05, LAKE.z);
  scene.add(lake);
  CIRCLE_COLLIDERS.push({ x: LAKE.x, z: LAKE.z, r: LAKE.r + 2 });
}

// Dinding batu tepat di garis batas dunia (batas posisi mobil ditegakkan lewat clamp).
function buildBoundaryWalls() {
  const perSide = 66, count = perSide * 4;
  const mesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0xa8789e, roughness: 0.95, flatShading: true }),
    count
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  function rock(x, z) {
    const sc = 7 + Math.random() * 9;
    dummy.position.set(x, sc * 0.42, z);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    dummy.scale.set(sc, sc * (0.9 + Math.random() * 0.4), sc);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx++, dummy.matrix);
  }
  const B = WORLD_HALF;
  for (let i = 0; i < perSide; i++) {
    const t = (i / (perSide - 1)) * 2 - 1;
    const j = (Math.random() - 0.5) * 9;
    rock(t * B + j, -B + j * 0.4);
    rock(t * B + j, B + j * 0.4);
    rock(-B + j * 0.4, t * B + j);
    rock(B + j * 0.4, t * B + j);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
}

// Pohon massal lewat InstancedMesh, tanpa collider per pohon (menjaga performa mobile).
function buildTrees() {
  const count = 170;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 1 }), count);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 6, 8), new THREE.MeshStandardMaterial({ color: 0x3fa86b, roughness: 0.9, flatShading: true }), count);
  trunks.castShadow = true; crowns.castShadow = true;
  const dummy = new THREE.Object3D();
  let placed = 0, attempts = 0;
  while (placed < count && attempts < count * 40) {
    attempts++;
    const x = (Math.random() * 2 - 1) * (WORLD_HALF - 26);
    const z = (Math.random() * 2 - 1) * (WORLD_HALF - 26);
    if (nearestOnTrack(x, z).d < TRACK_HALF_WIDTH + 14) continue;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 8) continue;
    if (STATIONS.some((st) => Math.hypot(x - st.boothX, z - st.boothZ) < 12)) continue;
    const sc = 0.8 + Math.random() * 0.9;
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.position.set(x, 1.2 * sc, z);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, 5 * sc, z);
    dummy.updateMatrix();
    crowns.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  trunks.count = placed; crowns.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  scene.add(trunks);
  scene.add(crowns);
}

function buildClouds() {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const blobs = 3 + Math.floor(Math.random() * 3);
    for (let b = 0; b < blobs; b++) {
      const r = 5 + Math.random() * 5;
      const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
      blob.position.set((b - blobs / 2) * 7, Math.random() * 2, (Math.random() - 0.5) * 5);
      blob.scale.y = 0.65;
      g.add(blob);
    }
    g.position.set((Math.random() * 2 - 1) * WORLD_HALF, 70 + Math.random() * 30, (Math.random() * 2 - 1) * WORLD_HALF);
    scene.add(g);
    clouds.push({ group: g, speed: 1.5 + Math.random() * 2.5 });
  }
}

function updateClouds(dt) {
  clouds.forEach((c) => {
    c.group.position.x += c.speed * dt;
    if (c.group.position.x > WORLD_HALF + 40) c.group.position.x = -WORLD_HALF - 40;
  });
}

// =====================================================================
// SECTION 6 — SUARA (Web Audio API, disintesis; tanpa file audio)
// =====================================================================

let audioCtx = null;

function ensureAudioContext() {
  // Harus dipanggil dari gesture pengguna asli (klik/tap/tombol) agar autoplay diizinkan.
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    } else if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  } catch (e) { /* tanpa audio, game tetap jalan */ }
}

function playTone(freq, start, dur, type, peak) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak || 0.15, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function playChime() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, now + i * 0.1, 0.28, "triangle", 0.12));
}

// =====================================================================
// SECTION 7 — MOBIL (geometry primitif)
// =====================================================================

function buildCar() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3fcdb6, roughness: 0.3, metalness: 0.35, envMapIntensity: 0.6 });
  if (carEnvMap) bodyMat.envMap = carEnvMap;
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.2, metalness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 4.2), bodyMat);
  body.position.y = 0.75;
  body.castShadow = true; body.receiveShadow = true;
  group.add(body);

  // spatbor bulat + roda
  const fenderGeo = new THREE.SphereGeometry(0.58, 12, 10);
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f1b1f, roughness: 0.9 });
  [[-1.25, -1.3], [1.25, -1.3], [-1.25, 1.3], [1.25, 1.3]].forEach(([x, z]) => {
    const fender = new THREE.Mesh(fenderGeo, bodyMat);
    fender.position.set(x, 0.62, z);
    fender.scale.set(0.62, 0.85, 0.95);
    fender.castShadow = true;
    group.add(fender);
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.46, z);
    wheel.castShadow = true;
    group.add(wheel);
    const hub = new THREE.Mesh(hubGeo, chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x + (x > 0 ? 0.01 : -0.01), 0.46, z);
    group.add(hub);
  });

  const rocker = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.14, 4.22), chrome);
  rocker.position.y = 0.24;
  group.add(rocker);

  // bumper krom depan & belakang
  const bumperGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.55, 12);
  const fb = new THREE.Mesh(bumperGeo, chrome);
  fb.rotation.z = Math.PI / 2;
  fb.position.set(0, 0.4, -2.08);
  group.add(fb);
  const rb = fb.clone();
  rb.position.z = 2.08;
  group.add(rb);

  // atap membulat + kaca
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 2.5, 16, 1, false, 0, Math.PI), bodyMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(1, 0.8, 1);
  roof.position.set(0, 1.18, -0.05);
  roof.castShadow = true;
  group.add(roof);

  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe4ea, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75 });
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.68), glassMat);
  windshield.position.set(0, 1.48, -1.18);
  windshield.rotation.x = -0.32;
  group.add(windshield);
  const rearWin = windshield.clone();
  rearWin.position.z = 0.92;
  rearWin.rotation.x = 0.32;
  group.add(rearWin);
  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.6), glassMat);
    sw.position.set(1.07 * side, 1.48, -0.13);
    sw.rotation.y = Math.PI / 2;
    group.add(sw);
  });

  // lampu depan & belakang
  [-1, 1].forEach((side) => {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfff2a8, emissiveIntensity: 0.5 }));
    head.position.set(0.85 * side, 0.9, -2.12);
    group.add(head);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0xff4d4d, emissive: 0xff4d4d, emissiveIntensity: 0.6 }));
    tail.position.set(0.92 * side, 0.85, 2.1);
    group.add(tail);
  });

  scene.add(group);
  return group;
}

// =====================================================================
// SECTION 8 — FISIKA & KOLISI (2D top-down, sumbu x/z)
// =====================================================================

function initCarState() {
  const p0 = TRACK_WAYPOINTS[0], p1 = TRACK_WAYPOINTS[1];
  carState = {
    x: p0.x, z: p0.z,
    heading: Math.atan2(p1.x - p0.x, p1.z - p0.z),
    speed: 0, maxSpeed: 24, maxReverse: -9, accel: 16, decel: 20, turnRate: 2.4,
  };
}

function resolveCollisions(nx, nz) {
  const CAR_R = 1.5;
  let x = nx, z = nz;
  for (const c of CIRCLE_COLLIDERS) {
    const dx = x - c.x, dz = z - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c.r + CAR_R;
    if (dist < minDist && dist > 0.0001) {
      x += (dx / dist) * (minDist - dist);
      z += (dz / dist) * (minDist - dist);
    }
  }
  const m = WORLD_HALF - 4;
  return { x: Math.max(-m, Math.min(m, x)), z: Math.max(-m, Math.min(m, z)) };
}

// Selama freeRoam=false mobil dijepit dalam koridor lintasan.
function applyRouteLock(x, z) {
  if (freeRoam) return { x, z };
  const n = nearestOnTrack(x, z);
  if (n.d > TRACK_HALF_WIDTH) {
    const k = TRACK_HALF_WIDTH / n.d;
    return { x: n.cx + (x - n.cx) * k, z: n.cz + (z - n.cz) * k };
  }
  return { x, z };
}

function updatePhysics(dt) {
  if (!started || modalOpen) { carState.speed = 0; return; }

  const throttle = getThrottleAxis();
  if (Math.abs(throttle) > 0.04) {
    carState.speed += carState.accel * dt * throttle;
  } else if (carState.speed > 0) {
    carState.speed = Math.max(0, carState.speed - carState.decel * dt);
  } else {
    carState.speed = Math.min(0, carState.speed + carState.decel * dt);
  }
  carState.speed = Math.max(carState.maxReverse, Math.min(carState.maxSpeed, carState.speed));

  const speedRatio = Math.max(0.2, Math.abs(carState.speed) / carState.maxSpeed);
  const turnSign = carState.speed >= 0 ? 1 : -1;
  if (Math.abs(carState.speed) > 0.05) {
    carState.heading += getSteerAxis() * carState.turnRate * speedRatio * turnSign * dt;
  }

  const nx = carState.x + Math.sin(carState.heading) * carState.speed * dt;
  const nz = carState.z + Math.cos(carState.heading) * carState.speed * dt;
  const resolved = resolveCollisions(nx, nz);
  const guided = applyRouteLock(resolved.x, resolved.z);
  carState.x = guided.x;
  carState.z = guided.z;

  carGroup.position.set(carState.x, 0, carState.z);
  carGroup.rotation.y = carState.heading;
}

function teleportCar(x, z, heading) {
  carState.x = x; carState.z = z; carState.heading = heading; carState.speed = 0;
  carGroup.position.set(x, 0, z);
  carGroup.rotation.y = heading;
  snapChaseCam();
}

// =====================================================================
// SECTION 9 — KAMERA CHASE CAM
// =====================================================================

function snapChaseCam() {
  const p = CAM_PRESETS[camPresetIndex];
  const dx = Math.sin(carState.heading), dz = Math.cos(carState.heading);
  camCurrent.set(carState.x - dx * p.dist, p.height, carState.z - dz * p.dist);
  camTargetCurrent.set(carState.x + dx * p.look, 1.2, carState.z + dz * p.look);
  camera.position.copy(camCurrent);
  camera.lookAt(camTargetCurrent);
}

function updateChaseCam(dt) {
  const p = CAM_PRESETS[camPresetIndex];
  const dx = Math.sin(carState.heading), dz = Math.cos(carState.heading);
  const desired = new THREE.Vector3(carState.x - dx * p.dist, p.height, carState.z - dz * p.dist);
  const desiredTarget = new THREE.Vector3(carState.x + dx * p.look, 1.2, carState.z + dz * p.look);
  const k = 1 - Math.exp(-6 * dt);
  camCurrent.lerp(desired, k);
  camTargetCurrent.lerp(desiredTarget, k);
  camera.position.copy(camCurrent);
  camera.lookAt(camTargetCurrent);
}

function cycleCamPreset() {
  camPresetIndex = (camPresetIndex + 1) % CAM_PRESETS.length;
  refreshStaticTexts();
}

// =====================================================================
// SECTION 10 — INPUT (KEYBOARD DIGITAL + JOYSTICK ANALOG SENTUH)
// =====================================================================
// Keyboard tetap digital lewat `keys`; joystick analog memberi nilai kontinu -1..1.
// Fisika membaca keduanya lewat getThrottleAxis()/getSteerAxis().

const joystick = { active: false, steerRaw: 0, throttleRaw: 0 };

function getThrottleAxis() {
  return joystick.active ? joystick.throttleRaw : ((keys.forward ? 1 : 0) - (keys.backward ? 1 : 0));
}
function getSteerAxis() {
  // Knob ke kanan (steerRaw > 0) harus membelokkan mobil ke kanan.
  return joystick.active ? -joystick.steerRaw : ((keys.left ? 1 : 0) - (keys.right ? 1 : 0));
}

let resetJoystickFn = null;

function initJoystick() {
  const base = $("joystick-base"), knob = $("joystick-knob");
  if (!base || !knob) return;
  const MAX_RADIUS = 44;
  let pointerId = null, rect = null;

  function setKnob(dx, dy) { knob.style.transform = `translate(${dx}px, ${dy}px)`; }
  function update(cx, cy) {
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) { dx *= MAX_RADIUS / dist; dy *= MAX_RADIUS / dist; }
    setKnob(dx, dy);
    joystick.steerRaw = dx / MAX_RADIUS;
    joystick.throttleRaw = -dy / MAX_RADIUS;
  }
  function reset() {
    pointerId = null;
    joystick.active = false; joystick.steerRaw = 0; joystick.throttleRaw = 0;
    setKnob(0, 0);
  }
  resetJoystickFn = reset;

  // Pointer Events: satu set listener untuk sentuhan HP dan drag mouse; setPointerCapture
  // menjaga drag tetap terlacak walau jari keluar dari lingkaran.
  base.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    ensureAudioContext();
    pointerId = e.pointerId;
    rect = base.getBoundingClientRect();
    joystick.active = true;
    base.setPointerCapture(pointerId);
    update(e.clientX, e.clientY);
  });
  base.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId) return;
    e.preventDefault();
    update(e.clientX, e.clientY);
  });
  const end = (e) => { if (e.pointerId === pointerId) reset(); };
  base.addEventListener("pointerup", end);
  base.addEventListener("pointercancel", end);
}

function releaseAllInput() {
  keys.forward = keys.backward = keys.left = keys.right = false;
  if (resetJoystickFn) resetJoystickFn();
}

function initInput() {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "escape") { closeStation(); closeMenu(); return; }
    if (!started || modalOpen) return;
    switch (k) {
      case "arrowup": case "w": keys.forward = true; e.preventDefault(); break;
      case "arrowdown": case "s": keys.backward = true; e.preventDefault(); break;
      case "arrowleft": case "a": keys.left = true; e.preventDefault(); break;
      case "arrowright": case "d": keys.right = true; e.preventDefault(); break;
      case "c": cycleCamPreset(); break;
      case "m": openMenu(); break;
    }
  });
  window.addEventListener("keyup", (e) => {
    switch (e.key.toLowerCase()) {
      case "arrowup": case "w": keys.forward = false; break;
      case "arrowdown": case "s": keys.backward = false; break;
      case "arrowleft": case "a": keys.left = false; break;
      case "arrowright": case "d": keys.right = false; break;
    }
  });
  window.addEventListener("blur", releaseAllInput);

  initJoystick();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// =====================================================================
// SECTION 11 — UI: BAHASA, HUD, KARTU STASIUN, MENU
// =====================================================================

let toastTimer = null;
function showToast(text, ms) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), ms || 4000);
}

function setLang(lang) {
  currentLang = lang;
  document.documentElement.lang = T().ui.htmlLang;
  refreshStaticTexts();
  redrawStationBanners();
  if (modalOpen && activeStation >= 0) renderStationCard(activeStation);
  if ($("menu-screen").classList.contains("active")) renderMenu();
}

function refreshStaticTexts() {
  const ui = T().ui;
  $("lang-btn-label").textContent = ui.langBtn;
  $("st-lang-label").textContent = ui.langBtn;
  $("menu-btn-label").textContent = ui.menu;
  $("cam-btn-label").textContent = ui.cam[camPresetIndex];
  $("speed-label").textContent = ui.speed;
  $("loading-text").textContent = ui.loading;
  $("menu-title").textContent = ui.menu;
  $("menu-hint").textContent = ui.menuHint;
  $("menu-close").textContent = ui.menuClose;
  $("st-x").setAttribute("aria-label", ui.close);
  updateRouteStatus();
}

function updateRouteStatus() {
  const el = $("route-status");
  if (!started) { el.classList.remove("show"); return; }
  const ui = T().ui, n = STATIONS.length;
  if (visited.size >= n) {
    el.textContent = ui.allDone;
  } else {
    const next = STATIONS.find((st) => !visited.has(st.index));
    el.textContent = `➡ ${ui.next}: ${next.emoji} ${T().stations[next.key].title} (${visited.size}/${n})`;
  }
  el.classList.add("show");
}

function updateHUD() {
  $("speed-bar-fill").style.width = Math.max(0, (carState.speed / carState.maxSpeed) * 100) + "%";
}

// --- Kartu stasiun ---
function renderBlock(b) {
  let el;
  switch (b.t) {
    case "p":
      el = document.createElement("p"); el.textContent = b.v; break;
    case "h":
      el = document.createElement("h3"); el.textContent = b.v; break;
    case "ul":
      el = document.createElement("ul");
      b.v.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; el.appendChild(li); });
      break;
    case "tags":
      el = document.createElement("div"); el.className = "chips";
      b.v.forEach((txt) => { const s = document.createElement("span"); s.className = "chip"; s.textContent = txt; el.appendChild(s); });
      break;
    case "facts":
      el = document.createElement("div"); el.className = "facts";
      b.v.forEach(([num, label]) => {
        const f = document.createElement("div"); f.className = "fact";
        const bb = document.createElement("b"); bb.textContent = num;
        const sp = document.createElement("span"); sp.textContent = label;
        f.appendChild(bb); f.appendChild(sp); el.appendChild(f);
      });
      break;
    case "job": {
      el = document.createElement("div"); el.className = "job";
      const role = document.createElement("div"); role.className = "job-role";
      role.appendChild(document.createTextNode(b.role + " · "));
      const org = document.createElement("span"); org.className = "job-org"; org.textContent = b.org;
      role.appendChild(org);
      const meta = document.createElement("div"); meta.className = "job-meta";
      meta.textContent = `${b.period} · ${b.place}`;
      el.appendChild(role); el.appendChild(meta);
      if (b.bullets && b.bullets.length) {
        const ul = document.createElement("ul");
        b.bullets.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; ul.appendChild(li); });
        el.appendChild(ul);
      }
      break;
    }
    case "links":
      el = document.createElement("div"); el.className = "links";
      b.v.forEach((l) => {
        const a = document.createElement("a");
        a.href = l.url; a.textContent = l.label;
        if (/^https?:/.test(l.url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        el.appendChild(a);
      });
      break;
  }
  return el;
}

function renderStationCard(i) {
  const st = STATIONS[i], txt = T().stations[st.key], ui = T().ui;
  const badge = $("st-badge");
  badge.textContent = st.emoji;
  badge.style.background = st.color;
  $("st-step").textContent = ui.step(i + 1, STATIONS.length);
  $("st-title").textContent = txt.title;

  const media = $("st-media");
  media.innerHTML = "";
  if (st.img) {
    const img = document.createElement("img");
    img.src = st.img; img.alt = txt.title; img.loading = "lazy";
    if (st.imgClass) img.className = st.imgClass;
    media.appendChild(img);
  }

  const body = $("st-body");
  body.innerHTML = "";
  txt.blocks.forEach((b) => { const el = renderBlock(b); if (el) body.appendChild(el); });
  if (st.tech) {
    const chips = document.createElement("div");
    chips.className = "chips tech";
    st.tech.forEach((t) => { const s = document.createElement("span"); s.className = "chip"; s.textContent = t; chips.appendChild(s); });
    body.appendChild(chips);
  }
  $("st-close").textContent = st.finish ? ui.contFinish : ui.cont;
  $("station-card").scrollTop = 0;
}

function openStation(i) {
  closeMenu();
  const st = STATIONS[i];
  modalOpen = true;
  activeStation = i;
  releaseAllInput();
  if (!visited.has(i)) { visited.add(i); markStationVisited(st); }
  renderStationCard(i);
  $("station-screen").classList.add("active");
  document.body.classList.add("modal-open");
  playChime();
  updateRouteStatus();
}

function closeStation() {
  if (!modalOpen) return;
  $("station-screen").classList.remove("active");
  document.body.classList.remove("modal-open");
  modalOpen = false;
  const st = STATIONS[activeStation];
  activeStation = -1;
  if (st && st.finish && !freeRoam) {
    freeRoam = true;
    showToast(T().ui.free, 5000);
  }
}

// --- Menu loncat bagian ---
function renderMenu() {
  const list = $("menu-list");
  list.innerHTML = "";
  const ui = T().ui;

  const startBtn = document.createElement("button");
  startBtn.type = "button"; startBtn.className = "menu-item";
  startBtn.innerHTML = '<span class="mi-emoji">🚦</span>';
  const sl = document.createElement("span"); sl.textContent = ui.menuStart;
  startBtn.appendChild(sl);
  startBtn.addEventListener("click", () => { closeMenu(); goToStart(); });
  list.appendChild(startBtn);

  STATIONS.forEach((st) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "menu-item" + (visited.has(st.index) ? " visited" : "");
    const em = document.createElement("span"); em.className = "mi-emoji"; em.textContent = st.emoji;
    const lb = document.createElement("span"); lb.textContent = T().stations[st.key].title;
    b.appendChild(em); b.appendChild(lb);
    if (visited.has(st.index)) {
      const ck = document.createElement("span"); ck.className = "mi-check"; ck.textContent = "✓";
      b.appendChild(ck);
    }
    b.addEventListener("click", () => jumpToStation(st.index));
    list.appendChild(b);
  });
}

function openMenu() {
  if (!started || modalOpen) return;
  releaseAllInput();
  renderMenu();
  $("menu-screen").classList.add("active");
  document.body.classList.add("modal-open");
}

function closeMenu() {
  if (!$("menu-screen").classList.contains("active")) return;
  $("menu-screen").classList.remove("active");
  if (!modalOpen) document.body.classList.remove("modal-open");
}

function jumpToStation(i) {
  const st = STATIONS[i];
  const p = pointAtDistance(st.s - 16);
  closeMenu();
  teleportCar(p.x, p.z, p.angle);
  st.armed = false;
  openStation(i);
}

function goToStart() {
  const p0 = TRACK_WAYPOINTS[0], p1 = TRACK_WAYPOINTS[1];
  teleportCar(p0.x, p0.z, Math.atan2(p1.x - p0.x, p1.z - p0.z));
  STATIONS.forEach((st) => { st.armed = true; });
}

function toggleLang() {
  ensureAudioContext();
  setLang(currentLang === "id" ? "en" : "id");
}

// --- Layar pilih bahasa (layar awal, tanpa kata sandi) ---
function startGame(lang) {
  setLang(lang);
  ensureAudioContext();
  $("lang-screen").classList.remove("active");
  started = true;
  updateRouteStatus();
  showToast(IS_TOUCH ? T().ui.hintTouch : T().ui.hintDesktop, 7000);
}

function initUI() {
  document.querySelectorAll(".lang-choice").forEach((btn) => {
    btn.addEventListener("click", () => startGame(btn.getAttribute("data-lang")));
  });
  $("lang-btn").addEventListener("click", toggleLang);
  $("st-lang").addEventListener("click", toggleLang);
  $("menu-btn").addEventListener("click", openMenu);
  $("cam-btn").addEventListener("click", cycleCamPreset);
  $("st-close").addEventListener("click", closeStation);
  $("st-x").addEventListener("click", closeStation);
  $("menu-close").addEventListener("click", closeMenu);
  // klik di area gelap di luar kartu menutup kartu/menu
  $("station-screen").addEventListener("click", (e) => { if (e.target.id === "station-screen") closeStation(); });
  $("menu-screen").addEventListener("click", (e) => { if (e.target.id === "menu-screen") closeMenu(); });

  refreshStaticTexts();
  $("lang-screen").classList.add("active");
}

// =====================================================================
// SECTION 12 — LOOP UTAMA & BOOTSTRAP
// =====================================================================

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  updatePhysics(dt);
  updateChaseCam(dt);
  updateHUD();
  checkStations();
  updateStationAnimations(t);
  updateClouds(dt);

  renderer.render(scene, camera);
}

function init() {
  // Three.js dimuat dari CDN; beri pesan jelas kalau gagal dimuat (mis. offline).
  if (typeof THREE === "undefined") {
    $("loading-text").textContent = "Three.js gagal dimuat — periksa koneksi internet lalu muat ulang. / Failed to load Three.js — check your connection and reload.";
    return;
  }

  clock = new THREE.Clock();
  initRenderer();
  initScene();
  initProceduralEnvMap();
  initLights();
  buildGround();
  buildLake();
  buildBoundaryWalls();
  buildRaceTrack();
  buildStations();
  buildTrees();
  buildClouds();

  carGroup = buildCar();
  initCarState();
  carGroup.position.set(carState.x, 0, carState.z);
  carGroup.rotation.y = carState.heading;
  snapChaseCam();

  initInput();
  initUI();

  // Font Baloo 2 dimuat async dari Google Fonts: gambar ulang banner setelah siap.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawStationBanners);

  $("loading-screen").classList.add("hidden");
  animate();
}

window.addEventListener("DOMContentLoaded", init);
