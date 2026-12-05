// Industrial Machinery: a heavy-engineering works drawn as an engineering cutaway (generic; no
// real company's building, logo or livery).
//
// The site is a block of ground cut in section like a technical drawing: its faces show the
// floor slab and the earth below, and every part that is cut open (the bearing, the gearbox,
// the mill drum, the furnace and the ladle) shows its cut faces in hatched section red.
//
// Plan (+X east, +Z south/front; the default camera looks in from the SE):
//   · West yard: the process plant at the back (boiler with steam drum, process column,
//     turbine-generator, chimney), a pick-and-carry crane lifting a valve on wire rope, the
//     open pump house with its valve manifold, and the compressor and diesel genset at the front.
//   · Back middle: the machine hall, half-clad (north-light saw-tooth roof stripped over the front
//     bays, east wall cut away): a 5-axis CNC machining centre (the hero), a CNC lathe, a robot
//     arm with its motor and drive panels, and a welding cell with a column-and-boom welder and a
//     pedestal grinder.
//   · East strip: the test bay - a giant spherical roller bearing cut open on a stand, and a
//     two-stage gearbox with its cover off and front wall cut away, driven by a motor into a brake.
//   · Front middle, sunk below the yard: the foundry pit, open to the section face at the front
//     and roofed at the back by a steel deck: a forging press squeezing a glowing billet, cast
//     pump casings and valve bodies, a cut-open grinding-mill drum with its liners and balls,
//     and an electric arc furnace whose graphite electrodes rise through the deck, with a
//     refractory-lined ladle on its car.
//
// Layers peel outside -> inside by crossfading (ghosting, never hiding):
//   0 Plant & Site Machines            the yard machines and the hall's walls and roof
//   1 Machine Tools & Automation       yard + hall shell ghost -> the hall's machines
//   2 Gears, Bearings & Drives         hall machines ghost -> the test bay
//   3 Castings, Forgings & Wear Parts  test bay + deck ghost -> the foundry pit
// Gears turn, the robot works, the press strokes, the table travels, the tool magazine indexes
// and the weld, grinder and arc glows flicker (animated: true).
import type * as T from "three";
import {
  type Three,
  type Vec2,
  type Vec3,
  bar,
  canvasTexture,
  clamp01,
  contactShadow,
  layerMats,
  lerp,
  mergeInto,
  railing,
  roundedBox,
  tube,
} from "./kit";

type Ctx = { THREE: Three; layerGroups: T.Group[]; staticGroup: T.Group };
type Side = "left" | "right" | "top" | "bottom";

// ------------------------------------------------------------------ key dims
const G = 0.9; // ground level (top of the site block)
const PF = 0.1; // foundry pit floor
const SX0 = -4.6,
  SX1 = 4.4,
  SZ0 = -2.95,
  SZ1 = 2.9; // site block
const PX0 = -1.0,
  PX1 = 3.3,
  PZ0 = 0.35; // foundry pit, open to the front section face at SZ1
const DZ1 = 1.75; // the steel deck roofs the pit from PZ0 to DZ1; the front trench stays open
const HX0 = -1.3,
  HX1 = 4.1,
  HZ0 = -2.8,
  HZ1 = 0.1; // machine hall
const EAVE = G + 1.05;
const RH = 0.3; // saw-tooth rise
const FURN: Vec3 = [2.45, PF, 1.15]; // arc furnace centre (on the pit floor)

// zone id -> 3D marker position + which rail its callout sits on.
// Rails stack in the zones' order (sectors/machinery.ts): the left rail runs back -> front down
// the west yard, the top rail west -> east from the process plant to the machining centre, the right
// rail back -> front down the east side (robot, weld cell, bearing, gearbox) and the bottom rail
// west -> east along the foundry trench, so the markers keep the rails' order in every view.
export const MACHINERY_ANCHORS: Record<string, { pos: Vec3; side: Side }> = {
  // layer 0: yard
  construction_equipment: { pos: [-3.25, G + 0.5, -0.91], side: "left" }, // crane boom foot
  pumps_valves: { pos: [-3.2, G + 0.5, 0.47], side: "left" }, // discharge valve manifold
  compressors_engines: { pos: [-1.58, G + 0.3, 2.2], side: "left" }, // genset radiator end
  process_plant: { pos: [-4.05, G + 1.83, -2.4], side: "top" }, // top of the process column
  // layer 1: machine hall
  machine_tools: { pos: [0.45, G + 0.62, -1.08], side: "top" }, // machining centre fascia
  automation_motors: { pos: [1.35, G + 0.33, -0.62], side: "right" }, // robot arm
  welding_abrasives: { pos: [3.45, G + 0.46, -0.9], side: "right" }, // weld torch on the vessel
  // layer 2: test bay
  bearings: { pos: [3.64, G + 0.57, 0.7], side: "right" }, // outer ring of the big bearing
  gears_transmission: { pos: [3.785, G + 0.49, 1.7], side: "right" }, // open gearbox, first-stage gear
  // layer 3: foundry pit
  forgings_castings: { pos: [0.27, PF + 0.24, 2.25], side: "bottom" }, // glowing billet in the press
  wear_parts: { pos: [0.95, PF + 0.37, 2.04], side: "bottom" }, // lifter liners inside the mill drum
  refractories_electrodes: { pos: [2.65, PF + 0.38, 2.53], side: "bottom" }, // ladle lining in section
};

export const MACHINERY_VIEWS = [
  {
    id: "overview",
    label: "Overview",
    pos: [8.2, 6.8, 9.4] as Vec3,
    target: [0, 0.9, 0] as Vec3,
    narration:
      "A heavy-engineering works, cut open like a technical drawing. Site machines stand in the yard, the machine hall makes parts, the test bay checks gears and bearings, and the foundry pit below casts and forges the metal everything starts from. Peel it layer by layer, from the yard down to the pit.",
  },
  {
    id: "yard",
    layer: 0,
    label: "Yard",
    pos: [1.4, 5.6, 6.0] as Vec3,
    target: [-2.8, 1.0, -0.4] as Vec3,
    narration:
      "The yard. A pick-and-carry crane lifts on wire rope, like Action Construction Equipment's; pumps and valves like KSB's and Kirloskar Brothers' move the water; and a compressor and diesel genset like Elgi Equipments' and Cummins India's keep air and power on. At the back, a boiler, process column and turbine are the process plant that Thermax builds.",
  },
  {
    id: "hall",
    layer: 1,
    label: "Machine Hall",
    pos: [3.0, 6.4, 3.2] as Vec3,
    target: [2.0, 1.0, -2.0] as Vec3,
    narration:
      "Inside the machine hall. The 5-axis CNC machining centre is the heart of the works, the kind Jyoti CNC builds. A robot arm, motors and drive panels like Siemens' and ABB's automate it, and the welding cell and grinder run on abrasives like Carborundum Universal's and Grindwell Norton's.",
  },
  {
    id: "testbay",
    layer: 2,
    label: "Test Bay",
    pos: [6.7, 3.6, 5.7] as Vec3,
    target: [4.35, 1.2, 1.2] as Vec3,
    narration:
      "The test bay. A giant bearing, cut open to show its rollers, is the business of SKF India, Timken India and Schaeffler India. Beside it a gearbox with its cover off turns, coupled to a motor and a brake, the kind Elecon makes.",
  },
  {
    id: "foundry",
    layer: 3,
    label: "Foundry Pit",
    pos: [0.7, 4.9, 6.0] as Vec3,
    target: [0.85, 0.25, 2.1] as Vec3,
    narration:
      "Down in the foundry pit. A press forges a glowing billet, like Bharat Forge's work, and mill liners and grinding balls like AIA Engineering's and Tega Industries' wear inside mining mills. The arc furnace and ladle need refractories like RHI Magnesita's and graphite electrodes like HEG's and Graphite India's.",
  },
  {
    id: "top",
    label: "Top",
    pos: [0.05, 12.5, 0.05] as Vec3,
    target: [0, 0, 0] as Vec3,
    narration:
      "From above: the yard down the west side, the machine hall across the back, the test bay on the east and the open foundry pit along the front.",
  },
];

// Deterministic PRNG so the model is identical on every load.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Item = { p: Vec3; ry?: number; s?: Vec3; c?: number };

