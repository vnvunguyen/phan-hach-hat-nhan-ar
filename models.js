/* Dựng hai mô hình 3D từ physics.js. Mỗi mô hình: {root, box: [nửa bề ngang, chiều cao], update(...), labels()} */
(function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const C = { proton: 0xe0492f, neutron: 0x3f97e8, u235: 0xe8a52c, u238: 0x8b9da6, u239: 0xa06fd0, fragA: 0x2fa58c, fragB: 0xb8c94a, gamma: 0xd98cff, rod: 0x35424a, force: 0xffd23f };
  const m4 = new T.Matrix4(), p0 = V(0, 0, 0), s0 = V(1, 1, 1), q0 = new T.Quaternion(), qi = new T.Quaternion(), col = new T.Color(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .42, metalness: 0, ...o });
  function inst(geo, m, n) { const i = new T.InstancedMesh(geo, m, n); i.frustumCulled = false; i.instanceMatrix.setUsage(T.DynamicDrawUsage); return i; }
  function glow(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; return s;
  }
  // Cụm quả cầu nhỏ tượng trưng cho một hạt nhân, gộp thành một khối; độ sáng khác nhau để thấy từng nucleon
  function cluster(n, r, seed) {
    const pts = Physics.pack(n, Physics.seeded(seed)), far = Math.max(...pts.map(p => Math.hypot(...p))) + 1, k = r / far, ball = new T.IcosahedronGeometry(k * 1.12, 1), P = [], N = [], K = [];
    pts.forEach((p, i) => { const a = ball.attributes.position, b = i % 5 < 2 ? 1 : .68; for (let j = 0; j < a.count; j++) { const x = a.getX(j), y = a.getY(j), z = a.getZ(j), l = Math.hypot(x, y, z); P.push(x + p[0] * k, y + p[1] * k, z + p[2] * k); N.push(x / l, y / l, z / l); K.push(b, b, b); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
  }
  function arrow(color) {
    const g = new T.Group(), m = mat(color, { emissive: color, emissiveIntensity: .5 }), a = new T.Mesh(new T.CylinderGeometry(.014, .014, 1, 12).translate(0, .5, 0), m), b = new T.Mesh(new T.ConeGeometry(.04, .1, 16).translate(0, .05, 0), m); g.add(a, b); g.visible = false;
    g.set = (from, dir, len) => { g.visible = len > .03; g.position.copy(from); g.quaternion.setFromUnitVectors(UP, dir); a.scale.y = len; b.position.y = len; }; return g;
  }

  // ---------- Một hạt nhân ----------
  function single() {
    const root = new T.Group(), g = new T.Group(); g.position.y = .66; root.add(g); let F, S = null, buf = new Float32Array(236 * 3);
    const balls = inst(new T.SphereGeometry(1, 20, 14), mat(0xffffff), 236); g.add(balls);
    const flash = glow([[0, 'rgba(255,252,225,1)'], [.25, 'rgba(255,214,110,.85)'], [.6, 'rgba(255,140,40,.3)'], [1, 'rgba(255,120,30,0)']]); g.add(flash);
    const fa = arrow(C.force), fb = arrow(C.force); g.add(fa, fb);
    // Tia gamma: ba gói sóng
    const wave = new T.TubeGeometry(new (class extends T.Curve { getPoint(u, o = V(0, 0, 0)) { return o.set(Math.sin(u * 6.2832 * 4) * .032 * Math.sin(u * Math.PI), (u - .5) * .36, 0); } })(), 64, .0065, 6), gm = new T.MeshBasicMaterial({ color: C.gamma });
    const gam = [[-.35, .75, -.55], [.7, .35, .62], [.5, .7, -.5]].map(d => { const m = new T.Mesh(wave, gm); m.dir = V(...d).normalize(); m.quaternion.setFromUnitVectors(UP, m.dir); g.add(m); return m; });
    const M = {
      root, box: [1.4, 1.32], g, forces: true,
      setChannel(i) { F = Physics.fission(Physics.CHANNELS[i]); M.F = F; for (let k = 0; k < F.N; k++) balls.setColorAt(k, col.set(F.proton[k] ? C.proton : C.neutron)); balls.instanceColor.needsUpdate = true; },
      update(t) {
        S = F.place(t, buf); for (let i = 0; i < F.N; i++) { const lone = i === F.inc && t < Physics.T.hit || F.group[i] === 2 && S.tau > 0; m4.makeScale(1, 1, 1).multiplyScalar(F.r * (lone ? 1.25 : 1)); m4.elements[15] = 1; m4.setPosition(buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]); balls.setMatrixAt(i, m4); }
        balls.instanceMatrix.needsUpdate = true; balls.material.emissive.setRGB(1, .45, .1); balls.material.emissiveIntensity = S.hot * .16;
        const u = S.tau / .75; flash.visible = u > 0 && u < 1; if (flash.visible) { const s = .5 + 1.5 * Math.sqrt(u); flash.position.set(S.xn, 0, 0); flash.scale.set(s, s, 1); flash.material.opacity = 1 - u * u; }
        const on = M.forces && S.tau > .15, l = .5 * S.force; fa.visible = fb.visible = false;
        if (on) { fa.set(V(S.xa - S.rA, 0, 0), V(-1, 0, 0), l); fb.set(V(S.xb + S.rB, 0, 0), V(1, 0, 0), l); }
        for (const m of gam) { const w = (S.tau - .35) * .62; m.visible = w > 0 && w < 1.35; if (m.visible) { m.position.copy(m.dir).multiplyScalar(.2 + w); m.scale.setScalar(Math.min(1, w * 6, (1.35 - w) * 5)); } }
      },
      // Nhãn: [mã, nội dung, vị trí trong hệ toạ độ của g]
      labels() {
        const L = [], ch = F.ch, at = i => V(buf[i * 3], buf[i * 3 + 1] + .05, buf[i * 3 + 2]), t = S.t;
        if (t < Physics.T.hit - .15) L.push(['n', NU('n', 0, 1), at(F.inc)]);
        if (t < Physics.T.hit) L.push(['u', NU('U', 92, 235), V(0, S.rA * 1.24, 0)]); else if (S.tau < 0) L.push(['u', NU('U', 92, 236, '*'), V(0, S.rA * 1.24, 0)]);
        else { L.push(['a', NU(ch.a.sym, ch.a.Z, ch.a.A), V(S.xa, S.rA + .04, 0)], ['b', NU(ch.b.sym, ch.b.Z, ch.b.A), V(S.xb, S.rB + .04, 0)]); if (S.tau > .5) { F.free.forEach((i, k) => L.push(['f' + k, NU('n', 0, 1), at(i)])); gam.forEach((m, k) => { if (k < 2 && m.visible) L.push(['g' + k, 'γ', m.position.clone()]); }); if (fa.visible) L.push(['F', 'F đẩy', V(S.xa - S.rA - .2, -.1, 0), 1], ['G', 'F đẩy', V(S.xb + S.rB + .2, -.1, 0), 1]); } }
        return L;
      }
    }; M.setChannel(0); M.update(0); return M;
  }
  const NU = (s, z, a, x = '') => `<span class="nu"><span><i>${a}</i><i>${z}</i></span>${s}${x && `<sup>${x}</sup>`}</span>`;

  // ---------- Dây chuyền ----------
  function many() {
    const N = 300, NN = 900, root = new T.Group(), g = new T.Group(); root.add(g); const H = Physics.chain();
    const vc = o => mat(0xffffff, { vertexColors: true, ...o }), nuc = inst(cluster(16, .28, 3), vc(), N), fa = inst(cluster(9, .22, 5), vc(), N), fb = inst(cluster(6, .18, 9), vc(), N);
    const pop = inst(new T.IcosahedronGeometry(1, 2), new T.MeshBasicMaterial({ color: 0xffd45c, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }), N);
    const neu = inst(new T.IcosahedronGeometry(.12, 1), new T.MeshBasicMaterial({ color: 0x7cd0ff, toneMapped: false }), NN), tail = inst(new T.ConeGeometry(.055, 1, 6, 1, true).rotateX(Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, -.5), new T.MeshBasicMaterial({ color: 0x5cb8ff, toneMapped: false, transparent: true, opacity: .6, depthWrite: false }), NN);
    const shell = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshBasicMaterial({ color: 0xa9d3dd, transparent: true, opacity: .1, depthWrite: false, side: T.BackSide }));
    const rods = new T.Group(), rg = new T.CylinderGeometry(.22, .22, 1, 20).translate(0, .5, 0), rm = mat(C.rod, { metalness: .6, roughness: .35 }), plate = new T.Mesh(new T.CylinderGeometry(1, 1, .16, 48), mat(0x9fb4bd, { roughness: .5, transparent: true, opacity: .3, depthWrite: false }));
    for (let i = 0; i < 9; i++) rods.add(new T.Mesh(rg, rm)); rods.add(plate); g.add(shell, nuc, fa, fb, tail, neu, pop, rods);
    const axis = [], spin = []; { const r = Physics.seeded(11); for (let i = 0; i < N; i++) { const c = 2 * r() - 1, a = r() * 6.2832, w = Math.sqrt(1 - c * c); axis.push(V(w * Math.cos(a), c, w * Math.sin(a))); spin.push(new T.Quaternion().setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6))); } }
    const KC = [C.u235, C.u238, 0, C.u239], Z = V(0, 0, 1), d0 = V(0, 0, 0);
    const M = {
      root, g, H, box: [1.05, 2.35],
      update() {
        const R = H.R, k = 1 / (R * .82 + .95), t = H.time; g.scale.setScalar(k); g.position.y = (R + .35) * k; M.box[0] = (R + .5) * k; M.box[1] = (2 * R + 1.3) * k; shell.scale.setScalar(R + .35);
        for (let i = 0; i < N; i++) {
          const on = i < H.n, kd = H.kind[i], age = t - H.since[i]; let A = HIDE, B = HIDE, U = HIDE, W = HIDE;
          if (on) {
            p0.set(...H.pos[i]); const back = H.refill && kd < 2 && age < 5.6 ? Math.min(1, Math.max(0, (age - 5) / .6)) : 1;
            if (kd !== 2) { const s = kd === 3 && age < .3 ? 1 + .4 * Math.sin(age / .3 * Math.PI) : back; U = m4.compose(p0, spin[i], s0.setScalar(s)); nuc.setMatrixAt(i, U); nuc.setColorAt(i, col.set(KC[kd])); }
            else {
              const d = .2 + .2 * (1 - Math.exp(-age * 5)), hot = Math.exp(-age * 1.6), fade = H.refill ? Math.min(1, Math.max(0, (5 - age) / .8)) : 1; s0.setScalar(Math.max(.001, fade));
              fa.setMatrixAt(i, A = m4.compose(d0.copy(axis[i]).multiplyScalar(-d * .8).add(p0), spin[i], s0)); fb.setMatrixAt(i, B = m4.compose(d0.copy(axis[i]).multiplyScalar(d * 1.15).add(p0), spin[i], s0));
              const dim = .42 + .58 * hot; fa.setColorAt(i, col.set(C.fragA).multiplyScalar(dim)); fb.setColorAt(i, col.set(C.fragB).multiplyScalar(dim));
              if (age < .4) { const u = age / .4; pop.setMatrixAt(i, W = m4.compose(p0, q0, s0.setScalar(.5 * Math.sin(Math.sqrt(u) * Math.PI) + .001))); }
            }
          }
          if (U === HIDE) nuc.setMatrixAt(i, HIDE); if (A === HIDE) fa.setMatrixAt(i, HIDE); if (B === HIDE) fb.setMatrixAt(i, HIDE); if (W === HIDE) pop.setMatrixAt(i, HIDE);
        }
        const n = Math.min(NN, H.neutrons.length); neu.count = tail.count = n;
        for (let i = 0; i < n; i++) { const q = H.neutrons[i], r = Math.hypot(q.x, q.y, q.z), f = q.out ? Math.max(.05, 1 - (r - R - .4) / 2) : 1; p0.set(q.x, q.y, q.z); neu.setMatrixAt(i, m4.compose(p0, q0, s0.setScalar(f))); qi.setFromUnitVectors(Z, d0.set(q.dx, q.dy, q.dz)); tail.setMatrixAt(i, m4.compose(p0, qi, s0.set(f, f, Math.min(.9, q.run + .01) * f))); }
        for (const o of [nuc, fa, fb, pop, neu, tail]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
        rods.visible = H.refill || H.rod > 0; if (rods.visible) { const top = R + .75, tip = H.tip; for (let i = 0; i < 9; i++) { const o = rods.children[i]; o.position.set(H.rods[i][0], tip, H.rods[i][1]); o.scale.y = Math.max(.01, top - tip); } plate.position.y = top; plate.scale.set(R * .95, 1, R * .95); }
      },
      labels() { return []; }
    }; return M;
  }
  window.Models = { single, many, C, NU };
})();
