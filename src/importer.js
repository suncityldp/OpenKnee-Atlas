// OpenKnee Atlas · local-only reader. No storage, telemetry, URLs, or remote codecs.
(function (global) {
  'use strict';
  const MAX_FILES = 1024,
    MAX_BYTES = 256 * 1024 * 1024;
  const MAX_SIDE = 8192,
    MAX_FRAME = 16777216,
    MAX_VOXELS = 67108864;
  const errors = {
    EMPTY: ['请选择本地影像文件。', 'Select local image files.'],
    LIMIT: [
      '超过本地读取上限。请减少文件数或选择较小的序列。',
      'Import limit exceeded. Select fewer files or a smaller series.',
    ],
    FORMAT: [
      '只支持标准 DICOM 文件、NIfTI-1 单文件、PNG 或 JPEG。请移除目录索引及其他文件。',
      'Select DICOM Part 10, single-file NIfTI-1, PNG or JPEG. Remove index files and unrelated files.',
    ],
    READ: ['无法读取所选文件。请重新选择。', 'Could not read the selection. Select the files again.'],
    BAD_DATA: ['文件不完整，或影像头与像素数据不匹配。', 'Truncated file or inconsistent image data.'],
    SYNTAX: [
      '仅支持未压缩的小端 DICOM。请导出未压缩序列。',
      'Only uncompressed little-endian DICOM is supported.',
    ],
    DICOM: [
      '请选择带序列标识的单帧、8 或 16 位灰度 DICOM。',
      'Choose single-frame 8- or 16-bit grayscale DICOM with a series UID.',
    ],
    ORDER: [
      '同一序列的方位、尺寸或层序不一致。请选择单一采集序列。',
      'Inconsistent geometry or ambiguous slice order. Select one acquisition.',
    ],
    TRANSFORM: [
      '不支持此 DICOM 像素变换或查找表。',
      'Unsupported DICOM pixel transformation or lookup table.',
    ],
    NIFTI: [
      '请选择单文件 NIfTI-1 二维或三维标量影像，不支持多时间点或彩色数据。',
      'Use a 2D or 3D scalar NIfTI-1 file without time series or RGB data.',
    ],
    GZIP: [
      '无法解压。请检查文件或先在本地解压为 .nii。',
      'Cannot decompress the volume. Check the file or decompress it locally to .nii.',
    ],
    IMAGE: ['无法解码此图像。请使用静态 PNG 或 JPEG。', 'Image decode failed. Use a still PNG or JPEG.'],
    VIEW: ['无效的层号、窗宽或窗位。', 'Invalid slice, window width, or level.'],
    CLOSED: ['影像已释放，请重新选择。', 'Study closed. Select the files again.'],
  };
  class ImportError extends Error {
    constructor(code) {
      super(errors[code][1]);
      this.name = 'KneeImportError';
      this.code = code;
    }
  }
  function fail(code) {
    throw new ImportError(code);
  }
  function message(error, lang = 'zh') {
    const key = error instanceof ImportError ? error.code : 'READ';
    return errors[key][lang === 'en' ? 1 : 0];
  }
  const corrupt = () => fail('BAD_DATA');
  function checkVolume(width, height, count, budget) {
    if (![width, height, count].every((v) => Number.isInteger(v) && v > 0)) corrupt();
    const size = width * height;
    budget.voxels += size * count;
    if (
      width > MAX_SIDE ||
      height > MAX_SIDE ||
      count > 8192 ||
      size > MAX_FRAME ||
      budget.voxels > MAX_VOXELS
    )
      fail('LIMIT');
  }
  function normal([a, b, c, d, e, f]) {
    const vec = [b * f - c * e, c * d - a * f, a * e - b * d];
    const length = Math.hypot(...vec);
    if (!Number.isFinite(length) || length < 1e-8) corrupt();
    return vec.map((n) => n / length);
  }
  function planeOf(vec) {
    if (!vec) return 'unknown';
    const index = vec.findIndex((n) => Math.abs(n) >= 0.87);
    return ['sagittal', 'coronal', 'axial'][index] || 'unknown';
  }

  // Retain pixel buffers and their display geometry only. Discard source headers.
  function scalarSeries(kind, width, height, plane, frames, invert = false, voi = null) {
    let min = Infinity,
      max = -Infinity;
    for (const { pixels } of frames) {
      for (const n of pixels) {
        if (!Number.isFinite(n)) corrupt();
        if (n < min) min = n;
        if (n > max) max = n;
      }
    }
    const linear = kind === 'DICOM';
    const span = voi ? voi[0] : Math.max(linear ? 1 : 1e-10, max - min + (linear ? 1 : 0));
    const center = voi ? voi[1] : (min + max + (linear ? 1 : 0)) / 2;
    const count = frames.length;
    return {
      kind,
      width,
      height,
      count,
      plane,
      min,
      max,
      window: span,
      level: center,
      async draw(canvas, index, ww = span, wc = center) {
        if (!frames.length) fail('CLOSED');
        if (
          !Number.isInteger(index) ||
          index < 0 ||
          index >= count ||
          !Number.isFinite(ww) ||
          !Number.isFinite(wc) ||
          ww <= 0
        )
          fail('VIEW');
        const src = frames[index].pixels;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const image = ctx.createImageData(width, height);
        // PS3.3 C.11.2 LINEAR: the smallest window is a step at WC - 0.5.
        const range = linear ? Math.max(0, ww - 1) : ww;
        const midpoint = linear ? wc - 0.5 : wc;
        for (let i = 0, j = 0; i < src.length; i++, j += 4) {
          const grey = range ? ((src[i] - midpoint) / range + 0.5) * 255 : src[i] > midpoint ? 255 : 0;
          image.data[j] = image.data[j + 1] = image.data[j + 2] = invert ? 255 - grey : grey;
          image.data[j + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
      },
      dispose() {
        frames.length = 0;
      },
    };
  }

  const shortVR = new Set('AE AS AT CS DA DS DT FL FD IS LO LT PN SH SL SS ST TM UI UL US'.split(' '));
  const fields = new Set([
    0x0020000d, 0x0020000e, 0x00200013, 0x00200032, 0x00200037, 0x00200100, 0x00180086, 0x00280002,
    0x00280004, 0x00280008, 0x00280010, 0x00280011, 0x00280100, 0x00280101, 0x00280102, 0x00280103,
    0x00281050, 0x00281051, 0x00281052, 0x00281053, 0x00281056, 0x00280030, 0x20500020,
  ]);
  function dicom(view, budget) {
    const u16 = (n) => view.getUint16(n, true),
      u32 = (n) => view.getUint32(n, true);
    const values = new Map();
    const end = view.byteLength;
    let steps = 0;
    function element(offset, explicit) {
      if (offset + 8 > end || ++steps > 200000) corrupt();
      const group = u16(offset);
      const tag = group * 65536 + u16(offset + 2);
      let length = u32(offset + 4),
        data = offset + 8;
      if (explicit && group !== 0xfffe) {
        const vr = String.fromCharCode(view.getUint8(offset + 4), view.getUint8(offset + 5));
        if (!/^[A-Z]{2}$/.test(vr)) corrupt();
        if (shortVR.has(vr)) length = u16(offset + 6);
        else {
          if (data + 4 > end) corrupt();
          length = u32(data);
          data += 4;
        }
      }
      if (length !== 0xffffffff && data + length > end) corrupt();
      return { tag, data, length };
    }
    // Undefined-length SQ/items are containers, never a source of top-level image tags.
    function skip(offset, explicit, until, depth) {
      if (depth > 24) fail('LIMIT');
      while (offset < end) {
        const { tag, data, length } = element(offset, explicit);
        if (tag === until && length === 0) return data;
        if (tag === 0xfffee00d || tag === 0xfffee0dd) corrupt();
        offset =
          length === 0xffffffff
            ? skip(data, explicit, tag === 0xfffee000 ? 0xfffee00d : 0xfffee0dd, depth + 1)
            : data + length;
      }
      corrupt();
    }
    let p = 132,
      uid = '',
      payload;
    const str = ({ data, length }) => {
      if (length > 8192 || data + length > end) corrupt();
      return new TextDecoder('ascii')
        .decode(new Uint8Array(view.buffer, data, length))
        .replace(/\0+$/, '')
        .trim();
    };
    while (p + 8 <= end && u16(p) === 2) {
      const e = element(p, true);
      if (e.length === 0xffffffff) corrupt();
      if (e.tag === 0x00020010) uid = str(e);
      p = e.data + e.length;
    }
    const explicit = uid === '1.2.840.10008.1.2.1';
    if (!explicit && uid !== '1.2.840.10008.1.2') fail('SYNTAX');
    while (p < end) {
      const e = element(p, explicit);
      if (e.tag === 0x7fe00010) {
        payload = e;
        break;
      }
      if (e.tag === 0x00283000 || e.tag === 0x00283010 || e.tag === 0x20500010) fail('TRANSFORM');
      if (fields.has(e.tag)) {
        if (values.has(e.tag) || e.length === 0xffffffff) corrupt();
        values.set(e.tag, e);
      }
      p = e.length === 0xffffffff ? skip(e.data, explicit, 0xfffee0dd, 1) : e.data + e.length;
    }
    if (!payload || payload.length === 0xffffffff) fail('DICOM');
    function us(tag) {
      const e = values.get(tag);
      if (!e || e.length !== 2) fail('DICOM');
      return u16(e.data);
    }
    const text = (tag) => (values.has(tag) ? str(values.get(tag)) : '');
    function number(tag, fallback) {
      const v = text(tag).split('\\')[0].trim();
      if (!v) return fallback;
      if (!Number.isFinite(+v)) corrupt();
      return +v;
    }
    function vector(tag, size) {
      const raw = text(tag);
      if (!raw) return null;
      const v = raw.split('\\');
      if (v.length !== size || v.some((s) => !s.trim() || !Number.isFinite(+s))) corrupt();
      return v.map(Number);
    }
    const width = us(0x00280011),
      height = us(0x00280010);
    const bits = us(0x00280100),
      stored = us(0x00280101),
      high = us(0x00280102),
      signed = us(0x00280103);
    const photo = text(0x00280004),
      series = text(0x0020000e);
    if (
      !series ||
      us(0x00280002) !== 1 ||
      number(0x00280008, 1) !== 1 ||
      !['MONOCHROME1', 'MONOCHROME2'].includes(photo) ||
      ![8, 16].includes(bits) ||
      !stored ||
      stored > bits ||
      high < stored - 1 ||
      high >= bits ||
      signed > 1
    )
      fail('DICOM');
    const slope = number(0x00281053, 1),
      intercept = number(0x00281052, 0);
    const ww = number(0x00281051, null),
      wc = number(0x00281050, null);
    if (
      !slope ||
      !['', 'LINEAR'].includes(text(0x00281056)) ||
      !['', 'IDENTITY', 'INVERSE'].includes(text(0x20500020))
    )
      fail('TRANSFORM');
    if (ww != null && ww < 1) corrupt();
    checkVolume(width, height, 1, budget);
    const size = width * height,
      bytes = (size * bits) / 8;
    if (payload.length !== bytes + (bytes % 2)) corrupt();
    const pixels = new Float32Array(size),
      mask = (1 << stored) - 1,
      shift = high + 1 - stored;
    for (let i = 0; i < size; i++) {
      const raw = bits === 16 ? u16(payload.data + i * 2) : view.getUint8(payload.data + i);
      let n = (raw >>> shift) & mask;
      if (signed && n >= 1 << (stored - 1)) n -= 1 << stored;
      pixels[i] = n * slope + intercept;
    }
    const iop = vector(0x00200037, 6),
      pos = vector(0x00200032, 3);
    const spacing = vector(0x00280030, 2);
    const order = number(0x00200013, null);
    const group = JSON.stringify([text(0x0020000d), series, text(0x00180086), text(0x00200100)]);
    const invert = photo === 'MONOCHROME1';
    return {
      group,
      pixels,
      iop,
      pos,
      order,
      spacing,
      width,
      height,
      invert,
      voi: ww != null && wc != null ? [ww, wc] : null,
    };
  }
  function dicomSeries(rows) {
    const first = rows[0];
    const same = (a, b) => a === b || (a && b && a.every((v, i) => Math.abs(v - b[i]) < 0.001));
    if (
      rows.some(
        (r) =>
          r.width !== first.width ||
          r.height !== first.height ||
          r.invert !== first.invert ||
          !same(r.iop, first.iop) ||
          !same(r.spacing, first.spacing)
      )
    )
      fail('ORDER');
    const norm = first.iop ? normal(first.iop) : null;
    if (rows.length > 1) {
      if (norm && rows.every((r) => r.pos)) {
        for (const row of rows) row.order = norm.reduce((v, x, i) => v + x * row.pos[i], 0);
      }
      if (rows.some((r) => !Number.isFinite(r.order))) fail('ORDER');
      rows.sort((a, b) => a.order - b.order);
      if (rows.some((r, i) => i && Math.abs(r.order - rows[i - 1].order) < 1e-5)) fail('ORDER');
    }
    return scalarSeries(
      'DICOM',
      first.width,
      first.height,
      planeOf(norm),
      rows.map(({ pixels }) => ({ pixels })),
      first.invert,
      rows[0].voi
    );
  }

  const types = {
    2: [1, 'getUint8'],
    4: [2, 'getInt16'],
    8: [4, 'getInt32'],
    16: [4, 'getFloat32'],
    64: [8, 'getFloat64'],
    256: [1, 'getInt8'],
    512: [2, 'getUint16'],
    768: [4, 'getUint32'],
  };
  function nifti(view, budget) {
    if (view.byteLength < 352 || view.getUint32(344, false) !== 0x6e2b3100) fail('NIFTI');
    const le = view.getInt32(0, true) === 348;
    if (!le && view.getInt32(0, false) !== 348) fail('NIFTI');
    const i16 = (i) => view.getInt16(i, le),
      f32 = (i) => view.getFloat32(i, le);
    const dim = i16(40),
      width = i16(42),
      height = i16(44),
      count = dim === 2 ? 1 : i16(46);
    if (dim < 2 || dim > 7 || !types[i16(70)]) fail('NIFTI');
    for (let i = 4; i <= dim; i++) if (i16(40 + i * 2) !== 1) fail('NIFTI');
    checkVolume(width, height, count, budget);
    const [bytes, method] = types[i16(70)],
      offset = f32(108),
      size = width * height;
    if (
      i16(72) !== bytes * 8 ||
      !Number.isInteger(offset) ||
      offset < 352 ||
      offset + size * count * bytes > view.byteLength
    )
      corrupt();
    const rawSlope = f32(112);
    // Some exporters write NaN or zero for an unspecified scaling transform.
    const useScale = Number.isFinite(rawSlope) && rawSlope !== 0;
    const slope = useScale ? rawSlope : 1,
      intercept = useScale ? f32(116) : 0;
    let norm = null;
    if (i16(254) > 0) {
      norm = normal([f32(280), f32(296), f32(312), f32(284), f32(300), f32(316)]);
    } else if (i16(252) > 0) {
      const b = f32(256),
        c = f32(260),
        d = f32(264),
        aa = 1 - b * b - c * c - d * d;
      if (!Number.isFinite(aa) || aa < -0.0001) corrupt();
      const a = Math.sqrt(Math.max(0, aa));
      norm = [2 * (b * d + a * c), 2 * (c * d - a * b), aa + d * d - b * b - c * c];
    }
    const frames = [];
    let pos = offset;
    for (let z = 0; z < count; z++) {
      const pixels = new Float32Array(size);
      for (let i = 0; i < size; i++, pos += bytes) pixels[i] = view[method](pos, le) * slope + intercept;
      frames.push({ pixels });
    }
    return scalarSeries('NIfTI', width, height, planeOf(norm), frames);
  }

  // Inspect dimensions before allocating a decoder. Never pass an SVG or a URL to an image element.
  function imageShape(view, png) {
    const end = view.byteLength;
    if (png) {
      if (
        end < 33 ||
        view.getUint32(4) !== 0x0d0a1a0a ||
        view.getUint32(8) !== 13 ||
        view.getUint32(12) !== 0x49484452
      )
        fail('IMAGE');
      let p = 33;
      while (p + 12 <= end) {
        const code = view.getUint32(p + 4);
        if (code === 0x6163544c) fail('IMAGE'); // Animated PNG
        if (code === 0x49444154) break;
        p += 12 + view.getUint32(p);
      }
      return [view.getUint32(16), view.getUint32(20)];
    }
    let p = 2;
    while (p + 4 <= end) {
      if (view.getUint8(p++) !== 0xff) fail('IMAGE');
      while (p < end && view.getUint8(p) === 0xff) p++;
      if (p + 3 > end) break;
      const code = view.getUint8(p++),
        length = view.getUint16(p);
      if (length < 2 || p + length > end || code === 0xda) break;
      if ([0xc0, 0xc1, 0xc2].includes(code) && length >= 8)
        return [view.getUint16(p + 5), view.getUint16(p + 3)];
      p += length;
    }
    fail('IMAGE');
  }
  function imageSeries(images) {
    const width = images[0].width,
      height = images[0].height,
      count = images.length;
    return {
      kind: 'Image',
      width,
      height,
      count,
      plane: 'unknown',
      window: 256,
      level: 128,
      min: 0,
      max: 255,
      async draw(canvas, index) {
        if (!images.length) fail('CLOSED');
        if (!Number.isInteger(index) || index < 0 || index >= count) fail('VIEW');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(images[index], 0, 0);
      },
      dispose() {
        for (const image of images) image.close();
        images.length = 0;
      },
    };
  }
  async function unpack(file, limit) {
    if (typeof DecompressionStream === 'undefined') fail('GZIP');
    const stream = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await stream.read();
        if (done) break;
        total += value.byteLength;
        if (total > limit) {
          await stream.cancel().catch(() => {});
          fail('LIMIT');
        }
        chunks.push(value);
      }
    } catch (error) {
      if (error instanceof ImportError) throw error;
      fail('GZIP');
    } finally {
      stream.releaseLock();
    }
    const dst = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      dst.set(chunk, offset);
      offset += chunk.length;
    }
    return dst.buffer;
  }
  async function read(selection) {
    const files = Array.from(selection || []);
    if (!files.length) fail('EMPTY');
    if (files.length > MAX_FILES || files.reduce((sum, f) => sum + f.size, 0) > MAX_BYTES) fail('LIMIT');
    const budget = { bytes: 0, voxels: 0 };
    const groups = new Map(),
      bitmaps = new Map(),
      result = [];
    try {
      // Stable numeric sorting for exported screenshots. DICOM has its own geometry-based ordering.
      const collator = new Intl.Collator('en', { numeric: true });
      files.sort((a, b) => collator.compare(a.name, b.name));
      for (const file of files) {
        if (!file.size) corrupt();
        const header = new DataView(await file.slice(0, 352).arrayBuffer());
        const n = header.byteLength;
        const compressed = n >= 2 && header.getUint16(0) === 0x1f8b;
        if (!compressed && budget.bytes + file.size > MAX_BYTES) fail('LIMIT');
        const buffer = compressed ? await unpack(file, MAX_BYTES - budget.bytes) : await file.arrayBuffer();
        budget.bytes += buffer.byteLength;
        const v = new DataView(buffer);
        if (compressed || (n >= 348 && v.getUint32(344) === 0x6e2b3100)) {
          result.push(nifti(v, budget));
        } else if (n >= 132 && v.getUint32(128) === 0x4449434d) {
          const row = dicom(v, budget);
          if (!groups.has(row.group)) groups.set(row.group, []);
          groups.get(row.group).push(row);
        } else if (n >= 4 && (v.getUint32(0) === 0x89504e47 || v.getUint16(0) === 0xffd8)) {
          const png = v.getUint32(0) === 0x89504e47;
          const [width, height] = imageShape(v, png);
          checkVolume(width, height, 1, budget);
          let bitmap;
          try {
            bitmap = await createImageBitmap(
              new Blob([buffer], { type: png ? 'image/png' : 'image/jpeg' })
            );
          } catch {
            fail('IMAGE');
          }
          const key = bitmap.width + 'x' + bitmap.height;
          if (!bitmaps.has(key)) bitmaps.set(key, []);
          bitmaps.get(key).push(bitmap);
          if (width * height !== bitmap.height * bitmap.width) fail('IMAGE');
        } else fail('FORMAT');
      }
      for (const rows of groups.values()) result.push(dicomSeries(rows));
      for (const images of bitmaps.values()) result.push(imageSeries(images));
      return result;
    } catch (error) {
      for (const images of bitmaps.values()) for (const image of images) image.close();
      for (const series of result) series.dispose();
      if (error instanceof ImportError) throw error;
      fail('READ');
    }
  }
  global.KneeImport = Object.freeze({ read, message });
})(window);
