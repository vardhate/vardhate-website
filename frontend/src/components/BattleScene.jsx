import React, { useEffect, useRef } from 'react';
import { GROUP_TILES, LOOP_SECONDS, SCENES } from '../utils/battle-motion';

const MAX_PARTS = 34;
const COINS = 16;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;

// Resolves when the page has loaded and the browser has nothing more urgent to do
const whenSettled = () => new Promise((resolve) => {
  const idle = () => (window.requestIdleCallback ? window.requestIdleCallback(resolve, { timeout: 1500 }) : setTimeout(resolve, 200));
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
});

// Bends a fine grid over the picture. Each vertex adds up the movement of the parts it belongs to.
const LAYER_VERTEX = `#version 300 es
precision highp float;
in vec2 grid;
uniform vec2 size, view, offset, shift;
uniform float fit, time, tiles;
uniform int count;
uniform vec4 areas[${MAX_PARTS}], pivots[${MAX_PARTS}], amps[${MAX_PARTS}];
uniform sampler2D weights;
out vec2 uv;
void main() {
  uv = grid;
  vec2 p = grid * size, d = vec2(0.0);
  vec4 groups[${GROUP_TILES}];
  for (int i = 0; i < ${GROUP_TILES}; i++) {
    // Stay half a pixel inside the tile so that its neighbour does not bleed in
    float h = float(textureSize(weights, 0).y) / tiles;
    groups[i] = texture(weights, vec2(grid.x, (float(i) + clamp(grid.y, 0.5 / h, 1.0 - 0.5 / h)) / tiles));
  }
  for (int i = 0; i < count; i++) {
    int group = int(pivots[i].z), type = int(pivots[i].w);
    float w = groups[group / 3][group % 3];
    if (areas[i].z > 0.0) w *= 1.0 - smoothstep(0.45, 1.0, length((p - areas[i].xy) / areas[i].zw));
    if (w < 0.002) continue;
    float a = amps[i].z * time + amps[i].w;
    vec2 r = p - pivots[i].xy;
    if (type == 0) { float t = amps[i].x * (sin(a) + 0.25 * sin(2.0 * a + 1.0)); d += w * (mat2(cos(t), sin(t), -sin(t), cos(t)) * r - r); }
    else if (type == 1) d += w * vec2(amps[i].x * cos(a), amps[i].y * sin(a));
    else if (type == 2) { float l = length(r); d += w * amps[i].xy * sin(a - l * 0.03) * min(l / 130.0, 1.4); }
    else d += w * r * amps[i].xy * sin(a);
  }
  vec2 s = ((p + d) * fit + offset + shift) / view;
  gl_Position = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
}`;

const NOISE = `
uniform sampler2D noise;
float cloud(vec2 p) {
  return texture(noise, p).r * 0.5 + texture(noise, p * 2.1 + 0.37).r * 0.3 + texture(noise, p * 4.3 + 0.71).r * 0.2;
}`;

