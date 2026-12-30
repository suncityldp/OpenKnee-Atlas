'use strict';
const { anatomy: parts, refs, sources: papers } = DATA.atlas;
const $ = (id) => document.getElementById(id),
  all = (q) => Array.from(document.querySelectorAll(q));
let lang = 0,
  section = 'atlas',
  part = 'ml',
  study = 0,
  localPart = 'ml',
  match = -1,
  annotate = true;
const tr = (zh, en) => (lang ? en : zh),
  t = (value) => value[lang],
  byName = (k) => t(parts[k].name);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const paths = {
  angle: 'M20 20H3L17 4M13 20a10 10 0 0 0-3-7M18 8a2.6 2.6 0 1 0 5 0 2.6 2.6 0 1 0-5 0',
  pin: 'M6 3h12M8 3v6l-3 4v2h14v-2l-3-4V3M12 15v7',
  eye: 'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  closed: 'M3 4l18 16M8 6q8-3 14 6l-2.5 3M5 8l-3 4q7 10 15 5',
  spin: 'M6 8c-6 2-6 7 0 9s16 0 16-4q0-3-5-5m0 0 2 4m-2-4 5-1M12 4v10',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  play: 'M6 4l13 8-13 8z',
  pause: 'M7 5v14M17 5v14',
  library: 'M4 4h5l3 2 3-2h5v15h-5l-3 2-3-2H4z M12 6v15 M7 9h2 M7 13h2 M15 9h2 M15 13h2',
  agent: 'M4 6h16v14H4z M12 2v4M2 11v4m20-4v4M9 11v2m6-2v2M9 16h6',
  search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  atlas: 'M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
  compare: 'M3 4h7v16H3z M14 4h7v16h-7z',
  motion: 'M3 12h4l3-8 4 16 3-8h4',
  local: 'M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v5m0-9v.3',
  tags: 'M3 4h12l6 8-6 8H3zM8 12h4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  focus: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M9 9h6v6H9z',
  next: 'M4 12h16m-6-6 6 6-6 6',
  folder: 'M3 5h7l2 3h9v12H3zM12 11v6m-3-3h6',
};
const icon = (k, size = 18) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const planeName = (s) =>
  ({ sagittal: tr('矢状位', 'Sagittal'), coronal: tr('冠状位', 'Coronal'), axial: tr('横轴位', 'Axial') })[
    s
  ] || tr('方向未标定', 'Orientation unknown');
const colors = ['#ffc571', '#7be8cd', '#a7c8ff'];
function dialog(title, html) {
  $('dialogTitle').textContent = title;
  $('inside').innerHTML = html;
  if (!$('modal').open) $('modal').showModal();
  $('modal').scrollTop = 0;
}
$('close').onclick = () => $('modal').close();
// The native close event can arrive after another study has already opened.
$('modal').onclose = () => {
  if (!$('modal').open) $('inside').replaceChildren();
};
const link = (url, text) =>
  '<a target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(text) + '</a>';
