import * as THREE from 'three';

/**
 * Procedural plaster-wall textures: a sculpted botanical relief (flowers, petals, leaves, vines)
 * drawn into a height field, then turned into a normal map, plus a fine plaster-grain albedo.
 * Nothing is loaded from disk, so the effect has no asset weight. The centre of the wall is kept
 * flat so a headline can sit there.
 */
export type WallTextures = {
  aspect: number;
  albedo: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  height: THREE.CanvasTexture;
  dispose: () => void;
};

const W = 1536;
const H = 864;
const RELIEF_DEPTH_PX = 15; // how steep the sculpting reads in the normal map
const PLASTER = [0xf3, 0xe3, 0xd6] as const;
const PEACH = [0xff, 0xd6, 0xb8] as const;
const ROSE = [0xe8, 0xa5, 0xa0] as const;

const makeRng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { c, ctx };
};

type Ctx = CanvasRenderingContext2D;

function petal(ctx: Ctx, x: number, y: number, len: number, wid: number, angle: number, lift: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.25, -wid * 0.95, len * 0.8, -wid * 0.8, len, 0);
  ctx.bezierCurveTo(len * 0.8, wid * 0.8, len * 0.25, wid * 0.95, 0, 0);
  ctx.closePath();
  ctx.save();
  ctx.scale(1, wid / (len * 0.5));
  const g = ctx.createRadialGradient(len * 0.5, 0, 0, len * 0.5, 0, len * 0.55);
  g.addColorStop(0, `rgba(255,255,255,${lift})`);
  g.addColorStop(0.65, `rgba(255,255,255,${lift * 0.55})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.restore();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function flower(ctx: Ctx, rnd: () => number, x: number, y: number, r: number) {
  const n = 5 + Math.floor(rnd() * 3);
  const rot = rnd() * Math.PI * 2;
  for (let ring = 0; ring < 2; ring++) {
    const k = ring === 0 ? 1 : 0.68;
    const lift = ring === 0 ? 0.62 : 0.95;
    for (let i = 0; i < n; i++) {
      const a = rot + (i + ring * 0.5) * ((Math.PI * 2) / n);
      petal(ctx, x, y, r * k, r * 0.5 * k, a, lift);
    }
  }
  // domed centre with a ring of stamens
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0.35)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sx = x + Math.cos(a) * r * 0.3;
    const sy = y + Math.sin(a) * r * 0.3;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.05);
    sg.addColorStop(0, 'rgba(255,255,255,0.95)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
}

function leaf(ctx: Ctx, x: number, y: number, len: number, angle: number) {
  const wid = len * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.3, -wid * 1.3, len * 0.8, -wid * 0.9, len, 0);
  ctx.bezierCurveTo(len * 0.8, wid * 0.9, len * 0.3, wid * 1.3, 0, 0);
  ctx.closePath();
  ctx.save();
  ctx.scale(1, wid / (len * 0.5));
  const g = ctx.createRadialGradient(len * 0.45, 0, 0, len * 0.45, 0, len * 0.55);
  g.addColorStop(0, 'rgba(255,255,255,0.78)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.restore();
  ctx.fillStyle = g;
  ctx.fill();
  // carved midrib and veins (drawn normally so they cut into the leaf)
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.lineWidth = Math.max(1.5, len * 0.022);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(len * 0.04, 0);
  ctx.lineTo(len * 0.92, 0);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, len * 0.012);
  for (let i = 1; i <= 4; i++) {
    const vx = len * (0.14 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + len * 0.12, -wid * 0.55);
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + len * 0.12, wid * 0.55);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighten';
  ctx.restore();
}

function vine(ctx: Ctx, rnd: () => number, x0: number, y0: number, x1: number, y1: number) {
  const bend = (rnd() - 0.5) * 360;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(x0 + bend, y0 + (y1 - y0) * 0.3, x1 - bend, y0 + (y1 - y0) * 0.7, x1, y1);
  ctx.stroke();
}

function boxBlur(src: Float32Array, w: number, h: number, radius: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const size = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -radius; x <= radius; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / size;
      acc += src[y * w + Math.min(w - 1, x + radius + 1)] - src[y * w + Math.max(0, x - radius)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -radius; y <= radius; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / size;
      acc += tmp[Math.min(h - 1, y + radius + 1) * w + x] - tmp[Math.max(0, y - radius) * w + x];
    }
  }
  return out;
}

/** Soft low-frequency undulation, like a trowelled wall: bilinear-upsampled coarse noise. */
function coarseNoise(rnd: () => number, w: number, h: number, cell: number) {
  const gw = Math.ceil(w / cell) + 2;
  const gh = Math.ceil(h / cell) + 2;
  const grid = Float32Array.from({ length: gw * gh }, () => rnd());
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = y / cell;
    const iy = Math.floor(fy);
    const ty = smoothstep(0, 1, fy - iy);
    for (let x = 0; x < w; x++) {
      const fx = x / cell;
      const ix = Math.floor(fx);
      const tx = smoothstep(0, 1, fx - ix);
      const a = grid[iy * gw + ix] * (1 - tx) + grid[iy * gw + ix + 1] * tx;
      const b = grid[(iy + 1) * gw + ix] * (1 - tx) + grid[(iy + 1) * gw + ix + 1] * tx;
      out[y * w + x] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}

export function createWallTextures(seed = 7): WallTextures {
  const rnd = makeRng(seed);

  // 1 · draw the relief into a grayscale height canvas (overlaps keep the higher value)
  const { ctx } = canvas(W, H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighten';

  const flowers: Array<[number, number, number]> = [
    [0.1, 0.2, 0.2], [0.27, 0.09, 0.12], [0.05, 0.62, 0.15], [0.19, 0.84, 0.18], [0.37, 0.95, 0.1],
    [0.9, 0.19, 0.17], [0.76, 0.07, 0.12], [0.94, 0.57, 0.16], [0.8, 0.85, 0.21], [0.62, 0.95, 0.12],
  ];
  flowers.forEach(([fx, fy]) => {
    // two leaves and a vine tail per flower, drawn first so petals sit on top
    const x = fx * W;
    const y = fy * H;
    const toCentre = Math.atan2(H / 2 - y, W / 2 - x);
    vine(ctx, rnd, x, y, x + Math.cos(toCentre + 0.5) * H * 0.35, y + Math.sin(toCentre + 0.5) * H * 0.35);
  });
  flowers.forEach(([fx, fy, fr]) => {
    const x = fx * W;
    const y = fy * H;
    const r = fr * H;
    for (let i = 0; i < 4; i++) leaf(ctx, x, y, r * (1.25 + rnd() * 0.7), rnd() * Math.PI * 2);
  });
  flowers.forEach(([fx, fy, fr]) => flower(ctx, rnd, fx * W, fy * H, fr * H));
  for (let i = 0; i < 26; i++) {
    // small buds and stray leaves between the big blooms
    const x = rnd() * W;
    const y = rnd() * H;
    if (rnd() > 0.5) flower(ctx, rnd, x, y, H * (0.03 + rnd() * 0.04));
    else leaf(ctx, x, y, H * (0.07 + rnd() * 0.07), rnd() * Math.PI * 2);
  }

  const px = ctx.getImageData(0, 0, W, H).data;
  let height = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) height[i] = px[i * 4] / 255;

  // 2 · keep the middle of the wall flat for the headline, soften, add trowel swells
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2) / (0.34 * W), (y - H / 2) / (0.26 * H));
      height[y * W + x] *= smoothstep(0.85, 1.4, d);
    }
  }
  height = boxBlur(boxBlur(height, W, H, 2), W, H, 2);
  const swell = coarseNoise(rnd, W, H, 180);
  const tooth = boxBlur(Float32Array.from({ length: W * H }, () => rnd()), W, H, 1);
  const relief = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) relief[i] = height[i] + (swell[i] - 0.5) * 0.05 + (tooth[i] - 0.5) * 0.05;

  // 3 · height to normal map (OpenGL convention: +Y up; canvas Y runs down)
  const { c: nc, ctx: nctx } = canvas(W, H);
  const nimg = nctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(W - 1, x + 1);
      const dx = ((relief[y * W + xp] - relief[y * W + xm]) / 2) * RELIEF_DEPTH_PX;
      const dy = ((relief[yp * W + x] - relief[ym * W + x]) / 2) * RELIEF_DEPTH_PX;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * W + x) * 4;
      nimg.data[o] = ((-dx / len) * 0.5 + 0.5) * 255;
      nimg.data[o + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      nimg.data[o + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      nimg.data[o + 3] = 255;
    }
  }
  nctx.putImageData(nimg, 0, 0);

  // 4 · albedo: plaster base warmed toward peach at the top and dusty rose at the foot, with grain
  const { c: ac, ctx: actx } = canvas(W, H);
  const aimg = actx.createImageData(W, H);
  const mix = (a: readonly number[], b: readonly number[], t: number, i: number) => a[i] + (b[i] - a[i]) * t;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const warm = smoothstep(0.55, 0, v) * 0.38; // peach, top
    const rose = smoothstep(0.45, 1, v) * 0.34; // rose, bottom
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const grain = 1 + (tooth[i] - 0.5) * 0.14 + (swell[i] - 0.5) * 0.05;
      const o = i * 4;
      for (let k = 0; k < 3; k++) {
        const base = mix(PLASTER, PEACH, warm, k);
        const val = base + (ROSE[k] - base) * rose;
        aimg.data[o + k] = Math.min(255, Math.max(0, val * grain));
      }
      aimg.data[o + 3] = 255;
    }
  }
  actx.putImageData(aimg, 0, 0);

  // 5 · displacement height (smooth relief only, no grain)
  const { c: dc, ctx: dctx } = canvas(W, H);
  const dimg = dctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const v = Math.min(255, Math.max(0, height[i] * 255));
    dimg.data[i * 4] = dimg.data[i * 4 + 1] = dimg.data[i * 4 + 2] = v;
    dimg.data[i * 4 + 3] = 255;
  }
  dctx.putImageData(dimg, 0, 0);

  const albedo = new THREE.CanvasTexture(ac);
  albedo.colorSpace = THREE.SRGBColorSpace;
  const normal = new THREE.CanvasTexture(nc);
  normal.colorSpace = THREE.NoColorSpace;
  const heightTex = new THREE.CanvasTexture(dc);
  heightTex.colorSpace = THREE.NoColorSpace;
  [albedo, normal, heightTex].forEach((t) => {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
  });

  return {
    aspect: W / H,
    albedo,
    normal,
    height: heightTex,
    dispose: () => [albedo, normal, heightTex].forEach((t) => t.dispose()),
  };
}

/** Crop the textures to "cover" a viewport of the given aspect ratio, so the relief never stretches. */
export function coverTextures(tex: WallTextures, viewAspect: number) {
  const rx = viewAspect > tex.aspect ? 1 : viewAspect / tex.aspect;
  const ry = viewAspect > tex.aspect ? tex.aspect / viewAspect : 1;
  [tex.albedo, tex.normal, tex.height].forEach((t) => {
    t.repeat.set(rx, ry);
    t.offset.set((1 - rx) / 2, (1 - ry) / 2);
  });
}
