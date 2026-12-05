// Steel & Metals: a terraced metals valley, built like a contour model (generic; no real
// company's plant, logo or livery).
//
// The ground is a stack of contour slabs whose cut edges show laterite strata. It steps up from a
// river at the front to an ore hill at the back, so the site reads as the flow from ore to product:
//
// Plan (+X east, +Z south/front; the default camera looks in from the south-south-east):
//   · Back terrace (highest): an open pit cut in stepped benches into the ore hill, with a haul
//     truck on a bench and a crusher belt to the pellet plant (travelling grate, balling discs and
//     a pellet pile); the stockhouse; a submerged-arc ferro-alloy furnace with three electrodes and
//     a manganese ore heap; a coke-oven battery with its quench tower, coke car and coal heap.
//   · Valley floor (middle): the hot end. The blast furnace (the hero) in its tower with stoves,
//     downcomer and dust catcher, charged by an inclined belt from the stockhouse; a torpedo car;
//     the BOF shop with the converter pouring into a ladle; a slab caster and run-out table; a DRI
//     rotary kiln on piers with induction furnaces.
//   · Side terraces: the aluminium potline (a long row of cells, alumina silos, ingot stacks) on
//     the west; on the east, from the back, the stainless melt shop (AOD converter, ladle furnace,
//     a bright coil on its mandrel), the zinc cell house (cathodes being stripped, silver bars) and
//     the copper smelter (anode casting wheel, cathodes, rod coils).
//   · Front, by the river: the finishing yard (spiral pipe mill with stacked line pipe; the
//     colour-coating line with coils, square hollow sections and TMT bundles) and, a step lower,
//     the scrap wharf where a magnet crane swings scrap between heaps and a barge.
//
// Layers peel outside -> inside by crossfading (ghosting, never hiding):
//   0 Pipes & Steel Products      the front yard
//   1 Steel Mills                 yard ghosts -> the valley floor
//   2 Non-Ferrous Metals          mills ghost -> the side terraces
//   3 Ores, Alloys & Recycling    smelters ghost -> the back terrace and the scrap wharf
// The converter pours, belts run, the kiln and casting wheel turn, the magnet crane swings, the
// pot-tending crane travels, cathodes lift, the haul truck drives and the potline shimmers
// (animated: true).
import type * as T from "three";
import {
  type Three,
  type Vec2,
  type Vec3,
  bar,
  canvasTexture,
  clamp01,
  lathe,
  layerMats,
  lerp,
  mergeInto,
  smoothShape,
  tube,
} from "./kit";

type Ctx = { THREE: Three; layerGroups: T.Group[]; staticGroup: T.Group };
type Side = "left" | "right" | "top" | "bottom";

// ------------------------------------------------------------------ key dims
const G0 = 0.25; // front yard
const G1 = 0.5; // valley floor
const GF = 0.75; // side terraces
const G3 = 1.0; // back terrace
const SX0 = -5,
  SX1 = 5,
  SZ0 = -4,
  SZ1 = 4; // plan-texture extents
const BF: Vec2 = [-0.45, -0.6]; // blast furnace centre
const BF_TOP = G1 + 1.78; // top of the furnace cone
const WH = 0.13; // scrap wharf, a step down by the river
const PIT: Vec2 = [-3.68, -2.95]; // open-pit centre
const PIT_R: Vec2[] = [[0.4, 0.26], [0.58, 0.38], [0.76, 0.5], [0.92, 0.62]]; // pit radii per bench
const KA: Vec3 = [-2.52, 1.0, 0.42]; // kiln feed end
const KB: Vec3 = [-1.42, 0.76, 0.84]; // kiln discharge end
const AOD: Vec2 = [3.6, -3.05]; // stainless melt shop on the east terrace
const WHEEL: Vec2 = [4.1, 0.8]; // anode casting wheel
const CRANE: Vec2 = [4.45, 2.1]; // scrap magnet crane on the wharf
const CELL_X = -3.75; // potline cell row

// zone id -> 3D marker position + which rail its callout sits on.
// Rails stack in the zones' order (sectors/metals.ts). The top rail runs west -> east along the back
// terrace (pit, ferro furnace, coke ovens); the left rail runs back -> front from the blast-furnace
// top to the kiln in front of it and down to the potline on the west terrace; the right rail runs back -> front
// down the east side (stainless melt shop, zinc house, casting wheel, scrap wharf); the bottom rail
// west -> east along the front yard (pipe mill, coils).
export const METALS_ANCHORS: Record<string, { pos: Vec3; side: Side }> = {
  // layer 0: front yard
  pipes_tubes: { pos: [-0.55, G0 + 0.36, 1.95], side: "bottom" }, // top of the spiral pipe
  structural_coated: { pos: [1.9, G0 + 0.27, 2.3], side: "bottom" }, // a colour-coated coil
  // layer 1: steel mills
  integrated_steel: { pos: [BF[0], BF_TOP + 0.17, BF[1]], side: "left" }, // blast-furnace top
  secondary_steel: { pos: [lerp(KA[0], KB[0], 0.2), lerp(KA[1], KB[1], 0.2) + 0.11, lerp(KA[2], KB[2], 0.2)], side: "left" }, // DRI kiln shell
  stainless_alloy: { pos: [AOD[0], GF + 0.42, AOD[1]], side: "right" }, // AOD vessel body
  // layer 2: side terraces
  aluminium: { pos: [CELL_X, GF + 0.2, 1.85], side: "left" }, // a potline cell
  zinc_silver: { pos: [3.97, GF + 0.2, -0.95], side: "right" }, // cathodes in the cell house
  copper: { pos: [WHEEL[0], GF + 0.13, WHEEL[1]], side: "right" }, // anode casting wheel
  // layer 3: back terrace and the wharf
  iron_ore: { pos: [PIT[0], G3 + 0.81, PIT[1] - PIT_R[3][1] - 0.1], side: "top" }, // top bench at the back rim of the pit
  ferro_alloys: { pos: [0.45, G3 + 0.9, -3.07], side: "top" }, // electrode tops
  coal_coke: { pos: [1.55, G3 + 0.17, -2.45], side: "top" }, // the coal heap in front of the ovens
  recycling: { pos: [4.55, WH + 0.22, 2.9], side: "right" }, // top of the front scrap heap
};

