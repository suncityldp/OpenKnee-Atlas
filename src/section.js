// A static section through the indexed surfaces. The texture contains only the
// polygon interiors and illustrative material finishes, never source MRI data.
function createSection(THREE, renderer, root, meshes) {
  const axes = { x: [0, 2, 1], y: [1, 0, 2], z: [2, 0, 1] };
  const plane = new THREE.Plane();
  const clipping = [plane];
  const materials = new Map();
  const entries = Object.entries(meshes).map(([id, mesh]) => {
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    return {
      id,
      mesh,
      positions: geometry.getAttribute('position').array,
      indices: geometry.index.array,
      min: geometry.boundingBox.min.toArray(),
      max: geometry.boundingBox.max.toArray(),
    };
  });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
    alphaTest: 0.42,
    toneMapped: false,
  });
  const cap = new THREE.Mesh(geometry, material);
  cap.name = 'section-cap';
  cap.visible = false;
  cap.frustumCulled = false;
  cap.raycast = () => {};
  root.add(cap);
  const finishes = new Map();
  let oldClipping,
    previous,
    disposed = false;

  // Periodic value noise. The two frequency bands give a porous appearance
  // without assigning any individual cavities to the specimen.
  function finish(kind) {
    if (finishes.has(kind)) return finishes.get(kind);
    const tile = document.createElement('canvas');
    const osseous = kind === 'bone';
    const size = osseous ? 896 : 256;
    tile.width = tile.height = size;
    const paint = tile.getContext('2d');
    const pixels = paint.createImageData(size, size);
    let seed = 3109;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    }
    function noise(n) {
      const samples = Float32Array.from({ length: n * n }, random);
      return (x, y) => {
        const ix = Math.floor(x * n),
          iy = Math.floor(y * n);
        let u = x * n - ix,
          v = y * n - iy;
        u *= u * (3 - 2 * u);
        v *= v * (3 - 2 * v);
        const a = iy * n,
          b = ((iy + 1) % n) * n,
          j = (ix + 1) % n;
        return (
          (samples[a + ix] * (1 - u) + samples[a + j] * u) * (1 - v) +
          (samples[b + ix] * (1 - u) + samples[b + j] * u) * v
        );
      };
    }
    const base = { fat: [230, 175, 94], capsule: [206, 177, 155], synovium: [205, 108, 98], ligament: [207, 197, 173], cartilage: [115, 187, 181], meniscus: [137, 179, 199] };
    const broad = noise(8),
      large = noise(52),
      fine = noise(114),
      grain = noise(212);
    for (let i = 0; i < size * size; i++) {
      const x = (i % size) / size,
        y = Math.floor(i / size) / size;
      const variation = broad(x, y),
        detail = grain(x, y);
      if (osseous) {
        const cell = large(x, y) + 0.53 * fine(x, y) + 0.23 * detail;
        const ridge = Math.exp(-(12 + variation * 6) * cell * cell);
        const value = 21 * variation + 10 * detail + 6 * random();
        pixels.data[4 * i] = 177 + 50 * ridge + value;
        pixels.data[4 * i + 1] = 133 + 65 * ridge + value;
        pixels.data[4 * i + 2] = 101 + 60 * ridge + value;
      } else {
        const wave = Math.sin(x * 176 * Math.PI + Math.sin(y * Math.PI * 2) + variation);
        const value = 10 * variation + 5 * detail + 4 * random() + (kind === 'cartilage' ? 0 : wave * 9);
        for (let j = 0; j < 3; j++) pixels.data[4 * i + j] = base[kind][j] + value;
      }
      pixels.data[4 * i + 3] = 255;
    }
    paint.putImageData(pixels, 0, 0);
    const pattern = ctx.createPattern(tile, 'repeat');
    const mm = osseous ? 62 : 24;
    const angle = kind === 'meniscus' ? 72 : kind === 'ligament' ? -14 : 23;
    pattern.setTransform(new DOMMatrix().rotate(angle).scale(mm / size));
    finishes.set(kind, pattern);
    return pattern;
  }

  // Each crossed *mesh edge* is one node. The two triangles sharing it give
  // the two neighbours. Do not snap nearby points together across small gaps.
  function contour(entry, k, u, v, level, side) {
    const { positions: p, indices: faces } = entry;
    const count = p.length / 3;
    const nodes = new Map();
    function cross(a, b) {
      const key = a < b ? a * count + b : b * count + a;
      let node = nodes.get(key);
      if (!node) {
        const i = a * 3,
          j = b * 3;
        const t = (level - p[i + k]) / (p[j + k] - p[i + k]);
        node = {
          x: p[i + u] + t * (p[j + u] - p[i + u]),
          y: p[i + v] + t * (p[j + v] - p[i + v]),
          first: null,
          second: null,
          seen: false,
        };
        nodes.set(key, node);
      }
      return node;
    }
    function join(a, b) {
      if (a.first === null) a.first = b;
      else if (a.second === null) a.second = b;
      else throw new Error('Non-manifold section in ' + entry.id);
    }
    for (let i = 0; i < faces.length; i += 3) {
      let a = faces[i],
        b = faces[i + 1],
        c = faces[i + 2];
      const sa = (p[a * 3 + k] - level) * side > 0;
      const sb = (p[b * 3 + k] - level) * side > 0;
      const sc = (p[c * 3 + k] - level) * side > 0;
      if (sa === sb && sb === sc) continue;
      // A vertex on the plane belongs to the retained half-space.
      if (sa === sb) [a, c] = [c, a];
      else if (sa === sc) [a, b] = [b, a];
      const left = cross(a, b),
        right = cross(a, c);
      join(left, right);
      join(right, left);
    }
    if (!nodes.size) return null;
    const path = new Path2D();
    for (const start of nodes.values()) {
      if (start.seen) continue;
      let node = start,
        last = null;
      path.moveTo(node.x, node.y);
      do {
        node.seen = true;
        const next = node.first === last ? node.second : node.first;
        if (!next || (next.seen && next !== start)) throw new Error('Open section in ' + entry.id);
        path.lineTo(next.x, next.y);
        last = node;
        node = next;
      } while (node !== start);
      path.closePath();
    }
    return path;
  }

  function paintCut(id, path) {
    const osseous = bones.includes(id);
    ctx.save();
    ctx.fillStyle = finish(
      osseous
        ? 'bone'
        : id.startsWith('cart')
          ? 'cartilage'
          : id === 'mm' || id === 'ml'
            ? 'meniscus'
            : ['fat','capsule','synovium'].includes(id) ? id : 'ligament'
    );
    ctx.fill(path, 'evenodd');
    // All outlines point inward. Even narrow rims must stay inside the mesh.
    ctx.clip(path, 'evenodd');
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    function rim(width, colour) {
      ctx.lineWidth = width * 2;
      ctx.strokeStyle = colour;
      ctx.stroke(path);
    }
    if (osseous) {
      rim(1.25, 'rgba(243,215,174,.36)');
      rim(0.81, '#e4caa6');
      rim(0.43, '#f1e4c9');
    } else {
      rim(0.63, 'rgba(27,57,65,.10)');
      rim(0.32, 'rgba(30,62,66,.20)');
    }
    rim(0.13, 'rgba(255,253,234,.88)');
    ctx.restore();
  }

  function surface(visible, k, u, v, level) {
    // The base plane is centred in model millimetres. Its UV corners map
    // exactly to the padded source bounds, independent of the camera.
    const x0 = Math.min(...visible.map((m) => m.min[u])) - 0.5;
    const y0 = Math.min(...visible.map((m) => m.min[v])) - 0.5;
    const w = Math.max(...visible.map((m) => m.max[u])) + 0.5 - x0;
    const h = Math.max(...visible.map((m) => m.max[v])) + 0.5 - y0;
    const density = Math.min(
      38,
      1500 / Math.min(w, h),
      Math.min(renderer.capabilities.maxTextureSize, 3072) / Math.max(w, h)
    );
    const width = Math.ceil(w * density),
      height = Math.ceil(h * density);
    if (!material.map || canvas.width !== width || canvas.height !== height) {
      if (material.map) material.map.dispose();
      canvas.width = width;
      canvas.height = height;
      material.map = new THREE.CanvasTexture(canvas);
      material.map.colorSpace = THREE.SRGBColorSpace;
      material.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      material.needsUpdate = true;
    }
    const pos = geometry.getAttribute('position'),
      uv = geometry.getAttribute('uv');
    for (let i = 0; i < 4; i++) {
      pos.array[i * 3 + k] = level;
      pos.array[i * 3 + u] = x0 + uv.getX(i) * w;
      pos.array[i * 3 + v] = y0 + uv.getY(i) * h;
    }
    pos.needsUpdate = true;
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(width / w, 0, 0, -height / h, (-x0 * width) / w, ((y0 + h) * height) / h);
  }

  function update(axis, level, side) {
    if (disposed) throw new Error('Section already disposed');
    if (!Object.hasOwn(axes, axis) || !Number.isFinite(level) || (side !== 1 && side !== -1)) {
      throw new RangeError('Invalid section axis, level or side');
    }
    if (!materials.size) {
      oldClipping = renderer.localClippingEnabled;
      renderer.localClippingEnabled = true;
      for (const { mesh } of entries) {
        const mat = mesh.material;
        if (materials.has(mat)) continue;
        materials.set(mat, mat.clippingPlanes);
        mat.clippingPlanes = clipping;
        mat.needsUpdate = true;
      }
    }
    const visible = entries.filter((e) => e.mesh.visible);
    const key = [axis, level, side, ...visible.map((e) => e.id)].join('|');
    if (key === previous) return;
    const [k, u, v] = axes[axis];
    plane.normal.set(0, 0, 0).setComponent(k, -side);
    plane.constant = side * level;
    cap.visible = false;
    for (const e of visible) {
      if (level <= e.min[k] || level >= e.max[k]) continue;
      const path = contour(e, k, u, v, level, side);
      if (!path) continue;
      if (!cap.visible) surface(visible, k, u, v, level);
      paintCut(e.id, path);
      cap.visible = true;
    }
    if (cap.visible) material.map.needsUpdate = true;
    previous = key;
  }

  function clear() {
    if (!materials.size) return;
    cap.visible = false;
    previous = null;
    for (const [mat, original] of materials) {
      mat.clippingPlanes = original;
      mat.needsUpdate = true;
    }
    materials.clear();
    renderer.localClippingEnabled = oldClipping;
  }

  function dispose() {
    if (disposed) return;
    clear();
    disposed = true;
    root.remove(cap);
    geometry.dispose();
    if (material.map) material.map.dispose();
    material.map = null;
    finishes.clear();
    material.dispose();
    canvas.width = canvas.height = 1;
  }

  return { update, clear, dispose };
}
