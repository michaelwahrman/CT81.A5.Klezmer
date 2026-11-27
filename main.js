/* CT81.A5.Klezmer -- the page: the cycle, the clock, the sound, the camera, the controls and recording.
 * © 2026 Michael Wahrman. All rights reserved.
 *
 * The cycle (seconds):  pause looking down 3 · look up 2 · raise the violin 3 · play the medley (~180) · hold 1.5 ·
 * lower the violin 3 · look down 2 · (then the 3 s pause of the next cycle).
 * Clock: while the medley sounds, the picture follows the sound card's clock, so they cannot drift apart. While
 * recording, every frame moves the scene by exactly the frame's share of audio samples (rec.js, the CT61/CT72 recorder),
 * and the movie's sound is cut from the same rendered medley, so picture and sound are locked in the file.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const T = THREE, D2R = Math.PI / 180;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, u) => a + (b - a) * u;

  function toast(html, ms = 3500) { const t = $('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); }

  // ------------------------------------------------------------------ phone: the panel starts hidden (as CT78.A11)
  const ua = navigator.userAgent || '';
  const phone = (navigator.userAgentData && navigator.userAgentData.mobile) || /iPhone|iPod|Android.*Mobile/i.test(ua) ||
    (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
  if (phone || qs.get('panel') === '0') document.body.classList.add('nopanel');

  // ------------------------------------------------------------------ renderer, scene, camera
  const canvas = $('view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 400);
  let recording = false;
  function fit() {
    if (recording) return;
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { fit(); clearTimeout(fit.t); fit.t = setTimeout(prepareRecorder, 900); });
  fit();

  const WOMAN = 1.6, KID = 1.0;
  const S = CT81Scene.build(T, scene);

  // ------------------------------------------------------------------ the cycle
  const PH = { DOWN0: 3, LOOK: 2, RAISE: 3, HOLD: 1.5, LOWER: 3, DOWN1: 2 };
  let MUS = null, PLAY0 = PH.DOWN0 + PH.LOOK + PH.RAISE, PLAYLEN = 180, CYCLE = 194.5;
  let phases = [];
  function layout() {
    PLAYLEN = MUS ? MUS.length : 180;
    const a = [['Pause, looking down', PH.DOWN0], ['Looks up', PH.LOOK], ['Raises and prepares the violin', PH.RAISE], ['Plays the medley', PLAYLEN],
      ['Pauses', PH.HOLD], ['Puts the violin down', PH.LOWER], ['Looks down', PH.DOWN1]];
    let t = 0; phases = a.map(([name, d]) => { const p = { name, t0: t, t1: t + d }; t += d; return p; });
    CYCLE = t;
  }
  layout();

  // bow strokes, strings, positions: worked out once from the notes
  let BOW = null;
  function planBow() {
    const n = MUS.notes, S0 = 0.12, S1 = 0.56;
    let s = S0, dir = 1;
    BOW = n.map((x, i) => {
      if (i > 0 && !(x.legatoIn && x.dur < 0.2 && n[i - 1].dur < 0.2 && i % 2 === 1)) dir = -dir;   // a new stroke (two quick notes may share one)
      if (i > 0 && x.sec !== n[i - 1].sec) { dir = 1; s = S0 + 0.02; }                                    // each tune starts with a down-bow
      let len = clamp(0.07 + 0.32 * x.dur, 0.06, 0.4);
      if (dir > 0 && s + len > S1) { if (S1 - s < 0.06) dir = -1; else len = S1 - s; }
      if (dir < 0 && s - len < S0) { if (s - S0 < 0.06) { dir = 1; if (s + len > S1) len = S1 - s; } else len = s - S0; }
      const a = s; s = clamp(s + dir * len, S0, S1);
      const str = x.midi < 62 ? 0 : x.midi < 69 ? 1 : x.midi < 76 ? 2 : 3;
      return { a, b: s, str, shift: clamp((x.midi - 76) / 10, 0, 1) };
    });
  }

  // the pose at cycle time t (seconds). sm: smoothed values carried between frames
  const sm = { str: 1, shift: 0 };
  function stateAt(t, dt) {
    const st = { k: 0, bowS: 0.12, str: sm.str, shift: sm.shift, vib: 0, head: { turn: 0, nod: -25, roll: 4 }, eyeY: -0.6, blink: 0.5, sway: 0, kidsSway: 0, fingerTwitch: 0 };
    const pl = PLAY0, pe = PLAY0 + PLAYLEN;
    // A5 (request 33): body motion while she plays; targets here, smoothed at the end (zero when she is not playing)
    const bmT = { pitch: 0, yaw: 0, bob: 0, vio: 0, nod: 0, roll: 0 }; let bmTau = 0.6;
    const playHead = { turn: 22, nod: -20, roll: -11 };   // A3: head lower, leaning onto the violin
    if (t < PH.DOWN0) { /* looking down */ }
    else if (t < PH.DOWN0 + PH.LOOK) { const u = smooth((t - PH.DOWN0) / PH.LOOK); st.head.nod = lerp(-25, -4, u); st.eyeY = lerp(-0.6, -0.1, u); st.blink = 0.35; }   // A3: she lifts her head only a little, eyes still low
    else if (t < pl) {
      const u = (t - PH.DOWN0 - PH.LOOK) / PH.RAISE;
      st.k = smooth(u * 1.05); st.eyeY = lerp(-0.1, -0.55, smooth(u)); st.blink = 0.4;
      const h = smooth((u - 0.45) / 0.55);
      st.head = { turn: lerp(0, playHead.turn, h), nod: lerp(-4, playHead.nod, smooth(u)), roll: lerp(0, playHead.roll, h) };
      st.bowS = BOW ? BOW[0].a : 0.12;
    } else if (t < pe + PH.HOLD) {
      st.k = 1; st.head = { ...playHead }; st.eyeY = -0.3; st.blink = 0.55;
      if (MUS) {
        const mt = t - pl, i = CT81Music.noteIndexAt(MUS.notes, mt);
        if (i < 0) st.bowS = BOW[0].a;
        else {
          const n = MUS.notes[i], b = BOW[i], u = clamp((mt - n.t) / n.dur, 0, 1);
          st.bowS = lerp(b.a, b.b, u * u * (3 - 2 * u) * 0.35 + u * 0.65);
          const nxt = BOW[i + 1] && MUS.notes[i + 1];
          let strT = b.str, shT = b.shift;
          if (nxt && nxt.t - mt < 0.05) { strT = BOW[i + 1].str; shT = BOW[i + 1].shift; }
          const kk = 1 - Math.exp(-(dt || 0.016) / 0.035);
          sm.str += (strT - sm.str) * kk; sm.shift += (shT - sm.shift) * kk;
          st.str = sm.str; st.shift = sm.shift;
          st.vib = n.dur > 0.32 && mt - n.t > 0.25 && mt < n.t + n.dur ? 1 : 0;
          st.fingerTwitch = mt - n.t < 0.06 ? 0.08 : 0;
          const sec = MUS.sections[n.sec];
          // A3 (request 23): grief. A slow, small sway; eyes lowered and half closed (closed in the free laments);
          // between phrases (a rest, a breath between tunes, the end of a long note) her head sinks further
          // A5: the free laments are the ones with free >= 0.3; in the fast dances her eyes open a little and she sways in time
          // A5 (request 33): the whole body moves with the music. Laments: a slow, heavy sway from the feet (roll and a
          // little twist of the hips), leaning into long notes, rising a little on long high notes and sinking (knees
          // bending) on long low ones, the head nodding and tilting slowly, the violin's scroll lifting with a phrase.
          // Fast pieces: a sway every two beats, a small bounce and nod on the beat. The violin and bow hang from her
          // body, and her arms are solved to them each frame, so the bow stays on the string and the hands on the violin.
          {
            const beat = 60 / sec.bpm, u2 = clamp((mt - n.t) / n.dur, 0, 1), sung = mt < n.t + n.dur ? 1 : 0;
            const hi = clamp((n.midi - 67) / 10, -1, 1), longN = n.dur > 0.9 ? Math.sin(Math.PI * u2) * sung : 0;
            if (sec.fast) {
              const ph = Math.PI * (mt - sec.t0) / beat, on = Math.abs(Math.sin(ph));
              st.sway = 0.45 * Math.sin(ph / 2);
              Object.assign(bmT, { pitch: -1.5 + 1.5 * on, yaw: 3 * Math.sin(ph / 2 + 0.6), bob: 0.008 * on + 0.006 * hi, vio: 0.03 * Math.sin(ph) + 0.03 * hi, nod: 3.5 * on - 1.5, roll: 2.5 * Math.sin(ph / 2 + 1) });
              bmTau = 0.09;
            } else {
              const ph = 2 * Math.PI * mt / 5.4;
              st.sway = 0.5 * Math.sin(ph);
              Object.assign(bmT, { pitch: -1.2 - 4 * longN, yaw: 3.5 * Math.sin(ph + 0.8), bob: 0.018 * hi * longN, vio: 0.07 * longN + 0.03 * hi, nod: 2.5 * Math.sin(ph * 0.5 + 0.4) - 2 * longN, roll: 2.5 * Math.sin(ph + 1.6) });
              bmTau = 0.55;
            }
          }
          const free = sec.free >= 0.3;
          st.blink = free ? 0.72 : sec.fast ? 0.4 : 0.5;
          const gap = mt > n.t + n.dur ? 1 : (n.dur > 1.2 && mt > n.t + n.dur - 0.5 ? 0.5 : 0);
          sm.bowHead = (sm.bowHead || 0) + (gap - (sm.bowHead || 0)) * (1 - Math.exp(-(dt || 0.016) / 0.35));
          st.head.nod -= 9 * sm.bowHead; st.head.turn -= 6 * sm.bowHead; st.blink = Math.min(0.88, st.blink + 0.25 * sm.bowHead);
          st.kidsSway = 0;
        }
        if (mt > PLAYLEN) { st.bowS = BOW[BOW.length - 1].b; st.blink = 0.85; st.head.nod = -25; }
      }
    } else if (t < pe + PH.HOLD + PH.LOWER) {
      const u = (t - pe - PH.HOLD) / PH.LOWER;
      st.k = 1 - smooth(u * 1.05); st.kBow = 1 - smooth(u * 1.4);
      st.bowS = BOW ? BOW[BOW.length - 1].b : 0.3;
      const h = smooth(u * 1.6);
      st.head = { turn: lerp(playHead.turn, 0, h), nod: lerp(playHead.nod, -12, h), roll: lerp(playHead.roll, 0, h) };
      st.eyeY = lerp(-0.55, -0.4, u); st.blink = 0.5;
    } else {
      const u = smooth((t - pe - PH.HOLD - PH.LOWER) / PH.DOWN1);
      st.head.nod = lerp(-12, -25, u); st.eyeY = lerp(-0.4, -0.6, u); st.blink = 0.5;
    }
    // A5 (request 33): smooth the body motion (heavy in the laments, quick in the dances) and add it to the pose
    sm.bm = sm.bm || { pitch: 0, yaw: 0, bob: 0, vio: 0, nod: 0, roll: 0 };
    { const kk = 1 - Math.exp(-Math.min(dt || 0.016, 0.1) / bmTau); for (const k in bmT) sm.bm[k] += (bmT[k] - sm.bm[k]) * kk; }
    st.bm = { ...sm.bm }; st.head.nod += sm.bm.nod; st.head.roll += sm.bm.roll;
    // she blinks now and then (except with closed eyes)
    if (st.blink < 0.7) st.blink = Math.max(st.blink, CT81Dolls.blinkFor(blinker, t));
    return st;
  }
  const blinker = { blinkAt: 1.2, phase: 0.4 };

  // ------------------------------------------------------------------ camera: orbit + drag + zoom
  const cam = { orbit: true, period: 60, ang: 0.35, elev: 6, dist: 3.3, target: new T.Vector3(0, 1.12, 0) };
  function placeCamera() {
    const e = cam.elev * D2R;
    let hx = cam.dist * Math.cos(e) * Math.sin(cam.ang), hz = cam.dist * Math.cos(e) * Math.cos(cam.ang);
    // A4: she stands near the houses, so on the house side the orbit comes in closer instead of going through the walls
    const ZMIN = -CT81Scene.HZ + 0.45;
    if (cam.target.z + hz < ZMIN) { const k = (cam.target.z - ZMIN) / -hz; hx *= k; hz *= k; }
    camera.position.set(cam.target.x + hx, cam.target.y + cam.dist * Math.sin(e), cam.target.z + hz);
    camera.lookAt(cam.target);
  }
  {
    const ptrs = new Map(); let pinch0 = 0, dist0 = 0;
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = cam.dist; } unlockAudio(); });
    canvas.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      if (ptrs.size === 1) {
        cam.ang -= (e.clientX - p.x) * 0.006; cam.elev = clamp(cam.elev + (e.clientY - p.y) * 0.25, -10, 45);
        if (Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) > 2) document.body.classList.add('moved');
        syncCamUI();
      } else if (ptrs.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0 > 0) { cam.dist = clamp(dist0 * pinch0 / d, 1.2, 9); document.body.classList.add('moved'); }
        return;
      }
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = (e) => { ptrs.delete(e.pointerId); pinch0 = 0; unlockAudio(); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('touchend', () => unlockAudio());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.001), 1.2, 9); document.body.classList.add('moved'); }, { passive: false });
  }

  // ------------------------------------------------------------------ sound
  let actx = null, master = null, src = null, srcStart = 0, muted = false;
  function unlockAudio() {
    try {
      if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 }); master = actx.createGain(); master.connect(actx.destination); setVolume(); }
      if (actx.state !== 'running') actx.resume().then(syncSoundUI, () => {});
    } catch (e) { /* no sound here */ }
    syncSoundUI();
  }
  const audioOn = () => actx && actx.state === 'running';
  function setVolume() { if (master) master.gain.value = muted ? 0 : parseFloat($('vol').value); }
  function stopSource() { if (src) { try { src.stop(); } catch { /* */ } src.disconnect(); src = null; } }
  function syncSoundUI() {
    document.body.classList.toggle('soundon', !!audioOn() || qs.get('sound') === '0' || !!qs.get('shot'));
    $('mute').textContent = muted ? '🔇 Sound off' : '🔊 Sound on'; $('mute').classList.toggle('on', !muted);
  }

  // ------------------------------------------------------------------ the dolls (async: the bundle builds its textures)
  const st = { playing: qs.get('play') !== '0', t: parseFloat(qs.get('t') || '0') || 0 };
  let ready = false;
  (async () => {
    try {
      await CT81Dolls.init(T, scene, { womanScale: WOMAN, kidScale: KID, kidSeats: S.kidSeats });
      // A4 (request 27): she stands in the street a few steps from the candle window, turned so that the window is at
      // her front-left, the side her head turns to onto the violin; the window's light is aimed at her chest
      if (S.candleWindow) {
        const wd = S.candleWindow, w = CT81Dolls.woman;
        w.position.set(wd.x + 0.35, 0, wd.z + 2.1);
        w.rotation.y = Math.atan2(wd.x - w.position.x, wd.z - w.position.z) - 0.8;
        S.lights.candle.target.position.set(w.position.x, 1.15, w.position.z); S.lights.candle.target.updateMatrixWorld();
        cam.target.set(w.position.x, cam.target.y, w.position.z);
      }
    } catch (e) { $('loading').textContent = 'Could not build the dolls: ' + (e && e.message || e); console.error(e); return; }
    try {
      const t0 = performance.now();
      MUS = await CT81Music.render();
      $('sndInfo').textContent = `Medley ${MUS.length.toFixed(1)} s, rendered in ${((performance.now() - t0) / 1000).toFixed(1)} s (48 kHz stereo). Solo violin, synthesized here.`;
      layout(); planBow(); buildLists();
    } catch (e) { $('sndInfo').textContent = 'The music could not be made here: ' + (e && e.message || e); console.error(e); layout(); buildLists(); }
    ready = true; $('loading').style.display = 'none';
    setTimeout(prepareRecorder, 1500);
  })();

  // ------------------------------------------------------------------ the lists in the panel
  function buildLists() {
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    $('phases').innerHTML = phases.map((p, i) => `<div data-t="${p.t0}" id="ph${i}">${p.name}<span class="tm">${fmt(p.t0)}</span></div>`).join('');
    $('medley').innerHTML = MUS ? MUS.sections.map((s, i) => `<div data-t="${PLAY0 + s.t0}" id="md${i}">${i + 1}. ${s.title} <span style="opacity:.7">(${s.form}, ♩=${s.bpm})</span><span class="tm">${fmt(PLAY0 + s.t0)}</span></div>`).join('') : '<div>—</div>';
    for (const el of document.querySelectorAll('#phases div, #medley div')) el.onclick = () => { if (guardRec()) return; seek(parseFloat(el.dataset.t) + 0.01); };
  }
  function seek(t) { st.t = ((t % CYCLE) + CYCLE) % CYCLE; stopSource(); }

  // ------------------------------------------------------------------ recording
  let take = null, recAll = false, recEndAt = 0, recNext = 0, comp = null, cg = null;
  const SR = 48000;
  const recFps = () => parseInt($('fps').value, 10);
  function recSize() { const w = canvas.width, h = canvas.height, s = Math.min(1, 3840 / w, 2160 / h); return [Math.max(320, Math.floor(w * s / 2) * 2), Math.max(180, Math.floor(h * s / 2) * 2)]; }
  async function prepareRecorder() {
    if (!window.CT61Rec || !CT61Rec.supported()) { $('recInfo').textContent = 'This browser cannot make movies (use Chrome or Edge). Everything else works.'; return; }
    const [w, h] = recSize(); const pk = await CT61Rec.prepare(w, h, recFps(), SR);
    const a = CT61Rec.audioPick;
    $('recInfo').textContent = pk ? `Ready: ${w}×${h} at ${recFps()} fps, ${pk.name}; sound ${a ? (a.mux === 'aac' ? 'AAC' : 'Opus') : 'NOT available in this browser'}. Downloads when it stops.` : `No video encoder works at ${w}×${h} here.`;
  }
  async function startRecording(all) {
    if (recording || !ready) return;
    if (!window.CT61Rec || !CT61Rec.supported()) { toast('This browser cannot make movies — use Chrome or Edge.'); return; }
    const [w, h] = recSize(), fps = recFps();
    toast('Starting the recorder…');
    let pk = CT61Rec.cached(w, h, fps); if (pk === undefined) pk = await CT61Rec.prepare(w, h, fps, SR);
    if (!pk) { toast(`No video encoder works at ${w}×${h} here.`, 8000); return; }
    const apick = CT61Rec.audioPick || null;
    comp = document.createElement('canvas'); comp.width = w; comp.height = h; cg = comp.getContext('2d');
    try { take = CT61Rec.Take(comp, w, h, fps, SR, pk, apick); } catch (e) { toast('The recorder could not start: ' + (e && e.message || e)); return; }
    stopSource();
    recAll = all;
    if (all) { st.t = 0; recEndAt = CYCLE; }
    st.playing = true; recording = true; recNext = 0; document.body.classList.add('recording'); syncControls();
    toast(`● Recording ${w}×${h}, ${fps} fps, ${pk.name}, sound ${apick ? apick.mux.toUpperCase() : 'none'}${all ? ` — one whole cycle (${CYCLE.toFixed(0)} s); it stops by itself` : ' — press again to stop'}.`, 5000);
  }
  async function stopRecording() {
    if (!recording || !take) return;
    const t = take; take = null; recording = false; recAll = false; document.body.classList.remove('recording'); syncControls(); fit();
    if (t.frames === 0) { t.abort(); toast('Nothing was recorded.'); return; }
    toast(`Finishing the movie (${t.frames} frames)…`, 60000);
    let blob; try { blob = await t.finish(); } catch (e) { toast('The movie failed in the browser encoder: ' + (e && e.message || e), 12000); return; }
    const d = new Date(), p2 = (x) => String(x).padStart(2, '0');
    const name = `CT81.A5.Klezmer_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.mp4`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    window.CT81.lastMovie = { name, bytes: blob.size, seconds: t.seconds, frames: t.frames, w: t.w, h: t.h, fps: t.fps, audio: t.audio, codec: t.codec };
    toast(`Movie downloaded: <b>${name}</b> — ${t.seconds.toFixed(1)} s, ${t.w}×${t.h}, ${t.fps} fps, sound ${t.audio}, ${(blob.size / 1048576).toFixed(1)} MB`, 12000);
  }
  /** the medley's samples for cycle times [t, t + n/SR): planar stereo */
  function audioChunk(t, n) {
    const out = new Float32Array(2 * n);
    if (!MUS) return out;
    const L = MUS.buffer.getChannelData(0), R = MUS.buffer.getChannelData(1);
    const i0 = Math.round((t - PLAY0) * SR);
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= 0 && i < L.length) { out[k] = L[i]; out[n + k] = R[i]; }
    }
    return out;
  }
  // while recording, the speakers get the same chunks (they may stutter if the recording runs slower than real time)
  function playChunk(chunk, n) {
    if (!audioOn() || muted) return;
    const b = actx.createBuffer(2, n, SR); b.copyToChannel(chunk.subarray(0, n), 0); b.copyToChannel(chunk.subarray(n), 1);
    const s = actx.createBufferSource(); s.buffer = b; s.connect(master);
    if (recNext < actx.currentTime + 0.03 || recNext > actx.currentTime + 0.5) recNext = actx.currentTime + 0.06;
    s.start(recNext); recNext += n / SR;
  }

  // ------------------------------------------------------------------ the frame loop
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dtReal = Math.min(0.1, (now - last) / 1000); last = now;
    let dt = 0;
    if (recording && take) {
      if (take.busy()) return;                                  // let the encoder catch up; the movie's clock does not move
      const n = take.samplesForNextFrame();
      dt = n / SR;
      const chunk = audioChunk(st.t, n);
      playChunk(chunk, n);
      advance(dt);
      take._chunk = chunk;
    } else if (st.playing && ready) {
      // the sound leads while the medley plays
      const inMusic = MUS && st.t >= PLAY0 && st.t < PLAY0 + MUS.buffer.duration;
      if (inMusic && audioOn() && !muted) {
        if (!src) {
          src = actx.createBufferSource(); src.buffer = MUS.buffer; src.connect(master);
          const off = st.t - PLAY0; src.start(0, off); srcStart = actx.currentTime - off;
        }
        const tNew = PLAY0 + (actx.currentTime - srcStart);
        dt = clamp(tNew - st.t, 0, 0.25); advance(dt, true);
      } else { if (src && !inMusic) stopSource(); dt = dtReal; advance(dt); }
    }
    if (!ready) { placeCamera(); renderer.render(scene, camera); return; }
    if (cam.orbit && (st.playing || recording)) cam.ang += dt * 2 * Math.PI / cam.period;
    placeCamera();
    const s = stateAt(st.t, dt);
    CT81Dolls.pose(s, st.t);
    S.flicker(st.t);
    renderer.render(scene, camera);
    ui(s);
    if (recording && take) {
      cg.drawImage(canvas, 0, 0, comp.width, comp.height);
      take.add(take._chunk); take._chunk = null;
      if (take.failed) { toast('Recording error: ' + take.failed, 10000); stopRecording(); }
      else if (recAll && take.seconds >= recEndAt - 1e-6) stopRecording();
    }
  }
  function advance(dt, keepSrc) {
    const t = st.t + dt;
    if (t >= CYCLE) { st.t = t - CYCLE; if (!keepSrc || true) stopSource(); }
    else st.t = t;
  }
  requestAnimationFrame(frame);

  // ------------------------------------------------------------------ the panel
  let lastPh = -1, lastMd = -1;
  function ui() {
    $('bar').firstChild.style.width = (100 * st.t / CYCLE).toFixed(2) + '%';
    const pi = phases.findIndex((p) => st.t >= p.t0 && st.t < p.t1);
    if (pi !== lastPh) { document.querySelectorAll('#phases div').forEach((d, i) => d.classList.toggle('now', i === pi)); lastPh = pi; }
    let mi = -1;
    if (MUS) { const mt = st.t - PLAY0; mi = MUS.sections.findIndex((s, i) => mt >= s.t0 && mt < (MUS.sections[i + 1] ? MUS.sections[i + 1].t0 : s.t1 + 0.5)); }
    if (mi !== lastMd) { document.querySelectorAll('#medley div').forEach((d, i) => d.classList.toggle('now', i === mi)); lastMd = mi; }
    if (document.body.classList.contains('hud')) {
      $('hudTitle').textContent = mi >= 0 ? MUS.sections[mi].title : (phases[pi] || {}).name || '';
      $('hudLine').textContent = mi >= 0 ? MUS.sections[mi].form + (MUS.sections[mi].fast ? ' · a dance in the klezmer manner (new melody)' : ' · a lament in the klezmer manner (new melody)') : '';
    }
  }
  function syncControls() {
    $('play').textContent = st.playing ? '❚❚ Pause' : '▶ Play'; $('play').classList.toggle('on', !st.playing);
    $('orbit').textContent = cam.orbit ? '⟳ Orbit on' : '⟳ Orbit off'; $('orbit').classList.toggle('on', cam.orbit);
    $('rec').classList.toggle('on', recording && !recAll); $('recAll').classList.toggle('on', recording && recAll);
    $('rec').textContent = recording && !recAll ? '■ Stop recording' : '● Record clip';
    $('recAll').textContent = recording && recAll ? '■ Stop' : '● Record whole cycle';
    syncSoundUI();
  }
  function syncCamUI() { $('camH').value = Math.round(cam.elev); $('camHV').textContent = Math.round(cam.elev) + '°'; $('orbitSecV').textContent = cam.period + ' s'; }
  const guardRec = () => { if (recording) { toast('Stop recording first'); return true; } return false; };
  const setPlaying = (p) => { st.playing = p; if (!p) stopSource(); syncControls(); };
  $('play').onclick = () => { if (guardRec()) return; unlockAudio(); setPlaying(!st.playing); };
  $('restart').onclick = () => { if (guardRec()) return; unlockAudio(); seek(0); };
  $('mute').onclick = () => { muted = !muted; unlockAudio(); setVolume(); if (muted) stopSource(); syncControls(); };
  $('vol').oninput = () => { unlockAudio(); setVolume(); };
  $('orbit').onclick = () => { cam.orbit = !cam.orbit; syncControls(); };
  $('resetView').onclick = () => { Object.assign(cam, { elev: 6, dist: 3.3 }); syncCamUI(); };
  $('orbitSec').oninput = () => { cam.period = parseInt($('orbitSec').value, 10); syncCamUI(); };
  $('camH').oninput = () => { cam.elev = parseInt($('camH').value, 10); syncCamUI(); };
  $('kids').onchange = () => { for (const k of CT81Dolls.kids || []) k.group.visible = $('kids').checked; };
  $('hudOn').onchange = () => document.body.classList.toggle('hud', $('hudOn').checked);
  $('tDisc').onclick = () => document.body.classList.toggle('nodisc');
  $('disx').onclick = () => document.body.classList.add('nodisc');
  $('menuBtn').onclick = () => document.body.classList.toggle('nopanel');
  $('rec').onclick = () => { unlockAudio(); if (recording) stopRecording(); else startRecording(false); };
  $('recAll').onclick = () => { unlockAudio(); if (recording) stopRecording(); else startRecording(true); };
  $('fps').onchange = () => { if (guardRec()) return; prepareRecorder(); };
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    const k = e.key.toLowerCase();
    unlockAudio();
    if (k === 'h') document.body.classList.toggle('nopanel');
    else if (k === ' ') { e.preventDefault(); if (!guardRec()) setPlaying(!st.playing); }
    else if (k === 'r') { if (!guardRec()) seek(0); }
    else if (k === 'm') $('mute').onclick();
    else if (k === 'o') $('orbit').onclick();
    else if (k === 'v') $('resetView').onclick();
    else if (k === 'k') $('rec').onclick();
  });
  syncControls(); syncCamUI();
  if (qs.get('sound') === '0') document.body.classList.add('soundon');
  // for pictures: ?cam=angleDeg,elevDeg,dist[,targetY] fixes the view; ?shot=1 hides the panel, notices and the orbit
  if (qs.get('cam')) { const [a, e, d, ty] = qs.get('cam').split(',').map(Number); cam.ang = a * D2R; cam.elev = e; cam.dist = d || cam.dist; if (ty) cam.target.y = ty; cam.orbit = false; syncControls(); }
  if (qs.get('shot')) { document.body.classList.add('nopanel', 'nodisc', 'soundon', 'moved'); cam.orbit = false; syncControls(); }

  window.CT81 = { st, cam, seek, stateAt, get MUS() { return MUS; }, get BOW() { return BOW; }, get CYCLE() { return CYCLE; }, PLAY0, phases: () => phases,
    renderer, scene, camera, startRecording, stopRecording, get take() { return take; }, get recording() { return recording; }, audioChunk,
    renderNow() { placeCamera(); CT81Dolls.pose(stateAt(st.t, 0.016), st.t); renderer.render(scene, camera); } };
})();
