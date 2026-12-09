"use client";

export type LedVariant =
  | "sao-roi"
  | "sao-bang"
  | "ngan-ha"
  | "troi-sao"
  | "lua-do"
  | "lua-trang";

export type LedTone = "xanh-dem" | "do-ruou" | "vang-den";

export interface LedBackdropConfig {
  variant: LedVariant;
  tone: LedTone;
  density: number;
  speed: number;
}

export interface LedMountController {
  setPaused: (paused: boolean) => void;
  beat: () => void;
  dispose: () => void;
}

const VALID_VARIANTS: readonly LedVariant[] = [
  "sao-roi",
  "sao-bang",
  "ngan-ha",
  "troi-sao",
  "lua-do",
  "lua-trang",
];

const VALID_TONES: readonly LedTone[] = ["xanh-dem", "do-ruou", "vang-den"];

const SILK_VARIANTS = new Set<LedVariant>(["lua-do", "lua-trang"]);

export function isSilkVariant(variant: string): boolean {
  return variant === "lua-do" || variant === "lua-trang";
}

export function ledPosterUrl(cfg: Pick<LedBackdropConfig, "variant" | "tone">): string {
  return isSilkVariant(cfg.variant)
    ? `/led/posters/${cfg.variant}.jpg`
    : `/led/posters/${cfg.variant}-${cfg.tone}.jpg`;
}

export function normalizeLedConfig(
  raw: unknown,
  fallbackSlug = ""
): LedBackdropConfig | null {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  let variant = VALID_VARIANTS.find((v) => v === obj.variant);
  if (!variant && fallbackSlug) {
    variant = VALID_VARIANTS.find((v) => fallbackSlug.includes(v));
  }
  if (!variant) return null;

  const tone: LedTone = VALID_TONES.find((t) => t === obj.tone) || "xanh-dem";
  const rawDensity = Number(obj.density);
  const rawSpeed = Number(obj.speed);
  const density = Number.isFinite(rawDensity) ? Math.min(100, Math.max(0, rawDensity)) : 50;
  const speed = Number.isFinite(rawSpeed) ? Math.min(100, Math.max(0, rawSpeed)) : 40;
  return { variant, tone, density, speed };
}

function clampDpr(w: number, h: number): number {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return Math.min(dpr, 1.5, Math.sqrt(24e5 / Math.max(1, w * h)));
}

function mulberry32(seed: number): () => number {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let e = Math.imul(t ^ (t >>> 15), 1 | t);
    e = (e + Math.imul(e ^ (e >>> 7), 61 | e)) ^ e;
    return ((e ^ (e >>> 14)) >>> 0) / 0x100000000;
  };
}

interface GlProgramWrap {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  attribute: (name: string) => number;
}

function createGlHelper(gl: WebGLRenderingContext, tag: string) {
  const programs: WebGLProgram[] = [];
  const buffers: WebGLBuffer[] = [];

  return {
    createProgram(vsSrc: string, fsSrc: string): GlProgramWrap {
      const program = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vsSrc],
        [gl.FRAGMENT_SHADER, fsSrc],
      ] as const) {
        const shader = gl.createShader(type);
        if (shader) {
          gl.shaderSource(shader, src);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.warn(tag, gl.getShaderInfoLog(shader));
          }
          gl.attachShader(program, shader);
          gl.deleteShader(shader);
        }
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn(tag, gl.getProgramInfoLog(program));
      }
      programs.push(program);

      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i);
        if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
      }
      return {
        program,
        uniforms,
        attribute: (name: string) => gl.getAttribLocation(program, name),
      };
    },
    createBuffer(data?: Float32Array): WebGLBuffer {
      const buf = gl.createBuffer()!;
      buffers.push(buf);
      if (data) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      }
      return buf;
    },
    dispose() {
      for (const p of programs) gl.deleteProgram(p);
      for (const b of buffers) gl.deleteBuffer(b);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

function bindAttrib(
  gl: WebGLRenderingContext,
  loc: number,
  size: number,
  strideFloats: number,
  offsetFloats: number
) {
  if (loc < 0) return;
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 4 * strideFloats, 4 * offsetFloats);
}

function disableAttribs(gl: WebGLRenderingContext) {
  for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
}

const SAO_ROI_PALETTE: Record<LedTone, { background: string; color: string }> = {
  "xanh-dem": { background: "#03050e", color: "#dde4ff" },
  "do-ruou": { background: "#200a14", color: "#ffe6cd" },
  "vang-den": { background: "#090a0e", color: "#efd9a6" },
};

const TONE_KEY: Record<LedTone, "midnight" | "wine" | "black"> = {
  "xanh-dem": "midnight",
  "do-ruou": "wine",
  "vang-den": "black",
};

/**
 * Canvas 2D renderer for Sao Rơi (falling stars + depth starfield + light pillars).
 * Also serves as crisp 2D fallback if WebGL is unavailable for star/meteor LEDs.
 */
function mountCanvas2dStars(
  wrap: HTMLElement,
  cfg: LedBackdropConfig,
  initialPaused: boolean,
  falling: boolean
): LedMountController {
  const palette = SAO_ROI_PALETTE[cfg.tone] || SAO_ROI_PALETTE["xanh-dem"];
  wrap.style.background = palette.background;

  const canvas = document.createElement("canvas");
  canvas.className = "wt-stars wt-galaxy-canvas";
  canvas.setAttribute("aria-hidden", "true");
  wrap.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    return { setPaused: () => {}, beat: () => {}, dispose: () => canvas.remove() };
  }

  let seed = 27189;
  const rnd = () => (seed = (1664525 * seed + 0x3c6ef35f) >>> 0) / 0x100000000;
  const stars = Array.from({ length: 14000 }, () => ({
    x: (rnd() - 0.5) * 7,
    z: 6.5 * rnd(),
    side: rnd() > 0.5 ? 1 : -1,
    size: 0.4 + 1.15 * rnd(),
    phase: rnd() * Math.PI * 2,
    brightness: 0.25 + 0.75 * rnd(),
    spread: rnd(),
    drift: rnd(),
  }));
  const floaters = Array.from({ length: 90 }, () => ({
    x: rnd(),
    y: rnd(),
    size: 1.2 * rnd() + 0.25,
    phase: 6 * rnd(),
  }));

  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const sCtx = sprite.getContext("2d")!;
  const grad = sCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.18, palette.color);
  grad.addColorStop(0.4, `${palette.color}80`);
  grad.addColorStop(1, `${palette.color}00`);
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 32, 32);

  let w = 1;
  let h = 1;
  let clock = 0;
  let paused = initialPaused;
  let lastTs = 0;
  let lastDrawTs = 0;
  let raf = 0;
  let isVisible = true;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const drawFrame = () => {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < 14; i++) {
      const px = w * (0.1 + i / 17 + 0.014 * Math.sin(0.12 * clock + 1.7 * i));
      const bw = w * (0.006 + (i % 3) * 0.004);
      const lg = ctx.createLinearGradient(px - 3 * bw, 0, px + 3 * bw, 0);
      lg.addColorStop(0, "transparent");
      lg.addColorStop(0.5, palette.color);
      lg.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.015 + 0.022 * ((Math.sin(0.3 * clock + i) + 1) / 2);
      ctx.fillStyle = lg;
      ctx.fillRect(px - 3 * bw, 0.18 * h, 6 * bw, 0.64 * h);
    }

    for (const cy of [0.255, 0.785]) {
      ctx.save();
      ctx.translate(0.5 * w, h * cy);
      ctx.scale(0.38 * w, 0.13 * h);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, palette.color);
      rg.addColorStop(0.28, `${palette.color}70`);
      rg.addColorStop(1, `${palette.color}00`);
      ctx.globalAlpha = cy > 0.5 ? 0.24 : 0.1;
      ctx.fillStyle = rg;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    const starCount = Math.min(stars.length, 6500 + Math.round(75 * cfg.density));
    const sizeScale = Math.max(0.55, w / 1200);
    for (let i = 0; i < starCount; i++) {
      const st = stars[i];
      const invZ = 1 / (0.35 + ((st.z + 0.035 * clock) % 6.5) + 0.6);
      const sx = w * (0.5 + (st.x + 0.025 * Math.sin(0.12 * clock + st.phase)) * invZ * 0.64);
      const wave = 0.015 * Math.sin(2 * st.x + 0.18 * clock + st.phase);
      const sy =
        h *
        (st.side > 0
          ? 0.7 + 0.32 * invZ + (st.spread - 0.5) * 0.14 + wave
          : 0.31 - 0.31 * invZ + (st.spread - 0.5) * 0.13 + wave);
      if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) continue;
      const sz = Math.max(0.45, st.size * (0.45 + 1.3 * invZ) * sizeScale);
      ctx.globalAlpha =
        st.brightness * (0.55 + 0.45 * Math.pow((Math.sin(0.8 * clock + st.phase) + 1) / 2, 3));
      ctx.drawImage(sprite, sx - 1.5 * sz, sy - 1.5 * sz, 3 * sz, 3 * sz);
    }

    if (falling) {
      for (let i = 0; i < 34; i++) {
        const st = stars[i];
        const prog = (clock * (0.045 + 0.035 * st.drift) + st.spread) % 1;
        const fx = w * ((st.phase / (2 * Math.PI) + 0.06 * prog) % 1);
        const fy = h * (1.2 * prog - 0.1);
        const tail = h * (0.012 + 0.045 * st.drift);
        const tg = ctx.createLinearGradient(fx, fy - tail, fx, fy);
        tg.addColorStop(0, `${palette.color}00`);
        tg.addColorStop(1, palette.color);
        ctx.globalAlpha = 0.12 + 0.32 * st.brightness;
        ctx.strokeStyle = tg;
        ctx.lineWidth = Math.max(0.5, 0.7 * sizeScale);
        ctx.beginPath();
        ctx.moveTo(fx - 0.1 * tail, fy - tail);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.drawImage(sprite, fx - 3 * sizeScale, fy - 3 * sizeScale, 6 * sizeScale, 6 * sizeScale);
      }
    }

    for (const fl of floaters) {
      const fy = ((fl.y + 0.009 * clock) % 1) * h;
      ctx.globalAlpha = 0.12 + 0.28 * ((Math.sin(clock + fl.phase) + 1) / 2);
      const sz = fl.size * sizeScale * 3;
      ctx.drawImage(sprite, fl.x * w, fy, sz, sz);
    }
    ctx.globalAlpha = 1;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFrame();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? true;
  });
  io.observe(canvas);
  resize();

  const tick = (ts: number) => {
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : 0;
    lastTs = ts;
    const active = isVisible && !document.hidden;
    if (active && !paused && !reducedMotion) {
      clock += dt * (0.3 + cfg.speed / 65);
    }
    if (active && ts - lastDrawTs >= 1000 / 30) {
      drawFrame();
      lastDrawTs = ts;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    setPaused: (next) => {
      paused = next;
    },
    beat: () => {
      clock += 0.25;
      drawFrame();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.remove();
    },
  };
}

