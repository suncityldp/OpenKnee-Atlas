const blankSlot = () => ({ series: [], index: 0, marks: new Map(), pin: -1 });
const slots = [blankSlot(), blankSlot()];
function clearSlot(i) {
  for (const s of slots[i].series) s.dispose();
  slots[i] = blankSlot();
  if (section === 'local') {
    slotPanel(i);
    syncDemo();
  }
}
async function loadSlot(i, files, training = false) {
  if (!files.length) return;
  clearSlot(i);
  const slot = slots[i];
  slot.training = training;
  slot.loading = true;
  slotPanel(i);
  syncDemo();
  try {
    const series = await window.KneeImport.read(files);
    if (slots[i] !== slot) {
      series.forEach((s) => s.dispose());
      return;
    }
    slot.series = series;
    changeSeries(slot, 0);
  } catch (error) {
    slot.error = error;
  } finally {
    slot.loading = false;
    if (section === 'local' && slot === slots[i]) {
      slotPanel(i);
      syncDemo();
    }
  }
}
function changeSeries(slot, index) {
  const s = slot.series[index];
  Object.assign(slot, { index, at: Math.floor(s.count / 2), ww: s.window, wc: s.level, pin: -1 });
}
function slotPanel(i) {
  const host = $('slot' + i),
    slot = slots[i],
    s = slot.series[slot.index];
  const title = slot.training
    ? i
      ? tr('教学示例 · 随访', 'Example · follow-up')
      : tr('教学示例 · 初查', 'Example · initial')
    : i
      ? tr('第二次检查', 'Study B')
      : tr('第一次检查', 'Study A');
  host.dataset.state = slot.loading ? 'loading' : slot.error ? 'error' : s ? 'ready' : 'empty';
  host.dataset.series = String(slot.series.length);
  host.dataset.slices = String(slot.series.reduce((n, r) => n + r.count, 0));
  const err = (e) => esc(window.KneeImport.message(e, lang ? 'en' : 'zh'));
  const one = (q) => host.querySelector(q);
  host.innerHTML =
    '<div class="row"><h2>' +
    title +
    '</h2>' +
    (s || slot.loading ? '<button class="quiet clear">' + tr('清除', 'Clear') + '</button>' : '') +
    '</div>';
  if (!s) {
    host.insertAdjacentHTML(
      'beforeend',
      '<div class="upload">' +
        icon('folder', 36) +
        (slot.loading
          ? tr('正在本地解码…', 'Decoding on device…')
          : '<b>' +
            tr('选择一次检查的影像', 'Choose one study') +
            '</b><small>DICOM · NIfTI · JPEG · PNG<br>' +
            tr('支持多选，或拖入文件', 'Select or drop multiple files') +
            '</small>' +
            '<button class="primary pick">' +
            tr('选择文件', 'Choose files') +
            '</button><input type="file" multiple hidden>' +
            (slot.error ? '<span role="alert" class="alert">' + err(slot.error) + '</span>' : '')) +
        '</div>'
    );
    if (slot.loading) {
      one('.clear').onclick = () => (slot.training ? clearBoth() : clearSlot(i));
      return;
    }
    const input = one('input');
    one('.pick').onclick = () => input.click();
    input.onchange = () => {
      const files = Array.from(input.files);
      input.value = '';
      loadSlot(i, files);
    };
    one('.upload').ondragover = (e) => e.preventDefault();
    one('.upload').ondrop = (e) => {
      e.preventDefault();
      loadSlot(i, Array.from(e.dataTransfer.files));
    };
    return;
  }
  host.insertAdjacentHTML(
    'beforeend',
    '<small class="scanCounts">' +
      slot.series.length +
      tr(' 个序列 · 共 ', ' series · ') +
      host.dataset.slices +
      tr(' 张', ' images') +
      '</small>'
  );
  const scalar = s.kind !== 'Image',
    r = reference(localPart);
  const range = Math.max(1e-8, s.max - s.min, s.window);
  const slider = (name, label, min, max, val) =>
    '<div class="controls"><label for="' +
    name +
    i +
    '">' +
    label +
    '</label><input type="range" id="' +
    name +
    i +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="any" value="' +
    val +
    '"></div>';
  host.insertAdjacentHTML(
    'beforeend',
    '<select aria-label="' +
      tr('序列', 'Series') +
      '">' +
      slot.series
        .map(
          (v, n) =>
            '<option data-format="' +
            v.kind +
            '" data-count="' +
            v.count +
            '" value="' +
            n +
            '" ' +
            (slot.index === n ? 'selected' : '') +
            '>' +
            (n + 1) +
            ' · ' +
            v.kind +
            ' · ' +
            v.width +
            ' × ' +
            v.height +
            ' × ' +
            v.count +
            ' · ' +
            planeName(v.plane) +
            '</option>'
        )
        .join('') +
      '</select>' +
      makePlate('scan' + i) +
      '<div role="alert" class="alert"></div>' +
      '<div class="controls"><button class="prev" aria-label="' +
      tr('上一层', 'Previous slice') +
      '">−</button><input class="slice" type="range" min="0" max="' +
      (s.count - 1) +
      '" value="' +
      slot.at +
      '" aria-label="' +
      tr('层号', 'Slice') +
      '"><button class="next" aria-label="' +
      tr('下一层', 'Next slice') +
      '">+</button><output></output></div>' +
      (scalar
        ? slider('ww', tr('窗宽', 'Width'), s.kind === 'DICOM' ? 1 : range * 0.00001, range * 2, slot.ww) +
          slider(
            'wc',
            tr('窗位', 'Level'),
            Math.min(s.min, s.level) - range,
            Math.max(s.max, s.level) + range,
            slot.wc
          ) +
          '<button class="quiet resetWin">' +
          tr('重置窗宽窗位', 'Reset window') +
          '</button>'
        : '') +
      '<div class="tools">' +
      r.marks
        .map(
          (m, n) =>
            '<button data-pin="' +
            n +
            '" title="' +
            esc(m[lang + 2]) +
            '"><i class="badge" style="--dot:' +
            colors[n] +
            '">' +
            (n + 1) +
            '</i>' +
            esc(m[lang + 2]) +
            '</button>'
        )
        .join('') +
      '<button class="undo">' +
      tr('清空本层', 'Clear pins') +
      '</button></div><small class="hint"></small>'
  );
  one('.clear').onclick = () => (slot.training ? clearBoth() : clearSlot(i));
  one('select').onchange = (e) => {
    changeSeries(slot, +e.target.value);
    slotPanel(i);
  };
  const btn = one('.mri'),
    canvas = one('canvas'),
    svg = one('svg');
  btn.classList.add('userpic');
  const key = () => [localPart, slot.index, slot.at].join('/');
  function pins() {
    const set = slot.marks.get(key()) || [];
    svg.innerHTML = markerSvg(set);
    one('.undo').disabled = !set.some(Boolean);
    btn.classList.toggle('pin', slot.pin !== -1);
    one('.hint').textContent =
      slot.pin === -1
        ? tr(
            '选编号后在图上手动定位。直接点图放大。',
            'Select a pin to place it. Otherwise click the image to enlarge.'
          )
        : tr('点击图像放置标记。', 'Click inside the image to place this label.');
    btn.setAttribute('aria-label', one('.hint').textContent);
    host
      .querySelectorAll('[data-pin]')
      .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.pin === slot.pin));
  }
  host.querySelectorAll('[data-pin]').forEach(
    (b) =>
      (b.onclick = () => {
        slot.pin = slot.pin === +b.dataset.pin ? -1 : +b.dataset.pin;
        pins();
      })
  );
  one('.undo').onclick = () => {
    slot.marks.delete(key());
    slot.pin = -1;
    pins();
  };
  const side = Math.max(s.width, s.height),
    w = s.width / side,
    h = s.height / side;
  btn.onclick = (e) => {
    if (slot.pin === -1) {
      dialog(title, '<div class="big">' + makePlate('bigLocal') + keyLine(r.marks) + '</div>');
      const c = $('bigLocal').querySelector('canvas');
      c.width = c.height = canvas.width;
      c.getContext('2d').drawImage(canvas, 0, 0);
      $('bigLocal').querySelector('svg').innerHTML = svg.innerHTML;
      return;
    }
    const rect = btn.getBoundingClientRect(),
      d = Math.min(rect.width, rect.height);
    const x = 0.5 + (e.clientX - rect.left - rect.width / 2) / d,
      y = 0.5 + (e.clientY - rect.top - rect.height / 2) / d;
    if (Math.abs(x - 0.5) > w / 2 || Math.abs(y - 0.5) > h / 2) return;
    const set = slot.marks.get(key()) || [];
    set[slot.pin] = [100 * x, 100 * y];
    slot.marks.set(key(), set);
    slot.pin = -1;
    pins();
  };
  let revision = 0;
  async function paint() {
    const pass = ++revision;
    one('output').value = slot.at + 1 + ' / ' + s.count;
    one('.slice').value = slot.at;
    one('.prev').disabled = !slot.at;
    one('.next').disabled = slot.at >= s.count - 1;
    btn.dataset.ready = '0';
    btn.disabled = true;
    svg.replaceChildren();
    canvas.width = 0;
    try {
      const buf = document.createElement('canvas');
      await s.draw(buf, slot.at, slot.ww, slot.wc);
      if (!btn.isConnected || pass !== revision) return;
      const n = Math.min(side, 2048);
      canvas.width = canvas.height = n;
      canvas.getContext('2d').drawImage(buf, ((1 - w) * n) / 2, ((1 - h) * n) / 2, w * n, h * n);
      one('.alert').textContent = '';
      pins();
      btn.dataset.ready = '1';
      btn.disabled = false;
    } catch (e) {
      if (btn.isConnected && pass === revision) one('.alert').textContent = err(e);
    }
  }
  one('.prev').onclick = () => {
    slot.at--;
    paint();
  };
  one('.next').onclick = () => {
    slot.at++;
    paint();
  };
  one('.slice').oninput = (e) => {
    slot.at = +e.target.value;
    paint();
  };
  if (scalar) {
    for (const k of ['ww', 'wc'])
      one('#' + k + i).oninput = (e) => {
        slot[k] = +e.target.value;
        paint();
      };
    one('.resetWin').onclick = () => {
      slot.ww = s.window;
      slot.wc = s.level;
      slotPanel(i);
    };
  }
  paint();
}
function local() {
  const ref = reference(localPart);
  $('local').innerHTML =
    '<div class="intro"><div><div class="eyebrow">' +
    tr('仅在此浏览器内处理', 'ON THIS DEVICE ONLY') +
    '</div><h1>' +
    tr('导入我的 MRI', 'Import my MRI') +
    '</h1></div>' +
    assistButtons() +
    '</div><div class="importTools"><span>' +
    tr(
      '只需要一次检查就可以开始。如果没有自己的影像，可先用公开病例练习。',
      'One study is enough. No scans yet? Try a public case.'
    ) +
    '</span><div class="flex"><button id="demoFiles">' +
    tr('试用公开片', 'Try example') +
    '</button><button id="clearAll">' +
    tr('清除两次检查', 'Clear both studies') +
    '</button></div></div><div id="demoNotice" hidden></div>' +
    '<div class="rule">' +
    tr(
      '先选左侧结构，再分别找到相近切面。两侧独立翻层，编号由你手动放置。不会自动匹配左右方向、分割或判断伤情。',
      'Choose a reference and find comparable slices. Scroll independently and place the numbered pins yourself. No automatic orientation matching, segmentation or diagnosis.'
    ) +
    '</div>' +
    '<div class="cards"><article class="panel"><select id="refSelect" aria-label="' +
    tr('参考结构', 'Reference anatomy') +
    '">' +
    Object.keys(parts)
      .map(
        (k) =>
          '<option value="' +
          k +
          '" ' +
          (k === localPart ? 'selected' : '') +
          '>' +
          esc(byName(k)) +
          '</option>'
      )
      .join('') +
    '</select>' +
    refCard(ref, tr('MRI 结构参考', 'MRI reference')) +
    '<p>' +
    esc(t(ref.text)) +
    '</p></article><article class="panel" id="slot0"></article><article class="panel" id="slot1"></article></div>' +
    '<p class="source">' +
    tr(
      '支持未压缩单帧小端 DICOM、NIfTI-1（.nii / .nii.gz）、JPEG 和 PNG。每次最多 1,024 个文件或 256 MiB。按原始像素网格显示，不校正物理间距。切换页面保留在内存中，清除或刷新后释放。像素内的姓名等信息不会被自动遮盖。',
      'Single-frame uncompressed little-endian DICOM, NIfTI-1 (.nii / .nii.gz), JPEG and PNG. Each batch is limited to 1,024 files and 256 MiB. Native pixel grid, no spacing correction. Selections stay in memory across tabs in this app until cleared or refreshed. Burned-in identifiers remain visible.'
    ) +
    '</p>';
  $('refSelect').onchange = (e) => {
    localPart = e.target.value;
    slots.forEach((s) => (s.pin = -1));
    local();
  };
  $('clearAll').onclick = clearBoth;
  $('demoFiles').onclick = tryDemo;
  bindHelp();
  syncDemo();
  plate($('refImg'), ref, byName(localPart));
  slotPanel(0);
  slotPanel(1);
}
let previousReference = null;
function clearBoth() {
  clearSlot(0);
  clearSlot(1);
  if (previousReference !== null) {
    localPart = previousReference;
    previousReference = null;
    if (section === 'local') local();
  }
}
function syncDemo() {
  if (!$('demoFiles')) return;
  const demo = slots.some((s) => s.training),
    busy = slots.some((s) => s.loading || s.series.length);
  const study = DATA.cases.find((s) => s.id === 'acl');
  $('demoFiles').disabled = busy;
  $('demoNotice').hidden = !demo;
  $('demoNotice').innerHTML = demo
    ? tr(
        '练习模式使用同一例右膝的两张论文插图。按图中黄色箭头找到韧带，选择 1 后在图上定位。清除示例后再导入自己的影像。',
        'Practice with two published figures of the same right knee. Find the yellow arrow, choose pin 1 and mark the ligament. Clear the example before using your own files.'
      ) +
      ' ' +
      credit(study.source, study.source.figure)
    : '';
  $('clearAll').textContent = demo
    ? tr('退出示例', 'Exit example')
    : tr('清除两次检查', 'Clear both studies');
}
async function tryDemo() {
  if (slots.some((s) => s.loading || s.series.length)) return;
  previousReference = localPart;
  localPart = 'acl';
  local();
  const panels = DATA.cases.find((s) => s.id === 'acl').panels;
  const files = panels.map(
    (p) =>
      new File(
        [Uint8Array.from(atob(DATA.images['case/' + p.file].split(',')[1]), (c) => c.charCodeAt(0))],
        p.file,
        { type: 'image/jpeg' }
      )
  );
  await Promise.all(files.map((f, i) => loadSlot(i, [f], true)));
}