const BACK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D picture;
uniform vec2 size;
uniform float time, turn;
uniform vec4 glows[4], glowColors[4];
out vec4 color;
${NOISE}
void main() {
  vec3 c = texture(picture, uv).rgb;
  vec2 p = uv * size / 1100.0;
  // Light behind the villain flickers through moving clouds
  float light = max(c.g - 0.12, 0.0);
  float high = cloud(p * 0.35 + vec2(0.0, turn * 2.0));
  float flash = pow(max(sin(turn * 6.2832 * 3.0), 0.0), 60.0) + 0.6 * pow(max(sin(turn * 6.2832 * 3.0 - 0.35), 0.0), 90.0);
  c *= 1.0 + smoothstep(0.0, 0.4, light) * min((high - 0.55) * 1.6 + flash * 0.3 * (1.0 - smoothstep(0.25, 0.5, uv.y)), 0.38);
  // Two sheets of fog drift in opposite directions
  float low = smoothstep(0.25, 0.8, uv.y);
  float f1 = cloud(p * vec2(0.22, 0.4) + vec2(turn * 2.0, -turn));
  float f2 = cloud(p * vec2(0.3, 0.6) + vec2(-turn * 3.0, turn));
  float fog = smoothstep(0.42, 0.75, f1) * 0.55 + smoothstep(0.45, 0.8, f2) * 0.45;
  c = mix(c, vec3(0.16, 0.42, 0.29), fog * (0.14 + 0.42 * low) * (1.0 - 0.6 * smoothstep(0.85, 1.0, uv.y)));
  vec2 g = (uv * size - glows[0].xy) / glows[0].zw;
  c += glowColors[0].rgb * exp(-dot(g, g) * 2.5) * (0.28 + 0.24 * sin(time * 2.0944));
  color = vec4(c, 1.0);
}`;

const HERO_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D picture;
uniform vec2 size;
uniform float time, turn;
uniform vec4 glows[4], glowColors[4], blink;
out vec4 color;
${NOISE}
void main() {
  vec4 c = texture(picture, uv);
  vec2 p = uv * size, b = abs(p - blink.xy) / blink.zw;
  // The robot blinks every four seconds, twice in a row
  float t = mod(time, 4.0), shut = 0.0;
  shut = max(1.0 - abs(t - 1.0) / 0.12, 1.0 - abs(t - 1.35) / 0.1);
  if (max(b.x, b.y) < 1.0) c.rgb = mix(c.rgb, c.a * vec3(0.01, 0.02, 0.03), clamp(shut, 0.0, 1.0) * smoothstep(0.04, 0.16, c.b - c.r));
  // Thin haze passes in front of the feet
  float haze = smoothstep(0.45, 0.8, cloud(p / 1100.0 * vec2(0.25, 0.5) + vec2(-turn * 2.0, 0.0))) * smoothstep(0.62, 1.0, uv.y) * 0.4;
  c.rgb = mix(c.rgb, vec3(0.12, 0.33, 0.22) * c.a, haze);
  for (int i = 1; i < 4; i++) {
    vec2 g = (p - glows[i].xy) / glows[i].zw;
    c.rgb += glowColors[i].rgb * exp(-dot(g, g) * 3.0) * (0.13 + 0.12 * sin(time * 1.5708 + glowColors[i].w * 2.0));
  }
  color = c;
}`;

// Gold coins and sparks that hang and turn in the air
const COIN_VERTEX = `#version 300 es
precision highp float;
in vec4 seed;
uniform vec2 view;
uniform float turn;
out float spin, kind;
void main() {
  kind = seed.w;
  spin = 6.2832 * (turn * floor(4.0 + seed.z * 6.0) + seed.x * 7.0);
  float a = 6.2832 * (turn * floor(2.0 + seed.z * 3.0) + seed.y);
  vec2 s = seed.xy + vec2(cos(a), sin(a)) * vec2(0.012, 0.022);
  if (kind > 0.5) s.y = fract(seed.y - turn * floor(1.0 + seed.z * 3.0));
  gl_Position = vec4(s * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y *= -1.0;
  float unit = min(max(view.x, view.y), 2200.0) / 1920.0;
  gl_PointSize = kind > 0.5 ? (3.0 + 5.0 * seed.z) * unit : (16.0 + 20.0 * seed.z) * unit;
}`;
const COIN_FRAGMENT = `#version 300 es
precision highp float;
in float spin, kind;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  if (kind > 0.5) { float a = exp(-dot(p, p) * 5.0) * 0.55; color = vec4(vec3(0.5, 1.0, 0.65) * a, 0.0); return; }
  p = mat2(0.9, 0.44, -0.44, 0.9) * p;
  float width = max(abs(cos(spin)), 0.13), r = length(vec2(p.x / width, p.y));
  float a = 1.0 - smoothstep(0.86, 0.96, r);
  float shine = 0.45 + 0.55 * pow(max(sin(spin + p.y * 1.5), 0.0), 3.0);
  color = vec4(mix(vec3(0.95, 0.68, 0.22), vec3(0.6, 0.38, 0.1), smoothstep(0.6, 0.72, r) * (1.0 - smoothstep(0.76, 0.84, r))) * shine * a, a);
}`;

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

const createProgram = (gl, vertex, fragment) => {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Scene shader failed');
  const uniforms = {};
  return { program, at: (name) => (uniforms[name] ??= gl.getUniformLocation(program, name)) };
};

const createTexture = (gl, source, { premultiply = false, repeat = false } = {}) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  if (source.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source.size, source.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, source.data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return texture;
};

