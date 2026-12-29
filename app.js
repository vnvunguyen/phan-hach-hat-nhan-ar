(function () {
  const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], V3 = THREE.Vector3, NU = Models.NU, T = Physics.T, body = document.body.classList;
  const nf = (x, d = 0) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, press = (b, on) => b.setAttribute('aria-pressed', !!on);
  const S = { m: 'one', mode: '3d', run: false, t: 0, ch: 0, slow: false, names: true, preset: 'big' };

  // ---------- Cảnh ----------
  const view = $('view'), gl = $('gl'), renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0); renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .02, 100);
  {
    const env = new THREE.Scene(), b = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m); };
    b(0, 0, 0, 30, 30, 30, 0x9fb0b5, .55); b(0, 13, 0, 14, .5, 10, 0xffffff, 6); b(-13, 3, 6, .5, 10, 8, 0xeaf6ff, 3); b(12, 2, 9, .5, 8, 5, 0xfff0dc, 3); b(0, -13, 0, 26, .5, 26, 0x55605f, .5);
    const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(env, .03).texture; g.dispose();
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(3, 6, 5); scene.add(sun);
  const root = new THREE.Group(), one = Models.single(), many = Models.many(), H = many.H; root.add(one.root, many.root); scene.add(root);
  const VIEW = { one: { yaw: .28, pitch: .2 }, many: { yaw: .5, pitch: .22 } }, cam = { yaw: 0, pitch: 0, zoom: 1 }, place = { base: 0, yaw: 0, size: 1 }, UP = new V3(0, 1, 0);
  const model = () => S.m === 'one' ? one : many; let xr = null, xrPlaced = false;

  // ---------- Tab 1: một hạt nhân ----------
  const STEPS = [
    ['Neutron chậm bay tới hạt nhân uranium-235.', 0],
    ['Hạt nhân bắt neutron, thành uranium-236 ở trạng thái kích thích và dao động mạnh.', T.hit + .3],
    ['Hạt nhân kéo dài và thắt lại ở giữa. Lực đẩy tĩnh điện thắng lực hạt nhân.', T.neck + .9],
    ['Hạt nhân vỡ thành hai mảnh, phóng ra neutron mới và năng lượng.', T.split + .25],
    ['Hai mảnh đẩy nhau bay ra xa, kèm neutron nhanh và tia gamma.', T.split + 1.6]];
  $('steps').replaceChildren(...STEPS.map(([s, t]) => el('li', {}, el('button', { textContent: s, onclick() { S.t = t; S.run = false; sync(); } }))));
  const sup = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  $('chs').replaceChildren(...Physics.CHANNELS.map((c, i) => el('button', { innerHTML: `${NU(c.a.sym, c.a.Z, c.a.A)} + ${NU(c.b.sym, c.b.Z, c.b.A)} + ${c.n}n`, onclick() { setChannel(i); } })));
  function setChannel(i) {
    S.ch = i; one.setChannel(i); const c = Physics.CHANNELS[i], n = NU('n', 0, 1); all('#chs button').forEach((b, k) => press(b, k === i));
    $('eq').innerHTML = `<span>${n}</span><span>+</span><span>${NU('U', 92, 235)}</span><span>→</span><span>${NU('U', 92, 236, '*')}</span><span>→</span><span>${NU(c.a.sym, c.a.Z, c.a.A)}</span><span>+</span><span>${NU(c.b.sym, c.b.Z, c.b.A)}</span><span>+</span><span class="cnt">${c.n}${n}</span><span>+</span><span>${nf(c.E)} MeV</span>`;
    const row = (a, b, d, k = '') => `<tr${k}><td>${a}</td><td>${b}</td><td>${d}</td></tr>`;
    $('cons').innerHTML = `<thead><tr><th>Hạt</th><th>Số khối A</th><th>Điện tích Z</th></tr></thead><tbody>${row('Neutron + uranium-235', '1 + 235', '0 + 92')}${row('Trước phản ứng', 236, 92, ' class="sum"')}${row(`${c.a.name}-${c.a.A}`, c.a.A, c.a.Z)}${row(`${c.b.name}-${c.b.A}`, c.b.A, c.b.Z)}${row(c.n + ' neutron', `${c.n} × 1`, 0)}${row('Sau phản ứng', c.a.A + c.b.A + c.n, c.a.Z + c.b.Z, ' class="sum"')}</tbody>`;
    rows($('mass'), [['Khối lượng trước', nf(c.before, 4) + ' u'], ['Khối lượng sau', nf(c.after, 4) + ' u'], ['Độ hụt khối Δm', nf(c.dm, 4) + ' u'], ['E = Δm · 931,5 MeV/u', nf(c.E) + ' MeV'], ['Đổi ra joule', `${nf(c.E * 1.602177e-13 * 1e11, 2)}·10${'⁻' + sup(11)} J`]]);
    capSeen = -1;
  }
  const rows = (e, r) => e.replaceChildren(...r.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
  $('share').innerHTML = [['Động năng hai mảnh vỡ', 169], ['Neutron mới', 5], ['Tia gamma phát ngay', 7], ['Phóng xạ β, γ của mảnh vỡ', 13], ['Phản neutrino (bay mất)', 9]].map(([a, v]) => `<div><span>${a}</span><b>${v} MeV</b><i style="width:${v / 1.69}%"></i></div>`).join('');
  let capSeen = -1; const ON = [[0, 1, 2], [4], [4], [6, 7, 8, 9, 10], [6, 7, 8, 9, 10, 11, 12]];
  function caption() {
    const p = Physics.phaseAt(S.t); $('time').value = S.t / T.end; if (p === capSeen) return; capSeen = p;
    $('cap').textContent = STEPS[p][0]; all('#steps button').forEach((b, i) => press(b, i === p)); [...$('eq').children].forEach((e, i) => e.classList.toggle('on', ON[p].includes(i)));
  }

  // ---------- Tab 2: dây chuyền ----------
  const PRE = {
    small: { n: 20, e: 1, rod: 0, refill: false, auto: false, t: 'Khối nhỏ: phản ứng tự tắt', d: 'Khối chỉ có 20 hạt nhân nên hầu hết neutron thoát ra ngoài trước khi gặp hạt nhân khác. Bắn vài lần để so sánh, vì đường bay của neutron là ngẫu nhiên.' },
    big: { n: 300, e: 1, rod: 0, refill: false, auto: false, t: 'Khối lớn: phản ứng bùng nổ', d: 'Khối 300 hạt nhân đủ lớn để giữ neutron lại. Mỗi phân hạch gây ra hơn một phân hạch mới, số phân hạch tăng nhanh cho tới khi nhiên liệu cạn. Bom nguyên tử dựa trên quá trình này. Đôi khi neutron đầu tiên thoát mất, hãy bắn lại.' },
    reactor: { n: 300, e: 1, rod: .6, refill: true, auto: true, t: 'Lò phản ứng: giữ k quanh 1', d: 'Thanh điều khiển hấp thụ neutron thừa, tự hạ xuống khi neutron nhiều lên và rút ra khi neutron ít đi. Kéo thanh trượt để tự điều khiển.' },
    own: { t: 'Thí nghiệm của em', d: 'Đổi số hạt nhân, tỉ lệ uranium-235 và độ sâu thanh điều khiển, rồi bắn neutron để xem phản ứng tắt hay bùng lên.' }
  };
  function info() { const p = PRE[S.preset]; $('mT').textContent = p.t; $('mD').textContent = p.d; all('#presets button').forEach(b => press(b, b.dataset.p === S.preset)); }
  function preset(k) { const p = PRE[k]; S.preset = k; Object.assign(H, { n: p.n, enrich: p.e, rod: p.rod, refill: p.refill, auto: p.auto }); H.build(); S.run = false; info(); ctl(); sync(); numbers(true); }
  function ctl() { $('n').value = H.n; $('nV').textContent = H.n; $('en').value = H.enrich; $('enV').textContent = nf(H.enrich * 100) + '%'; $('refill').checked = H.refill; $('auto').checked = H.auto; rodV(); }
  function rodV() { $('rod').value = H.rod; $('rodV').textContent = nf(H.rod * 100) + '%'; }
  const own = () => { S.preset = 'own'; info(); };
  $('n').oninput = e => { H.n = +e.target.value; H.build(); S.run = false; own(); ctl(); sync(); numbers(true); };
  $('en').oninput = e => { H.enrich = +e.target.value; H.reset(); S.run = false; own(); ctl(); sync(); numbers(true); };
  $('rod').oninput = e => { H.rod = +e.target.value; if (H.auto) { H.auto = false; $('auto').checked = false; } if (S.preset !== 'reactor') own(); rodV(); };
  $('refill').onchange = e => { H.refill = e.target.checked; own(); }; $('auto').onchange = e => { H.auto = e.target.checked; if (S.preset !== 'reactor') own(); if (H.auto && H.state === 'done') H.state = 'run'; };
  all('#presets button').forEach(b => { b.onclick = () => preset(b.dataset.p); });
  let nT = 0; const live = {};
  function numbers(now) {
    const k = H.k, warm = H.fissions > 3 && H.state === 'run', kt = warm ? nf(k, 2) : '–', word = !warm ? '' : k < .93 ? ' (giảm)' : k > 1.07 ? ' (tăng)' : ' (ổn định)';
    const st = H.state === 'idle' ? 'Bấm Bắn neutron để bắt đầu' : H.state === 'done' ? (H.left < H.n * H.enrich * .6 ? `Nhiên liệu cạn sau ${nf(H.fissions)} phân hạch` : `Phản ứng tắt sau ${nf(H.fissions)} phân hạch`) : '';
    const key = st || `<span>Phân hạch <b>${nf(H.fissions)}</b></span><span>Neutron <b>${nf(H.inside)}</b></span><span>k <b>${kt}</b>${word}</span>`; if (live.t !== key) $('live').innerHTML = live.t = key;
    if (H.auto) rodV();
    rows($('nums'), [['Số phân hạch', nf(H.fissions)], ['Năng lượng đã tỏa', nf(H.fissions * 200) + ' MeV'], ['Hệ số nhân neutron k', kt + word], ['Neutron đang bay trong khối', nf(H.inside)], ['Neutron thoát ra ngoài', nf(H.leaked)], ['Thanh điều khiển hấp thụ', nf(H.rodded)], ['Uranium-238 hấp thụ', nf(H.captured)], ['Uranium-235 còn lại', H.refill ? 'được bổ sung' : nf(H.left)]]); plot();
  }
  function plot() {
    const c = $('plot'), W = c.clientWidth, h = c.clientHeight; if (!W || !h) return; const r = Math.min(devicePixelRatio, 2), cw = Math.round(W * r), ch = Math.round(h * r); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const x = c.getContext('2d'), L = 34, B = h - 38, Y = 34; x.textAlign = 'left'; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, h); x.font = '13px "Be Vietnam Pro","Segoe UI",sans-serif'; x.lineWidth = 1; x.strokeStyle = '#ccd8da'; x.fillStyle = '#4d6167';
    const base = () => { x.beginPath(); x.moveTo(L, B + .5); x.lineTo(W, B + .5); x.stroke(); };
    if (H.refill) {
      const max = Math.max(60, ...H.log), y = v => B - (B - Y) * v / max; x.fillText('Số neutron trong khối', 0, 12); x.textAlign = 'center'; x.fillText('40 giây gần nhất', L + (W - L) / 2, h - 10); x.textAlign = 'right'; x.fillText(0, L - 6, B + 4); x.fillText(max, L - 6, Y + 4); base();
      if (H.auto) { x.setLineDash([5, 4]); x.strokeStyle = '#0f5c6b'; x.beginPath(); x.moveTo(L, y(Physics.TARGET)); x.lineTo(W, y(Physics.TARGET)); x.stroke(); x.setLineDash([]); x.fillStyle = '#0f5c6b'; x.fillText('mức cần giữ', W, 12); }
      x.strokeStyle = '#b4531a'; x.lineWidth = 2.2; x.beginPath(); H.log.forEach((v, i) => x.lineTo(L + i * (W - L) / 199, y(v))); x.stroke();
    } else {
      const n = Math.max(10, H.hist.length), max = Math.max(8, ...H.hist), bw = (W - L) / n; x.fillText('Số phân hạch', 0, 12); x.textAlign = 'center'; x.fillText('Thế hệ neutron', L + (W - L) / 2, h - 4); base();
      H.hist.forEach((v, i) => { const X = L + i * bw, y = B - (B - Y) * v / max; x.fillStyle = i === H.hist.length - 1 && H.state === 'run' ? '#b4531a' : '#0f5c6b'; x.fillRect(X + 1.5, y, bw - 3, B - y); if (n < 15 || i % Math.ceil(n / 10) === 0) { x.fillStyle = '#4d6167'; x.fillText(i + 1, X + bw / 2, B + 15); } if (n < 15) { x.fillStyle = '#14262b'; x.fillText(v, X + bw / 2, y - 4); } });
    }
  }
  const hex = c => '#' + c.toString(16).padStart(6, '0'), C = Models.C;
  $('legend').replaceChildren(...[[C.u235, 'Uranium-235, vỡ khi bắt neutron'], [C.u238, 'Uranium-238, bắt neutron mà không vỡ'], [C.u239, 'Uranium-239, là uranium-238 đã bắt neutron'], [C.fragA, 'Mảnh vỡ nặng'], [C.fragB, 'Mảnh vỡ nhẹ'], [0x7cc4ff, 'Neutron'], [C.rod, 'Thanh điều khiển']].map(([c, t]) => { const i = el('i'); i.style.background = hex(c); return el('li', {}, i, t); }));

  // ---------- Nút bấm ----------

  function sync() {
    $('play').textContent = S.run ? 'Tạm dừng' : 'Chạy tiếp'; $('play').disabled = false; $('play').hidden = !S.run && (S.m === 'one' ? S.t <= 0 || S.t >= T.end : H.state !== 'run');
    $('fire').textContent = (S.m === 'one' ? S.run || S.t > 0 : H.state !== 'idle') ? 'Bắn lại' : 'Bắn neutron'; if (S.m === 'one') caption();
  }
  function setModel(m) {
    S.m = m; S.run = false; body.toggle('m-one', m === 'one'); body.toggle('m-many', m === 'many'); all('nav button').forEach(b => press(b, b.dataset.m === m)); one.root.visible = m === 'one'; many.root.visible = m === 'many'; $('panel').scrollTop = 0; home(); sync(); if (m === 'many') numbers(true);
    try { history.replaceState(null, '', m === 'one' ? location.pathname : '#day-chuyen'); } catch (e) { /* mở trực tiếp từ tệp */ }
  }
  function home() { Object.assign(cam, VIEW[S.m], { zoom: 1 }); place.yaw = 0; place.size = 1; if (S.mode === 'xr') { xrPlaced = false; root.visible = false; } }
  all('nav button').forEach(b => { b.onclick = () => { const xy = xrPlaced; setModel(b.dataset.m); if (S.mode === 'xr' && xy) { xrPlaced = true; root.visible = true; } }; });
  $('fire').onclick = () => { if (S.m === 'one') S.t = 0; else { const rod = H.rod; H.reset(); H.rod = S.preset === 'reactor' && H.auto ? PRE.reactor.rod : rod; H.fire(); } S.run = true; sync(); };
  $('play').onclick = () => { S.run = !S.run; sync(); }; $('slow').onclick = () => { S.slow = !S.slow; press($('slow'), S.slow); }; $('names').onclick = () => { S.names = !S.names; press($('names'), S.names); };
  $('home').onclick = home; $('time').oninput = e => { S.t = e.target.value * T.end; S.run = false; sync(); };
  $('panelBtn').onclick = () => { const o = body.toggle('open'); $('panelBtn').setAttribute('aria-expanded', o); };
  let hintT; function hint(t, ms) { clearTimeout(hintT); if ($('hint').textContent !== t) $('hint').textContent = t; $('hint').hidden = !t; if (ms) hintT = setTimeout(() => hint(''), ms); }

  // ---------- Chạm, kéo, chụm ----------
  const pts = new Map(); let moved = 0, pinch = 0; const anchored = () => S.mode === 'xr' || S.mode === 'card' && performance.now() - ARKit.cam.seen < 1200;
  const turn = (dx, dy) => { if (anchored()) place.yaw += dx; else { cam.yaw -= dx; cam.pitch = clamp(cam.pitch + dy, -.5, 1.5); } }, zoomBy = k => { if (anchored()) place.size = clamp(place.size * k, .3, 3); else cam.zoom = clamp(cam.zoom / k, .25, 2.2); };
  view.addEventListener('pointerdown', e => { if (e.target !== gl && e.target !== view) return; try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* con trỏ đã nhả */ } if (!pts.size) moved = 0; else moved = 99; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  view.addEventListener('pointermove', e => {
    const a = pts.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) turn(dx * .008, dy * .006); else { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoomBy(d / pinch); pinch = d; }
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (t === 'pointerup' && !pts.size && moved < 9 && S.mode === 'xr' && !xrPlaced) putDown(); });
  view.addEventListener('wheel', e => { if (e.target !== gl) return; e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  addEventListener('keydown', e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k && !e.target.matches('input')) turn(...k); });

  // ---------- AR ----------
  function setMode(m) {
    S.mode = m; body.toggle('ar', m !== '3d'); body.toggle('cam', m === 'card'); body.toggle('xr', m === 'xr'); body.remove('open'); $('panelBtn').setAttribute('aria-expanded', false); $('arBtn').textContent = m === '3d' ? 'Xem AR' : 'Thoát AR'; $('panelBtn').hidden = m === '3d'; place.yaw = 0; place.size = 1; cam.zoom = 1;
    if (m === '3d') { ARKit.stopCam(); root.visible = true; hint(''); } resize();
  }
  function fail(t) { $('arErr').textContent = t; if (!$('arDlg').open) $('arDlg').showModal(); }
  $('arBtn').onclick = () => { if (S.mode === 'xr') return xr && xr.end(); if (S.mode === 'card') return setMode('3d'); $('arErr').textContent = ''; $('arDlg').showModal(); }; $('arClose').onclick = () => $('arDlg').close();
  $('goCam').onclick = async () => {
    $('goCam').disabled = true; try { await ARKit.startCam($('cam')); $('arDlg').close(); setMode('card'); hint('Hướng camera vào thẻ AR. Chưa có thẻ thì kéo để xoay mô hình.', 5000); } catch (e) { ARKit.stopCam(); fail(e.message); } $('goCam').disabled = false;
  };
  $('goXR').onclick = async () => {
    $('goXR').disabled = true; $('arDlg').close(); xrPlaced = false;
    try { xr = await ARKit.startXR(renderer, scene, () => { xr = null; setMode('3d'); }); setMode('xr'); root.visible = false; xr.ses.addEventListener('select', () => { if (xr && !xr.overlay && !xrPlaced) putDown(); }); }
    catch (e) { xr = null; setMode('3d'); fail('Không mở được AR đặt bàn trên thiết bị này. Hãy dùng camera và thẻ AR.'); } $('goXR').disabled = false;
  };
  function putDown() {
    const p = xr && xr.spot(); if (!p) return; const c = new V3().setFromMatrixPosition(viewCam().matrixWorld); root.position.copy(p); place.base = Math.atan2(c.x - p.x, c.z - p.z); place.yaw = 0; xrPlaced = true; root.visible = true; hint('Kéo để xoay, chụm để đổi cỡ. Bấm Bắn neutron để bắt đầu.', 5000);
  }
  ARKit.xrOK().then(ok => { $('xrOpt').hidden = !ok; if (ok) $('goCam').classList.remove('main'); });
  function viewCam() { if (S.mode !== 'xr' || !renderer.xr.isPresenting) return camera; const c = renderer.xr.getCamera(); return c.cameras && c.cameras[0] || c; }

  // ---------- Khung hình ----------
  function resize() { if (renderer.xr.isPresenting) return; const w = view.clientWidth, h = view.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; } }
  new ResizeObserver(resize).observe(view); const aim = new V3();
  function freeCam(fov) {
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1);
    const h = view.clientHeight || 1, a = camera.aspect, k = Math.tan(fov * Math.PI / 360), [bw, bh] = model().box, top = ($('top').offsetHeight + 20) / h, bot = ($('bar').offsetHeight + 20) / h, use = Math.max(.3, 1 - top - bot);
    const d = Math.max(bh / 2 / (k * use), bw / (k * a)) * 1.04 * cam.zoom + bw * .35, cp = Math.cos(cam.pitch); aim.set(0, bh / 2, 0);
    camera.fov = fov; camera.position.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(d).add(aim); camera.lookAt(aim); camera.setViewOffset(1000 * a, 1000, 0, 500 * (bot - top), 1000 * a, 1000); camera.updateProjectionMatrix();
  }
  const lab = new Map(), v = new V3(), vp = new THREE.Matrix4();
  function labels() {
    const L = S.names && S.m === 'one' && root.visible ? one.labels() : [], W = view.clientWidth, h = view.clientHeight, c = viewCam(), seen = new Set(); vp.copy(c.matrixWorld).invert().premultiply(c.projectionMatrix);
    const tight = W < 600; for (const [id, html, p, mid] of L) { if (tight && /^(f[12]|g1|G)$/.test(id)) continue;
      v.copy(p).applyMatrix4(one.g.matrixWorld).applyMatrix4(vp); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue; let e = lab.get(id); if (!e) { e = el('div'); $('labels').append(e); lab.set(id, e); } if (e.src !== html) { e.innerHTML = e.src = html; }
      seen.add(id); e.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,${mid ? '-50%' : '-100%'})`;
    }
    for (const [id, e] of lab) if (!seen.has(id)) { e.remove(); lab.delete(id); }
  }
  let last = 0; const card = { pos: new V3(), quat: new THREE.Quaternion(), ok: false }, qy = new THREE.Quaternion();
  function tick(now, frame) {
    const dt = Math.min(.05, (now - last) / 1000 || 0) * (S.slow ? .25 : 1); last = now;
    if (S.m === 'one') { if (S.run) { S.t = Math.min(T.end, S.t + dt); if (S.t >= T.end) { S.run = false; sync(); } } one.update(S.t); caption(); }
    else { if (S.run) { H.step(dt / 2); H.step(dt / 2); if (H.state !== 'run') { S.run = false; sync(); numbers(); } } many.update(); if (S.run && now - nT > 150) { nT = now; numbers(); } }
    if (S.mode === 'xr') {
      if (xr && frame) { const f = xr.frame(frame, xrPlaced); if (!xrPlaced) hint(f ? 'Chạm vào mặt bàn để đặt mô hình.' : 'Đưa điện thoại quét chậm quanh mặt bàn.'); } root.quaternion.setFromAxisAngle(UP, place.base + place.yaw); root.scale.setScalar(.3 * place.size);
    } else if (S.mode === 'card') {
      const q = ARKit.track(now), f = ARKit.fovY(view.clientWidth, view.clientHeight);
      if (q) { if (!card.ok) { card.pos.copy(q.pos); card.quat.copy(q.quat); card.ok = true; } else { const k = clamp(card.pos.distanceTo(q.pos) * 4 + .25, .25, 1); card.pos.lerp(q.pos, k); card.quat.slerp(q.quat, k); } }
      if (now - ARKit.cam.seen < 1200) { camera.clearViewOffset(); camera.fov = f; camera.position.set(0, 0, 0); camera.quaternion.identity(); camera.updateProjectionMatrix(); root.position.copy(card.pos); root.quaternion.copy(card.quat).multiply(qy.setFromAxisAngle(UP, place.yaw)); root.scale.setScalar((S.m === 'one' ? 1 : .8) * place.size); }
      else { card.ok = false; freeCam(f); }
    } else freeCam(34);
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(); renderer.render(scene, camera); labels();
  }
  setChannel(0); preset('big'); setModel(location.hash === '#day-chuyen' ? 'many' : 'one'); resize(); renderer.setAnimationLoop(tick);
  window.APP = { S, H, cam, place, one, many, root, camera, renderer, setModel, setMode, preset, tick };
})();
