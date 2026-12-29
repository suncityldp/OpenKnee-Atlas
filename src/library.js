const chapterNames = {
  全部: 'All',
  韧带: 'Ligaments',
  半月板: 'Menisci',
  骨与软骨: 'Bone & cartilage',
  髌股关节: 'Patellofemoral',
  滑膜与积液: 'Synovium & fluid',
};
const chapter = (k) => tr(k, chapterNames[k]);
const caseNames = {
  acl: ['前交叉韧带完全撕裂', 'Complete ACL tear'],
  cartPatella: ['髌骨软骨全层裂隙', 'Full-thickness patellar cartilage fissure'],
  ml: ['外侧半月板形态与信号改变', 'Lateral meniscus signal and shape changes'],
  marrow: ['股骨髁骨髓水肿', 'Femoral bone marrow edema'],
};
const pairs = DATA.cases.map((c, i) => ({
  ...c.panels[0],
  id: c.id,
  part: c.id,
  caseNo: i,
  title: caseNames[c.id],
  plane: reference(c.id, true).plane,
  source: c.source,
  file: 'case/' + c.panels[0].file,
}));
const examples = [...pairs, ...DATA.lesions.map((a) => ({ ...a, file: 'lesions/' + a.file }))];
const entryList = DATA.topics.profiles.flatMap((profile) =>
  profile.keys.map((id) => {
    const e = examples.find((a) => a.id === id);
    const terms = [
      ...e.title,
      ...parts[e.part].name,
      profile.terms,
      ...profile.caution,
      profile.group,
      chapterNames[profile.group],
      ...profile.symptoms,
      ...e.text,
      ...e.marks.map((v) => v.slice(2).join(' ')),
    ];
    return { ...e, profile, index: terms.join(' ').toLowerCase() };
  })
);
let onlyPairs = '';
let chosen = 'acl',
  category = '全部',
  query = '',
  relate = '',
  showPins = true;
