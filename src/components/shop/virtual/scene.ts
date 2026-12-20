/**
 * The virtual shop as a three.js (WebGL) scene: an aisle with a wooden floor
 * and runner rug, framed signs on the walls, one rack per category and a
 * counter at the end. Each rack is a rail of hangers you can flick through.
 *
 * Units are roughly centimetres. y is up, the visitor's eye is at y = 0 and
 * walks towards -z. Signs and labels are drawn into canvas textures, so the
 * only network requests are the product photos.
 *
 * Renders on demand: a frame is drawn only when something moved.
 */
import * as THREE from 'three';
import { cld } from '@/lib/image';
import { formatPrice } from '@/lib/utils';
import type { VRRack } from './types';

// ─── World ──────────────────────────────────────────────────────────────────

const SEG = 1100; // aisle length per rack
const HALF_W = 1050; // aisle half-width
const RUG_HALF = 130; // runner down the middle; racks stand clear of it
const FLOOR_Y = -400;
const CEIL_Y = 450;
const WALL_H = CEIL_Y - FLOOR_Y;
const RACK_X = 590; // racks stand off-centre, alternating sides,
const RACK_TURN = 35; // angled towards the aisle
const VIEW = 700; // camera distance from a rack when stopped at it
const END_VIEW = 1000;
const RAIL_W = 880;
const COMPACT_RAIL_W = 580; // phones: a narrower rack, so the clothes can be shown larger
const RAIL_Y = 209;
const ITEM_W = 200; // 4:5, the shape of the product photos
const ITEM_H = 250;
// A hanger, measured down from the centre of the rail it hooks over.
const HOOK_R = 10; // hook curls over the rail (rail radius 6)
const HOOK_Z = HOOK_R * Math.cos(Math.PI / 6); // the neck rises in front of the rail
const BAR_Y = -34; // wooden bar with clips; the garment's top edge
const GARMENT_Y = BAR_Y - ITEM_H / 2; // centre of the garment
const SWIPE_PX = 150; // finger travel per hanger
/** A gesture picks its direction after this much travel: sideways moves the rail, up/down walks. */
export const AXIS_LOCK_PX = 10;

const FG = '#1c1917';
const CREAM = '#fbf7ef';
const GOLD = '#b8924f';
const MUTED = '#6b625b';
const OXBLOOD = '#6a2631';
// A bright gallery room. Each rack stands in front of a dark display screen
// with a spotlight painted on it, so the clothes are what stands out.
const ROOM = '#e9e5dd';
const WALL_TOP = '#f8f6f2';
const WALL_LOW = '#ece8e1';
const SCREEN_LIT = '#3f584c';
const SCREEN_DARK = '#1c2923';

const TRUST: [string, string][] = [
  ['Same-day delivery', 'सोही दिन डेलिभरी'],
  ['Try at home', 'घरमै लगाएर हेर्नुहोस्'],
  ['Easy exchange', 'सजिलो साटफेर'],
  ['Pay on delivery', 'डेलिभरीमा भुक्तानी'],
];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ─── Camera path ────────────────────────────────────────────────────────────

export interface Station {
  key: string;
  title: string;
  x: number;
  z: number;
  yaw: number; // degrees, + turns right
  rack?: number;
  /** Phones: camera distance ÷ width that must fit across the screen here. Smaller = zoomed out. */
  fit: number;
}

export function layoutShop(racks: VRRack[]) {
  const placed = racks.map((rack, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const phi = -side * RACK_TURN; // rack turned to face back down the aisle
    return { rack, x: side * RACK_X, z: -(i + 1) * SEG, phi };
  });
  const backZ = -racks.length * SEG - 1500;
  const frontZ = 1600;
  const stations: Station[] = [
    { key: 'entry', title: 'Welcome', x: 0, z: 900, yaw: 0, fit: 1.15 },
    ...placed.map((p, i) => ({
      key: p.rack.key,
      title: p.rack.title,
      x: p.x + Math.sin(rad(p.phi)) * VIEW,
      z: p.z + Math.cos(rad(p.phi)) * VIEW,
      yaw: -p.phi,
      rack: i,
      fit: VIEW / 640, // phones: ~6.4 m, the (narrower) rack and its clothes fill the screen
    })),
    // the shop sign and the counter (~10.5 m); the mirrors sit just outside on a phone
    { key: 'counter', title: 'Counter', x: 0, z: backZ + END_VIEW, yaw: 0, fit: END_VIEW / 1050 },
  ];
  return { placed, stations, backZ, frontZ };
}