/* ---------------- WebGL Shaders for Sao Băng ---------------- */

const METEOR_PROJ = `
uniform vec2 uFocal; uniform vec3 uCam;
vec4 project(vec3 p) { vec3 q = p - uCam; return vec4(q.x * uFocal.x, q.y * uFocal.y, q.z - 0.3, q.z); }
`;

const METEOR_SKY_FS = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uIntro; uniform vec3 uLight; varying vec2 vUv;
void main() {
  vec2 c = vec2(vUv.x * min(uRes.x / uRes.y, 1.8), vUv.y);
  float r = length(c * vec2(0.6, 1.0));
  vec3 col = mix(uLight * 0.065, vec3(0.002, 0.002, 0.006), smoothstep(0.05, 1.3, r));
  float down = 0.5 - vUv.y * 0.5;
  float cone = exp(-pow(c.x / (0.35 + 0.9 * down), 2.0)) * (0.55 + 0.45 * sin(uTime * 0.21));
  col += uLight * 0.065 * cone * (0.35 + 0.65 * down);
  col *= smoothstep(1.75, 0.35, length(vUv * vec2(0.95, 1.05))) * uIntro;
  col += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const METEOR_POOL_VS = `precision highp float;${METEOR_PROJ}
attribute vec2 aPos; uniform vec3 uCenter; uniform vec2 uHalf; varying vec2 vXZ; varying vec2 vUv;
void main() { vec3 p = vec3(uCenter.x + aPos.x * uHalf.x, uCenter.y, uCenter.z + aPos.y * uHalf.y); vXZ = p.xz; vUv = aPos; gl_Position = project(p); }`;

const METEOR_POOL_FS = `precision highp float;
uniform float uMode; uniform vec3 uPool; uniform float uRipple; uniform float uGlow; uniform float uIntro; uniform vec3 uLight;
varying vec2 vXZ; varying vec2 vUv;
void main() {
  float a;
  if (uMode < 0.5) {
    float d = length((vXZ - uPool.xy) * vec2(1.0, 1.35));
    float r2 = uPool.z * uPool.z;
    a = exp(-d * d / (r2 * 0.9)) * 0.55 * uGlow + exp(-d * d / (r2 * 7.0)) * 0.16;
    if (uRipple >= 0.0) a += exp(-pow((d - uRipple * 1.9) / 0.32, 2.0)) * exp(-uRipple * 0.8) * 0.35;
  } else {
    float dz = (vXZ.y - 4.3) / 1.1;
    a = exp(-dz * dz) * exp(-vXZ.x * vXZ.x / 40.0) * 0.16;
  }
  vec2 edge = smoothstep(1.0, 0.7, abs(vUv));
  gl_FragColor = vec4(uLight * a * edge.x * edge.y * uIntro, 1.0);
}`;

const METEOR_PILLAR_VS = `precision highp float;${METEOR_PROJ}
attribute vec2 aCorner; attribute vec4 aPillar; uniform float uTime; uniform float uCeil; uniform float uFloor;
varying vec2 vUv; varying float vSeed; varying float vPower; varying float vPhase; varying float vFade;
void main() {
  vSeed = fract(aPillar.x * 0.731 + aPillar.y * 0.417);
  vPower = aPillar.w * (0.55 + 0.45 * sin(uTime * (0.16 + 0.22 * fract(vSeed * 3.1)) + vSeed * 40.0));
  vPhase = mod(uTime * (0.7 + fract(vSeed * 5.7)), 6.2831853);
  float sway = sin(uTime * 0.045 + vSeed * 20.0) * 0.06;
  vec3 p = vec3(aPillar.x + sway + aCorner.x * aPillar.z, mix(uFloor, uCeil + 0.3, aCorner.y), aPillar.y);
  vUv = aCorner;
  vFade = smoothstep(11.0, 2.8, p.z - uCam.z);
  gl_Position = project(p);
}`;

const METEOR_PILLAR_FS = `precision mediump float;
uniform vec3 uLight; uniform float uStrength; varying vec2 vUv; varying float vSeed; varying float vPower; varying float vPhase; varying float vFade;
void main() {
  float u = vUv.x, v = vUv.y;
  float across = exp(-u * u * 3.5) * 0.75 + exp(-u * u * 40.0) * 0.6;
  float along = (0.3 + 0.7 * smoothstep(0.2, 0.95, v) + 0.35 * exp(-v * v * 40.0)) * smoothstep(0.0, 0.06, v) * (1.0 - smoothstep(0.84, 1.0, v));
  float streak = 0.72 + 0.28 * sin(u * 17.0 + vSeed * 31.0) * sin(u * 5.3 + vSeed * 7.0);
  float shimmer = 0.86 + 0.14 * sin(v * 24.0 - vPhase + vSeed * 9.0);
  gl_FragColor = vec4(uLight * across * along * streak * shimmer * vFade * vPower * uStrength, 1.0);
}`;

const METEOR_STAR_VS = `precision highp float;${METEOR_PROJ}
attribute vec3 aPos; attribute vec4 aData;
uniform float uTime; uniform float uHalfH; uniform float uCeil; uniform float uFloor; uniform vec3 uPool;
uniform float uRipple; uniform float uGlow; uniform float uForm; uniform float uIntro; uniform vec3 uTintA; uniform vec3 uTintB;
varying float vBright; varying vec3 vColor;
void main() {
  vec3 p = aPos;
  float bright = aData.y, seed = aData.z, kind = aData.w, t = uTime;
  if (kind < 1.5) {
    if (kind < 0.5) {
      p.x += sin(t * 0.06 + seed * 40.0) * 0.06;
      p.y += sin(t * 0.21 + seed * 90.0) * 0.025;
      p.z += cos(t * 0.05 + seed * 70.0) * 0.05;
    } else {
      vec2 rel = p.xz - uPool.xy;
      float d0 = length(rel);
      float turn = t * 0.06 / (d0 + 0.6) * exp(-d0 * d0 / (uPool.z * uPool.z * 6.0));
      rel = vec2(rel.x * cos(turn) - rel.y * sin(turn), rel.x * sin(turn) + rel.y * cos(turn));
      p.xz = uPool.xy + rel;
      p.x += sin(t * 0.05 + seed * 50.0) * 0.04;
      p.y += sin(t * 0.33 + seed * 80.0) * 0.012;
      float d = length((p.xz - uPool.xy) * vec2(1.0, 1.35));
      bright *= 0.55 + 1.5 * exp(-d * d / (uPool.z * uPool.z)) * uGlow;
      if (uRipple >= 0.0) {
        float ring = exp(-pow((d - uRipple * 1.9) / 0.28, 2.0)) * exp(-uRipple * 0.75);
        bright *= 1.0 + 3.2 * ring;
        p.y += ring * 0.07;
      }
    }
    float k = clamp(uForm * 1.7 - fract(seed * 2.93) * 0.7, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    vec3 from = vec3(p.x * 0.7 + sin(seed * 211.0) * 0.8, mix(uFloor, uCeil, fract(seed * 17.17)), p.z);
    p = mix(from, p, k);
    bright *= 0.25 + 0.75 * k;
  } else {
    float span = uCeil - uFloor;
    float y = uCeil - mod(t * (0.035 + 0.11 * fract(seed * 7.31)) + seed * 97.0, span);
    p.y = y;
    p.x += sin(t * 0.37 + seed * 60.0) * 0.07;
    p.z += cos(t * 0.29 + seed * 30.0) * 0.05;
    bright *= smoothstep(uCeil + 0.02, uCeil - 0.3, y) * smoothstep(uFloor - 0.02, uFloor + 0.4, y);
  }
  float tw = 0.5 + 0.5 * sin(t * (0.6 + 2.8 * fract(seed * 13.7)) + seed * 311.0);
  bright *= mix(0.45 + 0.55 * tw, 0.12 + 2.6 * pow(tw, 8.0), step(0.88, fract(seed * 5.23)));
  vec4 clip = project(p);
  float z = max(clip.w, 0.15);
  float px = aData.x * uFocal.y * uHalfH / z;
  bright *= px < 1.5 ? px / 1.5 : clamp(10.0 / px, 0.4, 1.0);
  bright *= smoothstep(9.5, 3.8, z) * smoothstep(0.3, 1.1, z) * uIntro;
  gl_PointSize = max(px, 1.5);
  gl_Position = clip;
  vBright = bright;
  vColor = mix(uTintA, uTintB, fract(seed * 3.91));
}`;

const METEOR_STAR_FS = `precision mediump float;
varying float vBright; varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 >= 1.0) discard;
  gl_FragColor = vec4(vColor * (exp(-r2 * 5.0) + (1.0 - r2) * 0.12) * vBright, 1.0);
}`;

const METEOR_STREAK_VS = `precision highp float;${METEOR_PROJ}
attribute float aIndex; uniform float uFall; uniform float uDuration; uniform vec3 uFrom; uniform vec3 uTo;
uniform float uHalfH; uniform float uRest; uniform float uAlpha;
varying float vBright;
void main() {
  float tt = uFall - aIndex * 0.006;
  float at = clamp(tt / uDuration, 0.0, 1.0);
  vec3 p = mix(uFrom, uTo, at * at);
  float k = aIndex / 60.0;
  float bright = (1.0 - k) * (1.0 - k);
  if (uRest < 0.5) bright *= step(0.0, tt) * (1.0 - smoothstep(uDuration, uDuration + 0.2, uFall));
  vec4 clip = project(p);
  float size = aIndex < 0.5 ? 0.22 : 0.07 * (1.0 - k) + 0.02;
  gl_PointSize = max(size * uFocal.y * uHalfH / max(clip.w, 0.15), 1.5);
  gl_Position = clip;
  vBright = bright * uAlpha;
}`;

const METEOR_STREAK_FS = `precision mediump float;
varying float vBright;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 >= 1.0) discard;
  gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * (exp(-r2 * 28.0) * 1.6 + exp(-r2 * 6.0) * 0.35 + (1.0 - r2) * 0.06) * vBright, 1.0);
}`;

const METEOR_PALETTES = {
  midnight: { tintA: [0.78, 0.85, 1], tintB: [1, 0.98, 0.94], light: [0.6, 0.67, 0.93] },
  wine: { tintA: [1, 0.8, 0.88], tintB: [1, 0.96, 0.93], light: [0.93, 0.6, 0.72] },
  black: { tintA: [1, 0.89, 0.7], tintB: [1, 0.97, 0.9], light: [0.9, 0.76, 0.5] },
};

const PILLARS: [number, number, number, number][] = [
  [-0.92, 2.5, 0.58, 0.4],
  [-0.73, 3.6, 0.34, 0.7],
  [-0.5, 4.9, 0.24, 0.6],
  [-0.36, 3.1, 0.4, 0.36],
  [-0.2, 5.8, 0.16, 0.48],
  [0.04, 6.2, 0.16, 0.38],
  [0.17, 4.6, 0.22, 0.34],
  [0.38, 3.7, 0.26, 0.95],
  [0.5, 5.4, 0.15, 0.52],
  [0.62, 4.4, 0.24, 0.78],
  [0.77, 2.9, 0.44, 0.42],
  [0.94, 2.3, 0.58, 0.36],
];

function focalScale(aspect: number): number {
  return 1.75 * Math.min(1.45, Math.max(1, Math.pow(1.778 / Math.max(0.1, aspect), 0.3)));
}

function mountWebglMeteor(
  wrap: HTMLElement,
  cfg: LedBackdropConfig,
  initialPaused: boolean
): LedMountController {
  const canvas = document.createElement("canvas");
  canvas.className = "wt-stars wt-meteor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  wrap.appendChild(canvas);

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    canvas.remove();
    return mountCanvas2dStars(wrap, cfg, initialPaused, true);
  }

  const pal = METEOR_PALETTES[TONE_KEY[cfg.tone] || "midnight"];
  const helper = createGlHelper(gl, "[MeteorField]");
  const pSky = helper.createProgram(
    "attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos; gl_Position = vec4(aPos, 0.0, 1.0); }",
    METEOR_SKY_FS
  );
  const pPool = helper.createProgram(METEOR_POOL_VS, METEOR_POOL_FS);
  const pPillar = helper.createProgram(METEOR_PILLAR_VS, METEOR_PILLAR_FS);
  const pStar = helper.createProgram(METEOR_STAR_VS, METEOR_STAR_FS);
  const pStreak = helper.createProgram(METEOR_STREAK_VS, METEOR_STREAK_FS);

  const triBuf = helper.createBuffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const quadBuf = helper.createBuffer(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]));
  const idxBuf = helper.createBuffer(new Float32Array(Array.from({ length: 61 }, (_, i) => i)));
  const starBuf = helper.createBuffer();
  const pillarBuf = helper.createBuffer();

  let starCount = 0;
  let lastAspect = 0;
  let lastDensity = -1;
  let w = 1;
  let h = 1;
  let aspect = 16 / 9;
  let time = 40;
  let clock = 0;
  let beatTime = -100;
  let prevBeatTime = -100;
  let raf = 0;
  let lastTs = 0;
  let visible = true;
  let paused = initialPaused;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let intro = paused || reduced ? 1 : 0;
  let form = paused || reduced ? 1 : 0;

  const setSharedUniforms = (
    u: Record<string, WebGLUniformLocation | null>,
    t: number,
    focal: [number, number]
  ) => {
    gl.uniform2fv(u.uFocal, focal);
    gl.uniform3f(
      u.uCam,
      0.14 * Math.sin(0.031 * t),
      0.035 * Math.sin(0.023 * t),
      0.18 * Math.sin(0.017 * t)
    );
    if (u.uTime) gl.uniform1f(u.uTime, t);
    if (u.uHalfH) gl.uniform1f(u.uHalfH, gl.drawingBufferHeight / 2);
    if (u.uCeil) gl.uniform1f(u.uCeil, 1);
    if (u.uFloor) gl.uniform1f(u.uFloor, -1.25);
    if (u.uPool) gl.uniform3f(u.uPool, 0, 4.2, 1.2);
    if (u.uLight) gl.uniform3fv(u.uLight, pal.light);
  };

  const render = () => {
    const dens = cfg.density / 100;
    if (!lastAspect || Math.abs(aspect / lastAspect - 1) > 0.08 || Math.abs(dens - lastDensity) > 0.04) {
      const rand = mulberry32(0x13528a1);
      const grid = Float32Array.from({ length: 4096 }, () => rand());
      const sampleGrid = (gx: number, gy: number) => grid[(((gy % 64) + 64) % 64) * 64 + (((gx % 64) + 64) % 64)];
      const noise2 = (nx: number, ny: number) => {
        const fx = Math.floor(nx);
        const fy = Math.floor(ny);
        const tx = nx - fx;
        const ty = ny - fy;
        const ux = tx * tx * (3 - 2 * tx);
        const uy = ty * ty * (3 - 2 * ty);
        const a = sampleGrid(fx, fy) + (sampleGrid(fx + 1, fy) - sampleGrid(fx, fy)) * ux;
        return a + (sampleGrid(fx, fy + 1) + (sampleGrid(fx + 1, fy + 1) - sampleGrid(fx, fy + 1)) * ux - a) * uy;
      };
      const fScale = focalScale(aspect) / aspect;
      const mult = (0.5 + 0.6 * dens) * Math.min(Math.max(aspect / 1.778, 0.55), 2.4);
      const nCeil = Math.round(4e4 * mult);
      const nFloor = Math.round(6e4 * mult);
      const nFloat = Math.round(3e3 * mult);
      const data: number[] = [];
      const push = (px: number, py: number, pz: number, sz: number, br: number, kind: number) => {
        data.push(px, py, pz, sz, br, rand(), kind);
      };
      const pSize = () => {
        const u = rand();
        return 0.005 + 0.012 * u * u * u + 0.014 * (rand() < 0.04 ? 1 : 0);
      };
      const pBr = () => {
        const u = rand();
        return 0.45 + 0.9 * u * u + (rand() < 0.05 ? 1 : 0);
      };
      const spanX = (z: number) => (z / fScale) * 1.12 + 0.35;
      const expD = (m: number) => -Math.log(1 - 0.999 * rand()) * m;
      const triR = () => rand() + rand() + rand() - 1.5;

      for (let i = 0, tries = 0; i < nCeil && tries++ < 6 * nCeil; ) {
        const z = 0.9 + 4.5 * Math.pow(rand(), 0.42);
        const x = (2 * rand() - 1) * spanX(z);
        if (rand() <= 0.3 + 0.7 * noise2(0.9 * x + 11, 1.7 * z)) {
          push(x, rand() < 0.12 ? 1 - expD(0.06) : 1 + expD(0.09) * (rand() < 0.85 ? 1 : 3.5), z, pSize(), pBr() * (z > 4.8 ? 0.6 : 1), 0);
          i++;
        }
      }
      for (let i = 0, tries = 0; i < nFloor && tries++ < 6 * nFloor; ) {
        const inPool = rand() < 0.28;
        const z = inPool ? 4.2 + 2.1 * triR() : 0.9 + 6.9 * Math.pow(rand(), 0.8);
        const x = inPool ? 3.4 * triR() : (2 * rand() - 1) * spanX(z);
        if (z >= 0.6 && rand() <= 0.35 + 0.65 * noise2(1.1 * x + 40, 1.4 * z + 7)) {
          push(x, -1.25 + expD(0.045) * (rand() < 0.9 ? 1 : 4), z, pSize() * (z < 2.4 ? 1.5 : 1.1), pBr(), 1);
          i++;
        }
      }
      for (let i = 0; i < nFloat; i++) {
        let fx: number;
        let fz: number;
        if (rand() < 0.5) {
          const pil = PILLARS[Math.floor(rand() * PILLARS.length)];
          fz = pil[1] + (rand() - 0.5) * 0.4;
          fx = (pil[0] * pil[1]) / fScale + (rand() + rand() - 1) * pil[2] * 0.8;
        } else {
          fz = 1.4 + 5.2 * rand();
          fx = (2 * rand() - 1) * spanX(fz);
        }
        push(fx, 0, fz, 0.004 + 0.006 * rand() * rand(), 0.35 + 0.65 * rand(), 2);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);

      const corners: [number, number][] = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];
      const pilData = new Float32Array(
        PILLARS.flatMap(([px, pz, pw, pp]) =>
          corners.flatMap(([cx, cy]) => [cx, cy, (px * pz) / fScale, pz, pw, pp])
        )
      );
      gl.bindBuffer(gl.ARRAY_BUFFER, pillarBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pilData, gl.STATIC_DRAW);
      starCount = data.length / 7;
      lastAspect = aspect;
      lastDensity = dens;
    }

    const sinceBeat = clock - beatTime;
    const ripple = sinceBeat >= 1.2 && sinceBeat - 1.2 < 6 ? sinceBeat - 1.2 : -1;
    const glow = (0.85 + 0.15 * Math.sin(0.4 * time)) * (1 + (ripple >= 0 ? 0.9 * Math.exp(-1.4 * ripple) : 0));
    const focal: [number, number] = [focalScale(lastAspect) / aspect, focalScale(lastAspect)];

    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.BLEND);
    gl.useProgram(pSky.program);
    disableAttribs(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    bindAttrib(gl, pSky.attribute("aPos"), 2, 2, 0);
    gl.uniform2f(pSky.uniforms.uRes, w, h);
    gl.uniform1f(pSky.uniforms.uTime, time);
    gl.uniform1f(pSky.uniforms.uIntro, intro);
    gl.uniform3fv(pSky.uniforms.uLight, pal.light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(pPool.program);
    disableAttribs(gl);
    setSharedUniforms(pPool.uniforms, time, focal);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    bindAttrib(gl, pPool.attribute("aPos"), 2, 2, 0);
    gl.uniform1f(pPool.uniforms.uRipple, ripple);
    gl.uniform1f(pPool.uniforms.uGlow, glow * form);
    gl.uniform1f(pPool.uniforms.uIntro, intro);
    gl.uniform1f(pPool.uniforms.uMode, 0);
    gl.uniform3f(pPool.uniforms.uCenter, 0, -1.25, 4.2);
    gl.uniform2f(pPool.uniforms.uHalf, 9, 4.5);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.uniform1f(pPool.uniforms.uMode, 1);
    gl.uniform3f(pPool.uniforms.uCenter, 0, 1.02, 4.3);
    gl.uniform2f(pPool.uniforms.uHalf, 10, 3.2);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.useProgram(pPillar.program);
    disableAttribs(gl);
    setSharedUniforms(pPillar.uniforms, time, focal);
    gl.bindBuffer(gl.ARRAY_BUFFER, pillarBuf);
    bindAttrib(gl, pPillar.attribute("aCorner"), 2, 6, 0);
    bindAttrib(gl, pPillar.attribute("aPillar"), 4, 6, 2);
    gl.uniform1f(pPillar.uniforms.uStrength, 0.42 * intro);
    gl.drawArrays(gl.TRIANGLES, 0, 6 * PILLARS.length);

    gl.useProgram(pStar.program);
    disableAttribs(gl);
    setSharedUniforms(pStar.uniforms, time, focal);
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    bindAttrib(gl, pStar.attribute("aPos"), 3, 7, 0);
    bindAttrib(gl, pStar.attribute("aData"), 4, 7, 3);
    gl.uniform1f(pStar.uniforms.uRipple, ripple);
    gl.uniform1f(pStar.uniforms.uGlow, glow);
    gl.uniform1f(pStar.uniforms.uForm, form);
    gl.uniform1f(pStar.uniforms.uIntro, intro);
    gl.uniform3fv(pStar.uniforms.uTintA, pal.tintA);
    gl.uniform3fv(pStar.uniforms.uTintB, pal.tintB);
    gl.drawArrays(gl.POINTS, 0, starCount);

    const fallingNow = sinceBeat >= 0 && sinceBeat < 1.5;
    const restingGlow = Math.max(
      sinceBeat >= 1.2 ? Math.min(1, (sinceBeat - 1.2) / 0.25) : 0,
      beatTime - prevBeatTime >= 1.2 && sinceBeat >= 0 ? 1 - Math.min(1, sinceBeat / 0.5) : 0
    );
    if (fallingNow || restingGlow > 0) {
      gl.useProgram(pStreak.program);
      disableAttribs(gl);
      setSharedUniforms(pStreak.uniforms, time, focal);
      gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
      bindAttrib(gl, pStreak.attribute("aIndex"), 1, 1, 0);
      gl.uniform1f(pStreak.uniforms.uDuration, 1.2);
      gl.uniform3f(pStreak.uniforms.uFrom, 0, 1.1, 4.2);
      gl.uniform3f(pStreak.uniforms.uTo, 0, -1.19, 4.2);
      if (fallingNow) {
        gl.uniform1f(pStreak.uniforms.uFall, sinceBeat);
        gl.uniform1f(pStreak.uniforms.uRest, 0);
        gl.uniform1f(pStreak.uniforms.uAlpha, 1);
        gl.drawArrays(gl.POINTS, 0, 61);
      }
      if (restingGlow > 0) {
        gl.uniform1f(pStreak.uniforms.uFall, 1000);
        gl.uniform1f(pStreak.uniforms.uRest, 1);
        gl.uniform1f(pStreak.uniforms.uAlpha, restingGlow * (0.55 + 0.12 * Math.sin(2.1 * time)));
        gl.drawArrays(gl.POINTS, 0, 1);
      }
    }
    gl.disable(gl.BLEND);
  };

  const triggerBeat = (t: number) => {
    prevBeatTime = beatTime;
    beatTime = t;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    aspect = w / h;
    const scale = clampDpr(w, h);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    render();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  });
  io.observe(canvas);
  resize();

  const tick = (ts: number) => {
    const dt = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    const capped = Math.min(dt, 0.1);
    const active = visible && !document.hidden;
    if (active && !paused && !reduced) {
      time += capped * (0.55 + cfg.speed / 80);
    }
    if (paused || reduced) {
      intro = 1;
      form = 1;
    } else {
      intro = Math.min(1, intro + dt / 2.2);
      form = Math.min(1, form + dt / 4.2);
    }
    if (!paused) {
      clock += dt;
      if (clock - beatTime > 9) triggerBeat(clock);
    }
    if (active && !paused && !reduced) {
      render();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    setPaused: (next) => {
      paused = next;
    },
    beat: () => {
      triggerBeat(clock);
      render();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      helper.dispose();
      canvas.remove();
    },
  };
}

