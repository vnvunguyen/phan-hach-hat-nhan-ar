/* Kiểm tra phần vật lí và bộ nhận diện thẻ, không cần trình duyệt: node kiem-tra.js */
const P = require('./physics.js'); let bad = 0; const ok = (c, t) => { console.log((c ? 'ĐẠT  ' : 'HỎNG ') + t); if (!c) bad++; };
for (const c of P.CHANNELS) {
  const F = P.fission(c), n = [0, 1, 2].map(g => F.group.filter(x => x === g).length), z = [0, 1, 2].map(g => F.group.reduce((s, x, i) => s + (x === g ? F.proton[i] : 0), 0)), name = `${c.a.sym}-${c.a.A} + ${c.b.sym}-${c.b.A}`;
  ok(n + '' === [c.a.A, c.b.A, c.n] + '' && z + '' === [c.a.Z, c.b.Z, 0] + '', `${name}: vẽ đúng số proton, neutron của từng mảnh`); ok(c.a.A + c.b.A + c.n === 236 && c.a.Z + c.b.Z === 92, `${name}: bảo toàn số khối và điện tích`); ok(c.E > 165 && c.E < 190, `${name}: tỏa ${c.E.toFixed(1)} MeV`);
  const S = F.state(10); ok(Math.abs(S.va * c.a.A - S.vb * c.b.A) < 1e-9 && S.va > 0, `${name}: động lượng hai mảnh cân bằng`);
  let jump = 0, a = new Float32Array(708), b = new Float32Array(708), nan = false; F.place(0, a); for (let t = 1 / 60; t < 12.4; t += 1 / 60) { F.place(t, b); for (let i = 0; i < 708; i++) { jump = Math.max(jump, Math.abs(a[i] - b[i])); nan = nan || !isFinite(b[i]); } [a, b] = [b, a]; } ok(!nan && jump < .06, `${name}: chuyển động liên tục (bước lớn nhất ${jump.toFixed(3)})`);
}
const H = P.chain(P.seeded(5)), dt = 1 / 45;
function burst(n, e, rod, M) { Object.assign(H, { n, enrich: e, auto: false, refill: false }); H.build(); let burn = 0; for (let i = 0; i < M; i++) { H.reset(); H.rod = rod; H.fire(); let q = 0; while (H.state === 'run' && q++ < 1500) H.step(dt); burn += H.fissions / n / M; } return burn; }
const small = burst(20, 1, 0, 60), big = burst(300, 1, 0, 16), low = burst(300, .2, 0, 16), rod = burst(300, 1, 1, 16);
ok(small < .3, `Khối nhỏ tự tắt: cháy ${(small * 100).toFixed(0)}%`); ok(big > .5, `Khối lớn bùng nổ: cháy ${(big * 100).toFixed(0)}%`); ok(low < .05, `Ít U-235 thì tắt: cháy ${(low * 100).toFixed(1)}%`); ok(rod < big / 2, `Cắm hết thanh điều khiển: cháy ${(rod * 100).toFixed(0)}%`);
Object.assign(H, { n: 300, enrich: 1, refill: true, auto: true }); H.build(); H.rod = .6; H.fire(); let s = 0, c = 0, k = 0, top = 0; for (let i = 0; i < 45 * 80; i++) { H.step(dt); if (i > 45 * 20) { s += H.inside; k += H.k; c++; top = Math.max(top, H.inside); } }
ok(s / c > 12 && s / c < 60 && Math.abs(k / c - 1) < .15 && top < 200, `Lò tự điều khiển: trung bình ${(s / c).toFixed(0)} neutron, k = ${(k / c).toFixed(2)}, cao nhất ${top}`);
const born = H.hist.length > 5; ok(born, `Dây chuyền qua ${H.hist.length} thế hệ`);
process.exit(bad ? 1 : 0);
