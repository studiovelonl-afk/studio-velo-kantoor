import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { initTasksPanel } from "./tasks-panel.js";

const STORE = "studio-velo-kantoor-v4";
const DEPTS = {
  Websites: { color: 0x22d3ee, css: "#22d3ee", x: -11.4, z: -8.6, w: 8.6, d: 6.4 },
  SnelScan: { color: 0x38bdf8, css: "#38bdf8", x: 0, z: -8.6, w: 8.6, d: 6.4 },
  Beveiliging: { color: 0xfb7185, css: "#fb7185", x: 11.4, z: -8.6, w: 8.6, d: 6.4 },
  "Backend QA": { color: 0xa78bfa, css: "#a78bfa", x: -11.4, z: 0.1, w: 8.6, d: 6.4 },
  Legacy: { color: 0xfbbf24, css: "#fbbf24", x: 11.4, z: 0.1, w: 8.6, d: 6.4 },
  Leadgeneratie: { color: 0x34d399, css: "#34d399", x: -11.4, z: 8.8, w: 8.6, d: 6.4 },
  Directie: { color: 0xf59e0b, css: "#f59e0b", x: 5.8, z: 8.8, w: 13.2, d: 6.6 }
};

const PEOPLE = [
  { name:"Bouwer", role:"Websitebouw", dept:"Websites", x:-13.3, z:-10.1, shirt:0x2f8f6b, task:"Pagina- of Plus-blueprint",
    steps:["Pakket kiezen: Pagina €349 / Plus €549","Mobiele indeling nalopen","Opleverchecklist lokaal houden"],
    draft:`CONCEPT · niet verstuurd.\n\nWEBSITES · Studio Velo\nPakketten: Pagina €349 · Plus €549 · Onderhoud €29/mnd\nNog geen echte klant. Omzet blijft €0.` },
  { name:"Pen", role:"Tekst", dept:"Websites", x:-9.5, z:-8.5, shirt:0x2f8f6b, task:"Eerlijke paginatekst",
    steps:["Kop zonder verzonnen claims","Diensten in eigen woorden","Contactregel zonder nep-reviews"],
    draft:`CONCEPT · niet verstuurd.\n\nTEKST · [vak] in [plaats]\nGeen verzonnen reviews. Niets wordt geplaatst.` },
  { name:"Poster", role:"Onderhoud", dept:"Websites", x:-13.3, z:-7.1, shirt:0x2f8f6b, task:"Onderhoud €29/mnd beschrijven",
    steps:["Kleine wijzigingen afbakenen","Wat niet in onderhoud zit","Maandstatus op €0 houden"],
    draft:`CONCEPT · niet verstuurd.\n\nONDERHOUD · €29 per maand\nAlleen kleine tekst- of fotowijzigingen. Geen betaling ontvangen.` },
  { name:"Speur", role:"SnelScan", dept:"SnelScan", x:-1.9, z:-10.1, shirt:0x3d7dff, task:"SnelScan €29 intern nalopen",
    steps:["Vindbaarheid checken","Contact op mobiel checken","Korte verbeterpunten"],
    draft:`CONCEPT · niet verstuurd.\n\nSNELSCAN · €29\nLokale checklist. Geen externe scan van andermans site.` },
  { name:"Scan", role:"Rapport", dept:"SnelScan", x:1.9, z:-7.1, shirt:0x3d7dff, task:"Scanrapport zonder cijfers te verzinnen",
    steps:["Bevindingen scheiden van aannames","Geen nep-scores van klanten","Rapport lokaal houden"],
    draft:`CONCEPT · niet verstuurd.\n\nSCANRAPPORT\nAlleen eigen waarneming. Omzet blijft €0.` },
  { name:"Slot", role:"Headers", dept:"Beveiliging", x:9.5, z:-10.1, shirt:0x9f1239, task:"Security headers nalopen",
    steps:["CSP, nosniff en frame-opties","Referrer- en Permissions-Policy","Advies zonder live aanvalsscan"],
    draft:`CONCEPT · niet verstuurd.\n\nBEVEILIGING · Quickscan & Hardening Basis €349\nAlleen lokale headeranalyse.` },
  { name:"Harnas", role:".env hardening", dept:"Beveiliging", x:13.3, z:-7.1, shirt:0x9f1239, task:".env versleutelen en gitignore",
    steps:["Plaintext .env uit git houden","AES-256-GCM envelop controleren","Sleutel niet in de repo"],
    draft:`CONCEPT · niet verstuurd.\n\n.env HARDENING\nVersleutel met VELO_ENV_KEY. Toon nooit geheime waarden.` },
  { name:"Tester", role:"API-tests", dept:"Backend QA", x:-13.3, z:-1.4, shirt:0x6d28d9, task:"Backend Test- & Stabiliteitspakket €695",
    steps:["Health en office/state","Taken-validatie","Headers-check endpoint"],
    draft:`CONCEPT · niet verstuurd.\n\nBACKEND QA · €695\nTests draaien lokaal. Geen productiegegevens.` },
  { name:"Stabiel", role:"Stabiliteit", dept:"Backend QA", x:-9.5, z:1.5, shirt:0x6d28d9, task:"Foutpaden en 404/405",
    steps:["Validatiefouten","Methode niet toegestaan","Statische fallback controleren"],
    draft:`CONCEPT · niet verstuurd.\n\nSTABILITEIT\nAPI moet nette fouten geven. Omzet blijft €0.` },
  { name:"Erf", role:"Legacy-intake", dept:"Legacy", x:9.5, z:-1.4, shirt:0xb45309, task:"Legacy alleen op offerte",
    steps:["Huidige stack beschrijven","Risico's zonder beloftes","Offertepad kiezen"],
    draft:`CONCEPT · niet verstuurd.\n\nLEGACY MODERNISERING · op offerte\nGeen vaste prijs verzinnen.` },
  { name:"Modern", role:"Modernisering", dept:"Legacy", x:13.3, z:1.5, shirt:0xb45309, task:"Migratieplan als concept",
    steps:["Kleine eerste stap","Testdekking","Livegang alleen na akkoord"],
    draft:`CONCEPT · niet verstuurd.\n\nMODERNISERINGSPLAN\nNog geen opdracht. Niets wordt verstuurd.` },
  { name:"Werv", role:"Outreach", dept:"Leadgeneratie", x:-13.3, z:7.3, shirt:0x047857, task:"Outreachconcept controleren",
    steps:["Korte openingsmail","Waarde zonder nepclaims","Niet versturen"],
    draft:`CONCEPT · niet verstuurd.\n\nOUTREACH\nPakket Pagina €349. Geen echte klantnaam. Niets de deur uit.` },
  { name:"Volger", role:"Opvolging", dept:"Leadgeneratie", x:-9.5, z:10.3, shirt:0x047857, task:"Opvolgconcept klaarzetten",
    steps:["Opvolgmoment","Vriendelijke herinnering","Status lokaal"],
    draft:`CONCEPT · niet verstuurd.\n\nOPVOLGING\nLeads blijven 0 tot er echte reactie is.` },
  { name:"Bieder", role:"Offerte", dept:"Directie", x:2.4, z:7.4, shirt:0x1d3a66, task:"Offerteconcept klaarzetten",
    steps:["Pakket uit de catalogus","Scope zonder extra beloftes","Niet versturen"],
    draft:`CONCEPT · niet verstuurd.\n\nOFFERTE\nPagina €349 · Plus €549 · Onderhoud €29/mnd · SnelScan €29 · Hardening €349 · Backend QA €695 · Legacy op offerte.\nOmzet blijft €0.` },
  { name:"Reken", role:"Factuur", dept:"Directie", x:6.0, z:10.2, shirt:0x1d3a66, task:"Financiële controle",
    steps:["Catalogusprijzen","Btw alleen als rekenvoorbeeld","Ontvangen €0"],
    draft:`CONCEPT · niet verstuurd.\n\nFINANCIEEL\nOntvangen: €0\nOpenstaand: €0\nOmzet blijft €0 tot er echt betaald is.` },
  { name:"Kluis", role:"Verslagen", dept:"Directie", x:9.6, z:7.4, shirt:0x1d3a66, task:"Kluisarchief bijhouden",
    steps:["Nieuwe verslagen innemen","Dagverslag bijwerken","Archief controleren"],
    draft:`CONCEPT · niet verstuurd.\n\nKLUIS · alleen lokale verslagen.\nNog geen echte klant, omzet €0.` }
];

