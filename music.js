/* CT81.A5.Klezmer -- the medley: the score (as text) and a violin synthesizer that renders it into one AudioBuffer.
 * © 2026 Michael Wahrman. All rights reserved.
 *
 * HONEST NOTE (see ISSUES.md): the sections below are NOT transcriptions of the named tunes in the brief
 * (Odessa Bulgarish, Firn di Mekhutonim, ...). I could not recall those melodies note for note and would not pass off
 * a guess as the real tune. Each section is an original melody written in the idiom of one klezmer dance form
 * (A5: twelve short pieces, mostly laments, three fast dances; see SECTIONS). The score is
 * plain text, so real public-domain transcriptions can be dropped in here later without touching the rest.
 *
 * Score text: notes separated by spaces; '|' is ignored (bar lines for the eye).
 *   d5:1.5   = D in octave 5 for 1.5 beats (the length carries on to the next notes until changed)
 *   eb4 f#4  = flat / sharp;  r:1 = a rest
 *   ornaments after the length: s = slide up into the note, g = grace note from above, k = krekhts (a quick "sob"
 *   flick at the end of the note), t = trill a whole step, T = trill a half step, > = accent.
 * Each section is stretched to its target length in seconds; `rit` = [beats at the end, how much slower at the end].
 */
(function (global) {
  'use strict';
  const SR = 48000;
  const BREATH = 1.2;                 // A3: seconds of silence between sections (longer: a breath, the head bowed)

  // A3 (request 21): very sad, songs of mourning. A5 (request 28): many more and shorter pieces, about twice as long in all
  // (about 180 s), mostly laments, with three fast dances (freylekhs, bulgar, sher) between them. All are new melodies in
  // the klezmer manner (see the note above). `fast: true` marks a dance: brighter, little vibrato, steady time.
  const SECTIONS = [
    { id: 'doina', title: 'Doina (lament)', form: 'free, D mi sheberakh', target: 18.0, level: 0.62, vib: 24, rit: [5, 1.7], free: 0.35,
      text: `a4:3s g#4:0.5 a4:0.5 b4:1k a4:1 g#4:0.5 f4:0.5 e4:1 d4:4k |
             r:0.5 d5:2s c5:0.5 b4:0.5 a4:1k g#4:0.5 f4:0.5 e4:1 d4:4k` },
    { id: 'nigun1', title: 'Slow nigun', form: '4/4, A minor, very slow', target: 15.0, level: 0.66, vib: 20, rit: [4, 1.5], free: 0.15,
      text: `e4:1 a4 c5 b4 | a4:1.5 g#4:0.5 a4:2k | c5:1 b4 a4 g#4 | a4:4k` },
    { id: 'freylekhs', title: 'Freylekhs (fast)', form: '2/4, D freygish, fast', target: 12.0, level: 0.72, vib: 10, rit: [2, 1.3], free: 0, fast: true,
      text: `d4:0.5 f#4 a4 d5 | c5 bb4 a4:1 | g4:0.5 a4 bb4 a4 | g4 f#4 eb4:1 |
             d4:0.5 f#4 a4 c5 | bb4 a4 g4 f#4 | eb4 f#4 g4 a4 | f#4:1 d4:1 |
             a4:0.5> a4 bb4 a4 | g4 a4 bb4 c5 | d5> c5 bb4 a4 | g4:1 f#4:1 |
             g4:0.5 f#4 eb4 f#4 | d4:1.5 r:0.5` },
    { id: 'taksim', title: 'Taksim', form: 'free, A freygish', target: 12.0, level: 0.58, vib: 22, rit: [4, 1.6], free: 0.4,
      text: `e4:2s f4:0.5g e4:0.5 d4:0.5 c#4:0.5 bb3:1k a3:3 |
             r:0.5 c#4:0.5 e4:0.5 g4:1.5s f4:0.5 e4:0.5 d4:0.5 c#4:1 bb3:0.5 a3:3k` },
    { id: 'khosidl', title: 'Mourning khosidl', form: '2/4, D minor, slow', target: 13.0, level: 0.68, vib: 18, rit: [3, 1.8], free: 0.1,
      text: `d4:0.5 f4 a4 d5 | c#5:1 a4 | bb4:0.5 a4 g4 f4 | e4:2k | f4:0.5 e4 d4 c#4 | d4:3k` },
    { id: 'bulgar', title: 'Bulgar (fast)', form: '3+3+2, A freygish, fast', target: 12.0, level: 0.72, vib: 10, rit: [2, 1.3], free: 0, fast: true,
      text: `a4:0.75> bb4 c#5:0.5 | d5:0.75 c#5 bb4:0.5 | a4:0.5 bb4 a4 g4 | a4:2 |
             e5:0.75> d5 c#5:0.5 | d5:0.75 c#5 bb4:0.5 | c#5:0.5 bb4 a4 g4 | f4 e4 f4:1 |
             a4:0.75> bb4 c#5:0.5 | e5:0.75 d5 c#5:0.5 | d5:0.5 c#5 bb4 a4 | bb4 g4 a4:1 |
             f4:0.5 e4 d4 e4 | f4:0.75 g4 a4:0.5 | a4:2>` },
    { id: 'lament', title: 'Lament', form: '3/4, E minor, slow', target: 16.0, level: 0.64, vib: 20, rit: [3, 1.6], free: 0.15,
      text: `b4:2 a4:1 | g4:2 f#4:1 | e4:1.5 f#4:0.5 g4:1 | f#4:3k | g4:2 a4:1 | b4:1.5 c5:0.5 b4:1 | a4:1 g4 f#4 | e4:3k` },
    { id: 'doina2', title: 'Doina in D minor', form: 'free, D minor', target: 14.0, level: 0.6, vib: 24, rit: [4, 1.7], free: 0.35,
      text: `d5:2s c#5:0.5 bb4:0.5 a4:1k g4:0.5 f4:0.5 e4:1 f4:0.5 e4:0.5 d4:3k |
             r:0.5 a4:0.5 bb4:0.5 c#5:0.5 d5:2t c#5:0.5 bb4:0.5 a4:3k` },
    { id: 'sher', title: 'Sher (brisk)', form: '2/4, G minor, brisk', target: 12.0, level: 0.7, vib: 10, rit: [2, 1.3], free: 0, fast: true,
      text: `g4:0.5 bb4 d5 bb4 | c5 a4 f4:1 | eb5:0.5 d5 c5 bb4 | a4 bb4 c5:1 |
             d5:0.5 c5 bb4 a4 | g4 a4 bb4 g4 | f#4 g4 a4 f#4 | g4:2 |
             bb4:0.5 c5 d5 eb5 | d5 c5 bb4:1 | a4:0.5 bb4 c5 a4 | f#4:1 d4:1 |
             g4:0.5 a4 bb4 f#4 | g4:2>` },
    { id: 'zhok', title: 'Zhok (limping hora)', form: '3/8, D mi sheberakh, slow', target: 14.0, level: 0.64, vib: 18, rit: [3, 1.6], free: 0.1,
      text: `d4:1 f4:0.5 | a4:1 g#4:0.5 | a4:1 b4:0.5 | a4:1.5k | c5:1 b4:0.5 | a4:1 g#4:0.5 | f4:1 e4:0.5 | d4:1.5 |
             f4:1 g#4:0.5 | a4:1 c5:0.5 | b4:1 a4:0.5 | g#4:1 f4:0.5 | e4:1 f4:0.5 | e4:1 d4:0.5 | d4:3k` },
    { id: 'nigun2', title: 'Nigun without words', form: '4/4, D minor, slow', target: 18.0, level: 0.66, vib: 20, rit: [4, 1.5], free: 0.15,
      text: `a4:1 d5 c#5 d5 | e5:1.5 f5:0.5 e5:2k | d5:1 c5 bb4 a4 | bb4:1.5 a4:0.5 a4:2 | f4:1 e4:0.5 f4 e4:2k | d4:4` },
    { id: 'farewell', title: 'Farewell doina', form: 'free, D mi sheberakh', target: 12.0, level: 0.58, vib: 24, rit: [5, 1.8], free: 0.35,
      text: `d5:3s c5:0.5 b4:0.5 a4:1k g#4:0.5 a4:0.5 f4:1 e4:1 d4:5k` },
  ];

  const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function parse(text) {
    const out = []; let dur = 1;
    for (const tok of text.split(/\s+/)) {
      if (!tok || tok === '|') continue;
      let m = /^r(?::([\d.]+))?$/.exec(tok);
      if (m) { if (m[1]) dur = +m[1]; out.push({ rest: true, beats: dur }); continue; }
      m = /^([a-g])(#|b)?(\d)(?::([\d.]+))?([sgktT>]*)$/.exec(tok);
      if (!m) throw new Error('CT81 score: cannot read "' + tok + '"');
      if (m[4]) dur = +m[4];
      const midi = 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
      out.push({ midi, beats: dur, orn: m[5] || '' });
    }
    return out;
  }

  /** the timeline: notes { t, dur, midi, orn, sec, level, vib, legatoIn, legatoOut } in seconds from the medley's start */
  function build() {
    const notes = [], sections = []; let t = 0;
    SECTIONS.forEach((S, si) => {
      const ev = parse(S.text), total = ev.reduce((a, e) => a + e.beats, 0);
      const [rb, rf] = S.rit;
      const stretch = (b) => (rb && b > total - rb) ? 1 + (rf - 1) * (b - (total - rb)) / rb : 1;
      let b = 0;
      const fr = S.free || 0;   // A3: free time: each note gives a little (a fixed pseudo-random amount), long notes are held longer
      const raw = ev.map((e, i) => { const h = (Math.sin((i + 1) * 12.9898 + si * 78.233) * 43758.5453) % 1, j = Math.abs(h) - 0.5;
        const s = e.beats * stretch(b + e.beats / 2) * (1 + fr * j) * (e.beats >= 2 ? 1 + 0.6 * fr : 1); b += e.beats; return s; });
      const k = S.target / raw.reduce((a, x) => a + x, 0);
      const t0 = t;
      ev.forEach((e, i) => {
        const d = raw[i] * k;
        if (!e.rest) notes.push({ t, dur: d, midi: e.midi, orn: e.orn, sec: si, level: S.level * (e.orn.includes('>') ? 1.15 : 1), vib: S.vib });
        t += d;
      });
      sections.push({ id: S.id, title: S.title, form: S.form, fast: !!S.fast, free: S.free || 0, t0, t1: t, bpm: Math.round(60 / k), beats: total });
      if (si < SECTIONS.length - 1) t += BREATH;
    });
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i], p = notes[i - 1], q = notes[i + 1];
      n.legatoIn = !!p && n.t - (p.t + p.dur) < 0.01;
      n.legatoOut = !!q && q.t - (n.t + n.dur) < 0.01;
    }
    return { notes, sections, length: t };
  }

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /** render the medley: resolves to { buffer (stereo AudioBuffer), notes, sections, length } */
  async function render() {
    const M = build();
    const TAIL = 3.0;
    const ctx = new OfflineAudioContext(2, Math.ceil((M.length + TAIL) * SR), SR);
    const ev = { f: [], env: [], vib: [] };
    const add = (k, t, v, how) => ev[k].push({ t: Math.max(0, t), v, how });
    let prevF = hz(M.notes[0].midi);
    for (let i = 0; i < M.notes.length; i++) {
      const n = M.notes[i], t0 = n.t, t1 = n.t + n.dur, f = hz(n.midi), L = n.level;
      const next = M.notes[i + 1];
      // pitch
      if (n.orn.includes('s')) { add('f', t0, f * Math.pow(2, -1.5 / 12), 'set'); add('f', t0 + Math.min(0.12, n.dur * 0.4), f, 'exp'); }
      else if (n.orn.includes('g')) { const g = f * Math.pow(2, 2 / 12); add('f', t0, g, 'set'); add('f', t0 + 0.045, g, 'set'); add('f', t0 + 0.06, f, 'exp'); }
      else if (n.legatoIn) { add('f', t0, prevF, 'set'); add('f', t0 + 0.022, f, 'exp'); }
      else add('f', t0, f, 'set');
      if (/[tT]/.test(n.orn) && n.dur > 0.3) {
        const r = Math.pow(2, (n.orn.includes('T') ? 1 : 2) / 12);
        let up = true;
        for (let x = t0 + 0.09; x < t1 - 0.08; x += 0.062) { add('f', x, up ? f * r : f, 'set'); up = !up; }
        add('f', t1 - 0.08, f, 'set');
      }
      let kx = null;
      if (n.orn.includes('k') && n.dur > 0.3) {
        kx = t1 - 0.15;
        add('f', kx, f, 'set'); add('f', kx + 0.045, f * Math.pow(2, 3 / 12), 'exp'); add('f', kx + 0.1, f, 'exp');
      }
      prevF = f;
      // the bow: an attack, a swell on long notes, a small dip at each bow change, silence before a rest
      if (n.legatoIn) { add('env', t0 + 0.015, L * 0.62, 'lin'); add('env', t0 + 0.06, L, 'lin'); }
      else { add('env', t0, 0, 'set'); add('env', t0 + 0.05, L, 'lin'); }
      if (n.dur > 0.6) add('env', t0 + n.dur * 0.55, L * 1.08, 'lin');
      if (kx !== null) { add('env', kx + 0.045, L * 0.5, 'lin'); add('env', kx + 0.1, L * 0.85, 'lin'); }
      add('env', t1 - 0.03, L * 0.86, 'lin');
      if (!n.legatoOut) add('env', next ? Math.min(t1 + 0.07, next.t - 0.003) : t1 + 0.12, 0, 'lin');
      // vibrato (cents): starts after the note speaks, only on notes long enough to have it
      add('vib', t0 + 0.03, 3, 'lin');
      if (n.dur > 0.32) { add('vib', t0 + Math.min(0.4, n.dur * 0.45), n.vib, 'lin'); add('vib', t1 - 0.02, n.vib, 'lin'); }
    }
    const sched = (param, list, v0) => {
      param.setValueAtTime(v0, 0);
      list.sort((a, b) => a.t - b.t);
      for (const e of list) {
        if (e.how === 'set') param.setValueAtTime(e.v, e.t);
        else if (e.how === 'exp') param.exponentialRampToValueAtTime(Math.max(1e-4, e.v), e.t);
        else param.linearRampToValueAtTime(e.v, e.t);
      }
    };

    // the voice: two sawtooth "strings" (a slight beat between them), vibrato on both
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = o2.type = 'sawtooth'; o2.detune.value = 5;
    sched(o1.frequency, ev.f.map((e) => ({ ...e })), hz(M.notes[0].midi));
    sched(o2.frequency, ev.f.map((e) => ({ ...e })), hz(M.notes[0].midi));
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.1;   // A3: a slower, heavier vibrato
    const lfoG = ctx.createGain(); lfoG.gain.value = 0; sched(lfoG.gain, ev.vib, 0);
    lfo.connect(lfoG); lfoG.connect(o1.detune); lfoG.connect(o2.detune);
    const env = ctx.createConstantSource(); env.offset.value = 0; sched(env.offset, ev.env, 0);
    const vca = ctx.createGain(); vca.gain.value = 0; env.connect(vca.gain);
    const g2 = ctx.createGain(); g2.gain.value = 0.4;
    o1.connect(vca); o2.connect(g2); g2.connect(vca);
    // louder = brighter
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.Q.value = 0.6;   // A3: darker
    const bright = ctx.createGain(); bright.gain.value = 3000; env.connect(bright); bright.connect(lp.frequency);
    vca.connect(lp);
    // bow noise: a little hiss that follows the bow
    const nb = ctx.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0);
    let seed = 12345; for (let i = 0; i < nd.length; i++) { seed = (seed * 16807) % 2147483647; nd[i] = seed / 1073741823.5 - 1; }
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const nbp = ctx.createBiquadFilter(); nbp.type = 'bandpass'; nbp.frequency.value = 3200; nbp.Q.value = 0.7;
    const nvca = ctx.createGain(); nvca.gain.value = 0; const nk = ctx.createGain(); nk.gain.value = 0.045;
    env.connect(nk); nk.connect(nvca.gain); noise.connect(nbp); nbp.connect(nvca);
    // the violin's body: a few broad resonances (rough, after published violin response curves in general terms)
    const body = [];
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180; hp.Q.value = 0.7; body.push(hp);
    for (const [fq, db, q] of [[280, 6, 1.4], [480, 3, 1.6], [1100, -4, 1.0], [2700, 7, 1.1], [4300, 2, 1.5]]) {
      const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = fq; b.gain.value = db; b.Q.value = q; body.push(b);
    }
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 7500; lp2.Q.value = 0.5; body.push(lp2);
    for (let i = 0; i < body.length - 1; i++) body[i].connect(body[i + 1]);
    lp.connect(body[0]); nvca.connect(body[0]);
    const out = body[body.length - 1];
    // a street between wooden houses: a short reverb with two early echoes
    const ir = ctx.createBuffer(2, Math.floor(SR * 2.2), SR);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741823.5 - 1) * Math.exp(-i / SR / 0.32) * 0.5; }
      for (const [ms, a] of [[17 + 4 * c, 0.5], [31 - 3 * c, 0.35], [46, 0.2]]) d[Math.floor(ms * SR / 1000)] += a;
    }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32;   // A3: more of the street's echo
    const dry = ctx.createGain(); dry.gain.value = 0.9;
    out.connect(dry); out.connect(conv); conv.connect(wet);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    dry.connect(comp); wet.connect(comp); comp.connect(ctx.destination);
    for (const s of [o1, o2, lfo, env, noise]) s.start(0);
    const buffer = await ctx.startRendering();
    // normalize to -1 dBFS
    let peak = 0;
    for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
    const g = peak > 0 ? 0.89 / peak : 1;
    for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= g; }
    return { buffer, notes: M.notes, sections: M.sections, length: M.length, tail: TAIL, peakBefore: peak };
  }

  /** the index of the note sounding (or last started) at time t (seconds from the medley's start); -1 before the first */
  function noteIndexAt(notes, t) {
    let lo = 0, hi = notes.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (notes[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
  }

  global.CT81Music = { SR, SECTIONS, BREATH, parse, build, render, noteIndexAt, hz };
})(window);
