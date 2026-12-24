// Three Earths meet. Two crash and one of them breaks up, then the last two crash and one is left.
// Everything is a function of the clock, so the scene looks the same at any frame rate.

const FIRST = 2.3; // seconds until the first crash
const SECOND = 5.7;
export const REVEAL_AT = 9.0; // the inner screen starts to show through

const VERTEX_HEAD = `#version 300 es
precision highp float;
uniform mat4 camera;
uniform float time;
`;

const NOISE = `
uniform highp sampler3D noise;
// Smooth noise, about five bumps per unit
float bumps(vec3 p) {
  p = p * 5.0 - 0.5;
  vec3 f = fract(p);
  return texture(noise, (floor(p) + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0).r;
}
float fbm(vec3 p) {
  return bumps(p) * 0.52 + bumps(p * 2.03 + 0.3) * 0.27 + bumps(p * 4.1 + 0.7) * 0.14 + bumps(p * 8.3 + 0.1) * 0.07;
}
vec3 fire(float h) {
  return vec3(1.0, 0.24, 0.035) * h * 1.6 + vec3(1.0, 0.62, 0.22) * h * h * 1.8 + vec3(0.9, 0.9, 0.8) * pow(h, 5.0) * 2.0;
}
`;

const LIGHT = `
uniform vec3 eye;
uniform vec4 blast;
const vec3 SUN = vec3(-0.737, 0.42, 0.529);
vec3 lit(vec3 n, vec3 p) {
  vec3 away = blast.xyz - p;
  float d = dot(away, away);
  vec3 light = vec3(1.0, 0.96, 0.9) * 2.1 * smoothstep(-0.08, 1.0, dot(n, SUN));
  light += vec3(0.05, 0.3, 0.17) * (0.35 + 0.65 * max(dot(n, vec3(0.75, 0.2, -0.6)), 0.0));
  return light + vec3(1.0, 0.45, 0.16) * blast.w * max(dot(n, normalize(away)) * 0.8 + 0.2, 0.0) / (0.25 + d);
}
`;

// The outside of an Earth: land, sea, drifting clouds and a thin blue haze towards the edge
const EARTH = `
uniform sampler2D day, clouds;
uniform float spin;
vec2 onMap(vec3 d) {
  float a = atan(-d.z, d.x) / 6.2831853;
  float b = fract(a + 1.0) ;
  float c = fract(a + 0.5) - 0.5;
  // Two versions of the longitude, so that no seam shows where one of them wraps around
  return vec2((fwidth(b) < fwidth(c) + 0.0001 ? b : c) + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.1415927);
}
vec3 earth(vec3 d, vec3 n, vec3 p) {
  vec2 uv = onMap(d);
  vec3 land = texture(day, uv).rgb;
  land *= land;
  float sea = smoothstep(0.0, 0.035, land.b - land.r * 1.15);
  float cloud = texture(clouds, uv + vec2(time * 0.002, 0.0)).r;
  float shade = texture(clouds, uv + vec2(time * 0.002 + 0.004, -0.004)).r;
  vec3 view = normalize(eye - p), light = lit(n, p);
  vec3 c = mix(land * 1.25, land * 0.9 + vec3(0.002, 0.012, 0.03), sea) * (1.0 - shade * 0.45);
  c = mix(c, vec3(0.8), cloud * 0.92) * light;
  float glint = pow(max(dot(n, normalize(SUN + view)), 0.0), 70.0);
  c += vec3(1.0, 0.9, 0.75) * glint * sea * (1.0 - cloud) * 0.9;
  float edge = pow(1.0 - max(dot(n, view), 0.0), 3.0);
  return c + vec3(0.16, 0.42, 0.95) * edge * smoothstep(-0.25, 0.6, dot(n, SUN)) * 0.8;
}
`;

const PLANET_VERTEX = `${VERTEX_HEAD}
in vec3 point;
uniform vec3 centre;
uniform mat3 turn;
uniform vec4 scar;
uniform float size, dent;
out vec3 place, normal, map;
void main() {
  map = point;
  normal = turn * point;
  float near = dot(normal, scar.xyz);
  place = centre + normal * size * (1.0 - dent * smoothstep(0.72, 1.0, near));
  gl_Position = camera * vec4(place, 1.0);
}`;

