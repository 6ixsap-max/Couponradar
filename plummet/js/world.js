// The falling 3D layer: can, clouds, stars, wind, parachute.
window.World = function (canvas, calm) {
  const T = THREE;
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  gl.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, .1, 80);
  cam.position.z = 10;
  const viewH = 2 * 10 * Math.tan(Math.PI / 12);
  let W = 1, H = 1;

  // studio reflections for the metal
  {
    const s = new T.Scene();
    const box = (c, k, x, y, z, w, h, d) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }));
      m.position.set(x, y, z); s.add(m);
    };
    s.background = new T.Color('#5f7f83');
    box('#ffffff', 7, -6, 2, 3, .5, 9, 3);
    box('#ffd9b0', 5, 6, 1, 2, .5, 8, 1.6);
    box('#ffffff', 5, 0, 7, 2, 7, .5, 4);
    box('#ff9a5c', 2, 0, -7, 0, 9, .5, 9);
    box('#06303a', 1, 1.5, 0, 8, 3, 9, .5);
    const p = new T.PMREMGenerator(gl);
    scene.environment = p.fromScene(s, .03).texture;
  }
  const sun = new T.DirectionalLight('#fff0dc', .75); sun.position.set(-4, 5, 6); scene.add(sun);
  scene.add(new T.AmbientLight('#ffffff', .25));

  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 });

  // --- cans ------------------------------------------------------------
  const prof = [[.36, -1.33], [.42, -1.37], [.45, -1.33], [.53, -1.17], [.545, -1.1], [.545, 1.02], [.53, 1.1], [.47, 1.24], [.455, 1.29]];
  const body = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 64);
  { // map the label by height, not by profile point
    const p = body.attributes.position, u = body.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) + 1.37) / 2.66);
  }
  // condensation: drops as a bump map
  const wet = document.createElement('canvas'); wet.width = wet.height = 1024;
  {
    const c = wet.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1500; i++) {
      const r = 1.5 + Math.pow(Math.random(), 5) * 10, x = Math.random() * 1024, y = Math.random() * 1024;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.7, '#aaa'); g.addColorStop(1, '#0000');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * .8, r, 0, 0, 7); c.fill();
    }
  }
  const wetTex = new T.CanvasTexture(wet); wetTex.wrapS = wetTex.wrapT = T.RepeatWrapping;
  const metal = new T.MeshStandardMaterial({ color: '#e4ebea', metalness: 1, roughness: .24, side: T.DoubleSide });
  const dark = new T.MeshBasicMaterial({ color: '#0a1416' });
  const LW = innerWidth < 760 ? 1024 : 1536;
  const skins = Object.fromEntries(CANS.map(c => {
    const cv = document.createElement('canvas'); cv.width = LW; cv.height = Math.round(LW * .8);
    const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.wrapS = T.RepeatWrapping; tx.anisotropy = 8;
    return [c.id, { c, cv, tx, m: new T.MeshStandardMaterial({ map: tx, metalness: .42, roughness: .3, bumpMap: wetTex, bumpScale: .012, envMapIntensity: .95 }) }];
  }));
  const G = {
    rim: new T.TorusGeometry(.448, .026, 10, 48).rotateX(Math.PI / 2), wall: new T.CylinderGeometry(.43, .39, .07, 48, 1, true), lid: new T.CylinderGeometry(.395, .395, .01, 48),
    base: new T.SphereGeometry(.37, 32, 10, 0, 7, 0, 1).scale(1, .55, 1), hole: new T.CylinderGeometry(.15, .15, .006, 32), pin: new T.CylinderGeometry(.035, .04, .035, 16)
  };
  {
    const s = new T.Shape(); s.absellipse(0, 0, .105, .19, 0, 7);
    const h = new T.Path(); h.absellipse(0, -.07, .055, .075, 0, 7); s.holes.push(h);
    G.tab = new T.ExtrudeGeometry(s, { depth: .014, bevelSize: .008, bevelThickness: .006, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 0, -.08);
  }
  function makeCan(id) {
    const g = new T.Group(), add = (geo, m, y, parent = g) => { const o = new T.Mesh(geo, m); o.position.y = y; o.castShadow = true; parent.add(o); return o; };
    const shell = add(body, skins[id].m, 0); add(G.rim, metal, 1.31); add(G.wall, metal, 1.27); add(G.lid, metal, 1.235); add(G.base, metal, -1.52);
    const hole = add(G.hole, dark, 1.243); hole.position.z = .2; hole.scale.set(.001, 1, .001);
    const tab = new T.Group(); tab.position.set(0, 1.262, .03); g.add(tab); add(G.tab, metal, 0, tab); add(G.pin, metal, .01, tab);
    // turn the lid so its opening sits behind the front of the label
    return { g, shell, hole, tab };
  }
  const can = new T.Group(), hero = makeCan(CANS[0].id), spin = hero.g; can.add(spin); scene.add(can);
  const { hole, tab: tabP } = hero;

  function label({ c, cv, tx }) {
    const g = cv.getContext('2d'), w = 2048, h = 1640;
    g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
    g.fillStyle = c.color; g.fillRect(0, 0, w, h);
    g.fillStyle = c.ink; // altimeter ticks wind around the can
    for (let i = 0; i < 64; i++) g.fillRect(i * 32, 176, i % 8 ? 5 : 10, i % 8 ? 26 : 52);
    g.fillRect(0, h - 172, w, 10);
    for (let side = 0; side < 2; side++) {
      const x0 = side * w / 2, L = 'PLUMMET', size = 150, wide = 630; // letters hang from one line, each further along in its fall
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `900 ${size}px Anybody, "Arial Black", sans-serif`;
      let wid = 0; const ws = [...L].map(ch => { const a = g.measureText(ch).width; wid += a; return a; });
      const k = wide / wid, cap = g.measureText('P').actualBoundingBoxAscent || size * .72; let x = x0 + 512 - wide / 2;
      [...L].forEach((ch, i) => {
        g.save(); g.translate(x + ws[i] * k / 2, 270); g.scale(k, 1.1 + Math.pow(i / 6, 1.35) * 6.6); g.fillText(ch, 0, cap); g.restore(); x += ws[i] * k;
      });
      const bx = x0 + 290; // the plumb bob
      g.fillRect(bx - 7, 600, 14, 240);
      g.beginPath(); g.moveTo(bx - 60, 840); g.lineTo(bx + 60, 840); g.lineTo(bx + 82, 905);
      g.bezierCurveTo(bx + 82, 1010, bx + 32, 1070, bx, 1210); g.bezierCurveTo(bx - 32, 1070, bx - 82, 1010, bx - 82, 905); g.fill();
      g.textAlign = 'left'; g.font = '800 64px "Hanken Grotesk", Arial, sans-serif'; g.fillText(c.name, x0 + 178, 1330);
      g.font = '600 40px "Hanken Grotesk", Arial, sans-serif'; g.fillText('250 ml, 80 mg caffeine', x0 + 178, 1394);
    }
    tx.needsUpdate = true;
  }

  // --- the ice table -------------------------------------------------------
  const disc = new T.Group(), wheel = new T.Group(); disc.add(wheel); scene.add(disc);
  const STEP = Math.PI * 2 / CANS.length, face = document.createElement('canvas'), bump = document.createElement('canvas');
  face.width = face.height = 2048; bump.width = bump.height = 1024;
  const faceTex = new T.CanvasTexture(face), bumpTex = new T.CanvasTexture(bump); faceTex.encoding = T.sRGBEncoding; faceTex.anisotropy = 8;
  function carve() {
    const low = innerWidth <= 760; // on phones the chosen can sits at the bottom of the dial, so the names flip
    let r = 4711; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, g = face.getContext('2d'), b = bump.getContext('2d'), R = 1024;
    g.setTransform(1, 0, 0, 1, 0, 0); b.setTransform(.5, 0, 0, .5, 0, 0);
    let q = g.createRadialGradient(R, R, 0, R, R, R); q.addColorStop(0, '#5fa9ac'); q.addColorStop(.5, '#7fbfc0'); q.addColorStop(.82, '#a9d6d4'); q.addColorStop(1, '#e6f6f2');
    g.fillStyle = q; g.fillRect(0, 0, 2048, 2048); b.fillStyle = '#808080'; b.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 170; i++) { // milky depth
      const x = rnd() * 2048, y = rnd() * 2048, s = 60 + rnd() * 260; q = g.createRadialGradient(x, y, 0, x, y, s); const w = rnd() > .45; q.addColorStop(0, w ? 'rgba(240,252,250,.26)' : 'rgba(10,80,90,.24)'); q.addColorStop(1, w ? 'rgba(240,252,250,0)' : 'rgba(10,80,90,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    const crack = (x, y, a, len, w) => {
      while (len > 0) {
        const s = 20 + rnd() * 46, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s;
        for (const [c, col, k] of [[g, 'rgba(255,255,255,.2)', 7], [g, 'rgba(255,255,255,.75)', 1], [b, '#222', 1.6]]) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); }
        if (rnd() < .2 && w > .9) crack(nx, ny, a + (rnd() - .5) * 2.2, len * .5, w * .6);
        x = nx; y = ny; a += (rnd() - .5) * .75; len -= s;
      }
    };
    for (let i = 0; i < 26; i++) crack(rnd() * 2048, rnd() * 2048, rnd() * 7, 300 + rnd() * 800, 1 + rnd() * 2);
    for (let i = 0; i < 900; i++) { const x = rnd() * 2048, y = rnd() * 2048, s = 1 + rnd() * rnd() * 7; g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = 'rgba(8,70,80,.35)'; g.lineWidth = 1; g.stroke(); }
    for (let i = 0; i < 5000; i++) { b.fillStyle = rnd() > .5 ? '#9a9a9a' : '#6a6a6a'; b.fillRect(rnd() * 2048, rnd() * 2048, 2 + rnd() * 5, 2 + rnd() * 5); }
    // the dial, cut into the surface
    for (const [c, col] of [[g, '#0b525b'], [b, '#000']]) {
      c.save(); c.translate(R, R); c.fillStyle = c.strokeStyle = col;
      for (let i = 0; i < 120; i++) { c.save(); c.rotate(i * Math.PI / 60); c.fillRect(R * .965, -2.5, -(i % 5 ? 24 : 50), i % 5 ? 5 : 9); c.restore(); }
      c.lineWidth = 5; for (const k of [.345, .36]) { c.beginPath(); c.arc(0, 0, R * k, 0, 7); c.stroke(); }
      c.font = '900 50px Anybody, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      CANS.forEach((x, k) => { const s = x.name, half = (s.length - 1) / 2 * .043; [...s].forEach((ch, i) => { const q = low ? -1 : 1; c.save(); c.rotate(-k * STEP - q * (half - i * .043)); c.translate(R * .875, 0); c.rotate(q * Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); }); });
      c.restore();
    }
    faceTex.needsUpdate = bumpTex.needsUpdate = true;
  }
  {
    const top = new T.Mesh(new T.CircleGeometry(1, 128), new T.MeshStandardMaterial({ map: faceTex, bumpMap: bumpTex, bumpScale: .01, roughness: .26, metalness: .05, envMapIntensity: .55 })); top.receiveShadow = true; wheel.add(top);
    const iceEdge = new T.MeshStandardMaterial({ color: '#7cc0c0', roughness: .16, envMapIntensity: .8 }); iceEdge.color.convertSRGBToLinear();
    const lip = new T.Mesh(new T.TorusGeometry(1, .016, 12, 160), iceEdge); wheel.add(lip);
    const side = new T.Mesh(new T.CylinderGeometry(1.004, .97, .12, 128, 1, true).rotateX(Math.PI / 2), iceEdge); side.position.z = -.06; wheel.add(side);
  }
  const needle = new T.Group(); disc.add(needle);
  {
    const s = new T.Shape(); s.moveTo(-.055, 0); s.lineTo(.055, 0); s.lineTo(.02, .29); s.lineTo(0, .335); s.lineTo(-.02, .29);
    const m = new T.MeshStandardMaterial({ color: '#d8431a', roughness: .35, metalness: .1, envMapIntensity: .5 }), o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .012, bevelSize: .004, bevelThickness: .004 }), m); m.color.convertSRGBToLinear(); o.position.z = .05; o.castShadow = true; needle.add(o);
    const hub = new T.Mesh(new T.CylinderGeometry(.085, .1, .09, 48).rotateX(Math.PI / 2), metal); hub.position.z = .045; hub.castShadow = true; needle.add(hub);
  }

  // fruit
  const cut = (rind, pith, flesh, vein, seg, seeds) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
    const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }; ring(128, rind); ring(119, pith);
    if (seg) for (let i = 0; i < seg; i++) {
      g.save(); g.rotate(i / seg * Math.PI * 2); const a = Math.PI / seg - .045; g.beginPath(); g.moveTo(13, 0); g.lineTo(98 * Math.cos(a), -98 * Math.sin(a)); g.quadraticCurveTo(114, 0, 98 * Math.cos(a), 98 * Math.sin(a)); g.closePath(); g.lineJoin = 'round';
      const q = g.createRadialGradient(0, 0, 10, 0, 0, 108); q.addColorStop(0, vein); q.addColorStop(.6, flesh); q.addColorStop(1, flesh); g.fillStyle = q; g.fill(); g.clip(); g.strokeStyle = vein; g.globalAlpha = .5; for (let j = -5; j < 6; j++) { g.beginPath(); g.moveTo(24, 0); g.quadraticCurveTo(65, j * 5, 108, j * 9); g.lineWidth = 1.6; g.stroke(); } g.restore();
    } else { const q = g.createRadialGradient(0, 0, 8, 0, 0, 119); q.addColorStop(0, vein); q.addColorStop(1, flesh); ring(119, q); }
    if (seeds) for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * 6.283); g.fillStyle = seeds; g.beginPath(); g.ellipse(52 + (i % 3) * 9, 0, 9, 3.6, 0, 0, 7); g.fill(); g.restore(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  };
  const lin = m => (m.color.convertSRGBToLinear(), m), wetM = o => lin(new T.MeshStandardMaterial({ roughness: .22, envMapIntensity: .55, ...o }));
  const slices = {}, slice = (n, r, ...a) => { const f = wetM({ map: cut(...a) }); slices[n] = { geo: new T.CylinderGeometry(r, r, .026, 48).rotateX(Math.PI / 2), m: [wetM({ color: a[0] }), f, f] }; };
  slice('orange', .088, '#f0641c', '#ffd9a8', '#c21d1a', '#ff7a3a', 10); slice('yuzu', .068, '#f2b51d', '#fff3cf', '#ffd65a', '#fff0b0', 10); slice('lime', .068, '#4f8f1e', '#eef7c8', '#a9cf3e', '#e2f0a0', 9);
  slice('cucumber', .062, '#2f6b2a', '#cfe8a8', '#c4e29a', '#eef8d2', 0, '#f8fbe6'); slice('grapefruit', .104, '#f7a04a', '#ffe9cf', '#f0484e', '#ff938a', 11); slice('lemon', .08, '#f4cf1f', '#fffbe0', '#ffe45c', '#fff8c0', 10); slice('ginger', .056, '#b98a4a', '#f3dc96', '#edd07c', '#f8e8b4', 0);
  const peachSkin = wetM({ color: '#ff9a5e', roughness: .6 }), peachCut = wetM({ map: cut('#e8623a', '#ffcf7e', '#ffdb95', '#d8452c', 0) }), pit = wetM({ color: '#7a3318', roughness: .7 }), berry = wetM({ color: '#23081f', roughness: .12, envMapIntensity: 1.3 }), leafM = wetM({ color: '#2f7d3c', side: T.DoubleSide, roughness: .5 }), red = wetM({ color: '#d4160f', roughness: .12, envMapIntensity: 1.1 }), stem = wetM({ color: '#3f7a2a' });
  const leafG = new T.SphereGeometry(.06, 16, 8).scale(.62, 1, .12), berryG = new T.SphereGeometry(.026, 18, 14);
  const chilliG = (() => { const c = new T.CatmullRomCurve3([[0, .13, 0], [.012, .05, 0], [.004, -.04, 0], [.04, -.13, 0]].map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, 24, .023, 12), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 13) / 24, a = c.getPointAt(k); v.fromBufferAttribute(p, i).sub(a).multiplyScalar(Math.pow(1 - k, .55) * (k < .06 ? .8 : 1) + .02).add(a); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  function fruit(n) {
    const g = new T.Group(), M = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    if (slices[n]) { M(slices[n].geo, slices[n].m, 0, 0, .02); }
    else if (n === 'peach') { M(new T.SphereGeometry(.088, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), peachSkin, 0, 0, .06); M(new T.CircleGeometry(.088, 40), peachCut, 0, 0, .061); M(new T.SphereGeometry(.03, 16, 12).scale(1, 1.3, .7), pit, 0, 0, .064); }
    else if (n === 'currant') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .021 * Math.sqrt(i * 1.9); M(berryG, berry, Math.cos(a) * r, Math.sin(a) * r, .026 + (i < 3 ? .034 : 0)); }
    else if (n === 'mint') for (let i = 0; i < 4; i++) { const o = M(leafG, leafM, 0, 0, .03 + i * .006); o.rotation.set(.35, 0, i * 1.6); o.translateY(.05); }
    else if (n === 'chilli') { M(chilliG, red, 0, 0, .026); const s = M(new T.CylinderGeometry(.005, .012, .05, 8), stem, -.002, .15, .026); s.rotation.z = .3; }
    return g;
  }
  const items = CANS.map((c, k) => {
    const a = k * STEP, g = new T.Group(); g.position.set(Math.cos(a) * .625, Math.sin(a) * .625, 0); wheel.add(g);
    const cp = makeCan(c.id), seat = new T.Group(); seat.position.set(0, 0, .115); seat.rotation.set(.12, 0, -.2); seat.scale.setScalar(.172); cp.g.rotation.y = -Math.PI / 2; seat.add(cp.g); g.add(seat);
    [[-.165, .13], [.155, .175], [-.15, -.15], [.2, -.02], [.14, -.19]].forEach(([x, y], i) => { const f = fruit(c.on_ice[i]); f.position.set(x, y, 0); f.rotation.set((i % 2 ? .16 : -.1), (i % 3 - 1) * .16, i * 1.9 + k); g.add(f); });
    return { a, g, seat, cp };
  });
  { // loose ice
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize().multiplyScalar(.62); v.lerp(n, .32); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
    const m = new T.MeshPhysicalMaterial({ color: '#9fd3d3', roughness: .05, transparent: true, opacity: .5, envMapIntensity: 1.3, clearcoat: 1, flatShading: true }), n = 132, ice = new T.InstancedMesh(g, m, n), o = new T.Object3D(); let r = 99; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const k = i % 6, near = i < 96, a = near ? k * STEP + (rnd() - .5) * .86 : k * STEP + STEP / 2 + (rnd() - .5) * .3, d = near ? .43 + rnd() * .36 : .4 + rnd() * .4, s = .026 + rnd() * .05;
      const lx = d * Math.cos(a - k * STEP) - .625, ly = d * Math.sin(a - k * STEP); if (Math.abs(lx) < .1 && Math.abs(ly) < .25) { o.scale.setScalar(0); } else o.scale.setScalar(s);
      o.position.set(Math.cos(a) * d, Math.sin(a) * d, s * .4); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.updateMatrix(); ice.setMatrixAt(i, o.matrix);
    }
    ice.castShadow = true; wheel.add(ice);
  }

  // --- parachute ---------------------------------------------------------
  const chute = new T.Group(); chute.position.y = 1.3; can.add(chute); chute.visible = false;
  const chTex = document.createElement('canvas'); chTex.width = 512; chTex.height = 4;
  const chMap = new T.CanvasTexture(chTex); chMap.encoding = T.sRGBEncoding; chMap.magFilter = T.NearestFilter;
  {
    const N = 12, g = new T.SphereGeometry(2.1, N * 8, 14, 0, Math.PI * 2, 0, 1.25), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) / 2;
      const puff = Math.abs(Math.sin(a * N / 2));
      const k = 1 + .09 * puff * r;
      p.setXYZ(i, x * k, y * .82 + 2.0 + puff * .16 * r * r, z * k);
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: chMap, side: T.DoubleSide, roughness: .8, envMapIntensity: .5 }));
    chute.add(m);
    const pts = [];
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; pts.push(0, 0, 0, Math.cos(a) * 2, 2.56, Math.sin(a) * 2); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    chute.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#10262b' })));
  }
  function chuteCols(c) {
    const g = chTex.getContext('2d');
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff1dc' : c.color; g.fillRect(i * 512 / 12, 0, 512 / 12 + 1, 4); }
    chMap.needsUpdate = true;
  }

  // --- clouds ------------------------------------------------------------
  const puff = seed => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d');
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const blobs = [];
    for (let i = 0; i < 26; i++) { const x = 90 + rnd() * 332, e = 1 - Math.abs(x - 256) / 240; blobs.push([x, 205 - rnd() * 95 * e, 26 + rnd() * 48 * e]); }
    const lay = (dx, dy, k, col) => { g.fillStyle = col; for (const b of blobs) { g.beginPath(); g.arc(b[0] + dx, b[1] + dy, b[2] * k, 0, 7); g.fill(); } };
    g.filter = 'blur(7px)'; lay(4, 16, 1, '#f0b592'); lay(0, 4, .97, '#ffe0c6'); lay(-5, -8, .84, '#ffffff'); g.filter = 'none';
    { g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, 196, 0, 250); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 190, 512, 110); }
    return new T.CanvasTexture(c);
  };
  const texs = [11, 222, 3333].map(puff); texs.forEach(t => t.encoding = T.sRGBEncoding);
  const clouds = Array.from({ length: 34 }, (_, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(1.7, 1), new T.MeshBasicMaterial({ map: texs[i % 3], transparent: true, depthWrite: false }));
    const near = i % 5 === 0;
    m.userData = { z: near ? 3 + Math.random() * 2.5 : -2 - Math.random() * 13, rank: ((i * 13) % 34) / 34, s: near ? 2 + Math.random() : 2.4 + Math.random() * 3.4, u: Math.random() * 2 - 1 };
    m.position.set(0, (Math.random() * 2 - 1) * 8, m.userData.z); m.scale.setScalar(m.userData.s);
    if (i % 2) m.scale.x *= -1;
    m.renderOrder = near ? 5 : -1; scene.add(m); return m;
  });

  // --- stars, wind, spray --------------------------------------------------
  const cloudOf = (n, f, mat) => {
    const g = new T.BufferGeometry(), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(f(i), i * 3);
    g.setAttribute('position', new T.BufferAttribute(a, 3)); const p = new T.Points(g, mat); p.frustumCulled = false; scene.add(p); return p;
  };
  const stars = cloudOf(420, () => [(Math.random() * 2 - 1) * 16, Math.random() * 13 - 4, -14], new T.PointsMaterial({ color: '#fff1dc', size: .055, transparent: true, depthWrite: false }));
  const N = 110, wg = new T.BufferGeometry(), wa = new Float32Array(N * 6), ws = Array.from({ length: N }, () => [(Math.random() * 2 - 1) * 7, (Math.random() * 2 - 1) * 5, -5 + Math.random() * 9]);
  wg.setAttribute('position', new T.BufferAttribute(wa, 3));
  const wind = new T.LineSegments(wg, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); wind.frustumCulled = false; scene.add(wind);
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const g = dot.getContext('2d'); g.fillStyle = '#fff'; g.arc(16, 16, 14, 0, 7); g.fill(); }
  const S = 170, sv = Array.from({ length: S }, () => [0, 0, 0]);
  const spray = cloudOf(S, () => [0, -99, 0], new T.PointsMaterial({ size: .1, map: new T.CanvasTexture(dot), transparent: true, depthWrite: false }));
  spray.renderOrder = 6; let sprayT = 9;

  // --- state -------------------------------------------------------------
  let open = 0, opened = false, turn = 0, turnV = 0, kick = 0, chuteTo = 0, chuteK = 0, chuteV = 0, active = 0, dock = 1, ang = 0, zoom = 0, born = null, px = 0, py = 0;
  const pose = { x: 0, y: 0, h: 300, rx: 0, ry: 0, rz: 0 }; let first = true;
  const tmp = new T.Vector3(), tint = new T.Color(), cHi = new T.Color('#78b3b4'), cLo = new T.Color('#ffffff');
  const qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler(), pb = new T.Vector3(), sb = new T.Vector3(), Z = { x: 0, y: 0, R: 1 };

  return {
    size() {
      W = innerWidth; H = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
      gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); first = true;
    },
    paint() { Object.values(skins).forEach(label); carve(); },
    flavour(c) { active = CANS.indexOf(c); hero.shell.material = skins[c.id].m; chuteCols(c); spray.material.color.set(c.color).lerp(cLo, .35); opened = false; open = 0; },
    crack() {
      opened = true; kick = 1; sprayT = 0; turnV += 4;
      spin.updateWorldMatrix(true, false); tmp.set(0, 1.3, .2).applyMatrix4(spin.matrixWorld);
      const p = spray.geometry.attributes.position, up = new T.Vector3(0, 1, 0).transformDirection(spin.matrixWorld);
      for (let i = 0; i < S; i++) {
        p.setXYZ(i, tmp.x, tmp.y, tmp.z); const v = 2 + Math.random() * 5.5;
        sv[i] = [up.x * v + (Math.random() - .5) * 2.6, up.y * v + (Math.random() - .5) * 1.4, up.z * v + (Math.random() - .5) * 2.4];
      }
    },
    push(dx) { turnV = dx * .55; turn += dx * .011; },
    chute(v) { chuteTo = v ? 1 : 0; },
    // tb: { x, y, R in px, base angle, ang, zoom 0/1, zx, zy in px, dock 0/1, mx, my -1..1 }
    frame(dt, t, want, alt, speed, tb) {
      const e = first ? 1 : 1 - Math.exp(-dt * 11), u = viewH / H, life = calm ? 0 : 1;
      if (born === null) { born = calm ? 9 : 0; ang = tb.ang; }
      born += dt; const intro = 1 - Math.pow(1 - Math.min(1, born / 1.9), 4);

      // the table
      disc.visible = tb.y + tb.R * (1 + zoom) > -60; sun.castShadow = disc.visible;
      if (disc.visible) {
        const s = 1 - Math.exp(-dt * 8); ang += (tb.ang - ang) * (first ? 1 : s); zoom += (tb.zoom - zoom) * (1 - Math.exp(-dt * 5)); px += (tb.mx - px) * s * .5; py += (tb.my - py) * s * .5;
        const R = tb.R * (1 + zoom * .6), depth = -1.3 - zoom * 1.3, pp = (10 - depth) / 10;
        const cx = tb.x + (tb.zx - Math.cos(tb.base) * R * .625 - tb.x) * zoom + (1 - intro) * tb.R * .9, cy = tb.y + (tb.zy + Math.sin(tb.base) * R * .625 - tb.y) * zoom;
        disc.position.set((cx - W / 2) * u * pp, (H / 2 - cy) * u * pp, depth); disc.scale.setScalar(R * u * pp);
        disc.rotation.set(-.1 + py * .05 * life, .1 + px * .06 * life, 0);
        wheel.rotation.z = tb.base - ang * STEP - (1 - intro) * 2.6; needle.rotation.z = tb.base - Math.PI / 2;
        items.forEach((it, k) => { it.g.rotation.z = it.a - tb.base; it.seat.visible = k !== active; });
      }

      // the can: seated in the ice, or following the slot the page asks for
      for (const k in pose) pose[k] += (want[k] - pose[k]) * e;
      dock += (tb.dock - dock) * (first ? 1 : 1 - Math.exp(-dt * (tb.dock ? 7 : 4.5))); first = false; if (Math.abs(dock - tb.dock) < .002) dock = tb.dock;
      const free = 1 - dock, sway = life * (1 - want.land) * free;
      kick *= Math.exp(-dt * 3);
      can.position.set((pose.x - W / 2) * u, (H / 2 - pose.y) * u + Math.sin(t * 1.3) * .045 * sway, 0);
      can.scale.setScalar(pose.h * u / 2.85);
      eu.set(pose.rx + kick * .5, 0, pose.rz + Math.sin(t * .9) * .05 * sway + Math.max(-.25, Math.min(.25, speed * .00005))); can.quaternion.setFromEuler(eu);
      turn += turnV * dt; turnV *= Math.exp(-dt * 2.4); 
      // the label is printed twice, so half a turn always brings a front round
      if (Math.abs(turnV) < .7 || dock > .5) turn += (Math.round(turn / Math.PI) * Math.PI - turn) * (1 - Math.exp(-dt * (dock > .5 ? 9 : 1.6)));
      if (dock > 0) {
        const seat = items[active].seat; seat.updateWorldMatrix(true, false); seat.matrixWorld.decompose(pb, qb, sb);
        const k = dock * dock * (3 - 2 * dock); can.position.lerp(pb, k); can.position.z += Math.sin(k * Math.PI) * 1.1; can.quaternion.slerp(qb, k); can.scale.setScalar(can.scale.x + (sb.x - can.scale.x) * k);
      }
      spin.rotation.y = (pose.ry + Math.sin(t * .5) * .3 * sway) * free - Math.PI / 2 * dock + turn;
      open += ((opened ? 1 : 0) - open) * (1 - Math.exp(-dt * 12));
      hole.scale.set(Math.max(.001, open), 1, Math.max(.001, open * .8));
      tabP.rotation.x = -kick * (opened ? 1.1 : 0);

      chuteV += ((chuteTo - chuteK) * 130 - chuteV * 13) * dt; chuteK += chuteV * dt;
      chute.visible = chuteK > .02; const ck = Math.max(.01, chuteK);
      chute.scale.set(ck, .35 + ck * .65, ck); chute.rotation.z = Math.sin(t * .8) * .06 * life; chute.rotation.y = .2;

      // clouds
      const low = alt < 8500 ? 1 : 0, hi = Math.max(0, Math.min(1, (24000 - alt) / 16000));
      const mid = Math.exp(-(((alt - 6200) / 1500) ** 2)), dens = alt > 25000 ? 0 : Math.max(mid, .16 * hi, low * .3 * Math.min(1, alt / 1500));
      tint.copy(cHi).lerp(cLo, Math.max(0, Math.min(1, (9500 - alt) / 2500)));
      const fall = (calm ? 0 : .7) + speed * .0016;
      for (const m of clouds) {
        const d = m.userData, half = (10 - d.z) * Math.tan(Math.PI / 12) + d.s;
        m.position.y += fall * dt * (d.z > 0 ? 1.7 : 1.2);
        if (m.position.y > half) { m.position.y = -half; d.u = Math.random() * 2 - 1; }
        if (m.position.y < -half) m.position.y = half;
        m.position.x = d.u * half * Math.max(1, cam.aspect) * .95;
        const want = Math.max(0, Math.min(1, (dens - d.rank) * 6 + .3)) * (d.z > 0 ? mid * .95 : .95);
        m.material.opacity += (want - m.material.opacity) * Math.min(1, dt * 5); m.visible = m.material.opacity > .01; m.material.color.copy(tint);
      }
      stars.material.opacity = Math.max(0, Math.min(1, (alt - 15000) / 9000)); stars.visible = alt > 15000;
      stars.position.y = (30000 - alt) * .0003;

      // wind
      const sp = Math.min(1, Math.abs(speed) / 2600), len = .12 + sp * 1.7;
      for (let i = 0; i < N; i++) {
        const s = ws[i]; s[1] += (calm ? 0 : 2.4 + speed * .006) * dt; if (s[1] > 4) s[1] = -4; if (s[1] < -4) s[1] = 4;
        wa[i * 6] = wa[i * 6 + 3] = s[0]; wa[i * 6 + 1] = s[1]; wa[i * 6 + 4] = s[1] - len; wa[i * 6 + 2] = wa[i * 6 + 5] = s[2];
      }
      wg.attributes.position.needsUpdate = true; wind.material.opacity = calm ? 0 : .1 + sp * .5;

      // spray
      sprayT += dt; spray.visible = sprayT < 1.8;
      if (spray.visible) {
        const p = spray.geometry.attributes.position;
        for (let i = 0; i < S; i++) { const v = sv[i]; v[1] += (calm ? -4 : 2.2) * dt; const k = Math.exp(-dt * 1.1); v[0] *= k; v[2] *= k; p.setXYZ(i, p.getX(i) + v[0] * dt, p.getY(i) + v[1] * dt, p.getZ(i) + v[2] * dt); }
        p.needsUpdate = true; spray.material.opacity = Math.max(0, 1 - sprayT / 1.7);
      }
      gl.render(scene, cam);
    }
  };
};
