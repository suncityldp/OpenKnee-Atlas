const extras = Object.keys(DATA.layers.parts);
const posteriorKeys = ['capsule', 'synovium'];
const meshKeys = [...Object.keys(DATA.mesh.parts), ...extras];
const bones = meshKeys.filter((k) => parts[k].group === 0);
const caps = meshKeys.filter((k) => parts[k].group === 3);
const { tibial, patellar } = DATA.motion.groups;
const bands = ['acl', 'pcl', 'mcl', 'lcl'];
const motionMode = () => section === 'motion',
  moving = motionMode;
const targetKey = () => ({ marrow: 'femur' })[part] || part;
const V = THREE.Vector3,
  rad = Math.PI / 180,
  limit = (x, a, b) => Math.max(a, Math.min(b, x));
const meshes = {},
  points = {},
  originals = {},
  ribbons = {};
let scene, root, camera, renderer, cutter;
let solo = false,
  labels = true,
  display = 'solid',
  transparency = 0.44,
  spread = 0.63;
let az = 28,
  elev = 9,
  scale = 1,
  dxPan = 0,
  dyPan = 0,
  spin = false,
  spinFrame,
  lastSpin;
let sliceAxis = 'x',
  sliceLevel = 0,
  sliceSide = 1;
let hidden = new Set(),
  lastCamera = null;
const dirs = { ...DATA.motion.spread,
  ...Object.fromEntries(extras.map((id) => [id, DATA.layers.parts[id].spread])) };