const PLANET_FRAGMENT = `#version 300 es
precision highp float;
uniform float time, size;
uniform vec4 scar;
in vec3 place, normal, map;
out vec4 colour;
${NOISE}${LIGHT}${EARTH}
void main() {
  vec3 n = normalize(normal);
  vec3 c = earth(normalize(map), n, place);
  // The scar: melted in the middle, with glowing cracks running out of it
  float near = acos(clamp(dot(n, scar.xyz), -1.0, 1.0));
  float rough = fbm(map * 1.3);
  float melted = 1.0 - smoothstep(0.1, 0.62, near + (rough - 0.5) * 0.9);
  float veins = 1.0 - smoothstep(0.0, 0.045, abs(fbm(map * 0.8 + 0.37) - 0.5));
  veins *= 1.0 - smoothstep(0.35, 1.5, near);
  float crust = smoothstep(0.42, 0.62, fbm(map * 2.4 + 0.1));
  c = mix(c, c * 0.12, clamp((melted * 1.2 + veins * 0.5) * min(scar.w * 2.0, 1.0), 0.0, 0.95));
  float heat = melted * mix(1.0, 0.25, crust * (1.0 - scar.w * 0.6)) + veins * 0.7;
  c += fire(clamp(heat * scar.w, 0.0, 1.15));
  colour = vec4(c, 1.0);
}`;

const AIR_FRAGMENT = `#version 300 es
precision highp float;
uniform float size;
uniform vec3 centre;
in vec3 place, normal, map;
out vec4 colour;
${LIGHT}
void main() {
  vec3 ray = normalize(place - eye), to = centre - eye;
  float miss = length(to - ray * dot(to, ray));
  float glow = pow(clamp(1.0 - (miss - 1.0) / 0.13, 0.0, 1.0), 3.0);
  vec3 out_ = normalize(eye + ray * dot(to, ray) - centre);
  float sun = smoothstep(-0.45, 0.8, dot(out_, SUN));
  colour = vec4(vec3(0.09, 0.32, 0.85) * glow * (sun * 0.6 + 0.03), 0.0);
}`;

const SHARD_VERTEX = `${VERTEX_HEAD}
in vec3 point, middle, seed;
in vec2 info;
uniform vec3 centre;
uniform mat3 facing, turn;
uniform float age;
out vec3 place, normal, map, rock;
out vec2 kind;
out float since;
mat3 around(vec3 a, float t) {
  float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.x*a.z-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.x*a.z+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c);
}
void main() {
  // The crash is at +z. The break runs from there round to the far side.
  vec3 out_ = normalize(middle);
  float far = acos(clamp(out_.z, -1.0, 1.0)) / 3.1415927;
  since = age - far * 0.62;
  float t = max(since, 0.0), close = 1.0 - far;
  float travel = (1.0 - exp(-0.5 * t)) / 0.5;
  vec3 speed = out_ * (0.28 + 0.5 * seed.x + close * close * 1.1);
  speed.xy += normalize(out_.xy + 0.001) * close * (0.35 + 0.6 * seed.y);
  speed.z -= 0.3 + 0.25 * seed.z;
  mat3 roll = around(normalize(seed - 0.5), (seed.x * 1.6 + 0.35) * travel * (0.5 + close));
  float shrink = 1.0 - smoothstep(1.7, 3.4, t + seed.y * 0.5);
  vec3 p = middle + roll * (point - middle) * shrink + speed * travel;
  normal = facing * roll * normalize(point);
  map = transpose(turn) * facing * normalize(point);
  rock = point;
  kind = info;
  place = centre + facing * p;
  gl_Position = camera * vec4(place, 1.0);
}`;

const SHARD_FRAGMENT = `#version 300 es
precision highp float;
uniform float time;
in vec3 place, normal, map, rock;
in vec2 kind;
in float since;
out vec4 colour;
${NOISE}${LIGHT}${EARTH}
void main() {
  float cool = exp(-max(since, 0.0) * 0.95);
  float rough = fbm(rock * 1.6);
  vec3 c;
  if (kind.x < 0.001) {
    c = earth(normalize(map), normalize(normal), place);
    float open = smoothstep(-0.16, 0.05, since);
    float rim = smoothstep(0.55, 1.0, kind.y + (rough - 0.5) * 0.7);
    c = mix(c, c * 0.25, rim * open);
    c += fire(rim * open * (0.12 + 0.68 * cool));
  } else {
    vec3 n = normalize(cross(dFdx(place), dFdy(place)));
    n = normalize(n + (vec3(rough, fbm(rock * 1.6 + 0.4), fbm(rock * 1.6 + 0.8)) - 0.5) * 0.9);
    c = mix(vec3(0.018, 0.015, 0.015), vec3(0.085, 0.066, 0.056), smoothstep(0.3, 0.7, rough)) * lit(n, place);
    float seam = 1.0 - smoothstep(0.0, 0.07, abs(fbm(rock * 1.1 + 0.2) - 0.5));
    float pools = smoothstep(0.5, 0.72, fbm(rock * 0.9 + 0.6)) * kind.x;
    c += fire(clamp((seam * (0.22 + kind.x * 0.5) + pools * 0.85 + kind.x * 0.16) * (0.14 + 0.7 * cool), 0.0, 0.95));
  }
  colour = vec4(c, 1.0);
}`;