const START = Object.fromEntries(PEOPLE.map((p, i) => [p.name, { steps: [i % 2 === 0, false, false] }]));
const STEP_TOTAL = PEOPLE.length * 3;

const canvas = document.getElementById("c");
const labelsEl = document.getElementById("labels");
const sheet = document.getElementById("sheet");
const team = document.getElementById("team");
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:"high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 500 ? 1.6 : 2));
renderer.setClearColor(0x070b16);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2.12;
controls.minDistance = 4.5;
controls.maxDistance = 110;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1), 0.48, 0.42, 0.18));

scene.add(new THREE.AmbientLight(0x9eb4ff, 0.42));
scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x0b1020, 0.55));
const sun = new THREE.DirectionalLight(0xfff1dc, 1.05);
sun.position.set(8, 22, 10);
scene.add(sun);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 34), new THREE.MeshStandardMaterial({ color:0x0c1324, roughness:0.92, metalness:0.08 }));
floor.rotation.x = -Math.PI/2;
scene.add(floor);
const grid = new THREE.GridHelper(42, 42, 0x31456e, 0x1c2948);
grid.position.y = 0.01;
scene.add(grid);

const clickable = [];
const bots = [];
const monitors = [];
const holos = [];
const deptLights = [];
const extras = [];

function std(color, extra={}) {
  return new THREE.MeshStandardMaterial({ color, roughness:0.55, metalness:0.12, ...extra });
}
function addBox(parent, w,h,d, material, x,y,z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function neonRect(x,z,w,d,color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:1.8, roughness:0.3 });
  const t = 0.07, h = 0.08;
  addBox(g, w, h, t, mat, 0, 0.1, -d/2);
  addBox(g, w, h, t, mat, 0, 0.1, d/2);
  addBox(g, t, h, d, mat, -w/2, 0.1, 0);
  addBox(g, t, h, d, mat, w/2, 0.1, 0);
  g.position.set(x,0,z);
  scene.add(g);
}
function glassWalls(x,z,w,d,color) {
  const mat = new THREE.MeshPhysicalMaterial({ color, transparent:true, opacity:0.12, roughness:0.15, metalness:0.05, transmission:0.35, thickness:0.2, side:THREE.DoubleSide });
  const h = 1.15;
  for (const [bw,bh,bd,px,py,pz] of [[w,h,0.04,0,h/2,-d/2],[w,h,0.04,0,h/2,d/2],[0.04,h,d,-w/2,h/2,0],[0.04,h,d,w/2,h/2,0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd), mat);
    m.position.set(x+px, py, z+pz);
    scene.add(m);
  }
}
function plant(x,z) {
  const g = new THREE.Group();
  addBox(g, 0.22, 0.2, 0.22, std(0x6b3f2a), 0, 0.1, 0);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), std(0x2f9d62, { emissive:0x145c38, emissiveIntensity:0.25 }));
  leaf.position.y = 0.34;
  g.add(leaf);
  g.position.set(x,0,z);
  scene.add(g);
}
function lamp(x,z,color) {
  const g = new THREE.Group();
  addBox(g, 0.06, 0.42, 0.06, std(0x94a3b8), 0, 0.92, 0);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.12, 10), new THREE.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:1.1 }));
  shade.position.set(0, 1.16, 0);
  shade.rotation.x = Math.PI;
  g.add(shade);
  g.position.set(x,0,z);
  scene.add(g);
}
function chair(x,z,color) {
  const g = new THREE.Group();
  addBox(g, 0.38, 0.06, 0.38, std(color), 0, 0.42, 0);
  addBox(g, 0.38, 0.38, 0.06, std(color), 0, 0.62, 0.16);
  addBox(g, 0.06, 0.4, 0.06, std(0x334155), 0, 0.2, 0);
  g.position.set(x,0,z);
  scene.add(g);
}
function deptProp(name, dept) {
  const g = new THREE.Group();
  if (name === "SnelScan") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 10, 40), new THREE.MeshBasicMaterial({ color: dept.color }));
    ring.rotation.x = Math.PI/2;
    ring.position.y = 1.4;
    g.add(ring);
    extras.push({ mesh: ring, spin: 0.8 });
  } else if (name === "Beveiliging") {
    addBox(g, 0.5, 0.7, 0.28, std(0x334155, { metalness:0.5, emissive:dept.color, emissiveIntensity:0.25 }), 0, 0.45, 0);
    addBox(g, 0.16, 0.16, 0.08, std(0xfbbf24, { emissive:0xfbbf24, emissiveIntensity:0.8 }), 0, 0.5, 0.16);
  } else if (name === "Backend QA") {
    addBox(g, 0.7, 1.1, 0.4, std(0x1e1b4b, { emissive:dept.color, emissiveIntensity:0.2 }), 0, 0.6, 0);
    for (let i=0;i<3;i++) addBox(g, 0.5, 0.08, 0.05, std(dept.color, { emissive:dept.color, emissiveIntensity:1.2 }), 0, 0.3+i*0.28, 0.22);
  } else if (name === "Legacy") {
    addBox(g, 0.8, 0.18, 0.5, std(0x78716c), 0, 0.2, 0);
    addBox(g, 0.7, 0.5, 0.08, std(0x44403c, { emissive:0xfbbf24, emissiveIntensity:0.2 }), 0, 0.55, -0.1);
  } else if (name === "Websites") {
    addBox(g, 0.9, 0.55, 0.06, std(0x082f49, { emissive:dept.color, emissiveIntensity:0.5 }), 0, 1.2, 0);
  } else if (name === "Leadgeneratie") {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 12), std(dept.color, { emissive:dept.color, emissiveIntensity:0.4 }));
    cone.position.y = 0.4;
    g.add(cone);
  }
  g.position.set(dept.x + dept.w/2 - 0.9, 0, dept.z - dept.d/2 + 0.9);
  scene.add(g);
}

