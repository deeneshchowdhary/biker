// The more realistic look: tileable ground, asphalt and water textures (painted in code),
// the sky dome, and the materials the track uses for ground, road and water.
import * as THREE from 'three';

// Value noise that wraps every `period` cells, so textures tile without seams.
function makeNoise(seed) {
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed * 1013;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y, period) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const w = (k) => ((k % period) + period) % period;
    const a = hash(w(xi), w(yi)), b = hash(w(xi + 1), w(yi)), c = hash(w(xi), w(yi + 1)), d = hash(w(xi + 1), w(yi + 1));
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function texture(size, shade, { srgb = true, repeat = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, gg, b] = shade(x / size, y / size), k = (y * size + x) * 4;
    img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / repeat, 1 / repeat); // the track's UVs are in metres
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

const fbm = (n, x, y, oct, base) => {
  let v = 0, amp = 0.5, sum = 0;
  for (let o = 0; o < oct; o++) { const p = base << o; v += n(x * p, y * p, p) * amp; sum += amp; amp *= 0.5; }
  return v / sum;
};

// Grass, dirt, snow or sand: soft blotches and fine grain. Mid-grey, so it tints the world colours.
function groundTex() {
  const n = makeNoise(7);
  return texture(256, (x, y) => {
    const big = fbm(n, x, y, 3, 4), fine = n(x * 64, y * 64, 64), blade = n(x * 128, y * 24, 128);
    const v = 0.72 + big * 0.26 + (fine - 0.5) * 0.18 + (blade - 0.5) * 0.12;
    return [v, v, v * 0.97];
  }, { repeat: 6 });
}

// Snow: almost smooth, with soft drifts and a little sparkle.
function snowTex() {
  const n = makeNoise(5);
  return texture(256, (x, y) => {
    const drift = fbm(n, x, y, 3, 3), fine = n(x * 128, y * 128, 128);
    const v = 0.88 + drift * 0.09 + (fine > 0.93 ? 0.05 : (fine - 0.5) * 0.04);
    return [v * 0.98, v * 0.99, v];
  }, { repeat: 8 });
}

// Asphalt: tiny stones and the odd darker patch.
function roadTex() {
  const n = makeNoise(3);
  return texture(256, (x, y) => {
    const patch = fbm(n, x, y, 2, 2), grit = n(x * 128, y * 128, 128), grit2 = n(x * 256 + 9, y * 256, 256);
    const v = 0.8 + (patch - 0.5) * 0.12 + (grit - 0.5) * 0.14 + (grit2 - 0.5) * 0.1;
    return [v, v, v];
  }, { repeat: 4 });
}

// Small waves as a normal map, for sparkle and reflections on rivers and the sea.
function waterNormals() {
  const n = makeNoise(11), S = 256;
  const h = (x, y) => fbm(n, x, y, 3, 6);
  return texture(S, (x, y) => {
    const e = 1 / S, dx = (h(x + e, y) - h(x - e, y)) * 7, dy = (h(x, y + e) - h(x, y - e)) * 7;
    const l = Math.hypot(dx, dy, 1);
    return [(-dx / l) * 0.5 + 0.5, (-dy / l) * 0.5 + 0.5, (1 / l) * 0.5 + 0.5];
  }, { srgb: false, repeat: 8 });
}

const GROUND_TEX = groundTex(), SNOW_TEX = snowTex(), ROAD_TEX = roadTex(), WATER_NORMALS = waterNormals();

export const MAT_GROUND = new THREE.MeshLambertMaterial({ vertexColors: true, map: GROUND_TEX });
export const MAT_SNOW = new THREE.MeshLambertMaterial({ vertexColors: true, map: SNOW_TEX });
export const MAT_ROAD = new THREE.MeshLambertMaterial({ vertexColors: true, map: ROAD_TEX });
export const MAT_WATER = new THREE.MeshPhongMaterial({
  vertexColors: true, normalMap: WATER_NORMALS, normalScale: new THREE.Vector2(0.55, 0.55),
  shininess: 140, specular: 0xbfd8e8, combine: THREE.MixOperation, reflectivity: 0.32,
});
// Scenery: the same colours, but smoothly shaded so leaves and rocks look rounder.
export const MAT_SOFT = new THREE.MeshLambertMaterial({ vertexColors: true });

// Where the sun is (pointing at it). Off to the left, so racers stay lit and shadows fall sideways.
export const SUN_DIR = new THREE.Vector3(-0.62, 0.6, -0.18).normalize();

// The sky's colours for a world: a deeper blue overhead fading to the fog colour at the horizon.
export function skyColors(w) {
  const horizon = new THREE.Color(w.fog ?? w.sky);
  const top = new THREE.Color(w.skyTop ?? w.sky), hsl = {};
  top.getHSL(hsl);
  top.setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + 0.08), hsl.l * (w.night ? 0.55 : 0.74));
  return { top, horizon, sun: new THREE.Color(w.sunColor ?? 0xfff4d6), stars: w.night ? 1 : (w.light ?? 1) < 0.9 ? 0.5 : 0 };
}

// A dome that always stays behind everything, centred on the camera.
export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() },
      sunDir: { value: SUN_DIR }, stars: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: `
      uniform vec3 top, horizon, sunColor, sunDir; uniform float stars; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(horizon, top, pow(smoothstep(0.0, 0.75, h), 0.8));
        float s = max(dot(d, sunDir), 0.0);
        col += sunColor * (smoothstep(0.9993, 0.9996, s) * 1.2 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.07) * (1.0 - stars * 0.8);
        if (stars > 0.0) {
          vec3 g = floor(d * 220.0);
          float r = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          col += vec3(step(0.996, r) * stars * smoothstep(0.05, 0.3, h));
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat);
  m.renderOrder = -1000;
  m.frustumCulled = false;
  return m;
}

// A small picture of the sky for water to reflect.
export function skyReflection(c) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#' + c.top.getHexString(THREE.SRGBColorSpace));
  grad.addColorStop(0.5, '#' + c.horizon.getHexString(THREE.SRGBColorSpace));
  grad.addColorStop(1, '#' + c.horizon.clone().multiplyScalar(0.7).getHexString(THREE.SRGBColorSpace));
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 64);
  const t = new THREE.CanvasTexture(cv);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Ripples drift downstream (towards the finish) on rivers, and slowly on the sea.
export function animateWater(t) {
  WATER_NORMALS.offset.set(Math.sin(t * 0.21) * 0.08, -t * 0.09);
}