function credit(s, fig) {
  return link(s.url, s.author + ' · ' + fig) + '　' + link(s.licenseUrl, s.license);
}
function about() {
  const list = [...Object.values(papers), ...[...DATA.cases, ...DATA.lesions].map((v) => v.source)];
  const unique = new Map(list.map((v) => [v.url.split('#')[0], v]));
  dialog(
    tr('来源与隐私', 'Sources & privacy'),
    '<p>' +
      tr(
        '这是一份开源的膝关节教学图谱。补充模型按骨性标志配准。文献病例、导入的影像与图谱未做个体配准。标注由项目整理，方便定位，未经临床验证。',
        'An educational atlas. Supplementary geometry is aligned by bone landmarks. Cases and imports are not registered to the model. Atlas annotations are guides and have not been clinically validated.'
      ) +
      '</p>' +
      '<p>' +
      tr(
        '本地文件在浏览器内存中处理。应用不上传或保存影像，也不负责匿名化。只有点击文献链接时才会访问外部网站。',
        'Local files are read in browser memory. The app does not upload, store or anonymize images. Following a source link opens an external website.'
      ) +
      '</p><hr>' +
      '<h3>' +
      tr('左膝三维数据', '3D left knee') +
      '</h3><p>' +
      link(
        'https://simtk.org/svn/openknee/oks/oks003/Geometry/',
        'Open Knee(s) Development Team · OKS003'
      ) +
      ' · ' +
      link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0') +
      ' · ' +
      tr(
        '基础模型的 14 个结构来自同一公开左膝的 MRI 分割。网格经裁切、简化与接触面修整，几何、光照和动作数据按原许可共享。剖面纹理和运动轨迹为教学示意。屈曲角来自预设动画，侧面参考线不用于测量骨轴。',
        'The 14 base surfaces come from one left knee MRI. Meshes were cropped, simplified and trimmed at contact. Geometry, shading and motion data share the same license. Cut textures and motion are illustrations. The lateral guide depicts preset flexion and cannot measure anatomical axes.'
      ) +
      '</p>' +
      '<h3>' +
      tr('补充结构与连续影像', 'Additional surfaces and series') +
      '</h3><p>' + link('https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html', 'SPL Knee Atlas · Richolt, Jakab & Kikinis') +
      '</p><p>' + tr(
        '爱膝按四骨配准并修整脂肪垫，重建三个方向切片并添加轮廓。后囊范围参照横断面估计，内侧滑膜仅作局部教学示意。',
        'OpenKnee Atlas aligned and trimmed the fat pad using four bones, reformatted three planes and added contours. The posterior capsule is a regional estimate. Its inner lining is schematic.'
      ) + '</p><details><summary>3D Slicer License · Part B</summary><pre>' +
      esc(DATA.splLicense) + '</pre></details><p>' +
      link('https://doi.org/10.5281/zenodo.7034725', 'Barbieri et al. (2022) · Healthy knee qDESS') +
      ' · ' + link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
      ' · ' + tr('选层、重建与灰度转换', 'Selected slices, reformatting and intensity windowing') +
      '</p><p>' +
      link('https://doi.org/10.17632/425fcppvkn.1', 'Daniel Gut (2022) · Knee and sacroiliac joints MRI scans') +
      ' · ' + link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
      ' · ' + tr('选层与灰度转换', 'Selected slices and intensity windowing') + '</p><h3>' +
      tr('同步影像来源', 'Paired series credits') + '</h3><p>' +
      tr('病例经选层、裁切、缩放，部分水平镜像。教学指针与图注由项目添加。骨关节炎序列改编沿用 CC BY-SA 4.0。',
        'Case panels were selected, cropped, resized and sometimes mirrored. The atlas adds pointers and notes. The OA adaptation retains CC BY-SA 4.0.') +
      '</p><ul>' + DATA.paired.map(s => '<li>' + esc(t(s.title)) + ' · ' + credit(s.source, s.figure) + '</li>').join('') +
      '</ul><h3>' + tr('影像及病例', 'Images & cases') +
      '</h3><p>' +
      tr(
        '文献例图按窗口显示。引线、译文和说明由爱膝贡献者添加，原图许可随条目列出。',
        'Figures shown through viewports. Overlays, translations and notes by OpenKnee Atlas contributors. See license per source.'
      ) +
      '</p><ul>' +
      [...unique.values()]
        .map(
          (s) =>
            '<li>' +
            link(s.url, s.title) +
            '<br>' +
            esc(s.author) +
            ' · ' +
            link(s.licenseUrl, s.license) +
            '</li>'
        )
        .join('') +
      '</ul><hr><details><summary>爱膝 · OpenKnee Atlas · MIT · v0.8.0</summary><pre>' +
      esc(DATA.license) +
      '</pre></details><details><summary>Three.js r160 · MIT</summary><pre>' +
      esc(DATA.threeLicense) +
      '</pre></details>'
  );
}
const cache = new Map();
function fetchImage(file) {
  if (!cache.has(file)) {
    const img = new Image();
    img.src = DATA.images[file];
    cache.set(
      file,
      img.decode().then(() => img)
    );
  }
  return cache.get(file);
}
const keyLine = (marks) =>
  '<div class="key">' +
  marks
    .map(
      (p, i) =>
        '<span><i style="--dot:' + colors[i] + '">' + (i + 1) + '</i>' + esc(p[2 + lang]) + '</span>'
    )
    .join('') +
  '</div>';