const ROCK_VERTEX = `${VERTEX_HEAD}
in vec3 point;
in vec4 seed;
uniform vec3 centre;
uniform mat3 facing;
uniform float age;
out vec3 place;
out float heat;
void main() {
  float a = seed.x * 6.2831853, t = max(age - seed.w * 0.35, 0.0);
  float lean = seed.y * seed.y * 1.5 - 0.35;
  vec3 way = normalize(vec3(cos(a), sin(a), -lean));
  float quick = 0.35 + 2.6 * seed.z * seed.z;
  vec3 p = vec3(0.0, 0.0, 0.95) + way * (0.25 + quick * (1.0 - exp(-0.7 * t)) / 0.7);
  float spin = t * (2.0 + seed.w * 5.0) + seed.x * 40.0;
  vec3 q = point * vec3(1.0, 0.6 + seed.y * 0.5, 0.7);
  q.xy = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q.xy;
  q.yz = mat2(cos(spin * 0.7), sin(spin * 0.7), -sin(spin * 0.7), cos(spin * 0.7)) * q.yz;
  float big = (0.008 + 0.045 * pow(fract(seed.w * 7.3), 4.0) + 0.11 * step(0.965, fract(seed.w * 31.7))) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(1.6, 3.2, t));
  place = centre + facing * (p + q * big);
  heat = exp(-t * (0.7 + seed.y));
  gl_Position = camera * vec4(place, 1.0);
}`;

const ROCK_FRAGMENT = `#version 300 es
precision highp float;
in vec3 place;
in float heat;
out vec4 colour;
${NOISE}${LIGHT}
void main() {
  vec3 n = normalize(cross(dFdx(place), dFdy(place)));
  colour = vec4(vec3(0.075, 0.058, 0.05) * lit(n, place) + fire(heat), 1.0);
}`;

// Fire that turns into dust
const DUST_VERTEX = `${VERTEX_HEAD}
in vec2 corner;
in vec4 seed;
uniform vec3 centre, right, up;
uniform mat3 facing;
uniform float age;
out vec2 at;
out float life;
out vec3 drift;
void main() {
  float t = age - seed.w * seed.w * 0.7, long_ = 1.1 + seed.z * 1.7;
  life = t / long_;
  float a = seed.x * 6.2831853, travel = (1.0 - exp(-1.3 * max(t, 0.0))) / 1.3;
  vec3 way = vec3(cos(a) * 1.25, sin(a) * 1.25, 0.25 - seed.y * 1.7);
  vec3 p = vec3(0.0, 0.0, 0.85 - seed.y * 0.6) + way * (0.2 + travel * (0.3 + 1.1 * seed.z));
  float size = life < 0.0 || life > 1.0 ? 0.0 : (0.3 + 0.35 * seed.y) + 0.95 * travel;
  at = corner;
  drift = vec3(seed.xy * 6.0, seed.z * 3.0 + t * 0.16);
  gl_Position = camera * vec4(centre + facing * p + (right * corner.x + up * corner.y) * size, 1.0);
}`;

const DUST_FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
in float life;
in vec3 drift;
out vec4 colour;
${NOISE}
void main() {
  float r = length(at);
  if (r > 1.0) discard;
  float body = fbm(vec3(at * 0.62, 0.0) + drift);
  float thick = smoothstep(0.0, 0.5, body * 1.7 - 0.3 - r * 0.75 - life * 0.2) * smoothstep(1.0, 0.6, r) * smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.45, 1.0, life));
  float heat = clamp((1.0 - life * 1.9) * (0.4 + body) * (1.15 - r * 0.6), 0.0, 1.0);
  vec3 dust = mix(vec3(0.1, 0.075, 0.06), vec3(0.04, 0.075, 0.065), life);
  colour = vec4((dust * 0.8 + fire(heat) * 0.55) * thick, thick * mix(0.7, 0.15, heat));
}`;

const SPARK_VERTEX = `${VERTEX_HEAD}
in vec4 seed;
uniform vec3 centre;
uniform mat3 facing;
uniform float age, pixels;
out float bright;
void main() {
  float a = seed.x * 6.2831853, t = age - seed.w * 0.12;
  vec3 way = normalize(vec3(cos(a), sin(a), 0.5 - seed.y * 1.3));
  vec3 p = vec3(0.0, 0.0, 0.95) + way * (0.2 + (0.4 + 4.6 * seed.z * seed.z) * (1.0 - exp(-0.9 * max(t, 0.0))) / 0.9);
  bright = t < 0.0 ? 0.0 : exp(-t * (0.9 + seed.y * 1.6));
  gl_Position = camera * vec4(centre + facing * p, 1.0);
  gl_PointSize = max(pixels * (0.012 + 0.02 * seed.w * seed.w) / gl_Position.w * 1.7, 1.0);
}`;

const SPARK_FRAGMENT = `#version 300 es
precision highp float;
in float bright;
out vec4 colour;
${NOISE}
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  colour = vec4(fire(bright) * smoothstep(1.0, 0.1, r) * 1.4, 0.0);
}`;

const FULL_VERTEX = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() { uv = corner * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }`;