const orientation = {
  fat: [6, 2, 48],
  capsule: [-18, 14, -28],
  synovium: [17, 12, -26],
  femur: [9, 52, 26],
  tibia: [12, -27, 20],
  fibula: [41, -27, -10],
  lcl: [38, 11, -4],
  mcl: [-39, 12, -4],
  cartPatella: [17, 43, 47],
  patella: [-3, 40, 64],
  cartFemur: [-24, 7, 20],
  acl: [3, 12, 5],
  pcl: [-5, 8, -6],
  ml: [36, 1, 8],
  mm: [-36, 0, 8],
  cartLat: [27, 0, 2],
  cartMed: [-24, 0, 10],
};
const soloPins = {
  fat: [
    ['髌骨下方', 'Below patella', 3, 11, 43],
    ['胫骨侧', 'Tibial side', 2, -18, 33],
  ],
  capsule: [
    ['股骨侧', 'Femoral side', -18, 29, -26],
    ['胫骨侧', 'Tibial side', 19, -6, -20],
  ],
  synovium: [
    ['后囊内层示意', 'Inner lining', 20, 14, -22],
    ['内侧', 'Medial side', -21, 9, -26],
  ],
  acl: [
    ['股骨端', 'Femoral end', 2, 17, -5],
    ['胫骨端', 'Tibial end', 1, 2, 14],
  ],
  pcl: [
    ['股骨端', 'Femoral end', -10, 18, -6],
    ['胫骨端', 'Tibial end', -4, -5, -16],
  ],
  ml: [
    ['前角', 'Anterior horn', 22, 0.2, 14],
    ['体部', 'Body', 38, 1, 1],
    ['后角', 'Posterior horn', 24, -1, -15],
  ],
  mm: [
    ['前角', 'Anterior horn', -21, 2, 21],
    ['体部', 'Body', -39, 1, -1],
    ['后角', 'Posterior horn', -23, -1, -16],
  ],
  mcl: [
    ['近端', 'Proximal', -46, 28, 0],
    ['远端', 'Distal', -34, -27, 3],
  ],
  lcl: [
    ['股骨端', 'Femoral end', 43, 31, -5],
    ['腓骨端', 'Fibular end', 48, -32, -13],
  ],
  femur: [
    ['外侧髁', 'Lateral condyle', 27, 11, 5],
    ['内侧髁', 'Medial condyle', -25, 12, 5],
  ],
  tibia: [
    ['外侧平台', 'Lateral plateau', 24, 0, 1],
    ['内侧平台', 'Medial plateau', -21, 0, 1],
  ],
  fibula: [
    ['腓骨头', 'Fibular head', 42, -24, -12],
    ['腓骨干', 'Shaft', 29, -55, -9],
  ],
  cartPatella: [
    ['外侧关节面', 'Lateral facet', 13, 38, 44],
    ['内侧关节面', 'Medial facet', -13, 36, 44],
    ['中央嵴', 'Median ridge', -1, 33, 38],
  ],
  patella: [
    ['髌底', 'Base', 0, 54, 55],
    ['髌尖', 'Apex', -4, 11, 52],
  ],
  cartFemur: [
    ['外髁面', 'Lateral', 23, 4, 5],
    ['内髁面', 'Medial', -25, 4, 4],
  ],
  cartMed: [
    ['前缘', 'Anterior rim', -20, 0, 18],
    ['后缘', 'Posterior rim', -22, 0, -17],
  ],
  cartLat: [
    ['前缘', 'Anterior rim', 27, 1, 9],
    ['后缘', 'Posterior rim', 22, 1, -21],
  ],
};
function nearest(geo, target) {
  const p = geo.attributes.position,
    a = new V(),
    b = new V(...target);
  let best = Infinity,
    idx = 0;
  for (let i = 0; i < p.count; i++) {
    const d = a.fromBufferAttribute(p, i).distanceToSquared(b);
    if (d < best) {
      idx = i;
      best = d;
    }
  }
  return idx;
}
function initScene() {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: $('model'),
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    $('gfx').hidden = false;
    return;
  }
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  root = new THREE.Group();
  scene.add(root);
  camera = new THREE.OrthographicCamera(-100, 100, 100, -100, 0.5, 1400);
  scene.add(camera, new THREE.HemisphereLight(0xf4f9ff, 0x8195ad, 0.46));
  for (const [x, y, z, tint, power] of [
    [-6, 8, 4, 0xfff6e7, 1.53],
    [5, -2, 4, 0xc7e1ff, 0.32],
    [4, 5, -4, 0xb7e6ff, 1.73],
    [-4, -2, -4, 0xffdab2, 0.49],
  ]) {
    const l = new THREE.DirectionalLight(tint, power);
    l.position.set(x, y, z);
    camera.add(l);
    if (x === -6) {
      const sh = l.shadow;
      l.castShadow = true;
      l.position.multiplyScalar(40);
      sh.mapSize.set(1024, 1024);
      sh.normalBias = 0.34;
      sh.bias = -0.00018;
      Object.assign(sh.camera, { left: -144, right: 144, bottom: -144, top: 144, near: 196, far: 670 });
      sh.camera.updateProjectionMatrix();
    }
  }
  for (const id of meshKeys) {
    const track = DATA.layers.parts[id];
    const m = DATA.mesh.parts[id];
    const arr = track && new Int16Array(Uint8Array.from(atob(track.frames), (c) => c.charCodeAt(0)).buffer);
    const count = track && arr.length / (100 / DATA.layers.step + 1);
    const geo = track ? tissueGeometry(id, Float32Array.from(arr.subarray(0, count),
      (n) => n / 100), track.indices) : tissueGeometry(id, m.positions, m.indices);
    originals[id] = geo;
    const mesh = new THREE.Mesh(geo, tissueMaterial(id));
    mesh.name = id;
    root.add(mesh);
    meshes[id] = mesh;
    points[id] = nearest(geo, orientation[id] || geo.boundingSphere.center.toArray());
    if (track) {
      const g = geo.clone();
      g.attributes.position.setUsage(THREE.DynamicDrawUsage);
      ribbons[id] = { arr, count, step: DATA.layers.step, last: -1, geometry: g };
      mesh.frustumCulled = false;
    } else if (bands.includes(id)) {
      const bin = atob(DATA.ligaments.frames[id]),
        arr = new Int16Array(Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer);
      const count = arr.length / (100 / DATA.ligaments.step + 1);
      const g = tissueGeometry(
        id,
        Float32Array.from(arr.subarray(0, count), (n) => n / 100),
        DATA.ligaments.indices,
        true
      );
      g.attributes.position.setUsage(THREE.DynamicDrawUsage);
      ribbons[id] = { geometry: g, arr, count, step: DATA.ligaments.step, last: -1 };
      mesh.frustumCulled = false;
    }
  }
  trochleaPin = nearest(originals.cartFemur, [0, 25, 43]);
  cutter = createSection(THREE, renderer, root, meshes);
  bindOrbit();
  new ResizeObserver(() => draw()).observe($('render'));
}
function bindOrbit() {
  const c = $('model'),
    pointers = new Map();
  let dragged = false,
    span = 0;
  const gap = () => {
    const [a, b] = Array.from(pointers.values());
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  c.onpointerdown = (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    stopSpin();
    c.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    dragged = pointers.size > 1;
    if (dragged) span = gap();
  };
  c.onpointermove = (e) => {
    const a = pointers.get(e.pointerId);
    if (!a) return;
    const dx = e.clientX - a[0],
      dy = e.clientY - a[1];
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 3) return;
    dragged = true;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size > 1) {
      const g = gap();
      zoom(g / Math.max(1, span));
      span = g;
      return;
    }
    if (e.shiftKey || e.buttons === 2) {
      dxPan += dx;
      dyPan += dy;
      draw();
      return;
    }
    az = (az - dx * 0.48 + 360) % 360;
    elev = limit(elev + dy * 0.4, -85, 85);
    draw();
  };
  c.onpointercancel = c.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  c.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || dragged || solo || display === 'cut') return;
    const r = c.getBoundingClientRect(),
      ray = new THREE.Raycaster();
    ray.setFromCamera(
      { x: ((e.clientX - r.left) * 2) / r.width - 1, y: 1 - ((e.clientY - r.top) * 2) / r.height },
      camera
    );
    const hits = ray.intersectObjects(
      Object.values(meshes).filter((o) => o.visible && !o.material.transparent),
      false
    );
    const hit = hits.find(({object, point, face}) => {
      if (display !== 'wall' || object.name !== 'capsule') return true;
      const p = object.geometry.attributes.position;
      const rest = object.geometry.attributes.rest;
      const from = (attr, i) => new V().fromBufferAttribute(attr, i);
      const weight = THREE.Triangle.getBarycoord(object.worldToLocal(point.clone()),
        from(p, face.a), from(p, face.b), from(p, face.c), new V());
      const q = from(rest, face.a).multiplyScalar(weight.x)
        .addScaledVector(from(rest, face.b), weight.y).addScaledVector(from(rest, face.c), weight.z);
      return Math.hypot((q.x-15)/14.5, (q.y-11)/13) >= 1;
    });
    if (hit) {
      const id = hit.object.name;
      moving() ? focusMotion(id) : selectPart(id, false);
    }
  };
  c.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-limit(e.deltaY, -200, 200) * 0.0016));
    },
    { passive: false }
  );

  c.oncontextmenu = (e) => e.preventDefault();
  c.ondblclick = resetView;
}
function stopSpin() {
  spin = false;
  cancelAnimationFrame(spinFrame);
  lastSpin = 0;
  if ($('spin')) $('spin').setAttribute('aria-pressed', 'false');
}
function autoSpin(now) {
  if (!spin || $('explore').hidden) return;
  if (lastSpin) az = (az + Math.min(100, now - lastSpin) * 0.023) % 360;
  lastSpin = now;
  draw();
  spinFrame = requestAnimationFrame(autoSpin);
}
function zoom(n) {
  scale = limit(scale * n, 0.56, 5);
  draw();
}
function resetView() {
  stopSpin();
  dxPan = dyPan = 0;
  scale = 1;
  const id = targetKey();
  if (display === 'wall') {
    az = 196;
    elev = 5;
  } else if (display === 'glide') {
    az = 94;
    elev = 4;
  } else if (moving() && !solo) {
    az = focusKey() === 'cartPatella' ? 86 : 72;
    elev = 7;
  } else if (display === 'cut') {
    setCutCamera();
  } else if (solo) {
    [az, elev] = {
      ml: [18, 63],
      mm: [-18, 63],
      acl: [96, 8],
      pcl: [-94, 8],
      mcl: [-70, 3],
      lcl: [70, 2],
      cartMed: [0, 62],
      cartPatella: [183, 2],
      fibula: [111, 5],
      cartLat: [0, 62],
      cartFemur: [-21, -37],
    }[id] || [parts[id].angle, 14];
  } else {
    az = parts[part].angle;
    elev = display === 'spread' ? 19 : display === 'xray' ? 7 : id === 'cartPatella' ? 3 : 12;
  }
  draw();
}
function setCutCamera() {
  [az, elev] =
    sliceAxis === 'x'
      ? [sliceSide === 1 ? 71 : 290, 12]
      : sliceAxis === 'y'
        ? [21, sliceSide * 69]
        : [sliceSide === 1 ? 18 : 163, 10];
}
function updateTransforms() {
  const active = moving(),
    deg = active ? flex : 0;
  const lo = Math.floor(deg),
    hi = Math.min(100, lo + 1),
    blend = deg - lo;
  const a = DATA.motion.translations,
    b = DATA.motion.patella;
  root.rotation.x = active ? (lock === 'tibia' ? -flex : lock === 'world' ? -thigh : 0) * rad : 0;
  root.position.set(0, 0, 0);
  if (active) {
    const pivot = new V(0, 21, -1);
    root.position.copy(pivot).sub(pivot.clone().applyQuaternion(root.quaternion));
  }
  for (const [id, m] of Object.entries(meshes)) {
    m.rotation.x = 0;
    m.position.set(0, 0, 0);
    if (active && tibial.includes(id)) {
      m.rotation.x = flex * rad;
      m.position.fromArray(a[lo]).lerp(new V(...a[hi]), blend);
    } else if (active && patellar.includes(id)) {
      m.rotation.x = (b[lo][0] * (1 - blend) + b[hi][0] * blend) * rad;
      m.position.fromArray(b[lo], 1).lerp(new V().fromArray(b[hi], 1), blend);
    } else if (active && ribbons[id]) {
      const ribbon = ribbons[id];
      if (ribbon.last !== deg) {
        const n = deg / ribbon.step,
          ii = Math.min(Math.floor(n), 100 / ribbon.step - 1),
          p = m.geometry.attributes.position;
        const u = n - ii,
          base = ii * ribbon.count;
        for (let j = 0; j < ribbon.count; j++)
          p.array[j] = (ribbon.arr[base + j] * (1 - u) + ribbon.arr[base + ribbon.count + j] * u) * 0.01;
        p.needsUpdate = true;
        m.geometry.computeVertexNormals();
        m.geometry.computeBoundingSphere();
        ribbon.last = deg;
      }
    } else if (display === 'spread') m.position.fromArray(dirs[id]).multiplyScalar(spread);
  }
  root.updateMatrixWorld(true);
}
function draw() {
  if (!renderer || $('explore').hidden) return;
  const w = $('render').clientWidth,
    h = $('render').clientHeight;
  if (!w || !h) return;
  updateTransforms();
  const id = targetKey(),
    m = meshes[id],
    sphere = m.geometry.boundingSphere;
  let center = new V(0, 22, 8),
    size = h < 660 ? 226 : 215,
    span = 161;
  if (solo) {
    center = m.localToWorld(sphere.center.clone());
    size = span = sphere.radius * 2.68;
  } else if (display === 'wall') {
    center = m.localToWorld(sphere.center.clone());
    size = 126;
    span = 135;
  } else if (display === 'glide') {
    const lining = meshes.cartPatella;
    center = lining
      .localToWorld(lining.geometry.boundingSphere.center.clone())
      .multiplyScalar(0.8)
      .add(new V(0, 2, 2));
    size = h < 540 ? 119 : 105;
    span = 116;
  } else if (moving()) {
    const high = meshes.femur.localToWorld(new V(0, 109, 8)),
      low = meshes.tibia.localToWorld(new V(3, -63, 1));
    center = high
      .clone()
      .add(low)
      .multiplyScalar(0.305)
      .add(new V(0, 7, 3));
    size = h < 550 ? 246 : 228;
    span = 208;
  } else if (display === 'spread') {
    size = 219 + spread * 115;
    span = 208 + spread * 75;
  } else if (display === 'xray') {
    size = bands.includes(id) ? 145 : id === 'cartPatella' ? 156 : 191;
    span = 144;
    center = m.localToWorld(sphere.center.clone()).multiplyScalar(id === 'cartPatella' ? 0.56 : 0.39);
  } else if (display === 'cut') {
    size = 208;
    span = 154;
  }
  const hh = Math.max(size, (span * h) / w) / scale / 2;
  camera.position
    .set(
      Math.sin(az * rad) * Math.cos(elev * rad),
      Math.sin(elev * rad),
      Math.cos(az * rad) * Math.cos(elev * rad)
    )
    .multiplyScalar(550)
    .add(center);
  camera.lookAt(center);
  const unit = (2 * hh) / h;
  camera.top = hh + dyPan * unit;
  camera.bottom = -hh + dyPan * unit;
  camera.right = (hh * w) / h - dxPan * unit;
  camera.left = (-hh * w) / h - dxPan * unit;
  camera.updateProjectionMatrix();
  if (lastCamera !== [w, h].join(':')) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    lastCamera = [w, h].join(':');
  }
  renderer.render(scene, camera);
  const badge = angleDiagram(w, h);
  placeLabels(w, h, badge);
  compass(unit);
  if (moving()) motionReadout();
}
function compass(unit) {
  const figure = $('orientation');
  if (!figure) return;
  const lines = [
    [[1, 0, 0], tr('外', 'L'), '#ffae72'],
    [[0, 1, 0], tr('上', 'S'), '#91edcc'],
    [[0, 0, 1], tr('前', 'A'), '#8dc9fa'],
  ]
    .map(([v, name, c]) => {
      const dir = new V(...v).applyQuaternion(camera.quaternion.clone().invert());
      if (Math.hypot(dir.x, dir.y) < 0.28) return '';
      return (
        '<path d="M40 40l' +
        dir.x * 23 +
        ' ' +
        -dir.y * 23 +
        '" stroke="' +
        c +
        '" stroke-width="1.5"/><text x="' +
        (40 + dir.x * 31) +
        '" y="' +
        (43 - dir.y * 31) +
        '" text-anchor="middle" font-size="10" fill="' +
        c +
        '">' +
        name +
        '</text>'
      );
    })
    .join('');
  figure.innerHTML = lines + '<circle cx="40" cy="40" r="3.1" fill="#e1f9ff"/>';
  const mm = [1, 2, 5, 10, 20, 50, 100].find((n) => n / unit > 40) || 100;
  $('ruleBar').style.width = mm / unit + 'px';
  $('ruleBar').textContent = mm + ' mm';
}

