import * as THREE from "three";
import { OWNER, type Project } from "./portfolio";

/**
 * Procedural artwork painter. Each project is drawn onto a <canvas> and used
 * as a texture, so the gallery works without any image files.
 * Replace paintArtwork() with a TextureLoader call to use real images.
 */

const PX = 400; // canvas pixels per world unit
const TAU = Math.PI * 2;
const SANS = `"Helvetica Neue", Helvetica, Arial, sans-serif`;
const SERIF = `Georgia, "Times New Roman", serif`;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}

function texture(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

/** Shrinks the font until `text` fits `maxW`, then leaves it set on ctx. */
function fit(ctx: Ctx, text: string, maxW: number, size: number, weight: string | number, family: string) {
  let s = size;
  while (s > 8) {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    s -= 2;
  }
  ctx.font = `${weight} ${s}px ${family}`;
  return s;
}

type Painter = (ctx: Ctx, W: number, H: number, p: Project, r: () => number) => void;

/* ───────── poster ───────── */
const poster: Painter = (ctx, W, H, p) => {
  const [bg, a, b, c] = p.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.37;
  const R = W * 0.33;
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();

  ctx.fillStyle = bg;
  for (let i = 0; i < 7; i++) {
    const y = cy + R * 0.02 + i * R * 0.17;
    ctx.fillRect(cx - R - 4, y, R * 2 + 8, 3 + i * 4.5);
  }

  ctx.fillStyle = b;
  ctx.fillRect(0, H * 0.58, W, H * 0.42);
  ctx.fillStyle = c;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(W * (0.1 + i * 0.2), H * 0.58, W * 0.1, Math.PI, 0);
    ctx.fill();
  }

  ctx.fillStyle = bg;
  const words = p.title.toUpperCase().split(" ");
  let y = H * 0.74;
  for (const w of words) {
    const s = fit(ctx, w, W * 0.86, W * 0.2, 900, SANS);
    ctx.fillText(w, W * 0.07, y);
    y += s * 0.95;
  }
  ctx.fillStyle = c;
  ctx.font = `600 ${W * 0.03}px ${SANS}`;
  ctx.fillText(`${p.category.toUpperCase()}  ·  ${p.year}`, W * 0.07, H * 0.95);
};

/* ───────── brand grid ───────── */
const brand: Painter = (ctx, W, H, p, r) => {
  const pal = p.palette;
  const cols = 4;
  const rows = 3;
  const cw = W / cols;
  const ch = H / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const bgc = pal[(x + y) % 4];
      let fg = pal[(x + y + 1 + Math.floor(r() * 2)) % 4];
      if (fg === bgc) fg = pal[(x + y + 2) % 4];
      const X = x * cw;
      const Y = y * ch;
      ctx.fillStyle = bgc;
      ctx.fillRect(X, Y, cw, ch);
      ctx.fillStyle = fg;
      const t = Math.floor(r() * 6);
      ctx.beginPath();
      if (t === 0) ctx.arc(X + cw / 2, Y + ch / 2, Math.min(cw, ch) * 0.38, 0, TAU);
      else if (t === 1) ctx.arc(X + cw / 2, Y + ch, cw * 0.45, Math.PI, 0);
      else if (t === 2) {
        ctx.moveTo(X, Y);
        ctx.arc(X, Y, cw * 0.9, 0, Math.PI / 2);
      } else if (t === 3) {
        ctx.moveTo(X + cw / 2, Y + ch * 0.1);
        ctx.lineTo(X + cw * 0.9, Y + ch / 2);
        ctx.lineTo(X + cw / 2, Y + ch * 0.9);
        ctx.lineTo(X + cw * 0.1, Y + ch / 2);
        ctx.closePath();
      } else if (t === 4) {
        ctx.moveTo(X + cw * 0.1, Y + ch * 0.9);
        ctx.lineTo(X + cw * 0.5, Y + ch * 0.1);
        ctx.lineTo(X + cw * 0.9, Y + ch * 0.9);
        ctx.closePath();
      } else {
        for (let k = 0; k < 5; k++) ctx.rect(X, Y + (k * ch) / 5, cw, ch / 10);
      }
      ctx.fill();
    }
  }
  // wordmark plate
  const pw = W * 0.46;
  const ph = H * 0.2;
  ctx.fillStyle = pal[2];
  ctx.fillRect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph);
  ctx.fillStyle = pal[0];
  fit(ctx, "kiln&co.", pw * 0.8, ph * 0.7, 800, SERIF);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("kiln&co.", W / 2, H / 2 + 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
};

/* ───────── album ───────── */
const album: Painter = (ctx, W, H, p) => {
  const [bg, a, b, c] = p.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, W * 0.7);
  g.addColorStop(0, c);
  g.addColorStop(1, bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const cols = [a, b, c, bg];
  const steps = 14;
  for (let i = steps; i >= 1; i--) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.46, (W * 0.46 * i) / steps, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.46, W * 0.025, 0, TAU);
  ctx.fill();

  ctx.fillStyle = a;
  ctx.textAlign = "center";
  fit(ctx, p.title.toUpperCase(), W * 0.8, W * 0.075, 800, SANS);
  ctx.fillText(p.title.toUpperCase(), W / 2, H * 0.94);
  ctx.textAlign = "left";
};