// Space behind the planets, painted once
const SPACE_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 shape;
in vec2 uv;
out vec4 colour;
${NOISE}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 p = (uv - 0.5) * shape;
  vec3 q = vec3(p * 0.42, 0.3);
  vec3 bend = vec3(fbm(q + 0.2), fbm(q + 0.6), 0.0) - 0.5;
  float cloud = smoothstep(0.42, 0.8, fbm(q + bend * 0.5));
  float thin = smoothstep(0.4, 0.75, fbm(q * 1.6 + bend * 0.7 + 0.45));
  vec3 c = vec3(0.001, 0.004, 0.006) + vec3(0.006, 0.075, 0.042) * cloud + vec3(0.01, 0.05, 0.085) * thin * 0.8;
  for (int i = 0; i < 3; i++) {
    float grid = 26.0 + float(i) * 22.0;
    vec2 cell = floor(p * grid), in_ = fract(p * grid) - 0.5;
    float h = hash(cell + float(i) * 17.0);
    vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
    float star = step(0.955, h) * smoothstep(0.16 + 0.1 * fract(h * 91.0), 0.0, length(in_ - off * 0.6));
    c += star * mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.9, 0.75), fract(h * 57.0)) * (0.15 + 1.1 * pow(fract(h * 331.0), 4.0));
  }
  colour = vec4(c, 1.0);
}`;

const COPY_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec2 move;
in vec2 uv;
out vec4 colour;
void main() { colour = vec4(texture(picture, (uv - 0.5) * 0.94 + 0.5 + move).rgb, 1.0); }`;

const BLUR_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec2 texel;
uniform float keep;
in vec2 uv;
out vec4 colour;
void main() {
  vec3 c = texture(picture, uv).rgb * 4.0;
  c += texture(picture, uv + texel * vec2(1.0, 1.0)).rgb + texture(picture, uv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture(picture, uv + texel * vec2(1.0, -1.0)).rgb + texture(picture, uv + texel * vec2(-1.0, -1.0)).rgb;
  c /= 8.0;
  if (keep > 0.0) c = min(c, 6.0) * smoothstep(0.9, 2.2, max(c.r, max(c.g, c.b)));
  colour = vec4(c, 1.0);
}`;

const FINAL_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture, near, wide;
uniform float flash, fade, time;
uniform vec2 shape, spot;
in vec2 uv;
out vec4 colour;
void main() {
  vec3 c = texture(picture, uv).rgb + texture(near, uv).rgb * 0.3 + texture(wide, uv).rgb * 0.5;
  vec2 p = (uv - 0.5) * shape;
  c *= 1.0 - 0.45 * smoothstep(0.3, 1.0, length(uv - 0.5) * 1.35);
  p -= spot * shape;
  c += vec3(1.0, 0.72, 0.45) * flash * (0.06 + 1.6 * exp(-dot(p, p) * 9.0 / min(shape.x * shape.x, 1.0)));
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
  colour = vec4(c * fade, 1.0);
}`;

// ---------------------------------------------------------------- small vector helpers

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return a.map(v => v / l); };
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Columns of a rotation that turns +z towards the given direction
const facingTo = (z) => { const x = unit(cross([0.2, 1, 0.1], z)); return [...x, ...cross(z, x), ...z]; };

// Leaning globe that turns around its own axis
const globe = (angle, lean) => {
  const [c, s, cl, sl] = [Math.cos(angle), Math.sin(angle), Math.cos(lean), Math.sin(lean)];
  return [c * cl, c * sl, -s, -sl, cl, 0, s * cl, s * sl, c];
};

const cameraMatrix = (eye, target, roll, tan, aspect) => {
  const z = unit(add(eye, target, -1)), x = unit(cross([Math.sin(roll), Math.cos(roll), 0], z)), y = cross(z, x);
  const near = 0.5, far = 60, f = 1 / tan, k = (far + near) / (near - far), m = (2 * far * near) / (near - far);
  const view = [[...x, -dot(x, eye)], [...y, -dot(y, eye)], [...z, -dot(z, eye)]];
  const matrix = [];
  for (let i = 0; i < 4; i++) matrix.push(view[0][i] * f / aspect, view[1][i] * f, view[2][i] * k + (i === 3 ? m : 0), -view[2][i]);
  return { matrix, x, y };
};

// ---------------------------------------------------------------- shapes

const createRandom = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const ball = (levels) => {
  const g = (1 + Math.sqrt(5)) / 2;
  const points = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let level = 0; level < levels; level++) {
    const halves = new Map();
    const half = (a, b) => {
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      if (!halves.has(key)) halves.set(key, points.push(unit(mix(points[a], points[b], 0.5))) - 1);
      return halves.get(key);
    };
    faces = faces.flatMap(([a, b, c]) => {
      const [x, y, z] = [half(a, b), half(b, c), half(c, a)];
      return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]];
    });
  }
  return { points, faces };
};