// Smooth noise that repeats without a seam
const createNoise = () => {
  const size = 128, cells = 16, data = new Uint8Array(size * size * 4);
  const points = Array.from({ length: cells * cells }, () => Math.random());
  const at = (x, y) => points[(y % cells) * cells + (x % cells)];
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x * cells / size, v = y * cells / size, i = Math.floor(u), j = Math.floor(v), s = ease(u - i), t = ease(v - j);
    const value = (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    data.fill(value * 255, (y * size + x) * 4, (y * size + x) * 4 + 4);
  }
  return { data, size };
};

const createGrid = (columns, rows) => {
  const points = [], triangles = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= columns; x++) points.push(x / columns, y / rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    const a = y * (columns + 1) + x, b = a + columns + 1;
    triangles.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { points: new Float32Array(points), triangles: new Uint16Array(triangles) };
};

// Draws the moving scene on the canvas. Returns a function that stops it.
const startScene = (canvas, scene, [back, heroes, weights], onFirstFrame) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  // Without a graphics chip the browser draws on the processor and stalls the page, so keep the still picture
  const chip = gl?.getExtension('WEBGL_debug_renderer_info');
  if (!gl || SOFTWARE.test(gl.getParameter(chip ? chip.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) {
    onFirstFrame(false);
    return () => {};
  }

  const layers = [
    { ...createProgram(gl, LAYER_VERTEX, BACK_FRAGMENT), parts: scene.back, texture: createTexture(gl, back), depth: -0.004 },
    { ...createProgram(gl, LAYER_VERTEX, HERO_FRAGMENT), parts: scene.heroes, texture: createTexture(gl, heroes, { premultiply: true }), depth: 0.008 },
  ];
  const coins = createProgram(gl, COIN_VERTEX, COIN_FRAGMENT);
  const weightTexture = createTexture(gl, weights);
  const noiseTexture = createTexture(gl, createNoise(), { repeat: true });

  const cell = 16;
  const grid = createGrid(Math.round(scene.width / cell), Math.round(scene.height / cell));
  const gridArray = gl.createVertexArray();
  gl.bindVertexArray(gridArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, grid.points, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.triangles, gl.STATIC_DRAW);
  layers.forEach(({ program }) => {
    const grid_ = gl.getAttribLocation(program, 'grid');
    gl.enableVertexAttribArray(grid_);
    gl.vertexAttribPointer(grid_, 2, gl.FLOAT, false, 0, 0);
  });

  const sparks = 40;
  const seeds = new Float32Array(Array.from({ length: COINS + sparks }, (_, i) =>
    [Math.random(), Math.random() * (i < COINS ? 0.75 : 1), Math.random(), i < COINS ? 0 : 1]).flat());
  const coinArray = gl.createVertexArray();
  gl.bindVertexArray(coinArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const seed = gl.getAttribLocation(coins.program, 'seed');
  gl.enableVertexAttribArray(seed);
  gl.vertexAttribPointer(seed, 4, gl.FLOAT, false, 0, 0);

  // Values that never change while the scene runs
  layers.forEach(({ program, at, parts }) => {
    gl.useProgram(program);
    gl.uniform2f(at('size'), scene.width, scene.height);
    gl.uniform1f(at('tiles'), GROUP_TILES);
    gl.uniform1i(at('count'), parts.length);
    gl.uniform4fv(at('areas'), parts.flatMap(p => p.area));
    gl.uniform4fv(at('pivots'), parts.flatMap(p => [...p.pivot, p.group, p.type]));
    gl.uniform4fv(at('amps'), parts.flatMap(p => [p.ampX, p.ampY, 2 * Math.PI * p.cycles / LOOP_SECONDS, p.phase]));
    gl.uniform4fv(at('glows'), scene.glow.flatMap(g => g.slice(0, 4)));
    gl.uniform4fv(at('glowColors'), scene.glow.flatMap(g => g.slice(4)));
    gl.uniform4fv(at('blink'), scene.blink[0]);
    gl.uniform1i(at('picture'), 0);
    gl.uniform1i(at('weights'), 1);
    gl.uniform1i(at('noise'), 2);
  });
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, weightTexture);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, noiseTexture);
  gl.activeTexture(gl.TEXTURE0);

  let quality = 1, frame, start, last, slow = 0, drawn = 0;
  const mouse = { x: 0, y: 0 }, eased = { x: 0, y: 0 };
  const handleMouseMove = (e) => {
    mouse.x = e.clientX / window.innerWidth * 2 - 1;
    mouse.y = e.clientY / window.innerHeight * 2 - 1;
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const ratio = quality * Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  };

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    start ??= now;
    const gap = now - (last ?? now);
    last = now;
    // On a slow device draw fewer pixels, and in the end leave the still picture
    if (++drawn > 20 && gap < 500) slow = slow * 0.95 + gap * 0.05;
    if (slow > 40) {
      slow = 0;
      drawn = 0;
      if (quality < 0.6) { stop(); onFirstFrame(false); return; }
      quality *= 0.7;
      resize();
    }
    eased.x += (mouse.x - eased.x) * 0.06;
    eased.y += (mouse.y - eased.y) * 0.06;

    const time = ((now - start) / 1000) % LOOP_SECONDS;
    const { width: w, height: h } = canvas;
    const fit = Math.max(w / scene.width, h / scene.height);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(gridArray);
    layers.forEach(({ program, at, texture, depth }) => {
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform2f(at('view'), w, h);
      gl.uniform2f(at('offset'), (w - scene.width * fit) / 2, (h - scene.height * fit) * scene.top);
      gl.uniform2f(at('shift'), -eased.x * depth * w, -eased.y * depth * w * 0.6);
      gl.uniform1f(at('fit'), fit);
      gl.uniform1f(at('time'), time);
      gl.uniform1f(at('turn'), time / LOOP_SECONDS);
      gl.drawElements(gl.TRIANGLES, grid.triangles.length, gl.UNSIGNED_SHORT, 0);
      // Coins hang between the villain and the heroes
      if (depth < 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(coins.program);
        gl.bindVertexArray(coinArray);
        gl.uniform2f(coins.at('view'), w, h);
        gl.uniform1f(coins.at('turn'), time / LOOP_SECONDS);
        gl.drawArrays(gl.POINTS, 0, seeds.length / 4);
        gl.bindVertexArray(gridArray);
      }
    });
    if (drawn === 1) onFirstFrame(true);
  };

  function stop() {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('mousemove', handleMouseMove);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  resize();
  window.addEventListener('resize', resize);
  if (window.matchMedia('(hover: hover)').matches) window.addEventListener('mousemove', handleMouseMove);
  frame = requestAnimationFrame(draw);
  return stop;
};

