const pages = {
  library: ['伤情库', 'Library'],
  atlas: ['三维图谱', '3D atlas'],
  compare: ['病例对照', 'Cases'],
  motion: ['动作演示', 'Motion'],
  local: ['导入 MRI', 'Import MRI'],
};
const groups = [
  ['骨骼', 'Bones'],
  ['半月板', 'Menisci'],
  ['韧带', 'Ligaments'],
  ['关节软骨', 'Cartilage'],
  ['MRI 定位', 'MRI only'],
  ['脂肪垫与关节囊', 'Fat pad & capsule'],
];
let lastAtlas = 'ml',
  requestedFocus = '';
function selectPart(k, reset = true) {
  if (moving()) {
    focusMotion(k);
    return;
  }
  part = lastAtlas = k;
  solo = false;
  hidden.delete(targetKey());
  display = ['acl', 'pcl', 'cartMed', 'cartLat'].includes(k) ? 'xray' : 'solid';
  if (posteriorKeys.includes(k) && posteriorKeys.every(key => !hidden.has(key))) display = 'wall';
  all('#parts [data-key]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === part));
  updateScene(reset);
  detail();
  $('detail').scrollTop = 0;
}
function catalogue() {
  $('catalogName').innerHTML = tr('结构索引', 'Structures') + '<small id="visibleN"></small>';
  let n = 0;
  $('parts').innerHTML =
    '<label class="partSearch">' +
    icon('search', 16) +
    '<input type="search" id="partSearch" placeholder="' +
    tr('搜索结构或缩写', 'Find a structure') +
    '" aria-label="' +
    tr('搜索结构', 'Search anatomy') +
    '"></label>' +
    '<div class="groupList">' +
    [0, 1, 2, 3, 5, 4]
      .map((index) => {
        const name = groups[index];
        const keys = Object.keys(parts).filter((k) => parts[k].group === index);
        return (
          '<div class="partGroup"><div class="category"><i style="--dot:' +
          ['#e1ceb4', '#86bbd7', '#ebc692', '#73daca', '#9aaabb', '#e48b78'][index] +
          '"></i>' +
          t(name) +
          '</div>' +
          keys
            .map(
              (k) =>
                '<div class="partRow"><button data-key="' +
                k +
                '" title="' +
                esc(t(parts[k].name)) +
                '"><span class="num">' +
                String(++n).padStart(2, '0') +
                '</span>' +
                esc(byName(k)) +
                '</button>' +
                (meshKeys.includes(k)
                  ? '<button data-eye="' +
                    k +
                    '" aria-label="' +
                    tr('显示或隐藏 ', 'Toggle ') +
                    esc(byName(k)) +
                    '"></button>'
                  : '') +
                '</div>'
            )
            .join('') +
          '</div>'
        );
      })
      .join('') +
    '<p id="noPart" hidden>' +
    tr('没有找到对应结构', 'No matching structure') +
    '</p></div>' +
    '<button id="restoreParts">' +
    icon('reset', 15) +
    tr('显示全部结构', 'Restore all layers') +
    '</button>';
  all('#parts [data-key]').forEach((b) => (b.onclick = () => selectPart(b.dataset.key)));
  all('[data-eye]').forEach((b) => (b.onclick = () => togglePart(b.dataset.eye)));
  $('partSearch').oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    for (const b of all('[data-key]')) {
      const k = b.dataset.key;
      b.parentNode.hidden = ![k, ...parts[k].name].join(' ').toLowerCase().includes(q);
    }
    for (const g of all('.partGroup')) g.hidden = !g.querySelector('.partRow:not([hidden])');
    $('noPart').hidden = !!document.querySelector('.partGroup:not([hidden])');
  };
  $('restoreParts').onclick = () => {
    hidden.clear();
    display = 'solid';
    solo = false;
    $('partSearch').value = '';
    $('partSearch').dispatchEvent(new Event('input'));
    updateScene();
  };
  selectPart(part);
  const active = $('parts').querySelector('[data-key][aria-pressed=true]');
  if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function go(page) {
  const resume = playing;
  pause();
  stopSpin();
  if (athlete) {
    athlete.dispose();
    athlete = null;
  }
  const switching = section !== page;
  section = page;
  if (switching) {
    match = -1;
    annotate = true;
    motionFocus = requestedFocus;
    showAngle = !motionFocus;
    pinned = null;
    requestedFocus = '';
    hidden.clear();
    part = moving() ? motionFocus || 'tibia' : lastAtlas;
    solo = false;
    display =
      moving() && part !== 'cartPatella' && ['acl', 'pcl', 'mm', 'ml', ...caps].includes(part)
        ? 'xray'
        : 'solid';
    if (moving() && posteriorKeys.includes(part)) display = 'wall';
    $('explore').classList.remove('wide');
  }
  document.body.classList.toggle('studio', page === 'atlas' || moving());
  $('explore').classList.toggle('action', moving());
  document.documentElement.lang = lang ? 'en' : 'zh-CN';
  document.title = '爱膝 · OpenKnee Atlas · ' + t(pages[section]);
  $('nav').innerHTML = Object.entries(pages)
    .map(
      ([k, v]) =>
        '<button data-page="' + k + '" aria-pressed="' + (page === k) + '">' + icon(k) + t(v) + '</button>'
    )
    .join('');
  all('[data-page]').forEach((b) => (b.onclick = () => go(b.dataset.page)));
  $('sources').innerHTML = icon('info', 16) + tr('来源与隐私', 'Sources');
  $('lang').textContent = tr('EN', '中文');
  $('status').textContent = tr('离线可用 · 本地处理', 'Offline ready · On device');
  $('legal').textContent = tr(
    '仅作解剖教学，标记未经临床验证，不能用于诊断。',
    'Educational only. Unvalidated annotations. Not for clinical use.'
  );
  stopLibraryCine();
  $('library').replaceChildren();
  $('library').hidden = page !== 'library';
  $('detail').replaceChildren();
  $('local').replaceChildren();
  $('studies').replaceChildren();
  $('explore').hidden = page !== 'atlas' && !moving();
  $('studies').hidden = page !== 'compare';
  $('local').hidden = page !== 'local';
  if (page === 'library') library();
  else if (page === 'compare') studies();
  else if (page === 'local') local();
  else {
    if (!renderer && $('gfx').hidden) initScene();
    if (moving()) {
      if (switching) syncAngles();
      motionPanel();
      updateScene(switching);
      if (resume || (switching && !matchMedia('(prefers-reduced-motion: reduce)').matches)) play();
    } else catalogue();
  }
  if (switching) window.scrollTo(0, 0);
}
$('lang').onclick = () => {
  lang = 1 - lang;
  go(section);
};
$('sources').onclick = about;
window.addEventListener('pagehide', () => {
  pause();
  clearBoth();
  $('modal').close();
  $('inside').replaceChildren();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || $('explore').hidden || $('modal').open || e.altKey || e.ctrlKey || e.metaKey)
    return;
  if (e.key === 'Escape' && $('explore').classList.contains('wide')) $('expand').click();
  if (!moving() || e.target.matches('input,select,textarea')) return;
  if (e.code === 'Space' && !e.target.closest('button')) {
    e.preventDefault();
    if (!e.repeat) $('play').click();
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    $(e.key === 'ArrowLeft' ? 'previous' : 'nextFrame').click();
  }
});
for (const e of ['dragover', 'drop']) document.addEventListener(e, (a) => a.preventDefault());
function openView() {
  const pairedLink = location.hash.match(/^#paired(?:\/([a-zA-Z]+))?$/);
  if (pairedLink) {
    resetLibrary();
    if (entryList.some(e=>e.id === pairedLink[1])) chosen = pairedLink[1];
    go('library');
    return;
  }
  const libraryEntry = {
    '#cine': 'cineView',
    '#healthy': 'healthyView',
    '#contrast': 'contrastOpen',
    '#contrast-healthy': 'contrastOpen',
    '#hoffa-cine': 'cineView',
  }[location.hash];
  if (libraryEntry) {
    resetLibrary();
    if (location.hash === '#hoffa-cine') chosen = 'hoffa';
    go('library');
    if (location.hash === '#contrast-healthy') contrastCine(true);
    else $(libraryEntry).click();
    return;
  }
  const matchLayer = location.hash.match(/^#(fat|capsule|synovium)(-motion)?$/);
  if (matchLayer) {
    const id = matchLayer[1];
    if (matchLayer[2]) {
      phase = .20;
      sport = 2;
      syncAngles();
      requestedFocus = id;
      go('motion');
      requestedFocus = '';
      focusMotion(id);
    } else {
      lastAtlas = id;
      go('atlas');
      selectPart(id);
    }
    return;
  }
  const focus = location.hash === '#patella-motion';
  if (focus || location.hash === '#patella-cartilage') {
    if (focus) {
      sport = 2;
      phase = 0.38;
      syncAngles();
      requestedFocus = 'cartPatella';
      go('motion');
      requestedFocus = '';
      focusMotion('cartPatella');
      changeMode('glide');
    } else {
      lastAtlas = 'cartPatella';
      go('atlas');
      selectPart('cartPatella');
    }
    return;
  }
  go(
    { '#local': 'local', '#atlas': 'atlas', '#compare': 'compare', '#motion': 'motion' }[location.hash] ||
      'library'
  );
}
window.addEventListener('hashchange', openView);
openView();
document.body.dataset.ready = '1';