/* ---------------- WebGL Shaders for Ngân Hà & Trời Sao ---------------- */

const NEBULA_BG_FS = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uFlow; uniform float uBoost; uniform float uTilt;
uniform float uWidth; uniform float uStrength; uniform float uSide; uniform float uLanes; uniform float uCloud;
uniform vec3 uSkyTop; uniform vec3 uSkyMid; uniform vec3 uCore; uniform vec3 uEdge; varying vec2 vUv;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float band(vec2 uv, float bend, float width, float shift, float seed, out float across) {
  float u = uv.x, v = uv.y;
  float off = u + v - 1.0 + sin(u * 2.7 + 0.5) * bend + shift;
  float along = (u - v + 1.0) * 0.5;
  across = off / width;
  float glow = exp(-across * across * 2.2);
  vec2 q = vec2(along * 7.0 - uFlow, across * 1.6) + seed;
  glow *= 0.62 + 0.75 * fbm(q * 1.8);
  float lanes = fbm(vec2(along * 11.0 - uFlow * 1.5 + across * 0.9, across * 0.55) + seed * 3.0);
  glow *= 1.0 - uLanes * smoothstep(0.48, 0.72, lanes) * exp(-across * across * 0.8);
  glow *= 1.0 - 0.38 * exp(-pow((across + 0.18 + 0.12 * sin(along * 9.0)) / 0.16, 2.0)) * smoothstep(0.2, 0.7, along);
  return glow;
}
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 c = uv - 0.5; float ca = cos(uTilt), sa = sin(uTilt);
  uv = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca) + 0.5;
  vec3 col = mix(uSkyTop, uSkyMid, smoothstep(0.0, 0.55, uv.y));
  float a1, a2;
  float glowMain = band(uv, 0.20, uWidth, -0.12, 0.0, a1);
  float side = band(uv, 0.16, 0.12, 0.22, 41.0, a2);
  float dust = smoothstep(0.42, 0.75, fbm(vec2(uv.x * 3.0 - uFlow * 0.4, uv.y * 4.0) + 5.0)) * exp(-pow(length((uv - vec2(0.74, 0.2)) * vec2(1.0, 1.6)) / 0.32, 2.0));
  float light = (glowMain * uStrength + side * uSide) * uBoost * (1.0 - uCloud * dust);
  col += mix(uCore, uEdge, clamp(abs(a1) * 0.8, 0.0, 1.0)) * light;
  float grain = hash(floor(gl_FragCoord.xy));
  col += uCore * step(0.86, grain) * pow((grain - 0.86) / 0.14, 2.0) * (0.04 + glowMain * 0.35) * (1.0 - uCloud * dust);
  col *= 1.0 - 0.22 * exp(-dot(c * vec2(2.2, 3.2), c * vec2(2.2, 3.2)));
  col *= 1.0 - 0.45 * smoothstep(0.45, 0.85, length(c * vec2(1.0, 1.25)));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 71.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const NEBULA_STAR_VS = `precision highp float;
attribute vec2 aPos; attribute vec4 aData; uniform float uTravel; uniform float uTime; uniform vec2 uRes; uniform float uTilt;
uniform float uIntro; uniform float uFrame; uniform float uBlink; uniform float uGain; uniform float uDot; uniform vec3 uTintA; uniform vec3 uTintB;
varying float vBright; varying vec3 vColor; varying float vHalo; varying float vRound;
void main() {
  vRound = uDot > 0.0 ? 1.0 : 0.0;
  float bright = aData.x, seed = aData.y, speed = aData.z, halo = aData.w;
  vec2 p = aPos;
  float tw;
  float scale = uRes.y / 1080.0;
  float dotSz = uDot > 0.0 ? max(1.6, uDot * scale * (0.6 + 0.8 * fract(seed * 17.3))) : 1.0;
  float size = halo > 0.0 ? max(dotSz + 1.0, (2.0 + halo * 5.0) * max(1.0, uDot * scale * 0.6)) : dotSz;
  if (speed < 0.0) {
    float step = floor(uTime * (7.0 + 6.0 * fract(seed * 3.7)) + seed * 91.0);
    float flicker = fract(sin(step * 12.9898 + seed * 78.233) * 43758.5453);
    if (halo > 0.0) {
      tw = pow(max(0.0, sin(uTime * (2.6 + 3.5 * fract(seed * 5.3)) + seed * 60.0)), 8.0) * 1.9 + 0.18;
      size = (6.0 + halo * 14.0) * max(0.6, scale);
    } else {
      tw = 0.15 + 0.85 * flicker * flicker * flicker;
      size = max(2.0, (2.0 + 3.0 * fract(seed * 11.3)) * scale * 1.7);
    }
    tw *= uFrame;
  } else {
    p = fract(p + vec2(-0.7071, 0.7071) * uTravel * speed * 0.004);
    vec2 c = p - 0.5; float ca = cos(uTilt), sa = sin(uTilt);
    p = vec2(c.x * ca + c.y * sa, -c.x * sa + c.y * ca) + 0.5;
    tw = 0.68 + 0.32 * sin(uTime * (0.25 + 0.9 * fract(seed * 7.1)) + seed * 40.0);
    if (halo > 0.0 && uBlink > 0.0) tw = mix(tw, 0.25 + 1.6 * pow(max(0.0, sin(uTime * (1.4 + 2.0 * fract(seed * 9.1)) + seed * 33.0)), 12.0), uBlink);
  }
  vBright = min(1.0, bright * 1.2 * (speed < 0.0 ? 1.0 : uGain)) * tw * uIntro;
  vColor = mix(vec3(1.0), fract(seed * 3.3) < 0.14 ? uTintA : (fract(seed * 3.3) > 0.93 ? uTintB : vec3(1.0)), 0.9);
  vHalo = halo;
  vec2 px = (floor(p * uRes) + 0.5) / uRes;
  gl_PointSize = size;
  gl_Position = vec4(px.x * 2.0 - 1.0, 1.0 - px.y * 2.0, 0.0, 1.0);
}`;

