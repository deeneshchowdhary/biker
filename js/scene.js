// Renderer, camera, lights, sky, fog, confetti and the garage showroom.
import * as THREE from 'three';
import { buildRide, MAT, mesh, P, cyl } from './models.js';
import { SUN_DIR, skyDome, skyColors, skyReflection, animateWater, MAT_WATER } from './look.js';

const CONFETTI = [0xff4f8b, 0xffd23f, 0x3bceac, 0x5e60ce, 0xff8c42, 0x4fc3f7];

export class Confetti {
  constructor(scene, n = 500, size = 0.3) {
    this.n = n;
    this.next = 0;
    this.alive = 0;
    this.pos = new Float32Array(n * 3).fill(-1e4);
    this.col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this._c = new THREE.Color();
  }

  burst(p, count = 40, colors = CONFETTI, power = 6) {
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.n;
      const a = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.8, s = power * (0.4 + Math.random() * 0.6);
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = Math.cos(a) * s * 0.7; this.vel[i * 3 + 1] = up * s; this.vel[i * 3 + 2] = Math.sin(a) * s * 0.7;
      this._c.set(colors[Math.floor(Math.random() * colors.length)]);
      this.col[i * 3] = this._c.r; this.col[i * 3 + 1] = this._c.g; this.col[i * 3 + 2] = this._c.b;
      this.life[i] = 1.0 + Math.random() * 0.6;
    }
    this.alive = this.n;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  update(dt) {
    if (!this.alive) return;
    let alive = 0;
    const drag = Math.max(0, 1 - dt * 1.5);
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -1e4; continue; }
      alive++;
      this.vel[i * 3 + 1] -= 9 * dt;
      for (let k = 0; k < 3; k++) { this.vel[i * 3 + k] *= drag; this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt; }
    }
    this.alive = alive;
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

