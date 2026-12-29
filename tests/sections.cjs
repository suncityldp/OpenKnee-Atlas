const fs = require('node:fs'),
  assert = require('node:assert/strict');
const src = fs.readFileSync('src/section.js', 'utf8');
const scene = JSON.parse(fs.readFileSync('assets/mesh.json', 'utf8')).parts;
const layers = JSON.parse(fs.readFileSync('assets/layers.json', 'utf8'));
assert.equal(Object.keys(scene).length, 14);
assert.equal(layers.step, 2);
assert.deepEqual(Object.keys(layers.parts).sort(), ['capsule', 'fat', 'synovium']);
for (const [id, { frames, indices }] of Object.entries(layers.parts)) {
  assert.ok(!Object.hasOwn(scene, id));
  const data = Buffer.from(frames, 'base64');
  const vertices = 1 + Math.max(...indices);
  const count = vertices * 3;
  assert.equal(data.length, count * 2 * (1 + 100 / layers.step), id);
  assert.ok(indices.length > 0 && indices.length % 3 === 0);
  assert.ok(indices.every((n) => Number.isInteger(n) && n >= 0));
  // Static sections use exactly the neutral pose from this layer's motion track.
  const positions = Float32Array.from({ length: count }, (_, j) => data.readInt16LE(j * 2) * 0.01);
  scene[id] = { positions, indices };
}
let loops = 0,
  segments = 0,
  checks = 0;
class Probe {
  moveTo(x, y) {
    this.start = this.prev = [x, y];
    this.length = this.length || 0;
    this.n = 0;
  }
  lineTo(x, y) {
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    this.n++;
    segments++;
    this.length += Math.hypot(x - this.prev[0], y - this.prev[1]);
    this.prev = [x, y];
  }
  closePath() {
    assert.deepEqual(this.prev, this.start);
    assert.ok(this.n >= 3);
    loops++;
  }
}
const cut = new Function(
  'Path2D',
  src.slice(src.indexOf('function contour('), src.indexOf('function paintCut(')) + '\nreturn contour;'
)(Probe);
for (const [id, shape] of Object.entries(scene)) {
  const previousLoops = loops;
  const positions = new Float32Array(shape.positions),
    indices = new Uint32Array(shape.indices);
  for (const [k, u, v] of [
    [0, 2, 1],
    [1, 0, 2],
    [2, 0, 1],
  ]) {
    const a = positions.filter((x, i) => i % 3 === k);
    const levels = new Set();
    for (let x = Math.floor(Math.min(...a)); x <= Math.ceil(Math.max(...a)); x += 0.5) levels.add(x);
    for (let j = 0; j < 11; j++) levels.add(a[Math.floor((j * a.length) / 11)]);
    for (const level of levels) {
      const A = cut({ positions, indices, id }, k, u, v, level, 1);
      const B = cut({ positions, indices, id }, k, u, v, level, -1);
      if (!a.includes(level)) assert.equal(A?.length, B?.length);
      checks += 2;
    }
  }
  assert.ok(loops > previousLoops, id + ' had no non-empty section');
}
console.log({ surfaces: Object.keys(scene).length, checks, loops, segments });