const NEBULA_STAR_FS = `precision mediump float;
varying float vBright; varying vec3 vColor; varying float vHalo; varying float vRound;
void main() {
  if (vHalo <= 0.0 && vRound < 0.5) { gl_FragColor = vec4(vColor * vBright, 1.0); return; }
  if (vHalo <= 0.0) {
    vec2 d = gl_PointCoord * 2.0 - 1.0; float q = dot(d, d);
    if (q >= 1.0) discard;
    gl_FragColor = vec4(vColor * vBright * (exp(-q * 3.0) * 1.15), 1.0);
    return;
  }
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c);
  if (r2 >= 1.0) discard;
  float rays = (exp(-c.y * c.y * 260.0) * (1.0 - abs(c.x)) + exp(-c.x * c.x * 260.0) * (1.0 - abs(c.y))) * 0.5 * smoothstep(0.4, 1.0, vHalo);
  gl_FragColor = vec4(vColor * vBright * (exp(-r2 * 16.0) * 1.2 + exp(-r2 * 4.0) * 0.18 + rays), 1.0);
}`;

const NEBULA_FLARE_VS = `precision highp float;
attribute vec3 aFlare; uniform vec2 uRes; uniform float uSince; uniform float uSize; varying float vBright;
void main() {
  float t = uSince - aFlare.z;
  float up = smoothstep(0.0, 0.35, t), down = 1.0 - smoothstep(0.6, 2.4, t);
  vBright = t > 0.0 ? up * down : 0.0;
  gl_PointSize = uSize * (0.7 + 0.3 * vBright);
  gl_Position = vec4(aFlare.x * 2.0 - 1.0, 1.0 - aFlare.y * 2.0, 0.0, 1.0);
}`;