/** Camera pose at scroll position s (0 … stations-1). Lingers at each stop. */
function poseAt(st: Station[], s: number) {
  const i = clamp(Math.floor(s), 0, st.length - 2);
  const g = clamp((clamp(s - i, 0, 1) - 0.12) / 0.76, 0, 1);
  const e = g * g * (3 - 2 * g);
  const a = st[i];
  const b = st[i + 1];
  return {
    x: a.x + (b.x - a.x) * e,
    z: a.z + (b.z - a.z) * e,
    yaw: a.yaw + (b.yaw - a.yaw) * e,
    fit: a.fit + (b.fit - a.fit) * e,
  };
}

/**
 * Where hanger j sits when the rail is at offset o (d = j - o). Every hook
 * stays on the rail: the front piece faces you, the rest turn on their hooks
 * and bunch up towards the ends, like clothes pushed along a real rail.
 */
function hangerPose(d: number, compact: boolean) {
  const ad = Math.abs(d);
  const sgn = Math.sign(d);
  const near = Math.min(ad, 1);
  const far = Math.min(Math.max(ad - 1, 0), 3);
  // Phones: a shorter rail with the pieces a little closer together.
  const x = sgn * (near * (compact ? 160 : 190) + Math.max(ad - 1, 0) * (compact ? 46 : 58));
  return {
    x,
    rotY: rad(-sgn * near * 64),
    // Focus: the middle piece is full brightness and a little larger; each
    // step to the side is dimmer and smaller. Changes smoothly mid-swipe.
    scale: (compact ? 1.16 : 1.1) - 0.18 * near - 0.04 * far,
    light: 1 - 0.5 * near - 0.09 * far,
    visible: Math.abs(x) < (compact ? COMPACT_RAIL_W : RAIL_W) / 2 - 30,
  };
}

// ─── Public handle ──────────────────────────────────────────────────────────

export interface ShopScene {
  /** Move the camera to scroll position s. */
  walkTo(s: number): void;
  /** Animate rail r so hanger j is at the front. */
  glide(r: number, j: number): void;
  /** Step the rail at the current stop left or right. */
  step(r: number, dir: number): void;
  dispose(): void;
}

interface Options {
  racks: VRRack[];
  shopName: string;
  hours: string;
  serif: string; // CSS font-family list for headings
  reduced: boolean;
  /** Hanger each rail starts at (restored when coming back). */
  initialFocus?: number[];
  /** Rack the visitor is stopped at, or null while walking. */
  stoppedRack: () => number | null;
  onFocus: (r: number, j: number) => void;
  onOpen: (r: number, j: number) => void;
  onSwipe: () => void;
  onReady: () => void;
  onLost: () => void;
}