// Cuts a globe into thick pieces, small ones around the crash at +z and larger ones behind it
const shardMesh = () => {
  const random = createRandom(4211);
  const { points: even, faces } = ball(4);
  // Uneven triangles make ragged edges instead of saw teeth
  const points = even.map(p => unit(p.map(v => v + (random() - 0.5) * 0.055)));
  const seeds = Array.from({ length: 190 }, () => {
    const z = 1 - 2 * Math.pow(random(), 1.7), a = random() * 2 * Math.PI, r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z];
  });
  const owner = faces.map(face => {
    const middle = unit(add(add(points[face[0]], points[face[1]]), points[face[2]]));
    let best = 0, score = -2;
    seeds.forEach((seed, i) => { const s = dot(seed, middle); if (s > score) { score = s; best = i; } });
    return best;
  });
  const beside = new Map();
  faces.forEach((face, f) => face.forEach((a, i) => beside.set(a * 65536 + face[(i + 1) % 3], f)));
  const touching = points.map(() => new Set());
  faces.forEach((face, f) => face.forEach(a => touching[a].add(owner[f])));

  const pieces = seeds.map(seed => ({ depth: 0.3 + random() * 0.35, middle: seed.map(v => v * 0.82), seed: [random(), random(), random()] }));
  const wobble = points.map(() => [random() - 0.5, random() - 0.5, random() - 0.5]);
  const data = [];
  const put = (p, deep, rim, piece) => data.push(...p, ...piece.middle, ...piece.seed, deep, rim);
  faces.forEach((face, f) => {
    const piece = pieces[owner[f]];
    const outer = (i) => points[i];
    const inner = (i) => points[i].map((v, k) => v * piece.depth + wobble[i][k] * 0.2);
    const wall = (i) => points[i].map((v, k) => v * (piece.depth * 0.45 + 0.55) + wobble[i][k] * 0.12);
    face.forEach(i => put(outer(i), 0, touching[i].size > 1 ? 1 : 0, piece));
    [...face].reverse().forEach(i => put(inner(i), 1, 0, piece));
    face.forEach((a, i) => {
      const b = face[(i + 1) % 3];
      if (owner[beside.get(b * 65536 + a)] === owner[f]) return;
      [[outer, 0.05, wall, 0.4], [wall, 0.4, inner, 1]].forEach(([high, h, low, l]) => {
        [[high, a, h], [low, a, l], [high, b, h], [high, b, h], [low, a, l], [low, b, l]].forEach(([at, i_, deep]) => put(at(i_), deep, 1, piece));
      });
    });
  });
  return new Float32Array(data);
};

// ---------------------------------------------------------------- where everything is at a given time

const AXIS_1 = unit([1, 0.16, 0.12]);
const AXIS_2 = unit([0.62, 0.6, -0.32]);
const MEET_1 = [-0.55, -0.15, 0];
const MEET_2 = [0.05, 0, 0];
const TOUCH = 0.94;

const stageAt = (t) => {
  const s1 = Math.max(FIRST - t, 0), u1 = Math.max(t - FIRST, 0), s2 = Math.max(SECOND - t, 0), u2 = Math.max(t - SECOND, 0);
  const pull = (s) => 0.72 * Math.pow(s, 0.8);
  const a1 = add(MEET_1, AXIS_1, -TOUCH), a2 = add(MEET_2, AXIS_2, -TOUCH);
  let a = add(add(MEET_1, AXIS_1, -TOUCH - pull(s1)), [0, -0.07, 0.05], s1 * s1);
  if (t > FIRST) {
    // Pushes on through the wreck, then is pulled towards the third Earth
    const k = u1 / (SECOND - FIRST), slide = add(a1, AXIS_1, 0.75 * (1 - Math.exp(-2 * u1)));
    a = mix(slide, a2, k * k * k * (k * (k * 6 - 15) + 10));
  }
  const b = add(add(MEET_1, AXIS_1, TOUCH + pull(s1) * 1.05), [0, 0.09, -0.05], s1 * s1);
  const c2 = add(MEET_2, AXIS_2, TOUCH);
  const c = t < SECOND
    ? add(add(c2, AXIS_2, 0.62 * Math.pow(s2, 0.85)), [-0.11, -0.02, -0.17], s2 * s2)
    : mix(add(c2, AXIS_2, -0.5 * (1 - Math.exp(-1.8 * u2))), [0, 0, 0], smooth(0.3, 3.0, u2));
  return { a, b, c, s1, u1, s2, u2 };
};

// ---------------------------------------------------------------- drawing