// Soft grey exhaust puffs that grow and fade. Uses a tiny shader so each puff can fade on its own.
export class Smoke {
  constructor(scene, n = 320) {
    this.n = n;
    this.next = 0;
    this.alive = 0;
    this.pos = new Float32Array(n * 3).fill(-1e4);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.size = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.material = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 800 }, color: { value: new THREE.Color(0xe4e4ea) } },
      vertexShader: `
        attribute float alpha; attribute float size; uniform float scale; varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          // Fade puffs right in front of the camera so they never become big blobs.
          vAlpha *= smoothstep(3.0, 9.0, -mv.z);
          gl_PointSize = min(size * scale / -mv.z, 160.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 color; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(color, vAlpha * smoothstep(0.5, 0.1, d));
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  puff(p) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos[i * 3] = p.x + (Math.random() - 0.5) * 0.1;
    this.pos[i * 3 + 1] = p.y;
    this.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.1;
    this.vel[i * 3] = (Math.random() - 0.5) * 0.8;
    this.vel[i * 3 + 1] = 0.5 + Math.random() * 0.6;
    this.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    this.max[i] = this.life[i] = 0.7 + Math.random() * 0.4;
    this.alpha[i] = 0;
    this.alive = this.n;
  }

  update(dt) {
    if (!this.alive) return;
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.alpha[i] = 0; this.pos[i * 3 + 1] = -1e4; continue; }
      alive++;
      const t = 1 - this.life[i] / this.max[i];
      this.size[i] = 0.3 + t * 1.3;
      this.alpha[i] = 0.42 * (1 - t) * Math.min(1, t * 8);
      for (let k = 0; k < 3; k++) this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt;
    }
    this.alive = alive;
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = true;
  }
}

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    // Gentle filmic colour: bright highlights roll off instead of burning out, colours keep their hue.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, 1, 0.3, 400);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.5);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1);
    // Real shadows in a box around the player; the box follows them (see follow()).
    this.shadows = true;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 220 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sky = skyDome();
    this.scene.add(this.sky);
    this.clock = 0;
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshLambertMaterial({ color: 0x67bb44 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground);
    this.confetti = new Confetti(this.scene);
    this.sparks = new Confetti(this.scene, 240, 0.09); // kart drift sparks
    this.smoke = new Smoke(this.scene);
    this.frames = 0; this.frameTime = 0; this.slowWindows = 0;
    this.resize();
    // iPad Home Screen apps can report a stale window size, so watch the canvas itself.
    const later = () => { this.resize(); setTimeout(() => this.resize(), 300); };
    window.addEventListener('resize', later);
    window.addEventListener('orientationchange', later);
    window.visualViewport?.addEventListener('resize', later);
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
  }

  setWorld(w) {
    this.scene.background = new THREE.Color(w.fog ?? w.sky);
    const c = skyColors(w), u = this.sky.material.uniforms;
    u.top.value.copy(c.top); u.horizon.value.copy(c.horizon); u.sunColor.value.copy(c.sun); u.stars.value = c.stars;
    MAT_WATER.envMap?.dispose();
    MAT_WATER.envMap = skyReflection(c);
    MAT_WATER.needsUpdate = true;
    this.scene.fog = new THREE.Fog(w.fog ?? w.sky, w.fogNear, w.fogFar);
    this.camera.far = w.fogFar + 40;
    this.camera.updateProjectionMatrix();
    this.ground.material.color.set(w.groundPlane ?? w.ground[1]);
    this.hemi.color.set(w.hemiSky ?? 0xffffff);
    this.hemi.intensity = 1.5 * (w.light ?? 1);
    this.sun.intensity = 2.1 * (w.light ?? 1);
    this.sun.color.set(w.sunColor ?? 0xffffff);
    this.hemi.groundColor.set(w.ground[0]);
  }

  resize() {
    const c = this.renderer.domElement;
    const w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Keep the shadow box and sky centred on the player.
  follow(p, dt = 0) {
    this.clock += dt;
    animateWater(this.clock);
    this.sky.position.copy(this.camera.position);
    // Move the light in whole shadow-map texels so shadow edges don't shimmer.
    const step = 68 / 1024;
    const x = Math.round(p.x / step) * step, z = Math.round(p.z / step) * step;
    this.sun.target.position.set(x, p.y, z);
    this.sun.position.set(x + SUN_DIR.x * 110, p.y + SUN_DIR.y * 110, z + SUN_DIR.z * 110);
  }

  setShadows(on) {
    this.shadows = on;
    this.sun.castShadow = on;
  }

  // On older iPads: first turn off shadows and grass, then lower the resolution if it's still slow.
  adapt(dt) {
    this.frames++;
    this.frameTime += dt;
    if (this.frameTime < 2) return;
    const fps = this.frames / this.frameTime;
    this.frames = 0; this.frameTime = 0;
    this.slowWindows = fps < 45 ? this.slowWindows + 1 : 0;
    if (this.slowWindows >= 2 && this.shadows) {
      this.setShadows(false);
      this.slowWindows = 0;
    } else if (this.slowWindows >= 2 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
      this.renderer.setPixelRatio(this.pixelRatio);
      this.slowWindows = 0;
    }
  }

  render() {
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    this.smoke.material.uniforms.scale.value = this.renderer.domElement.height / (2 * Math.tan(fov / 2));
    this.renderer.render(this.scene, this.camera);
  }
}

export class Showroom {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbfe9ff);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x99bb88, 1.8));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-3, 6, 4);
    this.scene.add(sun);
    this.turntable = new THREE.Group();
    this.turntable.add(mesh([P(cyl(1.9, 2.0, 0.2, 32), 0xffffff, { y: -0.1 }), P(cyl(2.05, 2.1, 0.12, 32), 0xff8a1f, { y: -0.16 })], MAT));
    this.scene.add(this.turntable);
    this.bike = null;
    this.t = 0;
  }

  setLook(look) {
    if (this.bike) this.bike.dispose(), this.bike.root.removeFromParent();
    this.bike = buildRide(look);
    this.bike.shadow.visible = false;
    if (look.vehicle !== 'bike') this.bike.root.scale.setScalar(1.25);
    this.turntable.add(this.bike.root);
  }

  update(dt) {
    this.t += dt;
    this.turntable.rotation.y = this.t * 0.6;
  }

  // A transparent picture of a ride, cached per look: small for the garage list, big for the menus.
  thumbnail(renderer, look, big = false) {
    const key = JSON.stringify(look) + big;
    if (this.thumbs?.has(key)) return this.thumbs.get(key);
    const W = big ? 660 : 240, H = big ? 440 : 160;
    if (!this.thumbs) {
      this.thumbs = new Map();
      this.thumbScene = new THREE.Scene();
      this.thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x99bb88, 2.0));
      const sun = new THREE.DirectionalLight(0xffffff, 1.8);
      sun.position.set(4, 6, -3);
      this.thumbScene.add(sun);
      this.thumbCam = new THREE.PerspectiveCamera(34, W / H, 0.1, 50);
      this.thumbCam.position.set(4.3, 1.8, -2.5);
      this.thumbCam.lookAt(0, 0.9, -0.05);
      // Linear light to sRGB, for reading pixels back from the render target.
      this.lut = new Uint8Array(256);
      for (let i = 0; i < 256; i++) {
        const v = i / 255;
        this.lut[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
      }
    }
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    this.thumbCam.fov = big ? 29 : 34;
    this.thumbCam.updateProjectionMatrix();
    const bike = buildRide(look);
    if (look.vehicle === 'kart') bike.root.position.y = 0.15;
    bike.shadow.visible = false;
    bike.noodle.visible = false;
    this.thumbScene.add(bike.root);
    const prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(this.thumbScene, this.thumbCam);
    const px = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    renderer.setRenderTarget(null);
    rt.dispose();
    renderer.setClearColor(prevColor, prevAlpha);
    bike.dispose();
    bike.root.removeFromParent();
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = px[s + 3];
        if (!a) continue;
        for (let k = 0; k < 3; k++) img.data[d + k] = this.lut[Math.min(255, Math.round((px[s + k] * 255) / a))];
        img.data[d + 3] = a;
      }
    }
    g.putImageData(img, 0, 0);
    const url = c.toDataURL();
    this.thumbs.set(key, url);
    return url;
  }

  render(renderer) {
    const w = renderer.domElement.clientWidth || window.innerWidth, h = renderer.domElement.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    // Shift the view so the bike sits in the left part of the screen, beside the shop panel.
    this.camera.setViewOffset(w, h, w * 0.22, 0, w, h);
    this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 2.6, 8.4);
    this.camera.lookAt(0, 1.1, 0);
    renderer.render(this.scene, this.camera);
  }
}