for (const [name, dept] of Object.entries(DEPTS)) {
  const pad = new THREE.Mesh(new THREE.BoxGeometry(dept.w, 0.08, dept.d), new THREE.MeshStandardMaterial({ color:0x152445, roughness:0.7, metalness:0.15, emissive:dept.color, emissiveIntensity:0.08 }));
  pad.position.set(dept.x, 0.04, dept.z);
  pad.userData = { kind:"pad", dept:name, x:dept.x, z:dept.z };
  scene.add(pad);
  clickable.push(pad);
  neonRect(dept.x, dept.z, dept.w, dept.d, dept.color);
  glassWalls(dept.x, dept.z, dept.w, dept.d, dept.color);
  const light = new THREE.PointLight(dept.color, 1.35, 11, 2);
  light.position.set(dept.x, 2.2, dept.z);
  scene.add(light);
  deptLights.push(light);
  plant(dept.x - dept.w/2 + 0.45, dept.z - dept.d/2 + 0.45);
  plant(dept.x + dept.w/2 - 0.45, dept.z + dept.d/2 - 0.45);
  deptProp(name, dept);
}

const hub = new THREE.Group();
const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.16, 32), std(0x152445, { emissive:0x123055, emissiveIntensity:0.4 }));
hubBase.position.y = 0.08;
hub.add(hubBase);
const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), new THREE.MeshStandardMaterial({ color:0xfbbf24, emissive:0xf59e0b, emissiveIntensity:1.8 }));
core.position.y = 0.85;
hub.add(core);
const rings = [];
for (let i=0;i<3;i++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55 + i*0.18, 0.025, 10, 48), new THREE.MeshBasicMaterial({ color: i===1 ? 0x34d399 : 0x22d3ee, transparent:true, opacity:0.85 }));
  ring.position.y = 0.85;
  ring.rotation.x = Math.PI/2.4 + i*0.3;
  hub.add(ring);
  rings.push(ring);
}
hub.add(new THREE.PointLight(0x7dd3fc, 2.2, 12, 2));
hub.position.set(0, 0, 0.1);
scene.add(hub);

const vault = new THREE.Group();
addBox(vault, 0.86, 1.22, 0.58, std(0x334155, { metalness:0.55, roughness:0.28, emissive:0x1e293b, emissiveIntensity:0.25 }), 0, 0.66, 0);
addBox(vault, 0.7, 1.02, 0.05, std(0x0f172a, { metalness:0.4 }), 0, 0.66, 0.3);
addBox(vault, 0.12, 0.12, 0.06, std(0xfbbf24, { emissive:0xfbbf24, emissiveIntensity:0.8 }), 0, 0.66, 0.34);
const vaultLight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color:0xfbbf24, emissive:0xfbbf24, emissiveIntensity:2.4 }));
vaultLight.position.set(0.28, 1.12, 0.32);
vault.add(vaultLight);
vault.position.set(11.4, 0, 10.6);
vault.userData = { kind:"vault" };
scene.add(vault);
clickable.push(vault);

function makeMonitorTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 160;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas:c, tex, ctx:c.getContext("2d"), offset: Math.random()*40 };
}
function drawMonitor(mon, t, color) {
  const { ctx, canvas:c } = mon;
  ctx.fillStyle = "#06202c";
  ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(0,0,c.width,c.height);
  ctx.globalAlpha = 1;
  ctx.fillRect(0, 0, c.width, 12);
  for (let i=0;i<8;i++) {
    const y = ((i*18 + mon.offset + t*28) % 140) + 18;
    ctx.fillRect(12, y, 80 + ((i*37)%120), 6);
  }
  mon.tex.needsUpdate = true;
}
function makeAgent(shirt) {
  const g = new THREE.Group();
  const cloth = std(shirt);
  const skin = std(0xf0c9a0);
  const torso = addBox(g, 0.32, 0.34, 0.16, cloth, 0, 0.95, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), skin);
  head.position.set(0, 1.26, 0);
  g.add(head);
  const armL = addBox(g, 0.08, 0.22, 0.08, cloth, -0.22, 0.9, 0.08);
  const armR = addBox(g, 0.08, 0.22, 0.08, cloth, 0.22, 0.9, 0.08);
  const legL = addBox(g, 0.09, 0.28, 0.09, std(0x1e293b), -0.08, 0.62, 0);
  const legR = addBox(g, 0.09, 0.28, 0.09, std(0x1e293b), 0.08, 0.62, 0);
  return { group:g, torso, head, armL, armR, legL, legR };
}

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch { return null; }
}
const saved = loadState();
const state = {
  bots: {},
  vault: saved?.vault || [],
  activity: saved?.activity || ["Kantoor geopend. Omzet blijft €0. Niets wordt verstuurd."]
};
function doneCount(steps) { return (steps || []).filter(Boolean).length; }
function statusFromSteps(steps) {
  const n = doneCount(steps);
  if (n <= 0) return "WACHT";
  if (n < 3) return "WERKT";
  return "CONCEPT";
}
function syncBot(name) {
  const st = state.bots[name];
  st.progress = Math.round(doneCount(st.steps) / 3 * 100);
  if (st.status !== "KLUIS") st.status = statusFromSteps(st.steps);
}
for (const p of PEOPLE) {
  const s = saved?.bots?.[p.name];
  const steps = Array.isArray(s?.steps) ? s.steps.slice(0,3) : START[p.name].steps.slice();
  while (steps.length < 3) steps.push(false);
  state.bots[p.name] = {
    steps,
    status: s?.status === "KLUIS" ? "KLUIS" : statusFromSteps(steps),
    progress: Math.round(doneCount(steps) / 3 * 100),
    task: p.task,
    draft: s?.draft || p.draft,
    notes: Array.isArray(s?.notes) ? s.notes : []
  };
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ bots: state.bots, vault: state.vault, activity: state.activity.slice(0,24) })); } catch {}
}
function stepsDone() { return PEOPLE.reduce((sum, p) => sum + doneCount(state.bots[p.name].steps), 0); }
function dayReport() {
  const lines = ["STUDIO VELO DAGVERSLAG","CONCEPT · niet verstuurd","Omzet: €0","Niets wordt verstuurd.","", stepsDone() + "/" + STEP_TOTAL + " stappen afgerond · " + state.vault.length + " verslagen in Kluis",""];
  if (!state.vault.length) lines.push("Kluis is leeg. Nog geen verslag afgeleverd.");
  else for (const item of state.vault) {
    lines.push("---", new Date(item.at).toLocaleString("nl-NL") + " · " + item.name + " · " + item.dept, item.text);
  }
  return lines.join("\n");
}
function archiveHtml(target) {
  target.innerHTML = "";
  if (!state.vault.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Kluis is leeg. Nog geen verslag afgeleverd. Omzet blijft €0. Niets wordt verstuurd.";
    target.appendChild(empty);
    return;
  }
  for (const item of state.vault) {
    const box = document.createElement("div");
    box.className = "archive-item";
    const title = document.createElement("b");
    title.textContent = item.name + " · " + item.dept;
    const meta = document.createElement("span");
    meta.className = "muted";
    meta.textContent = new Date(item.at).toLocaleString("nl-NL");
    const pre = document.createElement("pre");
    pre.textContent = item.text;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini";
    btn.textContent = "Kopieer verslag";
    btn.addEventListener("click", () => copyText(item.text, btn));
    box.append(title, meta, pre, btn);
    target.appendChild(box);
  }
}
async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text || ""); } catch {
    const ta = document.createElement("textarea"); ta.value = text || ""; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  if (btn) { const old = btn.textContent; btn.textContent = "Gekopieerd"; setTimeout(() => btn.textContent = old, 1200); }
}
function log(msg) {
  state.activity.unshift(msg);
  state.activity = state.activity.slice(0,24);
  save();
  renderTeam();
}

for (const p of PEOPLE) {
  const dept = DEPTS[p.dept];
  const desk = new THREE.Group();
  addBox(desk, 1.55, 0.1, 0.95, std(0xe07a3d, { roughness:0.45 }), 0, 0.72, 0);
  addBox(desk, 0.08, 0.7, 0.08, std(0x7c4a2d), -0.68, 0.35, 0.38);
  addBox(desk, 0.08, 0.7, 0.08, std(0x7c4a2d), 0.68, 0.35, 0.38);
  addBox(desk, 0.08, 0.7, 0.08, std(0x7c4a2d), -0.68, 0.35, -0.38);
  addBox(desk, 0.08, 0.7, 0.08, std(0x7c4a2d), 0.68, 0.35, -0.38);
  const monTex = makeMonitorTexture();
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.46, 0.05), new THREE.MeshStandardMaterial({ map:monTex.tex, emissive:dept.color, emissiveIntensity:0.85, emissiveMap:monTex.tex }));
  mon.position.set(0, 1.15, -0.22);
  desk.add(mon);
  const holo = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), new THREE.MeshBasicMaterial({ map:monTex.tex, transparent:true, opacity:0.82, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, depthWrite:false }));
  holo.position.set(0, 1.62, -0.18);
  desk.add(holo);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.5), new THREE.MeshBasicMaterial({ visible:false }));
  hit.position.set(0, 0.9, 0.15);
  desk.add(hit);
  const agent = makeAgent(p.shirt);
  agent.group.position.set(0, 0, 0.48);
  desk.add(agent.group);
  desk.position.set(p.x, 0, p.z);
  desk.userData = { kind:"desk", name:p.name };
  scene.add(desk);
  clickable.push(desk);
  chair(p.x, p.z + 0.72, 0x1e293b);
  lamp(p.x + 0.62, p.z - 0.28, dept.color);
  monitors.push({ ...monTex, color: dept.css });
  holos.push(holo);
  const label = document.createElement("div");
  label.className = "lbl bot-lbl";
  label.dataset.name = p.name;
  label.innerHTML = `<b></b><span class="st"></span><div class="track"><div class="fill"></div></div>`;
  labelsEl.appendChild(label);
  label.addEventListener("click", (e) => { e.stopPropagation(); openDesk(p.name); });
  bots.push({ ...p, desk, agent, home: new THREE.Vector3(p.x, 0, p.z + 0.48), mode:"sit", timer: 2 + Math.random()*6, walkTarget:null, label });
}