function markerSvg(marks, focus = -1) {
  return marks
    .map(([x, y], i) => {
      if (focus !== -1 && focus !== i) return '';
      const endX = x < 50 ? 9 : 91;
      // Keep the vertical order within each margin, independent of numeric ID.
      const group = marks.filter((p) => p && p[0] < 50 === x < 50).sort((a, b) => a[1] - b[1]);
      const rank = group.indexOf(marks[i]);
      const endY =
        group.length === 1
          ? Math.max(13, Math.min(87, y + (y < 50 ? -19 : 19)))
          : 16 + (68 * rank) / (group.length - 1);
      const dx = endX - x,
        dy = endY - y,
        d = Math.hypot(dx, dy) || 1;
      const path = 'M' + (x + (dx * 1.5) / d) + ' ' + (y + (dy * 1.5) / d) + ' L' + endX + ' ' + endY;
      return (
        '<g fill="none" stroke="' +
        colors[i] +
        '"><path d="' +
        path +
        '" stroke="#09141a" stroke-width="1.05"/><path d="' +
        path +
        '" stroke-width=".48"/><circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="1.42" stroke="#06121c" stroke-width="1.3"/><circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="1.42" stroke-width=".66"/><circle cx="' +
        endX +
        '" cy="' +
        endY +
        '" r="4.15" fill="' +
        colors[i] +
        '" stroke="#08171e" stroke-width=".72"/><text x="' +
        endX +
        '" y="' +
        (endY + 1.55) +
        '" font-size="4.7" text-anchor="middle" font-weight="700" stroke="none" fill="#0b232c">' +
        (i + 1) +
        '</text></g>'
      );
    })
    .join('');
}
function makePlate(id) {
  return (
    '<button type="button" class="mri" id="' +
    id +
    '" aria-label="' +
    tr('放大影像', 'Enlarge image') +
    '"><canvas></canvas><svg aria-hidden="true" viewBox="0 0 100 100"></svg></button>'
  );
}
async function plate(host, item, title, focus = -1, show = true, enlarge = true, size = 850) {
  host.querySelector('svg').innerHTML = show ? markerSvg(item.marks, focus) : '';
  host.dataset.ready = '0';
  const img = await fetchImage(item.file);
  if (!host.isConnected) return;
  const canvas = host.querySelector('canvas'),
    [x, y, w, h] = item.box;
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > img.naturalWidth || y + h > img.naturalHeight)
    throw Error('Invalid figure viewport ' + item.file);
  const side = Math.max(w, h),
    padX = (side - w) / 2,
    padY = (side - h) / 2;
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(
    img,
    x,
    y,
    w,
    h,
    (size * padX) / side,
    (size * padY) / side,
    (size * w) / side,
    (size * h) / side
  );
  const adjusted = item.marks.map(([a, b, ...rest]) => [
    (a * w + 100 * padX) / side,
    (b * h + 100 * padY) / side,
    ...rest,
  ]);
  host.querySelector('svg').innerHTML = show ? markerSvg(adjusted, focus) : '';
  host.dataset.ready = '1';
  if (enlarge)
    host.onclick = () => {
      dialog(
        title,
        '<div class="big">' +
          makePlate('large') +
          keyLine(item.marks) +
          '<p>' +
          esc(t(item.text)) +
          '</p><button id="bigToggle">' +
          tr('切换标注', 'Toggle labels') +
          '</button></div>'
      );
      let visible = show;
      const draw = () => plate($('large'), item, title, focus, visible, false);
      $('bigToggle').onclick = () => {
        visible = !visible;
        draw();
      };
      draw();
    };
}
function reference(id, studyView = false) {
  const m = studyView && id === 'ml' ? DATA.atlas.coronalMeniscus : refs[id];
  const source = papers[m.src];
  return { ...m, file: 'refs/' + source.file, source, text: m.text || parts[id].desc };
}
function refCard(r, caption) {
  return (
    '<div class="row"><h3>' +
    caption +
    '</h3><small>' +
    planeName(r.plane) +
    '</small></div>' +
    makePlate('refImg') +
    keyLine(r.marks) +
    '<div class="figurelabel">' +
    credit(r.source, r.fig) +
    '</div>'
  );
}
function caseReady(id) {
  return DATA.cases.some((s) => s.id === id);
}
function detail() {
  const p = parts[part],
    r = reference(part);
  $('detail').innerHTML =
    '<div class="detailBody"><div class="eyebrow">' +
    esc(p.name[1]) +
    '</div><h2>' +
    esc(byName(part)) +
    '</h2><p>' +
    esc(t(p.desc)) +
    '</p><div class="quick">' +
    '<button class="launch primary" id="toLibrary">' +
    icon('library') +
    tr('相关伤情', 'Injuries') +
    '</button>' +
    '<button class="launch" id="toMotion">' +
    icon('motion') +
    (p.group === 4 ? tr('关联骨运动', 'Bone motion') : tr('跟踪运动', 'Track motion')) +
    '</button>' +
    (caseReady(part)
      ? '<button class="launch" id="toStudy">' +
        icon('compare') +
        tr('双期病例', 'Case visits') +
        '</button>'
      : '') +
    '<button class="launch" id="toLocal">' +
    icon('local') +
    tr('我的影像', 'My scans') +
    '</button></div></div><hr><div>' +
    refCard(r, tr('MRI 结构参考', 'MRI reference')) +
    '<p class="scanNote">' +
    (p.group === 5 ? (part === 'fat'
      ? tr('SPL 原始 MRI 重建，与脂肪垫同源。点图放大。', 'SPL reformat from the fat pad source. Click to enlarge.')
      : tr('SPL 重建横断面。仅标位置，无法分辨滑膜边界。', 'SPL axial reformat. The lining is not separately resolved.'))
      : tr('参考片与模型取自不同个体。点图放大。', 'Different subject from the model. Click to enlarge.')) +
    '</p></div>';
  $('toMotion').onclick = () => {
    const followGlide = display === 'glide';
    requestedFocus = targetKey();
    go('motion');
    if (followGlide) changeMode('glide');
  };
  plate($('refImg'), r, byName(part));
  if ($('toLibrary')) $('toLibrary').onclick = () => fromStructure(part);
  if ($('toStudy'))
    $('toStudy').onclick = () => {
      study = DATA.cases.findIndex((s) => s.id === part);
      go('compare');
    };
  $('toLocal').onclick = () => {
    localPart = part;
    go('local');
  };
}
function studies() {
  const data = DATA.cases[study],
    ref = reference(data.id, true),
    items = [ref, ...data.panels.map((p) => ({ ...p, file: 'case/' + p.file }))];
  const side =
    {
      right: tr('右膝', 'Right knee'),
      left: tr('左膝', 'Left knee'),
      unknown: tr('侧别未注明', 'Side unspecified'),
    }[data.side] || tr('病例', 'Case');
  const titles = [tr('文献结构参考', 'Reference'), tr('初查', 'First study'), tr('随访', 'Follow-up')];
  $('studies').innerHTML =
    '<div class="intro"><div><div class="eyebrow">' +
    tr('公开病例 · ', 'Public case · ') +
    side +
    '</div><h1>' +
    esc(t(data.title)) +
    '</h1></div><div class="topics">' +
    DATA.cases
      .map(
        (v, i) =>
          '<button data-case="' +
          i +
          '" aria-pressed="' +
          (i === study) +
          '">' +
          esc(byName(v.id)) +
          '</button>'
      )
      .join('') +
    '</div></div>' +
    '<div class="rule">' +
    esc(t(data.summary)) +
    '</div><div class="row"><div class="flex">' +
    [tr('全部结构', 'All labels'), ...ref.marks.map((a) => a[2 + lang])]
      .map(
        (v, i) =>
          '<button data-focus="' +
          (i - 1) +
          '" aria-pressed="' +
          (match === i - 1 && annotate) +
          '">' +
          (i ? '<i class="badge" style="--dot:' + colors[i - 1] + '">' + i + '</i>' : '') +
          esc(v) +
          '</button>'
      )
      .join('') +
    '</div><button id="showmarks">' +
    (annotate ? tr('隐藏标注', 'Hide labels') : tr('显示标注', 'Show labels')) +
    '</button></div>' +
    '<div class="cards">' +
    items
      .map(
        (v, i) =>
          '<article class="panel"><div class="row"><h2>' +
          titles[i] +
          '</h2><span class="time">' +
          esc(i ? t(v.time) : planeName(v.plane)) +
          '</span></div>' +
          makePlate('frame' + i) +
          keyLine(v.marks) +
          '<p>' +
          esc(t(v.text)) +
          '</p></article>'
      )
      .join('') +
    '</div>' +
    '<div class="source">' +
    tr(
      '参考图与病例来自不同个体，层面与序列可能不同。编号只提示结构所在区域。病例未用于生成三维标本。',
      'Reference and case are different subjects. Planes and sequences may differ. Pins are approximate. The 3D specimen is independent of the case.'
    ) +
    '<br>' +
    tr('参考图　', 'Reference　') +
    credit(ref.source, ref.fig) +
    '　 ·　' +
    tr('病例　', 'Case　') +
    credit(data.source, data.source.figure) +
    '</div>';
  items.forEach((v, i) => plate($('frame' + i), v, titles[i], match, annotate));
  all('[data-case]').forEach(
    (b) =>
      (b.onclick = () => {
        study = Number(b.dataset.case);
        match = -1;
        annotate = true;
        studies();
      })
  );
  all('[data-focus]').forEach(
    (b) =>
      (b.onclick = () => {
        match = Number(b.dataset.focus);
        annotate = true;
        studies();
      })
  );
  $('showmarks').onclick = () => {
    annotate = !annotate;
    studies();
  };
}