// The hero team facing the villain. A still picture shows first, and stays for visitors who ask for
// less motion or less data. Everyone else gets the moving version on top of it.
const BattleScene = () => {
  const holderRef = useRef(null);

  useEffect(() => {
    const holder = holderRef.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const queries = SCENES.map(scene => window.matchMedia(scene.media));
    let stop = () => {}, run = 0;

    const begin = async () => {
      const current = ++run;
      stop();
      stop = () => {};
      holder.querySelectorAll('canvas').forEach(old => old.remove());
      if (calm.matches || navigator.connection?.saveData) return;
      await whenSettled();
      if (current !== run) return;
      const scene = SCENES[queries.findIndex(query => query.matches)];
      try {
        const images = await Promise.all(['back.webp', 'heroes.webp', 'weights.png'].map(file => loadImage(`/assets/battle-${scene.name}-${file}`)));
        if (current !== run) return;
        // A fresh canvas each time, because a stopped one has lost its drawing context
        const canvas = document.createElement('canvas');
        holder.appendChild(canvas);
        stop = startScene(canvas, scene, images, (ready) => (ready ? canvas.classList.add('ready') : canvas.remove()));
      } catch {
        holder.querySelectorAll('canvas').forEach(old => old.remove());
      }
    };

    begin();
    [calm, ...queries].forEach(query => query.addEventListener('change', begin));
    return () => {
      run++;
      stop();
      [calm, ...queries].forEach(query => query.removeEventListener('change', begin));
    };
  }, []);

  return (
    <div className="boot-scene" ref={holderRef} aria-hidden="true">
      {['back', 'heroes'].map(layer => (
        <picture key={layer}>
          {SCENES.slice(0, -1).map(({ name, media }) => <source key={name} media={media} srcSet={`/assets/battle-${name}-${layer}.webp`} />)}
          <img src={`/assets/battle-wide-${layer}.webp`} alt="" draggable="false" decoding="sync" />
        </picture>
      ))}
    </div>
  );
};

export default BattleScene;
