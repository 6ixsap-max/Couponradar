{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const ease = x => (x = clamp(x)) * x * (3 - 2 * x), fmt = n => Math.round(n).toLocaleString('en-GB');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('plummet.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('plummet.' + k, JSON.stringify(v)); } catch {} } };

  let ride = 0, riding = false, dropped = false;

  // ---------------------------------------------------------------- sound
  const snd = { on: store.get('sound', true), ctx: null, wind: null };
  function wake() {
    if (snd.ctx || !snd.on) { snd.ctx?.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = snd.ctx = new C(), b = snd.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    snd.out = c.createGain(); snd.out.connect(c.destination);
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 300; f.Q.value = .6; const g = c.createGain(); g.gain.value = 0;
    n.connect(f).connect(g).connect(snd.out); n.start(); snd.wind = { f, g };
  }
  function hiss(len, freq, vol, to = freq, type = 'highpass') {
    if (!snd.on || !snd.ctx) return; const c = snd.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    n.buffer = snd.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(g).connect(snd.out); n.start(t, Math.random()); n.stop(t + len);
  }
  function tone(from, to, len, vol, type = 'sine') {
    if (!snd.on || !snd.ctx) return; const c = snd.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(snd.out); o.start(t); o.stop(t + len);
  }
  const gust = v => { if (!snd.wind) return; const t = snd.ctx.currentTime; snd.wind.g.gain.setTargetAtTime(snd.on ? v * .28 : 0, t, .12); snd.wind.f.frequency.setTargetAtTime(220 + v * 1100, t, .12); };
  const paintSound = () => { $('sound').textContent = snd.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', snd.on); };
  $('sound').onclick = () => { snd.on = !snd.on; store.set('sound', snd.on); wake(); paintSound(); tone(500, 800, .12, .12); };
  paintSound();

  // ---------------------------------------------------------------- 3D, if the browser has it
  let world = null, flight = null;
  try { world = window.THREE && World($('gl'), calm); } catch (e) { console.warn('No 3D here:', e.message); }
  if (!world) $('can').hidden = true;

  // ---------------------------------------------------------------- wordmark
  const word = $('word'), L = [...'PLUMMET'], stretch = L.map(() => 1), rest = i => 1 + Math.pow(i / 6, 1.35);
  word.innerHTML = L.map(c => `<span aria-hidden="true">${c}</span>`).join('');
  const letters = [...word.children]; let tallest = 3, mx = -1;
  function fitWord() {
    word.style.fontSize = '100px'; const w = letters.reduce((a, e) => a + e.offsetWidth, 0), room = word.clientWidth, px = 100 * room / w * .985;
    word.style.fontSize = px + 'px';
    const g = document.createElement('canvas').getContext('2d'); g.font = '900 100px Anybody, "Arial Black", sans-serif'; const m = g.measureText('P'), cap = m.actualBoundingBoxAscent;
    const asc = m.fontBoundingBoxAscent ?? 90, desc = m.fontBoundingBoxDescent ?? 25, top = (100 - (asc + desc)) / 2 + asc - cap;
    word.style.setProperty('--cap', top + '%'); word.style.marginTop = -top / 100 * px + 'px';
    tallest = innerHeight * (innerWidth < 760 ? .5 : .66) / (cap / 100 * px);
  }
  let my = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });

  // ---------------------------------------------------------------- cans
  let can = null;
  $('dots').innerHTML = CANS.map((c, i) => `<button type="button" data-i="${i}" style="--c:${c.color}" aria-label="${c.name}"></button>`).join('');
  function pick(c) {
    if (c === can) return; const quick = !can; can = c;
    root.style.setProperty('--acc', c.acc); root.style.setProperty('--on', c.on); root.style.setProperty('--c', c.color);
    $('t-name').innerHTML = c.name.split(' ').map(w => `<span>${w}</span>`).join(''); $('t-taste').textContent = c.taste;
    [...$('dots').children].forEach((b, i) => b.setAttribute('aria-current', CANS[i] === c));
    $('spec').innerHTML = `<h2>${c.name}</h2><h3>${c.taste}</h3><p>${c.text}</p><div class="bars">${Object.entries(c.bars).map(([k, v]) => `<div>${k}<i style="--v:${v}%"></i></div>`).join('')}</div>
      <div class="nums"><div><b>80 mg</b><span>caffeine</span></div><div><b>${c.sugar * 2.5} g</b><span>sugar</span></div><div><b>${c.kcal}</b><span>kcal a can</span></div></div>`;
    world?.flavour(c); flight?.colour(c.color);
    if (!quick) { hiss(.22, 2600, .1, 900, 'bandpass'); tone(150, 90, .08, .12); }
  }

  // ---------------------------------------------------------------- the ice table: scroll position is the only truth, drag just moves the scroll
  const N = CANS.length, tb = { x: 0, y: 0, R: 1, base: Math.PI, ang: 0, zoom: 0, zx: 0, zy: 0, dock: 1, mx: 0, my: 0 }; let step = 1, tableEnd = 1, lock = null, zoomed = false, zoomY = 0;
  function tableSize() {
    const H = innerHeight, W = innerWidth, small = W <= 760; step = H * .7; tableEnd = $('table').offsetHeight - H;
    if (small) { tb.R = Math.min(W * 1.12, H * .5); tb.x = W / 2; tb.y0 = H * .035; tb.base = -Math.PI / 2; } else { tb.R = Math.min(H * .95, W * .57); tb.x = W * .99; tb.y0 = H * .54; tb.base = Math.PI; }
    const r = $('zoomslot').getBoundingClientRect(), s = $('stage').getBoundingClientRect(); tb.zx = r.left + r.width / 2; tb.zy0 = r.top - s.top + r.height / 2; tb.zh = Math.min(r.height, r.width * 3) * .9;
  }
  const turnTo = i => { lock = null; goTo(clamp(i, 0, N - 1) * step, 650); };
  function setZoom(v, focus = true) {
    if (v === zoomed) return; zoomed = v; zoomY = scrollY; $('t-menu').hidden = v; $('t-detail').hidden = !v; $('wheel').style.pointerEvents = v ? 'none' : '';
    wake(); hiss(.35, v ? 500 : 1800, .14, v ? 2200 : 500, 'bandpass'); if (focus) $(v ? 't-back' : 't-look').focus({ preventScroll: true });
  }
  function shove() { wake(); lock = CANS.indexOf(can); setZoom(false, false); tone(260, 60, .5, .3); hiss(1.2, 300, .3, 1600, 'bandpass'); goTo($('hero').offsetTop, 1700); }
  $('t-look').onclick = () => { ride++; const i = CANS.indexOf(can); scrollTo(0, i * step); setZoom(true); zoomY = i * step; };
  $('t-back').onclick = () => setZoom(false); $('t-drop').onclick = $('t-drop2').onclick = shove;
  $('dots').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); turnTo(+b.dataset.i); } };
  $('dots').onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const i = clamp(CANS.indexOf(can) + d, 0, N - 1); $('dots').children[i].focus({ preventScroll: true }); turnTo(i); } };
  addEventListener('keydown', e => { if (e.key === 'Escape' && zoomed) setZoom(false); });
  {
    const w = $('wheel'); let last = null, moved = 0, from = 0; const at = e => Math.atan2(-(e.clientY - tb.y), e.clientX - tb.x), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    w.addEventListener('pointerdown', e => { if (e.button) return; ride++; lock = null; last = at(e); moved = 0; from = Math.round(scrollY / step); w.classList.add('drag'); try { w.setPointerCapture(e.pointerId); } catch {} });
    w.addEventListener('pointermove', e => { if (last === null) return; const a = at(e), d = wrap(a - last); last = a; moved += Math.abs(d); scrollTo(0, clamp(scrollY - d / (Math.PI * 2 / N) * step, 0, (N - 1) * step)); });
    const up = e => { if (last === null) return; last = null; w.classList.remove('drag'); if (e.type === 'pointercancel') return;
      if (moved > .03) { const d = scrollY / step - from; return turnTo(Math.abs(d) < .12 ? from : d > 0 ? Math.max(from + 1, Math.round(from + d)) : Math.min(from - 1, Math.round(from + d))); }
      // a tap: which can is under it?
      let best = null, bd = tb.R * .3; const idx = CANS.indexOf(can); for (let k = 0; k < N; k++) { const a = tb.base + (k - idx) * Math.PI * 2 / N, d = Math.hypot(e.clientX - tb.x - Math.cos(a) * tb.R * .625, e.clientY - tb.y + Math.sin(a) * tb.R * .625); if (d < bd) { bd = d; best = k; } }
      if (best === idx) $('t-look').click(); else if (best !== null) turnTo(best); };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  }
  // arrow keys move inside a radio group
  const radios = (el, fn) => {
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) fn(b.dataset.id); });
    el.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = [...el.children], n = k[(k.indexOf(document.activeElement) + d + k.length) % k.length]; n.focus(); fn(n.dataset.id); });
  };

  const crack = () => { wake(); world?.crack(); hiss(.07, 1800, .7); tone(210, 70, .09, .4, 'square'); setTimeout(() => hiss(1.5, 4200, .22, 7500), 60); };
  $('crack').onclick = $('t-crack').onclick = crack;
  { // drag to spin, tap to open
    const h = $('can'); let x = null, moved = 0;
    h.addEventListener('pointerdown', e => { x = e.clientX; moved = 0; try { h.setPointerCapture(e.pointerId); } catch {} });
    h.addEventListener('pointermove', e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; moved += Math.abs(d); world?.push(d); });
    const up = () => { x = null; }; h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    h.addEventListener('click', e => { if (moved < 6 || e.detail === 0) crack(); moved = 0; });
    h.addEventListener('keydown', e => { const d = { ArrowLeft: -18, ArrowRight: 18 }[e.key]; if (d) { e.preventDefault(); world?.push(d); } });
  }

  // ---------------------------------------------------------------- caffeine curve
  const clock = h => { const x = ((h % 24) + 24) % 24, H = Math.floor(x); return `${H % 12 || 12}${x % 1 ? ':30' : ''} ${H < 12 ? 'am' : 'pm'}`; };
  const left = (h, a, n) => { let m = 0; const ke = Math.LN2 / 5, ka = 4; for (let i = 0; i < n; i++) { const t = h - a - i; if (t > 0) m += 80 * ka / (ka - ke) * (Math.exp(-ke * t) - Math.exp(-ka * t)); } return m; };
  for (const k of ['when', 'many', 'bed']) { const v = store.get(k); if (v != null) $(k).value = v; $(k).oninput = () => { store.set(k, +$(k).value); curve(); }; }
  function curve() {
    const a = +$('when').value, n = +$('many').value, bed = +$('bed').value, svg = $('curve'), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    $('when-o').textContent = clock(a); $('many-o').textContent = n; $('bed-o').textContent = clock(bed);
    const h0 = 6, h1 = 30, top = Math.max(90, n * 80), X = h => 4 + (h - h0) / (h1 - h0) * (W - 8), Y = m => H - 28 - m / top * (H - 62);
    let d = ''; for (let h = h0; h <= h1 + .01; h += .1) d += `${d ? 'L' : 'M'}${X(h).toFixed(1)} ${Y(left(h, a, n)).toFixed(1)}`;
    const m = left(bed, a, n), bx = X(bed), by = Y(m), end = bx > W * .6;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<path d="${d}L${X(h1)} ${Y(0)}L${X(h0)} ${Y(0)}Z" fill="#ffd2a1"/><path d="${d}" fill="none" stroke="#c2411a" stroke-width="5" stroke-linejoin="round"/>
      <line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#10262b" stroke-width="2"/>
      ${[6, 12, 18, 24, 30].map((h, i) => `<text x="${X(h)}" y="${H - 6}" fill="#10262b" text-anchor="${i ? i === 4 ? 'end' : 'middle' : 'start'}">${clock(h)}</text>`).join('')}
      <line x1="${bx}" x2="${bx}" y1="22" y2="${Y(0)}" stroke="#10262b" stroke-width="2" stroke-dasharray="3 5"/>
      <text x="${bx + (end ? -10 : 10)}" y="18" fill="#10262b" text-anchor="${end ? 'end' : 'start'}" font-weight="800" font-size="16">Bedtime, ${Math.round(m)} mg left</text>
      <circle cx="${bx}" cy="${by}" r="8" fill="#10262b" stroke="#fff6e8" stroke-width="3"/>`;
    const c = m / 80, share = c < .12 ? 'close to nothing' : c < .3 ? 'about a quarter of a can' : c < .42 ? 'about a third of a can' : c < .6 ? 'about half a can' : c < .85 ? 'about three quarters of a can' : c < 1.2 ? 'about a whole can' : `about ${(Math.round(c * 2) / 2)} cans`;
    $('verdict').textContent = a >= bed ? 'You’re drinking it after bedtime. Bold.' : `At ${clock(bed)} you’re still carrying ${Math.round(m)} mg, ${share}.` + (n === 5 ? ' That’s also your limit for the day.' : '');
  }
  const ro = new ResizeObserver(curve); ro.observe($('curve'));

  // ---------------------------------------------------------------- drop race
  const G = 9.81, DROP = 1000, RATE = 5;
  FALLERS.forEach(f => { f.k = f.v / 3.6; f.at = t => { const q = G * t / f.k; return f.k * f.k / G * (q > 20 ? q - Math.LN2 : Math.log(Math.cosh(q))); }; f.t = f.k / G * Math.acosh(Math.exp(Math.min(700, DROP * G / f.k ** 2))); });
  const secs = t => t < 60 ? t.toFixed(1) + ' s' : `${Math.floor(t / 60)} min ${Math.round(t % 60)} s`;
  let bet = null, racing = null;
  $('bets').innerHTML = FALLERS.map(f => `<button type="button" role="radio" aria-checked="false" data-id="${f.id}">${f.name}</button>`).join('');
  $('lanes').innerHTML = FALLERS.map(f => `<div class="lane" data-id="${f.id}"><svg viewBox="0 0 64 64" role="img" aria-label="${f.name}">${f.svg}</svg><b>${f.v} km/h</b></div>`).join('');
  const lanes = [...$('lanes').children].map(el => ({ el, i: el.firstChild, b: el.lastChild }));
  [...$('bets').children].forEach((b, i) => b.tabIndex = i ? -1 : 0);
  function setBet(id) { if (racing) return; bet = id;[...$('bets').children].forEach(b => { const me = b.dataset.id === id; b.setAttribute('aria-checked', me); b.tabIndex = me ? 0 : -1; }); lanes.forEach(l => l.el.classList.toggle('mine', l.el.dataset.id === id)); $('won').textContent = `Your pick: ${FALLERS.find(f => f.id === id).name.toLowerCase()}.`; }
  radios($('bets'), setBet);
  function drawRace(t) {
    const floor = $('lanes').clientHeight - 46;
    FALLERS.forEach((f, i) => { const l = lanes[i], done = t >= f.t, y = done ? 1 : f.at(t) / DROP, h = l.i.getBoundingClientRect().height || 60; l.i.style.transform = `translateY(${10 + y * (floor - h - 10)}px)`; l.b.textContent = t === 0 ? f.v + ' km/h' : done ? secs(f.t) : fmt(DROP - f.at(t)) + ' m'; });
  }
  const order = [...FALLERS].sort((a, b) => a.t - b.t), last = order[order.length - 2].t;
  function endRace() {
    drawRace(last); racing = null; $('drop').disabled = false; $('drop').textContent = 'Again';
    const win = order[0], me = FALLERS.find(f => f.id === bet), slow = order[order.length - 1];
    $('won').textContent = (!me ? `The falcon takes it in ${secs(win.t)}.` : me === win ? `Called it. The falcon lands in ${secs(win.t)}.` : `The falcon wins in ${secs(win.t)}. Yours needs ${secs(me.t)}.`) + ` The parachute will be along after ${secs(slow.t)}.`;
  }
  $('drop').onclick = () => { wake(); $('drop').disabled = true; $('drop').textContent = 'Falling'; $('won').textContent = 'They’re off.'; { const r = $('won').getBoundingClientRect(); if (r.bottom > innerHeight - 12) goTo(scrollY + r.bottom - innerHeight + 24, 500); } racing = { t: 0, n: 0 }; hiss(1.4, 300, .3, 1800, 'bandpass'); if (calm) { endRace(); } };

  // ---------------------------------------------------------------- pull test
  const cord = $('ripcord'), say = s => { cord.firstChild.textContent = s; }; let st = 'idle', timer = 0, t0 = 0, pulled = false;
  const setCord = (s, label) => { st = s; cord.className = s === 'wait' ? 'wait' : s === 'now' ? 'now' : ''; say(label); };
  const best = () => { const b = store.get('pull'); return b ? ` Your best is ${b} ms.` : ''; };
  function tug() {
    wake();
    if (st === 'idle') { pulled = false; world?.chute(false); setCord('wait', 'Wait'); $('time').textContent = 'Falling at 195 km/h. Wait for it.'; timer = setTimeout(() => { setCord('now', 'Pull!'); t0 = performance.now(); tone(880, 880, .12, .25, 'triangle'); }, 1400 + Math.random() * 2800); }
    else if (st === 'wait') { clearTimeout(timer); setCord('idle', 'Arm'); $('time').textContent = 'Too early. Your canopy is now wrapped around the plane.'; tone(200, 90, .3, .3, 'sawtooth'); }
    else { const ms = Math.round(performance.now() - t0), b = store.get('pull'); if (!b || ms < b) store.set('pull', ms); pulled = true; world?.chute(true); hiss(.5, 900, .7, 120, 'lowpass'); tone(120, 45, .4, .5); setCord('idle', 'Again'); $('time').textContent = `${ms} ms. You fell ${(ms / 1000 * 195 / 3.6).toFixed(1)} metres before the chute heard about it.${best()}`; }
  }
  cord.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); cord.focus({ preventScroll: true }); tug(); });
  cord.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tug(); } });
  cord.addEventListener('click', e => { if (e.detail === 0 && !e.pointerType) tug(); });
  if (store.get('pull')) $('time').textContent = 'Click, tap or press space.' + best();

  // ---------------------------------------------------------------- game shell
  const pit = $('cockpit'), fc = $('flight'); let nearT = 0, seen = false, attract = 0;
  try {
    flight = window.THREE && Flight(fc, {
      tick(s) { $('f-score').textContent = fmt(s.score); $('f-dist').textContent = fmt(s.dist) + ' m'; $('f-speed').textContent = s.speed; $('f-near').textContent = 'Close!'; $('f-near').classList.toggle('on', s.near); gust(clamp(s.speed / 320 + (s.near ? .4 : 0))); if (s.near && performance.now() - nearT > 220) { nearT = performance.now(); tone(420, 620, .1, .06, 'triangle'); } },
      can() { tone(520, 1040, .16, .22, 'triangle'); hiss(.4, 4000, .16, 7000); }, arch() { tone(330, 660, .3, .25, 'triangle'); },
      end(s) {
        hiss(.6, 700, .8, 80, 'lowpass'); tone(110, 35, .5, .6); gust(0); $('f-near').classList.remove('on');
        const b = store.get('fly', 0), rec = s.score > b; if (rec) store.set('fly', s.score);
        $('f-title').textContent = `${fmt(s.score)} points`; $('f-text').textContent = `You made it ${fmt(s.dist)} metres before the canyon won. ` + (rec ? 'That’s your best run.' : `Your best is ${fmt(b)}.`);
        $('f-go').textContent = 'Jump again'; $('f-help').textContent = 'Tip: diving is faster, and arches are worth 250.'; $('f-card').hidden = false; setTimeout(() => $('f-go').focus({ preventScroll: true }), 350);
      }
    });
  } catch (e) { console.warn('No game here:', e.message); }
  if (!flight) { $('f-go').hidden = true; $('f-help').textContent = 'The game needs WebGL, which this browser has switched off.'; }
  const io = new IntersectionObserver(es => { seen = es[0].isIntersecting; }); io.observe(pit);
  function play() { wake(); pit.classList.add('full'); document.body.classList.add('locked'); $('fhud').hidden = false; $('f-card').hidden = true; flight.clearKeys(); flight.size(); flight.start(); fc.focus({ preventScroll: true }); tone(300, 90, .5, .2); }
  function quit() { pit.classList.remove('full'); document.body.classList.remove('locked'); $('fhud').hidden = true; $('f-card').hidden = false; $('f-near').classList.remove('on'); $('f-title').textContent = 'Thread the canyon'; $('f-go').textContent = 'Jump'; const b = store.get('fly', 0); if (b) $('f-text').textContent = `Your best run is ${fmt(b)} points. The canyon gets narrower and you get faster.`; flight.demo(); flight.size(); gust(0); $('f-go').focus({ preventScroll: true }); }
  $('f-go').onclick = play; $('f-quit').onclick = quit;
  { // steer
    let sx = 0, sy = 0; const r = () => fc.getBoundingClientRect();
    fc.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    fc.addEventListener('pointermove', e => { if (flight?.mode !== 'play') return; const b = r(); if (e.pointerType === 'mouse') flight.steer((e.clientX - b.width / 2) / (b.width * .32), -(e.clientY - b.height / 2) / (b.height * .32)); else flight.steer((e.clientX - sx) / 70, -(e.clientY - sy) / 70); });
    const up = e => { if (e.pointerType !== 'mouse') flight?.steer(0, 0); }; fc.addEventListener('pointerup', up); fc.addEventListener('pointercancel', up);
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
    addEventListener('keydown', e => { if (!pit.classList.contains('full')) return; if (e.key === 'Escape') return quit(); const k = map[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k && flight.mode === 'play') { e.preventDefault(); flight.key(k, true); } });
    addEventListener('keyup', e => { const k = map[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) flight?.key(k, false); }); addEventListener('blur', () => flight?.clearKeys());
  }

  // ---------------------------------------------------------------- desert
  {
    const mesa = (y, seed, lo, hi) => { let r = seed, x = -40, d = `M-40 900V${y}`; const n = () => (r = r * 16807 % 2147483647) / 2147483647; while (x < 1640) { const w = 70 + n() * 190, h = lo + n() * (hi - lo), g = 40 + n() * 150; d += `H${x += g}l${14 + n() * 12} ${-h * .55} l8 ${-h * .45}h${w}l10 ${h * .4} l${18 + n() * 14} ${h * .6}`; x += w + 60; } return d + `H1700V900Z`; };
    $('desert').innerHTML = `<defs><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e88a4e"/><stop offset="1" stop-color="#a83c18"/></linearGradient></defs>
      <circle cx="1230" cy="430" r="92" fill="#fff3dc"/>
      <path d="${mesa(560, 77, 60, 170)}" fill="#f7b98c"/><path d="${mesa(610, 4242, 50, 190)}" fill="#ea9560"/><path d="${mesa(655, 991, 30, 120)}" fill="#d3713d"/>
      <path d="M-20 690C300 640 520 668 800 662s560-30 840 14V900H-20Z" fill="url(#gd)"/>
      <g fill="#8c2f12" opacity=".55"><path d="M120 742h150l-20 5H140zM1290 720h190l-24 6H1310zM380 700h90l-10 3h-66z"/></g>
      ${[[250, 1], [1420, 1.25], [1130, .6], [480, .55]].map(([x, s]) => `<g transform="translate(${x} ${s > .9 ? 770 : 706}) scale(${s})"><path d="M-6 0v-96a8 8 0 0 1 16 0V0zM-34-60a7 7 0 0 1 14 0v14h16v14h-18a12 12 0 0 1-12-12zM38-76a7 7 0 0 0-14 0v18H8v14h18a12 12 0 0 0 12-12z" fill="#0e5a5c"/><path d="M4-100a8 8 0 0 1 6 8V0H4z" fill="#0a4245"/><path d="M-6 0h90l20 6H8z" fill="#7c270d" opacity=".5"/></g>`).join('')}`;
    const t = document.createElement('div'); t.id = 'pad'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<svg viewBox="0 0 400 90"><ellipse cx="200" cy="45" rx="196" ry="42" fill="#fff1dc"/><ellipse cx="200" cy="45" rx="140" ry="30" fill="#c2411a"/><ellipse cx="200" cy="45" rx="84" ry="18" fill="#fff1dc"/><ellipse cx="206" cy="46" rx="36" ry="8" fill="#10262b" opacity=".55"/></svg>';
    t.style.cssText = 'position:absolute;z-index:1;width:min(430px,86vw);translate:-50% -50%;line-height:0'; $('desert').after(t);
  }

  // ---------------------------------------------------------------- the fall
  const secsEl = [...document.querySelectorAll('section[data-alt]')], slots = [...document.querySelectorAll('.slot')], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), skyC = SKY.map(s => [s[0], ...s.slice(1).map(rgb)]);
  $('ticks').innerHTML = Array.from({ length: 61 }, (_, i) => { const m = i * 500, y = -m * .06; return `<i class="${i % 2 ? '' : 'k'}" style="top:${y}px"></i>` + (i % 2 ? '' : `<em style="top:${y}px">${m / 1000} km</em>`); }).join('');
  let stops = [], S = [], maxY = 1;
  function measure() {
    const y0 = scrollY; maxY = Math.max(1, root.scrollHeight - innerHeight);
    stops = secsEl.map((s, i) => [i === secsEl.length - 1 ? maxY : Math.min(maxY - 1, s.getBoundingClientRect().top + y0), +s.dataset.alt]);
    S = slots.map(e => { const r = e.getBoundingClientRect(), ch = e.classList.contains('chute'), h = Math.min(r.height, r.width * (ch ? 2.1 : 3.2)); 
      // under a canopy the can is the bottom part of the slot
      const land = e.classList.contains('land') ? 1 : 0, big = ch ? (land ? r.height * .34 : h * .36) : h;
      return { x: r.left + r.width / 2, y: r.top + y0 + (ch ? (land ? r.height - big / 2 : r.height * .72) : r.height / 2), c: r.top + y0 + r.height / 2, h: big, rx: +e.dataset.rx, ry: +e.dataset.ry, rz: +e.dataset.rz, chute: ch ? 1 : 0, land }; });
    S[S.length - 1].c = Math.min(S[S.length - 1].c, maxY + innerHeight / 2);
    const g = S[S.length - 1]; $('pad').style.left = g.x + 'px'; $('pad').style.top = g.y + g.h / 2 - 2 + 'px';
  }
  const lerpStops = (a, x) => { let i = 1; while (i < a.length - 1 && x > a[i][0]) i++; const p = a[i - 1], q = a[i]; return mix(p[1], q[1], clamp((x - p[0]) / Math.max(1, q[0] - p[0]))); };
  const want = { x: 0, y: 0, h: 1, rx: 0, ry: 0, rz: 0, land: 0 };
  function slotAt(y) {
    const v = y + innerHeight / 2; let i = 0; while (i < S.length - 2 && v > S[i + 1].c) i++;
    const a = S[i], b = S[i + 1], t = ease((clamp((v - a.c) / (b.c - a.c)) - .2) / .6);
    for (const k of ['x', 'h', 'rx', 'ry', 'rz', 'land']) want[k] = mix(a[k], b[k], t); want.y = mix(a.y, b.y, t) - y;
    // below the pull test the chute opens whether you pulled or not
    if (i === 0) want.y = Math.min(want.y, innerHeight * .5);
    return b.land && t > .12;
  }
  let py = scrollY, speed = 0, prev = 0, alt = 30000, sky = '';
  const hit = $('can'), nf = [$('alt'), $('altpill'), $('temp'), $('air'), $('ticks')];
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000 || .016), t = now / 1000, y = scrollY; prev = now;
    if (pit.classList.contains('full')) { flight.frame(dt, t); py = y; return; }
    speed += ((y - py) / Math.max(dt, .008) - speed) * Math.min(1, dt * 9); if (Math.abs(speed) < 1) speed = 0; py = y;
    alt = lerpStops(stops, y);

    let i = 1; while (i < skyC.length - 1 && alt < skyC[i][0]) i++;
    const p = skyC[i - 1], q = skyC[i], k = clamp((p[0] - alt) / (p[0] - q[0])), css = [1, 2, 3].map(n => 'rgb(' + p[n].map((c, j) => Math.round(mix(c, q[n][j], k))) + ')'), key = css.join();
    if (key !== sky) { sky = key; css.forEach((c, n) => $('sky').style.setProperty('--s' + (n + 1), c)); }

    const km = alt / 1000, T = km < 11 ? 15 - 6.5 * km : km < 20 ? -56.5 : -56.5 + (km - 20), P = km < 11 ? Math.pow(1 - .0225577 * km, 5.25588) : km < 20 ? .22336 * Math.exp(-.157688 * (km - 11)) : .05403 * Math.pow(1 + (km - 20) / 216.65, -34.1632);
    nf[0].textContent = fmt(alt); nf[1].textContent = fmt(alt) + ' m'; nf[2].textContent = Math.round(T) + '°C'; nf[3].textContent = Math.round(P * 100) + '%'; nf[4].style.transform = `translateY(${alt * .06}px)`;

    const heroY = $('hero').offsetTop;
    if (y > heroY - innerHeight * 1.1 && y < heroY + innerHeight * 1.2) {
      const w = word.getBoundingClientRect();
      letters.forEach((e, n) => {
        const base = mix(1, tallest, (rest(n) - 1)), cx = w.left + w.width * (n + .5) / 7, pull = mx < 0 || calm ? 0 : Math.exp(-(((mx - cx) / (innerWidth * .09)) ** 2)) * .45;
        const to = base * (1 + pull * (n < 3 ? .8 : .25)) + (calm ? 0 : clamp(speed / 2600, -.35, 1.2) * (n + 2) * .16 + Math.sin(t * 1.1 + n * .7) * .035);
        stretch[n] += (to - stretch[n]) * Math.min(1, dt * 8); e.style.transform = `scaleY(${stretch[n].toFixed(3)})`;
      });
    }
    if (world) {
      const auto = slotAt(y); world.chute(auto || pulled);
      if (y <= tableEnd + 2) {
        if (lock !== null && !riding && y < tableEnd - 60) lock = null;
        const raw = clamp(y / step, 0, N - 1), f = Math.floor(raw), idx = lock ?? f + ease((raw - f - .22) / .56); tb.ang = idx; pick(CANS[Math.round(idx)]);
        if (zoomed && Math.abs(y - zoomY) > 60) setZoom(false, false);
      }
      tb.y = tb.y0 - Math.max(0, y - tableEnd) * 1.75; tb.zy = tb.zy0 - Math.max(0, y - tableEnd); tb.zoom = zoomed ? 1 : 0; tb.dock = !zoomed && y < tableEnd - innerHeight * .12 && !(lock !== null && dropped) ? 1 : 0;
      tb.mx = mx < 0 ? 0 : mx / innerWidth * 2 - 1; tb.my = mx < 0 ? 0 : my / innerHeight * 2 - 1;
      if (zoomed) Object.assign(want, { x: tb.zx, y: tb.zy, h: tb.zh, rx: .16, ry: -1.57, rz: -.1, land: 0 });
      $('dawn').style.opacity = clamp(1 - (y - tableEnd) / (innerHeight * .7)); $('alti').classList.toggle('off', y < tableEnd + innerHeight * .45);
      world.frame(dt, t, want, alt, speed, tb);
      const off = want.y + want.h / 2 < 0 || want.y - want.h / 2 > innerHeight || want.x < 0; hit.hidden = off || (y < tableEnd && !zoomed) || y > S[1].c + innerHeight * .4;
      if (!hit.hidden) { const w = want.h * .46; hit.style.width = w + 'px'; hit.style.height = want.h + 'px'; hit.style.transform = `translate(${want.x - w / 2}px,${want.y - want.h / 2}px) rotate(${-want.rz}rad)`; }
    }
    if (racing) { if (racing.n++ > 0) racing.t += dt * RATE; if (racing.t >= last) endRace(); else drawRace(racing.t); }
    if (flight && seen && (!calm || !attract)) { flight.frame(dt, t); attract = 1; }
    gust(clamp(Math.abs(speed) / 3200));
  }

  // ---------------------------------------------------------------- moving about
  function goTo(to, ms) {
    if (calm) { riding = dropped = false; return scrollTo(0, to); } riding = true; dropped = lock !== null; const from = scrollY, s = performance.now(), id = ++ride;
    (function step(n) { if (id !== ride) return; const k = clamp((n - s) / ms), e = k < .5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, mix(from, to, e)); if (k < 1) requestAnimationFrame(step); else riding = dropped = false; })(s);
  }
  for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => { ride++; riding = dropped = false; }, { passive: true });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const el = $(a.getAttribute('href').slice(1)); if (!el) return; e.preventDefault(); closeMenu();
    const y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY; goTo(y, clamp(Math.abs(y - scrollY) / 3, 700, 2200)); el.tabIndex = -1; el.style.outline = 'none'; el.focus({ preventScroll: true });
  });
  $('again').onclick = () => { wake(); pulled = false; tone(80, 900, 2.2, .12, 'sawtooth'); goTo(0, 2800); };
  const closeMenu = () => { $('nav').classList.remove('open'); $('menu').setAttribute('aria-expanded', false); };
  $('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('nav').classList.toggle('open'));
  const began = Date.now(); const eo = new IntersectionObserver(es => { if (es[0].isIntersecting) { const s = Math.round((Date.now() - began) / 1000); $('fell').textContent = `That was 30,000 metres in ${s < 60 ? s + ' seconds' : Math.floor(s / 60) + ' min ' + s % 60 + ' s'}.`; } }); eo.observe($('fell'));

  // ---------------------------------------------------------------- start
  function layout() { tableSize(); $('back').style.top = $('hero').offsetTop + 'px'; world?.size(); if (flight) { flight.size(); attract = 0; } fitWord(); measure(); if (!racing) drawRace(0); }
  addEventListener('resize', layout); const bo = new ResizeObserver(measure); bo.observe($('top'));
  pick(CANS[0]); world?.paint(); layout(); requestAnimationFrame(frame);
  const f = document.fonts; f && Promise.all([f.load('900 100px Anybody'), f.load('800 62px "Hanken Grotesk"')]).then(() => { world?.paint(); layout(); }).catch(() => {});
}
