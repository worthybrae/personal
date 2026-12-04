// The lava lamp from the Claude Code backdrop mod, as a WebGL 1 shader. The
// lamp is worked out once per big pixel in a small canvas the page blows up
// with hard edges, shaded from two palettes with 4×4 ordered dithering. The
// blobs' paths are worked out here on the clock in double precision and
// handed to the shader, so the GPU only draws.

/** How many CSS pixels a side each big pixel is. */
export const PIXEL = 2;

/** How fast the wax moves, as a multiple of the mod's idle pace: a visit is shorter than a chat. */
const PACE = 2;

// Per blob: middle x (0 to 1 across), how far it sways, how fast it rises
// and sinks (radians a second), and where in that cycle it starts.
const PATH = [
  [0.08, 0.04, 0.05, 0.0],
  [0.2, 0.05, 0.037, 2.1],
  [0.33, 0.03, 0.061, 4.0],
  [0.5, 0.06, 0.043, 1.2],
  [0.66, 0.04, 0.055, 5.3],
  [0.8, 0.05, 0.034, 3.1],
  [0.92, 0.04, 0.047, 0.6],
  [0.27, 0.07, 0.029, 5.9],
] as const;
// Per blob: its size (a share of the height), how fast it sways, where its
// sway starts, and which wax it is (1 the top's, 0 the bottom's).
const BODY = [
  [0.1, 0.11, 0.0, 1],
  [0.13, 0.07, 1.7, 0],
  [0.085, 0.13, 3.3, 0],
  [0.11, 0.09, 4.4, 1],
  [0.09, 0.12, 2.2, 0],
  [0.14, 0.06, 5.1, 1],
  [0.095, 0.1, 0.9, 1],
  [0.08, 0.14, 3.8, 0],
] as const;

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** What the shader needs for one frame: each blob as x, y, size and wax, and the layers' wave phases. */
export interface Frame {
  blobs: Float32Array;
  waves: [number, number, number, number];
  marble: [number, number];
}

/** The lamp at `seconds` on the clock, with the waxes `mixed` (0 apart, 1 mixed), for a canvas `aspect` wide per unit high. */
export function frameAt(seconds: number, mixed: number, aspect: number): Frame {
  const t = seconds * PACE;
  // the two waxes start apart, each in its own half of the lamp, and range
  // further as they mix, until every blob roams the whole lamp
  const reach = mix(0.28, 0.68, mixed);
  const blobs = new Float32Array(32);
  for (let i = 0; i < 8; i++) {
    const [px, sway, rise, phase] = PATH[i];
    const [r, swaySpeed, swayPhase, wax] = BODY[i];
    const home = mix(mix(0.16, 0.8, wax), 0.48, mixed);
    blobs[i * 4] = (px + sway * Math.sin(t * swaySpeed + swayPhase)) * aspect;
    blobs[i * 4 + 1] = home - reach * Math.cos(t * rise + phase);
    blobs[i * 4 + 2] = r;
    blobs[i * 4 + 3] = wax;
  }
  const wrap = (x: number) => x % TAU;
  return {
    blobs,
    waves: [wrap(t * 0.2), wrap(t * 0.13), wrap(t * 0.17), wrap(t * 0.11)],
    marble: [wrap(t * 0.07), wrap(t * 0.06)],
  };
}

export const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform vec4 uBlob[8];
uniform vec4 uWave;
uniform vec2 uMarble;
uniform float uMixed;
uniform vec3 uTop[10];
uniform vec3 uBottom[10];
uniform vec3 uRoom;

// a level from 0 to 1 as one of ten palette steps, dithered between steps
float level(float t, float d) { return min(floor(clamp(t, 0.0, 1.0) * 9.0 + d), 9.0); }

vec3 shade(bool top, float l) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 10; i++) {
    if (float(i) == l) c = top ? uTop[i] : uBottom[i];
  }
  return c;
}

// the 4×4 ordered-dither threshold for a cell, 0 to 1
float bayer(vec2 cell) {
  vec2 a = mod(cell, 2.0);
  vec2 b = mod(floor(cell / 2.0), 2.0);
  float hi = 2.0 * a.x + 3.0 * a.y - 4.0 * a.x * a.y;
  float lo = 2.0 * b.x + 3.0 * b.y - 4.0 * b.x * b.y;
  return (4.0 * hi + lo + 0.5) / 16.0;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uSize;
  float aspect = uSize.x / max(uSize.y, 1.0);
  vec2 q = vec2(uv.x * aspect, uv.y);
  float f = 0.0;
  // how high each point sits within its own blob, -1 at the foot to 1 at the crown
  float up = 0.0;
  // how much of the top's wax is here: the nearest wax wins
  float topWax = 0.0;
  float near = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 b = uBlob[i];
    // a rising blob is drawn out tall, as warm wax is
    vec2 d = vec2((q.x - b.x) * 1.15, (q.y - b.y) * 0.8);
    float fi = b.z * b.z / max(dot(d, d), 0.0001);
    f += fi;
    up += fi * clamp((q.y - b.y) / b.z, -1.6, 1.6);
    float wi = fi * fi * fi;
    near += wi;
    topWax += wi * b.w;
  }
  // the bottom's wax pooled at the foot and the top's gathered along the top
  float swell = 0.04 * sin(uv.x * 7.0 + uWave.x) + 0.025 * sin(uv.x * 13.0 - uWave.y);
  float pool = 1.3 * exp(-(uv.y - swell) * 15.0);
  float sway = 0.035 * sin(uv.x * 6.0 - uWave.z + 1.3) + 0.02 * sin(uv.x * 11.0 + uWave.w);
  float cap = 1.3 * exp(-(1.0 - uv.y - sway) * 15.0);
  f += pool + cap;
  up = (up - 0.6 * pool - 0.3 * cap) / max(f, 0.0001);
  // as they mix each layer is marbled with the other wax, up to half
  float marble = 0.5 * uMixed;
  float poolW = pool * pool * pool;
  float capW = cap * cap * cap;
  topWax = (topWax + poolW * marble * (0.5 + 0.5 * sin(uv.x * 9.0 + uMarble.x))
    + capW * (1.0 - marble * (0.5 + 0.5 * sin(uv.x * 8.0 - uMarble.y + 2.0))))
    / max(near + poolW + capW, 0.000001);
  f = clamp(f, 0.0, 16.0);

  if (f < 1.0) {
    // the liquid: one flat shade
    gl_FragColor = vec4(uRoom, 1.0);
    return;
  }
  float th = bayer(cell);
  float d = 0.5 + (th - 0.5) * 0.6;
  // solid wax lit from the bulb below: brightest at each blob's foot, deeper
  // toward its crown and at its sides; hotter near the pool, cooler up top
  float side = 1.0 - smoothstep(1.0, 2.6, f);
  float tone = 0.6 - 0.14 * up - 0.2 * side + 0.2 * exp(-uv.y * 3.5) - 0.12 * clamp(uv.y, 0.0, 1.0);
  gl_FragColor = vec4(shade(th <= topWax, level(tone, d)), 1.0);
}
`;
