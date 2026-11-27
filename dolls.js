/* CT81.A5.Klezmer -- the dolls. The violinist is CT78's doll (CT68.B1.Doll's "Cream lace" caroler, from the same
 * bundle, lib/ct68_carolers.js, copied unchanged) re-dressed as a woman of the shtetl after the reference pictures in
 * documents\schtetl: a grey-green kerchief tied under the chin, a full white linen blouse with gathered sleeves, a dark
 * blue laced vest, a rust-red wool skirt, a grey apron and a red woven sash. The other two carolers, smaller and
 * re-dressed, are the children on the doorsteps.
 * Her arms are posed here (two-bone solve, as CT78's, but for a violin hold and a bow) on top of the rig's own pose.
 * © 2026 Michael Wahrman. All rights reserved.
 *
 * Doll units: about 1 unit tall, standing on y = 0, facing +Z, her left is +X. Shoulders at (±0.118, 0.69, 0).
 */
(function (global) {
  'use strict';
  const L1 = 0.155, L2 = 0.15;           // upper arm, forearm to the wrist (CT68 doll_rig)
  const VS = 0.56;                       // doll units per metre of violin (a real violin to her arm's length)
  const D2R = Math.PI / 180;
  const D = { ready: false, kidCandle: 1.0 };
  global.CT81Dolls = D;

  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, u) => a + (b - a) * u;

  // --------------------------------------------------------------- clothes (canvas textures; no outside images)
  function tex(THREE, w, h, draw, rep = [1, 1]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(w * 7 + h));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    return t;
  }
  function weave(g, w, h, r, base, amt) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${amt * r()})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${amt * 0.6 * r()})`; g.fillRect(x, 0, 1, h); }
  }
  function clothes(THREE, palette) {
    const P = palette;
    const linen = tex(THREE, 256, 256, (g, w, h, r) => {
      weave(g, w, h, r, P.blouse, 0.08);
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,80,60,${0.05 + 0.06 * r()})`; g.lineWidth = 1 + 2 * r(); g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 10 * (r() - 0.5), h / 3, x + 10 * (r() - 0.5), 2 * h / 3, x + 6 * (r() - 0.5), h); g.stroke(); }
    }, [3, 2]);
    const skirt = tex(THREE, 256, 256, (g, w, h, r) => {
      weave(g, w, h, r, P.skirt, 0.12);
      for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,0.28)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, w, 10);         // a dark band at the hem (v = 0 is the hem)
    }, [6, 1]);
    // the vest over the blouse, mapped round the lathe: u = 0 / 1 is her front
    const bodice = tex(THREE, 512, 128, (g, w, h, r) => {
      weave(g, w, h, r, P.vest, 0.1);
      const fw = w * 0.11;                                                  // the open front: the blouse with a printed front
      for (const x0 of [0, w - fw]) {
        g.fillStyle = P.blouse; g.fillRect(x0, 0, fw, h);
        g.globalAlpha = 0.55; for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? P.print1 : P.print2; g.beginPath(); g.arc(x0 + r() * fw, r() * h, 0.8 + 0.9 * r(), 0, 7); g.fill(); } g.globalAlpha = 1;
      }
      g.fillStyle = P.vestEdge; g.fillRect(fw - 4, 0, 4, h); g.fillRect(w - fw, 0, 4, h);
      for (let y = 10; y < h; y += 16) for (const x of [fw - 2, w - fw + 2]) { g.fillStyle = '#d9cfb8'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    });
    const scarf = tex(THREE, 256, 256, (g, w, h, r) => {
      weave(g, w, h, r, P.scarf, 0.06);
      // soft folds (dark and light streaks), then a small printed flower in rows
      for (let i = 0; i < 26; i++) { const x = r() * w, wd = 4 + 10 * r(); const gr = g.createLinearGradient(x - wd, 0, x + wd, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, r() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,245,225,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - wd, 0, 2 * wd, h); }
      for (let y = 8; y < h; y += 21) for (let x = (y / 21 % 2) * 11 + 4; x < w; x += 22) { g.fillStyle = 'rgba(240,228,200,0.55)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + 2.2 * Math.cos(k * 1.57), y + 2.2 * Math.sin(k * 1.57), 1.6, 0, 7); g.fill(); } g.fillStyle = 'rgba(150,60,40,0.7)'; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); }
    }, [3, 2]);
    const apron = tex(THREE, 256, 256, (g, w, h, r) => {
      weave(g, w, h, r, P.apron, 0.035);
      for (let x = 6; x < w; x += 22) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 2, h); }
    }, [2, 1]);
    const sash = tex(THREE, 256, 64, (g, w, h, r) => {
      g.fillStyle = P.sash; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { g.fillStyle = '#e8d9b0'; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 8, h * 0.2); g.lineTo(x + 16, h / 2); g.lineTo(x + 8, h * 0.8); g.fill(); g.fillStyle = '#2b3a2a'; g.fillRect(x + 6, h / 2 - 2, 4, 4); }
      g.fillStyle = '#1e1a16'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
    }, [6, 1]);
    const M = (map, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.95, side: THREE.DoubleSide }, o));
    return { blouse: M(linen), skirt: M(skirt), bodice: M(bodice, { side: THREE.FrontSide }), scarf: M(scarf), apron: M(apron), sash: M(sash) };
  }

  const PALETTES = {
    woman: { blouse: '#ece6d8', skirt: '#7c3420', vest: '#26344a', vestEdge: '#141c28', print1: '#b4674e', print2: '#6f7f5a', scarf: '#6f6a58', apron: '#8d877a', sash: '#9b2a22' },
    girl: { blouse: '#e4dccb', skirt: '#4b5a6a', vest: '#5c3b2a', vestEdge: '#2a1a12', print1: '#a05040', print2: '#405060', scarf: '#a8553e', apron: '#c9bfa8', sash: '#6a2a20' },
    girl2: { blouse: '#e0d8c6', skirt: '#5a3a3a', vest: '#2f3a2c', vestEdge: '#161c14', print1: '#8a5a40', print2: '#506050', scarf: '#5a5e6e', apron: '#b8b0a0', sash: '#3a2a22' },
    boy2: { blouse: '#cfc8b6', skirt: '#2e3238', vest: '#3a3026', vestEdge: '#1a140e', print1: '#6a6a6a', print2: '#5a5040', scarf: '#2a2826', apron: '#2e3238', sash: '#2a2826' },
    boy: { blouse: '#d8d1c0', skirt: '#3c3a36', vest: '#3a3a3a', vestEdge: '#1a1a1a', print1: '#6a6a6a', print2: '#5a5040', scarf: '#2a2826', apron: '#3c3a36', sash: '#2a2826' },
  };

  /** dress one CT68 rig. kind: 'woman' | 'girl' | 'boy' */
  function dress(THREE, rig, kind, keepCandle = false) {
    const C = clothes(THREE, PALETTES[kind]);
    const hide = keepCandle ? /^(base|hem_lace|bonnet_frill|bow_tail_|bow_loop_|curl_)/ : /^(base|hem_lace|bonnet_frill|candle|bow_tail_|bow_loop_|curl_)/;
    rig.root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.name;
      if (hide.test(n)) { o.visible = false; return; }
      if (n === 'skirt') o.material = C.skirt;
      else if (n === 'bodice') o.material = C.bodice;
      else if (n === 'collar' || /^(sleeve_upper_|sleeve_lower_|elbow_|cuff_)/.test(n)) o.material = C.blouse;
      else if (/^(bonnet_|tie_|bow_)/.test(n)) o.material = C.scarf;
    });
    rig.candle.visible = keepCandle;   // A4 (request 25): the children keep their candles
    const body = rig.body;
    // the kerchief: the hood a little bigger and pulled down over the brow; the stiff brim folded back into a soft edge
    const hood = rig.root.getObjectByName('bonnet_hood'), brim = rig.root.getObjectByName('bonnet_brim');
    if (kind === 'boy' || kind === 'boy2') { hood.visible = false; brim.visible = false; for (const n of ['tie_L', 'tie_R', 'bow_loop_L', 'bow_loop_R', 'bow_knot']) { const o = rig.root.getObjectByName(n); if (o) o.visible = false; } }
    else {
      hood.scale.set(0.9, 0.92, 0.88);
      brim.visible = false;
      // a kerchief also covers the top of the head and the hairline: a cap over the front of the hood
      const cg = new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, 1.5);   // (the hem below uses the same 1.5)
      { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.03 * Math.sin(a * 7 + y * 4) * (1 - y) + 0.02 * Math.sin(a * 13) * (1 - y); p.setXYZ(i, x * k, y, z * k); } cg.computeVertexNormals(); }
      const cap = new THREE.Mesh(cg, C.scarf);
      cap.scale.set(0.113, 0.124, 0.113); cap.position.set(0, 0.008, -0.006); cap.rotation.x = -0.5;
      // a rolled hem along the front edge of the kerchief
      const th = 1.5, hem = new THREE.Mesh(new THREE.TorusGeometry(Math.sin(th), 0.07, 8, 64), C.scarf);
      hem.rotation.x = Math.PI / 2; hem.position.y = Math.cos(th); hem.name = 'kerchief_hem'; cap.add(hem); cap.name = 'kerchief_cap'; cap.castShadow = true;
      hood.parent.add(cap);
      // A5 (request 29): the ties under the chin and their knot are gone (as in the reference pictures, where the knot is
      // at the back of the neck, out of sight from the front)
      for (const n of ['tie_L', 'tie_R', 'bow_loop_L', 'bow_loop_R', 'bow_knot']) { const o = rig.root.getObjectByName(n); if (o) o.visible = false; }
    }
    // the apron, front half of a cone just over the skirt, and the sash round the waist
    if (kind !== 'boy' && kind !== 'boy2') {
      const pts = [[0.292, 0.06], [0.262, 0.15], [0.218, 0.27], [0.166, 0.38], [0.123, 0.46], [0.111, 0.49]].map(([r, y]) => new THREE.Vector2(r * 1.04, y));
      const ag = new THREE.LatheGeometry(pts, 40, -0.95, 1.9); ag.scale(1, 1, 0.86);
      const ap = new THREE.Mesh(ag, C.apron); ap.name = 'apron'; ap.castShadow = true; ap.receiveShadow = true; body.add(ap);
    }
    const sg = new THREE.TorusGeometry(0.108, 0.014, 8, 48); sg.rotateX(Math.PI / 2); sg.scale(1, 1, 0.74);
    const sash = new THREE.Mesh(sg, C.sash); sash.name = 'sash'; sash.position.y = 0.5; sash.castShadow = true; body.add(sash);
    if (kind === 'woman') {
      for (const [x, len, rot] of [[0.06, 0.12, 0.15]]) {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022, len, 0.004), C.sash); tail.name = 'sash_tail';
        tail.position.set(x, 0.5 - len / 2, 0.112); tail.rotation.set(-0.12, 0, rot); tail.castShadow = true; body.add(tail);
      }
    }
    return C;
  }

  // --------------------------------------------------------------- arm solve (in the body's frame)
  /** pose one arm: wrist at W (body frame), the hand turned to QW (body frame), the elbow toward `pole` */
  function solveArm(THREE, arm, base, W, QW, pole) {
    const S = base;
    let d = W.distanceTo(S);
    d = clamp(d, Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.999);
    const n = W.clone().sub(S).normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), r = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const C = S.clone().addScaledVector(n, a);
    const e = pole.clone().addScaledVector(n, -pole.dot(n)); if (e.lengthSq() < 1e-8) e.set(0, -1, 0); e.normalize();
    const E = C.addScaledVector(e, r);
    const Wd = S.clone().addScaledVector(n, d);
    const Yu = S.clone().sub(E).normalize();
    const fore = Wd.clone().sub(E).normalize();
    let Zu = fore.clone().addScaledVector(Yu, -fore.dot(Yu)); if (Zu.lengthSq() < 1e-8) Zu = e.clone().negate(); Zu.normalize();
    const Xu = new THREE.Vector3().crossVectors(Yu, Zu);
    const QU = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xu, Yu, Zu));
    const phi = Math.acos(clamp(-Yu.dot(fore), -1, 1));
    arm.shoulder.quaternion.copy(QU);
    arm.elbow.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -phi);
    const QE = QU.clone().multiply(arm.elbow.quaternion);
    arm.wrist.quaternion.copy(QE.invert().multiply(QW));
    return { reach: W.distanceTo(S) / (L1 + L2) };
  }
  /** the hand's rotation from where the fingers point (f) and which way the palm faces (p); sgn +1 left hand, -1 right */
  function handQ(THREE, f, p, sgn) {
    const Y = f.clone().normalize().negate();
    let X = p.clone().addScaledVector(Y, -p.dot(Y)); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); X.normalize().multiplyScalar(-sgn);
    const Z = new THREE.Vector3().crossVectors(X, Y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  }

  // --------------------------------------------------------------- A3: brows drawn up in the middle
  /** the doll's brows are painted into her face texture and cannot move; these two thin brows on the face, with their
   *  inner ends raised and the outer ends sloping down over the painted ones, give the grieving look */
  function griefBrows(THREE, rig) {
    const head = rig.root.getObjectByName('head');
    const RX = 0.1, RY = 0.112, RZ = 0.098;
    const m = new THREE.MeshStandardMaterial({ color: 0x5a3220, roughness: 0.8 });
    for (const sx of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, x = sx * (0.14 + 0.5 * u), y = 0.37 - 0.11 * u - 0.03 * Math.sin(Math.PI * u) * 0;
        const z = Math.sqrt(Math.max(0.02, 1 - x * x - y * y));
        pts.push(new THREE.Vector3(x * RX * 1.012, y * RY * 1.012, z * RZ * 1.012));
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0016, 5, false);
      // thinner toward the outer end
      const br = new THREE.Mesh(g, m); br.name = 'grief_brow'; head.add(br);
    }
  }

  // --------------------------------------------------------------- A3: the kriah ribbon
  /** a short black ribbon folded in an upside-down V, pinned on her left breast over the heart, one tail torn
   *  (a slit cut up into it and a ragged end), with a small steel safety pin (the custom of a torn black ribbon of mourning) */
  function kriah(THREE, body) {
    const g = new THREE.Group(); g.name = 'kriah_ribbon';
    const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.3, metalness: 0.9 });
    const W = 0.012, Lt = 0.048;
    const tail = (torn) => {
      const sh = new THREE.Shape();
      sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0);
      if (!torn) { sh.lineTo(W / 2, -Lt); sh.lineTo(0, -Lt + 0.005); sh.lineTo(-W / 2, -Lt); }   // a swallow-tail cut
      else {
        // the torn tail: ragged bottom and a slit cut up into it
        sh.lineTo(W / 2, -Lt + 0.003); sh.lineTo(W * 0.3, -Lt - 0.002); sh.lineTo(W * 0.1, -Lt + 0.002);
        sh.lineTo(0.0008, -Lt + 0.002); sh.lineTo(0.0002, -Lt + 0.024); sh.lineTo(-0.0008, -Lt + 0.002);   // the slit
        sh.lineTo(-W * 0.2, -Lt + 0.001); sh.lineTo(-W * 0.38, -Lt + 0.006); sh.lineTo(-W / 2, -Lt + 0.002);
      }
      sh.lineTo(-W / 2, 0);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: false }), black); m.castShadow = true;
      return m;
    };
    const a = tail(false), b = tail(true);
    a.rotation.z = 0.32; b.rotation.z = -0.3; b.position.z = 0.0013;
    g.add(a, b);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.0018, 6, 16, Math.PI), black); loop.scale.set(1, 1.2, 0.6); loop.position.set(0, -0.001, 0.0008); g.add(loop);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.022, 6), steel); pin.rotation.z = Math.PI / 2; pin.position.set(0, -0.004, 0.0035); g.add(pin);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 6), steel); head.position.set(0.011, -0.004, 0.0035); g.add(head);
    // on the bodice, her left breast: x +0.06, the bodice surface there (radius 0.125, squashed 0.72 front to back)
    g.position.set(0.058, 0.655, 0.0815); g.rotation.set(-0.12, 0.38, 0);
    body.add(g);
    return g;
  }

  // --------------------------------------------------------------- setup
  D.init = async function (THREE, scene, opts) {
    const car = await global.CT68Carolers.create(THREE, { lights: false, singing: false, autoBlink: false, hair: { opacity: 1 } });
    const [rGreen, rCream, rBlonde] = car.rigs;
    car.rigs.length = 0;
    const T = THREE;
    // the violinist
    const W = rCream;
    W.root.removeFromParent(); W.root.position.set(0, 0, 0); W.root.rotation.set(0, 0, 0);
    const woman = new T.Group(); woman.name = 'violinist'; woman.add(W.root); woman.scale.setScalar(opts.womanScale);
    scene.add(woman);
    dress(T, W, 'woman');
    kriah(T, W.body);                                             // A3 (request 22): the torn black ribbon of mourning
    // A3 (request 23): grief in the body: shoulders dropped and a little forward, the body bent forward a little
    for (const a of [W.armL, W.armR]) { a.shoulder.position.y -= 0.012; a.shoulder.position.z += 0.006; }
    W.offsets['body.pitch'] = -4;
    griefBrows(T, W);
    // the lids a little darker than her skin, so lowered lids read as lids, not as white eyes
    for (const m of W.materials) if (m.userData.part === 'lid') m.color.multiplyScalar(0.8);
    W.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const V = global.CT81Violin;
    const violin = V.buildViolin(T), bow = V.buildBow(T);
    violin.scale.setScalar(VS); bow.scale.setScalar(VS);
    W.body.add(violin, bow);
    // the children: smaller, sitting on the doorsteps or (A5, request 32) standing behind open windows. A5: more children
    // than one caroler bundle holds, so the bundle is built again for them (boys from the blonde caroler, girls from the others)
    const pool = { girl: [rGreen], boy: [rBlonde] };
    const need = opts.kidSeats.length;
    for (let n = 2; n < need; n += 3) {
      const more = await global.CT68Carolers.create(THREE, { lights: false, singing: false, autoBlink: false, hair: { opacity: 1 } });
      const [g2, c2, b2] = more.rigs; more.rigs.length = 0;
      pool.girl.push(g2, c2); pool.boy.push(b2);
    }
    const kids = [];
    opts.kidSeats.forEach((seat, i) => {
      const kind = seat.kind || (i ? 'boy' : 'girl'), atWin = seat.at === 'window';
      const rig = (kind.startsWith('boy') ? pool.boy : pool.girl).shift(); if (!rig) return;
      rig.root.removeFromParent(); rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0);
      dress(T, rig, kind, true);
      rig.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      if (!atWin) {
        // sitting: the skirt is squashed to a lap on the step, the body lowered onto it
        const sk = rig.root.getObjectByName('skirt'), ap = rig.root.getObjectByName('apron');
        const SQ = 0.42, DROP = 0.5 * (1 - SQ);
        for (const o of [sk, ap]) if (o) { o.scale.y = SQ; o.position.y = DROP; }
        rig.body.position.y = -DROP;
      }
      const g = new T.Group(); g.name = 'child_' + kind; g.add(rig.root);
      g.scale.setScalar(opts.kidScale); g.position.copy(seat.pos); g.rotation.y = seat.faceY;
      if (atWin) g.position.y = 0.97;   // standing on a bench inside, so the head and shoulders fill the window
      scene.add(g);
      // A4 (request 25): the child's own candle lights her face and hands: a warm point light at the flame, flickering with it
      // (no shadows from it, to keep the frame rate: see the context file)
      const kl = new T.PointLight(0xffb060, 1.6, 3.5, 2); kl.name = 'child_candle_light'; scene.add(kl);
      rig.candleLight = kl;
      rig.candle.scale.setScalar(0.6);   // a child's short candle (the caroler's is tall enough to reach into a bowed head)
      // the girls wipe their eyes now and then (each at her own time); the boys do not
      kids.push({ rig, group: g, kind, atWin, wipes: kind.startsWith('girl'), phase: i * 1.7, blinkAt: 2 + i });
    });
    for (const r of [...pool.girl, ...pool.boy]) r.root.removeFromParent();
    Object.assign(D, { THREE, car, W, woman, violin, bow, kids, V: V.V, ready: true, look: { turn: 0, nod: 0 } });
    // the rest frame of the arms (the rig's base shoulder positions)
    D.baseL = W.armL.shoulder.position.clone(); D.baseR = W.armR.shoulder.position.clone();
    return D;
  };

  // --------------------------------------------------------------- the violin's and bow's places (body frame)
  const tmp = {};
  function violinFrame(T, k, bodyLean) {
    // play: the end button on her left collarbone, the instrument out to her left front, tilted toward the bow
    const Pp = new T.Vector3(0.05, 0.722, 0.035);
    const dP = new T.Vector3(0.74, 0.14, 0.66).normalize();
    // rest: held by the neck in her left hand at her side, the body hanging down and forward
    const gripRest = new T.Vector3(0.215, 0.5, 0.07);
    const dR = new T.Vector3(-0.05, 0.55, -0.83).normalize();       // end button -> scroll points up and back toward her hand
    const Pr = gripRest.clone().addScaledVector(dR, -0.43 * VS);
    // mid: out in front of her chest
    const Pm = new T.Vector3(0.12, 0.6, 0.2), dM = new T.Vector3(0.3, 0.75, 0.55).normalize();
    const frame = (P, d, tiltTo) => {
      const up = new T.Vector3(0, 1, 0);
      let n = up.clone().addScaledVector(d, -up.dot(d));
      if (n.lengthSq() < 1e-4) n.set(1, 0, 0);
      n.normalize();
      const x = new T.Vector3().crossVectors(d, n).normalize();
      n.addScaledVector(x, tiltTo).normalize();
      const xx = new T.Vector3().crossVectors(d, n).normalize();
      return { P, q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xx, d, n)) };
    };
    const fr = frame(Pr, dR, -1.2), fm = frame(Pm, dM, 0.1), fp = frame(Pp, dP, 0.42);
    let P, q;
    if (k < 0.5) { const u = smooth(k * 2); P = fr.P.clone().lerp(fm.P, u); q = fr.q.clone().slerp(fm.q, u); }
    else { const u = smooth((k - 0.5) * 2); P = fm.P.clone().lerp(fp.P, u); q = fm.q.clone().slerp(fp.q, u); }
    return { P, q };
  }

  /** where everything is at one moment.
   *  st: { k: 0 rest .. 1 playing, bowS (m from the frog to the contact), str (0 G .. 3 E, fractional), shift (0..1 up the neck),
   *        vib (0..1), head: { turn, nod, roll }, eyes, blink, sway, kidsLook } */
  D.pose = function (st, t) {
    if (!D.ready) return;
    const T = D.THREE, V = D.V, W = D.W;
    // the head and body through the rig's own controls
    W.setPose({ headTurn: st.head.turn, headNod: st.head.nod, eyeX: st.eyeX || 0, eyeY: st.eyeY || 0, blink: st.blink, sway: st.sway, mouthOpen: 0.03, mouthShape: -0.45, armRaise: 0, spin: 0 });   // A3: lips a little pursed
    W.headPivot.rotation.z += (st.head.roll || 0) * D2R;
    // A5 (request 33): the body moves while she plays: lean, hip twist, rising and sinking (she has no legs: the whole
    // doll rises or sinks a little, as on the toes or with bent knees). The violin hangs from her body, so it moves with it.
    const bm = st.bm || {};
    W.offsets['body.pitch'] = -4 + (bm.pitch || 0); W.offsets['body.yaw'] = bm.yaw || 0;
    W.root.position.y = bm.bob || 0;
    // the violin
    const vf = violinFrame(T, st.k);
    if (bm.vio) {   // the scroll lifts or dips a little about the end button (on her collarbone)
      const dir = new T.Vector3(0, 1, 0).applyQuaternion(vf.q), ax = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0));
      if (ax.lengthSq() > 1e-6) vf.q.premultiply(new T.Quaternion().setFromAxisAngle(ax.normalize(), bm.vio * smooth(st.k)));
    }
    D.violin.position.copy(vf.P); D.violin.quaternion.copy(vf.q);
    const vx = new T.Vector3(1, 0, 0).applyQuaternion(vf.q), vy = new T.Vector3(0, 1, 0).applyQuaternion(vf.q), vz = new T.Vector3(0, 0, 1).applyQuaternion(vf.q);
    const toBody = (p) => p.clone().multiplyScalar(VS).applyQuaternion(vf.q).add(vf.P);
    // the bow on the string (play), or hanging from her right hand (rest)
    const ang = (-0.27 + 0.18 * st.str);                          // G tilts the bow one way, E the other
    const sx = V.STRING_X[0] + (V.STRING_X[3] - V.STRING_X[0]) * st.str / 3;
    const contact = toBody(new T.Vector3(sx, V.CONTACT_Y, V.stringZ(V.CONTACT_Y, sx) + 0.0015));
    const tipP = new T.Vector3(-Math.cos(ang), 0, Math.sin(ang)).applyQuaternion(vf.q);            // frog -> tip
    const awayP = new T.Vector3(Math.sin(ang), 0, Math.cos(ang)).applyQuaternion(vf.q);
    const s = st.bowS * VS;
    const originP = contact.clone().addScaledVector(tipP, -s).addScaledVector(awayP, -V.HAIR_Z * VS);
    const gripR = new T.Vector3(-0.205, 0.5, 0.07);
    const tipR = new T.Vector3(0.12, -0.55, 0.82).normalize(), awayR = new T.Vector3(-1, 0, 0.15).normalize();
    const originR = gripR.clone().addScaledVector(tipR, -0.07 * VS);
    const kb = st.kBow ?? st.k;
    const u = smooth(kb);
    const bo = originR.clone().lerp(originP, u);
    const by = tipR.clone().lerp(tipP, u).normalize();
    let bz = awayR.clone().lerp(awayP, u); bz.addScaledVector(by, -bz.dot(by)).normalize();
    const bx = new T.Vector3().crossVectors(by, bz);
    D.bow.position.copy(bo); D.bow.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bx, by, bz));
    // the right hand holds the stick just above the frog: fingers over the stick, palm down onto it
    const grip = bo.clone().addScaledVector(by, 0.07 * VS).addScaledVector(bz, 0.004 * VS);
    const out = bx.clone(); if (out.z < 0) out.negate();
    const fR = bz.clone().multiplyScalar(-0.75).addScaledVector(out, 0.55).normalize();
    const QR = handQ(T, fR, bz.clone().negate(), -1);
    const wristR = grip.clone().addScaledVector(fR, -0.042);
    const poleR = new T.Vector3(-0.9, -1, -0.3).lerp(new T.Vector3(-0.75, -1, -0.35), 1 - u);
    solveArm(T, W.armR, D.baseR, wristR, QR, poleR);
    W.armR.fingers.curl(0.55);
    // the left hand round the neck (shifting up the neck for high notes), with a little vibrato
    const ny = V.NECK_Y - 0.05 * (st.shift || 0);
    const neckPt = toBody(new T.Vector3(0, ny, 0.022));
    const vib = (st.vib || 0) * Math.sin(t * 2 * Math.PI * 5.7) * 0.004;
    const fL = vz.clone().multiplyScalar(0.85).addScaledVector(vx, 0.35).normalize();
    const pL = vx.clone().multiplyScalar(0.5).addScaledVector(vy, -0.6).normalize();
    const QL = handQ(T, fL, pL, 1);
    const wristL = neckPt.clone().addScaledVector(fL, -0.036).addScaledVector(vx, -0.012).addScaledVector(vy, vib);
    const poleL = new T.Vector3(-0.25, -1, 0.1).lerp(new T.Vector3(0.75, -1, -0.35), 1 - smooth(st.k));
    solveArm(T, W.armL, D.baseL, wristL, QL, poleL);
    W.armL.fingers.curl(0.5 + 0.25 * st.k + (st.fingerTwitch || 0));
    // A3 (request 24): the children are very sad: hunched forward, heads down, arms round their knees; now and then one
    // looks up at her for a moment; the girl wipes her eyes every so often
    for (const kd of D.kids) {
      const wp = D.woman.position.clone(); wp.y += 1.1;
      const loc = kd.group.worldToLocal(wp);
      const turnTo = clamp(Math.atan2(loc.x, loc.z) / D2R, -60, 60);
      const cyc = (t + kd.phase * 5.3) % 13, glance = smooth(Math.min((cyc - 9) / 0.8, (11.5 - cyc) / 0.8));   // a 2.5 s look every 13 s
      const wipeC = (t + 4 + kd.phase * 2.9) % 11, wiping = kd.wipes ? smooth(Math.min(wipeC / 0.7, (3.6 - wipeC) / 0.7)) : 0;
      const blink = Math.max(blinkAt(kd, t), 0.45 + 0.3 * wiping);
      kd.rig.offsets['body.pitch'] = (kd.atWin ? -8 : -14) + 8 * glance;
      kd.rig.offsets['head.roll'] = (kd.kind === 'girl' ? 6 : -5) * (1 - glance);
      kd.rig.setPose({ headTurn: lerp(kd.kind === 'girl' ? 12 : -10, turnTo, glance), headNod: lerp(-25, -6, glance), eyeX: 0, eyeY: lerp(-0.7, 0.1, glance), blink,
        sway: 0.25 * Math.sin(t * 0.45 + kd.phase) * (1 - glance), armRaise: 0, mouthOpen: 0.04, mouthShape: -0.6, spin: 0 });
      const root = kd.rig.root, body = kd.rig.body; root.updateMatrixWorld(true);
      const inBody = (p) => body.worldToLocal(root.localToWorld(p.clone()));
      const BL = kd.rig.armL.shoulder.position, BR = kd.rig.armR.shoulder.position;
      // arms round the knees: the hands clasped in front of the lap, palms toward her
      const hugL = new T.Vector3(0.03, 0.2, 0.225), hugR = new T.Vector3(-0.075, 0.23, 0.2);   // A4: the left hand holds the candle out over the knees; the right cups it
      if (kd.atWin) { hugL.set(0.03, 0.5, 0.17); hugR.set(-0.065, 0.53, 0.15); }   // A5: at a window, standing: the candle held before the chest, on the sill
      const toBodyQ = body.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()));
      const qL = handQ(T, new T.Vector3(-1, -0.3, 0.1), new T.Vector3(0, 0, -1), 1).premultiply(toBodyQ);
      let qR = handQ(T, new T.Vector3(1, -0.3, 0.1), new T.Vector3(0, 0, -1), -1).premultiply(toBodyQ);
      let tR = inBody(hugR);
      if (wiping > 0) {
        // the right hand comes up to her right eye and wipes it sideways
        const eye = kd.rig.eyes[0]; eye.updateMatrixWorld(true);
        const ew = eye.getWorldPosition(new T.Vector3());
        const eb = body.worldToLocal(ew.clone()).add(new T.Vector3(-0.01 + 0.012 * Math.sin(t * 9), -0.035, 0.06));
        tR = tR.lerp(eb, wiping);
        const qW = handQ(T, new T.Vector3(0.3, 1, 0.2), new T.Vector3(0, 0, -1), -1);
        qR = qR.slerp(qW, wiping);
      }
      solveArm(T, kd.rig.armL, BL, inBody(hugL), qL, new T.Vector3(0.9, -0.6, 0.2));
      solveArm(T, kd.rig.armR, BR, tR, qR, new T.Vector3(-0.9, -0.6 - 0.4 * wiping, 0.2));
      kd.rig.armL.fingers.curl(0.85); kd.rig.armR.fingers.curl(0.6 - 0.3 * wiping);
      // A4: keep the candle upright in her hand (the rig did this before the arms were posed here), flicker it, light from it
      root.updateMatrixWorld(true);
      const qa = kd.rig.armL.wrist.getWorldQuaternion(new T.Quaternion()), qb = root.getWorldQuaternion(new T.Quaternion());
      kd.rig.candle.quaternion.copy(qa.invert().multiply(qb)); kd.rig.candle.updateMatrixWorld(true);
      const f = kd.rig.tick(t + kd.phase * 3);
      if (kd.rig.candleLight) { kd.rig.lightAt.getWorldPosition(kd.rig.candleLight.position); kd.rig.candleLight.intensity = D.kidCandle * f; }
    }
  };
  function blinkAt(kd, t) {
    if (t > kd.blinkAt + 0.16) kd.blinkAt = t + 2 + 3.5 * ((Math.sin(t * 12.9898 + kd.phase) * 43758.5453) % 1 + 1) % 1;
    const x = t - kd.blinkAt;
    return x < 0 ? 0 : Math.sin(Math.PI * clamp(x / 0.16, 0, 1));
  }
  D.blinkFor = (o, t) => blinkAt(o, t);
})(window);