function resetLibrary() {
  onlyPairs = '';
  chosen = 'acl';
  category = '全部';
  query = '';
  relate = '';
  showPins = true;
}
function fromStructure(id) {
  resetLibrary();
  relate = id;
  const entry =
    entryList.find((e) => e.part === id) || entryList.find((e) => e.profile.related.includes(id));
  if (entry) chosen = entry.id;
  go('library');
}
function matchEntries() {
  const tokens = query.toLowerCase().trim().split(/\s+/);
  return entryList.filter(
    (e) =>
      (!onlyPairs || (onlyPairs === 'direct' ? directPair(e.id) : directPair(e.id)?.sampling === 'serial')) &&
      (category === '全部' || category === e.profile.group) &&
      (!relate || e.part === relate || e.profile.related.includes(relate)) &&
      tokens.every((q) => e.index.includes(q))
  );
}
function library() {
  $('library').innerHTML =
    '<div class="libTop"><div><h1>' +
    tr('膝关节伤情库', 'Knee injury library') +
    '</h1><p>' +
    tr(
      '没有自己的 MRI 也能查。按部位、症状或报告用语找公开影像。',
      'Explore public MRI examples by structure, symptom or report term. No scan needed.'
    ) +
    '</p></div>' +
    assistButtons() +
    '</div>' +
    '<div class="libraryLayout"><aside class="indexPanel"><div class="searchPanel"><label>' +
    icon('search', 17) +
    '<input id="search" type="search" autocomplete="off" maxlength="80" placeholder="' +
    tr('搜半月板后角、骨挫伤、打软腿…', 'Search ACL, bruise, locking…') +
    '" aria-label="' +
    tr('搜索伤情', 'Search library') +
    '"></label>' +
    '<div class="libFilters">' +
    Object.keys(chapterNames)
      .map((k) => '<button data-cat="' + k + '">' + chapter(k) + '</button>')
      .join('') +
    '<button id="onlyPairs">' + tr('同类同步','Matched') + ' · ' + pairCount + '</button>' +
    '<button id="onlySerial">' + tr('连续切片','Serial') + ' · ' + serialCount + '</button></div>' +
    '<div class="row"><small id="resultInfo" aria-live="polite"></small><button id="clearQuery" class="quiet">' +
    tr('重置', 'Reset') +
    '</button></div><select id="quickJump" aria-label="' +
    tr('选择伤情', 'Select example') +
    '"></select></div><div id="choices"></div></aside><section id="reading"></section></div>' +
    '<div class="libraryFoot">' +
    tr(
      '膝盖受伤后无法负重、明显变形或卡住，或出现红热伴发热时，请尽快就医。',
      'Seek urgent care for inability to bear weight, deformity, locking, or a hot red knee with fever.'
    ) +
    ' ' +
    link(DATA.topics.sources.urgent[1], tr('就医提示 · NHS', 'NHS guidance')) +
    '</div>';
  bindHelp();
  $('search').value = query;
  const search = () => {
    query = $('search').value;
    relate = '';
    results(true);
  };
  $('search').oninput = (e) => {
    if (!e.isComposing) search();
  };
  $('search').oncompositionend = search;
  all('[data-cat]').forEach(
    (b) =>
      (b.onclick = () => {
        category = b.dataset.cat;
        relate = '';
        results(true);
      })
  );
  for (const [id, mode] of [['onlyPairs','direct'],['onlySerial','serial']]) {
    $(id).onclick = () => {
      onlyPairs = onlyPairs === mode ? '' : mode;
      results(true);
    };
  }
  $('clearQuery').onclick = () => {
    resetLibrary();
    $('search').value = '';
    results(true);
  };
  results(false);
}
function results(refilter) {
  stopLibraryCine();
  $('onlyPairs').setAttribute('aria-pressed', onlyPairs === 'direct');
  $('onlySerial').setAttribute('aria-pressed', onlyPairs === 'serial');
  const list = matchEntries();
  if (list.length && !list.some((v) => v.id === chosen)) chosen = list[0].id;
  all('[data-cat]').forEach((b) =>
    b.setAttribute('aria-pressed', !relate && b.dataset.cat === category)
  );
  $('resultInfo').textContent =
    (relate ? byName(relate) + tr('相关 · ', ' related · ') : '') +
    list.length +
    tr(' 个影像示例', ' MRI examples');
  $('quickJump').hidden = !list.length;
  $('quickJump').innerHTML = list
    .map((e) => '<option value="' + e.id + '">' + esc(t(e.title)) + '</option>')
    .join('');
  $('quickJump').value = chosen;
  $('quickJump').onchange = (e) => {
    chosen = e.target.value;
    results(false);
    $('reading').scrollIntoView({ block: 'start' });
  };
  $('choices').innerHTML = list
    .map(
      (e) =>
        '<button class="entry" data-injury="' +
        e.id +
        '" aria-pressed="' +
        (e.id === chosen) +
        '"><span class="mri" id="thumb-' +
        e.id +
        '"><canvas></canvas><svg viewBox="0 0 100 100" aria-hidden="true"></svg></span><span><b>' +
        esc(t(e.title)) +
        '</b><small>' +
        planeName(directPair(e.id)?.plane || e.plane) +
        '　' +
        (directPair(e.id) ? sampleName(directPair(e.id)) : pairedTrack(e.id) ? tr('相关病例', 'Related') : tr('静态图', 'Still')) +
        '</small></span>' +
        icon('next', 15) +
        '</button>'
    )
    .join('');
  list.forEach((e) => plate($('thumb-' + e.id), e, t(e.title), -1, false, false, 136));
  all('[data-injury]').forEach(
    (b) =>
      (b.onclick = () => {
        chosen = b.dataset.injury;
        $('quickJump').value = chosen;
        showPins = true;
        all('[data-injury]').forEach((c) => c.setAttribute('aria-pressed', c === b));
        readEntry(entryList.find((v) => v.id === chosen));
        if (innerWidth < 800) $('reading').scrollIntoView({ block: 'start' });
      })
  );
  if (!list.length) {
    $('reading').innerHTML =
      '<div class="noResults"><h2>' +
      tr('没有符合条件的影像', 'No matching examples') +
      '</h2><p>' +
      tr(
        '试试缩短关键词，例如“后角”“髌骨”或“肿胀”。查不到不表示可以排除损伤。',
        'Try a shorter term like ACL or swelling. No match does not exclude injury.'
      ) +
      '</p><button id="allAgain">' +
      tr('查看全部', 'See all') +
      '</button></div>';
    $('allAgain').onclick = () => $('clearQuery').click();
    return;
  }
  const current = $('choices').querySelector('[aria-pressed=true]');
  if (refilter) {
    $('choices').scrollTop = 0;
    $('choices').scrollLeft = 0;
    showPins = true;
  }
  if (current) {
    const c = $('choices');
    c.scrollTop +=
      current.getBoundingClientRect().top -
      c.getBoundingClientRect().top -
      (c.clientHeight - current.offsetHeight) / 2;
    c.scrollLeft +=
      current.getBoundingClientRect().left -
      c.getBoundingClientRect().left -
      (c.clientWidth - current.offsetWidth) / 2;
  }
  readEntry(list.find((v) => v.id === chosen));
}
const resource = (k) => {
  const [name, url] = DATA.topics.sources[k];
  return link(url, name);
};
function readEntry(e) {
  stopLibraryCine();
  const p = e.profile;
  const r = reference(e.part, e.part === 'ml' && e.plane === 'coronal');
  const isPair = e.caseNo != null;
  const panel = (id, item, title, caption, src, fig) =>
    '<article class="panel" id="' +
    (id === 'example' ? 'caseCard' : 'referenceCard') +
    '"><div class="row"><h3>' +
    title +
    '</h3><small>' +
    planeName(item.plane) +
    '</small></div>' +
    makePlate(id) +
    keyLine(item.marks) +
    '<p>' +
    esc(caption) +
    '</p><div class="figurelabel">' +
    credit(src, fig) +
    '</div></article>';
  $('reading').innerHTML =
    '<div class="readingHead"><div><div class="eyebrow">' +
    chapter(p.group) +
    '　/　' +
    esc(byName(e.part)) +
    '</div><h2>' +
    esc(t(e.title)) +
    '</h2></div><div class="flex"><button id="openAnatomy">' +
    icon('atlas', 15) +
    tr('查看邻近结构', '3D landmark') +
    '</button>' +
    (isPair
      ? '<button id="cycleVisits"></button><button id="openPair" class="primary">' +
        tr('看双期对照', 'Follow-up') +
        '</button>'
      : '') +
    '</div></div>' +
    '<div class="facts"><div><h3>' +
    tr('可能有哪些感觉', 'Possible symptoms') +
    '</h3><p>' +
    esc(t(p.symptoms)) +
    '</p></div><div><h3>' +
    tr('读片时注意什么', 'Reading the scan') +
    '</h3><p>' +
    esc(t(p.caution)) +
    '</p></div></div>' +
    cineControls(e, r) +
    pairTools(e) +
    '<div class="libImages" id="stills">' +
    panel(
      'example',
      e,
      isPair ? tr('病例 MRI · 初查', 'Case MRI · initial') : tr('病例 MRI', 'Case MRI'),
      t(e.text),
      e.source,
      e.source.figure
    ) +
    panel('landmark', r, referenceTitle(r), t(r.text), r.source, r.fig) +
    cineCard() +
    '</div>' +
    '<div class="belowCase"><p>' +
    tr(
      '图中标记用于找位置。症状可能重叠，参考片只帮助辨认结构，无法据此给个人损伤分级。',
      'Pins locate structures. Symptoms overlap. Reference images provide context and cannot grade an individual injury.'
    ) +
    '</p><div class="source">' +
    tr('症状与读片资料　', 'Further reading　') +
    p.links.map(resource).join(' · ') +
    '</div><div class="flex"><button id="readLocal">' +
    icon('local') +
    tr('导入我的 MRI', 'Import my MRI') +
    '</button><button id="backList">' +
    tr('返回目录', 'Back to list') +
    '</button></div></div>';
  bindLibraryCine(e, r);
  $('openAnatomy').onclick = () => {
    lastAtlas = e.part;
    go('atlas');
  };
  if (isPair)
    $('openPair').onclick = () => {
      study = e.caseNo;
      go('compare');
    };
  $('readLocal').onclick = () => {
    localPart = e.part;
    go('local');
  };
  $('backList').onclick = () => {
    $('search').scrollIntoView({ block: 'center' });
    $('search').focus();
  };
}