let tagNodes = [],
  trochleaPin;
function buildTags() {
  const key = targetKey();
  tagNodes = [];
  if (labels && display !== 'cut' && renderer) {
    if (solo) {
      tagNodes = soloPins[key].map(([z, e, x, y, q], i) => ({
        id: key,
        text: tr(z, e),
        idx: nearest(meshes[key].geometry, [x, y, q]),
        target: i === 0,
      }));
      if (moving() && bands.includes(key)) {
        tagNodes[0].idx = 25 * 20;
        tagNodes[1].idx = 0;
      }
    } else {
      const patellaView = focusKey() && patellar.includes(key);
      const targets =
        posteriorKeys.includes(key) && focusKey()
          ? [key, key === 'capsule' ? 'synovium' : 'capsule', 'femur', 'tibia']
          : key === 'fat' && focusKey()
          ? [key, 'patella', 'tibia', 'femur']
          : display === 'glide'
          ? [key, key === 'patella' ? 'cartPatella' : 'patella', 'cartFemur']
          : patellaView
            ? [key, key === 'patella' ? 'cartPatella' : 'patella', 'cartFemur', 'femur', 'tibia']
            : focusKey() === 'fibula'
              ? ['fibula', 'tibia', 'lcl', 'ml', 'femur']
              : focusKey()
                ? [
                    key,
                    'femur',
                    'tibia',
                    key === 'patella' ? 'ml' : 'patella',
                    key === 'ml' ? 'lcl' : key === 'mm' ? 'mcl' : 'ml',
                  ]
                : ['femur', 'tibia', 'patella', 'ml'];
      for (const id of new Set(targets)) {
        if (!meshes[id].visible) continue;
        tagNodes.push({
          id,
          text:
            patellaView && id === 'cartFemur' && !moving()
              ? tr('股骨滑车软骨', 'Trochlear cartilage')
              : byName(id),
          idx:
            patellaView && id === 'patella'
              ? nearest(originals.patella, [8, 26, 58])
              : patellaView && id === 'cartFemur'
                ? trochleaPin
                : moving() && bands.includes(id)
                  ? 260
                  : points[id],
          target: id === focusKey(),
        });
      }
    }
  }
  $('labels').innerHTML = tagNodes
    .map(
      (m) =>
        '<button class="tag ' +
        (m.target ? 'target' : '') +
        '" data-tag="' +
        m.id +
        '">' +
        esc(m.text) +
        '</button>'
    )
    .join('');
  all('[data-tag]').forEach((b, i) => {
    tagNodes[i].node = b;
    b.onclick = () => {
      if (solo) {
        zoom(1.16);
        return;
      }
      moving() ? focusMotion(b.dataset.tag) : selectPart(b.dataset.tag, false);
    };
  });
}
function placeLabels(w, h, badge) {
  if (!tagNodes.length) {
    $('leaders').replaceChildren();
    return;
  }
  const pad = w < 540 ? 11 : 22;
  const toolTop = $('tools').getBoundingClientRect().top - $('render').getBoundingClientRect().top;
  const entries = tagNodes.map((v) => {
    const m = meshes[v.id];
    let idx = v.idx;
    if (moving() && v.id === 'cartFemur' && patellar.includes(focusKey()) && !solo) {
      const behind = meshes.cartPatella.localToWorld(new V(12, 29, 42));
      idx = nearest(m.geometry, m.worldToLocal(behind).toArray());
    }
    const a = new V().fromBufferAttribute(m.geometry.attributes.position, idx);
    m.localToWorld(a);
    a.project(camera);
    return { ...v, x: (w * (a.x + 1)) / 2, y: (h * (1 - a.y)) / 2 };
  });
  const taken = [[], []];
  let paths = '';
  if (badge && (badge.x < Math.max(123, 0.25 * w) || badge.x > Math.min(w - 123, 0.75 * w)))
    taken[badge.x > w * 0.5 ? 1 : 0].push(badge.y);
  const renderBox = $('render').getBoundingClientRect();
  const edge = [0, 1].map((side) =>
    Math.max(
      ...[$('modelhead').firstElementChild, $('adjust'), $('modeBar'), $('lockBar')].map((c) => {
        const r = c.getBoundingClientRect();
        return r.width > 0 &&
          (side ? r.right - renderBox.left > w * 0.6 : r.left - renderBox.left < w * 0.4)
          ? r.bottom - renderBox.top + 22
          : 0;
      })
    )
  );
  const sides = entries.map((v) => {
    if (!solo && focusKey() === 'fat' && Math.abs(Math.sin(az * rad)) > 0.55) {
      return Number((v.id === 'tibia' || v.id === 'femur') === (Math.sin(az * rad) > 0));
    }
    if (!solo && patellar.includes(focusKey()) && Math.abs(Math.sin(az * rad)) > 0.63) {
      const atRight = v.id === 'femur' || v.id === 'tibia' || v.id === 'cartFemur';
      return Number(atRight === Math.sin(az * rad) > 0);
    }
    if (moving() && !solo && w >= 500 && Math.abs(Math.sin(az * rad)) > 0.75) {
      const sign = Math.sin(az * rad) > 0;
      return Number(
        (v.id === 'fibula' || v.id === 'tibia' || v.id === 'ml' || v.id === 'lcl' || v.id === 'mm') === sign
      );
    }
    return v.x > w * 0.5 ? 1 : 0;
  });
  if (sides.every((x) => x === sides[0]) && entries.length > 1 && !patellar.includes(focusKey()))
    sides[1] = 1 - sides[1];
  entries.forEach(({ id, node: b, x, y, target }, i) => {
    if (x < 0 || x > w || y < 0 || y > h || (!target && w < 500 && i > 2)) {
      b.hidden = true;
      return;
    }
    let side = sides[i],
      center,
      maxY;
    for (let j = 0; j < 2; j++) {
      maxY = side ? Math.min(h - 42, toolTop - 24) : h - 62;
      const minY = Math.max(35, edge[side]);
      const possible = [];
      for (let k = 0; k < 7; k++)
        for (let sign of [1, -1]) {
          const point = limit(
            y + (k * 38 + (moving() ? (id === 'ml' || id === 'femur' ? -18 : 18) : 18)) * sign,
            minY,
            maxY
          );
          if (taken[side].every((v) => Math.abs(v - point) > 35)) possible.push(point);
        }
      if (possible.length && maxY > minY) {
        center = possible.sort((a, b) => Math.round(Math.abs(a - y) - Math.abs(b - y)))[0];
        if (Math.abs(center - y) < 85 || target || j === 1 || moving()) break;
      }
      side = 1 - side;
    }
    if (center == null || (!target && Math.abs(y - center) > (moving() ? 175 : 115))) {
      b.hidden = true;
      return;
    }
    b.hidden = false;
    const left = side ? w - pad - b.offsetWidth : pad,
      ex = side ? left : left + b.offsetWidth;
    if (!target && Math.abs(x - ex) < 8 && Math.abs(y - center) < 22) {
      b.hidden = true;
      return;
    }
    taken[side].push(center);
    b.style.transform = 'translate3d(' + left + 'px,' + (center - b.offsetHeight * 0.5) + 'px,0)';
    const line = 'M' + ex + ' ' + center + ' h' + (side ? -12 : 12) + ' L' + x + ' ' + y;
    const color = target ? '#ffc47b' : '#a4d7de';
    paths +=
      '<g stroke="' +
      color +
      '" stroke-width="1.2" fill="none"><path d="' +
      line +
      '" stroke="#142633" stroke-opacity=".43" stroke-width="2.6"/><path d="' +
      line +
      '"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4" fill="#102431" stroke-width="1.7"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="1.25" fill="' +
      color +
      '" stroke="none"/></g>';
  });
  $('leaders').innerHTML = paths;
}
function focusKey() {
  return moving() ? motionFocus : targetKey();
}
function applySurface() {
  if (!renderer) return;
  const key = focusKey(),
    atlas = !moving();
  if (display !== 'cut') cutter.clear();
  for (const [id, m] of Object.entries(meshes)) {
    m.geometry = !atlas && ribbons[id] ? ribbons[id].geometry : originals[id];
    m.visible = solo ? id === key : !hidden.has(id);
    const highlight = key === id;
    const mute =
      (display === 'wall' && !posteriorKeys.includes(id)) ||
      (display === 'solid' && !highlight && extras.includes(id) && !extras.includes(key)) ||
      (display === 'glide' && !patellar.includes(id) && id !== 'cartFemur') ||
      (display === 'xray' && !highlight) ||
      (display === 'solid' &&
        !highlight &&
        key &&
        ((['mm', 'ml'].includes(key) && ['mcl', 'lcl'].includes(id)) ||
          (key === 'cartFemur' && patellar.includes(id))));
    m.castShadow = m.receiveShadow = display !== 'cut' && !mute;
    tint(id, m, highlight, !!mute);
  }
  updateTransforms();
  if (display === 'cut') cutter.update(sliceAxis, sliceLevel, sliceSide);
  buildTags();
  syncEyes();
}
function syncEyes() {
  all('[data-eye]').forEach((b) => {
    const on = meshes[b.dataset.eye]?.visible;
    b.setAttribute('aria-pressed', on);
    b.innerHTML = icon(on ? 'eye' : 'closed', 16);
  });
  const n = Object.values(meshes).filter((m) => m.visible).length;
  if ($('visibleN')) $('visibleN').textContent = n + ' / ' + meshKeys.length + tr(' 显示', ' visible');
  $('scene').dataset.count = String(n);
}
function changeMode(next) {
  if (moving() && !motionFocus && next !== 'solid') return;
  if (solo && next === 'solo') next = 'solid';
  if (next !== 'solid') hidden.delete(targetKey());
  if (next === 'wall') {
    posteriorKeys.forEach((k) => hidden.delete(k));
    if (moving()) syncFocus();
  }
  if (next === 'glide') {
    [...patellar, 'cartFemur'].forEach((k) => hidden.delete(k));
    if (moving()) syncFocus();
  }
  display = next;
  solo = display === 'solo';
  if (display === 'cut') {
    const id = targetKey();
    sliceAxis = { coronal: 'z', sagittal: 'x', axial: 'y' }[reference(part).plane] || 'x';
    sliceSide = sliceAxis === 'x' && ['mm', 'mcl', 'pcl', 'cartMed'].includes(id) ? -1 : 1;
    const where = new V().fromBufferAttribute(originals[id].attributes.position, points[id]);
    sliceLevel = limit(Math.round(where[sliceAxis]), -54, 54);
  }
  updateScene();
}
function togglePart(id) {
  if (solo) {
    hidden = new Set(Object.keys(meshes).filter((k) => k !== targetKey()));
    display = 'solid';
    solo = false;
    if (id === targetKey()) {
      hidden.clear();
      updateScene(false);
      return;
    }
  }
  if (hidden.has(id)) hidden.delete(id);
  else if (hidden.size < meshKeys.length - 1) hidden.add(id);
  else return;
  if (display === 'wall' && posteriorKeys.some(k => hidden.has(k))) display = 'solid';
  if (!moving() && hidden.has(targetKey()) && ['glide', 'xray'].includes(display)) display = 'solid';
  if (moving() && hidden.has(motionFocus)) {
    motionFocus = '';
    display = 'solid';
    syncFocus();
  }
  updateScene(false);
}
function viewControls() {
  const enabled = !moving() || !!motionFocus;
  const modes = [
    ['solid', '整体', 'Full'],
    ['xray', '透视定位', 'X-ray'],
    ['solo', '单独观察', 'Isolate'],
  ];
  if (posteriorKeys.includes(focusKey())) modes.splice(1, 0, ['wall', '后囊开窗', 'Cutaway']);
  if (patellar.includes(focusKey())) modes.splice(1, 0, ['glide', '髌股近景', 'Patellar view']);
  if (!moving()) modes.push(['spread', '分层', 'Separate'], ['cut', '剖切', 'Section']);
  $('modeBar').innerHTML = modes
    .map(
      ([k, z, e]) =>
        '<button id="' +
        (k === 'solo' ? 'solo' : 'mode-' + k) +
        '" data-mode="' +
        k +
        '" aria-pressed="' +
        (k === display) +
        '" ' +
        (k !== 'solid' && !enabled ? 'disabled' : '') +
        (!moving() && parts[part].group === 4 && k === 'solo' ? ' hidden' : '') +
        '>' +
        tr(z, e) +
        '</button>'
    )
    .join('');
  all('#modeBar [data-mode]').forEach((b) => (b.onclick = () => changeMode(b.dataset.mode)));
  $('adjust').hidden = !['spread', 'xray', 'cut'].includes(display);
  $('adjust').replaceChildren();
  if (!$('adjust').hidden) {
    const cutting = display === 'cut',
      xp = display === 'xray';
    const limitPos = { x: [-51, 51], y: [-100, 100], z: [-33, 67] }[sliceAxis];
    $('adjust').innerHTML =
      (cutting
        ? '<select id="axis">' +
          [
            ['x', '矢状', 'Sagittal'],
            ['z', '冠状', 'Coronal'],
            ['y', '横轴', 'Axial'],
          ]
            .map(
              ([v, z, e]) =>
                '<option value="' +
                v +
                '" ' +
                (v === sliceAxis ? 'selected' : '') +
                '>' +
                tr(z, e) +
                '</option>'
            )
            .join('') +
          '</select><button id="flip">' +
          tr('反向', 'Flip') +
          '</button>'
        : '<span>' +
          (xp ? tr('背景不透明度', 'Context opacity') : tr('分层间距', 'Separation')) +
          '</span>') +
      '<input id="adjustValue" type="range" aria-label="' +
      tr('显示参数', 'View setting') +
      '" min="' +
      (cutting ? limitPos[0] : 0) +
      '" max="' +
      (cutting ? limitPos[1] : 100) +
      '" value="' +
      (cutting ? sliceLevel : Math.round(100 * (xp ? transparency : spread))) +
      '"><output id="adjustRead"></output>';
    const val = $('adjustValue');
    const fmt = () => ($('adjustRead').value = val.value + (cutting ? ' mm' : '%'));
    fmt();
    val.oninput = () => {
      if (cutting) {
        sliceLevel = +val.value;
        cutter.update(sliceAxis, sliceLevel, sliceSide);
      } else if (xp) {
        transparency = +val.value / 100;
        applySurface();
      } else spread = +val.value / 100;
      fmt();
      draw();
    };
    if (cutting) {
      $('axis').onchange = (e) => {
        sliceAxis = e.target.value;
        sliceLevel = 0;
        sliceSide = 1;
        updateScene();
      };
      $('flip').onclick = () => {
        sliceSide *= -1;
        updateScene();
      };
    }
  }
  $('views').innerHTML = [
    [0, '前', 'Front'],
    [90, '外', 'Lat'],
    [180, '后', 'Back'],
    [270, '内', 'Med'],
    [360, '俯', 'Top'],
  ]
    .map(([a, z, e]) => '<button data-view="' + a + '">' + tr(z, e) + '</button>')
    .join('');
  all('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        stopSpin();
        const n = +b.dataset.view;
        az = n === 360 ? 0 : n;
        elev = n === 360 ? 89 : 0.1;
        dxPan = dyPan = 0;
        draw();
      })
  );
  $('tools').innerHTML = [
    ['plus', '放大', 'Zoom in'],
    ['minus', '缩小', 'Zoom out'],
    ['reset', '恢复视角', 'Reset view'],
    ['tags', '标注', 'Labels'],
    ...(moving() ? [['angle', '显示屈曲角参考线', 'Flexion guide']] : []),
    ['spin', '自转', 'Spin'],
    ['expand', '专注视图', 'Focus view'],
  ]
    .map(
      ([id, z, e]) =>
        '<button id="' +
        id +
        '" aria-label="' +
        tr(z, e) +
        '" title="' +
        tr(z, e) +
        '">' +
        icon(id) +
        '</button>'
    )
    .join('');
  $('plus').onclick = () => zoom(1.17);
  $('minus').onclick = () => zoom(1 / 1.17);
  $('reset').onclick = resetView;
  $('tags').setAttribute('aria-pressed', labels && display !== 'cut');
  $('tags').disabled = display === 'cut';
  $('tags').onclick = () => {
    labels = !labels;
    buildTags();
    $('tags').setAttribute('aria-pressed', labels);
    draw();
  };
  if (moving()) {
    const button = $('angle');
    button.disabled = solo || !meshes.tibia || hidden.has('tibia') || hidden.has('femur');
    button.setAttribute('aria-pressed', showAngle && !button.disabled);
    button.onclick = () => {
      showAngle = !showAngle;
      button.setAttribute('aria-pressed', showAngle);
      draw();
    };
  }
  $('spin').setAttribute('aria-pressed', spin);
  $('spin').onclick = () => {
    if (spin) stopSpin();
    else {
      spin = true;
      $('spin').setAttribute('aria-pressed', 'true');
      spinFrame = requestAnimationFrame(autoSpin);
    }
  };
  $('expand').setAttribute('aria-pressed', $('explore').classList.contains('wide'));
  $('expand').onclick = () => {
    const b = $('explore').classList.toggle('wide');
    $('expand').setAttribute('aria-pressed', b);
    draw();
  };
}
function updateScene(reset = true) {
  $('scene').classList.toggle('moving', moving());
  $('scene').classList.toggle('tracking', moving() && !!motionFocus);
  $('scene').dataset.mode = display;
  $('scene').classList.toggle('patellar', patellar.includes(focusKey()));
  $('modeltype').textContent =
    display === 'wall'
      ? tr('后囊开窗 · 内层示意', 'CAPSULE · SCHEMATIC LINING')
      : display === 'glide'
      ? tr('左膝 · 髌股近景', 'LEFT KNEE · PATELLOFEMORAL')
      : moving()
        ? tr('左膝 · 动作示意', 'LEFT KNEE · MOTION')
        : parts[part].group === 4
          ? tr('关联骨定位 · 详见 MRI', 'BONE LANDMARK · SEE MRI')
          : display === 'cut'
            ? tr('模型剖面 · 非原片', 'MESH SECTION')
            : display === 'spread'
              ? tr('教学分层 · 已移位', 'SEPARATED SURFACES')
              : tr('左膝 · 配准图谱', 'LEFT KNEE · ATLAS');
  $('modelname').textContent = moving()
    ? motionFocus
      ? byName(part)
      : t(sports[sport].name)
    : byName(part);
  $('motion').hidden = !moving();
  if (!renderer) {
    $('gfx').textContent = tr(
      '三维显示需要 WebGL，仍可使用伤情库与影像导入。',
      'WebGL unavailable. Library and import remain available.'
    );
    return;
  }
  viewControls();
  applySurface();
  if (reset) resetView();
  else draw();
}