const pills = document.getElementById("viewPills");
const filters = document.getElementById("filters");
for (const name of Object.keys(DEPTS)) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.view = name;
  btn.textContent = name;
  pills.appendChild(btn);
  const f = document.createElement("button");
  f.type = "button";
  f.dataset.filter = name;
  f.textContent = name;
  filters.appendChild(f);
}

for (const [name, dept] of Object.entries(DEPTS)) {
  const el = document.createElement("div");
  el.className = "lbl dept-lbl";
  el.style.color = dept.css;
  el.textContent = name;
  el.addEventListener("click", (e) => { e.stopPropagation(); goView(name); });
  labelsEl.appendChild(el);
  dept.label = el;
}
const hubLabel = document.createElement("div");
hubLabel.className = "lbl hub-lbl";
hubLabel.textContent = "STUDIO VELO HUB";
labelsEl.appendChild(hubLabel);
const vaultLabel = document.createElement("div");
vaultLabel.className = "lbl dept-lbl";
vaultLabel.style.color = "#fbbf24";
vaultLabel.textContent = "Kluis";
vaultLabel.addEventListener("click", (e) => { e.stopPropagation(); openDesk("Kluis"); });
labelsEl.appendChild(vaultLabel);

const leader = makeAgent(0x9fd7ff);
leader.group.position.set(0, 0, 0.3);
leader.group.scale.setScalar(1.12);
const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.03), new THREE.MeshStandardMaterial({ color:0x082f49, emissive:0x22d3ee, emissiveIntensity:1.4 }));
tablet.position.set(0.2, 0.95, 0.12);
leader.group.add(tablet);
scene.add(leader.group);

const patrol = [
  new THREE.Vector3(0,0,0.3),
  new THREE.Vector3(-11.4,0,-8.6),
  new THREE.Vector3(0,0,-8.6),
  new THREE.Vector3(11.4,0,-8.6),
  new THREE.Vector3(0,0,0.3),
  new THREE.Vector3(-11.4,0,0.1),
  new THREE.Vector3(11.4,0,0.1),
  new THREE.Vector3(-11.4,0,8.8),
  new THREE.Vector3(5.8,0,8.8)
];
let patrolIndex = 0;
let leaderJob = null;
const vaultPos = new THREE.Vector3(11.4, 0, 10.1);

let viewMode = "overview";
let camGoal = null;
let targetGoal = null;
let selected = null;
let down = null;
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const clock = new THREE.Clock();
const proj = new THREE.Vector3();

