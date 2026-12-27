// Wingsuit flight through an endless canyon. Distance along the canyon is s; the camera looks down -z.
window.Flight = function (canvas, on) {
  const T = THREE, gl = new T.WebGLRenderer({ canvas, antialias: true });
  gl.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, .1, 900);
  const haze = '#ffc793'; scene.fog = new T.Fog(haze, 70, 330);
  scene.add(new T.HemisphereLight('#fff0d8', '#a8431f', .72));
  const sun = new T.DirectionalLight('#fff2da', .85); sun.position.set(-40, 60, -30); scene.add(sun);

  const dome = new T.SphereGeometry(600, 24, 16), dc = [], a = new T.Color('#3fa3a6'), b = new T.Color(haze), c0 = new T.Color();
  for (let i = 0; i < dome.attributes.position.count; i++) { const k = Math.max(0, Math.min(1, dome.attributes.position.getY(i) / 330)); c0.copy(b).lerp(a, Math.pow(k, .75)).convertSRGBToLinear(); dc.push(c0.r, c0.g, c0.b); }
  dome.setAttribute('color', new T.Float32BufferAttribute(dc, 3));
  const skyM = new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })); scene.add(skyM);
  const disc = new T.Mesh(new T.CircleGeometry(34, 48), new T.MeshBasicMaterial({ color: '#fff3dc', fog: false })); scene.add(disc);

  // --- canyon shape
  const sm = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);
  const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (x, y) => Math.sin(x * .21 + y * .13) * .5 + Math.sin(x * .07 - y * .19 + 2) * .5 + Math.sin(x * .43 + y * .37 + 4) * .25;
  const mid = s => { const k = Math.min(1, s / 500); return k * (30 * Math.sin(s * .0068) + 13 * Math.sin(s * .0171 + 1.3)); };
  const half = s => 24 - 10 * Math.min(1, s / 7000) + 3.5 * Math.sin(s * .023);
  const land = (x, s) => {
    const d = Math.abs(x - mid(s)) - half(s) - noise(x * 1.3, s) * 2;
    const w = sm(d / 15) * 46, q = Math.floor(w / 8), f = w / 8 - q;
    return (q + sm((f - .35) / .5)) * 8 + noise(x * 2, s * 1.4) * 1.1 + Math.max(0, d) * .12;
  };

  // --- terrain in recycled strips
  const NX = 46, NS = 16, LEN = 60, WID = 118, strips = [], bands = ['#8f3216', '#b5451d', '#cf5c2a', '#e07a3f', '#b94d22', '#e8935a', '#cf6430', '#f0ad78'].map(h => new T.Color(h).convertSRGBToLinear()), sand = new T.Color('#f0b27a').convertSRGBToLinear();
  const rock = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const fill = m => {
    const s0 = m.userData.k * LEN, p = m.geometry.attributes.position.array, c = m.geometry.attributes.color.array; let i = 0;
    const g = []; for (let j = 0; j <= NS; j++) { const s = s0 + j * LEN / NS, cx = Math.round(mid(s)), r = []; for (let n = 0; n <= NX; n++) { const x = cx + (n / NX - .5) * WID; r.push([x, land(x, s), -s]); } g.push(r); }
    const tri = (A, B, C) => {
      const y = (A[1] + B[1] + C[1]) / 3, col = y < 2.4 ? sand : bands[Math.floor(Math.max(0, y) / 5.2) % bands.length], j = .92 + hash(A[0] * 3 + A[2] + C[0]) * .16;
      for (const v of [A, B, C]) { p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; c[i] = col.r * j; c[i + 1] = col.g * j; c[i + 2] = col.b * j; i += 3; }
    };
    for (let j = 0; j < NS; j++) for (let n = 0; n < NX; n++) { const A = g[j][n], B = g[j][n + 1], C = g[j + 1][n], D = g[j + 1][n + 1]; tri(A, B, C); tri(B, D, C); }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
  };
  for (let k = 0; k < 8; k++) {
    const g = new T.BufferGeometry(), n = NX * NS * 18;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3));
    const m = new T.Mesh(g, rock); m.frustumCulled = false; m.userData.k = -99; scene.add(m); strips.push(m);
  }

  // --- rock towers, arches, cans; each lives at a fixed place in the canyon
  const redM = new T.MeshLambertMaterial({ color: '#b5451d', flatShading: true }), capM = new T.MeshLambertMaterial({ color: '#f0ad78', flatShading: true });
  const GAP = 95, ARCH = 380, FOOD = 60;
  const towerAt = k => { if (k < 3 || (k * GAP + 40) % ARCH < 55 || (k * GAP + 40) % ARCH > ARCH - 45) return null; const s = k * GAP + 40, w = half(s); return { s, x: mid(s) + (hash(k) * 2 - 1) * w * .72, r: 2.4 + hash(k + 50) * 2.2, h: 17 + hash(k + 90) * 24 }; };
  const archAt = k => { if (k < 1) return null; const s = k * ARCH; return { s, x: mid(s) + (hash(k + 7) - .5) * 9, R: 12.5 - Math.min(4, k * .35), y: 1.5 }; };
  const foodAt = k => { if (k < 2) return null; const s = k * FOOD + 15; return { s, x: mid(s) + (hash(k + 300) * 2 - 1) * half(s) * .55, y: 7 + hash(k + 400) * 15 }; };
  const towers = Array.from({ length: 6 }, () => {
    const g = new T.Group(), n = 5;
    for (let i = 0; i < n; i++) { const r = 1.25 - i * .13 + (i % 2) * .14, m = new T.Mesh(new T.CylinderGeometry(r * .9, r, 1 / n, 8), i % 2 ? capM : redM); m.position.y = (i + .5) / n; m.rotation.y = i; g.add(m); }
    scene.add(g); return g;
  });
  const arches = Array.from({ length: 2 }, () => { const g = new T.Group(), m = new T.Mesh(new T.TorusGeometry(1, .2, 6, 14, Math.PI), redM), m2 = new T.Mesh(new T.TorusGeometry(1.13, .13, 5, 14, Math.PI), capM); g.add(m, m2); scene.add(g); return g; });
  const foodM = new T.MeshStandardMaterial({ color: '#ff4b1f', roughness: .3, emissive: '#ff4b1f', emissiveIntensity: .35 });
  const foods = Array.from({ length: 7 }, () => { const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(.55, .55, 2, 16), foodM)); for (const y of [-1.05, 1.05]) { const l = new T.Mesh(new T.CylinderGeometry(.47, .47, .16, 16), new T.MeshLambertMaterial({ color: '#f4f7f5' })); l.position.y = y; g.add(l); } scene.add(g); return g; });
  const taken = new Set(), passed = new Set();

  // --- the flyer
  const man = new T.Group(), suitM = new T.MeshLambertMaterial({ color: '#ff4b1f', side: T.DoubleSide, flatShading: true }), boneM = new T.MeshLambertMaterial({ color: '#fff1dc', side: T.DoubleSide, flatShading: true }), inkM = new T.MeshLambertMaterial({ color: '#10262b' });
  {
    const tri = (v, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); man.add(new T.Mesh(g, m)); };
    for (const q of [-1, 1]) {
      tri([q * .2, .12, -.7, q * 1.75, .02, -.25, q * .28, .05, .75], suitM);
      tri([q * 1.75, .02, -.25, q * 1.5, -.03, .15, q * .28, .05, .75], boneM);
      tri([0, .1, .5, q * .75, 0, 1.75, 0, .02, 1.6], q > 0 ? suitM : boneM);
      const leg = new T.Mesh(new T.CylinderGeometry(.1, .13, 1.2, 8), inkM); leg.position.set(q * .42, .06, 1.2); leg.rotation.set(Math.PI / 2, 0, q * -.42); man.add(leg);
    }
    const torso = new T.Mesh(new T.SphereGeometry(.3, 12, 10), inkM); torso.scale.set(1, .75, 2.5); torso.position.y = .1; man.add(torso);
    const pack = new T.Mesh(new T.BoxGeometry(.4, .2, .7), boneM); pack.position.set(0, .34, -.05); man.add(pack);
    const head = new T.Mesh(new T.SphereGeometry(.24, 14, 12), boneM); head.position.set(0, .16, -.95); man.add(head);
  }
  man.scale.setScalar(1.15); scene.add(man);
  const TR = 22, trails = [-1, 1].map(q => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TR * 3), 3)); const l = new T.Line(g, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 })); l.frustumCulled = false; l.userData.q = q; scene.add(l); return l; });

  // --- state
  let mode = 'demo', p, ix = 0, iy = 0; const keys = {}, tip = new T.Vector3();
  const reset = s => {
    p = { s, x: mid(s), y: 17, vx: 0, vy: 0, surge: 0, bonus: 0, near: 0, from: s }; ix = iy = 0; taken.clear(); passed.clear();
    cam.position.set(p.x, p.y + 3, -p.s + 9); trails.forEach(l => { const a = l.geometry.attributes.position.array; for (let i = 0; i < TR; i++) { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = -p.s; } });
  };
  reset(700);

  const place = t => {
    const k0 = Math.floor((p.s - 25) / LEN);
    for (let k = k0; k < k0 + strips.length; k++) if (!strips.some(m => m.userData.k === k)) { const m = strips.find(m => m.userData.k < k0 || m.userData.k >= k0 + strips.length); m.userData.k = k; fill(m); }
    const put = (pool, gap, at, f) => { const k1 = Math.floor((p.s - 40) / gap); pool.forEach((_, i) => { const k = k1 + i, o = pool[((k % pool.length) + pool.length) % pool.length], d = at(k); o.visible = !!d; if (d) f(o, d, k); }); };
    put(towers, GAP, towerAt, (o, d, k) => { o.position.set(d.x, -1, -d.s); o.scale.set(d.r, d.h + 1, d.r); o.rotation.y = k; });
    put(arches, ARCH, archAt, (o, d) => { o.position.set(d.x, d.y, -d.s); o.scale.set(d.R, d.R * 1.55, d.R); });
    put(foods, FOOD, foodAt, (o, d, k) => { o.visible = !taken.has(k); o.position.set(d.x, d.y, -d.s); o.rotation.set(.4, t * 2.4 + k, .3); });
  };

  const api = {
    get mode() { return mode; },
    size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 68; cam.updateProjectionMatrix(); },
    colour(c) { for (const m of [foodM, suitM]) m.color.set(c); foodM.emissive.set(c); },
    start() { reset(0); mode = 'play'; }, demo() { reset(700); mode = 'demo'; },
    steer(x, y) { ix = Math.max(-1, Math.min(1, x)); iy = Math.max(-1, Math.min(1, y)); },
    key(k, v) { keys[k] = v; }, clearKeys() { for (const k in keys) delete keys[k]; },
    frame(dt, t) {
      dt = Math.min(dt, .05);
      if (mode === 'dead') { cam.position.y += dt * 1.5; gl.render(scene, cam); return; }
      let sx = ix, sy = iy;
      const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      if (kx || ky) { ix = iy = 0; sx = kx; sy = ky; }
      if (mode === 'demo') {
        const look = p.s + 26; let tx = mid(look), ty = 13 + Math.sin(t * .5) * 5;
        const tw = towerAt(Math.floor((p.s - 40) / GAP) + 1); if (tw && tw.s - p.s < 80 && Math.abs(tw.x - tx) < tw.r + 5) tx = tw.x + (tw.x > mid(tw.s) ? -1 : 1) * (tw.r + 6);
        const ar = archAt(Math.floor(p.s / ARCH) + 1); if (ar && ar.s - p.s < 70) { tx = ar.x; ty = 9; }
        sx = Math.max(-1, Math.min(1, (tx - p.x) * .13)); sy = Math.max(-1, Math.min(1, (ty - p.y) * .1));
      }
      p.surge *= Math.exp(-dt * .7);
      const base = mode === 'demo' ? 42 : 44 + Math.min(34, (p.s - p.from) / 130), v = base - p.vy * .55 + p.surge * 22;
      p.vx += (sx * (24 + base * .16) - p.vx) * Math.min(1, dt * 5); p.vy += (sy * 17 - p.vy) * Math.min(1, dt * 5);
      p.s += v * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > 36) { p.y = 36; p.vy = Math.min(0, p.vy); }
      if (mode === 'demo') p.y = Math.max(p.y, land(p.x, p.s) + 3);

      // how close is the rock?
      let clear = 99; const bank = -p.vx * .032;
      for (const q of [-1.7, 0, 1.7]) clear = Math.min(clear, p.y + q * Math.sin(bank) - land(p.x + q * Math.cos(bank), p.s) - .35);
      for (const q of [-5, 5]) if (land(p.x + q, p.s) > p.y) clear = Math.min(clear, 3);
      const tk = Math.round((p.s - 40) / GAP), tw = towerAt(tk);
      if (tw && p.y < tw.h) { const d = Math.hypot(p.x - tw.x, p.s - tw.s) - tw.r * 1.15 - .8; clear = Math.min(clear, d); }
      const ak = Math.round(p.s / ARCH), ar = archAt(ak);
      if (ar && Math.abs(ar.s - p.s) < 2.5) { const d = Math.abs(Math.hypot(p.x - ar.x, (p.y - ar.y) / 1.55) - ar.R * 1.06) - ar.R * .2 - .6; clear = Math.min(clear, d); if (d > 0 && Math.hypot(p.x - ar.x, (p.y - ar.y) / 1.55) < ar.R && !passed.has(ak)) { passed.add(ak); if (mode === 'play') { p.bonus += 250; on.arch(); } } }
      const fk = Math.round((p.s - 15) / FOOD), fd = foodAt(fk);
      if (fd && !taken.has(fk) && Math.hypot(p.x - fd.x, p.y - fd.y, p.s - fd.s) < 3.6) { taken.add(fk); p.surge = 1; if (mode === 'play') { p.bonus += 100; on.can(); } }
      p.near = clear < 3.4 ? p.near + dt : 0;
      if (mode === 'play') {
        if (clear < 3.4 && clear > 0) p.bonus += dt * 180;
        const st = { dist: Math.round(p.s), score: Math.round(p.s + p.bonus), speed: Math.round(v * 3.6), near: p.near > .05 };
        on.tick(st); if (clear <= 0) { mode = 'dead'; on.end(st); }
      }

      man.position.set(p.x, p.y, -p.s); man.rotation.set(p.vy * .03, -p.vx * .012, bank);
      man.updateMatrixWorld();
      for (const l of trails) { const a = l.geometry.attributes.position; a.array.copyWithin(3, 0, (TR - 1) * 3); tip.set(l.userData.q * 1.75, 0, -.1).applyMatrix4(man.matrixWorld); a.setXYZ(0, tip.x, tip.y, tip.z); a.needsUpdate = true; }
      const e = 1 - Math.exp(-dt * 7);
      cam.position.x += (p.x - p.vx * .06 - cam.position.x) * e; cam.position.y += (p.y + 2.9 - p.vy * .05 - cam.position.y) * e; cam.position.z = -p.s + 8.2 + p.surge * 1.6;
      const back = land(cam.position.x, -cam.position.z) + 1.2; if (cam.position.y < back) cam.position.y = back;
      cam.lookAt(p.x + p.vx * .12, p.y + .6 + p.vy * .1, -p.s - 16); cam.rotateZ(bank * .22);
      skyM.position.copy(cam.position); skyM.position.y -= 25; disc.position.set(cam.position.x - 90, cam.position.y + 95, cam.position.z - 480); disc.lookAt(cam.position);
      place(t); gl.render(scene, cam);
    }
  };
  place(0);
  return api;
};