// Follow-up and reference-only views keep separate clocks. Paired mode
// owns both canvases and stops those clocks before decoding a new track.
let stopLibraryCine = () => {};
function referenceTitle(ref) {
  if (['pat', 'pd'].includes(ref.src)) return tr('健康志愿者', 'Healthy volunteer');
  if (ref.src === 'knee') return tr('无骨关节炎参考', 'No OA in source');
  if (ref.src === 'lat') return tr('未见结构损伤', 'No injury reported');
  if (['men', 'ac', 'pc'].includes(ref.src)) return tr('正常结构参考', 'Typical appearance');
  return tr('解剖参考', 'Anatomical reference');
}
function cineControls(e, r) {
  return `<div class="cineTools"><div class="cineSwitch">
    ${pairMode(e)}<button id="normalView" aria-pressed="true">${icon('compare', 16)}${tr('静态对照', 'Stills')}</button>
    <button id="healthyView" aria-pressed="false">${icon('play', 16)}${tr('仅健康侧滚动', 'Healthy only')}</button>
    <button id="cineView" aria-pressed="false">${icon('play', 16)}${tr('仅解剖侧滚动', 'Anatomy only')}</button>
    </div>
    <button id="contrastOpen">${icon('library', 16)}${tr('增强病例动图', 'Contrast case')}</button>
    <button class="quiet" id="libLabels"></button>
  </div>
  <div id="cineConsole" hidden>
    <div class="cineBar">
      <button id="cinePlay" class="primary"></button>
      <select id="cinePlane" aria-label="${tr('参考序列方向', 'Reference plane')}">
        ${DATA.cine
          .filter((s) => s.id === s.plane)
          .map((s) => `<option value="${s.id}">${planeName(s.plane)}</option>`)
          .join('')}
      </select>
      <button id="cineHome">${icon('focus', 16)}${tr('定位', 'Find')}</button>
      <select id="cineRate" aria-label="${tr('播放速度', 'Playback rate')}">
        ${[2, 4, 8].map((v) => `<option value="${v}" ${v === 4 ? 'selected' : ''}>${v}${tr(' 帧/秒', ' fps')}</option>`).join('')}
      </select>
    </div>
    <div class="cineBar cineTimeline">
      <button id="cinePrev" aria-label="${tr('上一层', 'Previous slice')}">${icon('next')}</button>
      <div class="cineRail"><div id="cineSpan"></div><input id="cineSeek" type="range" min="0" value="0" aria-label="${tr('参考图层面', 'Reference slice')}"></div>
      <button id="cineNext" aria-label="${tr('下一层', 'Next slice')}">${icon('next')}</button>
      <span id="cineTime"></span>
    </div>
  </div>
  <div class="row libHint"><small id="libHintText">${
    e.plane === r.plane
      ? tr(
          '两图来自不同个体，层面和亮度可能不同。编号只对应各自图注。点图放大。',
          'Different subjects and slice positions. Numbers refer to each image separately. Click to enlarge.'
        )
      : tr(
          '两图来自不同个体和方向。点「仅解剖侧滚动」可看与病例同方向的解剖参考。',
          'Different subjects and planes. Open MRI contours for an anatomical reference in the case plane.'
        )
  }</small></div>`;
}
function cineCard() {
  return `<article class="panel" id="cineCard" hidden>
    <div class="row"><h3 id="cineTitle"></h3><small id="cineType"></small></div>
    <button class="mri" id="cineFrame" aria-label="${tr('放大当前层', 'Enlarge this slice')}">
      <canvas></canvas><svg aria-hidden="true"></svg>
    </button>
    <div class="key"><span id="cineKey"></span></div>
    <p id="cineNote"></p>
    <div class="figurelabel" id="cineCredit"></div>
  </article>`;
}
function bindLibraryCine(e, r) {
  const reader = $('cineCard');
  const hints = $('libHintText');
  const normalHint = hints.textContent;
  const direction = $('cinePlane'),
    seek = $('cineSeek'),
    host = $('cineFrame');
  const key =
    { hoffa: 'fat', plica: 'fat', cyclops: 'acl', bruise: 'tibia' }[e.id] ||
    { marrow: 'femur', synovium: 'patella', capsule: 'patella' }[e.part] ||
    e.part;
  const name = byName(key);
  reader.dataset.structure = key;
  let current,
    frame,
    lo,
    hi,
    healthy = false,
    clock = 0,
    epoch = 0,
    visitClock = 0,
    visit = 0,
    sheet;
  function draw() {
    if (!sheet || reader.hidden) return;
    const { size, frames, tracks } = current;
    const path = healthy ? null : tracks[key][frame];
    const canvas = host.querySelector('canvas'),
      svg = host.querySelector('svg');
    drawSlice(canvas, sheet, current, frame);
    svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
    svg.innerHTML =
      showPins && path
        ? '<path fill="rgba(89,241,212,.10)" fill-rule="evenodd" stroke="#0e2027" stroke-width="2.5" d="' +
          esc(path) +
          '"/><path stroke="#77f6d8" stroke-width="1.2" fill="none" d="' +
          esc(path) +
          '"/>'
        : '';
    $('cineKey').textContent = healthy
      ? t(current.order)
      : name + (path ? '' : tr(' · 本层未标出', ' · not outlined here'));
    $('cineKey').classList.toggle('outlined', !!(path && showPins));
    host.dataset.frame = frame;
    host.dataset.ready = '1';
    seek.value = frame;
    $('cineTime').textContent = frame + 1 + ' / ' + frames;
    seek.setAttribute('aria-valuetext', $('cineTime').textContent);
    $('cinePrev').disabled = frame <= 0;
    $('cineNext').disabled = frame >= frames - 1;
  }
  function setPlay(on) {
    clearInterval(clock);
    clock = 0;
    if (on && !reader.hidden && sheet) {
      if (frame < lo || frame > hi) {
        frame = lo;
        draw();
      }
      clock = setInterval(
        () => {
          if (!reader.isConnected || document.hidden || $('modal').open) return setPlay(false);
          frame = frame >= hi ? lo : frame + 1;
          draw();
        },
        1000 / Number($('cineRate').value)
      );
    }
    $('cinePlay').innerHTML = clock
      ? icon('pause', 16) + tr('暂停', 'Pause')
      : icon('play', 16) + tr('播放', 'Play');
    $('cinePlay').dataset.playing = clock ? '1' : '0';
  }
  const jump = (value) => {
    setPlay(false);
    frame = Math.max(0, Math.min(current.frames - 1, value));
    draw();
  };
  function visitLabel() {
    if (!$('cycleVisits')) return;
    $('cycleVisits').innerHTML = visitClock
      ? icon('pause', 15) + tr('暂停轮播', 'Pause visits')
      : icon('play', 15) + tr('双期轮播', 'Cycle visits');
  }
  function stopVisits() {
    clearInterval(visitClock);
    visitClock = 0;
    visitLabel();
  }
  function drawCase() {
    const pair = DATA.cases[e.caseNo];
    const item = pair ? { ...pair.panels[visit], file: 'case/' + pair.panels[visit].file } : e;
    if (pair) {
      const card = $('caseCard');
      card.querySelector('h3').textContent = tr('病例 · ', 'Case · ') + t(item.time);
      card.querySelector('.key').outerHTML = keyLine(item.marks);
      card.querySelector('p').textContent = t(item.text);
      card.dataset.visit = visit;
    }
    plate($('example'), item, t(e.title), -1, showPins);
  }
  if ($('cycleVisits')) {
    $('cycleVisits').onclick = () => {
      if (visitClock) return stopVisits();
      setPlay(false);
      const change = () => {
        if (!reader.isConnected || document.hidden || $('modal').open) return stopVisits();
        visit = 1 - visit;
        drawCase();
      };
      visitClock = setInterval(change, 2200);
      change();
      visitLabel();
    };
    visitLabel();
  }
  async function loadSeries(start) {
    const version = ++epoch;
    stopVisits();
    setPlay(false);
    current = healthy
      ? DATA.contrast.find((s) => s.id.startsWith('normal') && s.plane === direction.value)
      : DATA.cine.find((s) => s.id === direction.value);
    const { frames, plane, source, tracks, peaks } = current;
    frame = peaks[key];
    lo = healthy ? 0 : tracks[key].findIndex(Boolean);
    hi = healthy ? frames - 1 : frames - 1 - [...tracks[key]].reverse().findIndex(Boolean);
    $('cineSpan').style.left = (lo / (frames - 1)) * 100 + '%';
    $('cineSpan').style.width = ((hi - lo) / (frames - 1)) * 100 + '%';
    seek.max = frames - 1;
    $('cineTitle').textContent = healthy
      ? tr('健康志愿者', 'Healthy volunteer')
      : tr('解剖参考', 'Anatomy');
    $('cineType').textContent =
      planeName(plane) +
      (healthy
        ? plane === 'sagittal'
          ? tr(' · 选层', ' · selected')
          : tr(' · 重建', ' · MPR')
        : plane === 'axial'
          ? tr(' · 原始层面', ' · native')
          : tr(' · 重建', ' · MPR'));
    $('cineCredit').innerHTML = credit(source, tr('改编', 'adapted'));
    $('cineNote').textContent = healthy
      ? tr(
          '本组为健康志愿者左膝 MRI。选择「定位」可返回邻近结构的大致层面。亮度受扫描方式影响。',
          'This healthy volunteer’s left knee is a separate exam. Find returns to the approximate area. Signal intensity depends on the scan.'
        )
      : tr(
          '轮廓来自同一膝的 MRI 分割，仅供定位。参考图谱未说明整膝是否健康。',
          'Outlines follow this MRI’s segmentation. The atlas does not certify whole-knee health.'
        );
    hints.textContent = healthy
      ? tr(
          '左侧保留病例，右侧播放健康志愿者的 24 个层面。注意方向和比例可能不同，两图未配准。',
          'Case at left. The 24 images at right show another knee. Orientation and scale can differ. No registration.'
        )
      : tr(
          '左侧为病例图，右侧播放参考膝的相邻层面。绿色区间定位' + name + '，两图未配准。',
          'Case at left. The green segment loops through the ' +
            name.toLowerCase() +
            ' region of a different knee at right. Images are not registered.'
        );
    host.dataset.ready = '0';
    host.querySelector('svg').replaceChildren();
    host.querySelector('canvas').width = host.querySelector('canvas').height = current.size;
    sheet = null;
    let image;
    try {
      image = await fetchImage('cine/' + current.file);
    } catch {
      if (version !== epoch || !reader.isConnected) return;
      $('cineKey').textContent = tr(
        '参考序列载入失败，请检查离线文件。',
        'Unable to load the series. Check the offline file.'
      );
      return;
    }
    if (version !== epoch || !reader.isConnected) return;
    sheet = image;
    draw();
    setPlay(start);
  }
  const dual = bindPairs(e, () => selectCine(false));
  function selectCine(on, normal = false) {
    dual.hide();
    healthy = normal;
    ++epoch;
    stopVisits();
    setPlay(false);
    $('normalView').setAttribute('aria-pressed', !on);
    $('cineView').setAttribute('aria-pressed', on && !healthy);
    $('healthyView').setAttribute('aria-pressed', healthy);
    $('cineConsole').hidden = reader.hidden = !on;
    $('referenceCard').hidden = on;
    if (on) {
      direction.value = e.plane;
      loadSeries(true);
    } else hints.textContent = normalHint;
  }
  $('contrastOpen').onclick = () => {
    dual.pause();
    setPlay(false);
    stopVisits();
    contrastCine();
  };
  $('normalView').onclick = () => selectCine(false);
  $('cineView').onclick = () => selectCine(true);
  $('healthyView').onclick = () => selectCine(true, true);
  direction.onchange = () => loadSeries(!!clock);
  $('cinePlay').onclick = () => {
    stopVisits();
    setPlay(!clock);
  };
  $('cineRate').onchange = () => setPlay(!!clock);
  $('cineHome').onclick = () => jump(current.peaks[key]);
  $('cinePrev').onclick = () => jump(frame - 1);
  $('cineNext').onclick = () => jump(frame + 1);
  seek.oninput = () => jump(Number(seek.value));
  host.onclick = () => {
    if (!sheet) return;
    setPlay(false);
    dialog(
      (healthy ? $('cineTitle').textContent : name) +
        ' · ' +
        $('cineType').textContent +
        ' · ' +
        $('cineTime').textContent,
      '<div class="big"><div class="mri" id="bigCine"><canvas></canvas>' +
        host.querySelector('svg').outerHTML +
        '</div><p>' +
        esc($('cineKey').textContent) +
        '</p><small>' +
        $('cineCredit').innerHTML +
        '</small></div>'
    );
    const big = $('bigCine').querySelector('canvas');
    big.width = big.height = current.size;
    big.getContext('2d').drawImage(host.querySelector('canvas'), 0, 0);
  };
  const paint = () => {
    $('libLabels').textContent = showPins
      ? tr('隐藏标注', 'Hide labels')
      : tr('显示标注', 'Show labels');
    drawCase();
    dual.paint();
    plate($('landmark'), r, byName(e.part), -1, showPins);
    draw();
  };
  $('libLabels').onclick = () => {
    showPins = !showPins;
    paint();
  };
  paint();
  if (directPair(e.id)) $('pairView').click();
  stopLibraryCine = () => {
    dual.hide();
    ++epoch;
    clearInterval(clock);
    clearInterval(visitClock);
    stopLibraryCine = () => {};
  };
}