function isPortrait() { return innerHeight > innerWidth; }
function overviewPose() {
  const portrait = isPortrait();
  camera.fov = portrait ? 54 : 42;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const target = new THREE.Vector3(0, 0.35, 0.4);
  const dir = new THREE.Vector3(0, portrait ? 0.84 : 0.76, portrait ? 0.55 : 0.65).normalize();
  const corners = [];
  for (const dept of Object.values(DEPTS)) {
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      corners.push(new THREE.Vector3(dept.x + sx*dept.w/2, 0.15, dept.z + sz*dept.d/2));
      corners.push(new THREE.Vector3(dept.x + sx*dept.w/2, 2.05, dept.z + sz*dept.d/2));
    }
  }
  const safe = { left: portrait ? 8 : 16, right: innerWidth - (portrait ? 8 : 16), top: portrait ? 96 : 68, bottom: innerHeight - (portrait ? 150 : 108) };
  const fits = (dist) => {
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for (const c of corners) {
      proj.copy(c).project(camera);
      const x = (proj.x * 0.5 + 0.5) * innerWidth;
      const y = (-proj.y * 0.5 + 0.5) * innerHeight;
      if (proj.z > 1 || x < safe.left || x > safe.right || y < safe.top || y > safe.bottom) return false;
    }
    return true;
  };
  let lo = 10, hi = 120;
  for (let i=0;i<18;i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  const dist = hi * 1.04;
  camera.position.copy(target).addScaledVector(dir, dist);
  camera.lookAt(target);
  return { pos: camera.position.clone(), target, dist };
}
function applyOverview(immediate=false) {
  const pose = overviewPose();
  controls.maxDistance = Math.max(110, pose.dist + 10);
  if (immediate) { camera.position.copy(pose.pos); controls.target.copy(pose.target); }
  else { camGoal = pose.pos; targetGoal = pose.target; }
}
function goView(mode) {
  viewMode = mode;
  document.querySelectorAll(".pills button").forEach(b => b.classList.toggle("on", b.dataset.view === mode));
  sheet.classList.remove("open");
  selected = null;
  if (mode === "overview") {
    document.getElementById("where").textContent = "Studio Velo";
    document.getElementById("sub").textContent = PEOPLE.length + " werknemers. Tik een bureau. Niets wordt verstuurd.";
    applyOverview();
    return;
  }
  const dept = DEPTS[mode];
  document.getElementById("where").textContent = mode;
  document.getElementById("sub").textContent = "Afdeling in beeld. Tik een bureau.";
  const portrait = isPortrait();
  camGoal = new THREE.Vector3(dept.x, portrait ? 10.2 : 7.6, dept.z + (portrait ? 7.8 : 6.4));
  targetGoal = new THREE.Vector3(dept.x, 0.6, dept.z);
}
let teamTab = "team";
let teamFilter = "all";
function openDesk(name) {
  const bot = bots.find(b => b.name === name);
  if (!bot) return;
  selected = name;
  viewMode = "desk";
  document.querySelectorAll(".pills button").forEach(b => b.classList.remove("on"));
  document.getElementById("who").textContent = bot.name;
  document.getElementById("roleLine").textContent = bot.role + " · " + bot.dept;
  document.getElementById("where").textContent = bot.dept;
  document.getElementById("sub").textContent = bot.name + " · " + bot.role;
  updateSheet(true);
  sheet.classList.add("open");
  const portrait = isPortrait();
  camGoal = new THREE.Vector3(bot.x + (portrait ? 0.2 : 1.8), portrait ? 5.4 : 4.8, bot.z + (portrait ? 4.6 : 3.8));
  targetGoal = new THREE.Vector3(bot.x, 0.9, bot.z);
}
function updateSheet(force=false) {
  if (!selected) return;
  const bot = PEOPLE.find(p => p.name === selected);
  const st = state.bots[selected];
  document.getElementById("taskLine").textContent = "Taak: " + st.task + " · " + doneCount(st.steps) + "/3 stappen";
  const badge = document.getElementById("statusBadge");
  badge.textContent = st.status;
  badge.className = "badge st-" + st.status;
  const fill = document.getElementById("sheetFill");
  fill.style.width = st.progress + "%";
  fill.className = "fill fill-" + st.status;
  const checks = document.getElementById("checks");
  checks.innerHTML = "";
  bot.steps.forEach((label, i) => {
    const row = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!st.steps[i];
    box.addEventListener("change", () => {
      st.steps[i] = box.checked;
      if (st.status === "KLUIS" && !box.checked) st.status = statusFromSteps(st.steps);
      syncBot(selected);
      save();
      updateSheet();
      renderTeam();
      log(selected + " zette stap " + (i+1) + (box.checked ? " aan." : " uit."));
    });
    row.append(box, document.createTextNode((i+1) + ". " + label));
    checks.appendChild(row);
  });
  const out = document.getElementById("out");
  if (force || document.activeElement !== out) out.value = st.draft;
  const isVault = selected === "Kluis";
  document.getElementById("vaultBox").classList.toggle("hidden", !isVault);
  if (isVault) archiveHtml(document.getElementById("sheetArchive"));
  const notes = document.getElementById("notes");
  notes.innerHTML = "";
  for (const note of st.notes) {
    const li = document.createElement("li");
    li.textContent = note;
    notes.appendChild(li);
  }
  document.getElementById("toVault").disabled = !(st.status === "CONCEPT" || st.status === "KLAAR");
}
function renderTeam() {
  document.getElementById("teamSummary").textContent = stepsDone() + "/" + STEP_TOTAL + " stappen afgerond · " + state.vault.length + (state.vault.length === 1 ? " verslag" : " verslagen") + " in Kluis";
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === teamTab));
  document.getElementById("teamPane").classList.toggle("hidden", teamTab !== "team");
  document.getElementById("archivePane").classList.toggle("hidden", teamTab !== "kluis");
  document.querySelectorAll("#filters button").forEach(b => b.classList.toggle("on", b.dataset.filter === teamFilter));
  const roster = document.getElementById("roster");
  roster.innerHTML = "";
  for (const p of PEOPLE) {
    if (teamFilter !== "all" && p.dept !== teamFilter) continue;
    const st = state.bots[p.name];
    const row = document.createElement("div");
    row.className = "row";
    const name = document.createElement("b"); name.textContent = p.name;
    const tag = document.createElement("span"); tag.className = "st st-" + st.status; tag.textContent = st.status;
    const meta = document.createElement("span"); meta.className = "muted"; meta.textContent = p.role + " · " + doneCount(st.steps) + "/3 · " + Math.round(st.progress) + "%";
    const track = document.createElement("div"); track.className = "track";
    const fill = document.createElement("div"); fill.className = "fill fill-" + st.status; fill.style.width = st.progress + "%";
    track.appendChild(fill);
    row.append(name, tag, meta, track);
    row.addEventListener("click", () => openDesk(p.name));
    roster.appendChild(row);
  }
  const feed = document.getElementById("feed");
  feed.innerHTML = "";
  for (const item of state.activity) {
    const li = document.createElement("li");
    li.textContent = item;
    feed.appendChild(li);
  }
  archiveHtml(document.getElementById("archive"));
}
function updateLabels() {
  const portrait = isPortrait();
  for (const bot of bots) {
    const st = state.bots[bot.name];
    bot.label.querySelector("b").textContent = bot.name;
    const tag = bot.label.querySelector(".st");
    tag.textContent = st.status;
    tag.className = "st st-" + st.status;
    const fill = bot.label.querySelector(".fill");
    fill.style.width = st.progress + "%";
    fill.className = "fill fill-" + st.status;
    if (viewMode === "overview") bot.label.style.display = "none";
    else placeLabel(bot.label, bot.desk.position.x, portrait ? 1.78 : 2.15, bot.desk.position.z + 0.15);
  }
  for (const [name, dept] of Object.entries(DEPTS)) {
    placeLabel(dept.label, dept.x, portrait ? 4.4 : 4.0, dept.z);
  }
  placeLabel(hubLabel, 0, portrait ? 1.45 : 1.7, 0.1);
  placeLabel(vaultLabel, 11.9, portrait ? 1.55 : 1.85, 10.9);
  separateLabels();
}
function separateLabels() {
  const els = [...labelsEl.querySelectorAll(".bot-lbl")].filter((el) => el.style.display !== "none");
  const items = els.map((el) => {
    const r = el.getBoundingClientRect();
    return { el, x: r.left + r.width / 2, y: r.bottom, w: r.width, h: r.height };
  });
  for (let n = 0; n < 8; n++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        const overlapX = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
        const overlapY = Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h);
        if (overlapX > 0 && overlapY > 0) {
          const push = overlapY / 2 + 3;
          if (a.y <= b.y) { a.y -= push; b.y += push; }
          else { b.y -= push; a.y += push; }
        }
      }
    }
  }
  for (const item of items) {
    item.el.style.left = item.x + "px";
    item.el.style.top = Math.max(item.h + 4, item.y) + "px";
  }
}
function placeLabel(el, x, y, z) {
  proj.set(x,y,z).project(camera);
  const vis = proj.z < 1;
  el.style.display = vis ? "block" : "none";
  if (!vis) return;
  el.style.left = ((proj.x * 0.5 + 0.5) * innerWidth) + "px";
  el.style.top = ((-proj.y * 0.5 + 0.5) * innerHeight) + "px";
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  if (viewMode === "overview") applyOverview(true);
}
addEventListener("resize", resize);

