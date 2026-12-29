// Synthetic fixtures only. Open importer.html in a modern browser, including file://.
(async () => {
  'use strict';
  const output = document.querySelector('#status');
  let assertions = 0;
  function check(condition, label) {
    if (!condition) throw new Error(label);
    assertions++;
  }
  function equal(a, b, label) {
    check(JSON.stringify(a) === JSON.stringify(b), label);
  }
  const { read, message } = window.KneeImport;
  const canvas = document.createElement('canvas');
  const text = (s) => new TextEncoder().encode(s);
  const word = (n) => new Uint8Array([n & 255, n >> 8]);
  const dword = (n) => new Uint8Array([n & 255, n >> 8, n >> 16, n >> 24]);
  function concat(...chunks) {
    const out = new Uint8Array(chunks.reduce((t, a) => t + a.length, 0));
    let pos = 0;
    for (const a of chunks) {
      out.set(a, pos);
      pos += a.length;
    }
    return out;
  }
  function dicom(options = {}) {
    const {
      implicit = false,
      instance = 1,
      series = '1.2.3',
      photo = 'MONOCHROME2',
      syntax,
      position = 1,
      pixels = [-1, 0, 1, 2],
      sequence = false,
      omitPosition = false,
      bits = 16,
    } = options;
    const data = [new Uint8Array(128), text('DICM')];
    function tag(group, id, vr, raw) {
      let value = typeof raw === 'string' ? text(raw) : raw;
      if (value.length % 2) value = concat(value, new Uint8Array([vr === 'UI' || vr === 'OB' ? 0 : 32]));
      data.push(word(group), word(id));
      if (implicit && group !== 2) data.push(dword(value.length));
      else if (['OB', 'OW'].includes(vr)) data.push(text(vr), word(0), dword(value.length));
      else data.push(text(vr), word(value.length));
      data.push(value);
    }
    tag(2, 0x10, 'UI', syntax || (implicit ? '1.2.840.10008.1.2' : '1.2.840.10008.1.2.1'));
    if (sequence) {
      data.push(word(8), word(0x1111));
      if (!implicit) data.push(text('SQ'), word(0));
      data.push(dword(-1), word(0xfffe), word(0xe000), dword(-1));
      tag(0x20, 0xe, 'UI', '4.4.4.4');
      data.push(word(0xfffe), word(0xe00d), dword(0), word(0xfffe), word(0xe0dd), dword(0));
    }
    tag(0x10, 0x10, 'PN', 'SYNTHETIC^HIDDEN');
    tag(0x20, 0xd, 'UI', '1.9.9.9');
    tag(0x20, 0xe, 'UI', series);
    tag(0x20, 0x13, 'IS', String(instance));
    if (!omitPosition) {
      tag(0x20, 0x32, 'DS', position + '\\0\\0');
      tag(0x20, 0x37, 'DS', '0\\1\\0\\0\\0\\1');
    }
    tag(0x28, 2, 'US', word(1));
    tag(0x28, 4, 'CS', photo);
    tag(0x28, 8, 'IS', String(options.frames || 1));
    tag(0x28, 0x10, 'US', word(2));
    tag(0x28, 0x11, 'US', word(2));
    tag(0x28, 0x100, 'US', word(bits));
    tag(0x28, 0x101, 'US', word(bits === 16 ? 12 : 8));
    tag(0x28, 0x102, 'US', word(bits === 16 ? 11 : 7));
    tag(0x28, 0x103, 'US', word(bits === 16 ? 1 : 0));
    tag(0x28, 0x1050, 'DS', '10\\8');
    tag(0x28, 0x1051, 'DS', '9\\5');
    tag(0x28, 0x1052, 'DS', '10');
    tag(0x28, 0x1053, 'DS', '2');
    if (options.voi) tag(0x28, 0x1056, 'CS', options.voi);
    tag(
      0x7fe0,
      0x10,
      bits === 16 ? 'OW' : 'OB',
      bits === 16 ? concat(...pixels.map((n) => word(n & 4095))) : new Uint8Array(pixels)
    );
    return new File(data, ['HIDDEN', instance].join('-') + '.dcm');
  }
  function volume(le = true) {
    const d = new DataView(new ArrayBuffer(368));
    const i16 = (i, n) => d.setInt16(i, n, le);
    const f32 = (i, n) => d.setFloat32(i, n, le);
    d.setInt32(0, 348, le);
    [3, 2, 2, 2].forEach((n, i) => i16(40 + i * 2, n));
    i16(70, 4);
    i16(72, 16);
    f32(108, 352);
    f32(112, 2);
    f32(116, -10);
    i16(254, 1);
    f32(280, 1);
    f32(316, 1);
    d.setUint32(344, 0x6e2b3100);
    for (let i = 0; i < 8; i++) i16(352 + i * 2, i);
    return d;
  }
  async function nifti(gzip = false, le = true) {
    const blob = new Blob([volume(le)]);
    if (!gzip) return new File([blob], 'HIDDEN.nii');
    const data = await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    return new File([data], 'HIDDEN.nii.gz');
  }
  async function raster(type, colour, n) {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const ctx = c.getContext('2d');
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 2, 2);
    return new File([await new Promise((r) => c.toBlob(r, type))], 'HIDDEN-' + n + '.img');
  }
  window.syntheticFixtures = { dicom, nifti, raster };
  async function red(series, index, ...args) {
    await series.draw(canvas, index, ...args);
    check(canvas.width === series.width && canvas.height === series.height, 'canvas dimensions');
    return [...canvas.getContext('2d').getImageData(0, 0, 2, 2).data].filter((_, i) => i % 4 === 0);
  }
  async function expect(code, run) {
    let error;
    try {
      await run();
    } catch (e) {
      error = e;
    }
    equal(error?.code, code, 'expected ' + code + ', got ' + error?.code);
    check(
      !error.message.includes('HIDDEN') && !message(error, 'zh').includes('HIDDEN'),
      'no identifiers in errors'
    );
    check(message(error, 'zh') !== message(error, 'en'), 'bilingual error');
  }
  try {
    const [d, other] = await read([
      dicom({ instance: 1, position: 8, pixels: [2, 1, 0, -1], sequence: true }),
      dicom({ instance: 2, position: 2, implicit: true, sequence: true }),
      dicom({ instance: 3, series: '1.2.4', photo: 'MONOCHROME1' }),
    ]);
    equal(
      [d.kind, d.count, d.window, d.level, d.min, d.max, d.plane],
      ['DICOM', 2, 9, 10, 8, 14, 'sagittal'],
      'DICOM header, signed 12-bit conversion and rescaling'
    );
    equal(await red(d, 0), [80, 143, 207, 255], 'position ordering, implicit little-endian');
    equal(await red(d, 1), [255, 207, 143, 80], 'position ordering, explicit little-endian');
    equal(await red(other, 0), [175, 112, 48, 0], 'inversion and series grouping');
    equal(await red(d, 0, 1, 11), [0, 0, 255, 255], 'window threshold');
    check(!/HIDDEN|1\.2\.3|1\.9\.9/.test(JSON.stringify(d)), 'metadata exclusion');
    await expect('VIEW', () => d.draw(canvas, 2));
    await expect('VIEW', () => d.draw(canvas, 0, 0, 0));
    d.dispose();
    other.dispose();
    await expect('CLOSED', () => d.draw(canvas, 0));
    const [fallback] = await read([
      dicom({ instance: 10, omitPosition: true, bits: 8, pixels: [4, 3, 2, 1] }),
      dicom({ instance: 2, omitPosition: true, bits: 8, pixels: [0, 1, 2, 3] }),
    ]);
    equal(
      [fallback.plane, fallback.count, fallback.min, fallback.max],
      ['unknown', 2, 10, 18],
      '8-bit no orientation'
    );
    equal(await red(fallback, 0), [143, 207, 255, 255], 'instance fallback');
    fallback.dispose();
    for (const [zipped, le] of [
      [false, true],
      [true, true],
      [false, false],
    ]) {
      const [v] = await read([await nifti(zipped, le)]);
      equal(
        [v.kind, v.min, v.max, v.plane, v.count],
        ['NIfTI', -10, 4, 'coronal', 2],
        'NIfTI scaling and sform'
      );
      equal(await red(v, 1), [146, 182, 219, 255], 'NIfTI second frame');
      v.dispose();
    }
    const f = await raster('image/png', '#111111', 2);
    const [pics] = await read([await raster('image/jpeg', '#eeeeee', 10), f]);
    equal([pics.kind, pics.count], ['Image', 2], 'bitmap grouping');
    equal(await red(pics, 0), [17, 17, 17, 17], 'numeric image ordering');
    check((await red(pics, 1))[0] > 230, 'JPEG');
    pics.dispose();
    await expect('CLOSED', () => pics.draw(canvas, 0));
    await expect('EMPTY', () => read([]));
    await expect('LIMIT', () => read(Array(1025).fill(f)));
    await expect('SYNTAX', () => read([dicom({ syntax: '1.2.840.10008.1.2.4.50' })]));
    await expect('DICOM', () => read([dicom({ frames: 2 })]));
    await expect('TRANSFORM', () => read([dicom({ voi: 'SIGMOID' })]));
    await expect('ORDER', () => read([dicom(), dicom()]));
    await expect('BAD_DATA', () => read([dicom().slice(0, -2)]));
    await expect('FORMAT', () => read([f, new File(['<svg/>'], 'HIDDEN.jpg')]));
    await expect('GZIP', () => read([new File([new Uint8Array([31, 139, 0, 0])], 'HIDDEN.gz')]));
    const bad = volume();
    bad.setInt16(40, 4, true);
    bad.setInt16(48, 5, true);
    await expect('NIFTI', () => read([new File([bad], 'HIDDEN.nii')]));
    const huge = volume();
    huge.setInt16(44, 15000, true);
    await expect('LIMIT', () => read([new File([huge], 'HIDDEN.nii')]));
    check(!message(new Error('HIDDEN'), 'en').includes('HIDDEN'), 'unknown error redaction');
    output.textContent = 'PASS · ' + assertions + ' assertions';
    document.body.dataset.result = 'pass';
  } catch (e) {
    output.textContent = 'FAIL · ' + e.message;
    document.body.dataset.result = 'fail';
    throw e;
  }
})();