const createProgram = (gl, vertex, fragment) => {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Planet shader failed: ${gl.getProgramInfoLog(program)}`);
  const places = {};
  const at = (name) => (places[name] ??= gl.getUniformLocation(program, name));
  const set = (values) => Object.entries(values).forEach(([name, value]) => {
    if (typeof value === 'number') gl.uniform1f(at(name), value);
    else if (value.length === 9) gl.uniformMatrix3fv(at(name), false, value);
    else if (value.length === 16) gl.uniformMatrix4fv(at(name), false, value);
    else gl[`uniform${value.length}fv`](at(name), value);
  });
  return { program, at, set };
};

export const startPlanetScene = (canvas, [dayImage, cloudImage], { onReady, onSlow }) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 is not available');
  const bright = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const format = bright ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const random = createRandom(977);

  const programs = {
    planet: createProgram(gl, PLANET_VERTEX, PLANET_FRAGMENT),
    air: createProgram(gl, PLANET_VERTEX, AIR_FRAGMENT),
    shard: createProgram(gl, SHARD_VERTEX, SHARD_FRAGMENT),
    rock: createProgram(gl, ROCK_VERTEX, ROCK_FRAGMENT),
    dust: createProgram(gl, DUST_VERTEX, DUST_FRAGMENT),
    spark: createProgram(gl, SPARK_VERTEX, SPARK_FRAGMENT),
    space: createProgram(gl, FULL_VERTEX, SPACE_FRAGMENT),
    copy: createProgram(gl, FULL_VERTEX, COPY_FRAGMENT),
    blur: createProgram(gl, FULL_VERTEX, BLUR_FRAGMENT),
    final: createProgram(gl, FULL_VERTEX, FINAL_FRAGMENT)
  };

  // buffers: [data, [[attribute, size]...], perInstance]
  const createShape = ({ program }, buffers, count, instances = 0) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    buffers.forEach(([data, fields, each]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const stride = fields.reduce((sum, [, size]) => sum + size, 0) * 4;
      let offset = 0;
      fields.forEach(([name, size]) => {
        const place = gl.getAttribLocation(program, name);
        if (place >= 0) {
          gl.enableVertexAttribArray(place);
          gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride, offset);
          gl.vertexAttribDivisor(place, each ? 1 : 0);
        }
        offset += size * 4;
      });
    });
    return { array, count, instances };
  };
  const render = ({ array, count, instances }, mode = gl.TRIANGLES) => {
    gl.bindVertexArray(array);
    if (instances) gl.drawArraysInstanced(mode, 0, count, instances);
    else gl.drawArrays(mode, 0, count);
  };
  const seeds = (n) => new Float32Array(Array.from({ length: n * 4 }, random));

  const globeMesh = ball(5);
  const globeData = new Float32Array(globeMesh.faces.flat().flatMap(i => globeMesh.points[i]));
  const shardData = shardMesh();
  const stone = ball(0);
  const stoneShape = stone.points.map(p => p.map(v => v * (0.65 + random() * 0.6)));
  const stoneData = new Float32Array(stone.faces.flat().flatMap(i => stoneShape[i]));
  const square = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const rocks = phone ? 700 : 1300, puffs = phone ? 34 : 52, sparks = phone ? 500 : 900;
  const shapes = {
    planet: createShape(programs.planet, [[globeData, [['point', 3]]]], globeData.length / 3),
    air: createShape(programs.air, [[globeData, [['point', 3]]]], globeData.length / 3),
    shard: createShape(programs.shard, [[shardData, [['point', 3], ['middle', 3], ['seed', 3], ['info', 2]]]], shardData.length / 11),
    rock: createShape(programs.rock, [[stoneData, [['point', 3]]], [seeds(rocks), [['seed', 4]], true]], stoneData.length / 3, rocks),
    dust: createShape(programs.dust, [[square, [['corner', 2]]], [seeds(puffs), [['seed', 4]], true]], 4, puffs),
    spark: createShape(programs.spark, [[seeds(sparks), [['seed', 4]]]], sparks)
  };
  ['space', 'copy', 'blur', 'final'].forEach(name => { shapes[name] = createShape(programs[name], [[square, [['corner', 2]]]], 4); });

  // Textures 0 to 2 stay bound for the whole scene. Unit 3 and up are for the picture itself.
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const wideFilter = gl.getExtension('EXT_texture_filter_anisotropic');
  [dayImage, cloudImage].forEach((image, unit_) => {
    gl.activeTexture(gl.TEXTURE0 + unit_);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (wideFilter) gl.texParameterf(gl.TEXTURE_2D, wideFilter.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  });
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 32768 }, () => random() * 256));
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE3);
  Object.values(programs).forEach(({ program, at }) => {
    gl.useProgram(program);
    [['day', 0], ['clouds', 1], ['noise', 2], ['picture', 3], ['near', 4], ['wide', 5]].forEach(([name, unit_]) => {
      const place = at(name);
      if (place) gl.uniform1i(place, unit_);
    });
  });

  const createTarget = (w, h, kind = format) => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, kind[0], w, h, 0, kind[1], kind[2], null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([key, value]) => gl.texParameteri(gl.TEXTURE_2D, key, value));
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame, w, h, drop: () => { gl.deleteTexture(texture); gl.deleteFramebuffer(frame); } };
  };

  let quality = 1, targets = null, space, w, h;
  const resize = () => {
    const { clientWidth: cw, clientHeight: ch } = canvas;
    const ratio = quality * Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((phone ? 1.1e6 : 2.1e6) / (cw * ch)));
    w = canvas.width = Math.max(Math.round(cw * ratio), 2);
    h = canvas.height = Math.max(Math.round(ch * ratio), 2);
    if (targets) {
      [targets.full, space, ...targets.steps].forEach(target => target.drop());
      targets.buffers.forEach(buffer => gl.deleteRenderbuffer(buffer));
      gl.deleteFramebuffer(targets.sharp);
    }
    gl.activeTexture(gl.TEXTURE3);
    // Smooth edges come from a multisampled buffer that is copied into a normal texture
    const [most = 0] = gl.getInternalformatParameter(gl.RENDERBUFFER, format[0], gl.SAMPLES) || [];
    const samples = Math.min(4, most);
    const sharp = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp);
    const buffers = [[format[0], gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([kind, slot]) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, kind, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
      return buffer;
    });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Planet scene cannot be drawn here');
    const steps = [2, 4, 8, 16, 32].map(by => createTarget(Math.max(Math.ceil(w / by), 1), Math.max(Math.ceil(h / by), 1)));
    targets = { sharp, buffers, full: createTarget(w, h), steps };
    space = createTarget(w, h);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(programs.space.program);
    programs.space.set({ shape: w > h ? [w / h, 1] : [1, h / w] });
    render(shapes.space, gl.TRIANGLE_STRIP);
  };

  const pass = (name, target, source, values) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.frame : null);
    gl.viewport(0, 0, target ? target.w : w, target ? target.h : h);
    gl.useProgram(programs[name].program);
    if (source) gl.bindTexture(gl.TEXTURE_2D, source.texture);
    programs[name].set(values);
    render(shapes[name], gl.TRIANGLE_STRIP);
  };

  const TAN = Math.tan(0.28);
  const draw = (t) => {
    const { a, b, c, s1, u1, s2, u2 } = stageAt(t);
    const aspect = w / h, tall = smooth(1.15, 0.75, aspect);
    // Phones held upright see the same scene turned on its side, so the crash runs along the screen
    const roll = -1.3 * tall;
    const pull = 1.42 - 0.42 * smooth(0, FIRST, t) + 0.12 * smooth(SECOND, SECOND + 3, t);
    const distance = Math.max(1.95, (1.95 - 0.2 * tall) / aspect) / TAN * pull * (1 - 0.12 * tall);
    const hit = (u) => (u > 0 ? Math.exp(-u * 3.2) : 0);
    const shake = (hit(u1) + hit(u2)) * 0.09;
    const look = mix([-0.25, 0.25, 0], [0, 0, 0], smooth(0, SECOND, t));
    const swing = -0.22 + 0.05 * t;
    const eye = [look[0] + Math.sin(swing) * distance + shake * Math.sin(t * 71), look[1] + 0.12 * distance * Math.cos(t * 0.2) + shake * Math.sin(t * 59 + 1), look[2] + Math.cos(swing) * distance];
    // On an upright phone the first two Earths sit left of the middle, so look a little that way
    const aside = tall * 0.34 * (1 - smooth(0.4, FIRST, t));
    const sideways = [-Math.cos(roll) * aside, Math.sin(roll) * aside, 0];
    const target = add(add(look, sideways), [shake * 0.6 * Math.sin(t * 83), shake * 0.6 * Math.cos(t * 67), 0]);
    const { matrix, x: right, y: up } = cameraMatrix(eye, target, roll, TAN, aspect);
    const glowing = (s, u) => (u > 0 ? 4.5 * Math.exp(-u * 1.9) : 1.6 * Math.exp(-s * 7));
    const second = t > SECOND - 0.7;
    const blast = second ? [...MEET_2, glowing(s2, u2)] : [...MEET_1, glowing(s1, u1)];
    const onScreen = ([x, y, z]) => {
      const row = (i) => matrix[i] * x + matrix[4 + i] * y + matrix[8 + i] * z + matrix[12 + i];
      return [row(0) / row(3) / 2, row(1) / row(3) / 2];
    };
    const common = { camera: matrix, time: t, eye, blast };

    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.sharp);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(programs.copy.program);
    gl.bindTexture(gl.TEXTURE_2D, space.texture);
    programs.copy.set({ move: [0.018 * Math.sin(swing * 1.5), 0.01 * Math.cos(t * 0.2)] });
    render(shapes.copy, gl.TRIANGLE_STRIP);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    const turns = { a: globe(0.4 + t * 0.16, 0.35), b: globe(2.5 - t * 0.13, -0.3), c: globe(-2.7 + t * 0.17, 0.4) };
    const heatUp = (s) => Math.exp(-s * 6) * 0.8;
    const planets = [];
    if (t < SECOND) {
      const [dir, warm] = t < SECOND - 0.6
        ? [AXIS_1, u1 > 0 ? Math.max(Math.exp(-u1 * 0.55) * 1.1, 0.12) * (1 - smooth(SECOND - 1.4, SECOND - 0.6, t)) : heatUp(s1)]
        : [AXIS_2, heatUp(s2)];
      planets.push({ centre: a, turn: turns.a, scar: [...dir, warm], dent: u1 > 0 ? 0.13 * (1 - smooth(SECOND - 1.4, SECOND - 0.6, t)) : 0 });
    }
    if (t < FIRST) planets.push({ centre: b, turn: turns.b, scar: [...AXIS_1.map(v => -v), heatUp(s1)], dent: 0 });
    // The last Earth heals until nothing of the crash is left
    const heal = 1 - smooth(0.9, 3.0, u2);
    planets.push({ centre: c, turn: turns.c, scar: [...AXIS_2.map(v => -v), u2 > 0 ? 1.1 * heal : heatUp(s2)], dent: u2 > 0 ? 0.13 * heal : 0 });

    gl.useProgram(programs.planet.program);
    programs.planet.set({ ...common, size: 1 });
    planets.forEach(planet => { programs.planet.set(planet); render(shapes.planet); });

    const crashes = [];
    if (u1 > 0 && u1 < 4.4) crashes.push({ age: u1, centre: add(b, AXIS_1, 0.1 * (1 - Math.exp(-u1))), facing: facingTo(AXIS_1.map(v => -v)), turn: globe(2.5 - FIRST * 0.13, -0.3) });
    if (u2 > 0) crashes.push({ age: u2, centre: add(MEET_2, AXIS_2, -TOUCH), facing: facingTo(AXIS_2), turn: globe(0.4 + SECOND * 0.16, 0.35) });

    gl.disable(gl.CULL_FACE);
    if (crashes.length) {
      ['shard', 'rock'].forEach(name => {
        gl.useProgram(programs[name].program);
        programs[name].set(common);
        crashes.forEach(({ age, centre, facing, turn }) => {
          programs[name].set(name === 'shard' ? { age, centre, facing, turn } : { age, centre, facing });
          render(shapes[name]);
        });
      });
    }

    // See-through things last: air, dust and sparks
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    gl.useProgram(programs.air.program);
    programs.air.set({ ...common, size: 1.14 });
    planets.forEach(({ centre, turn }) => { programs.air.set({ centre, turn, scar: [0, 0, 1, 0], dent: 0 }); render(shapes.air); });
    gl.cullFace(gl.BACK);
    gl.disable(gl.CULL_FACE);
    crashes.forEach(({ age, centre, facing }) => {
      gl.useProgram(programs.dust.program);
      programs.dust.set({ ...common, age, centre, facing, right, up });
      render(shapes.dust, gl.TRIANGLE_STRIP);
      gl.useProgram(programs.spark.program);
      programs.spark.set({ ...common, age, centre, facing, pixels: h / TAN / 2 });
      render(shapes.spark, gl.POINTS);
    });
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.sharp);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.full.frame);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);

    let from = targets.full;
    targets.steps.forEach((step, i) => {
      pass('blur', step, from, { texel: [1 / from.w, 1 / from.h], keep: i === 0 ? 1 : 0 });
      from = step;
    });
    [[4, gl.TEXTURE1 + 3, targets.steps[1]], [5, gl.TEXTURE1 + 4, targets.steps[4]]].forEach(([, slot, step]) => {
      gl.activeTexture(slot);
      gl.bindTexture(gl.TEXTURE_2D, step.texture);
    });
    gl.activeTexture(gl.TEXTURE3);
    const flash = (u) => (u > 0 ? 0.9 * Math.exp(-u * 5) : 0);
    pass('final', null, targets.full, { flash: flash(u1) + flash(u2), fade: smooth(0, 0.7, t), time: t % 1, shape: [aspect, 1], spot: onScreen(blast) });
    [gl.TEXTURE4, gl.TEXTURE5].forEach(slot => { gl.activeTexture(slot); gl.bindTexture(gl.TEXTURE_2D, null); });
    gl.activeTexture(gl.TEXTURE3);
  };

  let frame, start, last, slow = 0, drawn = 0;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    start ??= now;
    const gap = now - (last ?? now);
    last = now;
    if (++drawn > 5) slow = slow * 0.8 + Math.min(gap, 500) * 0.2;
    if (slow > 36 && quality > 0.4) {
      quality *= 0.72;
      slow = 0;
      drawn = 0;
      resize();
    } else if (slow > 140) {
      onSlow();
      return;
    }
    draw((now - start) / 1000);
    if (last === start) onReady();
  };

  resize();
  window.addEventListener('resize', resize);
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
};