canvas.addEventListener("pointerdown", e => { down = { x:e.clientX, y:e.clientY }; camGoal = null; targetGoal = null; });
canvas.addEventListener("pointerup", e => {
  if (!down || Math.hypot(e.clientX-down.x, e.clientY-down.y) > 12) return;
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObjects(clickable, true);
  if (!hits.length) return;
  let o = hits[0].object;
  while (o && !o.userData.kind) o = o.parent;
  if (!o) return;
  if (o.userData.kind === "desk") openDesk(o.userData.name);
  else if (o.userData.kind === "vault") openDesk("Kluis");
  else if (o.userData.kind === "pad") goView(o.userData.dept);
});

document.getElementById("viewPills").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-view]");
  if (btn) goView(btn.dataset.view);
});
document.getElementById("closeSheet").onclick = () => { sheet.classList.remove("open"); selected = null; };
document.getElementById("teamBtn").onclick = () => { team.classList.add("open"); sheet.classList.remove("open"); document.getElementById("tasksPanel").classList.remove("open"); };
document.getElementById("teamClose").onclick = () => team.classList.remove("open");
team.classList.remove("open");
document.querySelectorAll("#team .tabs button").forEach(btn => btn.addEventListener("click", () => { teamTab = btn.dataset.tab; renderTeam(); }));
document.getElementById("filters").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-filter]");
  if (!btn) return;
  teamFilter = btn.dataset.filter;
  renderTeam();
});
document.getElementById("copyDay").onclick = () => copyText(dayReport(), document.getElementById("copyDay"));
document.getElementById("out").addEventListener("input", () => {
  if (!selected) return;
  state.bots[selected].draft = document.getElementById("out").value;
  save();
});
document.getElementById("copy").onclick = () => copyText(document.getElementById("out").value || "", document.getElementById("copy"));
document.getElementById("resetDraft").onclick = () => {
  if (!selected) return;
  state.bots[selected].draft = PEOPLE.find(p => p.name === selected).draft;
  save();
  updateSheet(true);
  log(selected + " zette het concept terug. Niet verstuurd.");
};
document.getElementById("addNote").onclick = () => {
  if (!selected) return;
  const input = document.getElementById("noteInput");
  const note = input.value.trim();
  if (!note) return;
  state.bots[selected].notes.unshift(note);
  state.bots[selected].notes = state.bots[selected].notes.slice(0, 8);
  input.value = "";
  save();
  updateSheet();
  log(selected + " kreeg een lokale notitie.");
};
document.getElementById("startTask").onclick = () => {
  if (!selected) return;
  const bot = PEOPLE.find(p => p.name === selected);
  const st = state.bots[selected];
  st.steps = [false, false, false];
  st.status = "WACHT";
  st.progress = 0;
  st.task = bot.task;
  st.draft = bot.draft;
  log(selected + " start een nieuwe taak. Niets wordt verstuurd.");
  save();
  updateSheet(true);
  renderTeam();
};
document.getElementById("toVault").onclick = () => {
  if (!selected) return;
  const st = state.bots[selected];
  if (!(st.status === "CONCEPT" || st.status === "KLAAR")) return;
  const bot = bots.find(b => b.name === selected);
  leaderJob = { phase:"toDesk", name:selected, dest:new THREE.Vector3(bot.x, 0, bot.z + 1.15), text: st.draft, dept: bot.dept };
  st.status = "KLAAR";
  log("Leider haalt het verslag bij " + selected + ".");
  save();
  updateSheet();
  document.getElementById("sub").textContent = "Leider onderweg naar " + selected;
};

function moveToward(obj, dest, speed, dt) {
  const dx = dest.x - obj.position.x;
  const dz = dest.z - obj.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.22) return true;
  const step = Math.min(dist, speed * dt);
  obj.position.x += dx / dist * step;
  obj.position.z += dz / dist * step;
  obj.rotation.y = Math.atan2(dx, dz);
  return false;
}
function movePoint(point, dest, speed, dt) {
  const dx = dest.x - point.x;
  const dz = dest.z - point.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.06) return { arrived:true, yaw: Math.atan2(dx, dz) };
  const step = Math.min(dist, speed * dt);
  point.x += dx / dist * step;
  point.z += dz / dist * step;
  return { arrived:false, yaw: Math.atan2(dx, dz) };
}
function animateWalk(agent, t, moving) {
  const swing = moving ? Math.sin(t * 10) * 0.45 : 0;
  agent.legL.rotation.x = swing;
  agent.legR.rotation.x = -swing;
  agent.group.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.04 : 0;
}
function tickBots(dt) {
  for (const bot of bots) {
    bot.timer -= dt;
    if (bot.mode === "sit" && bot.timer <= 0) {
      bot.mode = Math.random() < 0.55 ? "stretch" : "walk";
      bot.timer = bot.mode === "stretch" ? 1.3 : 3.2;
      if (bot.mode === "walk") {
        const dept = DEPTS[bot.dept];
        bot.walkTarget = new THREE.Vector3(dept.x + (Math.random()-0.5)*1.6, 0, dept.z + (Math.random()-0.5)*1.4);
      }
    } else if (bot.mode !== "sit" && bot.timer <= 0 && bot.mode !== "return") {
      bot.mode = "return";
      bot.walkTarget = bot.home.clone();
    }
  }
}