const NEBULA_FLARE_FS = `precision mediump float;
uniform vec3 uCore; varying float vBright;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c);
  float glow = exp(-r2 * 14.0) * 1.4 + exp(-r2 * 3.0) * 0.22;
  float rays = (exp(-c.y * c.y * 1400.0) * pow(1.0 - abs(c.x), 2.0) + exp(-c.x * c.x * 1400.0) * pow(1.0 - abs(c.y), 2.0)) * 1.3;
  gl_FragColor = vec4(uCore * (glow + rays) * vBright, 1.0);
}`;

const NEBULA_METEOR_VS = `precision highp float;
attribute float aIndex; uniform vec2 uStart; uniform float uSince; uniform vec2 uRes; varying float vBright;
void main() {
  const float DURATION = 1.5;
  float k = aIndex / 44.0;
  float along = clamp(uSince / DURATION, 0.0, 1.0);
  along = 1.0 - (1.0 - along) * (1.0 - along);
  vec2 dir = vec2(1.0, 0.34 * uRes.x / uRes.y);
  float back = k * (0.03 + 0.09 * along);
  vec2 p = uStart + dir * (along * 0.42 - back);
  float fade = smoothstep(0.0, 0.15, uSince) * (1.0 - smoothstep(DURATION - 0.45, DURATION, uSince));
  vBright = (1.0 - k) * (1.0 - k) * fade;
  float scale = uRes.y / 1080.0;
  gl_PointSize = max(1.5, (aIndex < 0.5 ? 7.0 : 4.0 * (1.0 - k) + 1.0) * scale * 1.4);
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

const NEBULA_METEOR_FS = `precision mediump float;
uniform vec3 uCore; varying float vBright;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c);
  if (r2 >= 1.0) discard;
  gl_FragColor = vec4(mix(uCore, vec3(1.0), 0.6) * (exp(-r2 * 5.0) * 1.8 + 0.15) * vBright, 1.0);
}`;

const NEBULA_TONES = {
  midnight: {
    sky: [[0.012, 0.016, 0.047], [0.027, 0.04, 0.106]],
    core: [0.89, 0.92, 0.99],
    edge: [0.62, 0.72, 0.99],
    tint: [[0.78, 0.85, 1], [1, 0.93, 0.81]],
  },
  wine: {
    sky: [[0.035, 0.008, 0.024], [0.075, 0.02, 0.06]],
    core: [1, 0.9, 0.94],
    edge: [0.93, 0.56, 0.74],
    tint: [[1, 0.82, 0.9], [1, 0.93, 0.85]],
  },
  black: {
    sky: [[0.016, 0.014, 0.012], [0.04, 0.034, 0.026]],
    core: [1, 0.95, 0.85],
    edge: [0.86, 0.71, 0.47],
    tint: [[1, 0.9, 0.74], [0.86, 0.9, 1]],
  },
};

function desaturate(rgb: number[], sat: number, gain = 1): number[] {
  const lum = 0.3 * rgb[0] + 0.55 * rgb[1] + 0.15 * rgb[2];
  return [0, 1, 2].map((i) => (lum + (rgb[i] - lum) * sat) * gain);
}

const NEBULA_PRESETS = {
  galaxy: {
    dot: 0,
    width: 0.17,
    strength: 0.5,
    side: 0.17,
    lanes: 0.75,
    cloud: 0,
    stars: 1,
    frame: 0,
    gain: 1,
    spread: 4,
    extra: 7,
    flares: true,
    meteors: false,
  },
  nightsky: {
    dot: 2.6,
    width: 0.26,
    strength: 0.26,
    side: 0.08,
    lanes: 0.9,
    cloud: 0.7,
    stars: 1.1,
    frame: 2400,
    gain: 1.5,
    spread: 2.2,
    extra: 0,
    flares: false,
    meteors: true,
  },
};

const STAR_LAYERS: [number, number, number, number, number][] = [
  [6200, 0.46, 0.78, 0.18, 0],
  [3000, 0.68, 0.7, 0.55, 0],
  [1200, 0.9, 0.5, 1.35, 0.6],
  [520, 1, 0.22, 2.2, 1],
];

function mountWebglNebula(
  wrap: HTMLElement,
  cfg: LedBackdropConfig,
  initialPaused: boolean,
  mode: "galaxy" | "nightsky"
): LedMountController {
  const canvas = document.createElement("canvas");
  canvas.className = "wt-stars wt-nebula-canvas";
  canvas.setAttribute("aria-hidden", "true");
  wrap.appendChild(canvas);

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    canvas.remove();
    return mountCanvas2dStars(wrap, cfg, initialPaused, mode === "nightsky");
  }

  const basePal = NEBULA_TONES[TONE_KEY[cfg.tone] || "midnight"];
  const pal =
    mode === "galaxy"
      ? basePal
      : {
          sky: [desaturate(basePal.sky[0], 0.55, 0.6), desaturate(basePal.sky[1], 0.5, 0.62)],
          core: desaturate(basePal.core, 0.45),
          edge: desaturate(basePal.edge, 0.4, 0.8),
          tint: [desaturate(basePal.tint[0], 0.5), desaturate(basePal.tint[1], 0.5)],
        };
  const preset = NEBULA_PRESETS[mode];
  const helper = createGlHelper(gl, "[NebulaField]");

  const pBg = helper.createProgram(
    "attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }",
    NEBULA_BG_FS
  );
  const pStar = helper.createProgram(NEBULA_STAR_VS, NEBULA_STAR_FS);
  const pFlare = helper.createProgram(NEBULA_FLARE_VS, NEBULA_FLARE_FS);
  const pMeteor = helper.createProgram(NEBULA_METEOR_VS, NEBULA_METEOR_FS);

  const bgBuf = helper.createBuffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const starBuf = helper.createBuffer();
  const fRand = mulberry32(91);
  const flares: number[] = [];
  while (flares.length < 15) {
    const fx = 0.06 + 0.88 * fRand();
    const fy = 0.06 + 0.86 * fRand();
    if (!(Math.abs(fx - 0.5) < 0.3 && fy > 0.16 && fy < 0.84)) {
      flares.push(fx, fy, 0.2 + 0.5 * fRand());
    }
  }
  const flareBuf = helper.createBuffer(new Float32Array(flares));
  const meteorIdxBuf = helper.createBuffer(new Float32Array(Array.from({ length: 45 }, (_, i) => i)));

  let starCount = 0;
  let lastDensity = -1;
  let lastAspect = 0;
  let paused = initialPaused;
  let visible = true;
  let raf = 0;
  let lastTs = 0;
  let time = 30;
  let clock = 0;
  let beatTime = -100;
  let boostTravel = 0;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let intro = paused || reduced ? 1 : 0;

  const render = () => {
    const dens = cfg.density / 100;
    const asp = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight);
    if (Math.abs(dens - lastDensity) > 0.04 || Math.abs(asp / (lastAspect || 1) - 1) > 0.05) {
      lastAspect = asp;
      lastDensity = dens;
      const rand = mulberry32(7101);
      const pts: number[] = [];
      const mult = (0.55 + 0.75 * dens) * preset.stars;
      for (const [cnt, brMax, inBand, sSpd, haloMax] of STAR_LAYERS) {
        const layerCnt = Math.round(cnt * mult);
        for (let i = 0; i < layerCnt; i++) {
          let sx = rand();
          let sy = rand();
          if (rand() < inBand) {
            for (let k = 0; k < 12; k++) {
              const u = rand();
              const v = (rand() + rand() + rand() - 1.5) * 0.4 + 1 - 0.2 * Math.sin(2.7 * u + 0.5) + 0.12;
              const a = 2 * u - 1;
              const cx = (v + a) / 2;
              const cy = (v - a) / 2;
              if (cx >= 0 && cx < 1 && cy >= 0 && cy < 1) {
                sx = cx;
                sy = cy;
                break;
              }
            }
          }
          const sp = Math.pow(rand(), preset.spread);
          const halo = haloMax > 0 && sp > 0.82 ? 0.3 + ((sp - 0.82) / 0.18) * haloMax : 0;
          pts.push(sx, sy, Math.min(1, (0.04 + 1.15 * sp) * brMax), rand(), sSpd, halo);
        }
      }
      const perimeter = 2 * (asp + 1);
      const frameCnt = Math.round(preset.frame * perimeter * (0.7 + 0.5 * dens));
      for (let i = 0; i < frameCnt; i++) {
        const outer = rand() < 0.18;
        const inset = outer ? 0.014 + rand() * rand() * 0.03 : 0.018 * Math.pow(rand(), 1.7);
        const edgePick = rand() * perimeter;
        const edge = edgePick < asp ? 2 : edgePick < 2 * asp ? 3 : edgePick < 2 * asp + 1 ? 0 : 1;
        const t = rand();
        const fx = edge === 0 ? inset / asp : edge === 1 ? 1 - inset / asp : t;
        const fy = edge === 2 ? inset : edge === 3 ? 1 - inset : t;
        const flare = !outer && rand() < 0.06;
        pts.push(fx, fy, outer ? 0.25 + 0.4 * rand() : 0.45 + 0.55 * rand(), rand(), -1, flare ? 0.4 + 0.6 * rand() : 0);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
      starCount = pts.length / 6;
    }

    const sinceBeat = clock - beatTime;
    const tNorm = sinceBeat >= 0 && sinceBeat < 3.2 ? sinceBeat / 3.2 : 1;
    const smoothT = tNorm * tNorm * (3 - 2 * tNorm);
    const travel = time + boostTravel + preset.extra * (sinceBeat >= 0 ? smoothT : 0);
    const beatPulse = sinceBeat >= 0 && sinceBeat < 3.2 ? Math.sin(Math.PI * smoothT) : 0;
    const tilt = 0.03 * Math.sin(0.035 * time);
    const dw = gl.drawingBufferWidth;
    const dh = gl.drawingBufferHeight;

    gl.viewport(0, 0, dw, dh);
    gl.disable(gl.BLEND);
    gl.useProgram(pBg.program);
    disableAttribs(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, bgBuf);
    bindAttrib(gl, pBg.attribute("aPos"), 2, 2, 0);
    gl.uniform2f(pBg.uniforms.uRes, dw, dh);
    gl.uniform1f(pBg.uniforms.uTime, time);
    gl.uniform1f(pBg.uniforms.uFlow, 0.012 * travel);
    gl.uniform1f(pBg.uniforms.uBoost, (0.92 + 0.08 * Math.sin(0.3 * time) + (preset.flares ? 0.35 * beatPulse : 0)) * intro);
    gl.uniform1f(pBg.uniforms.uTilt, tilt);
    gl.uniform1f(pBg.uniforms.uWidth, preset.width);
    gl.uniform1f(pBg.uniforms.uStrength, preset.strength);
    gl.uniform1f(pBg.uniforms.uSide, preset.side);
    gl.uniform1f(pBg.uniforms.uLanes, preset.lanes);
    gl.uniform1f(pBg.uniforms.uCloud, preset.cloud);
    gl.uniform3fv(pBg.uniforms.uSkyTop, pal.sky[0]);
    gl.uniform3fv(pBg.uniforms.uSkyMid, pal.sky[1]);
    gl.uniform3fv(pBg.uniforms.uCore, pal.core);
    gl.uniform3fv(pBg.uniforms.uEdge, pal.edge);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pStar.program);
    disableAttribs(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    bindAttrib(gl, pStar.attribute("aPos"), 2, 6, 0);
    bindAttrib(gl, pStar.attribute("aData"), 4, 6, 2);
    gl.uniform1f(pStar.uniforms.uFrame, intro);
    gl.uniform1f(pStar.uniforms.uBlink, preset.meteors ? 1 : 0);
    gl.uniform1f(pStar.uniforms.uGain, preset.gain);
    gl.uniform1f(pStar.uniforms.uDot, preset.dot);
    gl.uniform1f(pStar.uniforms.uTravel, travel);
    gl.uniform1f(pStar.uniforms.uTime, time);
    gl.uniform2f(pStar.uniforms.uRes, dw, dh);
    gl.uniform1f(pStar.uniforms.uTilt, tilt);
    gl.uniform1f(pStar.uniforms.uIntro, intro);
    gl.uniform3fv(pStar.uniforms.uTintA, pal.tint[0]);
    gl.uniform3fv(pStar.uniforms.uTintB, pal.tint[1]);
    gl.drawArrays(gl.POINTS, 0, starCount);

    if (preset.meteors) {
      const cycle = clock % 4.6;
      const inBeat = sinceBeat >= 0 && sinceBeat < cycle;
      const mSince = inBeat ? sinceBeat : cycle;
      const mSeed = inBeat ? Math.round(10 * beatTime) : Math.floor(clock / 4.6);
      if (mSince < 1.6 && intro > 0.5) {
        const mr = mulberry32(1000 + mSeed);
        gl.useProgram(pMeteor.program);
        disableAttribs(gl);
        gl.bindBuffer(gl.ARRAY_BUFFER, meteorIdxBuf);
        bindAttrib(gl, pMeteor.attribute("aIndex"), 1, 1, 0);
        gl.uniform2f(pMeteor.uniforms.uStart, 0.08 + 0.5 * mr(), 0.03 + 0.22 * mr());
        gl.uniform1f(pMeteor.uniforms.uSince, mSince);
        gl.uniform2f(pMeteor.uniforms.uRes, dw, dh);
        gl.uniform3fv(pMeteor.uniforms.uCore, pal.core);
        gl.drawArrays(gl.POINTS, 0, 45);
      }
    }

    if (preset.flares && sinceBeat >= 0 && sinceBeat < 3.5) {
      gl.useProgram(pFlare.program);
      disableAttribs(gl);
      gl.bindBuffer(gl.ARRAY_BUFFER, flareBuf);
      bindAttrib(gl, pFlare.attribute("aFlare"), 3, 3, 0);
      gl.uniform2f(pFlare.uniforms.uRes, dw, dh);
      gl.uniform1f(pFlare.uniforms.uSince, sinceBeat);
      gl.uniform1f(pFlare.uniforms.uSize, Math.max(32, 0.12 * dh));
      gl.uniform3fv(pFlare.uniforms.uCore, pal.core);
      gl.drawArrays(gl.POINTS, 0, 5);
    }
    gl.disable(gl.BLEND);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const scale = clampDpr(w, h);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    render();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  });
  io.observe(canvas);
  resize();

  const tick = (ts: number) => {
    const dt = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    const active = visible && !document.hidden;
    if (active && !paused && !reduced) {
      time += Math.min(dt, 0.1) * (0.4 + cfg.speed / 70);
    }
    intro = paused || reduced ? 1 : Math.min(1, intro + dt / 2);
    if (!paused) clock += dt;
    if (active && !paused && !reduced) render();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    setPaused: (next) => {
      paused = next;
    },
    beat: () => {
      if (clock - beatTime >= 0) {
        const s = Math.min(1, (clock - beatTime) / 3.2);
        boostTravel += preset.extra * s * s * (3 - 2 * s);
      }
      beatTime = clock;
      render();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      helper.dispose();
      canvas.remove();
    },
  };
}

/**
 * Mounts animated LED video or WebGL/Canvas 2D starfield inside `.led-backdrop-host`.
 */
export function mountLedBackdrop(
  host: HTMLElement,
  cfg: LedBackdropConfig,
  initialPaused = false
): LedMountController {
  // Always ensure valid local poster backdrop exists immediately
  host.style.backgroundColor = "#000000";
  host.style.backgroundImage = `url("${ledPosterUrl(cfg)}")`;
  host.style.backgroundSize = "cover";
  host.style.backgroundPosition = "center";

  if (SILK_VARIANTS.has(cfg.variant)) {
    const video = document.createElement("video");
    video.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;pointer-events:none;";
    video.setAttribute("aria-hidden", "true");
    video.src = `/led/${cfg.variant}.mp4`;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.playbackRate = 0.5 + cfg.speed / 70;
    host.appendChild(video);

    let paused = initialPaused;
    const syncPlay = () => {
      video.playbackRate = 0.5 + cfg.speed / 70;
      if (paused) video.pause();
      else video.play().catch(() => {});
    };
    const onErr = () => video.remove();
    video.addEventListener("canplay", syncPlay);
    video.addEventListener("error", onErr);
    syncPlay();

    return {
      setPaused: (next) => {
        paused = next;
        syncPlay();
      },
      beat: () => {},
      dispose: () => {
        video.removeEventListener("canplay", syncPlay);
        video.removeEventListener("error", onErr);
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.remove();
      },
    };
  }

  const wrap = document.createElement("div");
  wrap.setAttribute("aria-hidden", "true");
  wrap.style.cssText =
    "position:absolute;left:0;top:0;width:100%;height:100%;isolation:isolate;overflow:hidden;transform-origin:0 0;pointer-events:none;";
  host.appendChild(wrap);

  // Sync wrapper pixel size to host's visual rect (handles CSS transform scale cleanly)
  const syncWrapSize = () => {
    const rect = host.getBoundingClientRect();
    if (!host.offsetWidth || !rect.width) return;
    const ratio = rect.width / host.offsetWidth;
    if (ratio <= 0) return;
    wrap.style.width = `${host.offsetWidth * ratio}px`;
    wrap.style.height = `${host.offsetHeight * ratio}px`;
    wrap.style.transform = `scale(${1 / ratio})`;
  };
  syncWrapSize();
  const resizeTimer = window.setInterval(syncWrapSize, 450);
  window.addEventListener("resize", syncWrapSize);
  document.addEventListener("fullscreenchange", syncWrapSize);

  const innerCtrl =
    cfg.variant === "sao-roi"
      ? mountCanvas2dStars(wrap, cfg, initialPaused, true)
      : cfg.variant === "sao-bang"
      ? mountWebglMeteor(wrap, cfg, initialPaused)
      : mountWebglNebula(
          wrap,
          cfg,
          initialPaused,
          cfg.variant === "troi-sao" ? "nightsky" : "galaxy"
        );

  return {
    setPaused: (next) => innerCtrl.setPaused(next),
    beat: () => innerCtrl.beat(),
    dispose: () => {
      window.clearInterval(resizeTimer);
      window.removeEventListener("resize", syncWrapSize);
      document.removeEventListener("fullscreenchange", syncWrapSize);
      innerCtrl.dispose();
      wrap.remove();
    },
  };
}

let measureCtx: CanvasRenderingContext2D | null = null;
let fontsListenerAttached = false;

/**
 * Fits `[data-fit-lines]` LED text boxes cleanly inside their container width.
 */
export function fitLedTextIn(root: ParentNode): void {
  if (typeof document === "undefined") return;
  if (!fontsListenerAttached && document.fonts?.addEventListener) {
    fontsListenerAttached = true;
    document.fonts.addEventListener("loadingdone", () => fitLedTextIn(document));
  }

  root.querySelectorAll<HTMLElement>("[data-fit-lines]").forEach((box) => {
    const content = box.querySelector<HTMLElement>(".pack-text-box__content");
    if (!content) return;

    const runFit = () => {
      const targetLines = Number(box.dataset.fitLines);
      const baseSize = Number(box.dataset.fitSize);
      const maxWidth = 0.97 * Number.parseFloat(box.style.width || "0");
      if (!(targetLines > 0) || !(baseSize > 0) || !(maxWidth > 0)) return;
      if (!measureCtx) {
        measureCtx = document.createElement("canvas").getContext("2d");
      }
      const ctx = measureCtx;
      if (!ctx) return;

      const { fontStyle, fontWeight, fontFamily, letterSpacing, textTransform } = content.style;
      const spacing = Number.parseFloat(letterSpacing) || 0;
      const tpl = document.createElement("template");
      tpl.innerHTML = content.innerHTML.replace(/<br\s*\/?>|<\/(?:div|p)>/gi, "\n");
      const lines = (tpl.content.textContent ?? "")
        .split("\n")
        .map((l) => (textTransform === "uppercase" ? l.toUpperCase() : l).trim())
        .filter(Boolean);
      const maxAllowed = Math.max(targetLines, lines.length);

      const fitsAt = (sz: number) => {
        ctx.font = `${fontStyle || "normal"} ${fontWeight || "normal"} ${sz}px ${fontFamily || "sans-serif"}`;
        const wOf = (s: string) => ctx.measureText(s).width + spacing * s.length;
        let used = 0;
        for (const para of lines) {
          used += 1;
          let cur = "";
          for (const word of para.split(/\s+/)) {
            if (wOf(word) > maxWidth) return false;
            const candidate = cur ? `${cur} ${word}` : word;
            if (wOf(candidate) <= maxWidth) cur = candidate;
            else {
              used += 1;
              cur = word;
            }
          }
        }
        return used <= maxAllowed;
      };

      let finalSize = baseSize;
      if (!fitsAt(baseSize)) {
        let lo = Math.min(baseSize, 0.02 * maxWidth);
        let hi = baseSize;
        for (let i = 0; i < 10; i++) {
          const mid = (lo + hi) / 2;
          if (fitsAt(mid)) lo = mid;
          else hi = mid;
        }
        finalSize = Math.floor(10 * lo) / 10;
      }
      content.style.fontSize = `${finalSize}px`;
      const fitLh = Number(box.dataset.fitLh);
      if (maxAllowed === 1 && fitLh > 0) {
        content.style.lineHeight = finalSize === baseSize ? String(fitLh) : `${baseSize * fitLh}px`;
      }
    };

    const ff = content.style.fontFamily;
    if (ff && document.fonts?.load) {
      const { fontStyle, fontWeight } = content.style;
      document.fonts
        .load(`${fontStyle || "normal"} ${fontWeight || "normal"} 16px ${ff}`, content.textContent || undefined)
        .catch(() => {})
        .then(runFit);
    } else {
      runFit();
    }
  });
}

/**
 * Replays finite CSS animations (e.g. split-text entrance) inside the active slide/LED page.
 */
export function restartPageCssAnimations(root: ParentNode, pageIndex: number): void {
  const page = root.querySelector<HTMLElement>(`[data-page-index="${pageIndex}"]`);
  if (!page || typeof page.getAnimations !== "function" || typeof CSSAnimation === "undefined") return;
  for (const anim of page.getAnimations({ subtree: true })) {
    if (!(anim instanceof CSSAnimation)) continue;
    const target = (anim.effect as KeyframeEffect | null)?.target as HTMLElement | null;
    if (!target || target === page || target.classList.contains("pack-page-container__inner")) continue;
    const iters = anim.effect?.getComputedTiming().iterations;
    if (iters !== Infinity) {
      try {
        anim.currentTime = 0;
        anim.play();
      } catch {
        // ignore animation reset errors on unmounted nodes
      }
    }
  }
}
