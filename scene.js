/* CT81.A5.Klezmer -- the shtetl street: a dirt road between two rows of small wooden and whitewashed houses with dark
 * roofs, doorsteps, shutters, a well, a fence, barrels and a washing line, at the end of a grey afternoon.
 * Everything is made here from three.js primitives and canvas-drawn textures (no outside images or models).
 * © 2026 Michael Wahrman. All rights reserved.
 * Units: metres. The violinist stands at the origin; the street runs along X; houses face the street at z = ±HZ.
 */
(function (global) {
  'use strict';
  const HZ = 5.6;           // the house fronts, each side of the street

  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

  function canvasTex(THREE, w, h, draw, repeat = [1, 1], srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // a noisy fill: base colour, speckle
  function speckle(g, w, h, base, amt, n, r) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = (r() - 0.5) * amt;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
  }

  function textures(THREE) {
    const r = rng(81);
    const T = {};
    T.planks = canvasTex(THREE, 512, 512, (g, w, h) => {      // weathered horizontal boards
      speckle(g, w, h, '#5d4a39', 0.18, 9000, r);
      for (let y = 0; y < h; y += 32) {
        g.fillStyle = `rgba(0,0,0,${0.35 + 0.2 * r()})`; g.fillRect(0, y, w, 3);
        g.fillStyle = `rgba(${150 + 40 * r()},${120 + 30 * r()},${90},0.12)`; g.fillRect(0, y + 3, w, 29);
        for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); const yy = y + 6 + r() * 22; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 3 * r(), w * 0.6, yy - 3 * r(), w, yy + 2 * r()); g.stroke(); }
      }
      for (let x = 0; x < w; x += 128 + r() * 60) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, 0, 2, h); }
    }, [1, 1]);
    T.plaster = canvasTex(THREE, 512, 512, (g, w, h) => {     // whitewash over plaster, stained at the bottom
      speckle(g, w, h, '#d8d2c2', 0.12, 14000, r);
      const gr = g.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, 'rgba(70,60,45,0.55)'); gr.addColorStop(1, 'rgba(70,60,45,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(120,105,85,${0.08 + 0.1 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + 40 * r(), 6 + 20 * r(), 0, 0, 7); g.fill(); }
    }, [1, 1]);
    T.roof = canvasTex(THREE, 512, 512, (g, w, h) => {        // dark wooden shingles
      speckle(g, w, h, '#2c2a28', 0.15, 6000, r);
      for (let y = 0; y < h; y += 24) {
        const off = (y / 24) % 2 ? 16 : 0;
        for (let x = -off; x < w; x += 32) { g.fillStyle = `rgba(${40 + 25 * r()},${36 + 20 * r()},${32 + 15 * r()},1)`; g.fillRect(x + 1, y + 1, 30, 22); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y + 21, 32, 3); }
      }
    }, [1, 1]);
    T.ground = canvasTex(THREE, 1024, 1024, (g, w, h) => {    // packed earth, puddle stains, a few stones
      speckle(g, w, h, '#4b4034', 0.2, 60000, r);
      for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${30 + 30 * r()},${26 + 22 * r()},${20 + 15 * r()},${0.15 + 0.25 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + 80 * r(), 10 + 40 * r(), r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 900; i++) { const v = 90 + 60 * r(); g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.8})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + 5 * r(), 2 + 4 * r(), r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(20,15,10,0.25)'; g.lineWidth = 2 + 4 * r(); g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 30 * (r() - 0.5), w * 0.7, y + 30 * (r() - 0.5), w, y + 20 * (r() - 0.5)); g.stroke(); }
    }, [8, 8]);
    T.cloth = (colors, seed) => canvasTex(THREE, 128, 128, (g, w, h) => {
      const rr = rng(seed); speckle(g, w, h, colors[0], 0.12, 1500, rr);
      if (colors[1]) for (let x = 0; x < w; x += 16) { g.fillStyle = colors[1]; g.fillRect(x, 0, 5, h); }
    });
    return T;
  }

  function build(THREE, scene, opts = {}) {
    const T = textures(THREE);
    const r = rng(1881);
    const S = { kidSeats: [], windows: [], lights: {} };
    const mk = (geo, m, name, cast = true) => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; return o; };
    const M = {
      planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.95 }),
      plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.95 }),
      roof: new THREE.MeshStandardMaterial({ map: T.roof, roughness: 0.9 }),
      ground: new THREE.MeshStandardMaterial({ map: T.ground, roughness: 1 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x3e3226, roughness: 0.9 }),
      blueTrim: new THREE.MeshStandardMaterial({ color: 0x3d5566, roughness: 0.85 }),
      door: new THREE.MeshStandardMaterial({ map: T.planks, color: 0x8a7a68, roughness: 0.9 }),
      step: new THREE.MeshStandardMaterial({ color: 0x6b5d4c, roughness: 0.95 }),
      stone: new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 1 }),
      glassLit: new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffb060, emissiveIntensity: 1.3, roughness: 0.3 }),
      glassCandle: new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffa040, emissiveIntensity: 2.2, roughness: 0.3 }),
      wax: new THREE.MeshStandardMaterial({ color: 0xf2ead8, emissive: 0xffc070, emissiveIntensity: 0.25, roughness: 0.6 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      flameCore: new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      room: new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1, side: THREE.BackSide }),   // A5: inside an open window
      glassDark: new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.15, metalness: 0.3 }),
      chimney: new THREE.MeshStandardMaterial({ color: 0x6e5a4a, roughness: 1 }),
      rope: new THREE.MeshStandardMaterial({ color: 0xbcae92, roughness: 1 }),
    };

    // the sky: a gradient dome, overcast grey-blue to a pale band at the horizon
    {
      const sky = canvasTex(THREE, 1024, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        // A4 (request 26): late dusk going to night: deep blue overhead, a last dull glow low in the west, stars
        gr.addColorStop(0, '#0a0f1f'); gr.addColorStop(0.3, '#141c33'); gr.addColorStop(0.46, '#2c3553'); gr.addColorStop(0.5, '#4d4556'); gr.addColorStop(0.53, '#221f24'); gr.addColorStop(1, '#0c0b0a');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const rs = rng(7); for (let i = 0; i < 900; i++) { const y = rs() * h * 0.45; g.fillStyle = `rgba(230,235,255,${(0.3 + 0.7 * rs()) * (1 - y / (h * 0.47))})`; g.fillRect(rs() * w, y, rs() < 0.12 ? 2 : 1, rs() < 0.12 ? 2 : 1); }   // A5 (request 31): many more stars
      });
      sky.wrapS = sky.wrapT = THREE.ClampToEdgeWrapping;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }));
      dome.name = 'sky'; scene.add(dome);
    }
    // A5 (request 31): the moon, low over the east end of the street; its cool light is the scene's moonlight (below)
    const MOON_DIR = new THREE.Vector3(1, 0.34, 0.22).normalize();
    {
      const mt = canvasTex(THREE, 256, 256, (g, w, h) => {
        const rm = rng(29); g.fillStyle = '#e9e6d8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,125,135,${0.18 + 0.22 * rm()})`; g.beginPath(); g.ellipse(w * (0.2 + 0.6 * rm()), h * (0.2 + 0.6 * rm()), 12 + 40 * rm(), 10 + 30 * rm(), rm() * 3, 0, 7); g.fill(); }
        for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(90,95,105,0.25)'; g.beginPath(); g.arc(rm() * w, rm() * h, 2 + 6 * rm(), 0, 7); g.stroke(); }
      });
      const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({ map: mt, fog: false, depthWrite: false }));
      moon.position.copy(MOON_DIR).multiplyScalar(100); moon.lookAt(0, 0, 0); moon.name = 'moon'; scene.add(moon);
      const gt = canvasTex(THREE, 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(200,210,235,0.55)'); gr.addColorStop(0.25, 'rgba(160,175,215,0.22)'); gr.addColorStop(1, 'rgba(120,140,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: gt, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.position.copy(MOON_DIR).multiplyScalar(101); halo.lookAt(0, 0, 0); halo.name = 'moon_halo'; scene.add(halo);
    }
    scene.fog = new THREE.Fog(0x161b29, 12, 70);   // A4: night (A5: thinner, so the cross streets at the ends can be seen)

    // the ground
    const ground = mk(new THREE.PlaneGeometry(140, 140), M.ground, 'ground', false);
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    // some flat stones in the road
    for (let i = 0; i < 70; i++) {
      const s = mk(new THREE.CylinderGeometry(0.12 + 0.2 * r(), 0.15 + 0.22 * r(), 0.05, 7), M.stone, 'cobble', false);
      s.position.set((r() - 0.5) * 30, 0.0, (r() - 0.5) * 2 * (HZ - 1.4)); s.rotation.y = r() * 3; s.scale.z = 0.6 + 0.5 * r();
      if (Math.hypot(s.position.x, s.position.z) > 1.0) scene.add(s);
    }

    // a house: width w, wall height h, facing +Z (side = 1) or -Z (side = -1), front at z = side * -HZ ... built facing +Z then turned
    // A4 (request 27): the candle window: a sill with three lit candles in front of a glowing window
    S.candleFlames = [];
    function candleSill(g, wx) {
      const sill = mk(new THREE.BoxGeometry(1.05, 0.06, 0.26), M.trim, 'candle_sill'); sill.position.set(wx, 0.99, 0.12); g.add(sill);
      for (const [dx, hgt] of [[-0.28, 0.16], [0.0, 0.22], [0.25, 0.12]]) {
        const c = mk(new THREE.CylinderGeometry(0.022, 0.024, hgt, 14), M.wax, 'sill_candle'); c.position.set(wx + dx, 1.02 + hgt / 2, 0.15); g.add(c);
        const f = new THREE.Group(); f.position.set(wx + dx, 1.02 + hgt + 0.008, 0.15);
        const fg = new THREE.SphereGeometry(1, 12, 8); fg.translate(0, 1, 0);
        const o = new THREE.Mesh(fg, M.flame); o.scale.set(0.009, 0.026, 0.009); const k = new THREE.Mesh(fg, M.flameCore); k.scale.set(0.004, 0.012, 0.004);
        f.add(o, k); g.add(f); S.candleFlames.push(f);
      }
      g.userData.candleAt = new THREE.Vector3(wx, 1.3, 0.32);
    }
    function house(x, side, w, h, kind, opt = {}) {
      const g = new THREE.Group(); g.name = 'house';
      const d = 5 + r() * 1.5;
      const wallM = kind === 'plaster' ? M.plaster : M.planks;
      // walls (a box whose front is at z = 0)
      const kidWin = opt.kidWin || {};   // A5 (request 32): window index -> a child behind that window (an open window)
      const doorX = opt.doorX ?? (r() - 0.5) * (w - 2.2);
      const nWin = Math.max(1, Math.floor((w - 1.4) / 1.7));
      const winX = []; for (let i = 0; i < nWin; i++) { const wx = -w / 2 + (i + 0.5) * w / nWin; if (Math.abs(wx - doorX) >= 1.0) winX.push([i, wx]); }
      const open = winX.filter(([i]) => kidWin[i]);
      if (!open.length) { const wall = mk(new THREE.BoxGeometry(w, h, d), wallM, 'walls'); wall.position.set(0, h / 2, -d / 2); g.add(wall); }
      else {
        // the front wall gets holes for the open windows; behind each, a small dim room
        const hidden = new THREE.MeshBasicMaterial({ visible: false });
        const wall = mk(new THREE.BoxGeometry(w, h, d), [wallM, wallM, wallM, wallM, hidden, wallM], 'walls'); wall.position.set(0, h / 2, -d / 2); g.add(wall);
        const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
        for (const [, wx] of open) { const hp = new THREE.Path(); hp.moveTo(wx - 0.4, 1.05); hp.lineTo(wx - 0.4, 2.05); hp.lineTo(wx + 0.4, 2.05); hp.lineTo(wx + 0.4, 1.05); hp.lineTo(wx - 0.4, 1.05); sh.holes.push(hp); }
        const fg = new THREE.ShapeGeometry(sh); { const uv = fg.attributes.uv, p = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, p.getY(i) / h); }
        const front = mk(fg, wallM, 'wall_front'); g.add(front);
        for (const [i, wx] of open) {
          const room = mk(new THREE.BoxGeometry(1.8, 2.2, 1.4), M.room, 'room', false); room.position.set(wx, 1.45, -0.72); g.add(room);
          g.userData.kidWins = g.userData.kidWins || []; g.userData.kidWins.push({ kind: kidWin[i], at: new THREE.Vector3(wx, 0, -0.42) });
        }
      }
      // a low stone footing
      const foot = mk(new THREE.BoxGeometry(w + 0.1, 0.35, d + 0.1), M.stone, 'footing'); foot.position.set(0, 0.17, -d / 2); g.add(foot);
      // the roof: a gable along the street (two slopes), dark shingles, with a small overhang
      const rh = 1.8 + r() * 1.2, ov = 0.45;
      const roofGeo = (sgn) => {
        const len = Math.hypot(d / 2 + ov, rh);
        const p = mk(new THREE.BoxGeometry(w + 2 * ov, 0.12, len), M.roof, 'roof');
        const ang = Math.atan2(rh, d / 2 + ov);
        p.rotation.x = sgn * ang; p.position.set(0, h + rh / 2 - 0.05, -d / 2 + sgn * (d / 2 + ov) / 2);
        return p;
      };
      g.add(roofGeo(1), roofGeo(-1));
      // gable ends
      const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); tri.lineTo(-d / 2, 0);
      for (const sx of [-1, 1]) {
        const gb = mk(new THREE.ShapeGeometry(tri), wallM, 'gable'); gb.material = wallM;
        gb.rotation.y = sx * Math.PI / 2; gb.position.set(sx * w / 2, h, -d / 2); g.add(gb);
      }
      // a chimney
      if (r() < 0.8) { const c = mk(new THREE.BoxGeometry(0.5, 1.6, 0.5), M.chimney, 'chimney'); c.position.set((r() - 0.5) * w * 0.6, h + rh * 0.6, -d / 2 - 0.6); g.add(c); }
      // the door, a frame, a doorstep (two steps)
      const door = mk(new THREE.BoxGeometry(0.95, 1.95, 0.08), M.door, 'door'); door.position.set(doorX, 0.35 + 0.975, 0.02); g.add(door);
      for (const [dx, dy, sw, sh] of [[-0.53, 1.3, 0.1, 2.1], [0.53, 1.3, 0.1, 2.1], [0, 2.38, 1.16, 0.12]]) {
        const f = mk(new THREE.BoxGeometry(sw, sh, 0.12), M.trim, 'door_frame'); f.position.set(doorX + dx, dy, 0.04); g.add(f);
      }
      const step1 = mk(new THREE.BoxGeometry(1.5, 0.2, 0.55), M.step, 'step'); step1.position.set(doorX, 0.1, 0.3); g.add(step1);
      const step2 = mk(new THREE.BoxGeometry(1.3, 0.18, 0.35), M.step, 'step'); step2.position.set(doorX, 0.29, 0.14); g.add(step2);
      // the seat on the doorstep (in the house's frame): on the lower step, facing the street
      g.userData.seat = new THREE.Vector3(doorX, 0.2, 0.36);
      // windows with shutters
      for (const [i, wx] of winX) {
        const cw = opt.candleWin && i === 0;
        const lit = r() < 0.45 || cw;
        if (!kidWin[i]) { const glass = mk(new THREE.BoxGeometry(0.8, 1.0, 0.05), cw ? M.glassCandle : lit ? M.glassLit : M.glassDark, 'window'); glass.position.set(wx, 1.55, 0.01); g.add(glass);
        if (lit && !cw) S.windows.push(glass); }
        if (cw) candleSill(g, wx);
        const trimM = kind === 'plaster' ? M.blueTrim : M.trim;
        for (const [dx, dy, sw, sh] of [[0, 2.1, 1.0, 0.1], [0, 1.0, 1.05, 0.08], [-0.43, 1.55, 0.06, 1.1], [0.43, 1.55, 0.06, 1.1]].concat(kidWin[i] ? [] : [[0, 1.55, 0.05, 1.0], [0, 1.55, 0.8, 0.04]])) {
          const f = mk(new THREE.BoxGeometry(sw, sh, 0.08), trimM, 'window_frame'); f.position.set(wx + dx, dy, 0.04); g.add(f);
        }
        for (const sx of [-1, 1]) { const sh = mk(new THREE.BoxGeometry(0.45, 1.1, 0.04), trimM, 'shutter'); sh.position.set(wx + sx * 0.68, 1.55, 0.06); sh.rotation.y = sx * (0.15 + 0.3 * r()); g.add(sh); }
      }
      g.position.set(x, 0, side > 0 ? -HZ : HZ);
      g.rotation.y = side > 0 ? 0 : Math.PI;
      if (opt.at) { g.position.set(opt.at.x, 0, opt.at.z); g.rotation.y = opt.at.rotY; }   // A5: houses on the cross streets
      scene.add(g);
      return g;
    }

    // two rows of houses with gaps; the two doorsteps nearest the middle hold the children
    const rows = [
      // A5 (request 32): more children: two more on doorsteps, three behind open windows (kidWin: window index -> kind)
      { side: 1, list: [[-15.5, 5.2, 3.0, 'planks'], [-9.6, 5.6, 2.8, 'plaster'], [-3.6, 5.2, 2.9, 'planks', { doorX: 0.6, kid: 'girl', kidWin: { 0: 'girl2' } }], [2.6, 5.4, 3.2, 'plaster', { doorX: 1.3, candleWin: true }], [8.5, 5.0, 2.7, 'planks', { doorX: -1.25, kid: 'girl2', kidWin: { 1: 'boy2' } }], [14.4, 5.6, 3.0, 'plaster']] },
      { side: -1, list: [[-13.8, 5.4, 2.9, 'plaster'], [-7.8, 5.0, 2.7, 'planks'], [-1.8, 5.4, 3.1, 'planks', { doorX: 1.35, kid: 'boy2', kidWin: { 0: 'girl' } }], [4.2, 5.2, 2.8, 'plaster', { doorX: -0.9, kid: 'boy' }], [10.2, 5.4, 3.0, 'planks'], [16.0, 5.0, 2.8, 'plaster']] },
    ];
    for (const row of rows) for (const [x, w, h, kind, opt] of row.list) {
      const hs = house(x, row.side, w, h, kind, opt || {});
      if (opt && opt.candleWin) { hs.updateMatrixWorld(true); S.candleWindow = hs.localToWorld(hs.userData.candleAt.clone()); }
      if (opt && opt.kid) {
        hs.updateMatrixWorld(true);
        const seat = hs.localToWorld(hs.userData.seat.clone());
        S.kidSeats.push({ pos: seat, faceY: hs.rotation.y, kind: opt.kid, at: 'step' });
      }
      for (const kw of hs.userData.kidWins || []) { hs.updateMatrixWorld(true); S.kidSeats.push({ pos: hs.localToWorld(kw.at.clone()), faceY: hs.rotation.y, kind: kw.kind, at: 'window' }); }
    }

    // a well with a little roof, off to one side
    {
      const well = new THREE.Group(); well.name = 'well';
      const ring = mk(new THREE.CylinderGeometry(0.7, 0.75, 0.8, 18, 1, true), M.stone, 'well_ring'); ring.position.y = 0.4; ring.material = M.stone; well.add(ring);
      const top = mk(new THREE.TorusGeometry(0.72, 0.07, 6, 18), M.stone, 'well_lip'); top.rotation.x = Math.PI / 2; top.position.y = 0.8; well.add(top);
      for (const sx of [-1, 1]) { const p = mk(new THREE.BoxGeometry(0.1, 1.9, 0.1), M.trim, 'well_post'); p.position.set(sx * 0.65, 0.95, 0); well.add(p); }
      const bar = mk(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), M.trim, 'well_axle'); bar.rotation.z = Math.PI / 2; bar.position.y = 1.5; well.add(bar);
      for (const sz of [-1, 1]) { const rf = mk(new THREE.BoxGeometry(1.6, 0.06, 0.75), M.roof, 'well_roof'); rf.rotation.x = sz * 0.6; rf.position.set(0, 2.0, sz * 0.3); well.add(rf); }
      well.position.set(-6.0, 0, 2.6); scene.add(well);
    }
    // barrels, a bench, a cart wheel against a wall
    const barrelM = new THREE.MeshStandardMaterial({ map: T.planks, color: 0x9a8268, roughness: 0.9 });
    for (const [x, z] of [[5.6, -4.6], [6.2, -4.9], [-9.0, 4.7]]) {
      const b = mk(new THREE.CylinderGeometry(0.33, 0.33, 0.85, 14), barrelM, 'barrel'); b.position.set(x, 0.43, z); b.scale.set(1, 1, 1); scene.add(b);
      for (const y of [0.15, 0.7]) { const hoop = mk(new THREE.TorusGeometry(0.335, 0.015, 4, 20), M.trim, 'hoop'); hoop.rotation.x = Math.PI / 2; hoop.position.set(x, y, z); scene.add(hoop); }
    }
    {
      const bench = new THREE.Group(); bench.name = 'bench';
      const seat = mk(new THREE.BoxGeometry(1.8, 0.07, 0.38), M.trim, 'bench_seat'); seat.position.y = 0.45; bench.add(seat);
      for (const sx of [-0.75, 0.75]) { const leg = mk(new THREE.BoxGeometry(0.08, 0.45, 0.32), M.trim, 'bench_leg'); leg.position.set(sx, 0.22, 0); bench.add(leg); }
      bench.position.set(-1.0, 0, HZ - 0.5); scene.add(bench);
      const wheel = mk(new THREE.TorusGeometry(0.55, 0.05, 6, 24), M.trim, 'cart_wheel'); wheel.position.set(9.4, 0.56, -HZ + 0.15); wheel.rotation.y = 0.1; scene.add(wheel);
      for (let k = 0; k < 6; k++) { const sp = mk(new THREE.BoxGeometry(0.04, 1.05, 0.04), M.trim, 'spoke'); sp.position.copy(wheel.position); sp.rotation.set(0, 0.1, k * Math.PI / 6); scene.add(sp); }
    }
    // a low picket fence between two houses
    for (let i = 0; i < 18; i++) {
      const p = mk(new THREE.BoxGeometry(0.08, 0.9 + 0.15 * r(), 0.04), M.trim, 'picket'); p.position.set(-6.3 + i * 0.16, 0.48, -HZ + 0.2); p.rotation.z = (r() - 0.5) * 0.12; scene.add(p);
    }
    // a washing line across a gap, with clothes (as in the reference pictures)
    {
      const a = new THREE.Vector3(10.9, 2.5, 3.2), b = new THREE.Vector3(13.6, 2.4, 5.0);
      for (const p of [a, b]) { const post = mk(new THREE.CylinderGeometry(0.05, 0.06, p.y, 6), M.trim, 'line_post'); post.position.set(p.x, p.y / 2, p.z); scene.add(post); }
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.2;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      scene.add(mk(new THREE.TubeGeometry(curve, 20, 0.008, 4, false), M.rope, 'washing_line', false));
      const cols = [['#e8e2d4'], ['#8c3b2a'], ['#d9d4c4', '#b9b2a2'], ['#5d6c7d'], ['#e2dccd']];
      for (let i = 0; i < 5; i++) {
        const t = 0.12 + i * 0.18, p = curve.getPoint(t);
        const cm = new THREE.MeshStandardMaterial({ map: T.cloth(cols[i], 7 + i), roughness: 1, side: THREE.DoubleSide });
        const cl = mk(new THREE.PlaneGeometry(0.45 + 0.2 * r(), 0.6 + 0.3 * r()), cm, 'laundry');
        cl.position.set(p.x, p.y - 0.33, p.z); cl.lookAt(p.x + (b.z - a.z), p.y - 0.33, p.z - (b.x - a.x)); scene.add(cl);
        S.laundry = S.laundry || []; S.laundry.push(cl);
      }
    }
    // A5 (request 30): many more houses: both rows run on to x = +-31, and each end meets a cross street (along Z, at
    // x = +-CX) lined with houses, so the view down the street ends in house fronts, not in empty ground
    const CX = 37, CW = 3.6;   // the cross streets' middle and half width
    const kinds = ['planks', 'plaster'];
    for (const side of [1, -1]) for (const x of side > 0 ? [-27.3, -21.4, 20.3, 26.2, 31.4] : [-31.4, -25.8, -19.8, 21.9, 27.7]) {
      house(x, side, 4.6 + r() * 1.0, 2.6 + r() * 0.6, kinds[(r() * 2) | 0]);
    }
    for (const sx of [-1, 1]) {
      // the far side of the cross street, facing back down our street
      for (const z of [-22.5, -16.5, -10.5, -4.5, 1.5, 7.5, 13.5, 19.5]) house(0, 1, 5.0 + r() * 0.8, 2.6 + r() * 0.6, kinds[(r() * 2) | 0], { at: { x: sx * (CX + CW), z, rotY: sx > 0 ? -Math.PI / 2 : Math.PI / 2 } });
      // the near side of the cross street, beyond the corners of our street's rows
      for (const z of [-20.5, -14.5, 14.5, 20.5]) house(0, 1, 5.0 + r() * 0.8, 2.6 + r() * 0.6, kinds[(r() * 2) | 0], { at: { x: sx * (CX - CW), z, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2 } });
    }

    // light: an overcast sky, a low warm sun from the west, and a soft light on the violinist
    const hemi = new THREE.HemisphereLight(0x55648a, 0x14110e, 0.45); scene.add(hemi);   // A4: night: a dim, cool sky
    const sun = new THREE.DirectionalLight(0x8ea4d8, 0.38);   // A4: the last of the dusk; A5: the moon's light, cool and dim
    sun.position.copy(MOON_DIR).multiplyScalar(30); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    scene.add(sun);
    const key = new THREE.SpotLight(0x9fb0d8, 0, 12, 0.5, 0.7, 1.5);   // A4: off (the violinist is lit by the candle window)
    key.position.set(1.8, 3.6, 3.0); key.target.position.set(0, 1.2, 0); scene.add(key, key.target);
    S.lights = { hemi, sun, key };
    // A4: the candle window's light (a warm spot from the window onto the violinist; main.js aims it) and its flicker
    if (S.candleWindow) {
      const cl = new THREE.SpotLight(0xffa850, 12, 9, 0.62, 0.75, 1.6);
      cl.position.copy(S.candleWindow); cl.castShadow = true; cl.shadow.mapSize.set(1024, 1024); cl.shadow.bias = -0.0006; cl.shadow.normalBias = 0.02;
      scene.add(cl, cl.target); S.lights.candle = cl; S.candleBase = 12;
    }
    const flick = (t, k) => 1 + 0.09 * Math.sin(t * 11.3 + k) * Math.sin(t * 3.7 + 2 * k) + 0.05 * Math.sin(t * 23.1 + 3 * k) + 0.04 * Math.sin(t * 1.9 + k);
    const flickerWindows = (t) => { for (const [i, w] of S.windows.entries()) w.material.emissiveIntensity = 1.2 + 0.12 * Math.sin(t * (3.1 + i * 0.7) + i) * Math.sin(t * 1.3 + i * 2); };
    S.flicker = (t) => {
      flickerWindows(t);
      S.candleFlames.forEach((f, i) => { const k = flick(t, i * 1.7); f.scale.set(1, k, 1); f.rotation.z = 0.08 * Math.sin(t * 5.1 + i); });
      if (S.lights.candle) S.lights.candle.intensity = S.candleBase * (0.35 * flick(t, 0) + 0.35 * flick(t, 1.7) + 0.3 * flick(t, 3.4));
      M.glassCandle.emissiveIntensity = 2.2 * flick(t, 0.8);
    };
    return S;
  }

  global.CT81Scene = { build, HZ };
})(window);