resize();
applyOverview(true);
renderTeam();
initTasksPanel();
if (state.vault.length) {
  vaultLight.material.color.set(0x4ade80);
  vaultLight.material.emissive.set(0x4ade80);
}
if (!saved) save();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.12);
  const t = clock.elapsedTime;
  tickBots(dt);

  for (let i=0;i<bots.length;i++) {
    const bot = bots[i];
    const agent = bot.agent;
    const st = state.bots[bot.name];
    if (bot.mode === "sit") {
      agent.group.position.x += (0 - agent.group.position.x) * 0.12;
      agent.group.position.z += (0.48 - agent.group.position.z) * 0.12;
      agent.group.rotation.y = Math.PI;
      agent.head.rotation.y = Math.sin(t * 1.4 + i) * 0.18;
      agent.torso.position.y = 0.95 + Math.sin(t * 2 + i) * 0.015;
      const type = st.status === "WERKT" || st.status === "CONCEPT" ? 0.45 : 0.12;
      agent.armL.rotation.x = Math.sin(t * 9 + i) * type;
      agent.armR.rotation.x = Math.sin(t * 9 + i + 1) * type;
      animateWalk(agent, t, false);
    } else if (bot.mode === "stretch") {
      agent.armL.rotation.z = -1.1;
      agent.armR.rotation.z = 1.1;
      agent.head.position.y = 1.3;
    } else {
      agent.armL.rotation.z = 0;
      agent.armR.rotation.z = 0;
      const world = bot.desk.localToWorld(agent.group.position.clone());
      const dest = bot.walkTarget || bot.home;
      const step = movePoint(world, dest, 1.15, dt);
      bot.desk.worldToLocal(world);
      agent.group.position.copy(world);
      agent.group.rotation.y = step.yaw - bot.desk.rotation.y;
      animateWalk(agent, t, true);
      if (step.arrived && bot.mode === "return") { bot.mode = "sit"; bot.timer = 4 + Math.random()*7; }
    }
    if (bot.mode !== "stretch") { agent.armL.rotation.z = 0; agent.armR.rotation.z = 0; }
    holos[i].position.y = 1.62 + Math.sin(t * 2 + i) * 0.04;
    if ((Math.floor(t * 12) + i) % 2 === 0) drawMonitor(monitors[i], t, monitors[i].color);
  }

  if (leaderJob) {
    const moving = !moveToward(leader.group, leaderJob.dest, 3.4, dt);
    animateWalk(leader, t, moving);
    tablet.material.emissiveIntensity = 2.2;
    if (!moving) {
      if (leaderJob.phase === "toDesk") {
        leaderJob.phase = "toVault";
        leaderJob.dest = vaultPos.clone();
        document.getElementById("sub").textContent = "Leider brengt verslag naar de Kluis";
        viewMode = "Directie";
        document.querySelectorAll(".pills button").forEach(b => b.classList.toggle("on", b.dataset.view === "Directie"));
        document.getElementById("where").textContent = "Directie";
        camGoal = new THREE.Vector3(5.8, isPortrait() ? 10.2 : 7.6, 8.8 + (isPortrait() ? 7.8 : 6.4));
        targetGoal = new THREE.Vector3(5.8, 0.6, 8.8);
      } else {
        const name = leaderJob.name;
        const st = state.bots[name];
        st.status = "KLUIS";
        st.progress = 100;
        state.vault.unshift({ name, dept: leaderJob.dept, at: Date.now(), text: leaderJob.text || st.draft });
        vaultLight.material.color.set(0x4ade80);
        vaultLight.material.emissive.set(0x4ade80);
        log("Verslag van " + name + " ligt in de Kluis. Niets verstuurd. Omzet blijft €0.");
        save();
        if (selected === name) updateSheet(true);
        renderTeam();
        leaderJob = null;
        document.getElementById("sub").textContent = "Verslag van " + name + " in de Kluis";
      }
    }
  } else {
    const dest = patrol[patrolIndex];
    const arrived = moveToward(leader.group, dest, 1.55, dt);
    animateWalk(leader, t, !arrived);
    tablet.material.emissiveIntensity = 1.3 + Math.sin(t * 3) * 0.3;
    if (arrived) {
      patrolIndex = (patrolIndex + 1) % patrol.length;
      const near = bots[patrolIndex % bots.length];
      if (!sheet.classList.contains("open")) document.getElementById("sub").textContent = "Leider bij " + near.dept + " · verslagtablet";
    }
  }

  rings.forEach((ring, i) => { ring.rotation.z += dt * (0.6 + i * 0.25); ring.rotation.y += dt * (0.3 + i * 0.1); });
  extras.forEach((item) => { item.mesh.rotation.z += dt * item.spin; });
  core.scale.setScalar(1 + Math.sin(t * 2.2) * 0.08);
  deptLights.forEach((l, i) => l.intensity = 1.15 + Math.sin(t * 1.6 + i) * 0.25);

  if (camGoal) camera.position.lerp(camGoal, 0.14);
  if (targetGoal) controls.target.lerp(targetGoal, 0.14);
  if (camGoal && camera.position.distanceTo(camGoal) < 0.05) camGoal = null;
  if (targetGoal && controls.target.distanceTo(targetGoal) < 0.04) targetGoal = null;

  controls.update();
  composer.render();
  updateLabels();
});
