/* CT81.A5.Klezmer -- a violin and a bow, built from three.js primitives (no outside model).
 * © 2026 Michael Wahrman. All rights reserved.
 *
 * Sizes in metres from a full-size (4/4) violin: total 0.59, body 0.356, lower bout 0.206, upper bout 0.166, C bout 0.108.
 * Violin frame: origin at the end button (the end under the chin), +Y along the instrument toward the scroll,
 * +Z out of the top plate (the string side), +X toward the E string (the player's right when holding it).
 * Bow frame: origin at the frog end, +Y toward the tip, the hair on the -Z side of the stick.
 */
(function (global) {
  'use strict';
  const V = {
    BRIDGE_Y: 0.165, CONTACT_Y: 0.198, NUT_Y: 0.486, NECK_Y: 0.43,
    STRING_X: [-0.0165, -0.0055, 0.0055, 0.0165],          // G D A E at the bridge
    TOP_Z: 0.021,
    BOW_LEN: 0.745, HAIR_Z: -0.017,
  };
  // the string's height above the violin centre at y (they run from the bridge, 0.052 high, down to the nut, 0.041)
  V.stringZ = (y, x = 0) => 0.052 - 0.011 * (y - V.BRIDGE_Y) / (V.NUT_Y - V.BRIDGE_Y) - 2.2 * x * x;

  function buildViolin(THREE) {
    const g = new THREE.Group(); g.name = 'violin';
    const varnish = new THREE.MeshPhysicalMaterial({ color: 0x7a2a10, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0 });
    const varnishDark = new THREE.MeshPhysicalMaterial({ color: 0x4a1a0a, roughness: 0.4, clearcoat: 0.6 });
    const ebony = new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 0.35 });
    const maple = new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: 0.7 });
    const steel = new THREE.LineBasicMaterial({ color: 0xd8d2c4 });
    const mk = (geo, m, name) => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = true; o.receiveShadow = true; return o; };

    // the outline: half-widths along the body, mirrored; the corners are rounded a little
    const half = [[0, 0.0], [0.004, 0.04], [0.014, 0.068], [0.035, 0.091], [0.07, 0.103], [0.1, 0.101], [0.124, 0.093], [0.138, 0.084],
      [0.146, 0.07], [0.162, 0.058], [0.19, 0.054], [0.212, 0.059], [0.224, 0.068], [0.232, 0.078], [0.248, 0.082], [0.275, 0.083],
      [0.303, 0.077], [0.328, 0.062], [0.344, 0.043], [0.353, 0.022], [0.356, 0.0]];
    const right = half.map(([y, w]) => new THREE.Vector2(w, y));
    const left = half.slice(1, -1).reverse().map(([y, w]) => new THREE.Vector2(-w, y));
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.splineThru(right.slice(1));
    shape.splineThru(left);
    shape.lineTo(0, 0);
    const body = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.003, bevelSegments: 3, curveSegments: 10 });
    body.translate(0, 0, -0.015);
    g.add(mk(body, varnish, 'violin_body'));
    // f holes: thin dark S curves on the top
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([[0.028, 0.13], [0.036, 0.15], [0.03, 0.175], [0.035, 0.2], [0.043, 0.218]].map(([x, y]) => new THREE.Vector3(s * x, y, V.TOP_Z + 0.0005)));
      g.add(mk(new THREE.TubeGeometry(c, 24, 0.0016, 5, false), ebony, 'f_hole'));
    }
    // neck and heel, the fingerboard, the pegbox, the scroll, the pegs
    const neck = new THREE.BoxGeometry(0.024, 0.14, 0.02); neck.translate(0, 0.356 + 0.065, 0.016);
    g.add(mk(neck, varnishDark, 'neck'));
    const fbLen = 0.27, fb = new THREE.BoxGeometry(1, fbLen, 0.006);
    { const p = fb.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / fbLen + 0.5; p.setX(i, p.getX(i) * (0.043 - 0.019 * t)); } fb.computeVertexNormals(); }
    const fbm = mk(fb, ebony, 'fingerboard');
    fbm.position.set(0, V.NUT_Y - fbLen / 2, 0.039); fbm.rotation.x = 0.02; g.add(fbm);
    const box = new THREE.BoxGeometry(0.02, 0.075, 0.024); box.translate(0, V.NUT_Y + 0.037, 0.02);
    g.add(mk(box, varnishDark, 'pegbox'));
    const scroll = mk(new THREE.TorusGeometry(0.011, 0.007, 10, 24, Math.PI * 1.6), varnishDark, 'scroll');
    scroll.rotation.y = Math.PI / 2; scroll.position.set(0, V.NUT_Y + 0.088, 0.024); g.add(scroll);
    const knob = mk(new THREE.SphereGeometry(0.009, 14, 10), varnishDark, 'scroll_eye'); knob.position.set(0, V.NUT_Y + 0.094, 0.026); g.add(knob);
    for (let i = 0; i < 4; i++) {
      const peg = mk(new THREE.CylinderGeometry(0.003, 0.004, 0.05, 8), ebony, 'peg');
      peg.rotation.z = Math.PI / 2; peg.position.set(0, V.NUT_Y + 0.012 + i * 0.016, 0.022); g.add(peg);
      const head = mk(new THREE.SphereGeometry(0.007, 10, 8), ebony, 'peg_head');
      head.scale.set(0.5, 1, 1); head.position.set((i % 2 ? 1 : -1) * 0.028, V.NUT_Y + 0.012 + i * 0.016, 0.022); g.add(head);
    }
    // tailpiece, chin rest, bridge
    const tp = new THREE.BoxGeometry(1, 0.11, 0.005);
    { const p = tp.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.11 + 0.5; p.setX(i, p.getX(i) * (0.02 + 0.022 * t)); } tp.computeVertexNormals(); }
    const tpm = mk(tp, ebony, 'tailpiece'); tpm.position.set(0, 0.065, V.TOP_Z + 0.009); tpm.rotation.x = 0.1; g.add(tpm);
    const chin = mk(new THREE.SphereGeometry(1, 20, 12), ebony, 'chinrest'); chin.scale.set(0.035, 0.022, 0.008);
    chin.position.set(-0.035, 0.03, V.TOP_Z + 0.012); g.add(chin);
    const br = new THREE.BoxGeometry(0.042, 0.0035, 0.031); br.translate(0, V.BRIDGE_Y, V.TOP_Z + 0.0155);
    g.add(mk(br, maple, 'bridge'));
    // the strings
    const pts = [];
    V.STRING_X.forEach((x) => {
      const xn = x * 0.62;
      pts.push(new THREE.Vector3(x * 0.9, 0.118, V.TOP_Z + 0.013), new THREE.Vector3(x, V.BRIDGE_Y, V.stringZ(V.BRIDGE_Y, x)));
      pts.push(new THREE.Vector3(x, V.BRIDGE_Y, V.stringZ(V.BRIDGE_Y, x)), new THREE.Vector3(xn, V.NUT_Y, V.stringZ(V.NUT_Y, xn)));
    });
    const sl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), steel); sl.name = 'strings'; g.add(sl);
    return g;
  }

  function buildBow(THREE) {
    const g = new THREE.Group(); g.name = 'bow';
    const wood = new THREE.MeshStandardMaterial({ color: 0x3b1d10, roughness: 0.45 });
    const ebony = new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 0.35 });
    const ivory = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.5 });
    const hairM = new THREE.MeshStandardMaterial({ color: 0xefe9dc, roughness: 0.9, side: THREE.DoubleSide });
    const mk = (geo, m, name) => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = true; return o; };
    // the stick: slightly cambered toward the hair in the middle, thinner toward the tip
    const L = V.BOW_LEN, N = 24, sp = [];
    for (let i = 0; i <= N; i++) { const t = i / N; sp.push(new THREE.Vector3(0, t * L, -0.006 * Math.sin(Math.PI * t))); }
    const stick = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 48, 0.0042, 8, false);
    { const p = stick.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L, k = 1 - 0.4 * t; p.setX(i, p.getX(i) * k); p.setZ(i, (p.getZ(i) + 0.006 * Math.sin(Math.PI * t)) * k - 0.006 * Math.sin(Math.PI * t)); } stick.computeVertexNormals(); }
    g.add(mk(stick, wood, 'bow_stick'));
    const frog = new THREE.BoxGeometry(0.012, 0.045, 0.016); frog.translate(0, 0.032, -0.011);
    g.add(mk(frog, ebony, 'bow_frog'));
    const head = new THREE.BoxGeometry(0.008, 0.016, 0.02); head.translate(0, L - 0.004, -0.008);
    g.add(mk(head, ivory, 'bow_tip'));
    const hair = new THREE.PlaneGeometry(0.009, L - 0.05); hair.rotateX(0); hair.translate(0, 0.025 + (L - 0.05) / 2, V.HAIR_Z);
    g.add(mk(hair, hairM, 'bow_hair'));
    return g;
  }

  global.CT81Violin = { V, buildViolin, buildBow };
})(window);