function drawSlice(canvas, image, series, i) {
  const { size, columns } = series;
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
  canvas
    .getContext('2d')
    .drawImage(
      image,
      (i % columns) * size,
      Math.floor(i / columns) * size,
      size,
      size,
      0,
      0,
      size,
      size
    );
}
async function contrastCine(compareHealthy = false) {
  const [pre, post, volunteer] = DATA.contrast;
  const { frames } = pre;
  dialog(
    tr('独立病例 · 类风湿关节炎', 'Separate case · Rheumatoid arthritis'),
    `<section id="raStudy"><p id="raIntro"></p>
      <div class="flex">
        <button id="raPair" aria-pressed="true">${tr('增强前后', 'Before / after')}</button>
        <button id="raNormal" aria-pressed="false">${tr('对照健康志愿者', 'Healthy comparison')}</button>
      </div>
      <div class="raGrid">
        <div>
          <h3 id="raLeftTitle"></h3>
          <div class="mri"><canvas id="raLeft"></canvas></div>
        </div>
        <div>
          <h3 id="raRightTitle"></h3>
          <div class="mri"><canvas id="raRight"></canvas></div>
        </div>
      </div>
      <div class="cineBar cineTimeline">
        <button id="raPlay" class="primary" disabled></button>
        <button id="raPrev" aria-label="${tr('上一层', 'Previous slice')}">${icon('next')}</button>
        <input id="raSeek" type="range" min="0" max="${frames - 1}" value="6" aria-label="${tr('病例层面', 'Case slice')}">
        <button id="raNext" aria-label="${tr('下一层', 'Next slice')}">${icon('next')}</button>
        <span id="raTime"></span>
      </div>
      <p id="raHint"></p>
      <div class="figurelabel">${credit(pre.source, tr('冠状位 · 选层与调窗', 'coronal · selected and windowed'))}</div>
      <div class="figurelabel" id="raNormalCredit" hidden>${credit(volunteer.source, tr('健康左膝 · 冠状位重建', 'healthy · coronal reformat'))}</div>
    </section>`
  );
  const box = $('raStudy');
  const toggle = $('raPlay'),
    slider = $('raSeek'),
    left = $('raLeft'),
    right = $('raRight');
  let i = 6,
    healthy = false,
    clock = 0,
    images;
  function play(on) {
    clearInterval(clock);
    clock = 0;
    if (on && images)
      clock = setInterval(() => {
        if (!box.isConnected || document.hidden || !$('modal').open) return play(false);
        i = (i + 1) % frames;
        draw();
      }, 330);
    toggle.innerHTML = clock
      ? icon('pause', 16) + tr('暂停', 'Pause')
      : icon('play', 16) + tr('播放', 'Play');
    toggle.dataset.playing = clock ? '1' : '0';
  }
  function draw() {
    if (!images) return;
    drawSlice(left, images[healthy ? 1 : 0], healthy ? post : pre, i);
    drawSlice(right, images[healthy ? 2 : 1], healthy ? volunteer : post, i);
    $('raTime').textContent = i + 1 + ' / ' + frames;
    $('raPrev').disabled = i === 0;
    $('raNext').disabled = i === frames - 1;
    slider.value = i;
    box.dataset.frame = i;
  }
  function mode(normal) {
    healthy = normal;
    $('raIntro').textContent = normal
      ? tr('两位受试者的冠状位 MRI 各 24 层。按序号同步浏览，未做空间配准。',
          'Two subjects, 24 coronal slices each. Index-synchronized, without registration.')
      : tr('同一膝关节注射对比剂前后各 24 层。序号同步，未做像素配准。',
          '24 coronal slices of one knee before and after contrast. Paired by index, without pixel registration.');
    $('raPair').setAttribute('aria-pressed', !normal);
    $('raNormal').setAttribute('aria-pressed', normal);
    $('raLeftTitle').textContent = normal
      ? tr('病例 · 增强后', 'Case · post-contrast')
      : tr('病例 · 增强前', 'Case · pre-contrast');
    $('raRightTitle').textContent = normal
      ? tr('健康左膝 · 重建', 'Healthy · MPR')
      : tr('病例 · 增强后', 'Case · post-contrast');
    $('raNormalCredit').hidden = !normal;
    $('raHint').textContent = normal
      ? tr(
          '右侧为健康志愿者的左膝。两组从前向后播放，同序号不代表同一解剖位置。扫描方式不同，避免直接比较亮度。',
          'Both knees run front to back. Frame numbers do not imply matched locations. Different sequences preclude direct brightness comparisons.'
        )
      : tr(
          '暂停后逐层比较相同序号的图像。亮度差异受对比剂和扫描参数影响，不表示病情随时间变化。',
          'Pause and step through paired images. Contrast and scan parameters affect brightness. This is not a disease progression study.'
        );
    draw();
  }
  function seek(iNew) {
    play(false);
    i = Math.max(0, Math.min(frames - 1, iNew));
    draw();
  }
  function stopStudy() {
    if (box.isConnected && $('modal').open) return;
    $('modal').removeEventListener('close', stopStudy);
    play(false);
  }
  $('modal').addEventListener('close', stopStudy);
  play(false);
  mode(compareHealthy);
  try {
    images = await Promise.all([
      fetchImage('cine/' + pre.file),
      fetchImage('cine/' + post.file),
      fetchImage('cine/' + volunteer.file),
    ]);
  } catch {
    if (box.isConnected)
      $('raHint').textContent = tr(
        '载入影像失败，请检查离线文件。',
        'Unable to read these images. Check the offline file.'
      );
    return;
  }
  if (!box.isConnected || !$('modal').open) return;
  $('raPair').onclick = () => mode(false);
  $('raNormal').onclick = () => mode(true);
  $('raPrev').onclick = () => seek(i - 1);
  $('raNext').onclick = () => seek(i + 1);
  slider.oninput = () => seek(Number(slider.value));
  toggle.disabled = false;
  toggle.onclick = () => play(!clock);
  draw();
  play(true);
  box.dataset.ready = '1';
}