/** Throws if the device has no WebGL. */
export function createShopScene(host: HTMLElement, o: Options): ShopScene {
  const { placed, stations, backZ, frontZ } = layoutShop(o.racks);
  // Phones get a narrower rack (see hangerPose); decided once, when the scene is built.
  const compact = host.clientWidth > 0 && host.clientWidth < 640;
  const railW = compact ? COMPACT_RAIL_W : RAIL_W;
  const length = frontZ - backZ;
  const midZ = (frontZ + backZ) / 2;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ROOM);
  scene.fog = new THREE.Fog(ROOM, 3500, 9500);
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 20000);
  camera.rotation.order = 'YXZ';

  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x6b5443, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(0.4, 1, 0.7);
  scene.add(sun);

  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => {
    owned.push(x);
    return x;
  };
  let needsRender = true;
  const invalidate = () => {
    needsRender = true;
  };

  // ── Texture helpers ──
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Devanagari', sans-serif";

  function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d')!;
    draw(c);
    const t = own(new THREE.CanvasTexture(cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  }

  /** Draw centred text, shrinking it until it fits maxW. */
  function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, family: string, opts: { weight?: number; color?: string; maxW?: number; spacing?: string } = {}) {
    let px = size;
    const set = () => {
      c.font = `${opts.weight ?? 400} ${px}px ${family}`;
    };
    if ('letterSpacing' in c) c.letterSpacing = opts.spacing ?? '0px';
    set();
    while (opts.maxW && c.measureText(s).width > opts.maxW && px > 8) {
      px -= 1;
      set();
    }
    c.fillStyle = opts.color ?? FG;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  }

  const basic = (params: THREE.MeshBasicMaterialParameters) => own(new THREE.MeshBasicMaterial(params));
  const planeGeo = (w: number, h: number) => own(new THREE.PlaneGeometry(w, h));
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  };

  // ── Floor: planks with a runner rug down the middle ──
  const floorTex = canvasTexture(
    1024,
    592,
    (c) => {
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const plank = (92 / (HALF_W * 2)) * 1024;
      const tones = ['#a9845d', '#a17c56', '#b08b63', '#9d7851', '#a6815a'];
      for (let x = 0, i = 0; x < 1024; x += plank, i++) {
        c.fillStyle = tones[Math.floor(rnd() * tones.length)];
        c.fillRect(x, 0, plank, 592);
        c.fillStyle = '#86633f';
        c.fillRect(x, 0, 2, 592);
        const joint = rnd() * 592;
        c.fillRect(x, joint, plank, 2);
      }
      const l = (0.5 - RUG_HALF / (2 * HALF_W)) * 1024;
      const r = (0.5 + RUG_HALF / (2 * HALF_W)) * 1024;
      c.fillStyle = OXBLOOD;
      c.fillRect(l, 0, r - l, 592);
      c.fillStyle = '#7a2e39';
      c.fillRect(l, 0, 6, 592);
      c.fillRect(r - 6, 0, 6, 592);
      c.fillStyle = GOLD;
      c.fillRect(l + 11, 0, 2, 592);
      c.fillRect(r - 13, 0, 2, 592);
    },
    [1, length / SEG]
  );
  const floor = mesh(planeGeo(HALF_W * 2, length), basic({ map: floorTex }), 0, FLOOR_Y, midZ);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Soft warm light, added on top of whatever is behind it.
  const glowTex = canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,226,170,1)');
    g.addColorStop(0.45, 'rgba(255,214,150,.45)');
    g.addColorStop(1, 'rgba(255,214,150,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const glow = (opacity: number) =>
    basic({ map: glowTex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

  // ── Ceiling with glowing round lamps ──
  const ceiling = mesh(planeGeo(HALF_W * 2, length), basic({ color: '#f1eee8' }), 0, CEIL_Y, midZ);
  ceiling.rotation.x = Math.PI / 2;
  scene.add(ceiling);
  const lampGeo = own(new THREE.CircleGeometry(48, 32));
  const lampMat = basic({ color: '#fffdf6' });
  const haloGeo = planeGeo(420, 420);
  const haloMat = glow(0.22);
  for (let z = frontZ - SEG / 2; z > backZ; z -= SEG / 2) {
    const lamp = mesh(lampGeo, lampMat, 0, CEIL_Y - 1, z);
    lamp.rotation.x = Math.PI / 2;
    scene.add(lamp);
    const halo = mesh(haloGeo, haloMat, 0, CEIL_Y - 2, z);
    halo.rotation.x = Math.PI / 2;
    scene.add(halo);
  }

  // ── Side walls: plaster, skirting and a framed sign every segment ──
  const drawWall = (c: CanvasRenderingContext2D, w: number, h: number) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, WALL_TOP);
    g.addColorStop(1, WALL_LOW);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // wall-washer light from above
    const wash = c.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 0.75);
    wash.addColorStop(0, 'rgba(255,236,205,.45)');
    wash.addColorStop(1, 'rgba(255,236,205,0)');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(184,146,79,.7)';
    c.fillRect(0, h * 0.86, w, h * 0.008);
    c.fillStyle = '#ddd6ca';
    c.fillRect(0, h * 0.868, w, h * 0.132);
  };
  const wallTex = canvasTexture(512, 396, (c) => drawWall(c, 512, 396), [length / SEG, 1]);
  const wallMat = basic({ map: wallTex });
  const frameTex = TRUST.map(([en, ne]) =>
    canvasTexture(800, 520, (c) => {
      c.fillStyle = GOLD;
      c.fillRect(0, 0, 800, 520);
      c.fillStyle = CREAM;
      c.fillRect(18, 18, 764, 484);
      text(c, en, 400, 220, 96, o.serif, { weight: 500, maxW: 700 });
      text(c, ne, 400, 330, 46, sans, { color: MUTED, maxW: 700 });
    })
  );
  const frameMats = frameTex.map((map) => basic({ map }));
  const frameGeo = planeGeo(400, 260);
  for (const side of [-1, 1]) {
    const wall = mesh(planeGeo(length, WALL_H), wallMat, side * HALF_W, (CEIL_Y + FLOOR_Y) / 2, midZ);
    wall.rotation.y = -side * (Math.PI / 2);
    scene.add(wall);
    let k = 0;
    for (let z = frontZ - SEG / 2; z > backZ + 300; z -= SEG, k++) {
      const f = mesh(frameGeo, frameMats[(k * 2 + (side > 0 ? 1 : 0)) % TRUST.length], side * (HALF_W - 2), 70, z);
      f.rotation.y = -side * (Math.PI / 2);
      scene.add(f);
    }
  }

  // ── Back wall: the counter ──
  const BW = HALF_W * 2 + 4;
  const BC = BW / 2;
  const backTex = canvasTexture(BW, 850, (c) => {
    drawWall(c, BW, 850);
    text(c, o.shopName.toUpperCase(), BC, 120, 96, o.serif, { weight: 600, spacing: '17px', maxW: 1300 });
    text(c, 'Thank you for visiting · धन्यवाद', BC, 215, 32, `${o.serif}, ${sans}`, { color: MUTED, maxW: 1300 });
    // counter, in the same dark green as the display screens
    c.fillStyle = SCREEN_DARK;
    c.fillRect(BC - 350, 290, 700, 300);
    c.strokeStyle = GOLD;
    c.lineWidth = 4;
    c.strokeRect(BC - 340, 300, 680, 280);
    text(c, 'PAY AT YOUR DOOR', BC, 345, 18, sans, { color: 'rgba(249,246,241,.6)', spacing: '4px' });
    text(c, 'Cash · eSewa · Khalti', BC, 410, 54, o.serif, { weight: 500, color: CREAM, maxW: 640 });
    text(c, `Same-day delivery in Gaighat · ${o.hours}`, BC, 470, 22, sans, { color: 'rgba(249,246,241,.7)', maxW: 640 });
    c.fillStyle = '#1DA851';
    c.fillRect(BC - 140, 510, 280, 54);
    text(c, 'Ask the shop on WhatsApp', BC, 538, 20, sans, { weight: 500, color: '#fff', maxW: 260 });
    // mirrors either side
    for (const [cx, label] of [[240, 'Try at home'], [BW - 240, 'Easy exchange']] as const) {
      c.save();
      c.beginPath();
      c.moveTo(cx - 100, 510);
      c.lineTo(cx - 100, 280);
      c.arc(cx, 280, 100, Math.PI, 0);
      c.lineTo(cx + 100, 510);
      c.closePath();
      const g = c.createLinearGradient(cx - 100, 180, cx + 100, 510);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#dde2e5');
      g.addColorStop(1, '#aeb7be');
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 14;
      c.strokeStyle = GOLD;
      c.stroke();
      c.restore();
      text(c, label, cx, 560, 34, o.serif, { weight: 500, maxW: 260 });
    }
  });
  scene.add(mesh(planeGeo(HALF_W * 2 + 4, WALL_H), basic({ map: backTex }), 0, (CEIL_Y + FLOOR_Y) / 2, backZ));

  // ── Hanging sign over the entrance ──
  const signTex = canvasTexture(880, 280, (c) => {
    c.fillStyle = FG;
    c.fillRect(0, 0, 880, 280);
    text(c, o.shopName.toUpperCase(), 440, 115, 92, o.serif, { weight: 600, color: CREAM, spacing: '16px', maxW: 800 });
    text(c, 'Namaste · स्वागत छ', 440, 205, 34, `${o.serif}, ${sans}`, { color: 'rgba(249,246,241,.7)', maxW: 800 });
  });
  scene.add(mesh(planeGeo(440, 140), basic({ map: signTex }), 0, 270, 250));
  const chainGeo = own(new THREE.BoxGeometry(3, 110, 3));
  const chainMat = basic({ color: '#5b4a3a' });
  for (const x of [-180, 180]) scene.add(mesh(chainGeo, chainMat, x, 395, 250));

  // ── Racks ──
  const brass = own(new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: 0.35, roughness: 0.45 }));
  const railGeo = own(new THREE.CylinderGeometry(6, 6, railW, 16));
  const postH = RAIL_Y - FLOOR_Y;
  const postGeo = own(new THREE.CylinderGeometry(6, 6, postH, 12));
  const footGeo = own(new THREE.BoxGeometry(120, 10, 40));
  const footMat = own(new THREE.MeshStandardMaterial({ color: '#6f5430', roughness: 0.6 }));
  // Hanger: brass hook over the rail, short neck, wooden bar with two clips
  // holding the top of the garment. Real geometry, so it reads from any angle.
  const chromeBase = own(new THREE.MeshStandardMaterial({ color: '#d4d6d8', metalness: 0.7, roughness: 0.3 })); // silver, so it shows against the brass rail
  const woodBase = own(new THREE.MeshStandardMaterial({ color: '#7b5535', roughness: 0.55 }));
  /** A per-piece copy of a material, registered so the piece can be dimmed. */
  function tintable<M extends THREE.MeshBasicMaterial | THREE.MeshStandardMaterial>(m: M, tint: Tint[]): M {
    const c = own(m.clone() as M);
    tint.push({ mat: c, base: c.color.clone() });
    return c;
  }
  const hookGeo = own(new THREE.TorusGeometry(HOOK_R, 1.7, 8, 28, rad(225)));
  const neckTop = -HOOK_R * Math.sin(Math.PI / 6);
  const neckBottom = BAR_Y + 3.5;
  const neckGeo = own(new THREE.CylinderGeometry(1.7, 1.7, neckTop - neckBottom, 8));
  const barGeo = own(new THREE.BoxGeometry(ITEM_W + 14, 7, 5));
  const clipGeo = own(new THREE.BoxGeometry(12, 16, 7));
  // Everything on one hanger can be dimmed together (see Tint).
  const addHanger = (g: THREE.Group, tint: Tint[]) => {
    const chrome = tintable(chromeBase, tint);
    const wood = tintable(woodBase, tint);
    const hook = new THREE.Mesh(hookGeo, chrome);
    // Arc starts low at the front of the rail and curls over the top to the back.
    hook.rotation.set(0, -Math.PI / 2, -Math.PI / 6);
    g.add(hook);
    g.add(mesh(neckGeo, chrome, 0, (neckTop + neckBottom) / 2, HOOK_Z));
    g.add(mesh(barGeo, wood, 0, BAR_Y, HOOK_Z));
    for (const sx of [-1, 1]) g.add(mesh(clipGeo, chrome, sx * (ITEM_W / 2 - 26), BAR_Y - 4, HOOK_Z));
  };
  const itemGeo = planeGeo(ITEM_W, ITEM_H);
  // Soft drop shadow so each piece lifts off the screen behind it. Drawn with
  // shadowBlur (works in every browser, unlike canvas filters).
  const SH_PAD = 40;
  const shadowTex = canvasTexture(256, 316, (c) => {
    const pad = (SH_PAD / (ITEM_W + SH_PAD * 2)) * 256;
    c.shadowColor = '#000';
    c.shadowBlur = 22;
    c.shadowOffsetX = 1000;
    c.fillRect(pad - 1000, pad, 256 - pad * 2, 316 - pad * 2);
  });
  const shadowGeo = planeGeo(ITEM_W + SH_PAD * 2, ITEM_H + SH_PAD * 2);
  const shadowMat = basic({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false });
  const tagGeo = planeGeo(110, 40);
  const soldTex = canvasTexture(200, 56, (c) => {
    c.fillStyle = 'rgba(251,247,239,.95)';
    c.fillRect(0, 0, 200, 56);
    text(c, 'SOLD OUT', 100, 29, 22, sans, { weight: 500, spacing: '3px' });
  });
  const soldMat = basic({ map: soldTex });
  // A small corner tag, so it doesn't cover the clothes.
  const newTex = canvasTexture(208, 80, (c) => {
    c.fillStyle = OXBLOOD;
    c.fillRect(0, 0, 208, 80);
    text(c, 'NEW', 104, 42, 40, sans, { weight: 600, color: CREAM, spacing: '4px' });
  });
  const newGeo = planeGeo(52, 20);
  const newMat = basic({ map: newTex });
  const soldGeo = planeGeo(100, 28);
  const signGeo = planeGeo(500, 105);

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  interface Tint {
    mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
    base: THREE.Color; // colour at full brightness
  }
  interface Rail {
    groups: THREE.Group[];
    offset: number;
    last: number; // offset at the previous layout, to push the swing
    anim: number;
    swing: number; // radians the hangers lean
    swingV: number;
  }
  const rails: Rail[] = [];

  // Each rack stands in front of a dark display screen with a spotlight
  // painted where the clothes hang, plus a pool of light on the floor and a
  // lamp overhead.
  const poolGeo = planeGeo(railW + 320, 760);
  const poolMat = glow(0.18);
  const SCREEN_W = railW + 80;
  const SCREEN_TOP = 380;
  const SCREEN_H = SCREEN_TOP - FLOOR_Y;
  const screenTex = canvasTexture(512, Math.round((512 * SCREEN_H) / SCREEN_W), (c) => {
    const w = c.canvas.width;
    const h = c.canvas.height;
    const cy = ((SCREEN_TOP - (RAIL_Y + GARMENT_Y)) / SCREEN_H) * h;
    c.fillStyle = SCREEN_DARK;
    c.fillRect(0, 0, w, h);
    const spot = c.createRadialGradient(w / 2, cy, 0, w / 2, cy, w * 0.55);
    spot.addColorStop(0, SCREEN_LIT);
    spot.addColorStop(1, SCREEN_DARK);
    c.fillStyle = spot;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = GOLD;
    c.lineWidth = 3;
    c.strokeRect(6, 6, w - 12, h - 12);
  });
  const screenGeo = planeGeo(SCREEN_W, SCREEN_H);
  const screenMat = basic({ map: screenTex, side: THREE.DoubleSide });
  const garments: THREE.Mesh[] = [];

  placed.forEach((p, r) => {
    const rack = new THREE.Group();
    rack.position.set(p.x, 0, p.z);
    rack.rotation.y = rad(p.phi);
    scene.add(rack);

    const pool = mesh(poolGeo, poolMat, 0, FLOOR_Y + 1, 80);
    pool.rotation.x = -Math.PI / 2;
    rack.add(pool);
    rack.add(mesh(screenGeo, screenMat, 0, FLOOR_Y + SCREEN_H / 2, -70));
    const lamp = mesh(lampGeo, lampMat, 0, CEIL_Y - 1, 60);
    lamp.rotation.x = Math.PI / 2;
    rack.add(lamp);
    const halo = mesh(haloGeo, haloMat, 0, CEIL_Y - 2, 60);
    halo.rotation.x = Math.PI / 2;
    rack.add(halo);

    const signMap = canvasTexture(1000, 210, (c) => {
      c.fillStyle = CREAM;
      c.fillRect(0, 0, 1000, 210);
      c.strokeStyle = 'rgba(184,146,79,.6)';
      c.lineWidth = 4;
      c.strokeRect(2, 2, 996, 206);
      text(c, p.rack.title, 500, p.rack.titleNe ? 82 : 105, 88, o.serif, { weight: 500, maxW: 920 });
      if (p.rack.titleNe) text(c, p.rack.titleNe, 500, 160, 36, sans, { color: MUTED, maxW: 920 });
    });
    rack.add(mesh(signGeo, basic({ map: signMap }), 0, 307, 0));

    const rail = mesh(railGeo, brass, 0, RAIL_Y, 0);
    rail.rotation.z = Math.PI / 2;
    rack.add(rail);
    for (const s of [-1, 1]) {
      rack.add(mesh(postGeo, brass, (s * railW) / 2, FLOOR_Y + postH / 2, 0));
      rack.add(mesh(footGeo, footMat, (s * railW) / 2, FLOOR_Y + 5, 0));
    }

    const groups = p.rack.items.map((it, j) => {
      // The group's origin is the centre of the rail where the hook sits, so
      // rotating it swings the piece on its hook.
      const g = new THREE.Group();
      const tint: Tint[] = [];
      g.userData = { tint, light: 1 };
      addHanger(g, tint);
      g.add(mesh(shadowGeo, shadowMat, 10, GARMENT_Y - 14, HOOK_Z - 4));

      const mat = basic({ color: '#e8e0d4' });
      const garmentTint = { mat, base: mat.color.clone() };
      tint.push(garmentTint);
      const garment = mesh(itemGeo, mat, 0, GARMENT_Y, HOOK_Z);
      garment.userData = { r, j };
      garments.push(garment);
      g.add(garment);
      if (it.image) {
        loader.load(cld(it.image, 480), (tex) => {
          own(tex);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = aniso;
          // Cover-crop to the hanger's 3:4 shape.
          const img = tex.image as { width: number; height: number };
          const want = ITEM_W / ITEM_H;
          const have = img.width / img.height;
          if (have > want) {
            tex.repeat.set(want / have, 1);
            tex.offset.set((1 - want / have) / 2, 0);
          } else {
            tex.repeat.set(1, have / want);
            tex.offset.set(0, (1 - have / want) / 2);
          }
          mat.map = tex;
          garmentTint.base.set(it.soldOut ? '#a3a3a3' : '#ffffff');
          mat.color.copy(garmentTint.base).multiplyScalar(g.userData.light as number);
          mat.needsUpdate = true;
          invalidate();
        });
      }
      if (it.soldOut) g.add(mesh(soldGeo, tintable(soldMat, tint), -45, BAR_Y - 40, HOOK_Z + 1));
      else if (it.isNew) g.add(mesh(newGeo, tintable(newMat, tint), -ITEM_W / 2 + 32, BAR_Y - 26, HOOK_Z + 1));

      const sale = it.compareAtPrice != null && it.compareAtPrice > it.price;
      const tagMap = canvasTexture(330, 120, (c) => {
        c.fillStyle = '#fbf8f2';
        c.fillRect(0, 0, 330, 120);
        c.strokeStyle = 'rgba(28,25,23,.18)';
        c.lineWidth = 3;
        c.strokeRect(1.5, 1.5, 327, 117);
        if (!sale) return text(c, formatPrice(it.price), 165, 62, 54, sans, { weight: 500, maxW: 300 });
        text(c, formatPrice(it.price), 165, 46, 48, sans, { weight: 600, color: OXBLOOD, maxW: 300 });
        const was = formatPrice(it.compareAtPrice!);
        text(c, was, 165, 92, 28, sans, { color: MUTED, maxW: 300 });
        const w = c.measureText(was).width;
        c.fillStyle = MUTED;
        c.fillRect(165 - w / 2, 91, w, 2);
      });
      // Price tag clipped to the bottom corner, so nothing dangles towards the floor.
      const tag = mesh(tagGeo, tintable(basic({ map: tagMap }), tint), ITEM_W / 2 - 48, GARMENT_Y - ITEM_H / 2 + 4, HOOK_Z + 2);
      tag.rotation.z = rad(-4);
      g.add(tag);

      rack.add(g);
      return g;
    });
    const start = clamp(Math.round(o.initialFocus?.[r] ?? 0), 0, Math.max(groups.length - 1, 0));
    rails.push({ groups, offset: start, last: start, anim: 0, swing: 0, swingV: 0 });
    layoutRail(r);
  });

  function layoutRail(r: number) {
    const rail = rails[r];
    // Moving the rail pushes the hangers, which then swing back to rest.
    if (!o.reduced) rail.swingV += (rail.offset - rail.last) * 0.9;
    rail.last = rail.offset;
    rail.groups.forEach((g, j) => {
      const h = hangerPose(j - rail.offset, compact);
      g.position.set(h.x, RAIL_Y, 0);
      g.rotation.y = h.rotY;
      g.scale.setScalar(h.scale);
      g.visible = h.visible;
      if (g.userData.light !== h.light) {
        g.userData.light = h.light;
        for (const t of g.userData.tint as Tint[]) t.mat.color.copy(t.base).multiplyScalar(h.light);
      }
    });
    applySwing(rail);
    invalidate();
  }

  function applySwing(rail: Rail) {
    rail.groups.forEach((g, j) => {
      // Each hanger a little different, so the rail doesn't move as one block.
      if (g.visible) g.rotation.z = rail.swing * (1 + 0.18 * Math.sin(j * 2.3));
    });
  }

  /** Damped pendulum, about one swing a second. Returns true while moving. */
  function stepSwing(rail: Rail, dt: number) {
    if (Math.abs(rail.swing) < 1e-4 && Math.abs(rail.swingV) < 1e-4) {
      if (rail.swing !== 0) {
        rail.swing = rail.swingV = 0;
        applySwing(rail);
        return true;
      }
      return false;
    }
    const w = 5.7;
    rail.swingV += (-w * w * rail.swing - 2 * 0.22 * w * rail.swingV) * dt;
    rail.swing = clamp(rail.swing + rail.swingV * dt, -0.2, 0.2);
    applySwing(rail);
    return true;
  }

  function glide(r: number, target: number) {
    const rail = rails[r];
    if (!rail) return;
    const n = rail.groups.length;
    const to = clamp(target, 0, Math.max(n - 1, 0));
    cancelAnimationFrame(rail.anim);
    const from = rail.offset;
    const t0 = performance.now();
    const dur = o.reduced ? 0 : 420;
    const tick = (now: number) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      rail.offset = from + (to - from) * (1 - (1 - k) ** 3);
      layoutRail(r);
      if (k < 1) rail.anim = requestAnimationFrame(tick);
    };
    rail.anim = requestAnimationFrame(tick);
    o.onFocus(r, to);
  }

  // ── Camera ──
  let pose = poseAt(stations, 0);
  let size = { w: 0, h: 0 };
  // Zoom: a laptop keeps one comfortable view; narrower screens zoom out per
  // stop (pose.fit) so the racks and the whole counter wall still fit.
  const updateLens = () => {
    const { w, h } = size;
    if (!w || !h) return;
    const p = Math.min(VIEW * clamp(w / 560, 0.55, 1), w * pose.fit);
    const fov = (2 * Math.atan(h / 2 / p) * 180) / Math.PI;
    if (Math.abs(fov - camera.fov) < 0.01 && camera.aspect === w / h) return;
    camera.fov = fov;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const applyCamera = () => {
    camera.position.set(pose.x, 0, pose.z);
    camera.rotation.set(0, -rad(pose.yaw), 0);
    updateLens();
    invalidate();
  };
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    size = { w, h };
    updateLens();
    invalidate();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  applyCamera();

  // ── Input: swipe the rail, tap a garment ──
  const raycaster = new THREE.Raycaster();
  const hitGarment = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(garments, false).find((h) => h.object.parent?.visible);
    return hit ? (hit.object.userData as { r: number; j: number }) : null;
  };

  let drag: {
    id: number;
    r: number;
    x: number;
    y: number;
    o0: number;
    t: number;
    v: number;
    moved: number;
    locked: boolean; // sideways movement confirmed: the rail follows the finger
  } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const r = o.stoppedRack() ?? hitGarment(e)?.r ?? null;
    if (r == null || !rails[r]) return;
    cancelAnimationFrame(rails[r].anim);
    drag = { id: e.pointerId, r, x: e.clientX, y: e.clientY, o0: rails[r].offset, t: performance.now(), v: 0, moved: 0, locked: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const rail = rails[drag.r];
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dx), Math.abs(dy));
    if (!drag.locked) {
      if (drag.moved < AXIS_LOCK_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        // An up/down swipe: that walks (virtual-shop.tsx), so let go of the rail.
        drag = null;
        return;
      }
      drag.locked = true;
    }
    const next = clamp(drag.o0 - dx / SWIPE_PX, -0.4, rail.groups.length - 0.6);
    const now = performance.now();
    drag.v = (next - rail.offset) / Math.max(1, now - drag.t);
    drag.t = now;
    rail.offset = next;
    layoutRail(drag.r);
    o.onSwipe();
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const rail = rails[d.r];
    if (e.type === 'pointerup' && d.moved < AXIS_LOCK_PX) {
      const hit = hitGarment(e);
      if (hit && hit.r === d.r) {
        if (hit.j === Math.round(rail.offset)) {
          // On a phone the tap's own click arrives after this, on whatever is
          // now under the finger: the sheet's backdrop, which would close it
          // again. Swallow that one click.
          const swallow = (ev: MouseEvent) => {
            ev.preventDefault();
            ev.stopPropagation();
          };
          window.addEventListener('click', swallow, { capture: true, once: true });
          window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 600);
          o.onOpen(hit.r, hit.j);
        } else glide(hit.r, hit.j);
        return;
      }
    }
    glide(d.r, Math.round(rail.offset + d.v * 180));
  };
  let wheelTimer = 0;
  const onWheel = (e: WheelEvent) => {
    const r = o.stoppedRack();
    if (r == null || !rails[r] || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const rail = rails[r];
    cancelAnimationFrame(rail.anim);
    rail.offset = clamp(rail.offset + e.deltaX / 220, -0.4, rail.groups.length - 0.6);
    layoutRail(r);
    o.onSwipe();
    clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => glide(r, Math.round(rail.offset)), 140);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  // ── Graphics reset (phones under memory pressure) ──
  const onLost = (e: Event) => {
    e.preventDefault();
    o.onLost();
  };
  const onRestored = () => invalidate();
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  // ── Render only when something changed ──
  let first = true;
  let prevT = 0;
  renderer.setAnimationLoop((t: number) => {
    const dt = Math.min((t - prevT) / 1000, 1 / 30);
    prevT = t;
    for (const rail of rails) if (dt > 0 && stepSwing(rail, dt)) invalidate();
    if (!needsRender) return;
    needsRender = false;
    renderer.render(scene, camera);
    if (first) {
      first = false;
      o.onReady();
    }
  });

  return {
    walkTo(s) {
      pose = poseAt(stations, s);
      applyCamera();
    },
    glide,
    step(r, dir) {
      if (rails[r]) glide(r, Math.round(rails[r].offset) + dir);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      clearTimeout(wheelTimer);
      rails.forEach((r) => cancelAnimationFrame(r.anim));
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      owned.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