/* ───────── packaging ───────── */
const packaging: Painter = (ctx, W, H, p) => {
  const [bg, a, b, c] = p.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 6);
  const sw = W * 0.12;
  for (let i = -14; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * sw - sw / 2, -H, sw, H * 2);
  }
  ctx.restore();

  const lw = W * 0.74;
  const lh = H * 0.46;
  const lx = (W - lw) / 2;
  const ly = H * 0.27;
  ctx.fillStyle = bg;
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = c;
  ctx.lineWidth = 6;
  ctx.strokeRect(lx + 14, ly + 14, lw - 28, lh - 28);

  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.arc(W / 2, ly + lh * 0.3, lw * 0.11, 0, TAU);
  ctx.fill();

  ctx.fillStyle = c;
  ctx.textAlign = "center";
  fit(ctx, "OAT & EMBER", lw * 0.78, W * 0.14, 900, SANS);
  ctx.fillText("OAT & EMBER", W / 2, ly + lh * 0.65);
  ctx.font = `italic 500 ${W * 0.05}px ${SERIF}`;
  ctx.fillText("small-batch granola", W / 2, ly + lh * 0.82);
  ctx.textAlign = "left";
};

/* ───────── editorial ───────── */
const editorial: Painter = (ctx, W, H, p, r) => {
  const [bg, ink, hot, grey] = p.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = hot;
  ctx.fillRect(W * 0.52, H * 0.05, W * 0.43, H * 0.4);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(W * 0.735, H * 0.25, W * 0.12, 0, TAU);
  ctx.fill();

  ctx.fillStyle = ink;
  ctx.font = `900 ${H * 0.42}px ${SANS}`;
  ctx.fillText("07", W * 0.035, H * 0.5);

  ctx.font = `700 ${W * 0.05}px ${SANS}`;
  ctx.fillText("FOLD QUARTERLY", W * 0.06, H * 0.58);
  ctx.fillRect(W * 0.06, H * 0.6, W * 0.88, 3);

  ctx.fillStyle = grey;
  for (let col = 0; col < 3; col++) {
    for (let i = 0; i < 11; i++) {
      const lw = (W * 0.26) * (0.55 + r() * 0.45);
      ctx.fillRect(W * 0.06 + col * W * 0.3, H * 0.65 + i * H * 0.03, lw, 5);
    }
  }
  ctx.fillStyle = ink;
  ctx.font = `600 ${W * 0.028}px ${SANS}`;
  ctx.fillText(`ISSUE 07  ·  ${p.year}`, W * 0.06, H * 0.97);
};

/* ───────── identity ───────── */
const identity: Painter = (ctx, W, H, p, r) => {
  const [bg, a, b, c] = p.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const cols = [a, b, c];
  for (let i = 0; i < 16; i++) {
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = cols[i % 3];
    const x = r() * W;
    const y = r() * H;
    const rad = W * (0.06 + r() * 0.2);
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = bg;
  ctx.fillRect(W * 0.18, H * 0.4, W * 0.64, H * 0.2);
  ctx.fillStyle = c;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fit(ctx, "meridian", W * 0.56, H * 0.14, 400, SERIF);
  ctx.fillText("meridian", W / 2, H * 0.5);
  ctx.font = `600 ${H * 0.028}px ${SANS}`;
  ctx.fillStyle = a;
  ctx.fillText("ARCHITECTURE  ·  STUDIO", W / 2, H * 0.575);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
};

const PAINTERS = { poster, brand, album, packaging, editorial, identity } as const;

export function paintArtwork(p: Project): THREE.CanvasTexture {
  const c = canvas(p.w * PX, p.h * PX);
  const ctx = c.getContext("2d")!;
  PAINTERS[p.style](ctx, c.width, c.height, p, rng(seedOf(p.id)));
  return texture(c);
}

/** Wooden gallery floor (repeating). */
export function paintFloor(): THREE.CanvasTexture {
  const c = canvas(512, 512);
  const ctx = c.getContext("2d")!;
  const r = rng(7);
  const plank = 512 / 4;
  for (let i = 0; i < 4; i++) {
    const l = 20 + r() * 6;
    ctx.fillStyle = `hsl(28, 24%, ${l}%)`;
    ctx.fillRect(i * plank, 0, plank, 512);
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`;
      ctx.fillRect(i * plank + r() * plank, 0, 1 + r() * 2, 512);
    }
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(i * plank, 0, 2, 512);
  }
  return texture(c, true);
}

/** The end wall of the gallery: the contact message. */
export function paintContact(): THREE.CanvasTexture {
  const W = 1400;
  const H = 880;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0f0e0d";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.75, H * 0.2, 0, W * 0.75, H * 0.2, W * 0.7);
  g.addColorStop(0, "rgba(255,93,59,0.35)");
  g.addColorStop(1, "rgba(255,93,59,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#f2ece0";
  ctx.font = `900 170px ${SANS}`;
  ctx.fillText("Let's make", 90, 300);
  ctx.fillStyle = "#ff5d3b";
  ctx.font = `italic 400 190px ${SERIF}`;
  ctx.fillText("something", 90, 490);
  ctx.fillStyle = "#f2ece0";
  ctx.font = `900 170px ${SANS}`;
  ctx.fillText("worth framing.", 90, 680);
  ctx.font = `500 40px ${SANS}`;
  ctx.fillStyle = "rgba(242,236,224,0.7)";
  ctx.fillText(OWNER.email, 94, 770);
  return texture(c);
}
