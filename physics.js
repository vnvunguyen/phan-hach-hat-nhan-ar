/* Vật lí của hai mô phỏng, không phụ thuộc trình duyệt (kiểm tra bằng: node kiem-tra.js). */
(function () {
  // Bộ sinh số ngẫu nhiên có hạt giống, để cách xếp hạt nhân không đổi giữa các lần chạy
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Một hạt nhân ----------
  // Khối lượng nguyên tử (u), bảng AME2020
  const U = 931.494, MN = 1.008664916, MU = 235.043928117;
  const nuc = (sym, name, Z, A, m) => ({ sym, name, Z, A, m });
  const CHANNELS = [
    { a: nuc('Ba', 'Barium', 56, 141, 140.914403653), b: nuc('Kr', 'Krypton', 36, 92, 91.926173092), n: 3 },
    { a: nuc('Ba', 'Barium', 56, 144, 143.922954821), b: nuc('Kr', 'Krypton', 36, 89, 88.917835449), n: 3 },
    { a: nuc('Xe', 'Xenon', 54, 140, 139.921645814), b: nuc('Sr', 'Strontium', 38, 94, 93.915355641), n: 2 },
    { a: nuc('Cs', 'Caesium', 55, 140, 139.917283707), b: nuc('Rb', 'Rubidium', 37, 93, 92.922039334), n: 3 }
  ];
  for (const c of CHANNELS) { c.before = MU + MN; c.after = c.a.m + c.b.m + c.n * MN; c.dm = c.before - c.after; c.E = c.dm * U; }

  // Xếp n quả cầu bán kính 1 thành một khối gần cầu
  function pack(n, rnd) {
    const P = [], R = Math.cbrt(n / .6);
    for (let i = 0; i < n; i++) { const u = 2 * rnd() - 1, a = rnd() * 6.2832, r = R * Math.cbrt(rnd()), q = Math.sqrt(1 - u * u); P.push([r * q * Math.cos(a), r * u, r * q * Math.sin(a)]); }
    for (let k = 0; k < 160; k++) {
      for (const p of P) { p[0] *= .985; p[1] *= .985; p[2] *= .985; }
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
        const a = P[i], b = P[j], x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], d2 = x * x + y * y + z * z; if (d2 > 3.6 || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), f = (1.9 - d) / d * .5; a[0] += x * f; a[1] += y * f; a[2] += z * f; b[0] -= x * f; b[1] -= y * f; b[2] -= z * f;
      }
    }
    const c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / n); return P.map(p => p.map((v, k) => v - c[k]));
  }

  // Mốc thời gian của mô phỏng (giây trên màn hình)
  const T = { hit: 2.2, split: 6.4, neck: 4.6, end: 12.4 }, RU = .42, KD = .0202;
  const phaseAt = t => t < T.hit ? 0 : t < T.neck ? 1 : t < T.split ? 2 : t < T.split + 1.1 ? 3 : 4;
  const NDIR = [[.2, .82, .53], [-.5, .28, .82], [.46, -.42, .78]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l); });

  /* Vị trí của đúng 236 nucleon theo thời gian. Mỗi nucleon giữ nguyên loại (proton hay neutron) từ đầu đến cuối. */
  function fission(ch) {
    const rnd = seeded(7), N = 236, base = pack(N, rnd), rad = Math.max(...base.map(p => Math.hypot(...p))) + .6, s = RU / rad;
    const A = ch.a.A, B = ch.b.A, F = N - 1 - (A + B) + 1, M = A + B;
    const order = base.map((_, i) => i).sort((i, j) => base[i][0] - base[j][0]);
    const group = new Int8Array(N); order.forEach((i, k) => { group[i] = k < A ? 0 : k < A + F ? 2 : 1; });   // 0: mảnh nặng, 1: mảnh nhẹ, 2: neutron tự do
    // Neutron bay tới sẽ gắn vào điểm ngoài cùng bên trái, gần trục
    const inc = order.slice(0, 60).sort((i, j) => (base[i][0] + .8 * Math.hypot(base[i][1], base[i][2])) - (base[j][0] + .8 * Math.hypot(base[j][1], base[j][2])))[0];
    const proton = new Uint8Array(N);
    for (const [g, Z] of [[0, ch.a.Z], [1, ch.b.Z]]) shuffle(order.filter(i => group[i] === g && i !== inc), rnd).slice(0, Z).forEach(i => { proton[i] = 1; });
    // Chỗ của từng nucleon trong mảnh vỡ
    const spot = new Array(N);
    [A, B].forEach((n, g) => {
      const mine = order.filter(i => group[i] === g), c = [0, 1, 2].map(k => mine.reduce((q, i) => q + base[i][k], 0) / n), left = new Set(mine);
      for (const p of pack(n, rnd).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))) {
        let best, bd = 1e9; for (const i of left) { const q = base[i], d = (q[0] - c[0] - p[0]) ** 2 + (q[1] - c[1] - p[1]) ** 2 + (q[2] - c[2] - p[2]) ** 2; if (d < bd) { bd = d; best = i; } }
        left.delete(best); spot[best] = p;
      }
    });
    const free = order.filter(i => group[i] === 2), rA = RU * Math.cbrt(A / N), rB = RU * Math.cbrt(B / N), d0 = rA + rB;
    // Lực đẩy tĩnh điện: d'' = K/d². Tính sẵn bảng để tua tới, tua lui được
    const h = .01, tab = [[d0, 0]]; for (let i = 0; i < 900; i++) { const [d, v] = tab[i], v2 = v + KD / (d * d) * h; tab.push([d + v2 * h, v2]); }
    const sep = tau => { const x = clamp(tau / h, 0, 899), i = Math.floor(x), f = x - i; return [0, 1].map(k => tab[i][k] * (1 - f) + tab[i + 1][k] * f); };

    function state(t) {
      const tau = t - T.split, [d, v] = tau > 0 ? sep(tau) : [d0, 0];
      return { t, phase: phaseAt(t), tau, d, d0, xa: -d * B / M, xb: d * A / M, va: v * B / M, vb: v * A / M, force: tau > 0 ? (d0 / d) ** 2 : 0, rA, rB };
    }
    function place(t, out) {
      const S = state(t), uu = clamp((t - T.hit) / (T.neck - T.hit), 0, 1), un = clamp((t - T.neck) / (T.split - T.neck), 0, 1);
      const hot = t < T.hit ? 0 : smooth((t - T.hit) * 3) * (S.tau > 0 ? Math.exp(-S.tau * .5) : 1), jit = hot * .1 * s;
      const e = t < T.neck ? .2 * Math.pow(uu, .6) * Math.sin(uu * 6.2832 * 3) : .55 * smooth(un), sx = 1 + e, sy = 1 / Math.sqrt(sx), m = smooth(un * 1.05 - .05);
      const wob = S.tau > 0 ? .3 * Math.exp(-S.tau * 1.1) * Math.cos(S.tau * 7) : .3, fx = 1 + wob * .6, fy = 1 / Math.sqrt(fx), xn = S.xa + rA;
      for (let i = 0; i < N; i++) {
        const p = base[i], g = group[i], k = i * 3; let x = p[0] * s * sx, y = p[1] * s * sy, z = p[2] * s * sy;
        if (t < T.hit && i === inc) { const u = 1 - t / T.hit; x -= 1.05 * u; }
        else if (g < 2) { if (m > 0) { const q = spot[i], X = (g ? S.xb : S.xa); x += (X + q[0] * s * fx - x) * m; y += (q[1] * s * fy - y) * m; z += (q[2] * s * fy - z) * m; } }
        else {
          const j = free.indexOf(i), D = NDIR[j], r = .03 + Math.max(0, S.tau) * .235;
          if (m > 0) { const nx = -d0 * B / M + rA + D[0] * r, ny = D[1] * r, nz = D[2] * r; x += (nx - x) * m; y += (ny - y) * m; z += (nz - z) * m; }
        }
        if (jit && !(g === 2 && S.tau > 0)) { x += Math.sin(t * 31 + i * 7.1) * jit; y += Math.sin(t * 37 + i * 3.7) * jit; z += Math.sin(t * 29 + i * 5.3) * jit; }
        out[k] = x; out[k + 1] = y; out[k + 2] = z;
      }
      S.hot = hot; S.xn = xn; return S;
    }
    return { N, proton, group, inc, free, r: s * .98, place, state, ch };
  }

  // ---------- Dây chuyền ----------
  /* Neutron bay thẳng, va vào hạt nhân nào thì bị hạt nhân đó bắt. Đơn vị dài: khoảng cách trung bình giữa hai hạt nhân.
     Hệ số nhân k không đặt trước mà đo được: số neutron sinh ra chia cho số neutron mất đi. */
  const HIT = .5, ROD = .65, SPEED = 2, GONE = 2, REFILL = 5, MAXN = 900, TARGET = 28;
  const U235 = 0, U238 = 1, SPLIT = 2, U239 = 3;
  const radius = n => Math.cbrt(3 * n / (4 * Math.PI));
  function chain(rnd = Math.random) {
    const H = {
      n: 200, enrich: 1, rod: 0, auto: false, refill: false, pos: [], kind: [], since: [], R: 1, rods: [], neutrons: [],
      state: 'idle', time: 0, fissions: 0, captured: 0, leaked: 0, rodded: 0, hist: [], log: [], P: 0, L: 0, events: 0, inside: 0, fresh: 0,
      get k() { return H.L > .5 ? H.P / H.L : 0; },
      get left() { let c = 0; for (const q of H.kind) if (q === U235) c++; return c; },
      get tip() { return H.R + .25 - H.rod * (2 * H.R + .25); },                          // độ cao đầu dưới của thanh điều khiển
      build() {
        const r = seeded(H.n * 31 + 5), R = H.R = radius(H.n), q = R * .56; H.rods = [-q, 0, q].flatMap(x => [-q, 0, q].map(z => [x, z]));
        const P = H.pos = []; while (P.length < H.n) { const p = [0, 0, 0].map(() => (2 * r() - 1) * R); if (Math.hypot(...p) < R) P.push(p); }
        for (let it = 0; it < 90; it++) {
          for (let i = 0; i < H.n; i++) for (let j = 0; j < i; j++) {
            const a = P[i], b = P[j], x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], d2 = x * x + y * y + z * z; if (d2 > 1.05 || d2 < 1e-9) continue;
            const d = Math.sqrt(d2), f = (1.025 - d) / d * .4; a[0] += x * f; a[1] += y * f; a[2] += z * f; b[0] -= x * f; b[1] -= y * f; b[2] -= z * f;
          }
          for (const p of P) {
            const l = Math.hypot(...p); if (l > R) for (let k = 0; k < 3; k++) p[k] *= R / l;
            for (const [cx, cz] of H.rods) { const x = p[0] - cx, z = p[2] - cz, d = Math.hypot(x, z) || 1e-6, w = Math.min(.55, R * .24); if (d < w) { p[0] = cx + x / d * w; p[2] = cz + z / d * w; } }
          }
        }
        H.order = shuffle(P.map((_, i) => i), r); H.reset();
      },
      reset() {
        const n5 = Math.round(H.n * H.enrich); H.kind = new Array(H.n).fill(U238); H.order.slice(0, n5).forEach(i => { H.kind[i] = U235; });
        H.home = H.kind.slice(); H.since = new Array(H.n).fill(-1e9); H.neutrons = []; H.state = 'idle'; H.time = H.fissions = H.captured = H.leaked = H.rodded = H.P = H.L = H.inside = 0; H.hist = []; H.log = []; H.events++; H.logT = 0;
      },
      // Bắn một neutron từ ngoài vào, nhắm một hạt U-235 ở mặt bên trái
      fire() {
        const c = []; for (let i = 0; i < H.n; i++) if (H.kind[i] === U235) c.push(i);
        c.sort((i, j) => H.pos[i][0] - H.pos[j][0]); const x0 = -H.R - 2; let t = c[0];
        for (const i of c.slice(0, 40)) { const p = H.pos[i]; if (Math.hypot(p[1], p[2]) < H.R * .6 && !H.pos.some((q, j) => j !== i && H.kind[j] < 2 && q[0] < p[0] && Math.hypot(q[1] - p[1], q[2] - p[2]) < HIT)) { t = i; break; } }
        const p = t === undefined ? [0, 0, 0] : H.pos[t]; H.neutrons.push({ x: x0, y: p[1], z: p[2], dx: 1, dy: 0, dz: 0, g: 0, run: 0, from: -1, out: false, entered: false }); H.state = 'run';
      },
      step(dt) {
        if (H.state !== 'run') return; H.time += dt; const dec = Math.exp(-dt / 2.5); H.P *= dec; H.L *= dec; H.fresh *= dec;
        if (H.refill) for (let i = 0; i < H.n; i++) if (H.kind[i] > 1 && H.time - H.since[i] > REFILL) H.kind[i] = H.home[i];
        const L = SPEED * dt, tip = H.tip, keep = [], born = []; let inside = 0;
        for (const q of H.neutrons) {
          // Vật chắn đầu tiên trên đoạn đường của khung hình này
          let best = L, what = -1;
          if (!q.out) {
            for (let i = 0; i < H.n; i++) {
              if (H.kind[i] > 1 || i === q.from) continue; const p = H.pos[i], x = p[0] - q.x, y = p[1] - q.y, z = p[2] - q.z, a = x * q.dx + y * q.dy + z * q.dz; if (a < -HIT || a > L + HIT) continue;
              const c = x * x + y * y + z * z - a * a; if (c > HIT * HIT) continue; const s = Math.max(0, a - Math.sqrt(HIT * HIT - c)); if (a > 0 && s < best) { best = s; what = i; }
            }
            if (H.rod > 0) for (const [cx, cz] of H.rods) {
              const x = q.x + q.dx * L / 2, z = q.z + q.dz * L / 2, y = q.y + q.dy * L / 2; if (y > tip && y < H.R + .5 && Math.hypot(x - cx, z - cz) < ROD && best > L / 2) { best = L / 2; what = -2; }
            }
          }
          q.x += q.dx * best; q.y += q.dy * best; q.z += q.dz * best; q.run += best;
          if (what === -2) { H.rodded++; H.L++; continue; }
          if (what >= 0) {
            H.L++; H.since[what] = H.time;
            if (H.kind[what] === U238) { H.kind[what] = U239; H.captured++; continue; }
            H.kind[what] = SPLIT; H.fissions++; H.fresh++; H.hist[q.g] = (H.hist[q.g] || 0) + 1; for (let g = 0; g < q.g; g++) H.hist[g] = H.hist[g] || 0;
            const nu = rnd() < .43 ? 3 : 2, p = H.pos[what]; H.P += nu;
            for (let j = 0; j < nu; j++) { const c = 2 * rnd() - 1, a = rnd() * 6.2832, w = Math.sqrt(1 - c * c); born.push({ x: p[0], y: p[1], z: p[2], dx: w * Math.cos(a), dy: c, dz: w * Math.sin(a), g: q.g + 1, run: 0, from: what, out: false, entered: true }); }
            continue;
          }
          const r = Math.hypot(q.x, q.y, q.z); if (r < H.R) q.entered = true;
          if (!q.out && q.entered && r > H.R + .4) { q.out = true; H.leaked++; H.L++; }
          if (r > H.R + GONE + .5) continue; if (!q.out) inside++; keep.push(q);
        }
        H.neutrons = keep.concat(born).slice(0, MAXN); H.inside = inside + born.length;
        if (H.auto) {                                                                      // máy điều khiển: nhiều neutron quá thì cắm thanh sâu thêm
          const err = Math.log(Math.max(H.inside, 1) / TARGET), rate = H.k ? H.k - 1 : 0; H.rod = clamp(H.rod + clamp(err * .22 + rate * .55, -.35, .6) * dt, 0, 1);
          if (H.inside < 3 && rnd() < dt * 1.5) H.fire();                                  // nguồn neutron mồi
        }
        if (H.time - H.logT > .2) { H.logT = H.time; H.log.push(H.inside); if (H.log.length > 200) H.log.shift(); }
        if (!H.neutrons.length && !H.auto) H.state = 'done';
      }
    };
    H.build(); return H;
  }
  const api = { CHANNELS, fission, T, phaseAt, chain, radius, seeded, pack, U235, U238, SPLIT, U239, HIT, TARGET, U, MN, MU };
  if (typeof window !== 'undefined') window.Physics = api; else module.exports = api;
})();