export function buildMachinery(ctx: Ctx, _def?: unknown) {
  void _def;
  const THREE = ctx.THREE;
  const [yardG, hallG, bayG, pitG] = ctx.layerGroups;
  const baseG = ctx.staticGroup;
  const L = layerMats();
  const DS = THREE.DoubleSide;
  const PI = Math.PI;
  const R = rng(20261204);

  // ---------------------------------------------------------------- geometry helpers
  const std = (color: number, metalness = 0.2, roughness = 0.6, extra: T.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rb = (w: number, h: number, d: number, r: number, x: number, y: number, z: number) =>
    roundedBox(THREE, w, h, d, r).translate(x, y + h / 2, z);
  /** Vertical cylinder standing on y. */
  const cyl = (r: number, h: number, x: number, y: number, z: number, seg = 16, rTop = r) =>
    new THREE.CylinderGeometry(rTop, r, h, seg).translate(x, y + h / 2, z);
  /** Cylinder along X from x0 to x1. */
  const hx = (r: number, x0: number, x1: number, y: number, z: number, seg = 16) =>
    new THREE.CylinderGeometry(r, r, x1 - x0, seg).rotateZ(PI / 2).translate((x0 + x1) / 2, y, z);
  /** Cylinder along Z from z0 to z1. */
  const hz = (r: number, z0: number, z1: number, x: number, y: number, seg = 16) =>
    new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2);
  const sph = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 16) =>
    new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2)).scale(sx, sy, sz).translate(x, y, z);
  const vPlane = (w: number, h: number, x: number, y: number, z: number, ry = 0) =>
    new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z);
  const floorPlane = (x0: number, x1: number, z0: number, z1: number, y: number) =>
    new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  /** Quad a-b-c-d with UVs (u0,v0) at a, (u1,v0) at b, (u1,v1) at c, (u0,v1) at d. */
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, uv: [number, number, number, number] = [0, 0, 1, 1]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  };
  const tri = (a: Vec3, b: Vec3, c: Vec3) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    g.setIndex([0, 1, 2]);
    g.computeVertexNormals();
    return g;
  };
  /** World-space box mapping (u,v from the two axes across each face's normal), s repeats per unit. */
  const boxUV = (g: T.BufferGeometry, s: number) => {
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal");
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i)),
        az = Math.abs(n.getZ(i));
      let u: number, v: number;
      if (ay >= ax && ay >= az) [u, v] = [p.getX(i), p.getZ(i)];
      else if (ax >= az) [u, v] = [p.getZ(i), p.getY(i)];
      else [u, v] = [p.getX(i), p.getY(i)];
      uv[2 * i] = u * s;
      uv[2 * i + 1] = v * s;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  };
  /** A lathe with a wedge cut out, plus the two flat section faces (caps) where it is cut. */
  const latheCut = (pts: Vec2[], seg: number, phi0: number, phiLen: number) => {
    const v2 = pts.map((p) => new THREE.Vector2(p[0], p[1]));
    const body = new THREE.LatheGeometry(v2, seg, phi0, phiLen);
    const shape = new THREE.Shape(v2);
    const caps = [phi0, phi0 + phiLen].map((phi) => new THREE.ShapeGeometry(shape).rotateY(phi - PI / 2));
    return { body, caps };
  };
  /** Spur gear in the XY plane (axis Z), centred, with a bore and (big gears) lightening holes. */
  const gearGeo = (N: number, m: number, width: number, bore: number) => {
    const rp = (N * m) / 2,
      ra = rp + m,
      rf = rp - 1.25 * m;
    const s = new THREE.Shape();
    const step = (2 * PI) / N;
    for (let i = 0; i < N; i++) {
      const a = i * step;
      const P = (r: number, t: number) => new THREE.Vector2(r * Math.cos(a + t * step), r * Math.sin(a + t * step));
      const pts = [P(rf, -0.27), P(ra, -0.1), P(ra, 0.1), P(rf, 0.27), P(rf, 0.5)];
      pts.forEach((p, k) => (i === 0 && k === 0 ? s.moveTo(p.x, p.y) : s.lineTo(p.x, p.y)));
    }
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, 2 * PI, true);
    s.holes.push(hole);
    if (N >= 30) {
      const rr = (bore + rf) / 2,
        hr = (rf - bore) * 0.26;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 2 * PI;
        const h = new THREE.Path();
        h.absarc(rr * Math.cos(a), rr * Math.sin(a), hr, 0, 2 * PI, true);
        s.holes.push(h);
      }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1, curveSegments: 10 });
    g.translate(0, 0, -width / 2);
    g.computeVertexNormals();
    return g;
  };

  // ---------------------------------------------------------------- batching
  // Every (group, material) pair becomes one merged mesh -> few draw calls.
  const batches = new Map<string, { parent: T.Object3D; mat: T.Material; geos: T.BufferGeometry[] }>();
  const put = (parent: T.Object3D, mat: T.Material, ...geos: T.BufferGeometry[]) => {
    const k = parent.uuid + "|" + mat.uuid;
    if (!batches.has(k)) batches.set(k, { parent, mat, geos: [] });
    batches.get(k)!.geos.push(...geos);
  };
  const dummy = new THREE.Object3D();
  const inst = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, items: Item[]) => {
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    const col = new THREE.Color();
    items.forEach((it, i) => {
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      dummy.rotation.set(0, it.ry ?? 0, 0);
      dummy.scale.set(...(it.s ?? ([1, 1, 1] as Vec3)));
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (it.c !== undefined) im.setColorAt(i, col.setHex(it.c));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    return im;
  };
  const mesh = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material) => {
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const grp = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  // ---------------------------------------------------------------- textures
  const font = (px: number, w = "bold") => `${w} ${px}px Arial, Helvetica, sans-serif`;
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => canvasTexture(THREE, w, h, draw);
  const rep = (t: T.Texture) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const diag = (g: CanvasRenderingContext2D, w: number, h: number, step: number) => {
    for (let k = -h; k < w + h; k += step) {
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
  };
  // Section red with hatching: every cut face in the model.
  const hatchTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#c9472f";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(80,14,6,0.55)";
      g.lineWidth = 4;
      diag(g, w, h, 16);
    })
  );
  // The block's section faces: the floor slab (hatched, red cut line on top) over earth strata.
  const slabTex = tex(256, 256, (g, w, h) => {
    const top = Math.round(h * 0.12);
    const gr = g.createLinearGradient(0, top, 0, h);
    gr.addColorStop(0, "#5c4e42");
    gr.addColorStop(0.5, "#4b3f36");
    gr.addColorStop(1, "#3a312a");
    g.fillStyle = gr;
    g.fillRect(0, top, w, h - top);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = R() < 0.5 ? `rgba(205,190,165,${0.12 + R() * 0.2})` : `rgba(25,20,16,${0.2 + R() * 0.25})`;
      g.fillRect(R() * w, top + 6 + R() * (h - top - 10), 2 + R() * 5, 2 + R() * 3);
    }
    g.strokeStyle = "rgba(20,15,10,0.4)";
    g.lineWidth = 2;
    for (const f of [0.42, 0.7]) {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, h * f + Math.sin((x / w) * 2 * PI * 3) * 4);
      g.stroke();
    }
    g.fillStyle = "#8f989f";
    g.fillRect(0, 0, w, top);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, top);
    g.clip();
    g.strokeStyle = "rgba(40,48,56,0.5)";
    g.lineWidth = 2;
    diag(g, w, top, 16);
    g.restore();
    g.fillStyle = "#c9472f";
    g.fillRect(0, 0, w, 4);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(0, top, w, 2);
  });
  slabTex.wrapS = THREE.RepeatWrapping;
  // Ground plan: yard concrete, gravel by the process plant, the hall's epoxy floor with aisles,
  // the test bay strip, and hazard stripes round the pit.
  const GW = SX1 - SX0,
    GD = SZ1 - SZ0,
    GS = 110;
  const groundTex = tex(Math.round(GW * GS), Math.round(GD * GS), (g) => {
    const P = (x: number, z: number): [number, number] => [(x - SX0) * GS, (z - SZ0) * GS];
    const rect = (x0: number, z0: number, x1: number, z1: number, c: string) => {
      const [a, b] = P(x0, z0);
      g.fillStyle = c;
      g.fillRect(a, b, (x1 - x0) * GS, (z1 - z0) * GS);
    };
    const line = (x0: number, z0: number, x1: number, z1: number, c: string, lw: number, dash: number[] = []) => {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.setLineDash(dash);
      g.beginPath();
      g.moveTo(...P(x0, z0));
      g.lineTo(...P(x1, z1));
      g.stroke();
      g.setLineDash([]);
    };
    const hazard = (x0: number, z0: number, x1: number, z1: number) => {
      const [a, b] = P(x0, z0);
      const w = (x1 - x0) * GS,
        h = (z1 - z0) * GS;
      g.save();
      g.beginPath();
      g.rect(a, b, w, h);
      g.clip();
      g.fillStyle = "#e7b52c";
      g.fillRect(a, b, w, h);
      g.strokeStyle = "#1d1f22";
      g.lineWidth = 5;
      for (let k = -h - w; k < w + h; k += 14) {
        g.beginPath();
        g.moveTo(a + k, b + h);
        g.lineTo(a + k + h, b);
        g.stroke();
      }
      g.restore();
    };
    rect(SX0, SZ0, SX1, SZ1, "#b4b6b2");
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${0.03 + R() * 0.04})`;
      g.fillRect(R() * GW * GS, R() * GD * GS, 2, 2);
    }
    for (let x = SX0; x <= SX1; x += 0.6) line(x, SZ0, x, SZ1, "rgba(0,0,0,0.07)", 1.5);
    for (let z = SZ0; z <= SZ1; z += 0.6) line(SX0, z, SX1, z, "rgba(0,0,0,0.07)", 1.5);
    // Gravel round the process plant.
    rect(SX0, SZ0, -1.45, -1.32, "#a79d8d");
    for (let i = 0; i < 700; i++) {
      const [a, b] = P(SX0 + R() * (SX0 * -1 - 1.45), SZ0 + R() * (SZ0 * -1 - 1.32));
      g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,50,40,0.18)";
      g.fillRect(a, b, 2 + R() * 2, 2 + R() * 2);
    }
    // Yard walkway from the pump house to the hall door.
    line(-2.15, -0.35, HX0 - 0.02, -0.35, "#e7b52c", 3);
    line(-2.15, -0.15, HX0 - 0.02, -0.15, "#e7b52c", 3);
    // Machine hall floor.
    rect(HX0, HZ0, HX1, HZ1, "#9aa7a1");
    for (let x = HX0; x < HX1; x += 0.45) line(x, HZ0, x, HZ1, "rgba(0,0,0,0.05)", 1);
    line(HX0 + 0.05, -0.18, HX1 - 0.05, -0.18, "#e7b52c", 4);
    line(HX0 + 0.05, 0.02, HX1 - 0.05, 0.02, "#e7b52c", 4);
    g.strokeStyle = "#e7b52c";
    g.lineWidth = 3;
    g.setLineDash([10, 7]);
    {
      const [a, b] = P(-0.5, -2.12);
      g.strokeRect(a, b, 1.72 * GS, 1.14 * GS);
      const [c, d] = P(2.9, -1.68);
      g.strokeRect(c, d, 1.15 * GS, 1.3 * GS);
    }
    g.setLineDash([]);
    // Robot reach: a hatched ring.
    {
      const [a, b] = P(1.35, -0.62);
      g.save();
      g.beginPath();
      g.arc(a, b, 0.46 * GS, 0, 2 * PI);
      g.arc(a, b, 0.4 * GS, 0, 2 * PI, true);
      g.clip();
      g.fillStyle = "#e7b52c";
      g.fillRect(a - 60, b - 60, 120, 120);
      g.strokeStyle = "#1d1f22";
      g.lineWidth = 4;
      for (let k = -120; k < 120; k += 12) {
        g.beginPath();
        g.moveTo(a - 60 + k, b + 60);
        g.lineTo(a + 60 + k, b - 60);
        g.stroke();
      }
      g.restore();
    }
    // Test bay strip.
    rect(PX1 + 0.08, 0.28, SX1, SZ1, "#a2a6a6");
    hazard(PX1 + 0.08, 0.28, SX1, 0.34);
    // Hazard edges round the pit.
    hazard(PX0 - 0.08, PZ0 - 0.08, PX1 + 0.08, PZ0);
    hazard(PX0 - 0.08, PZ0, PX0, SZ1);
    hazard(PX1, PZ0, PX1 + 0.08, SZ1);
    // Pads under the yard machines.
    rect(-4.42, -0.22, -2.2, 1.02, "#a9aaa5");
    rect(-4.42, 1.22, -1.7, 2.62, "#a9aaa5");
  });
  const wallTex = rep(
    tex(256, 256, (g, w, h) => {
      g.fillStyle = "#7f95a4";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = "rgba(0,0,0,0.16)";
        g.fillRect(x, 0, 3, h);
        g.fillStyle = "rgba(255,255,255,0.12)";
        g.fillRect(x + 3, 0, 2, h);
      }
      const gr = g.createLinearGradient(0, 36, 0, 78);
      gr.addColorStop(0, "#d6e7f1");
      gr.addColorStop(1, "#8eb0c6");
      g.fillStyle = gr;
      g.fillRect(0, 36, w, 42);
      g.fillStyle = "#53626e";
      for (let x = 0; x < w; x += 32) g.fillRect(x, 36, 4, 42);
      g.fillRect(0, 34, w, 3);
      g.fillRect(0, 77, w, 3);
      g.fillStyle = "#5c6d7a";
      g.fillRect(0, 206, w, 50);
      g.fillStyle = "rgba(0,0,0,0.2)";
      g.fillRect(0, 206, w, 3);
    })
  );
  const roofTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#c5cbd0";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = "rgba(0,0,0,0.13)";
        g.fillRect(x, 0, 2, h);
        g.fillStyle = "rgba(255,255,255,0.18)";
        g.fillRect(x + 3, 0, 2, h);
      }
    })
  );
  const deckTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#8d949a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 16 + (j % 2) * 8,
            y = j * 16;
          g.save();
          g.translate(x + 6, y + 8);
          g.rotate(j % 2 ? 0.7 : -0.7);
          g.fillStyle = "rgba(255,255,255,0.28)";
          g.fillRect(-5, -1.5, 10, 3);
          g.fillStyle = "rgba(0,0,0,0.25)";
          g.fillRect(-5, 1.5, 10, 1);
          g.restore();
        }
    })
  );
  const brickTex = rep(
    tex(128, 128, (g, w, h) => {
      g.fillStyle = "#b29d7e";
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 4; c++) {
          const x = c * 32 + (r % 2) * 16,
            y = r * 16;
          const k = R();
          g.fillStyle = k < 0.33 ? "#dcc39d" : k < 0.66 ? "#d1b68e" : "#e3cda9";
          g.fillRect(x + 1.5, y + 1.5, 29, 13);
        }
    })
  );
  const hazardTex = rep(
    tex(64, 16, (g, w, h) => {
      g.fillStyle = "#e7b52c";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#1d1f22";
      g.lineWidth = 5;
      diag(g, w, h, 16);
    })
  );
  const louvreTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#5a636b";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) {
        g.fillStyle = "#2a3036";
        g.fillRect(0, y, w, 4);
        g.fillStyle = "rgba(255,255,255,0.15)";
        g.fillRect(0, y + 5, w, 1);
      }
    })
  );
  const hmiTex = tex(128, 160, (g, w, h) => {
    g.fillStyle = "#0d1823";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b6aa3";
    g.fillRect(0, 0, w, 18);
    g.fillStyle = "#e8f2fa";
    g.font = font(12);
    g.fillText("CNC  AUTO", 8, 13);
    g.font = font(13, "600");
    ["X  128.400", "Y  -42.115", "Z   15.020", "A   30.000", "C  270.000"].forEach((s, i) => {
      g.fillStyle = i < 3 ? "#7ff0a8" : "#ffd36a";
      g.fillText(s, 8, 38 + i * 17);
    });
    g.strokeStyle = "#6ec3ff";
    g.lineWidth = 2;
    g.strokeRect(10, 122, 108, 30);
    g.beginPath();
    for (let x = 0; x <= 100; x += 4) g.lineTo(14 + x, 137 + Math.sin(x * 0.18) * 9);
    g.stroke();
  });
  const panelTex = tex(512, 128, (g, w, h) => {
    g.fillStyle = "#c9ced3";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const x = i * (w / 6);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fillRect(x, 0, 2, h);
      g.fillStyle = "#0e1a24";
      g.fillRect(x + 14, 16, 34, 22);
      g.fillStyle = i % 2 ? "#7ff0a8" : "#6ec3ff";
      g.fillRect(x + 17, 20, 20, 3);
      g.fillRect(x + 17, 27, 26, 3);
      g.fillStyle = "#2f8f4a";
      g.beginPath();
      g.arc(x + 60, 24, 4, 0, 2 * PI);
      g.fill();
      g.fillStyle = "#c0392b";
      g.beginPath();
      g.arc(x + 60, 36, 4, 0, 2 * PI);
      g.fill();
      g.fillStyle = "#e7b52c";
      g.beginPath();
      g.moveTo(x + 30, 56);
      g.lineTo(x + 40, 74);
      g.lineTo(x + 20, 74);
      g.fill();
      g.fillStyle = "rgba(0,0,0,0.25)";
      for (let k = 0; k < 5; k++) g.fillRect(x + 14, 92 + k * 6, 50, 3);
      g.fillStyle = "#596570";
      g.fillRect(x + 72, 60, 3, 20);
    }
  });
  const signTex = tex(1024, 96, (g, w, h) => {
    g.fillStyle = "#1c2a3a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c9472f";
    g.fillRect(0, h - 10, w, 10);
    g.fillStyle = "#f2f4f6";
    g.font = font(54);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("HEAVY ENGINEERING WORKS", w / 2, h / 2 - 3);
  });
  const fasciaTex = tex(512, 40, (g, w, h) => {
    g.fillStyle = "#2b6aa3";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = font(26);
    g.textBaseline = "middle";
    g.fillText("5-AXIS  CNC", 14, h / 2 + 1);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(w - 150, h / 2 - 2, 130, 4);
  });
  const stackTex = tex(16, 64, (g, w, h) => {
    ["#ff4a3a", "#ffb02a", "#3ee07a"].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, (i * h) / 3, w, h / 3 - 2);
    });
  });
  const stackBandTex = tex(8, 256, (g, w, h) => {
    g.fillStyle = "#b9bec3";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = k % 2 ? "#f2f2ef" : "#c9472f";
      g.fillRect(0, k * 12, w, 12);
    }
  });

  // ---------------------------------------------------------------- materials
  const glow = (bucket: string, color: number, emissive: number, intensity: number) =>
    L.add(bucket, std(color, 0, 0.4, { emissive, emissiveIntensity: intensity }));
  const screen = (bucket: string, map: T.Texture, intensity = 1) =>
    L.add(bucket, std(0x0a0d12, 0, 0.35, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: intensity }));
  const people = (bucket: string) => ({
    body: L.add(bucket, std(0xffffff, 0.05, 0.75)),
    helmet: L.add(bucket, std(0xffffff, 0.1, 0.4)),
  });
  const mb = {
    slab: L.add("base", std(0xffffff, 0, 0.92, { map: slabTex, side: DS })),
    ground: L.add("base", std(0xffffff, 0, 0.88, { map: groundTex })),
    pitWall: L.add("base", std(0x9c9f9d, 0.05, 0.85, { side: DS })),
    pitFloor: L.add("base", std(0x5b5650, 0.1, 0.85)),
  };
  const yd = {
    yellow: L.add("yard", std(0xe3a82b, 0.3, 0.45)),
    dark: L.add("yard", std(0x2a2f35, 0.4, 0.5)),
    tyre: L.add("yard", std(0x17191b, 0, 0.85)),
    steel: L.add("yard", std(0xc5cbd1, 0.85, 0.3)),
    grey: L.add("yard", std(0x8a939b, 0.5, 0.45)),
    pump: L.add("yard", std(0x2c5d8a, 0.35, 0.4)),
    motor: L.add("yard", std(0x667a8a, 0.5, 0.4)),
    red: L.add("yard", std(0xc0392b, 0.3, 0.45)),
    pipe: L.add("yard", std(0x98a1a9, 0.75, 0.35)),
    insul: L.add("yard", std(0xd8dcdf, 0.8, 0.3)),
    white: L.add("yard", std(0xe8ebed, 0.15, 0.45)),
    canopy: L.add("yard", std(0x485a4e, 0.35, 0.5)),
    glass: L.add("yard", std(0x22313d, 0.4, 0.12)),
    roof: L.add("yard", std(0xffffff, 0.4, 0.5, { map: roofTex, side: DS })),
    concrete: L.add("yard", std(0xa7a8a3, 0, 0.9)),
    louvre: L.add("yard", std(0xffffff, 0.3, 0.6, { map: louvreTex })),
    band: L.add("yard", std(0xffffff, 0.2, 0.6, { map: stackBandTex })),
    green: L.add("yard", std(0x3f6e57, 0.35, 0.45)),
    rope: L.add("yard", std(0x1a1c1e, 0.6, 0.5)),
  };
  const sh = {
    wall: L.add("shell", std(0xffffff, 0.35, 0.5, { map: wallTex, side: DS })),
    roof: L.add("shell", std(0xffffff, 0.4, 0.5, { map: roofTex, side: DS })),
    glaze: L.add("shell", std(0xa9cbe0, 0.2, 0.1, { opacity: 0.45, side: DS, depthWrite: false })),
    sign: L.add("shell", std(0xffffff, 0.05, 0.55, { map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.35 })),
    cut: L.add("shell", std(0xffffff, 0.1, 0.6, { map: hatchTex, side: DS })),
  };
  const fr = {
    steel: L.add("frame", std(0x5d6c79, 0.6, 0.4)),
    yellow: L.add("frame", std(0xe0ac2e, 0.3, 0.45)),
    dark: L.add("frame", std(0x2a2f35, 0.4, 0.5)),
  };
  const hl = {
    white: L.add("hall", std(0xe2e5e8, 0.15, 0.4)),
    dark: L.add("hall", std(0x2c3137, 0.4, 0.45)),
    accent: L.add("hall", std(0x2b6aa3, 0.35, 0.35)),
    glass: L.add("hall", std(0x9cc0d4, 0.3, 0.08, { opacity: 0.32, side: DS, depthWrite: false })),
    steel: L.add("hall", std(0xc9cfd5, 0.9, 0.25)),
    alu: L.add("hall", std(0xd6dade, 0.7, 0.3)),
    hmi: screen("hall", hmiTex, 1.0),
    panel: L.add("hall", std(0xffffff, 0.2, 0.5, { map: panelTex, emissive: 0xffffff, emissiveMap: panelTex, emissiveIntensity: 0.12 })),
    motor: L.add("hall", std(0x47678a, 0.5, 0.4)),
    robot: L.add("hall", std(0xf1f2f3, 0.2, 0.35)),
    curtain: L.add("hall", std(0xe0892a, 0, 0.6, { opacity: 0.55, side: DS, depthWrite: false })),
    spark: glow("hall", 0xffe2a0, 0xffa030, 2.4),
    arc: glow("hall", 0xe6f3ff, 0xbfe0ff, 3.0),
    wheel: L.add("hall", std(0x8a5b3e, 0, 0.95)),
    stack: L.add("hall", std(0xffffff, 0, 0.4, { map: stackTex, emissive: 0xffffff, emissiveMap: stackTex, emissiveIntensity: 0.9 })),
    light: glow("hall", 0xffffff, 0xf4f8ff, 1.4),
    vessel: L.add("hall", std(0x6c7680, 0.65, 0.4)),
    yellow: L.add("hall", std(0xe2b33a, 0.3, 0.45)),
    fascia: L.add("hall", std(0xffffff, 0.2, 0.45, { map: fasciaTex, emissive: 0xffffff, emissiveMap: fasciaTex, emissiveIntensity: 0.15 })),
  };
  const dk = {
    plate: L.add("deck", std(0xffffff, 0.6, 0.45, { map: deckTex, side: DS })),
    beam: L.add("deck", std(0x3d4650, 0.5, 0.45, { side: DS })),
    rail: L.add("deck", std(0xe2b33a, 0.3, 0.45)),
    hazard: L.add("deck", std(0xffffff, 0.2, 0.6, { map: hazardTex })),
  };
  const by = {
    housing: L.add("bay", std(0x56695b, 0.35, 0.5)),
    gear: L.add("bay", std(0xbcc3ca, 0.92, 0.25)),
    gearDk: L.add("bay", std(0x8c949b, 0.9, 0.3)),
    cut: L.add("bay", std(0xffffff, 0.1, 0.6, { map: hatchTex, side: DS })),
    brg: L.add("bay", std(0xd4d9de, 0.95, 0.18, { side: DS })),
    cage: L.add("bay", std(0xc39b4c, 0.85, 0.3)),
    motor: L.add("bay", std(0x47678a, 0.5, 0.4)),
    dark: L.add("bay", std(0x2c3137, 0.4, 0.45)),
    yellow: L.add("bay", std(0xe2b33a, 0.3, 0.45)),
    coupling: L.add("bay", std(0xd0582a, 0.1, 0.6)),
    rope: L.add("bay", std(0x1a1c1e, 0.6, 0.5)),
  };
  const pt = {
    press: L.add("pit", std(0x3a4856, 0.5, 0.45)),
    chrome: L.add("pit", std(0xd6dbe0, 0.95, 0.15)),
    die: L.add("pit", std(0x6a7077, 0.8, 0.35)),
    billet: L.add("pit", std(0xffa050, 0, 0.5, { emissive: 0xff6010, emissiveIntensity: 1.5 })),
    iron: L.add("pit", std(0x46413d, 0.55, 0.6)),
    forged: L.add("pit", std(0x5d636a, 0.7, 0.45)),
    liner: L.add("pit", std(0x6e7a6c, 0.7, 0.45, { side: DS })),
    ball: L.add("pit", std(0x8c9298, 0.9, 0.3)),
    shell: L.add("pit", std(0x59636c, 0.6, 0.45, { side: DS })),
    brick: L.add("pit", std(0xffffff, 0.05, 0.85, { map: brickTex, side: DS })),
    graphite: L.add("pit", std(0x2f3236, 0.35, 0.55)),
    joint: L.add("pit", std(0x60656b, 0.5, 0.45)),
    arc: glow("pit", 0xeef6ff, 0xcfe6ff, 3.0),
    melt: L.add("pit", std(0xffb060, 0, 0.4, { emissive: 0xff6a10, emissiveIntensity: 1.8 })),
    cut: L.add("pit", std(0xffffff, 0.1, 0.6, { map: hatchTex, side: DS })),
    car: L.add("pit", std(0xd08a2a, 0.3, 0.45)),
    rail: L.add("pit", std(0x6b6f74, 0.8, 0.4)),
    copper: L.add("pit", std(0xb87333, 0.9, 0.3)),
    sand: L.add("pit", std(0xb9a27c, 0, 0.95)),
  };
  const yp = people("yard"),
    hp = people("hall"),
    pp = people("pit");

  // ---------------------------------------------------------------- shared kit
  // People: capsule body (instance-coloured hi-vis) + hard hat.
  const bodyGeo = new THREE.CapsuleGeometry(0.022, 0.085, 3, 8).translate(0, 0.064, 0);
  const hatGeo = new THREE.SphereGeometry(0.024, 10, 6, 0, 2 * PI, 0, PI / 2).translate(0, 0.128, 0);
  const crowds: { parent: T.Object3D; P: ReturnType<typeof people>; items: Item[] }[] = [];
  const HIVIS = [0xf08a24, 0xd6e04a, 0x2f5d9a, 0xf08a24];
  const HATS = [0xffffff, 0xe7b52c, 0xffffff];
  const crowd = (parent: T.Object3D, P: ReturnType<typeof people>, list: [number, number, number, number?][]) =>
    crowds.push({ parent, P, items: list.map(([x, y, z, ry], i) => ({ p: [x, y, z], ry: ry ?? 0, c: HIVIS[i % HIVIS.length] })) });
  /** A gate valve handwheel lying flat (axis up). */
  const wheelFlat = (x: number, y: number, z: number, r = 0.04) => new THREE.TorusGeometry(r, 0.007, 6, 20).rotateX(PI / 2).translate(x, y, z);
  /** I-section column from y0 to y1. */
  const iCol = (x: number, z: number, y0: number, y1: number, w = 0.075, d = 0.07) => [
    bx(x - w / 2, x + w / 2, y0, y1, z - d / 2, z - d / 2 + 0.014),
    bx(x - w / 2, x + w / 2, y0, y1, z + d / 2 - 0.014, z + d / 2),
    bx(x - 0.008, x + 0.008, y0, y1, z - d / 2, z + d / 2),
  ];

  // ================================================================ BASE: the site block in section
  {
    const c = 0.3;
    const outline: Vec2[] = [
      [SX0 + c, SZ0],
      [SX1 - c, SZ0],
      [SX1, SZ0 + c],
      [SX1, SZ1 - c],
      [SX1 - c, SZ1],
      [PX1, SZ1],
      [PX1, PZ0],
      [PX0, PZ0],
      [PX0, SZ1],
      [SX0 + c, SZ1],
      [SX0, SZ1 - c],
      [SX0, SZ0 + c],
    ];
    const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
    const top = new THREE.ShapeGeometry(shape).rotateX(-PI / 2).translate(0, G, 0);
    {
      const p = top.getAttribute("position");
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[2 * i] = (p.getX(i) - SX0) / GW;
        uv[2 * i + 1] = 1 - (p.getZ(i) - SZ0) / GD;
      }
      top.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    const groundMesh = mesh(baseG, top, mb.ground);
    groundMesh.name = "machinery-ground";
    const sec: T.BufferGeometry[] = [],
      pitw: T.BufferGeometry[] = [];
    let u = 0;
    const isPit = (a: Vec2, b: Vec2) =>
      (a[0] === PX1 && b[0] === PX1) || (a[1] === PZ0 && b[1] === PZ0) || (a[0] === PX0 && b[0] === PX0 && a[1] === PZ0);
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (isPit(a, b)) pitw.push(quad([a[0], PF, a[1]], [b[0], PF, b[1]], [b[0], G, b[1]], [a[0], G, a[1]], [0, 0, len, 1]));
      else sec.push(quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], G, b[1]], [a[0], G, a[1]], [u, 0, u + len * 1.2, 1]));
      u += len * 1.2;
    });
    // Pit floor slab and its front section face.
    sec.push(quad([PX0, 0, SZ1], [PX1, 0, SZ1], [PX1, PF, SZ1], [PX0, PF, SZ1], [0, 0, (PX1 - PX0) * 1.2, PF / G]));
    put(baseG, mb.slab, ...sec);
    put(baseG, mb.pitWall, ...pitw);
    put(baseG, mb.pitFloor, floorPlane(PX0, PX1, PZ0, SZ1, PF));
    baseG.add(contactShadow(THREE, 10.3, 7.1, 0.5, 0.003));
  }

  // ================================================================ LAYER 0: THE YARD
  let hookG: T.Group, tableG: T.Group, magG: T.Group;
  // ---- Pick-and-carry crane lifting a valve (construction equipment).
  const CX = -3.3,
    CZ = -0.85;
  {
    put(yardG, yd.yellow, rb(0.8, 0.1, 0.32, 0.02, CX, G + 0.07, CZ));
    for (const sx of [-0.27, 0.25])
      for (const sz of [-0.19, 0.19]) {
        put(yardG, yd.tyre, hz(0.075, CZ + sz - 0.035, CZ + sz + 0.035, CX + sx, G + 0.075, 22));
        put(yardG, yd.grey, hz(0.035, CZ + sz - 0.038, CZ + sz + 0.038, CX + sx, G + 0.075, 12));
      }
    put(yardG, yd.yellow, rb(0.26, 0.16, 0.3, 0.03, CX - 0.25, G + 0.17, CZ), rb(0.17, 0.2, 0.13, 0.02, CX - 0.02, G + 0.17, CZ + 0.09));
    put(yardG, yd.louvre, vPlane(0.22, 0.1, CX - 0.382, G + 0.25, CZ, -PI / 2));
    put(yardG, yd.glass, vPlane(0.1, 0.11, CX + 0.067, G + 0.3, CZ + 0.09, PI / 2), vPlane(0.12, 0.1, CX - 0.02, G + 0.3, CZ + 0.157));
    put(yardG, yd.dark, bx(CX - 0.1, CX + 0.06, G + 0.37, G + 0.38, CZ + 0.02, CZ + 0.16));
    // Outrigger beams and pads.
    put(yardG, yd.dark, bx(CX + 0.3, CX + 0.36, G + 0.04, G + 0.1, CZ - 0.3, CZ + 0.3), cyl(0.04, 0.02, CX + 0.33, G, CZ - 0.3), cyl(0.04, 0.02, CX + 0.33, G, CZ + 0.3));
    // Telescopic boom (three sections) raised over the yard.
    const th = 0.62;
    const P0: Vec3 = [CX - 0.2, G + 0.33, CZ - 0.06];
    const secs: [number, number, number, number][] = [
      [0.6, 0.1, 0.11, 0],
      [0.5, 0.082, 0.09, 0.45],
      [0.4, 0.066, 0.072, 0.85],
    ];
    for (const [len, h, w, s0] of secs)
      put(yardG, yd.yellow, new THREE.BoxGeometry(len, h, w).translate(s0 + len / 2, 0, 0).rotateZ(th).translate(...P0));
    put(yardG, yd.dark, bx(CX - 0.26, CX - 0.14, G + 0.17, G + 0.36, CZ - 0.12, CZ));
    const at = (s: number): Vec3 => [P0[0] + s * Math.cos(th), P0[1] + s * Math.sin(th), P0[2]];
    const tip = at(1.25);
    put(yardG, yd.dark, hz(0.045, tip[2] - 0.03, tip[2] + 0.03, tip[0], tip[1], 16), bar(THREE, [CX + 0.12, G + 0.17, CZ - 0.06], at(0.3), 0.028, 10));
    put(yardG, yd.steel, bar(THREE, at(0.3), at(0.44), 0.016, 8));
    // The hook and its load swing a little (animated).
    hookG = grp(yardG, tip[0], tip[1], tip[2]);
    mesh(hookG, mergeInto(THREE, [bar(THREE, [0, 0, 0], [0, -0.5, 0], 0.005, 4), bar(THREE, [0, -0.6, 0], [-0.085, -0.67, 0], 0.004, 4), bar(THREE, [0, -0.6, 0], [0.085, -0.67, 0], 0.004, 4)]), yd.rope);
    mesh(hookG, mergeInto(THREE, [rb(0.06, 0.07, 0.04, 0.012, 0, -0.57, 0), new THREE.TorusGeometry(0.022, 0.006, 6, 12, PI * 1.4).translate(0, -0.6, 0)]), yd.yellow);
    mesh(hookG, mergeInto(THREE, [sph(0.07, 0, -0.73, 0), hx(0.04, -0.12, 0.12, -0.73, 0), hx(0.065, -0.13, -0.1, -0.73, 0, 20), hx(0.065, 0.1, 0.13, -0.73, 0, 20), cyl(0.025, 0.12, 0, -0.7, 0)]), yd.pump);
    mesh(hookG, wheelFlat(0, -0.57, 0, 0.045), yd.red);
  }

  // ---- Pump house with its valve manifold (pumps & valves).
  {
    put(yardG, yd.concrete, bx(-4.42, -2.2, G, G + 0.03, -0.22, 1.02));
    const posts: T.BufferGeometry[] = [];
    for (const x of [-4.35, -3.3, -2.27]) for (const z of [-0.17, 0.97]) posts.push(bx(x - 0.02, x + 0.02, G + 0.03, G + 0.68, z - 0.02, z + 0.02));
    for (const x of [-4.35, -3.3, -2.27]) posts.push(bx(x - 0.015, x + 0.015, G + 0.66, G + 0.68, 0.4, 0.99));
    for (const z of [0.62, 0.82, 0.97]) posts.push(bx(-4.42, -2.2, G + 0.665, G + 0.68, z - 0.012, z + 0.012));
    put(yardG, yd.grey, ...posts);
    put(yardG, yd.roof, boxUV(bx(-4.44, -2.18, G + 0.68, G + 0.7, -0.25, 0.42), 6));
    // Sump tank.
    put(yardG, yd.white, cyl(0.16, 0.5, -4.15, G + 0.03, 0.42, 22), sph(0.16, -4.15, G + 0.53, 0.42, 1, 0.35, 1));
    put(yardG, yd.pipe, hx(0.035, -4.15, -2.55, G + 0.12, 0.78), hz(0.035, 0.42, 0.78, -4.15, G + 0.12));
    const PXS = [-3.7, -3.2, -2.7];
    for (const px of PXS) {
      put(yardG, yd.dark, bx(px - 0.08, px + 0.08, G + 0.03, G + 0.06, 0.08, 0.66), bx(px - 0.06, px + 0.06, G + 0.06, G + 0.08, 0.14, 0.3), hz(0.068, 0.08, 0.12, px, G + 0.14, 20));
      put(yardG, yd.motor, hz(0.065, 0.12, 0.34, px, G + 0.14, 20));
      put(yardG, yd.yellow, bx(px - 0.04, px + 0.04, G + 0.09, G + 0.19, 0.34, 0.42));
      put(yardG, yd.pump, hz(0.085, 0.42, 0.52, px, G + 0.15, 22), hz(0.04, 0.38, 0.42, px, G + 0.15), hz(0.035, 0.52, 0.78, px, G + 0.13), cyl(0.03, 0.3, px, G + 0.2, 0.47));
      put(yardG, yd.dark, sph(0.042, px, G + 0.34, 0.47), cyl(0.048, 0.012, px, G + 0.29, 0.47), cyl(0.048, 0.012, px, G + 0.38, 0.47));
      put(yardG, yd.steel, hz(0.008, 0.47, 0.6, px, G + 0.34));
      put(yardG, yd.red, new THREE.TorusGeometry(0.038, 0.007, 6, 20).translate(px, G + 0.34, 0.6));
      put(yardG, yd.white, hz(0.022, 0.49, 0.52, px + 0.035, G + 0.26, 12));
    }
    // Discharge header with inline gate valves, ending in a big butterfly valve into the main.
    put(yardG, yd.pump, hx(0.042, -3.85, -2.3, G + 0.5, 0.47), cyl(0.042, 0.5, -2.3, G, 0.47), sph(0.042, -2.3, G + 0.5, 0.47));
    for (const vx of [-3.45, -2.95]) {
      put(yardG, yd.dark, sph(0.055, vx, G + 0.5, 0.47), hx(0.058, vx - 0.07, vx - 0.06, G + 0.5, 0.47), hx(0.058, vx + 0.06, vx + 0.07, G + 0.5, 0.47));
      put(yardG, yd.steel, cyl(0.008, 0.12, vx, G + 0.5, 0.47));
      put(yardG, yd.red, wheelFlat(vx, G + 0.63, 0.47));
    }
    put(yardG, yd.dark, hx(0.075, -2.45, -2.4, G + 0.5, 0.47, 20), bx(-2.46, -2.39, G + 0.55, G + 0.63, 0.43, 0.51));
    put(yardG, yd.red, new THREE.TorusGeometry(0.04, 0.007, 6, 20).rotateY(PI / 2).translate(-2.38, G + 0.6, 0.47));
    crowd(yardG, yp, [
      [-2.75, G + 0.03, 0.88, 0],
      [-2.72, G, -0.5, -0.4],
    ]);
  }

  // ---- Compressor package and diesel genset (compressors & engines).
  {
    put(yardG, yd.concrete, bx(-4.42, -1.4, G, G + 0.03, 1.22, 2.66));
    put(yardG, yd.white, rb(0.72, 0.36, 0.42, 0.03, -3.95, G + 0.03, 1.62), cyl(0.095, 0.42, -3.38, G + 0.03, 1.5, 20), sph(0.095, -3.38, G + 0.45, 1.5, 1, 0.5, 1), rb(0.18, 0.3, 0.16, 0.02, -3.38, G + 0.03, 1.92));
    put(yardG, yd.pump, bx(-4.3, -3.6, G + 0.31, G + 0.37, 1.405, 1.835));
    put(yardG, yd.louvre, vPlane(0.5, 0.17, -3.98, G + 0.17, 1.833), vPlane(0.3, 0.17, -3.588, G + 0.17, 1.62, PI / 2));
    put(yardG, yd.glass, vPlane(0.08, 0.05, -3.7, G + 0.27, 1.834));
    put(yardG, yd.pipe, tube(THREE, [[-3.6, G + 0.3, 1.5], [-3.5, G + 0.36, 1.5], [-3.47, G + 0.36, 1.5]], 0.014, 8));
    put(yardG, yd.red, cyl(0.012, 0.05, -3.38, G + 0.5, 1.5));
    // Genset: fuel-tank base, canopy, radiator grille, exhaust silencer and stack (set forward on the pad).
    const gsG = grp(yardG, 0.3, 0, 0.2);
    put(gsG, yd.dark, bx(-3.05, -1.85, G + 0.03, G + 0.1, 1.72, 2.28));
    put(gsG, yd.canopy, rb(1.16, 0.42, 0.52, 0.03, -2.45, G + 0.1, 2.0));
    put(gsG, yd.louvre, vPlane(0.42, 0.3, -1.868, G + 0.31, 2.0, PI / 2), vPlane(0.3, 0.24, -2.85, G + 0.31, 2.262), vPlane(0.3, 0.24, -2.1, G + 0.31, 2.262));
    put(gsG, yd.glass, vPlane(0.12, 0.08, -2.47, G + 0.38, 2.262));
    put(gsG, yd.steel, hx(0.05, -2.85, -2.35, G + 0.6, 1.9), cyl(0.028, 0.22, -2.3, G + 0.58, 1.9), cyl(0.04, 0.012, -2.3, G + 0.8, 1.9));
    put(gsG, yd.dark, bx(-2.8, -2.75, G + 0.52, G + 0.58, 1.86, 1.94), bx(-2.45, -2.4, G + 0.52, G + 0.58, 1.86, 1.94));
    crowd(yardG, yp, [[-1.25, G + 0.03, 1.55, -1.2]]);
  }

  // ---- Process plant: boiler with steam drum, chimney, process column, turbine-generator.
  {
    put(yardG, yd.concrete, bx(-3.45, -2.05, G, G + 0.03, -2.78, -1.92), bx(-4.3, -3.8, G, G + 0.03, -2.65, -2.15));
    put(yardG, yd.insul, rb(1.15, 0.47, 0.62, 0.03, -2.75, G + 0.03, -2.35), hx(0.12, -3.25, -2.25, G + 0.62, -2.35, 24), sph(0.12, -3.25, G + 0.62, -2.35, 0.45, 1, 1), sph(0.12, -2.25, G + 0.62, -2.35, 0.45, 1, 1));
    put(yardG, yd.dark, bx(-3.34, -2.16, G + 0.18, G + 0.2, -2.67, -2.03), bx(-3.34, -2.16, G + 0.35, G + 0.37, -2.67, -2.03), bx(-3.1, -3.0, G + 0.5, G + 0.52, -2.42, -2.28), bx(-2.5, -2.4, G + 0.5, G + 0.52, -2.42, -2.28));
    put(yardG, yd.red, rb(0.1, 0.3, 0.34, 0.02, -2.12, G + 0.07, -2.35), hx(0.07, -2.07, -1.98, G + 0.22, -2.35, 16));
    put(yardG, yd.dark, bx(-2.25, -1.8, G + 0.38, G + 0.5, -2.64, -2.46));
    // Chimney with red and white bands at the top.
    {
      const ch = new THREE.CylinderGeometry(0.085, 0.1, 2.0, 20, 1, true).translate(-1.72, G + 1.0, -2.55);
      put(yardG, yd.band, ch);
      put(yardG, yd.grey, cyl(0.16, 0.02, -1.72, G + 1.55, -2.55, 20));
    }
    // Process column with platforms and a ladder.
    put(yardG, yd.white, cyl(0.14, 1.65, -4.05, G + 0.12, -2.4, 24), sph(0.14, -4.05, G + 1.77, -2.4, 1, 0.5, 1), hx(0.07, -3.85, -3.55, G + 0.17, -2.15));
    put(yardG, yd.dark, cyl(0.16, 0.12, -4.05, G, -2.4, 24));
    const ring = (y: number) => new THREE.CylinderGeometry(0.24, 0.24, 0.015, 24).translate(-4.05, y, -2.4);
    put(yardG, yd.grey, ring(G + 0.6), ring(G + 1.1), ring(G + 1.55));
    {
      const lad: T.BufferGeometry[] = [];
      for (const dz of [-0.04, 0.04]) lad.push(bar(THREE, [-3.88, G, -2.4 + dz], [-3.88, G + 1.6, -2.4 + dz], 0.006, 4));
      for (let y = G + 0.08; y < G + 1.6; y += 0.08) lad.push(bar(THREE, [-3.88, y, -2.44], [-3.88, y, -2.36], 0.004, 4));
      put(yardG, yd.grey, ...lad);
      put(yardG, yd.grey, railing(THREE, Array.from({ length: 17 }, (_, i) => [-4.05 + 0.235 * Math.cos((i / 16) * 2 * PI), G + 1.555, -2.4 + 0.235 * Math.sin((i / 16) * 2 * PI)] as Vec3), 0.08, 0.004, 0.12));
    }
    put(yardG, yd.insul, tube(THREE, [[-4.05, G + 1.82, -2.4], [-3.75, G + 1.85, -2.6], [-3.55, G + 1.4, -2.8], [-3.5, G + 1.0, -2.82]], 0.03, 8), hx(0.07, -3.62, -3.32, G + 0.95, -2.84, 16));
    // Turbine-generator on its pedestal, fed from the steam drum.
    put(yardG, yd.concrete, bx(-3.62, -2.38, G, G + 0.12, -1.76, -1.44));
    put(yardG, yd.motor, new THREE.CylinderGeometry(0.1, 0.16, 0.42, 24).rotateZ(PI / 2).translate(-3.3, G + 0.28, -1.6));
    put(yardG, yd.green, hx(0.13, -3.04, -2.55, G + 0.28, -1.6, 24), hx(0.08, -2.55, -2.45, G + 0.28, -1.6, 16));
    put(yardG, yd.steel, hx(0.03, -3.09, -3.04, G + 0.28, -1.6, 12));
    put(yardG, yd.insul, tube(THREE, [[-3.25, G + 0.62, -2.35], [-3.55, G + 0.66, -2.2], [-3.55, G + 0.6, -1.7], [-3.42, G + 0.4, -1.6]], 0.03, 8));
    crowd(yardG, yp, [[-2.3, G + 0.03, -1.8, 0.6]]);
  }

  // ================================================================ LAYER 0: HALL SHELL (walls, roof, frame, EOT crane)
  const BW = (HZ1 - HZ0) / 4;
  const COLS = [-1.3, -0.2, 0.9, 2.0, 3.05, 4.1];
  {
    const wl: T.BufferGeometry[] = [];
    // North wall (inner face is what the camera sees) and the west wall, full height.
    wl.push(quad([HX0, G, HZ0], [HX1, G, HZ0], [HX1, EAVE, HZ0], [HX0, EAVE, HZ0], [0, 0, (HX1 - HX0) * 1.6, 1]));
    wl.push(quad([HX0, G, HZ1], [HX0, G, HZ0], [HX0, EAVE, HZ0], [HX0, EAVE, HZ1], [0, 0, (HZ1 - HZ0) * 1.6, 1]));
    // East wall only at the back: the rest is cut away, its edge drawn in section.
    const EZ = HZ0 + 1.2;
    wl.push(quad([HX1, G, HZ0], [HX1, G, EZ], [HX1, EAVE, EZ], [HX1, EAVE, HZ0], [0, 0, 1.2 * 1.6, 1]));
    put(yardG, sh.wall, ...wl);
    put(yardG, sh.cut, boxUV(bx(HX1 - 0.015, HX1 + 0.015, G, EAVE + RH * 0.4, EZ - 0.012, EZ + 0.012), 8));
    // Gables: every bay on the west, the back bay on the east.
    const gab: T.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const z = HZ0 + k * BW;
      gab.push(tri([HX0, EAVE + RH, z], [HX0, EAVE, z], [HX0, EAVE, z + BW]));
    }
    gab.push(tri([HX1, EAVE + RH, HZ0], [HX1, EAVE, HZ0], [HX1, EAVE, HZ0 + BW]));
    put(yardG, sh.roof, ...gab.map((g) => boxUV(g, 4)));
    // Saw-tooth roof: the two back bays clad with north lights, the two front bays stripped.
    const roofG: T.BufferGeometry[] = [],
      glz: T.BufferGeometry[] = [],
      stl: T.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const z = HZ0 + k * BW;
      if (k < 2) {
        roofG.push(quad([HX0 - 0.04, EAVE + RH, z], [HX1 + 0.04, EAVE + RH, z], [HX1 + 0.04, EAVE, z + BW], [HX0 - 0.04, EAVE, z + BW], [0, 0, (HX1 - HX0) * 5, 1]));
        glz.push(quad([HX0, EAVE, z], [HX1, EAVE, z], [HX1, EAVE + RH, z], [HX0, EAVE + RH, z]));
      } else {
        for (const x of COLS) stl.push(bar(THREE, [x, EAVE + RH, z], [x, EAVE, z + BW], 0.012, 6), bar(THREE, [x, EAVE, z], [x, EAVE + RH, z], 0.01, 6));
        for (const f of [0.15, 0.5, 0.85]) {
          const y = EAVE + RH * (1 - f),
            zz = z + BW * f;
          stl.push(bx(HX0, HX1, y - 0.009, y + 0.009, zz - 0.009, zz + 0.009));
        }
        stl.push(bx(HX0, HX1, EAVE + RH - 0.012, EAVE + RH + 0.012, z - 0.012, z + 0.012));
      }
      stl.push(bx(HX0, HX1, EAVE - 0.06, EAVE, z + BW - 0.025, z + BW + 0.025));
    }
    stl.push(bx(HX0, HX1, EAVE - 0.06, EAVE, HZ0 - 0.025, HZ0 + 0.025));
    put(yardG, sh.roof, ...roofG);
    put(yardG, sh.glaze, ...glz);
    // Columns, crane runway with brackets.
    for (const x of COLS) for (const z of [HZ0 + 0.04, HZ1]) stl.push(...iCol(x, z, G, EAVE));
    for (const z of [HZ0 + 0.1, HZ1 - 0.08]) {
      stl.push(bx(HX0, HX1, EAVE - 0.24, EAVE - 0.16, z - 0.03, z + 0.03));
      for (const x of COLS) stl.push(bx(x - 0.03, x + 0.03, EAVE - 0.28, EAVE - 0.24, z - 0.04, z + 0.04));
    }
    put(yardG, fr.steel, ...stl);
    // Overhead (EOT) crane: twin box girders, end trucks, trolley and hook.
    const ex = 2.45;
    put(
      yardG,
      fr.yellow,
      bx(ex - 0.12, ex - 0.06, EAVE - 0.16, EAVE - 0.05, HZ0 + 0.06, HZ1 - 0.06),
      bx(ex + 0.06, ex + 0.12, EAVE - 0.16, EAVE - 0.05, HZ0 + 0.06, HZ1 - 0.06),
      bx(ex - 0.17, ex + 0.17, EAVE - 0.2, EAVE - 0.12, HZ0 + 0.05, HZ0 + 0.17),
      bx(ex - 0.17, ex + 0.17, EAVE - 0.2, EAVE - 0.12, HZ1 - 0.15, HZ1 - 0.03),
      rb(0.08, 0.08, 0.06, 0.012, ex, G + 0.6, -1.1)
    );
    put(yardG, fr.dark, bx(ex - 0.13, ex + 0.13, EAVE - 0.05, EAVE + 0.03, -1.22, -0.98), hx(0.035, ex - 0.1, ex + 0.1, EAVE + 0.06, -1.1), bar(THREE, [ex - 0.02, EAVE - 0.05, -1.1], [ex - 0.02, G + 0.68, -1.1], 0.004, 4), bar(THREE, [ex + 0.02, EAVE - 0.05, -1.1], [ex + 0.02, G + 0.68, -1.1], 0.004, 4), new THREE.TorusGeometry(0.022, 0.006, 6, 12, PI * 1.4).translate(ex, G + 0.57, -1.1));
    // Roof sign over the back bay.
    put(yardG, sh.sign, vPlane(2.7, 0.18, 1.4, EAVE + RH + 0.12, HZ0 + 0.012));
    put(yardG, fr.steel, bx(0.3, 0.33, EAVE + RH, EAVE + RH + 0.03, HZ0, HZ0 + 0.02), bx(2.47, 2.5, EAVE + RH, EAVE + RH + 0.03, HZ0, HZ0 + 0.02));
  }

  // ================================================================ LAYER 1: MACHINE HALL
  // ---- 5-axis CNC machining centre (the hero).
  const X0 = -0.35,
    X1 = 1.05,
    Z0 = -2.0,
    Z1 = -1.1,
    YT = G + 0.72;
  {
    put(hallG, hl.dark, bx(X0 - 0.02, X1 + 0.02, G, G + 0.08, Z0 - 0.02, Z1 + 0.02));
    put(
      hallG,
      hl.white,
      rb(0.06, 0.64, Z1 - Z0, 0.02, X0 + 0.03, G + 0.08, (Z0 + Z1) / 2),
      rb(0.06, 0.64, Z1 - Z0, 0.02, X1 - 0.03, G + 0.08, (Z0 + Z1) / 2),
      bx(X0, X1, G + 0.08, YT - 0.02, Z0, Z0 + 0.04),
      rb(X1 - X0 + 0.02, 0.06, Z1 - Z0 + 0.04, 0.02, (X0 + X1) / 2, YT - 0.06, (Z0 + Z1) / 2 + 0.01),
      bx(X0, X1, G + 0.08, G + 0.26, Z1 - 0.05, Z1),
      bx(X0, X1, G + 0.6, YT - 0.04, Z1 - 0.04, Z1 + 0.004),
      // Sliding door, slid over the left half.
      bx(X0 + 0.05, 0.38, G + 0.26, G + 0.31, Z1 + 0.005, Z1 + 0.03),
      bx(X0 + 0.05, 0.38, G + 0.55, G + 0.6, Z1 + 0.005, Z1 + 0.03),
      bx(X0 + 0.05, X0 + 0.1, G + 0.31, G + 0.55, Z1 + 0.005, Z1 + 0.03),
      bx(0.3, 0.38, G + 0.31, G + 0.55, Z1 + 0.005, Z1 + 0.03),
      // Electrical cabinet on the back, spindle column.
      bx(X0 + 0.2, X0 + 0.65, G + 0.08, G + 0.62, Z0 - 0.14, Z0),
      bx(0.5, 0.74, G + 0.26, YT - 0.06, Z0 + 0.04, Z0 + 0.2)
    );
    put(hallG, hl.fascia, vPlane(X1 - X0 - 0.06, 0.07, (X0 + X1) / 2, G + 0.64, Z1 + 0.006));
    put(hallG, hl.glass, vPlane(0.3 - (X0 + 0.1), 0.24, (X0 + 0.1 + 0.3) / 2, G + 0.43, Z1 + 0.018));
    put(hallG, hl.steel, bx(0.335, 0.35, G + 0.36, G + 0.5, Z1 + 0.03, Z1 + 0.045), cyl(0.035, 0.06, 0.62, G + 0.5, -1.5, 16), cyl(0.012, 0.05, 0.62, G + 0.45, -1.5, 10));
    put(hallG, hl.dark, vPlane(X1 - X0 - 0.12, 0.34, (X0 + X1) / 2, G + 0.43, Z0 + 0.045), bx(X0 + 0.06, X1 - 0.06, G + 0.24, G + 0.26, Z0 + 0.04, Z1 - 0.05), bx(0.54, 0.7, G + 0.56, YT - 0.06, Z0 + 0.2, -1.42));
    put(hallG, hl.light, bx(0.0, X1 - 0.08, G + 0.635, G + 0.645, Z1 - 0.12, Z1 - 0.09));
    // Trunnion table with a part on it travels under the spindle (animated).
    tableG = grp(hallG, 0.62, G + 0.26, -1.5);
    mesh(tableG, mergeInto(THREE, [bx(-0.18, 0.18, 0, 0.03, -0.18, 0.18), cyl(0.09, 0.02, 0, 0.08, 0, 24)]), hl.steel);
    mesh(tableG, mergeInto(THREE, [bx(-0.17, -0.13, 0.03, 0.16, -0.08, 0.08), bx(0.13, 0.17, 0.03, 0.16, -0.08, 0.08), bx(-0.13, 0.13, 0.05, 0.08, -0.08, 0.08), cyl(0.022, 0.012, 0, 0.17, 0, 12)]), hl.dark);
    mesh(tableG, rb(0.12, 0.07, 0.1, 0.01, 0, 0.1, 0), hl.alu);
    // Tool magazine on the west side indexes round (animated).
    put(hallG, hl.dark, bx(X0 - 0.03, X0, G + 0.3, G + 0.56, -1.65, -1.45));
    magG = grp(hallG, X0 - 0.05, G + 0.43, -1.55);
    {
      const tools: T.BufferGeometry[] = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 2 * PI,
          y = 0.165 * Math.sin(a),
          z = 0.165 * Math.cos(a);
        tools.push(bar(THREE, [-0.02, y, z], [-0.07, y, z], 0.016, 8), bar(THREE, [-0.07, y, z], [-0.1, y, z], 0.007, 6));
      }
      mesh(magG, new THREE.CylinderGeometry(0.2, 0.2, 0.035, 32).rotateZ(PI / 2), hl.dark);
      mesh(magG, mergeInto(THREE, tools), hl.steel);
    }
    // Control pendant on a swing arm, stack light, chip conveyor and bin.
    {
      const ry = 0.6,
        px = X1 + 0.13,
        py = G + 0.45,
        pz = Z1 + 0.1;
      put(hallG, hl.dark, bar(THREE, [X1, G + 0.62, Z1 - 0.02], [px - 0.03, G + 0.58, pz - 0.03], 0.012, 6), roundedBox(THREE, 0.16, 0.2, 0.035, 0.01).rotateY(ry).translate(px, py, pz));
      put(hallG, hl.hmi, new THREE.PlaneGeometry(0.13, 0.16).rotateY(ry).translate(px + Math.sin(ry) * 0.019, py, pz + Math.cos(ry) * 0.019));
    }
    put(hallG, hl.steel, cyl(0.008, 0.04, X1 - 0.1, YT, Z0 + 0.12, 8));
    put(hallG, hl.stack, cyl(0.022, 0.12, X1 - 0.1, YT + 0.04, Z0 + 0.12, 16));
    put(hallG, hl.dark, new THREE.BoxGeometry(0.36, 0.05, 0.14).rotateZ(0.6).translate(X1 + 0.13, G + 0.19, -1.8));
    put(hallG, hl.yellow, bx(X1 + 0.2, X1 + 0.42, G, G + 0.16, -1.93, -1.67));
  }
  // ---- CNC lathe beside it.
  {
    put(hallG, hl.dark, bx(-1.2, -0.55, G, G + 0.06, -1.0, -0.6));
    put(hallG, hl.white, rb(0.65, 0.36, 0.4, 0.03, -0.875, G + 0.06, -0.8));
    put(hallG, hl.glass, vPlane(0.3, 0.16, -0.95, G + 0.26, -0.597));
    put(hallG, hl.accent, vPlane(0.6, 0.03, -0.875, G + 0.385, -0.597));
    put(hallG, hl.hmi, vPlane(0.08, 0.1, -0.67, G + 0.26, -0.597));
    put(hallG, hl.steel, hx(0.06, -1.12, -1.07, G + 0.25, -0.72, 18));
    put(hallG, hl.alu, hx(0.025, -1.07, -0.85, G + 0.25, -0.72, 12));
  }
  // ---- Robot arm, motor on its test plinth, drive panels (automation, motors & drives).
  const robot = (() => {
    put(hallG, hl.dark, cyl(0.085, 0.05, 1.35, G, -0.62, 20));
    const root = grp(hallG, 1.35, G + 0.05, -0.62);
    const yaw = grp(root);
    mesh(yaw, mergeInto(THREE, [cyl(0.07, 0.1, 0, 0, 0, 20), rb(0.12, 0.1, 0.1, 0.025, 0, 0.07, 0)]), hl.robot);
    mesh(yaw, hz(0.045, -0.065, 0.065, 0, 0.14, 16), hl.dark);
    const sh1 = grp(yaw, 0, 0.14, 0);
    mesh(sh1, rb(0.07, 0.3, 0.08, 0.025, 0, 0, 0), hl.robot);
    mesh(sh1, hz(0.04, -0.055, 0.055, 0, 0.3, 16), hl.dark);
    const el = grp(sh1, 0, 0.3, 0);
    mesh(el, mergeInto(THREE, [rb(0.28, 0.06, 0.07, 0.02, 0.12, -0.03, 0), rb(0.08, 0.08, 0.08, 0.02, -0.04, -0.04, 0)]), hl.robot);
    mesh(el, hz(0.03, -0.04, 0.04, 0.26, 0, 12), hl.dark);
    const wr = grp(el, 0.26, 0, 0);
    mesh(wr, mergeInto(THREE, [cyl(0.025, 0.03, 0, -0.05, 0, 12), bx(-0.03, 0.03, -0.08, -0.05, -0.02, 0.02), bx(-0.03, -0.02, -0.12, -0.08, -0.01, 0.01), bx(0.02, 0.03, -0.12, -0.08, -0.01, 0.01)]), hl.dark);
    return { yaw, sh1, el, wr };
  })();
  {
    put(hallG, hl.steel, bx(1.66, 1.96, G + 0.1, G + 0.12, -0.52, -0.26), ...[1.68, 1.94].flatMap((x) => [-0.5, -0.28].map((z) => bx(x - 0.01, x + 0.01, G, G + 0.1, z - 0.01, z + 0.01))));
    put(hallG, hl.alu, bx(1.7, 1.78, G + 0.12, G + 0.17, -0.48, -0.4), bx(1.82, 1.9, G + 0.12, G + 0.17, -0.38, -0.3));
    // Drive and control panels along the back wall, cable tray above.
    put(hallG, hl.white, bx(1.2, 2.9, G + 0.03, G + 0.6, -2.76, -2.52));
    put(hallG, hl.dark, bx(1.18, 2.92, G, G + 0.03, -2.78, -2.5));
    put(hallG, hl.panel, vPlane(1.7, 0.56, 2.05, G + 0.315, -2.518));
    put(hallG, hl.yellow, bx(1.2, 2.9, G + 0.68, G + 0.71, -2.72, -2.56));
    // Large induction motor on a test plinth, with its drive.
    put(hallG, hl.dark, bx(1.98, 2.56, G, G + 0.07, -1.86, -1.44), hx(0.125, 1.98, 2.06, G + 0.21, -1.65, 24));
    const fins: T.BufferGeometry[] = [hx(0.12, 2.06, 2.42, G + 0.21, -1.65, 28), sph(0.12, 2.42, G + 0.21, -1.65, 0.3, 1, 1, 20), bx(2.18, 2.3, G + 0.32, G + 0.4, -1.72, -1.58), bx(2.1, 2.38, G + 0.07, G + 0.11, -1.76, -1.54)];
    for (let k = 0; k < 9; k++) fins.push(hx(0.133, 2.09 + k * 0.035, 2.098 + k * 0.035, G + 0.21, -1.65, 28));
    put(hallG, hl.motor, ...fins);
    put(hallG, hl.steel, hx(0.02, 2.44, 2.54, G + 0.21, -1.65, 10));
    put(hallG, hl.accent, hx(0.04, 2.5, 2.54, G + 0.21, -1.65, 16));
    put(hallG, hl.white, bx(2.64, 2.8, G, G + 0.42, -1.74, -1.58));
    put(hallG, hl.hmi, vPlane(0.1, 0.12, 2.72, G + 0.32, -1.578));
    put(hallG, hl.dark, tube(THREE, [[2.72, G + 0.02, -1.6], [2.6, G + 0.02, -1.5], [2.3, G + 0.02, -1.48], [2.24, G + 0.33, -1.6]], 0.01, 6));
  }
  // ---- Welding cell: column-and-boom welder on a vessel on turning rolls; pedestal grinder.
  {
    for (const rx of [3.15, 3.75]) {
      put(hallG, hl.yellow, bx(rx - 0.08, rx + 0.08, G, G + 0.07, -1.05, -0.75));
      put(hallG, hl.dark, hx(0.04, rx - 0.05, rx + 0.05, G + 0.1, -0.97, 14), hx(0.04, rx - 0.05, rx + 0.05, G + 0.1, -0.83, 14));
    }
    put(hallG, hl.vessel, hx(0.17, 3.02, 3.88, G + 0.27, -0.9, 32), sph(0.17, 3.88, G + 0.27, -0.9, 0.4, 1, 1, 24), sph(0.17, 3.02, G + 0.27, -0.9, 0.4, 1, 1, 24));
    put(hallG, hl.dark, new THREE.TorusGeometry(0.171, 0.006, 6, 48).rotateY(PI / 2).translate(3.45, G + 0.27, -0.9));
    put(hallG, hl.yellow, bx(3.38, 3.52, G, G + 0.86, -1.62, -1.48), bx(3.4, 3.5, G + 0.62, G + 0.7, -1.48, -0.84));
    put(hallG, hl.dark, bx(3.3, 3.6, G, G + 0.04, -1.7, -1.4), bx(3.36, 3.54, G + 0.58, G + 0.74, -1.64, -1.46), bx(3.41, 3.49, G + 0.54, G + 0.62, -0.95, -0.86), hx(0.045, 3.41, 3.49, G + 0.75, -1.3, 16));
    put(hallG, hl.steel, bar(THREE, [3.45, G + 0.54, -0.9], [3.45, G + 0.47, -0.9], 0.01, 8));
    // Welding curtains on the far sides (the camera's side stays open).
    put(hallG, hl.curtain, vPlane(1.0, 0.45, 2.97, G + 0.3, -1.0, PI / 2), vPlane(0.45, 0.45, 3.2, G + 0.3, -1.55));
    put(hallG, hl.steel, bx(2.96, 2.98, G + 0.52, G + 0.54, -1.5, -0.5), bx(2.96, 2.98, G, G + 0.54, -0.52, -0.5), bx(2.96, 2.98, G, G + 0.54, -1.52, -1.5), bx(2.97, 3.43, G + 0.52, G + 0.54, -1.56, -1.54));
    // Pedestal grinder.
    put(hallG, hl.dark, cyl(0.025, 0.3, 3.95, G, -0.42, 10), cyl(0.07, 0.02, 3.95, G, -0.42, 16), bx(3.82, 3.88, G + 0.25, G + 0.27, -0.4, -0.3));
    put(hallG, hl.motor, hx(0.045, 3.89, 4.01, G + 0.33, -0.42, 16));
    put(hallG, hl.wheel, hx(0.065, 3.84, 3.87, G + 0.33, -0.42, 24), hx(0.065, 4.03, 4.06, G + 0.33, -0.42, 24));
    put(hallG, hl.steel, hx(0.01, 3.83, 4.07, G + 0.33, -0.42, 8));
    crowd(hallG, hp, [
      [0.15, G, -0.86, PI],
      [3.86, G, -0.22, PI],
      [2.55, G, -2.3, PI],
    ]);
  }
  // Sparks and arc glows (flicker, animated).
  const streaks = (n: number, dir: Vec3, spread: number, len: number) => {
    const out: T.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3(dir[0] + (R() - 0.5) * spread, dir[1] + (R() - 0.5) * spread, dir[2] + (R() - 0.5) * spread).normalize();
      const l = len * (0.4 + R() * 0.8);
      out.push(bar(THREE, [d.x * 0.01, d.y * 0.01, d.z * 0.01], [d.x * l, d.y * l, d.z * l], 0.0025, 3));
    }
    return mergeInto(THREE, out);
  };
  const weldSparks = mesh(hallG, streaks(16, [0, 0.6, 0], 2.2, 0.09), hl.spark);
  weldSparks.position.set(3.45, G + 0.445, -0.9);
  const weldArc = mesh(hallG, sph(0.02, 3.45, G + 0.445, -0.9, 1, 1, 1, 10), hl.arc);
  const grindSparks = mesh(hallG, streaks(14, [0, -0.5, 1], 0.7, 0.16), hl.spark);
  grindSparks.position.set(3.855, G + 0.28, -0.37);

  // ================================================================ LAYER 2: DECK OVER THE PIT
  {
    const ds = new THREE.Shape(
      ([
        [PX0, PZ0],
        [PX1, PZ0],
        [PX1, DZ1],
        [PX0, DZ1],
      ] as Vec2[]).map(([x, z]) => new THREE.Vector2(x, -z))
    );
    const hole = new THREE.Path();
    hole.absarc(FURN[0], -FURN[2], 0.42, 0, 2 * PI, true);
    ds.holes.push(hole);
    put(bayG, dk.plate, boxUV(new THREE.ShapeGeometry(ds, 24).rotateX(-PI / 2).translate(0, G, 0), 5));
    put(
      bayG,
      dk.beam,
      bx(PX0, PX1, G - 0.12, G - 0.002, DZ1 - 0.03, DZ1),
      new THREE.CylinderGeometry(0.42, 0.42, 0.11, 32, 1, true).translate(FURN[0], G - 0.055, FURN[2]),
      ...[0.0, 1.0, 1.95].map((x) => bx(x - 0.03, x + 0.03, G - 0.12, G - 0.005, PZ0, DZ1)),
      ...[0.3, 1.6].map((x) => bx(x - 0.035, x + 0.035, PF, G - 0.12, DZ1 - 0.08, DZ1 - 0.01))
    );
    put(bayG, dk.hazard, boxUV(vPlane(PX1 - PX0, 0.05, (PX0 + PX1) / 2, G - 0.035, DZ1 + 0.002), 1).scale(1, 1, 1));
    put(
      bayG,
      dk.rail,
      railing(THREE, Array.from({ length: 25 }, (_, i) => [FURN[0] + 0.46 * Math.cos((i / 24) * 2 * PI), G, FURN[2] + 0.46 * Math.sin((i / 24) * 2 * PI)] as Vec3), 0.1, 0.004, 0.14),
      railing(THREE, [[PX0 + 0.04, G, DZ1 - 0.05], [PX1 - 0.04, G, DZ1 - 0.05]], 0.1, 0.004, 0.18),
      railing(THREE, [[PX0 - 0.04, G, DZ1], [PX0 - 0.04, G, SZ1 - 0.04]], 0.1, 0.004, 0.18),
      railing(THREE, [[PX1 + 0.04, G, DZ1], [PX1 + 0.04, G, SZ1 - 0.04]], 0.1, 0.004, 0.18)
    );
  }

  // ================================================================ LAYER 2: TEST BAY (east strip)
  // ---- Big spherical roller bearing, cut open, on a cradle.
  {
    const C: Vec3 = [3.85, G + 0.36, 0.7];
    const place = (g: T.BufferGeometry) => g.rotateX(PI / 2).translate(C[0], C[1], C[2]);
    const phi0 = PI,
      phiLen = 1.5 * PI;
    const outer = latheCut([[0.255, -0.08], [0.3, -0.08], [0.3, 0.08], [0.255, 0.08], [0.255, -0.08]], 64, phi0, phiLen);
    const inner = latheCut([[0.15, -0.085], [0.19, -0.085], [0.19, 0.085], [0.15, 0.085], [0.15, -0.085]], 48, phi0, phiLen);
    const cage = latheCut([[0.205, -0.006], [0.24, -0.006], [0.24, 0.006], [0.205, 0.006], [0.205, -0.006]], 48, phi0, phiLen);
    put(bayG, by.brg, place(outer.body), place(inner.body));
    put(bayG, by.cut, ...[...outer.caps, ...inner.caps].map((g) => boxUV(place(g), 10)));
    put(bayG, by.cage, place(cage.body), ...cage.caps.map(place));
    const rollers: T.BufferGeometry[] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const phi = phi0 + ((i + 0.5) / n) * phiLen;
      for (const a of [-0.042, 0.042]) {
        const r = 0.222;
        rollers.push(place(new THREE.CylinderGeometry(0.027, 0.027, 0.07, 12).rotateZ(a > 0 ? -0.18 : 0.18).translate(r * Math.sin(phi), a, r * Math.cos(phi))));
      }
    }
    put(bayG, by.gear, ...rollers);
    put(bayG, by.dark, bx(3.55, 4.15, G, G + 0.04, 0.58, 0.82), bx(3.58, 3.7, G + 0.04, G + 0.12, 0.6, 0.8), bx(4.0, 4.12, G + 0.04, G + 0.12, 0.6, 0.8));
    // A stack of smaller bearings.
    const small: T.BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) small.push(new THREE.LatheGeometry([[0.07, 0], [0.11, 0], [0.11, 0.045], [0.07, 0.045], [0.07, 0]].map((p) => new THREE.Vector2(p[0], p[1])), 28).translate(4.22, G + 0.02 + k * 0.05, 0.45));
    put(bayG, by.brg, ...small);
    put(bayG, by.dark, bx(4.08, 4.36, G, G + 0.02, 0.32, 0.58));
  }
  // ---- Two-stage gearbox, cover off and cut open, motor in and brake out.
  const M = 0.01,
    N1 = 15,
    N2 = 38,
    N3 = 17,
    N4 = 40;
  const YS = G + 0.32,
    XIN = 3.52,
    XMID = XIN + ((N1 + N2) * M) / 2,
    XOUT = XMID + ((N3 + N4) * M) / 2;
  const Z_S1 = 1.66,
    Z_S2 = 1.82;
  const gears = (() => {
    const mk = (N: number, w: number, bore: number, x: number, z: number, mat: T.Material) => {
      const m = mesh(bayG, gearGeo(N, M, w, bore), mat);
      m.position.set(x, YS, z);
      return m;
    };
    return {
      g1: mk(N1, 0.06, 0.018, XIN, Z_S1, by.gearDk),
      g2: mk(N2, 0.06, 0.022, XMID, Z_S1, by.gear),
      g3: mk(N3, 0.08, 0.022, XMID, Z_S2, by.gearDk),
      g4: mk(N4, 0.08, 0.026, XOUT, Z_S2, by.gear),
    };
  })();
  {
    const hx0 = 3.38,
      hx1 = 4.33,
      hz0 = 1.52,
      hz1 = 1.98,
      hy0 = G + 0.06;
    put(bayG, by.dark, bx(3.34, 4.37, G, G + 0.03, 1.0, 2.62), bx(hx0 - 0.02, hx1 + 0.02, G + 0.03, hy0, hz0 - 0.02, hz1 + 0.02));
    put(
      bayG,
      by.housing,
      bx(hx0, hx1, hy0, YS, hz0, hz0 + 0.03),
      bx(hx0, hx0 + 0.03, hy0, YS, hz0, hz1),
      bx(hx1 - 0.03, hx1, hy0, YS, hz0, hz1),
      bx(hx0, hx1, hy0, hy0 + 0.03, hz0, hz1),
      ...[XIN, XMID, XOUT].map((x) => hz(0.055, hz0 - 0.05, hz0, x, YS - 0.01, 20))
    );
    put(bayG, by.gear, bx(hx0 - 0.02, hx1 + 0.02, YS - 0.012, YS, hz0 - 0.02, hz0 + 0.04), bx(hx0 - 0.02, hx0 + 0.05, YS - 0.012, YS, hz0, hz1), bx(hx1 - 0.05, hx1 + 0.02, YS - 0.012, YS, hz0, hz1));
    // Section faces where the front wall was cut away.
    put(bayG, by.cut, ...[vPlane(0.03, YS - hy0, hx0 + 0.015, (hy0 + YS) / 2, hz1 + 0.001), vPlane(0.03, YS - hy0, hx1 - 0.015, (hy0 + YS) / 2, hz1 + 0.001), vPlane(hx1 - hx0, 0.03, (hx0 + hx1) / 2, hy0 + 0.015, hz1 + 0.001)].map((g) => boxUV(g, 10)));
    // Shafts, coupling, input motor, output brake.
    put(bayG, by.gear, hz(0.018, hz0 - 0.04, 2.16, XIN, YS, 12), hz(0.022, hz0 - 0.04, 1.9, XMID, YS, 12), hz(0.026, 1.36, 1.9, XOUT, YS, 12), hz(0.045, 2.02, 2.06, XIN, YS, 18), hz(0.045, 2.1, 2.14, XIN, YS, 18), hz(0.05, 1.32, 1.36, XOUT, YS, 18), hz(0.05, 1.4, 1.44, XOUT, YS, 18));
    put(bayG, by.coupling, hz(0.05, 2.06, 2.1, XIN, YS, 18), hz(0.055, 1.36, 1.4, XOUT, YS, 18));
    const mf: T.BufferGeometry[] = [hz(0.11, 2.16, 2.46, XIN, YS, 28), bx(XIN - 0.08, XIN + 0.08, YS + 0.08, YS + 0.15, 2.24, 2.36)];
    for (let k = 0; k < 7; k++) mf.push(hz(0.122, 2.19 + k * 0.038, 2.198 + k * 0.038, XIN, YS, 28));
    put(bayG, by.motor, ...mf);
    put(bayG, by.dark, hz(0.115, 2.46, 2.55, XIN, YS, 24), bx(XIN - 0.1, XIN + 0.1, G, YS - 0.1, 2.18, 2.46), bx(XOUT - 0.12, XOUT + 0.12, G, YS - 0.11, 1.07, 1.29), hz(0.12, 1.05, 1.3, XOUT, YS, 24));
    put(bayG, by.gearDk, hz(0.125, 1.16, 1.19, XOUT, YS, 24));
  }

  // ================================================================ LAYER 3: FOUNDRY PIT
  // ---- Forging press with a glowing billet, its manipulator, and cast/forged parts.
  let ram: T.Group;
  {
    const pressG = grp(pitG, 0.5, 0, 0);
    put(pressG, pt.press, bx(-0.68, -0.02, PF, PF + 0.12, 1.95, 2.55), bx(-0.68, -0.02, G + 0.04, G + 0.24, 1.95, 2.55), cyl(0.065, 0.14, -0.5, G + 0.24, 2.25, 18), cyl(0.065, 0.14, -0.2, G + 0.24, 2.25, 18));
    put(pressG, pt.chrome, ...[-0.6, -0.1].flatMap((x) => [2.02, 2.48].map((z) => cyl(0.032, G + 0.04 - (PF + 0.12), x, PF + 0.12, z, 14))), cyl(0.045, 0.02, -0.5, G + 0.38, 2.25, 14), cyl(0.045, 0.02, -0.2, G + 0.38, 2.25, 14));
    put(pressG, pt.die, bx(-0.48, -0.22, PF + 0.12, PF + 0.17, 2.12, 2.38), hx(0.025, -0.73, -0.47, PF + 0.225, 2.25, 10), bx(-0.52, -0.47, PF + 0.18, PF + 0.27, 2.2, 2.3));
    put(pressG, pt.car, bx(-0.97, -0.73, PF, PF + 0.18, 2.12, 2.38), bx(-0.92, -0.78, PF + 0.18, PF + 0.3, 2.17, 2.33));
    put(pressG, pt.billet, hx(0.055, -0.5, -0.2, PF + 0.225, 2.25, 20));
    ram = grp(pressG, 0, PF + 0.5, 0);
    mesh(ram, mergeInto(THREE, [bx(-0.66, -0.04, 0, 0.12, 1.97, 2.53)]), pt.press);
    mesh(ram, mergeInto(THREE, [bx(-0.48, -0.22, -0.05, 0, 2.12, 2.38), cyl(0.03, 0.5, -0.5, 0.12, 2.25, 12), cyl(0.03, 0.5, -0.2, 0.12, 2.25, 12)]), pt.chrome);
    // Cast pump casings and valve bodies, a forged shaft and gear blanks, under the deck.
    put(pitG, pt.die, bx(-0.92, -0.12, PF, PF + 0.03, 0.45, 0.8), bx(-0.92, -0.12, PF, PF + 0.03, 0.85, 1.12), bx(-0.05, 0.03, PF, PF + 0.07, 0.95, 1.02), bx(0.22, 0.3, PF, PF + 0.07, 0.95, 1.02));
    const iron: T.BufferGeometry[] = [];
    for (const x of [-0.78, -0.52, -0.26]) {
      iron.push(new THREE.TorusGeometry(0.075, 0.04, 10, 24).rotateX(PI / 2).translate(x, PF + 0.075, 0.62), cyl(0.032, 0.05, x, PF + 0.08, 0.62, 12), hz(0.028, 0.62, 0.74, x + 0.07, PF + 0.075, 10));
      iron.push(sph(0.05, x, PF + 0.09, 0.98, 1, 1, 1, 12), hx(0.03, x - 0.1, x + 0.1, PF + 0.09, 0.98, 10), hx(0.05, x - 0.11, x - 0.09, PF + 0.09, 0.98, 14), hx(0.05, x + 0.09, x + 0.11, PF + 0.09, 0.98, 14), cyl(0.03, 0.06, x, PF + 0.12, 0.98, 10));
    }
    put(pitG, pt.iron, ...iron);
    put(pitG, pt.forged, hx(0.04, -0.1, 0.35, PF + 0.1, 0.985, 14), hx(0.06, 0.05, 0.1, PF + 0.1, 0.985, 16), hx(0.06, 0.2, 0.25, PF + 0.1, 0.985, 16));
    const blank = (y: number) => new THREE.LatheGeometry([[0.08, 0], [0.15, 0], [0.15, 0.05], [0.08, 0.05], [0.08, 0]].map((p) => new THREE.Vector2(p[0], p[1])), 32).translate(0.12, y, 0.62);
    put(pitG, pt.forged, blank(PF), blank(PF + 0.05));
  }
  // ---- Sand-mould line: flasks waiting to be poured, one being poured from a hand ladle.
  {
    const fl: T.BufferGeometry[] = [],
      sd: T.BufferGeometry[] = [],
      cup: T.BufferGeometry[] = [];
    for (const x of [-0.55, -0.1, 0.35, 0.8]) {
      fl.push(bx(x - 0.18, x + 0.18, PF, PF + 0.13, 1.2, 1.48), bx(x - 0.2, x + 0.2, PF + 0.06, PF + 0.075, 1.18, 1.5));
      sd.push(bx(x - 0.165, x + 0.165, PF + 0.13, PF + 0.135, 1.215, 1.465));
      cup.push(cyl(0.025, 0.012, x - 0.07, PF + 0.134, 1.34, 12), cyl(0.015, 0.012, x + 0.08, PF + 0.134, 1.3, 10));
    }
    put(pitG, pt.die, ...fl);
    put(pitG, pt.sand, ...sd);
    put(pitG, pt.iron, ...cup);
    // Hand ladle on a bail over the last flask, pouring.
    const lx = 0.8 - 0.07;
    put(pitG, pt.shell, cyl(0.06, 0.1, lx + 0.09, PF + 0.3, 1.34, 18, 0.07), bar(THREE, [lx + 0.09, PF + 0.4, 1.34], [lx + 0.09, PF + 0.62, 1.34], 0.008, 6), hx(0.012, lx + 0.15, lx + 0.4, PF + 0.36, 1.34, 8));
    put(pitG, pt.melt, cyl(0.062, 0.006, lx + 0.09, PF + 0.395, 1.34, 18), new THREE.CylinderGeometry(0.008, 0.012, 0.17, 8).translate(lx, PF + 0.22, 1.34));
  }
  // ---- Grinding-mill drum cut open: shell, liners with lifter bars, balls; liner stock.
  {
    const C: Vec3 = [0.95, PF + 0.37, 2.3];
    const place = (g: T.BufferGeometry) => g.rotateZ(-PI / 2).translate(C[0], C[1], C[2]);
    const phi0 = 0,
      phiLen = 1.5 * PI;
    const shell = latheCut([[0.31, -0.31], [0.34, -0.31], [0.34, 0.31], [0.31, 0.31], [0.31, -0.31]], 56, phi0, phiLen);
    const liner = latheCut([[0.27, -0.3], [0.31, -0.3], [0.31, 0.3], [0.27, 0.3], [0.27, -0.3]], 56, phi0, phiLen);
    const fl = (a0: number, a1: number) => latheCut([[0.34, a0], [0.37, a0], [0.37, a1], [0.34, a1], [0.34, a0]], 56, phi0, phiLen);
    const f1 = fl(-0.31, -0.28),
      f2 = fl(0.28, 0.31);
    put(pitG, pt.shell, place(shell.body), place(f1.body), place(f2.body));
    put(pitG, pt.liner, place(liner.body));
    put(pitG, pt.cut, ...[...shell.caps, ...f1.caps, ...f2.caps].map((g) => boxUV(place(g), 10)));
    const lifters: T.BufferGeometry[] = [...liner.caps.map(place)];
    for (let k = 0; k <= 12; k++) {
      const phi = phi0 + (k / 12) * phiLen;
      lifters.push(place(new THREE.BoxGeometry(0.035, 0.58, 0.04).translate(0, 0, 0.255).rotateY(phi)));
    }
    put(pitG, pt.liner, ...lifters);
    put(pitG, pt.die, bx(0.68, 0.8, PF, PF + 0.1, 2.05, 2.55), bx(1.1, 1.22, PF, PF + 0.1, 2.05, 2.55));
    // Balls: the lower half of the drum, plus the media bin under the deck.
    const balls: Item[] = [];
    for (let a = -0.27; a <= 0.27; a += 0.054)
      for (let y = -0.22; y <= -0.04; y += 0.048)
        for (let z = -0.22; z <= 0.22; z += 0.052) {
          const jy = y + (R() - 0.5) * 0.01,
            jz = z + (R() - 0.5) * 0.012;
          if (Math.hypot(jy, jz) < 0.215) balls.push({ p: [C[0] + a + (R() - 0.5) * 0.01, C[1] + jy, C[2] + jz] });
        }
    const bin = { x0: 1.38, x1: 1.72, z0: 0.55, z1: 0.85 };
    put(pitG, pt.die, bx(bin.x0, bin.x1, PF, PF + 0.02, bin.z0, bin.z1), bx(bin.x0, bin.x0 + 0.015, PF, PF + 0.16, bin.z0, bin.z1), bx(bin.x1 - 0.015, bin.x1, PF, PF + 0.16, bin.z0, bin.z1), bx(bin.x0, bin.x1, PF, PF + 0.16, bin.z0, bin.z0 + 0.015), bx(bin.x0, bin.x1, PF, PF + 0.16, bin.z1 - 0.015, bin.z1));
    for (let x = bin.x0 + 0.04; x < bin.x1 - 0.03; x += 0.05)
      for (let z = bin.z0 + 0.04; z < bin.z1 - 0.03; z += 0.05) balls.push({ p: [x + (R() - 0.5) * 0.01, PF + 0.15 + R() * 0.02, z] });
    inst(pitG, new THREE.SphereGeometry(0.026, 10, 8), pt.ball, balls);
    // Curved liner segments stacked on pallets.
    const seg = new THREE.Shape();
    seg.absarc(0, 0, 0.27, -0.35, 0.35, false);
    seg.absarc(0, 0, 0.22, 0.35, -0.35, true);
    const segGeo = new THREE.ExtrudeGeometry(seg, { depth: 0.22, bevelEnabled: false, curveSegments: 8 });
    const stacks: T.BufferGeometry[] = [];
    for (const [x, z] of [
      [0.5, 0.62],
      [0.95, 0.62],
    ] as Vec2[])
      for (let k = 0; k < 3; k++) stacks.push(segGeo.clone().translate(-0.245, 0, 0).rotateZ(PI / 2).translate(x, PF + 0.03 + k * 0.055 - 0.22 + 0.27, z - 0.11));
    put(pitG, pt.liner, ...stacks);
    put(pitG, pt.die, bx(0.34, 0.66, PF, PF + 0.03, 0.45, 0.8), bx(0.79, 1.11, PF, PF + 0.03, 0.45, 0.8));
  }
  // ---- Electric arc furnace (cut open) with graphite electrodes up through the deck.
  {
    const [fx, , fz] = FURN;
    const place = (g: T.BufferGeometry) => g.translate(fx, PF + 0.03, fz);
    const phi0 = PI / 2,
      phiLen = 1.5 * PI;
    const shell = latheCut([[0.28, 0], [0.38, 0.06], [0.4, 0.12], [0.4, 0.45], [0.37, 0.45], [0.37, 0.13], [0.35, 0.09], [0.26, 0.04], [0.28, 0]], 48, phi0, phiLen);
    const lining = latheCut([[0.001, 0.04], [0.26, 0.04], [0.35, 0.09], [0.37, 0.13], [0.37, 0.45], [0.31, 0.45], [0.31, 0.16], [0.24, 0.12], [0.001, 0.12], [0.001, 0.04]], 48, phi0, phiLen);
    const roof = latheCut([[0.06, 0.47], [0.42, 0.47], [0.42, 0.5], [0.3, 0.56], [0.12, 0.6], [0.06, 0.6], [0.06, 0.47]], 40, phi0, phiLen);
    put(pitG, pt.shell, place(shell.body), place(roof.body));
    put(pitG, pt.cut, ...[...shell.caps, ...roof.caps].map((g) => boxUV(place(g), 10)));
    put(pitG, pt.brick, place(lining.body), ...lining.caps.map((g) => boxUV(place(g), 7)));
    put(pitG, pt.melt, place(new THREE.CylinderGeometry(0.3, 0.27, 0.03, 36, 1, false, phi0, phiLen).translate(0, 0.17, 0)));
    put(pitG, pt.die, bx(fx - 0.45, fx + 0.45, PF, PF + 0.03, fz - 0.45, fz + 0.45));
    // Electrodes with lighter joints, arcs, arms and the mast.
    const E = [PI / 2, (7 * PI) / 6, (11 * PI) / 6].map((a) => [fx + 0.12 * Math.cos(a), fz + 0.12 * Math.sin(a)] as Vec2);
    const tipY = PF + 0.3,
      topY = G + 0.5;
    put(pitG, pt.graphite, ...E.map(([x, z]) => cyl(0.042, topY - tipY, x, tipY, z, 16)));
    put(pitG, pt.joint, ...E.flatMap(([x, z]) => [PF + 0.62, G + 0.24].map((y) => cyl(0.045, 0.014, x, y, z, 16))));
    put(pitG, pt.arc, ...E.map(([x, z]) => new THREE.CylinderGeometry(0.012, 0.035, tipY - (PF + 0.2), 10).translate(x, (tipY + PF + 0.2) / 2, z)));
    const mast: Vec2 = [fx + 0.35, fz];
    put(pitG, pt.shell, bx(mast[0] - 0.04, mast[0] + 0.04, PF, topY + 0.04, mast[1] - 0.04, mast[1] + 0.04));
    E.forEach(([x, z], i) => {
      const y = G + 0.3 + i * 0.05;
      put(pitG, pt.shell, bar(THREE, [mast[0], y, mast[1]], [x, y, z], 0.022, 8), cyl(0.056, 0.05, x, y - 0.025, z, 16));
      put(pitG, pt.copper, bar(THREE, [mast[0], y + 0.03, mast[1]], [x, y + 0.03, z], 0.01, 6));
    });
    put(pitG, pt.shell, tube(THREE, [[fx, PF + 0.62, fz - 0.2], [fx, PF + 0.72, fz - 0.45], [fx, PF + 0.72, PZ0 + 0.02]], 0.05, 10));
    // Spare electrodes on a rack, refractory bricks on pallets.
    put(pitG, pt.graphite, hx(0.042, 2.0, 3.1, PF + 0.09, 0.5, 16), hx(0.042, 2.0, 3.1, PF + 0.09, 0.6, 16), hx(0.042, 2.0, 3.1, PF + 0.165, 0.55, 16));
    put(pitG, pt.joint, hx(0.044, 2.52, 2.54, PF + 0.09, 0.5, 16), hx(0.044, 2.62, 2.64, PF + 0.165, 0.55, 16));
    put(pitG, pt.die, bx(2.15, 2.22, PF, PF + 0.06, 0.42, 0.68), bx(2.85, 2.92, PF, PF + 0.06, 0.42, 0.68), bx(2.92, 3.24, PF, PF + 0.03, 1.55, 1.75));
    put(pitG, pt.brick, boxUV(bx(2.95, 3.21, PF + 0.03, PF + 0.17, 1.57, 1.73), 7));
  }
  // ---- Refractory-lined ladle on its transfer car (cut open).
  {
    const C: Vec3 = [2.65, PF + 0.13, 2.36];
    const place = (g: T.BufferGeometry) => g.translate(C[0], C[1], C[2]);
    const phi0 = PI / 2,
      phiLen = 1.5 * PI;
    const shell = latheCut([[0.001, 0], [0.17, 0], [0.215, 0.4], [0.235, 0.41], [0.235, 0.44], [0.205, 0.44], [0.16, 0.025], [0.001, 0.025], [0.001, 0]], 40, phi0, phiLen);
    const lining = latheCut([[0.001, 0.025], [0.16, 0.025], [0.205, 0.43], [0.17, 0.43], [0.13, 0.07], [0.001, 0.07], [0.001, 0.025]], 40, phi0, phiLen);
    put(pitG, pt.shell, place(shell.body), hx(0.035, C[0] - 0.27, C[0] + 0.27, C[1] + 0.3, C[2], 14));
    put(pitG, pt.cut, ...shell.caps.map((g) => boxUV(place(g), 10)));
    put(pitG, pt.brick, place(lining.body), ...lining.caps.map((g) => boxUV(place(g), 7)));
    put(pitG, pt.melt, place(new THREE.CylinderGeometry(0.165, 0.16, 0.02, 32, 1, false, phi0, phiLen).translate(0, 0.36, 0)));
    put(pitG, pt.car, bx(C[0] - 0.3, C[0] + 0.3, PF + 0.035, PF + 0.13, 2.18, 2.54));
    put(pitG, pt.die, ...[C[0] - 0.23, C[0] + 0.23].flatMap((x) => [2.2, 2.52].map((z) => hz(0.035, z - 0.015, z + 0.015, x, PF + 0.035, 14))));
    put(pitG, pt.rail, bx(1.55, 3.28, PF, PF + 0.012, 2.192, 2.208), bx(1.55, 3.28, PF, PF + 0.012, 2.512, 2.528));
    crowd(pitG, pp, [
      [-0.55, PF, 2.66, 0.5],
      [3.12, PF, 2.72, -0.6],
      [1.75, PF, 1.05, 0],
    ]);
  }

  // ---------------------------------------------------------------- flush batches
  for (const { parent, P, items } of crowds) {
    inst(parent, bodyGeo, P.body, items);
    inst(parent, hatGeo, P.helmet, items.map((it, i) => ({ p: it.p, ry: it.ry, c: HATS[i % HATS.length] })));
  }
  for (const b of batches.values()) {
    const m = new THREE.Mesh(b.geos.length === 1 ? b.geos[0] : mergeInto(THREE, b.geos), b.mat);
    b.parent.add(m);
  }

  // ---------------------------------------------------------------- animation
  // Gears mesh (each driven gear turns at the tooth ratio, phased so teeth interleave), the robot
  // works, the press strokes, the table travels, the magazine indexes, glows flicker.
  const ground = baseG.getObjectByName("machinery-ground")!;
  const ph = (N: number) => (N % 2 === 0 ? PI / N : 0);
  const billetMat = pt.billet;
  ground.onBeforeRender = () => {
    const t = performance.now() / 1000;
    const a1 = t * 0.9;
    const a2 = ph(N2) - (a1 * N1) / N2;
    const a3 = -(a1 * N1) / N2;
    gears.g1.rotation.z = a1;
    gears.g2.rotation.z = a2;
    gears.g3.rotation.z = a3;
    gears.g4.rotation.z = ph(N4) - (a3 * N3) / N4;
    robot.yaw.rotation.y = 1.0 + 1.25 * Math.sin(t * 0.45);
    robot.sh1.rotation.z = -0.45 + 0.18 * Math.sin(t * 0.9);
    robot.el.rotation.z = -0.35 + 0.22 * Math.sin(t * 0.9 + 1.2);
    robot.wr.rotation.z = -(robot.sh1.rotation.z + robot.el.rotation.z);
    tableG.position.x = 0.62 + 0.08 * Math.sin(t * 0.6);
    magG.rotation.x = Math.floor(t / 1.5) * ((2 * PI) / 18) + smooth01((t % 1.5) / 0.4) * ((2 * PI) / 18);
    const s = 0.5 + 0.5 * Math.cos(t * 1.5);
    ram.position.y = lerp(PF + 0.33, PF + 0.56, Math.pow(s, 0.7));
    billetMat.emissiveIntensity = 1.3 + 0.6 * (1 - s) * (1 - s);
    hookG.rotation.z = 0.05 * Math.sin(t * 0.8);
    hookG.rotation.x = 0.035 * Math.sin(t * 0.55);
    const f = Math.random();
    hl.spark.emissiveIntensity = 1.6 + f * 2.2;
    weldSparks.rotation.y = f * 6.28;
    weldSparks.scale.setScalar(0.7 + f * 0.5);
    weldArc.visible = f > 0.12;
    grindSparks.scale.setScalar(0.75 + Math.random() * 0.4);
    hl.arc.emissiveIntensity = 2 + f * 2;
    pt.arc.emissiveIntensity = 2 + Math.random() * 2.5;
    pt.melt.emissiveIntensity = 1.6 + 0.25 * Math.sin(t * 7) + Math.random() * 0.2;
  };
  function smooth01(x: number) {
    const k = clamp01(x);
    return k * k * (3 - 2 * k);
  }

  // ---------------------------------------------------------------- levels
  const pw = (v: number, keys: [number, number][]) => {
    if (v <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [a, va] = keys[i],
        [b, vb] = keys[i + 1];
      if (v <= b) return lerp(va, vb, clamp01((v - a) / (b - a)));
    }
    return keys[keys.length - 1][1];
  };
  return {
    animated: true,
    applyLevel(v: number) {
      L.set("base", 1);
      L.set("yard", pw(v, [[0, 1], [0.8, 0.3], [1, 0.25], [2, 0.2], [3, 0.16]]));
      L.set("shell", pw(v, [[0, 1], [0.7, 0.12], [1, 0.08], [3, 0.05]]));
      L.set("frame", pw(v, [[0, 1], [1, 0.25], [2, 0.22], [3, 0.16]]));
      L.set("hall", pw(v, [[0, 1], [1, 1], [1.8, 0.3], [2, 0.25], [3, 0.18]]));
      L.set("bay", pw(v, [[0, 1], [2, 1], [2.8, 0.28], [3, 0.25]]));
      L.set("deck", pw(v, [[0, 1], [2, 1], [2.6, 0.1], [3, 0.07]]));
      L.set("pit", 1);
    },
  };
}