export const METALS_VIEWS = [
  {
    id: "overview",
    label: "Overview",
    pos: [3.6, 8.4, 10.6] as Vec3,
    target: [0, 0.8, -0.1] as Vec3,
    narration:
      "A metals valley, read from the ore hill down to the river. Ore and coal come in on the back terrace, steel is made on the valley floor, aluminium, zinc and copper are smelted on the side terraces, and pipes, coils and bars leave from the yard at the front, next to the scrap wharf.",
  },
  {
    id: "yard",
    layer: 0,
    label: "Finishing Yard",
    pos: [1.0, 7.2, 7.8] as Vec3,
    target: [0.5, 0.2, 2.1] as Vec3,
    narration:
      "The finishing yard. A spiral mill rolls steel strip into large line pipe, the business of makers like Welspun Corp. Beside it the colour-coating line turns out coils, next to stacks of hollow sections and TMT bars, the kind APL Apollo and JSW Steel sell.",
  },
  {
    id: "mills",
    layer: 1,
    label: "Steel Mills",
    pos: [-3.31, 9.6, 5.39] as Vec3,
    target: [0.59, 0.9, -0.61] as Vec3,
    narration:
      "The hot end. The blast furnace turns ore and coke into hot metal and the converter blows it into steel, as at Tata Steel, JSW Steel and SAIL. A rotary kiln makes sponge iron for induction furnaces, like Jindal Steel's, and an AOD converter refines stainless steel, like Jindal Stainless.",
  },
  {
    id: "smelters",
    layer: 2,
    label: "Smelters",
    pos: [0.3, 10.6, 9.6] as Vec3,
    target: [0.1, 0.6, 0.4] as Vec3,
    narration:
      "The non-ferrous smelters on the side terraces. The long potline makes aluminium, like Hindalco's, NALCO's and Vedanta's. Across the valley zinc is stripped from cathodes, like Hindustan Zinc's, and copper is cast into anodes on a turning wheel, like Hindustan Copper's.",
  },
  {
    id: "ores",
    layer: 3,
    label: "Ores & Scrap",
    pos: [1.8, 11.4, 9.0] as Vec3,
    target: [0.3, 0.6, -0.3] as Vec3,
    narration:
      "The raw materials. Iron ore leaves the open pit and is rolled into pellets, like NMDC's and Lloyds Metals'. Coal from miners like Coal India is baked into coke, a three-electrode furnace makes ferro alloys, and on the wharf a magnet crane sorts scrap for recyclers like Gravita.",
  },
  {
    id: "top",
    label: "Top",
    pos: [0, 12.5, 0.5] as Vec3,
    target: [0, 0, 0] as Vec3,
    narration:
      "From above: the pit, pellet plant, ferro furnace and coke ovens across the back, the mills down the middle, the smelters on the side terraces, and the finishing yard and scrap wharf by the river.",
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

type Item = { p: Vec3; ry?: number; rot?: Vec3; s?: Vec3; c?: number };

export function buildMetals(ctx: Ctx, _def?: unknown) {
  void _def;
  const THREE = ctx.THREE;
  const [yardG, millG, nonfG, oreG] = ctx.layerGroups;
  const baseG = ctx.staticGroup;
  const L = layerMats();
  const PI = Math.PI;
  const R = rng(20261205);

  // ---------------------------------------------------------------- geometry helpers
  const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  /** Vertical cylinder standing on y. */
  const cyl = (r: number, h: number, x: number, y: number, z: number, seg = 16, rTop = r) =>
    new THREE.CylinderGeometry(rTop, r, h, seg).translate(x, y + h / 2, z);
  /** Cylinder along X from x0 to x1. */
  const hx = (r: number, x0: number, x1: number, y: number, z: number, seg = 16) =>
    new THREE.CylinderGeometry(r, r, x1 - x0, seg).rotateZ(PI / 2).translate((x0 + x1) / 2, y, z);
  /** Cylinder along Z from z0 to z1. */
  const hz = (r: number, z0: number, z1: number, x: number, y: number, seg = 16) =>
    new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2);
  const sph = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 14) =>
    new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2)).scale(sx, sy, sz).translate(x, y, z);
  /** A box from a to b (w wide, h tall), kept upright; uScale repeats its texture along the length. */
  const beam = (a: Vec3, b: Vec3, w: number, h: number, uScale = 0) => {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const len = d.length();
    d.normalize();
    const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-8) side.set(0, 0, 1);
    side.normalize();
    const up = new THREE.Vector3().crossVectors(side, d).normalize();
    const g = new THREE.BoxGeometry(len, h, w);
    if (uScale) {
      const uv = g.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len * uScale);
    }
    const m = new THREE.Matrix4().makeBasis(d, up, side);
    m.setPosition(A.add(B).multiplyScalar(0.5));
    return g.applyMatrix4(m);
  };
  /** Ring (coil / pipe section) around Y: inner radius ri, outer ro, height h, centred on y = 0. */
  const ring = (ri: number, ro: number, h: number, seg = 28) =>
    lathe(THREE, [[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2], [ri, -h / 2]], seg);
  /** A heap or ridge of loose material: a rounded cone, stretched and roughened. */
  const heap = (cx: number, cy: number, cz: number, rx: number, rz: number, h: number, seed: number, rough = 0.1) => {
    const g = lathe(THREE, [[1, 0], [0.86, 0.24], [0.64, 0.58], [0.4, 0.84], [0.17, 0.97], [0.001, 1]], 30);
    g.scale(rx, h, rz);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const n = Math.sin(x * 9 + seed) * Math.cos(z * 11 + seed * 1.7) * 0.6 + Math.sin((x - z) * 17 + seed * 3) * 0.4;
      if (y > 0.001) p.setY(i, Math.max(0.002, y + n * h * rough));
    }
    g.computeVertexNormals();
    g.translate(cx, cy, cz);
    // Planar (from above) texture mapping, so loose material doesn't swirl round the lathe.
    const uv = g.getAttribute("uv");
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 3, p.getZ(i) * 3);
    return g;
  };
  /** World box mapping: u,v from the two axes across each face's normal, s repeats per unit. */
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
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
    const col = new THREE.Color();
    items.forEach((it, i) => {
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      if (it.rot) dummy.rotation.set(it.rot[0], it.rot[1], it.rot[2]);
      else dummy.rotation.set(0, it.ry ?? 0, 0);
      dummy.scale.set(...(it.s ?? ([1, 1, 1] as Vec3)));
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (it.c !== undefined) im.setColorAt(i, col.setHex(it.c));
    });
    im.count = items.length;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    return im;
  };
  const grp = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  /** Steel portal frames along X (columns at z0/z1, gable rafters) every `step` from x0 to x1. */
  const portals = (x0: number, x1: number, step: number, z0: number, z1: number, y: number, eave: number, ridge: number, r = 0.014) => {
    const out: T.BufferGeometry[] = [];
    const zm = (z0 + z1) / 2;
    const n = Math.max(1, Math.round((x1 - x0) / step));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n);
      out.push(
        bx(x - r, x + r, y, y + eave, z0 - r, z0 + r),
        bx(x - r, x + r, y, y + eave, z1 - r, z1 + r),
        beam([x, y + eave, z0], [x, y + ridge, zm], r * 1.6, r * 2),
        beam([x, y + ridge, zm], [x, y + eave, z1], r * 1.6, r * 2)
      );
    }
    out.push(bx(x0, x1, y + eave - r, y + eave + r, z0 - r, z0 + r), bx(x0, x1, y + eave - r, y + eave + r, z1 - r, z1 + r));
    return out;
  };
  /** Same, with the frames along Z (columns at x0/x1). */
  const portalsZ = (z0: number, z1: number, step: number, x0: number, x1: number, y: number, eave: number, ridge: number, r = 0.014) =>
    portals(-z1, -z0, step, x0, x1, y, eave, ridge, r).map((g) => g.rotateY(PI / 2));
  /** One slope of a gable roof running along X: from the ridge (zr, yr) down to the eave (ze, ye). */
  const roofX = (x0: number, x1: number, zr: number, yr: number, ze: number, ye: number) => {
    const a: Vec3 = [x0, yr, zr];
    const g = new THREE.BufferGeometry();
    const pts = [a, [x1, yr, zr], [x1, ye, ze], [x0, ye, ze]] as Vec3[];
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    const len = Math.hypot(ze - zr, ye - yr);
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, (x1 - x0) * 6, 0, (x1 - x0) * 6, len * 6, 0, len * 6], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  };

  // ---------------------------------------------------------------- textures
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => canvasTexture(THREE, w, h, draw);
  const rep = (t: T.Texture) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, light: string, dark: string) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = R() < 0.5 ? light : dark;
      g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5);
    }
  };
  // Strata on the cut faces of the terraces: basalt at the base, ochre and laterite above.
  const strataTex = rep(
    tex(64, 256, (g, w, h) => {
      const bands: [number, string][] = [
        [0, "#3d3733"],
        [0.08, "#5a463a"],
        [0.16, "#7a5640"],
        [0.27, "#93613f"],
        [0.36, "#a87046"],
        [0.47, "#8c4b33"],
        [0.6, "#a35a3a"],
        [0.72, "#b8724a"],
        [0.84, "#9a4f36"],
        [1.01, "#000"],
      ];
      for (let i = 0; i < bands.length - 1; i++) {
        g.fillStyle = bands[i][1];
        g.fillRect(0, h - bands[i + 1][0] * h, w, (bands[i + 1][0] - bands[i][0]) * h + 1);
      }
      speckle(g, w, h, 700, "rgba(235,210,180,0.22)", "rgba(30,18,10,0.3)");
      g.strokeStyle = "rgba(25,15,10,0.35)";
      g.lineWidth = 1.5;
      for (const f of [0.16, 0.36, 0.6, 0.84]) {
        g.beginPath();
        for (let x = 0; x <= w; x += 4) g.lineTo(x, h - f * h + Math.sin(x * 0.3) * 1.5);
        g.stroke();
      }
    })
  );
  const roofTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#c3c9ce";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = "rgba(0,0,0,0.14)";
        g.fillRect(x, 0, 2, h);
        g.fillStyle = "rgba(255,255,255,0.2)";
        g.fillRect(x + 3, 0, 2, h);
      }
    })
  );
  const beltTex = rep(
    tex(64, 16, (g, w, h) => {
      g.fillStyle = "#26272a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = R() < 0.6 ? "#7b3b26" : "#4d2b1f";
        g.beginPath();
        g.arc(R() * w, 3 + R() * (h - 6), 1.5 + R() * 2.5, 0, 2 * PI);
        g.fill();
      }
    })
  );
  const kilnTex = rep(
    tex(128, 32, (g, w, h) => {
      g.fillStyle = "#6c625a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        g.fillStyle = `rgba(${150 + R() * 60},${80 + R() * 30},40,${0.25 + R() * 0.25})`;
        g.fillRect(R() * w, 0, 6 + R() * 18, h);
      }
      g.fillStyle = "rgba(255,255,255,0.18)";
      for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
    })
  );
  const pelletTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#4a2a20";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = R() * w,
          y = R() * h,
          r = 2 + R() * 1.5;
        const gr = g.createRadialGradient(x - 1, y - 1, 0.5, x, y, r);
        gr.addColorStop(0, "#9a5a42");
        gr.addColorStop(1, "#3a1f17");
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, 2 * PI);
        g.fill();
      }
    })
  );
  const scrapTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#5e4434";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const k = R();
        g.fillStyle = k < 0.35 ? "#8a5a3c" : k < 0.6 ? "#7d8288" : k < 0.8 ? "#3c3330" : "#a8743e";
        g.save();
        g.translate(R() * w, R() * h);
        g.rotate(R() * PI);
        g.fillRect(-4, -1.2, 4 + R() * 8, 2 + R() * 2);
        g.restore();
      }
    })
  );
  const ovenTex = rep(
    tex(128, 64, (g, w, h) => {
      g.fillStyle = "#8b6e5a";
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 16; c++) {
          g.fillStyle = R() < 0.5 ? "#9b7a62" : "#7d604e";
          g.fillRect(c * 8 + (r % 2) * 4, r * 8, 7, 7);
        }
      for (let i = 0; i < 8; i++) {
        const x = i * 16 + 3;
        g.fillStyle = "#2c2a2a";
        g.fillRect(x, 6, 10, h - 12);
        g.fillStyle = "#4a4746";
        g.fillRect(x + 2, 8, 6, h - 16);
        g.fillStyle = "#1c1b1b";
        g.fillRect(x - 2, 0, 2, h);
      }
    })
  );
  const panelTex = rep(
    tex(64, 64, (g, w, h) => {
      g.fillStyle = "#8a98a4";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = "rgba(0,0,0,0.16)";
        g.fillRect(x, 0, 2, h);
      }
      g.fillStyle = "#5c6873";
      g.fillRect(0, h - 10, w, 10);
    })
  );
  const stackTex = tex(16, 64, (g, w) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#e8e6e2" : "#b8382c";
      g.fillRect(0, i * 8, w, 8);
    }
  });
  // Heat haze over the potline: soft vertical streaks, transparent at the top.
  const hazeTex = rep(
    tex(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) {
        const x = R() * w;
        const gr = g.createLinearGradient(0, h, 0, 0);
        gr.addColorStop(0, "rgba(255,190,120,0.55)");
        gr.addColorStop(1, "rgba(255,190,120,0)");
        g.strokeStyle = gr;
        g.lineWidth = 2 + R() * 3;
        g.beginPath();
        for (let y = h; y >= 0; y -= 4) g.lineTo(x + Math.sin(y * 0.2 + i) * 3, y);
        g.stroke();
      }
    })
  );

  // ---------------------------------------------------------------- terrain slabs
  type Hole = { cx: number; cz: number; rx: number; rz: number };
  type Slab = { outline: Vec2[]; holes: Vec2[][]; top: T.BufferGeometry; side: T.BufferGeometry };
  const slabs: Slab[] = [];
  /** A contour slab from y0 to y1 with a smooth outline (x,z control points) and elliptical holes. */
  const slab = (pts: Vec2[], y0: number, y1: number, holes: Hole[] = [], samples = 8) => {
    const shape = smoothShape(THREE, pts.map(([x, z]) => [x, -z] as Vec2), samples);
    const holePts: Vec2[][] = [];
    for (const h of holes) {
      const p = new THREE.Path();
      p.absellipse(h.cx, -h.cz, h.rx, h.rz, 0, 2 * PI, true, 0);
      shape.holes.push(p);
      holePts.push(p.getPoints(48).map((v) => [v.x, -v.y] as Vec2));
    }
    const ext = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 });
    ext.rotateX(-PI / 2).translate(0, y0, 0);
    const src = ext.index ? ext.toNonIndexed() : ext;
    const pos = src.getAttribute("position");
    const parts: number[][] = [[], []];
    for (const gr of src.groups) {
      const k = gr.materialIndex ?? 0;
      for (let i = gr.start; i < gr.start + gr.count; i += 3) {
        const a = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        const b = [pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)];
        const c = [pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2)];
        // Caps: keep only the upward-facing top (the bottom is never seen).
        if (k === 0 && a[1] < y1 - 1e-4) continue;
        parts[k].push(...a, ...b, ...c);
      }
    }
    const mk = (arr: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      return g;
    };
    const top = mk(parts[0]);
    // Plan mapping for the tops: one ground-plan texture across the whole site.
    {
      const p = top.getAttribute("position");
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[2 * i] = (p.getX(i) - SX0) / (SX1 - SX0);
        uv[2 * i + 1] = 1 - (p.getZ(i) - SZ0) / (SZ1 - SZ0);
      }
      top.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    const side = mk(parts[1]);
    {
      const p = side.getAttribute("position"),
        n = side.getAttribute("normal");
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[2 * i] = (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i)) * 0.6;
        uv[2 * i + 1] = p.getY(i) * 0.55;
      }
      side.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    const outline = shape.getPoints(samples).map((v) => [v.x, -v.y] as Vec2);
    const s = { outline, holes: holePts, top, side };
    slabs.push(s);
    return s;
  };
  // Ground: the whole site (front yard showing), notched at the front-east for the scrap wharf.
  const sBase = slab([[-4.95, -3.95], [0, -3.98], [4.95, -3.95], [4.98, 0], [4.96, 1.3], [3.56, 1.38], [3.5, 2.4], [3.52, 3.3], [0, 3.32], [-4.95, 3.3], [-4.98, 0]], 0, G0);
  // The scrap wharf: a lower step by the river.
  const sWharf = slab([[3.42, 1.3], [4.2, 1.27], [4.97, 1.28], [4.98, 2.3], [4.95, 3.3], [4.2, 3.31], [3.42, 3.3], [3.4, 2.3]], 0, WH, [], 4);
  // Valley floor: everything but the front yard (its front edge curves round the yard).
  const sValley = slab([[-4.95, -3.95], [0, -3.98], [4.95, -3.95], [4.97, 0], [4.95, 1.28], [3.6, 1.36], [1.0, 1.3], [-1.6, 1.36], [-2.45, 1.5], [-2.62, 2.4], [-2.6, 3.3], [-4.95, 3.3], [-4.98, 0]], G0, G1);
  // West terrace (aluminium) and east terrace (stainless, zinc, copper).
  const sWest = slab([[-4.95, -1.95], [-3.8, -2.0], [-2.75, -1.95], [-2.68, -0.6], [-2.8, 0.8], [-2.82, 2.2], [-2.76, 3.3], [-4.95, 3.3], [-4.98, 0.6]], G1, GF);
  const sEast = slab([[2.86, -3.95], [4.0, -3.98], [4.95, -3.95], [4.97, -1.0], [4.95, 1.28], [3.9, 1.3], [3.02, 1.24], [2.92, 0.2], [2.96, -1.0], [2.92, -1.95], [2.86, -2.9]], G1, GF);
  // Back terrace.
  const sBack = slab([[-4.95, -3.95], [0, -3.98], [2.92, -3.95], [2.95, -2.9], [2.92, -1.92], [1.4, -1.88], [-0.2, -1.92], [-1.4, -1.9], [-2.9, -1.94], [-4.95, -1.92], [-4.98, -2.9]], G1, G3);
  // The ore hill: four contour slabs, each with the open pit cut through it (benches step down).
  const hillHoles: Hole[] = PIT_R.map(([rx, rz]) => ({ cx: PIT[0], cz: PIT[1], rx, rz }));
  const hill = [
    slab([[-4.95, -3.95], [-3.6, -3.97], [-2.35, -3.86], [-2.2, -2.95], [-2.35, -2.05], [-3.7, -1.98], [-4.95, -2.0], [-4.98, -2.95]], G3, G3 + 0.2, [hillHoles[0]]),
    slab([[-4.9, -3.92], [-3.6, -3.94], [-2.45, -3.82], [-2.32, -2.95], [-2.48, -2.14], [-3.7, -2.07], [-4.87, -2.08], [-4.94, -2.95]], G3 + 0.2, G3 + 0.4, [hillHoles[1]]),
    slab([[-4.85, -3.89], [-3.6, -3.91], [-2.55, -3.78], [-2.45, -2.95], [-2.58, -2.21], [-3.7, -2.14], [-4.8, -2.16], [-4.9, -2.95]], G3 + 0.4, G3 + 0.6, [hillHoles[2]]),
    slab([[-4.78, -3.86], [-3.6, -3.88], [-2.66, -3.74], [-2.58, -2.95], [-2.7, -2.27], [-3.7, -2.2], [-4.72, -2.23], [-4.84, -2.95]], G3 + 0.6, G3 + 0.8, [hillHoles[3]]),
  ];

  // Ground plan painted onto every terrace top (one texture, one draw call).
  const GS = 110;
  const planTex = tex(Math.round((SX1 - SX0) * GS), Math.round((SZ1 - SZ0) * GS), (g) => {
    const P = (x: number, z: number): [number, number] => [(x - SX0) * GS, (z - SZ0) * GS];
    const poly = (pts: Vec2[]) => {
      pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
      g.closePath();
    };
    const fillSlab = (s: Slab, col: string, n = 0, light = "rgba(255,255,255,0.12)", dark = "rgba(0,0,0,0.14)") => {
      g.save();
      g.beginPath();
      poly(s.outline);
      for (const h of s.holes) poly(h);
      g.fillStyle = col;
      g.fill("evenodd");
      g.clip("evenodd");
      if (n) speckle(g, g.canvas.width, g.canvas.height, n, light, dark);
      g.restore();
    };
    const rect = (x0: number, z0: number, x1: number, z1: number, c: string) => {
      const [a, b] = P(x0, z0);
      g.fillStyle = c;
      g.fillRect(a, b, (x1 - x0) * GS, (z1 - z0) * GS);
    };
    const line = (pts: Vec2[], c: string, lw: number, dash: number[] = []) => {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.setLineDash(dash);
      g.beginPath();
      pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
      g.stroke();
      g.setLineDash([]);
    };
    const blob = (x: number, z: number, rx: number, rz: number, c: string) => {
      const [a, b] = P(x, z);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(a, b, rx * GS, rz * GS, 0, 0, 2 * PI);
      g.fill();
    };
    // Front yard: concrete with joints, walkways and dunnage pads.
    fillSlab(sBase, "#b5b3ad", 2500, "rgba(255,255,255,0.15)", "rgba(0,0,0,0.08)");
    for (let x = -2.4; x <= 3.5; x += 0.55) line([[x, 1.3], [x, 3.3]], "rgba(0,0,0,0.08)", 1.5);
    for (let z = 1.35; z <= 3.3; z += 0.55) line([[-2.6, z], [3.5, z]], "rgba(0,0,0,0.08)", 1.5);
    line([[-2.5, 2.88], [3.45, 2.88]], "#e2b12e", 3);
    rect(-2.3, 1.45, 0.62, 2.45, "#a4a5a3");
    // The scrap wharf: oily, rusty hardstanding.
    fillSlab(sWharf, "#7a6656", 3000, "rgba(200,160,120,0.18)", "rgba(20,12,8,0.25)");
    // Valley floor: dark slag-hardstanding with rail lines and road markings.
    fillSlab(sValley, "#6e6a64", 5000);
    line([[-0.8, 0.45], [2.1, 0.45]], "#2a2826", 3);
    line([[-0.8, 0.55], [2.1, 0.55]], "#2a2826", 3);
    line([[-2.4, 1.12], [2.2, 1.12]], "rgba(255,255,255,0.55)", 3, [14, 10]);
    rect(-1.0, -0.3, 0.1, 0.22, "#5b5853");
    rect(0.92, -0.58, 2.08, 0.58, "#5e5a55");
    rect(2.2, -1.3, 2.8, 1.15, "#5e5a55");
    // Side terraces: pale gravel, the potline, melt-shop and cell-house floors.
    fillSlab(sWest, "#a8a091", 2500);
    fillSlab(sEast, "#a8a091", 2500);
    rect(-4.32, -1.5, -3.18, 2.5, "#8f959a");
    rect(3.12, -1.78, 4.78, -0.38, "#8f959a");
    rect(3.12, -3.78, 4.78, -2.14, "#8f959a");
    // Back terrace: red ore earth; the coal yard black, manganese purple, pellets brown.
    fillSlab(sBack, "#8c4b34", 6000, "rgba(255,200,170,0.12)", "rgba(40,10,5,0.2)");
    blob(1.85, -2.9, 1.1, 0.75, "rgba(25,24,26,0.75)");
    blob(-0.35, -3.18, 0.45, 0.4, "rgba(70,48,70,0.6)");
    blob(-1.55, -3.35, 0.4, 0.35, "rgba(60,30,25,0.6)");
    line([[-2.2, -2.15], [2.8, -2.15]], "rgba(240,220,200,0.35)", 3, [12, 9]);
    // The hill benches and the pit floor.
    fillSlab(hill[0], "#99543c", 1800);
    fillSlab(hill[1], "#a25c42", 1500);
    fillSlab(hill[2], "#ab6648", 1200);
    fillSlab(hill[3], "#b26d4e", 1000);
    g.save();
    g.beginPath();
    poly(hill[0].holes[0]);
    g.fillStyle = "#6c3426";
    g.fill();
    g.restore();
    blob(PIT[0] + 0.12, PIT[1] + 0.06, 0.16, 0.08, "#5d7f95");
    for (const s of hill)
      for (const h of s.holes) {
        g.beginPath();
        poly(h);
        g.strokeStyle = "rgba(255,230,200,0.35)";
        g.lineWidth = 2;
        g.stroke();
      }
  });
  planTex.anisotropy = 8;

  // ---------------------------------------------------------------- materials
  const std = (p: T.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const PAL = {
    steel: () => std({ color: 0x6f7f8c, metalness: 0.55, roughness: 0.45 }),
    dark: () => std({ color: 0x3a4148, metalness: 0.6, roughness: 0.5 }),
    yellow: () => std({ color: 0xd9a520, metalness: 0.3, roughness: 0.5 }),
    concrete: () => std({ color: 0xa9a6a0, metalness: 0, roughness: 0.9 }),
    roof: () => std({ color: 0xffffff, map: roofTex, metalness: 0.45, roughness: 0.5, side: THREE.DoubleSide }),
    panel: () => std({ color: 0xffffff, map: panelTex, metalness: 0.3, roughness: 0.6 }),
    bf: () => std({ color: 0x55504c, metalness: 0.7, roughness: 0.45 }),
    rust: () => std({ color: 0x7a4a32, metalness: 0.35, roughness: 0.7 }),
    stove: () => std({ color: 0xb9bec3, metalness: 0.65, roughness: 0.35 }),
    glow: () => std({ color: 0xff8a30, emissive: 0xff6a10, emissiveIntensity: 2, roughness: 0.6 }),
    melt: () => std({ color: 0xffc070, emissive: 0xffa030, emissiveIntensity: 2.4, roughness: 0.4 }),
    belt: () => std({ color: 0xffffff, map: beltTex, roughness: 0.85 }),
    coat: () => std({ color: 0x2c3237, metalness: 0.25, roughness: 0.45 }),
    white: () => std({ color: 0xffffff, metalness: 0.5, roughness: 0.32 }),
    bright: () => std({ color: 0xe2e7eb, metalness: 1, roughness: 0.14 }),
    alu: () => std({ color: 0xd0d6db, metalness: 0.9, roughness: 0.28 }),
    copper: () => std({ color: 0xc8703f, metalness: 1, roughness: 0.3 }),
    zinc: () => std({ color: 0xa8b2ba, metalness: 0.85, roughness: 0.35 }),
    silver: () => std({ color: 0xf2f4f6, metalness: 1, roughness: 0.1 }),
    electrolyte: () => std({ color: 0x7fc4bd, metalness: 0.1, roughness: 0.08 }),
    tank: () => std({ color: 0x3c4a5a, metalness: 0.1, roughness: 0.6 }),
    oven: () => std({ color: 0xffffff, map: ovenTex, roughness: 0.85 }),
    coal: () => std({ color: 0x1d1d20, metalness: 0.2, roughness: 0.55 }),
    mn: () => std({ color: 0x4c3c48, roughness: 0.9 }),
    scrap: () => std({ color: 0xffffff, map: scrapTex, metalness: 0.3, roughness: 0.75 }),
    pellet: () => std({ color: 0xffffff, map: pelletTex, roughness: 0.8 }),
    kiln: () => std({ color: 0xffffff, map: kilnTex, metalness: 0.5, roughness: 0.6 }),
    graphite: () => std({ color: 0x2b2b2e, metalness: 0.3, roughness: 0.55 }),
    tmt: () => std({ color: 0x5d4c44, metalness: 0.6, roughness: 0.55 }),
    chimney: () => std({ color: 0xffffff, map: stackTex, roughness: 0.7 }),
    tint: () => std({ color: 0xffffff, metalness: 0.2, roughness: 0.6 }),
    steam: () => std({ color: 0xffffff, roughness: 1, opacity: 0.55, depthWrite: false }),
    haze: () =>
      new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }) as unknown as T.MeshStandardMaterial,
  } as const;
  type Key = keyof typeof PAL;
  const matCache = new Map<string, T.MeshStandardMaterial>();
  const M = (bucket: string, key: Key) => {
    const k = bucket + "|" + key;
    let m = matCache.get(k);
    if (!m) {
      m = L.add(bucket, PAL[key]());
      matCache.set(k, m);
    }
    return m;
  };
  const glows: T.MeshStandardMaterial[] = [];
  const glowM = (bucket: string, key: "glow" | "melt") => {
    const m = M(bucket, key);
    if (!glows.includes(m)) glows.push(m);
    return m;
  };

  // ---------------------------------------------------------------- terrain meshes
  const topMat = L.add("base", std({ color: 0xffffff, map: planTex, roughness: 0.95 }));
  const sideMat = L.add("base", std({ color: 0xffffff, map: strataTex, roughness: 0.95 }));
  const groundMesh = new THREE.Mesh(mergeInto(THREE, slabs.map((s) => s.top)), topMat);
  baseG.add(groundMesh);
  baseG.add(new THREE.Mesh(mergeInto(THREE, slabs.map((s) => s.side)), sideMat));
  // The river along the front, and its far bank.
  put(baseG, L.add("base", std({ color: 0x55768b, metalness: 0.35, roughness: 0.12 })), bx(-4.95, 4.95, 0, 0.1, 3.3, 3.92));
  put(baseG, sideMat, boxUV(bx(-4.95, 4.95, 0, 0.14, 3.92, 3.98), 0.55));

  // =====================================================================================
  // LAYER 0: front yard - spiral pipe mill, line pipe, coating line, coils, SHS and TMT
  // =====================================================================================
  {
    const B = "yard";
    // Pipe mill shed: portal frames, roof over the back slope only (cut away at the front).
    put(yardG, M(B, "steel"), ...portals(-2.3, 0.6, 0.48, 1.47, 2.43, G0, 0.62, 0.78));
    put(yardG, M("yardShell", "roof"), roofX(-2.3, 0.6, 1.95, G0 + 0.78, 1.47, G0 + 0.62));
    put(yardG, M("yardShell", "panel"), boxUV(bx(-2.3, 0.6, G0, G0 + 0.3, 1.44, 1.47), 3));
    // Strip coil on the uncoiler, the strip running into the spiral forming head.
    const pz = 1.95,
      py = G0 + 0.22,
      pr = 0.14;
    put(yardG, M(B, "dark"), bx(-2.24, -2.0, G0, G0 + 0.12, 1.58, 1.76), bx(-1.68, -1.42, G0, G0 + 0.42, 1.72, 2.18));
    put(yardG, M(B, "zinc"), ring(0.05, 0.16, 0.16).rotateX(PI / 2).translate(-2.12, G0 + 0.2, 1.67));
    put(yardG, M(B, "zinc"), beam([-2.0, G0 + 0.2, 1.7], [-1.62, py, 1.86], 0.14, 0.006));
    // The spiral pipe: hollow, with a helical weld seam, on roller stands.
    const pipe = lathe(THREE, [[pr, 0], [pr, 1.95], [pr - 0.015, 1.95], [pr - 0.015, 0], [pr, 0]], 32).rotateZ(-PI / 2).translate(-1.5, py, pz);
    put(yardG, M(B, "zinc"), pipe);
    const helix: Vec3[] = [];
    for (let x = -1.42; x <= 0.42; x += 0.03) {
      const a = (x + 1.42) * ((2 * PI) / 0.32);
      helix.push([x, py + (pr + 0.002) * Math.cos(a), pz + (pr + 0.002) * Math.sin(a)]);
    }
    put(yardG, M(B, "dark"), tube(THREE, helix, 0.005, 4, false, helix.length * 2));
    for (let x = -1.2; x <= 0.4; x += 0.4) put(yardG, M(B, "dark"), bx(x - 0.05, x + 0.05, G0, py - pr + 0.01, pz - 0.12, pz + 0.12));
    put(yardG, glowM(B, "glow"), sph(0.025, -1.4, py + 0.1, pz + 0.1));
    // Line pipe stacked in pyramids on timber dunnage.
    const pipeGeo = lathe(THREE, [[0.075, -0.58], [0.075, 0.58], [0.062, 0.58], [0.062, -0.58], [0.075, -0.58]], 18).rotateZ(PI / 2);
    const pipes: Item[] = [];
    for (const cx of [-1.65, -0.45])
      for (let tier = 0; tier < 3; tier++) {
        const n = 5 - tier;
        for (let k = 0; k < n; k++) pipes.push({ p: [cx, G0 + 0.105 + tier * 0.13, 2.9 + (k - (n - 1) / 2) * 0.152] });
      }
    inst(yardG, pipeGeo, M(B, "coat"), pipes);
    const dunnage: T.BufferGeometry[] = [];
    for (const cx of [-1.65, -0.45]) for (const dx of [-0.42, 0, 0.42]) dunnage.push(bx(cx + dx - 0.03, cx + dx + 0.03, G0, G0 + 0.03, 2.5, 3.3));
    put(yardG, M(B, "rust"), ...dunnage);

    // Colour-coating line: a long low building, a paint oven section and the exit looper tower.
    put(yardG, M(B, "panel"), boxUV(bx(0.9, 2.95, G0, G0 + 0.3, 1.5, 1.95), 3), boxUV(bx(1.6, 2.4, G0 + 0.3, G0 + 0.44, 1.56, 1.89), 3));
    put(yardG, M(B, "dark"), bx(0.88, 2.97, G0 + 0.3, G0 + 0.32, 1.48, 1.97), bx(3.02, 3.32, G0, G0 + 0.95, 1.55, 1.9));
    const looperStrips: T.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) looperStrips.push(bx(3.05 + k * 0.07, 3.08 + k * 0.07, G0 + 0.1, G0 + 0.9, 1.905, 1.91));
    put(yardG, M(B, "white"), ...looperStrips);
    put(yardG, M(B, "chimney"), cyl(0.04, 0.9, 2.0, G0 + 0.44, 1.72, 12));
    // Colour-coated and galvanised coils on saddles, eye horizontal.
    const coilGeo = ring(0.045, 0.12, 0.13, 28).rotateX(PI / 2);
    const COLS = [0xb8322a, 0x2f5d8a, 0xe8e6df, 0x3f7a4a, 0xc5cacf, 0x8a2b2b, 0x2f5d8a];
    const coils: Item[] = [];
    const saddles: T.BufferGeometry[] = [];
    [2.3, 2.7].forEach((z, row) => {
      for (let i = 0; i < 8; i++) {
        const x = 1.0 + i * 0.3;
        coils.push({ p: [x, G0 + 0.14, z], c: COLS[(i + row * 3) % COLS.length] });
        saddles.push(bx(x - 0.1, x + 0.1, G0, G0 + 0.03, z - 0.07, z + 0.07));
      }
    });
    inst(yardG, coilGeo, M(B, "white"), coils);
    put(yardG, M(B, "dark"), ...saddles);
    // Square hollow sections: a bundle stacked 4 x 3.
    const shs = new THREE.Shape([new THREE.Vector2(-0.035, -0.035), new THREE.Vector2(0.035, -0.035), new THREE.Vector2(0.035, 0.035), new THREE.Vector2(-0.035, 0.035)]);
    const hole = new THREE.Path([new THREE.Vector2(-0.027, -0.027), new THREE.Vector2(-0.027, 0.027), new THREE.Vector2(0.027, 0.027), new THREE.Vector2(0.027, -0.027)]);
    shs.holes.push(hole);
    const shsGeo = new THREE.ExtrudeGeometry(shs, { depth: 1.0, bevelEnabled: false }).rotateY(PI / 2).translate(-0.5, 0, 0);
    const tubes: Item[] = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) tubes.push({ p: [1.5, G0 + 0.065 + j * 0.072, 3.0 + i * 0.072] });
    inst(yardG, shsGeo, M(B, "zinc"), tubes);
    put(yardG, M(B, "rust"), bx(1.08, 1.14, G0, G0 + 0.03, 2.95, 3.27), bx(1.86, 1.92, G0, G0 + 0.03, 2.95, 3.27));
    // TMT bar bundles: 19 ribbed rods each, tied, two layers.
    const rods: T.BufferGeometry[] = [];
    const rr = 0.009;
    for (let q = -2; q <= 2; q++)
      for (let r = -2; r <= 2; r++) {
        if (Math.abs(q + r) > 2) continue;
        rods.push(hx(rr, -0.5, 0.5, 0, 0, 6).translate(0, r * rr * 1.75, (q + r / 2) * rr * 2.02));
      }
    for (const x of [-0.3, 0, 0.3]) rods.push(hx(rr * 5.2, x - 0.008, x + 0.008, 0, 0, 10));
    const bundleGeo = mergeInto(THREE, rods);
    const bundles: Item[] = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) bundles.push({ p: [2.75, G0 + 0.05 + j * 0.09, 3.0 + i * 0.12] });
    inst(yardG, bundleGeo, M(B, "tmt"), bundles);
    // A barge at the jetty, loaded with line pipe.
    put(yardG, M(B, "dark"), bx(1.2, 2.9, 0.04, 0.16, 3.42, 3.8), bx(2.65, 2.88, 0.16, 0.36, 3.46, 3.76));
    put(yardG, M(B, "concrete"), bx(0.9, 3.2, 0.1, G0, 3.3, 3.38));
    const bargePipes: Item[] = [];
    for (let k = 0; k < 4; k++) bargePipes.push({ p: [1.85, 0.215, 3.5 + k * 0.1], s: [1.1, 0.7, 0.7] });
    for (let k = 0; k < 3; k++) bargePipes.push({ p: [1.85, 0.3, 3.55 + k * 0.1], s: [1.1, 0.7, 0.7] });
    inst(yardG, pipeGeo, M(B, "coat"), bargePipes);
  }

  // =====================================================================================
  // LAYER 1: valley floor - blast furnace, stoves, BOF, torpedo, DRI kiln, induction, AOD
  // =====================================================================================
  const belts: T.Texture[] = [beltTex];
  let converterG: T.Group;
  let pourStream: T.Mesh;
  let kilnSpin: T.Group;
  let bigCoil: T.Mesh;
  {
    const B = "mill",
      SH = "millShell";
    const [bfx, bfz] = BF;
    // Blast furnace: hearth, bosh, stack, throat and top cone; cooling bands; tuyere bustle main.
    put(millG, M(B, "bf"), lathe(THREE, [[0.001, 0], [0.27, 0], [0.27, 0.28], [0.33, 0.5], [0.3, 0.66], [0.23, 1.36], [0.21, 1.5], [0.12, 1.68], [0.08, 1.78], [0.001, 1.78]], 36).translate(bfx, G1, bfz));
    const bands: T.BufferGeometry[] = [];
    for (const [y, r] of [[0.12, 0.272], [0.6, 0.315], [0.85, 0.29], [1.1, 0.262], [1.32, 0.236]] as Vec2[])
      bands.push(new THREE.TorusGeometry(r, 0.012, 6, 36).rotateX(PI / 2).translate(bfx, G1 + y, bfz));
    put(millG, M(B, "dark"), ...bands);
    put(millG, M(B, "steel"), new THREE.TorusGeometry(0.45, 0.04, 8, 40).rotateX(PI / 2).translate(bfx, G1 + 0.44, bfz));
    const tuy: T.BufferGeometry[] = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * PI;
      tuy.push(bar(THREE, [bfx + 0.45 * Math.cos(a), G1 + 0.42, bfz + 0.45 * Math.sin(a)], [bfx + 0.3 * Math.cos(a), G1 + 0.3, bfz + 0.3 * Math.sin(a)], 0.012, 6));
    }
    put(millG, M(B, "steel"), ...tuy);
    // Furnace tower: four columns with platforms, the top hopper and the four uptakes.
    const tw: T.BufferGeometry[] = [];
    const tr = 0.4;
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as Vec2[]) tw.push(bx(bfx + dx * tr - 0.02, bfx + dx * tr + 0.02, G1, BF_TOP + 0.2, bfz + dz * tr - 0.02, bfz + dz * tr + 0.02));
    put(millG, M(B, "steel"), ...tw);
    // Platforms as open rings (grating) around the shell.
    const plat: T.BufferGeometry[] = [];
    for (const y of [0.7, 1.25, 1.72]) {
      const s = new THREE.Shape([new THREE.Vector2(-tr - 0.03, -tr - 0.03), new THREE.Vector2(tr + 0.03, -tr - 0.03), new THREE.Vector2(tr + 0.03, tr + 0.03), new THREE.Vector2(-tr - 0.03, tr + 0.03)]);
      const h = new THREE.Path();
      h.absarc(0, 0, y > 1.5 ? 0.14 : y > 1 ? 0.25 : 0.32, 0, 2 * PI, true);
      s.holes.push(h);
      plat.push(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 10 }).rotateX(-PI / 2).translate(bfx, G1 + y, bfz));
    }
    put(millG, M(B, "yellow"), ...plat);
    put(millG, M(B, "dark"), bx(bfx - 0.13, bfx + 0.13, BF_TOP - 0.02, BF_TOP + 0.16, bfz - 0.13, bfz + 0.13));
    const ups: T.BufferGeometry[] = [];
    const J: Vec3 = [bfx + 0.06, BF_TOP + 0.62, bfz - 0.04];
    for (let k = 0; k < 4; k++) {
      const a = PI / 4 + (k * PI) / 2;
      const x = bfx + 0.13 * Math.cos(a),
        z = bfz + 0.13 * Math.sin(a);
      ups.push(tube(THREE, [[x, BF_TOP - 0.1, z], [x, BF_TOP + 0.35, z], [lerp(x, J[0], 0.6), BF_TOP + 0.55, lerp(z, J[2], 0.6)], J], 0.032, 8, false, 24));
      ups.push(cyl(0.015, 0.22, lerp(x, J[0], 0.4), BF_TOP + 0.45, lerp(z, J[2], 0.4), 6));
    }
    // Downcomer to the dust catcher on the east side.
    const DC: Vec2 = [0.28, -0.78];
    ups.push(tube(THREE, [J, [J[0] + 0.2, J[1] + 0.02, J[2] - 0.04], [DC[0], G1 + 1.3, DC[1]]], 0.045, 10, false, 20));
    put(millG, M(B, "bf"), ...ups);
    put(millG, M(B, "stove"), lathe(THREE, [[0.001, 0.25], [0.04, 0.25], [0.14, 0.45], [0.14, 1.05], [0.1, 1.15], [0.04, 1.2], [0.001, 1.2]], 24).translate(DC[0], G1, DC[1]));
    const legs: T.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const a = PI / 4 + (k * PI) / 2;
      legs.push(bx(DC[0] + 0.12 * Math.cos(a) - 0.015, DC[0] + 0.12 * Math.cos(a) + 0.015, G1, G1 + 0.48, DC[1] + 0.12 * Math.sin(a) - 0.015, DC[1] + 0.12 * Math.sin(a) + 0.015));
    }
    put(millG, M(B, "steel"), ...legs);
    // Hot-blast stoves in a row behind, a hot-blast main to the bustle, and the stove chimney.
    const stoves: T.BufferGeometry[] = [];
    const sb: T.BufferGeometry[] = [];
    for (const x of [0.3, 0.72, 1.14]) {
      stoves.push(lathe(THREE, [[0.001, 0], [0.17, 0], [0.17, 1.2], [0.15, 1.3], [0.09, 1.37], [0.001, 1.39]], 28).translate(x, G1, -1.5));
      for (const y of [0.3, 0.7, 1.1]) sb.push(new THREE.TorusGeometry(0.172, 0.008, 5, 28).rotateX(PI / 2).translate(x, G1 + y, -1.5));
      sb.push(hz(0.04, -1.34, -1.22, x, G1 + 0.5, 10));
    }
    put(millG, M(B, "stove"), ...stoves);
    put(millG, M(B, "dark"), ...sb);
    put(millG, M(B, "steel"), hx(0.05, bfx, 1.3, G1 + 0.5, -1.22, 12), hz(0.05, -1.22, bfz - 0.44, bfx, G1 + 0.5, 12), cyl(0.05, 0.08, bfx, G1 + 0.42, bfz - 0.44, 12));
    put(millG, M(B, "chimney"), cyl(0.06, 1.75, 1.55, G1, -1.55, 16, 0.045));
    // Cast house round the furnace front (roof lifts away), the iron runner and the torpedo car.
    put(millG, M(SH, "roof"), roofX(-1.0, 0.1, 0.095, G1 + 0.42, -0.05, G1 + 0.3), roofX(-1.0, 0.1, 0.095, G1 + 0.42, 0.24, G1 + 0.3));
    put(millG, M(B, "steel"), ...portals(-1.0, 0.1, 0.55, -0.05, 0.24, G1, 0.3, 0.42, 0.012));
    put(millG, glowM(B, "melt"), bx(bfx - 0.02, bfx + 0.02, G1 + 0.005, G1 + 0.02, bfz + 0.26, 0.42), bx(bfx - 0.02, 0.0, G1 + 0.005, G1 + 0.02, 0.4, 0.44));
    const torp = lathe(THREE, [[0.001, -0.34], [0.06, -0.32], [0.11, -0.2], [0.12, 0], [0.11, 0.2], [0.06, 0.32], [0.001, 0.34]], 24).rotateZ(PI / 2);
    put(millG, M(B, "rust"), torp.translate(0.3, G1 + 0.17, 0.5));
    put(millG, M(B, "dark"), bx(-0.05, 0.65, G1 + 0.02, G1 + 0.06, 0.42, 0.58), cyl(0.04, 0.03, 0.3, G1 + 0.28, 0.5, 12));
    put(millG, M(B, "dark"), bx(-0.8, 2.1, G1, G1 + 0.008, 0.442, 0.452), bx(-0.8, 2.1, G1, G1 + 0.008, 0.548, 0.558));
    // Inclined charging belt from the stockhouse on the back terrace up to the furnace top.
    {
      const a: Vec3 = [-1.0, G3 + 0.42, -2.12],
        b: Vec3 = [bfx - 0.05, BF_TOP + 0.12, bfz - 0.16];
      put(millG, M(B, "steel"), beam([a[0], a[1] - 0.04, a[2]], [b[0], b[1] - 0.04, b[2]], 0.12, 0.05));
      put(millG, M(B, "belt"), beam(a, b, 0.08, 0.012, 3));
      const legsB: T.BufferGeometry[] = [];
      for (const t of [0.3, 0.6]) {
        const x = lerp(a[0], b[0], t),
          y = lerp(a[1], b[1], t) - 0.06,
          z = lerp(a[2], b[2], t);
        legsB.push(bx(x - 0.015, x + 0.015, z < -1.9 ? G3 : G1, y, z - 0.015, z + 0.015));
      }
      put(millG, M(B, "steel"), ...legsB);
    }

    // BOF shop: open steel frame, a roof over the back half, the converter on trunnions pouring
    // into a ladle on its car, and an off-gas hood.
    put(millG, M(B, "steel"), ...portals(0.95, 2.05, 0.55, -0.55, 0.55, G1, 1.25, 1.42, 0.018));
    put(millG, M(SH, "roof"), roofX(0.95, 2.05, 0, G1 + 1.42, -0.55, G1 + 1.25));
    const pivot: Vec3 = [1.32, G1 + 0.5, 0];
    put(millG, M(B, "dark"), bx(1.22, 1.42, G1, pivot[1] - 0.02, -0.4, -0.3), bx(1.22, 1.42, G1, pivot[1] - 0.02, 0.3, 0.4));
    converterG = grp(millG, ...pivot);
    converterG.rotation.z = -1.0;
    const vessel = lathe(THREE, [[0.001, -0.34], [0.14, -0.34], [0.22, -0.24], [0.23, 0.06], [0.2, 0.18], [0.11, 0.32], [0.09, 0.36], [0.075, 0.36], [0.07, 0.3], [0.001, 0.3]], 30);
    converterG.add(new THREE.Mesh(vessel, M(B, "bf")));
    converterG.add(new THREE.Mesh(mergeInto(THREE, [new THREE.TorusGeometry(0.26, 0.03, 8, 32).rotateX(PI / 2), hz(0.035, -0.38, 0.38, 0, 0, 10)]), M(B, "dark")));
    converterG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 18).translate(0, 0.33, 0), glowM(B, "melt")));
    // Pour: from the tilted mouth down into the ladle.
    const mouth: Vec3 = [pivot[0] + 0.36 * Math.sin(1.0), pivot[1] + 0.36 * Math.cos(1.0), 0];
    pourStream = new THREE.Mesh(tube(THREE, [mouth, [mouth[0] + 0.07, mouth[1] - 0.04, 0], [1.8, G1 + 0.5, 0], [1.83, G1 + 0.33, 0]], 0.018, 8, false, 20), glowM(B, "melt"));
    millG.add(pourStream);
    put(millG, M(B, "rust"), lathe(THREE, [[0.001, 0], [0.11, 0], [0.15, 0.28], [0.16, 0.29], [0.16, 0.31], [0.14, 0.31], [0.1, 0.03], [0.001, 0.03]], 24).translate(1.84, G1 + 0.04, 0));
    put(millG, glowM(B, "glow"), new THREE.CylinderGeometry(0.135, 0.135, 0.01, 22).translate(1.84, G1 + 0.32, 0));
    put(millG, M(B, "dark"), bx(1.66, 2.02, G1, G1 + 0.04, -0.17, 0.17));
    put(millG, M(B, "steel"), beam([1.5, G1 + 1.0, 0], [1.25, G1 + 1.25, 0], 0.22, 0.12), cyl(0.07, 0.6, 1.08, G1 + 1.15, -0.32, 12));

    // DRI rotary kiln on piers, inclined toward the discharge; feed-end housing; rotary cooler.
    const kA = new THREE.Vector3(...KA),
      kB = new THREE.Vector3(...KB);
    const kd = kB.clone().sub(kA);
    const klen = kd.length();
    kd.normalize();
    const kilnG = grp(millG, ...KA);
    kilnG.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), kd);
    kilnSpin = grp(kilnG);
    kilnSpin.add(new THREE.Mesh(hx(0.11, 0, klen, 0, 0, 28), M(B, "kiln")));
    const tyres: T.BufferGeometry[] = [];
    for (const t of [0.18, 0.55, 0.88]) tyres.push(new THREE.TorusGeometry(0.122, 0.016, 8, 32).rotateY(PI / 2).translate(t * klen, 0, 0));
    tyres.push(new THREE.TorusGeometry(0.13, 0.02, 6, 40).rotateY(PI / 2).translate(0.72 * klen, 0, 0));
    kilnSpin.add(new THREE.Mesh(mergeInto(THREE, tyres), M(B, "dark")));
    const piers: T.BufferGeometry[] = [];
    for (const t of [0.18, 0.55, 0.88]) {
      const p = kA.clone().addScaledVector(kd, t * klen);
      piers.push(bx(p.x - 0.07, p.x + 0.07, G1, p.y - 0.12, p.z - 0.1, p.z + 0.1));
    }
    put(millG, M(B, "concrete"), ...piers);
    put(millG, M(B, "panel"), boxUV(bx(KA[0] - 0.2, KA[0] + 0.02, G1, KA[1] + 0.32, KA[2] - 0.15, KA[2] + 0.15), 3));
    put(millG, M(B, "steel"), cyl(0.04, 0.55, KA[0] - 0.1, KA[1] + 0.32, KA[2], 10), bx(KB[0] - 0.02, KB[0] + 0.16, G1, KB[1] + 0.18, KB[2] - 0.15, KB[2] + 0.15));
    put(millG, M(B, "kiln"), bar(THREE, [KB[0] + 0.16, KB[1] - 0.12, KB[2] + 0.05], [KB[0] + 0.62, G1 + 0.14, KB[2] + 0.28], 0.075, 18));
    // Induction furnaces on their platform, one tilted to pour.
    put(millG, M(B, "concrete"), bx(-2.3, -1.3, G1, G1 + 0.12, -0.82, -0.22));
    const ind: T.BufferGeometry[] = [];
    for (const x of [-2.05, -1.6]) ind.push(lathe(THREE, [[0.001, 0], [0.1, 0], [0.1, 0.2], [0.075, 0.2], [0.075, 0.04], [0.001, 0.04]], 24).translate(x, G1 + 0.12, -0.55));
    put(millG, M(B, "yellow"), ...ind);
    put(millG, M(B, "copper"), ...[-2.05, -1.6].flatMap((x) => [0.06, 0.1, 0.14].map((y) => new THREE.TorusGeometry(0.102, 0.007, 5, 24).rotateX(PI / 2).translate(x, G1 + 0.12 + y, -0.55))));
    put(millG, glowM(B, "melt"), ...[-2.05, -1.6].map((x) => new THREE.CylinderGeometry(0.075, 0.075, 0.01, 20).translate(x, G1 + 0.3, -0.55)));
    put(millG, M(B, "panel"), boxUV(bx(-2.25, -1.45, G1 + 0.12, G1 + 0.38, -0.82, -0.74), 3));

    // Continuous caster: ladle turret over the tundish, the strand bending down to a roller table
    // that runs toward the front yard, with glowing slabs on it.
    {
      const cx = 2.5;
      put(millG, M(B, "steel"), ...portals(cx - 0.22, cx + 0.22, 0.44, -1.05, -0.62, G1, 0.95, 1.05, 0.014));
      put(millG, M(SH, "roof"), roofX(cx - 0.26, cx + 0.26, -0.835, G1 + 1.05, -1.05, G1 + 0.95));
      put(millG, M(B, "dark"), cyl(0.05, 0.75, cx, G1, -1.45, 12), bx(cx - 0.34, cx + 0.34, G1 + 0.75, G1 + 0.8, -1.5, -1.4), bx(cx - 0.12, cx + 0.12, G1 + 0.56, G1 + 0.66, -1.0, -0.82));
      put(millG, M(B, "rust"), lathe(THREE, [[0.001, 0], [0.1, 0], [0.13, 0.22], [0.14, 0.23], [0.14, 0.25], [0.12, 0.25], [0.09, 0.02], [0.001, 0.02]], 22).translate(cx + 0.02, G1 + 0.62, -1.18));
      put(millG, glowM(B, "glow"), new THREE.CylinderGeometry(0.115, 0.115, 0.01, 20).translate(cx + 0.02, G1 + 0.86, -1.18));
      // The strand: a quarter arc from the mould down to the horizontal, then the run-out table.
      const strand: T.BufferGeometry[] = [];
      const R0 = 0.48,
        cz = -0.9 + R0,
        cyA = G1 + 0.095 + R0; // arc centre
      const arc = (f: number): Vec3 => [cx, cyA - R0 * Math.sin((f * PI) / 2), cz - R0 * Math.cos((f * PI) / 2)];
      for (let k = 0; k < 8; k++) strand.push(beam(arc(k / 8), arc((k + 1) / 8), 0.16, 0.03));
      put(millG, glowM(B, "glow"), ...strand, bx(cx - 0.08, cx + 0.08, G1 + 0.08, G1 + 0.11, -0.42, -0.1), bx(cx - 0.08, cx + 0.08, G1 + 0.08, G1 + 0.11, 0.25, 0.6));
      put(millG, M(B, "dark"), bx(cx - 0.12, cx - 0.1, G1, G1 + 0.075, -0.4, 1.1), bx(cx + 0.1, cx + 0.12, G1, G1 + 0.075, -0.4, 1.1));
      const rollers: Item[] = [];
      for (let z = -0.36; z < 1.08; z += 0.08) rollers.push({ p: [cx, G1 + 0.06, z] });
      inst(millG, hx(0.02, -0.11, 0.11, 0, 0, 8), M(B, "steel"), rollers);
    }
  }

  // =====================================================================================
  // LAYER 1 (east terrace): stainless melt shop - AOD converter and a bright coil on its mandrel
  // =====================================================================================
  {
    const B = "mill",
      SH = "millShell";
    const [ax, az] = AOD;
    put(millG, M(B, "steel"), ...portals(3.15, 4.75, 0.4, -3.75, -2.2, GF, 0.95, 1.08, 0.014));
    put(millG, M(SH, "roof"), roofX(3.15, 4.75, -2.975, GF + 1.08, -3.75, GF + 0.95));
    put(millG, M(B, "dark"), bx(ax - 0.2, ax + 0.2, GF, GF + 0.12, az - 0.2, az + 0.2));
    put(millG, M(B, "bright"), lathe(THREE, [[0.001, 0], [0.1, 0], [0.145, 0.08], [0.145, 0.4], [0.085, 0.53], [0.075, 0.56], [0.06, 0.56], [0.06, 0.5], [0.001, 0.5]], 28).translate(ax, GF + 0.12, az));
    put(millG, M(B, "dark"), ...[0.18, 0.32].map((y) => new THREE.TorusGeometry(0.148, 0.012, 6, 28).rotateX(PI / 2).translate(ax, GF + 0.12 + y, az)));
    put(millG, glowM(B, "glow"), new THREE.CylinderGeometry(0.055, 0.055, 0.01, 16).translate(ax, GF + 0.675, az));
    put(millG, M(B, "steel"), beam([ax, GF + 0.8, az], [ax - 0.3, GF + 1.0, az - 0.3], 0.16, 0.1), cyl(0.05, 0.5, ax - 0.34, GF + 0.95, az - 0.34, 10));
    // Ladle furnace beside it: a ladle under a roof with three slim electrodes.
    put(millG, M(B, "rust"), lathe(THREE, [[0.001, 0], [0.1, 0], [0.12, 0.22], [0.001, 0.22]], 20).translate(4.05, GF, -3.3));
    put(millG, M(B, "dark"), cyl(0.13, 0.04, 4.05, GF + 0.24, -3.3, 20));
    put(millG, M(B, "graphite"), ...[0, 1, 2].map((k) => cyl(0.018, 0.3, 4.05 + 0.05 * Math.cos((k * 2 * PI) / 3), GF + 0.28, -3.3 + 0.05 * Math.sin((k * 2 * PI) / 3), 8)));
    // Coiler: two housings, the mandrel along Z, the strip from the pinch roll, and coils waiting.
    const cxl = 4.35,
      czl = -2.55,
      cy = GF + 0.3;
    put(millG, M(B, "dark"), bx(cxl - 0.1, cxl + 0.1, GF, cy + 0.05, czl - 0.19, czl - 0.13), bx(cxl - 0.1, cxl + 0.1, GF, cy + 0.05, czl + 0.13, czl + 0.19), bx(3.9, 4.02, GF, GF + 0.48, czl - 0.11, czl + 0.11));
    put(millG, M(B, "steel"), hz(0.03, czl - 0.25, czl + 0.25, cxl, cy, 12));
    bigCoil = new THREE.Mesh(ring(0.06, 0.16, 0.2, 36).rotateX(PI / 2), M(B, "bright"));
    bigCoil.position.set(cxl, cy, czl);
    millG.add(bigCoil);
    put(millG, M(B, "bright"), bx(3.96, cxl, cy + 0.155, cy + 0.16, czl - 0.09, czl + 0.09));
    put(millG, M(B, "bright"), ...[[4.55, -3.4], [4.3, -3.45]].map(([x, z]) => ring(0.05, 0.13, 0.15, 28).rotateX(PI / 2).translate(x, GF + 0.13, z)));
  }

  // =====================================================================================
  // LAYER 2: side terraces - aluminium potline; zinc cell house; copper smelter
  // =====================================================================================
  let potCrane: T.Group;
  let hazeMeshes: T.Mesh[] = [];
  let zincRack: T.Group;
  let wheelG: T.Group;
  {
    const B = "nonf",
      SH = "nonfShell";
    // Potline hall: frames along its length, roof over the back half only, ridge vent.
    put(nonfG, M(B, "steel"), ...portalsZ(-1.45, 2.45, 0.49, -4.3, -3.2, GF, 0.6, 0.72, 0.014));
    const roofL = new THREE.BufferGeometry();
    {
      const pts: Vec3[] = [
        [CELL_X, GF + 0.72, -1.45],
        [CELL_X, GF + 0.72, 0.5],
        [-4.3, GF + 0.6, 0.5],
        [-4.3, GF + 0.6, -1.45],
      ];
      roofL.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
      roofL.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 12, 0, 12, 3.4, 0, 3.4], 2));
      roofL.setIndex([0, 1, 2, 0, 2, 3]);
      roofL.computeVertexNormals();
    }
    const roofR = roofL.clone().scale(-1, 1, 1).translate(2 * CELL_X, 0, 0);
    put(nonfG, M(SH, "roof"), roofL, roofR, boxUV(bx(CELL_X - 0.09, CELL_X + 0.09, GF + 0.72, GF + 0.8, -1.45, 0.5), 4));
    put(nonfG, M(SH, "panel"), boxUV(bx(-4.32, -4.3, GF, GF + 0.32, -1.45, 2.45), 4));
    // The cells: a long row, each with its anode superstructure; busbars along both sides.
    const cellGeo = mergeInto(THREE, [bx(-0.22, 0.22, 0, 0.13, -0.085, 0.085), bx(-0.2, 0.2, 0.13, 0.15, -0.075, 0.075)]);
    const superGeo = mergeInto(THREE, [
      bx(-0.17, 0.17, 0.27, 0.3, -0.02, 0.02),
      bx(-0.18, -0.16, 0.15, 0.3, -0.015, 0.015),
      bx(0.16, 0.18, 0.15, 0.3, -0.015, 0.015),
      ...[-0.12, -0.06, 0, 0.06, 0.12].map((x) => bx(x - 0.005, x + 0.005, 0.15, 0.27, -0.004, 0.004)),
    ]);
    const cells: Item[] = [];
    for (let k = 0; k < 17; k++) cells.push({ p: [CELL_X, GF, -1.25 + k * 0.222] });
    inst(nonfG, cellGeo, M(B, "dark"), cells);
    inst(nonfG, superGeo, M(B, "alu"), cells);
    put(nonfG, M(B, "alu"), bx(CELL_X - 0.28, CELL_X - 0.25, GF, GF + 0.05, -1.35, 2.4), bx(CELL_X + 0.25, CELL_X + 0.28, GF, GF + 0.05, -1.35, 2.4));
    // Heat shimmer over the cells.
    hazeMeshes = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3).rotateY(PI / 2), M(B, "haze"));
      m.position.set(CELL_X, GF + 0.42, -0.9 + k * 1.25);
      nonfG.add(m);
      return m;
    });
    // Pot-tending crane: a bridge across the hall that travels along the line.
    potCrane = grp(nonfG, 0, 0, 0.6);
    potCrane.add(
      new THREE.Mesh(
        mergeInto(THREE, [bx(-4.28, -3.22, GF + 0.5, GF + 0.55, -0.06, -0.03), bx(-4.28, -3.22, GF + 0.5, GF + 0.55, 0.03, 0.06), bx(-3.86, -3.64, GF + 0.42, GF + 0.5, -0.07, 0.07), bx(-3.77, -3.73, GF + 0.32, GF + 0.42, -0.02, 0.02)]),
        M(B, "yellow")
      )
    );
    put(nonfG, M(B, "dark"), bx(-4.29, -4.27, GF + 0.48, GF + 0.5, -1.45, 2.45), bx(-3.23, -3.21, GF + 0.48, GF + 0.5, -1.45, 2.45));
    // Alumina silos and their feed pipe.
    put(nonfG, M(B, "stove"), lathe(THREE, [[0.001, 0], [0.2, 0], [0.2, 0.95], [0.04, 1.08], [0.001, 1.08]], 24).translate(-4.62, GF, -1.55), lathe(THREE, [[0.001, 0], [0.13, 0], [0.13, 0.7], [0.03, 0.78], [0.001, 0.78]], 20).translate(-4.66, GF, -0.95));
    put(nonfG, M(B, "steel"), tube(THREE, [[-4.62, GF + 1.08, -1.55], [-4.2, GF + 1.0, -1.2], [CELL_X, GF + 0.85, -1.0]], 0.02, 6, false, 20));
    // Ingots stacked criss-cross at the front of the line.
    const ingotGeo = new THREE.BoxGeometry(0.15, 0.03, 0.045);
    const ingots: Item[] = [];
    for (const [sx, sz] of [[-4.3, 2.75], [-3.95, 2.75], [-4.3, 3.08], [-3.95, 3.08], [-3.4, 2.92]] as Vec2[])
      for (let l = 0; l < 5; l++)
        for (let k = 0; k < 3; k++) {
          const o = (k - 1) * 0.05;
          ingots.push(l % 2 ? { p: [sx + o, GF + 0.015 + l * 0.031, sz], ry: PI / 2 } : { p: [sx, GF + 0.015 + l * 0.031, sz + o] });
        }
    inst(nonfG, ingotGeo, M(B, "alu"), ingots);

    // Zinc cell house: frames, roof over the back bay only, tanks with cathodes, the stripping crane.
    put(nonfG, M(B, "steel"), ...portals(3.15, 4.75, 0.4, -1.75, -0.4, GF, 0.6, 0.72, 0.013));
    put(nonfG, M(SH, "roof"), roofX(3.15, 4.75, -1.075, GF + 0.72, -1.75, GF + 0.6));
    const tankX = [3.37, 3.67, 3.97, 4.27, 4.57];
    put(nonfG, M(B, "tank"), ...tankX.map((x) => bx(x - 0.11, x + 0.11, GF, GF + 0.14, -1.6, -0.55)));
    put(nonfG, M(B, "electrolyte"), ...tankX.map((x) => bx(x - 0.095, x + 0.095, GF + 0.14, GF + 0.142, -1.585, -0.565)));
    const plateGeo = new THREE.BoxGeometry(0.18, 0.13, 0.006);
    const hdrGeo = hx(0.006, -0.12, 0.12, 0, 0, 6);
    const plates: Item[] = [];
    const rackZ0 = -1.2,
      rackZ1 = -0.75;
    for (const x of tankX)
      for (let z = -1.53; z < -0.6; z += 0.07) {
        if (x === 3.97 && z > rackZ0 && z < rackZ1) continue;
        plates.push({ p: [x, GF + 0.15, z] });
      }
    inst(nonfG, plateGeo, M(B, "zinc"), plates);
    inst(nonfG, hdrGeo, M(B, "copper"), plates.map((p) => ({ p: [p.p[0], GF + 0.218, p.p[2]] as Vec3 })));
    zincRack = grp(nonfG, 3.97, 0, 0);
    const rackPlates: T.BufferGeometry[] = [];
    for (let z = rackZ0 + 0.03; z < rackZ1; z += 0.07) rackPlates.push(bx(-0.09, 0.09, GF + 0.085, GF + 0.215, z - 0.003, z + 0.003));
    zincRack.add(new THREE.Mesh(mergeInto(THREE, rackPlates), M(B, "zinc")));
    zincRack.add(new THREE.Mesh(mergeInto(THREE, [bx(-0.12, 0.12, GF + 0.22, GF + 0.24, rackZ0, rackZ1), bx(-0.004, 0.004, GF + 0.24, GF + 0.62, -0.98, -0.97)]), M(B, "yellow")));
    put(nonfG, M(B, "yellow"), bx(3.17, 4.73, GF + 0.6, GF + 0.64, -1.0, -0.94), bx(3.92, 4.02, GF + 0.56, GF + 0.6, -1.02, -0.92));
    // Stripped zinc sheets and silver bars at the front of the house.
    put(nonfG, M(B, "dark"), bx(3.18, 3.48, GF, GF + 0.02, -0.36, -0.16), bx(4.35, 4.7, GF, GF + 0.02, -0.36, -0.16));
    put(nonfG, M(B, "zinc"), bx(3.2, 3.46, GF + 0.02, GF + 0.11, -0.34, -0.18));
    const barGeo = new THREE.BoxGeometry(0.075, 0.022, 0.035);
    const bars: Item[] = [];
    for (let l = 0; l < 3; l++) for (let k = 0; k < 4 - l; k++) for (let r = 0; r < 3; r++) bars.push({ p: [4.42 + k * 0.08 + l * 0.04, GF + 0.032 + l * 0.023, -0.31 + r * 0.05] });
    inst(nonfG, barGeo, M(B, "silver"), bars);

    // Copper smelter: flash furnace with its reaction shaft and uptake, a converter, the anode
    // casting wheel, cathode stacks and rod coils.
    put(nonfG, M(B, "dark"), bx(3.85, 4.75, GF, GF + 0.2, -0.08, 0.36), cyl(0.06, 0.6, 4.65, GF + 0.2, 0.14, 14));
    put(nonfG, M(B, "stove"), cyl(0.095, 0.42, 3.98, GF + 0.2, 0.14, 18), tube(THREE, [[4.65, GF + 0.8, 0.14], [4.68, GF + 0.92, 0.1], [4.85, GF + 0.95, -0.05]], 0.05, 8, false, 12));
    put(nonfG, glowM(B, "glow"), bx(3.83, 3.86, GF + 0.03, GF + 0.07, 0.05, 0.12), bx(3.7, 3.84, GF + 0.005, GF + 0.015, 0.07, 0.1));
    put(nonfG, M(B, "rust"), hx(0.11, 3.2, 3.68, GF + 0.17, 0.2, 20), cyl(0.04, 0.05, 3.44, GF + 0.27, 0.2, 10));
    put(nonfG, M(B, "dark"), ...[3.28, 3.6].map((x) => new THREE.TorusGeometry(0.115, 0.014, 6, 24).rotateY(PI / 2).translate(x, GF + 0.17, 0.2)), bx(3.22, 3.66, GF, GF + 0.07, 0.1, 0.3));
    wheelG = grp(nonfG, WHEEL[0], GF, WHEEL[1]);
    wheelG.add(new THREE.Mesh(mergeInto(THREE, [cyl(0.32, 0.07, 0, 0, 0, 40), cyl(0.06, 0.1, 0, 0.07, 0, 12)]), M(B, "dark")));
    const moulds: T.BufferGeometry[] = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * PI;
      moulds.push(new THREE.BoxGeometry(0.11, 0.018, 0.08).rotateY(-a).translate(0.24 * Math.cos(a), 0.079, 0.24 * Math.sin(a)));
    }
    wheelG.add(new THREE.Mesh(mergeInto(THREE, moulds), M(B, "copper")));
    put(nonfG, glowM(B, "melt"), cyl(0.045, 0.012, WHEEL[0] - 0.24, GF + 0.085, WHEEL[1], 14), tube(THREE, [[WHEEL[0] - 0.36, GF + 0.32, WHEEL[1]], [WHEEL[0] - 0.3, GF + 0.28, WHEEL[1]], [WHEEL[0] - 0.25, GF + 0.1, WHEEL[1]]], 0.012, 6, false, 10));
    put(nonfG, M(B, "rust"), lathe(THREE, [[0.001, 0], [0.07, 0], [0.09, 0.14], [0.06, 0.15], [0.001, 0.02]], 16).rotateZ(-0.9).translate(WHEEL[0] - 0.44, GF + 0.3, WHEEL[1]));
    // Cathode stacks on pallets and rod coils.
    const cath: Item[] = [];
    for (const z of [0.72, 1.04]) for (let k = 0; k < 10; k++) cath.push({ p: [3.35, GF + 0.03 + k * 0.012, z] });
    inst(nonfG, new THREE.BoxGeometry(0.22, 0.009, 0.22), M(B, "copper"), cath);
    put(nonfG, M(B, "rust"), bx(3.22, 3.48, GF, GF + 0.025, 0.59, 0.85), bx(3.22, 3.48, GF, GF + 0.025, 0.91, 1.17));
    put(nonfG, M(B, "copper"), ring(0.08, 0.15, 0.14, 32).translate(4.6, GF + 0.07, 0.98), ring(0.08, 0.15, 0.14, 32).translate(4.6, GF + 0.21, 0.98));
  }

  // =====================================================================================
  // LAYER 3: back terrace - open pit, pellet plant, stockhouse, ferro alloys, coke, scrap
  // =====================================================================================
  let truck: T.Group;
  let magnetG: T.Group;
  let steamPuffs: T.Mesh[] = [];
  const discs: T.Mesh[] = [];
  {
    const B = "ore";
    // Haul truck on the lowest bench (it drives round the pit), a shovel on the pit floor.
    truck = grp(oreG, 0, G3 + 0.2, 0);
    truck.add(new THREE.Mesh(mergeInto(THREE, [bx(-0.07, 0.07, 0.03, 0.07, -0.04, 0.04), bx(0.045, 0.075, 0.07, 0.11, -0.04, 0.0)]), M(B, "yellow")));
    truck.add(new THREE.Mesh(bx(-0.075, 0.04, 0.07, 0.115, -0.045, 0.045), M(B, "rust")));
    truck.add(new THREE.Mesh(mergeInto(THREE, [-0.045, 0.045].flatMap((x) => [-0.045, 0.045].map((z) => hz(0.026, z - 0.012, z + 0.012, x, 0.026, 12)))), M(B, "graphite")));
    put(oreG, M(B, "yellow"), bx(PIT[0] - 0.08, PIT[0] + 0.06, G3, G3 + 0.08, PIT[1] - 0.12, PIT[1] - 0.02), beam([PIT[0] + 0.02, G3 + 0.07, PIT[1] - 0.07], [PIT[0] + 0.18, G3 + 0.16, PIT[1] + 0.02], 0.025, 0.025));
    put(oreG, M(B, "dark"), bx(PIT[0] + 0.15, PIT[0] + 0.22, G3 + 0.06, G3 + 0.12, PIT[1] - 0.01, PIT[1] + 0.06));
    // Crusher on the pit rim, a belt down to the pellet plant.
    put(oreG, M(B, "panel"), boxUV(bx(-2.95, -2.75, G3 + 0.6, G3 + 0.82, -2.72, -2.52), 3));
    put(oreG, M(B, "steel"), beam([-2.75, G3 + 0.66, -2.62], [-2.3, G3 + 0.24, -2.46], 0.09, 0.04), bx(-2.55, -2.52, G3, G3 + 0.44, -2.56, -2.52));
    put(oreG, M(B, "belt"), beam([-2.75, G3 + 0.69, -2.62], [-2.3, G3 + 0.27, -2.46], 0.07, 0.01, 3));
    // Pellet plant: travelling grate with its glowing firing zone, balling discs, pellet pile.
    put(oreG, M(B, "dark"), bx(-2.3, -1.55, G3, G3 + 0.16, -2.62, -2.3), cyl(0.04, 0.6, -1.66, G3 + 0.16, -2.68, 10));
    put(oreG, M(B, "panel"), boxUV(bx(-2.2, -1.65, G3 + 0.16, G3 + 0.28, -2.6, -2.32), 3));
    put(oreG, glowM(B, "glow"), bx(-2.1, -1.75, G3 + 0.07, G3 + 0.11, -2.297, -2.293));
    for (const x of [-2.2, -1.9]) {
      const d = new THREE.Mesh(mergeInto(THREE, [new THREE.CylinderGeometry(0.11, 0.11, 0.03, 24), new THREE.TorusGeometry(0.11, 0.012, 5, 24).rotateX(PI / 2).translate(0, 0.02, 0)]), M(B, "pellet"));
      d.position.set(x, G3 + 0.16, -3.0);
      d.rotation.set(-0.85, 0, 0, "YXZ");
      oreG.add(d);
      discs.push(d);
      put(oreG, M(B, "steel"), bx(x - 0.03, x + 0.03, G3, G3 + 0.12, -2.97, -2.91));
    }
    put(oreG, M(B, "pellet"), heap(-1.55, G3, -3.35, 0.3, 0.26, 0.2, 3, 0.04));
    put(oreG, M(B, "steel"), beam([-1.55, G3 + 0.2, -2.46], [-1.22, G3 + 0.36, -2.28], 0.07, 0.03));
    put(oreG, M(B, "belt"), beam([-1.55, G3 + 0.22, -2.46], [-1.22, G3 + 0.38, -2.28], 0.055, 0.008, 3));
    // Stockhouse bins.
    put(oreG, M(B, "panel"), boxUV(bx(-1.25, -0.75, G3, G3 + 0.4, -2.45, -2.05), 3));
    put(oreG, M(B, "dark"), bx(-1.27, -0.73, G3 + 0.4, G3 + 0.43, -2.47, -2.03));

    // Ferro alloys: a submerged-arc furnace under an open-sided house, three electrodes up
    // through the roof, a glowing tap and a manganese ore heap.
    const [fx, fz] = [0.45, -3.07];
    put(oreG, M(B, "steel"), ...portals(0.05, 0.85, 0.4, -3.4, -2.75, G3, 0.62, 0.7, 0.013));
    put(oreG, M(B, "roof"), roofX(0.05, 0.85, -3.075, G3 + 0.7, -3.4, G3 + 0.62));
    put(oreG, M(B, "dark"), lathe(THREE, [[0.001, 0], [0.24, 0], [0.25, 0.2], [0.22, 0.22], [0.001, 0.22]], 28).translate(fx, G3, fz), cyl(0.27, 0.06, fx, G3 + 0.32, fz, 28));
    const E = [PI / 2, (7 * PI) / 6, (11 * PI) / 6].map((a) => [fx + 0.1 * Math.cos(a), fz + 0.1 * Math.sin(a)] as Vec2);
    put(oreG, M(B, "graphite"), ...E.map(([x, z]) => cyl(0.042, 0.68, x, G3 + 0.2, z, 14)));
    put(oreG, M(B, "copper"), ...E.flatMap(([x, z]) => [0.45, 0.82].map((y) => cyl(0.05, 0.035, x, G3 + y, z, 14))));
    put(oreG, glowM(B, "glow"), cyl(0.2, 0.02, fx, G3 + 0.2, fz, 24), bx(fx - 0.02, fx + 0.02, G3 + 0.005, G3 + 0.02, fz + 0.24, fz + 0.4));
    put(oreG, glowM(B, "melt"), cyl(0.055, 0.01, fx, G3 + 0.115, fz + 0.45, 14));
    put(oreG, M(B, "rust"), lathe(THREE, [[0.001, 0], [0.05, 0], [0.065, 0.1], [0.058, 0.11], [0.001, 0.02]], 14).translate(fx, G3, fz + 0.45));
    put(oreG, M(B, "mn"), heap(-0.35, G3, -3.18, 0.36, 0.32, 0.24, 7, 0.12));

    // Coke-oven battery: oven doors along both long faces, ascension pipes, gas main, coal tower,
    // chimney; the quench tower with steam; a coke car glowing on the quench track; the coal heap.
    const ovenGeo = new THREE.BoxGeometry(1.3, 0.42, 0.55).translate(1.85, G3 + 0.21, -3.275);
    {
      const p = ovenGeo.getAttribute("position"),
        n = ovenGeo.getAttribute("normal"),
        uv = ovenGeo.getAttribute("uv");
      for (let i = 0; i < p.count; i++) {
        const along = Math.abs(n.getZ(i)) > 0.5 ? p.getX(i) : p.getZ(i);
        uv.setXY(i, along / 0.48, (p.getY(i) - G3) / 0.42);
      }
    }
    put(oreG, M(B, "oven"), ovenGeo);
    put(oreG, M(B, "dark"), bx(1.19, 2.51, G3 + 0.42, G3 + 0.45, -3.56, -2.99), hx(0.035, 1.17, 2.53, G3 + 0.56, -3.46, 12), bx(1.2, 2.5, G3 + 0.45, G3 + 0.47, -3.2, -3.18), bx(1.2, 2.5, G3 + 0.45, G3 + 0.47, -3.06, -3.04));
    const asc: Item[] = [];
    for (let k = 0; k < 21; k++) asc.push({ p: [1.24 + k * 0.061, G3 + 0.45, -3.42] });
    inst(oreG, cyl(0.011, 0.1, 0, 0, 0, 6), M(B, "steel"), asc);
    put(oreG, M(B, "yellow"), bx(1.55, 1.8, G3 + 0.47, G3 + 0.58, -3.22, -3.02));
    put(oreG, M(B, "panel"), boxUV(bx(0.97, 1.19, G3, G3 + 0.86, -3.52, -3.02), 3));
    put(oreG, M(B, "chimney"), cyl(0.065, 1.35, 1.45, G3, -3.78, 16, 0.045));
    put(oreG, M(B, "concrete"), bx(2.62, 2.84, G3, G3 + 0.7, -3.42, -3.2));
    put(oreG, M(B, "dark"), bx(2.6, 2.86, G3 + 0.7, G3 + 0.82, -3.44, -3.18));
    put(oreG, M(B, "dark"), bx(1.1, 2.88, G3, G3 + 0.008, -2.905, -2.895), bx(1.1, 2.88, G3, G3 + 0.008, -2.805, -2.795));
    put(oreG, M(B, "dark"), bx(2.05, 2.35, G3 + 0.02, G3 + 0.13, -2.92, -2.78));
    put(oreG, glowM(B, "glow"), bx(2.07, 2.33, G3 + 0.13, G3 + 0.14, -2.9, -2.8));
    steamPuffs = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), M(B, "steam"));
      m.position.set(2.73, G3 + 0.9 + k * 0.14, -3.31);
      oreG.add(m);
      return m;
    });
    put(oreG, M(B, "coal"), heap(1.85, G3, -2.4, 0.6, 0.22, 0.2, 11, 0.12));

    // Scrap wharf by the river: heaps, a magnet crane on a tracked base swinging a lifted clump,
    // and a barge of scrap alongside.
    const HEAPS: [number, number, number, number, number][] = [
      [3.95, 2.85, 0.36, 0.3, 0.26],
      [4.6, 2.95, 0.32, 0.28, 0.24],
      [3.88, 1.72, 0.3, 0.24, 0.18],
    ];
    put(oreG, M(B, "scrap"), ...HEAPS.map(([x, z, rx, rz, h], i) => heap(x, WH, z, rx, rz, h, 5 + i * 4, 0.26)));
    const bits: Item[] = [];
    const COLS = [0x8a5a3c, 0x7d8288, 0x4a3b35, 0xa8743e, 0x5d6e7a, 0x9a3c2a];
    for (const [hx0, hz0, rxh, rzh, hh] of HEAPS)
      for (let k = 0; k < 60; k++) {
        const a = R() * 2 * PI,
          r = Math.sqrt(R()) * 0.85;
        const x = hx0 + Math.cos(a) * r * rxh,
          z = hz0 + Math.sin(a) * r * rzh;
        const y = WH + hh * Math.max(0, 1 - Math.pow(r, 1.6)) + 0.005;
        bits.push({ p: [x, y, z], rot: [R() * PI, R() * PI, R() * PI], s: [0.6 + R() * 1.4, 0.4 + R() * 0.6, 0.5 + R() * 1.0], c: COLS[Math.floor(R() * COLS.length)] });
      }
    inst(oreG, new THREE.BoxGeometry(0.07, 0.016, 0.04), M(B, "tint"), bits);
    const [cx, cz] = CRANE;
    put(oreG, M(B, "dark"), bx(cx - 0.16, cx + 0.16, WH, WH + 0.07, cz - 0.12, cz - 0.06), bx(cx - 0.16, cx + 0.16, WH, WH + 0.07, cz + 0.06, cz + 0.12), cyl(0.06, 0.12, cx, WH + 0.07, cz, 14));
    magnetG = grp(oreG, cx, WH + 0.19, cz);
    {
      const boomTip: Vec3 = [-0.62, 0.62, 0];
      magnetG.add(new THREE.Mesh(mergeInto(THREE, [bx(-0.06, 0.12, 0, 0.12, -0.09, 0.09), bx(0.1, 0.2, 0, 0.1, -0.1, 0.1), beam([-0.02, 0.1, 0], [-0.34, 0.55, 0], 0.05, 0.05), beam([-0.34, 0.55, 0], boomTip, 0.04, 0.04)]), M(B, "yellow")));
      magnetG.add(new THREE.Mesh(bx(-0.06, 0.06, 0.12, 0.22, -0.06, 0.06), M(B, "steel")));
      magnetG.add(new THREE.Mesh(mergeInto(THREE, [bar(THREE, boomTip, [-0.62, 0.3, 0], 0.005, 4), cyl(0.08, 0.04, -0.62, 0.26, 0, 20)]), M(B, "dark")));
      magnetG.add(new THREE.Mesh(heap(0, 0, 0, 0.09, 0.09, 0.09, 4, 0.25).rotateX(PI).translate(-0.62, 0.245, 0), M(B, "scrap")));
    }
    put(oreG, M(B, "dark"), bx(3.65, 4.85, 0.04, 0.16, 3.44, 3.8));
    put(oreG, M(B, "scrap"), heap(4.25, 0.16, 3.62, 0.5, 0.14, 0.1, 21, 0.2));
  }

  // ---------------------------------------------------------------- flush batches
  for (const b of batches.values()) {
    const m = new THREE.Mesh(b.geos.length === 1 ? b.geos[0] : mergeInto(THREE, b.geos), b.mat);
    b.parent.add(m);
  }

  // ---------------------------------------------------------------- animation
  const t0 = performance.now();
  groundMesh.onBeforeRender = () => {
    const t = (performance.now() - t0) / 1000;
    for (const b of belts) b.offset.x = -t * 0.35;
    converterG.rotation.z = -1.0 + 0.03 * Math.sin(t * 0.7);
    const f = Math.random();
    pourStream.scale.set(1, 1, 0.85 + f * 0.3);
    glows.forEach((m, i) => (m.emissiveIntensity = 1.9 + 0.35 * Math.sin(t * 6 + i * 1.7) + f * 0.4));
    kilnSpin.rotation.x = t * 0.5;
    bigCoil.rotation.z = -t * 0.8;
    magnetG.rotation.y = 0.21 + 0.77 * Math.sin(t * 0.32);
    potCrane.position.z = 0.7 + 1.35 * Math.sin(t * 0.18);
    hazeMeshes.forEach((m, i) => {
      m.scale.y = 0.85 + 0.25 * Math.sin(t * 1.7 + i * 2);
      m.position.y = GF + 0.4 + 0.03 * Math.sin(t * 2.3 + i);
    });
    hazeTex.offset.y = -t * 0.25;
    const lift = clamp01(0.5 + 0.8 * Math.sin(t * 0.45));
    zincRack.position.y = lift * lift * (3 - 2 * lift) * 0.3;
    wheelG.rotation.y = t * 0.25;
    const a = t * 0.22;
    const [trx, trz] = [(PIT_R[0][0] + PIT_R[1][0]) / 2, (PIT_R[0][1] + PIT_R[1][1]) / 2];
    truck.position.set(PIT[0] + trx * Math.cos(a), G3 + 0.2, PIT[1] + trz * Math.sin(a));
    truck.rotation.y = -Math.atan2(trz * Math.cos(a), -trx * Math.sin(a));
    steamPuffs.forEach((m, i) => {
      const k = (t * 0.25 + i / 3) % 1;
      m.position.y = G3 + 0.86 + k * 0.6;
      m.scale.setScalar(0.5 + k * 1.3);
    });
    discs.forEach((d, i) => (d.rotation.y = t * (0.8 + i * 0.2)));
  };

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
      L.set("yard", pw(v, [[0, 1], [0.8, 0.22], [1, 0.18], [2, 0.14], [3, 0.12]]));
      L.set("yardShell", pw(v, [[0, 1], [0.6, 0.1], [1, 0.06], [3, 0.05]]));
      L.set("mill", pw(v, [[0, 1], [1, 1], [1.8, 0.24], [2, 0.2], [3, 0.15]]));
      L.set("millShell", pw(v, [[0, 1], [0.7, 0.45], [1, 0.25], [1.8, 0.08], [3, 0.05]]));
      L.set("nonf", pw(v, [[0, 1], [2, 1], [2.8, 0.24], [3, 0.2]]));
      L.set("nonfShell", pw(v, [[0, 1], [1.4, 0.8], [2, 0.2], [2.8, 0.06], [3, 0.05]]));
      L.set("ore", 1);
    },
  };
}
