// Deliberately designed teaching keyframes, not motion capture or prescribed ROM.
const sports = [
  {
    id: 'walk',
    name: ['走路', 'Walking'],
    note: ['平地步行', 'Level gait'],
    period: 1.24,
    pose: [
      [0, 6, 26],
      [0.12, 19, 18],
      [0.32, 6, 1],
      [0.49, 11, -10],
      [0.6, 37, -7],
      [0.73, 63, 12],
      [0.87, 32, 27],
      [1, 6, 26],
    ],
    cues: [
      [
        0,
        '左脚着地',
        'Heel strike',
        '跟着左脚看，膝盖在接触地面后逐渐弯曲。',
        'The knee starts bending as the left foot touches down.',
      ],
      [
        0.12,
        '承重缓冲',
        'Loading',
        '左腿略微屈膝，身体向前越过支撑脚。',
        'The body moves over the supporting foot.',
      ],
      [
        0.34,
        '单腿支撑',
        'Mid stance',
        '左膝又接近伸直，对侧腿向前摆。',
        'The left leg lengthens as the other leg swings forward.',
      ],
      [
        0.57,
        '离地回摆',
        'Toe-off',
        '注意小腿向后摆起，脚尖离开地面。',
        'The lower leg swings back as the foot lifts.',
      ],
      [
        0.73,
        '摆动屈膝',
        'Swing',
        '膝盖在这一段弯曲最多。可以切换到外侧视图观察。',
        'Flexion peaks. The lateral view shows the bend most clearly.',
      ],
      [
        0.89,
        '向前伸膝',
        'Extension',
        '小腿向前伸出，准备再次落脚。',
        'The shin moves forward for the next step.',
      ],
    ],
  },
  {
    id: 'run',
    name: ['跑步', 'Running'],
    note: ['着地与腾空', 'Stride and flight'],
    period: 0.82,
    pose: [
      [0, 18, 37],
      [0.13, 43, 22],
      [0.28, 23, -9],
      [0.43, 70, -12],
      [0.55, 97, 2],
      [0.7, 83, 38],
      [0.8, 58, 54],
      [0.94, 19, 44],
      [1, 18, 37],
    ],
    cues: [
      [0, '着地', 'Landing', '左脚接触地面，膝盖继续弯曲。', 'The left foot lands and flexion increases.'],
      [
        0.13,
        '支撑缓冲',
        'Support',
        '对比步行，观察本示例支撑时膝盖弯曲的幅度。',
        'Compare the support phase with the walking example.',
      ],
      [
        0.28,
        '蹬离地面',
        'Push-off',
        '左腿结束支撑，膝关节由伸展转为屈曲。',
        'The knee switches from extension to flexion.',
      ],
      [
        0.49,
        '回摆折叠',
        'Recovery',
        '左脚跟向上收，髌骨沿股骨前方滑动。',
        'The heel rises and the patella glides along the front of the femur.',
      ],
      [
        0.76,
        '向前送膝',
        'Forward drive',
        '大腿向前抬起，小腿逐渐打开。',
        'The thigh moves forward as the knee straightens.',
      ],
      [
        0.94,
        '准备着地',
        'Approach',
        '左脚向下迎接下一次着地。',
        'The left foot comes down towards contact.',
      ],
    ],
  },
  {
    id: 'squat',
    name: ['下蹲', 'Squat'],
    note: ['双脚支撑', 'Bilateral stance'],
    period: 3.8,
    pose: [
      [0, 4, 3],
      [0.12, 12, 8],
      [0.35, 75, 51],
      [0.48, 99, 69],
      [0.55, 99, 69],
      [0.82, 23, 16],
      [1, 4, 3],
    ],
    cues: [
      [
        0,
        '站立准备',
        'Standing',
        '膝盖接近伸直。先观察髌骨相对股骨的位置。',
        'Observe the patella in near extension.',
      ],
      [
        0.16,
        '屈膝下沉',
        'Descent',
        '双膝同步弯曲。切到固定小腿视角，看股骨的运动。',
        'Both knees bend. Fix the shin to follow the femur.',
      ],
      [
        0.42,
        '接近最低点',
        'Bottom',
        '注意髌骨向下移动，胫骨与股骨的夹角变小。',
        'The patella moves down as the knee bends.',
      ],
      [
        0.56,
        '伸膝起身',
        'Ascent',
        '股骨和胫骨逐渐展开，髌骨沿原轨迹返回。',
        'The femur and tibia open up as the patella returns.',
      ],
      [
        0.87,
        '回到站立',
        'Return',
        '与起始帧对比，分辨伸膝前后各结构的相对位置。',
        'Compare the joint surfaces with the starting pose.',
      ],
    ],
  },
  {
    id: 'ski',
    name: ['滑雪', 'Skiing'],
    note: ['连续换刃', 'Linked turns'],
    period: 2.8,
    pose: [
      [0, 42, 26],
      [0.1, 50, 33],
      [0.27, 86, 63],
      [0.4, 69, 47],
      [0.5, 42, 26],
      [0.7, 60, 37],
      [0.78, 66, 42],
      [0.93, 49, 31],
      [1, 42, 26],
    ],
    cues: [
      [
        0,
        '换刃过渡',
        'Transition',
        '两腿弯曲幅度接近，雪板开始转换方向。',
        'The knees approach a similar angle between turns.',
      ],
      [
        0.14,
        '左腿在弯内',
        'Left inside',
        '本示例左腿弯曲更多。对照右腿与雪板位置。',
        'In this example the inside left knee bends more.',
      ],
      [
        0.31,
        '收腿出弯',
        'Turn exit',
        '左膝逐渐伸展，准备下一次换刃。',
        'The left knee opens before the next edge change.',
      ],
      [
        0.5,
        '反向换刃',
        'Edge change',
        '观察两条腿相对弯曲程度的变化。',
        'Watch the relative bend of the two legs.',
      ],
      [
        0.66,
        '左腿在弯外',
        'Left outside',
        '此时右腿弯曲更多。角度不能换算成两腿承受的力。',
        'The right knee bends more. Angles alone do not indicate forces.',
      ],
      [
        0.84,
        '回正过渡',
        'Re-centre',
        '雪板回转，双膝再次接近同一角度。',
        'The knees return towards a shared angle.',
      ],
    ],
  },
];
const sportGlyph = {
  walk: 'M18 10a2.7 2.7 0 1 1 .1 0 M8 21l3-6 6-3 4 6 6 2 M17 12l-3 12 6 5 2 7 M14 23l-4 8-6 4',
  run: 'M26 8a2.7 2.7 0 1 1 .1 0 M7 15l6-5 9 2 3 6 7-5 M21 12l-8 10 11 3-1 9 M14 21l-6 5-6-3',
  squat: 'M23 9a2.7 2.7 0 1 1 .1 0 M22 12l-9 12 12 1-2 9h6 M21 14l13 4 M13 24l4 9h4',
  ski: 'M22 9a2.7 2.7 0 1 1 .1 0 M20 12L9 19l13 6-8 7 M18 13l6 5 5-3 M30 13l-6 20 M2 29l27 6 5-2 M23 18l-21 5',
};
let sport = 0,
  phase = 0.73,
  speed = 0.5,
  playing = false,
  flex = 63,
  thigh = 12,
  manual = false,
  athlete = null,
  lock = 'world',
  motionFocus = '',
  frame,
  last = 0;
let showAngle = true,
  pinned = null;
// Reference rays follow the two preset rotations. They are not fitted mechanical axes.
function angleDiagram(w, h) {
  const svg = $('angles');
  const lateral = Math.abs(Math.sin(az * rad) * Math.cos(elev * rad));
  if (!moving() || !showAngle || solo || hidden.has('tibia') || hidden.has('femur') || lateral < 0.52) {
    if (svg.firstChild) svg.replaceChildren();
    return;
  }
  const anchor = new V(4, 14, 10);
  const point = (deg, len) => {
    const angle = deg * rad;
    const v = root
      .localToWorld(new V(0, -len * Math.cos(angle), -len * Math.sin(angle)).add(anchor))
      .project(camera);
    return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 };
  };
  const xy = (v) => v.x.toFixed(1) + ' ' + v.y.toFixed(1);
  const org = point(0, 0),
    pivot = xy(org),
    radius = 67,
    arc = [];
  for (let i = 0; i <= 36; i++) arc.push(xy(point((flex * i) / 36, radius)));
  const path = 'M' + arc.join(' L');
  const ref = pinned
    ? '<path id="baselineRay" d="M' +
      pivot +
      'L' +
      xy(point(pinned.angle, 104)) +
      '" stroke="#89c6ff" stroke-width="2" stroke-dasharray="5 4"/>'
    : '';
  const badge = point(flex * 0.5, radius + 14);
  const leg = 'M' + xy(point(0, -69)) + 'L' + pivot + 'L' + xy(point(flex, 103));
  const ray = 'M' + pivot + 'L' + xy(point(0, 100));
  svg.innerHTML =
    '<g opacity="' +
    limit((lateral - 0.52) * 4.2, 0, 1) +
    '" stroke-linecap="round" fill="none">' +
    '<path d="' +
    path +
    ' L' +
    pivot +
    ' Z" fill="#ffb454" fill-opacity=".075"/>' +
    '<path d="' +
    leg +
    ' ' +
    ray +
    ' ' +
    path +
    '" stroke="#1f2732" stroke-width="3.5" stroke-opacity=".47"/>' +
    '<path d="' +
    ray +
    '" stroke="#f3fbff" stroke-opacity=".9" stroke-width="1.4" stroke-dasharray="4 5"/>' +
    ref +
    '<path d="' +
    leg +
    '" stroke="#ffda97" stroke-width="1.6"/><path d="' +
    path +
    '" stroke="#ffc171" stroke-width="2.2"/>' +
    '<circle cx="' +
    org.x +
    '" cy="' +
    org.y +
    '" r="5.4" fill="#30251c" stroke="#ffd496" stroke-width="1.6"/>' +
    '<circle cx="' +
    org.x +
    '" cy="' +
    org.y +
    '" r="2" fill="#ffc372"/>' +
    '<g transform="translate(' +
    xy(badge) +
    ')"><rect x="-23" y="-13" width="46" height="26" rx="6" fill="#211d1a" stroke="#da9f5e"/>' +
    '<text id="angleValue" y="5" font-size="14" font-weight="600" text-anchor="middle" fill="#ffd399">' +
    Math.round(flex) +
    '°</text></g></g>';
  return badge;
}
function paintPin() {
  const b = $('pinFrame'),
    line = $('pinnedLine');
  b.setAttribute('aria-pressed', !!pinned);
  b.innerHTML =
    icon('pin', 15) +
    '<span>' +
    (pinned ? Math.round(pinned.angle) + '° ×' : tr('设为对照', 'Pin angle')) +
    '</span>';
  b.title = pinned
    ? tr('清除角度对照', 'Clear reference')
    : tr('记录当前屈曲角，拖动时间轴对照', 'Pin the current angle and scrub to compare');
  b.setAttribute('aria-label', b.title);
  if (!pinned) {
    line.replaceChildren();
    return;
  }
  const y = 91 - pinned.angle * 0.8;
  line.innerHTML =
    '<path d="M0 ' +
    y +
    'H300" stroke="#87bdfb" stroke-dasharray="4 3"/>' +
    (pinned.phase === null
      ? ''
      : '<circle cx="' +
        pinned.phase * 300 +
        '" cy="' +
        y +
        '" r="4.5" fill="#132d43" stroke="#87bdfb" stroke-width="2"/>');
}
function sampleMotion(s, t, index = 1) {
  const knots = s.pose,
    n = knots.length - 1;
  const slope = (i) => (knots[i + 1][index] - knots[i][index]) / (knots[i + 1][0] - knots[i][0]);
  function derivative(i) {
    const a = slope(i === 0 ? n - 1 : i - 1),
      b = slope(i === n ? 0 : i);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }
  let i = 0;
  while (i < n - 1 && t > knots[i + 1][0]) i++;
  const d = knots[i + 1][0] - knots[i][0],
    u = limit((t - knots[i][0]) / d, 0, 1),
    v = 1 - u;
  return (
    (1 + 2 * u) * v * v * knots[i][index] +
    (1 + 2 * v) * u * u * knots[i + 1][index] +
    d * u * v * (v * derivative(i) - u * derivative(i + 1))
  );
}
// Only display angles that have been checked against all other components.
function verifiedAngle(value) {
  const steps = DATA.motion.stepsPerDegree;
  return Math.round(limit(value, 0, 100) * steps) / steps;
}
function syncAngles() {
  const s = sports[sport];
  flex = verifiedAngle(sampleMotion(s, phase));
  thigh = sampleMotion(s, phase, 2);
  manual = false;
}
function motionReadout() {
  if (!$('degrees')) return;
  const delta = pinned ? Math.round(flex) - Math.round(pinned.angle) : 0;
  $('delta').textContent = pinned ? 'Δ ' + (delta > 0 ? '+' : '') + delta + '°' : '';
  const s = sports[sport],
    op = s.id === 'squat' ? phase : (phase + 0.5) % 1;
  const opposite = manual ? flex : verifiedAngle(sampleMotion(s, op));
  if (athlete) athlete.draw(s.id, phase, flex, thigh, opposite, manual ? thigh : sampleMotion(s, op, 2));
  const cue = s.cues.filter((c) => phase >= c[0]).pop();
  const angle = Math.round(flex) + '°',
    pos = Math.round(100 * phase);
  $('degrees').value = angle;
  $('degrees').title = flex.toFixed(1) + '°';
  $('scene').dataset.angle = String(flex);
  $('flexion').value = flex;
  $('phaseSlider').value = phase * 1000;
  $('phaseName').textContent = manual ? tr('手动屈伸', 'Manual angle') : cue[1 + lang];
  $('percent').textContent = manual ? '—' : pos + '%';
  $('readCue').textContent = manual
    ? tr(
        '当前角度由你指定，已脱离动作周期。拖动时间轴即可返回。',
        'Angle set manually. Scrub the timeline to return to the cycle.'
      )
    : cue[3 + lang];
  $('curveCursor').setAttribute('transform', 'translate(' + phase * 300 + ',0)');
  $('curveDot').setAttribute('cy', 91 - flex * 0.8);
  $('curveCursor').style.visibility = manual ? 'hidden' : 'visible';
  $('phaseSlider').style.setProperty('--progress', pos + '%');
  all('[data-time]').forEach((b) => b.setAttribute('aria-pressed', !manual && +b.dataset.time === cue[0]));
}
function pause() {
  cancelAnimationFrame(frame);
  last = 0;
  playing = false;
  if ($('play')) $('play').innerHTML = icon('play') + tr('播放', 'Play');
}
function play() {
  if (playing || !renderer || !moving()) return;
  playing = true;
  $('play').innerHTML = icon('pause') + tr('暂停', 'Pause');
  frame = requestAnimationFrame(tick);
}
function tick(now) {
  if (!playing || !moving()) return;
  phase = (phase + (Math.min(180, last ? now - last : 0) * 0.001 * speed) / sports[sport].period) % 1;
  last = now;
  syncAngles();
  draw();
  frame = requestAnimationFrame(tick);
}
function focusMotion(id) {
  if (!!id !== !!motionFocus) showAngle = !id;
  motionFocus = id;
  part = id || 'tibia';
  hidden.delete(id);
  solo = false;
  display =
    !id || id === 'cartPatella'
      ? 'solid'
      : ['acl', 'pcl', 'mm', 'ml', ...caps].includes(id)
        ? 'xray'
        : 'solid';
  if (posteriorKeys.includes(id) && posteriorKeys.every(k => !hidden.has(k))) display = 'wall';
  syncFocus();
  updateScene(extras.includes(id));
}
function syncFocus() {
  all('[data-set]').forEach((c) => {
    const keys = c.dataset.set.split(','),
      n = keys.filter((k) => !hidden.has(k)).length;
    c.checked = n > 0;
    c.indeterminate = n > 0 && n < keys.length;
  });
  if ($('motionSelect')) $('motionSelect').value = motionFocus;
  if ($('focusExplain'))
    $('focusExplain').textContent = motionFocus
      ? t(parts[motionFocus].desc).split(/[。.]/)[0]
      : tr(
          '点选模型，或从上方的 ' + meshKeys.length + ' 个结构中选择一个跟踪。',
          'Pick a structure on the model or select it above.'
        );
}
function changeSport(i) {
  const keep = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const changed = sport !== i;
  pause();
  if (changed) pinned = null;
  sport = i;
  phase = [0.73, 0.55, 0.48, 0.27][i];
  syncAngles();
  motionPanel();
  updateScene(false);
  if (keep) play();
}
function motionPanel() {
  const s = sports[sport];
  $('motion').hidden = false;
  $('catalogName').innerHTML = tr('动作库', 'Movement') + '<small>04</small>';
  $('parts').innerHTML =
    '<div class="sports">' +
    sports
      .map(
        (v, i) =>
          '<button data-sport="' +
          i +
          '" aria-pressed="' +
          (i === sport) +
          '"><svg width="32" height="34" viewBox="0 0 38 40" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
          sportGlyph[v.id] +
          '"/></svg><span>' +
          t(v.name) +
          '<small>' +
          t(v.note) +
          '</small></span><i></i></button>'
      )
      .join('') +
    '</div>' +
    '<div class="motionContext"><label for="motionSelect">' +
    tr('跟踪结构', 'Track a structure') +
    '</label><select id="motionSelect"><option value="">' +
    tr('全部结构联动', 'All structures') +
    '</option>' +
    Object.keys(meshes)
      .map((id) => '<option value="' + id + '">' + esc(byName(id)) + '</option>')
      .join('') +
    '</select><p id="focusExplain"></p></div>' +
    '<div class="layerMenu"><div class="row"><b>' +
    tr('运动图层', 'Layers') +
    '</b><button id="showAll" class="quiet">' +
    tr('全显', 'Show all') +
    '</button></div>' +
    [
      [bones, tr('骨骼 · 含腓骨', 'Bones')],
      [caps, tr('关节软骨', 'Cartilage')],
      [['ml', 'mm'], tr('内外侧半月板', 'Menisci')],
      [['acl', 'pcl'], tr('交叉韧带', 'Cruciate ligaments')],
      [['mcl', 'lcl'], tr('侧副韧带', 'Collateral ligaments')],
      [extras, tr('脂肪垫与后囊', 'Fat pad & capsule')],
    ]
      .map(
        ([keys, title]) =>
          '<label><input data-set="' +
          keys.join(',') +
          '" type="checkbox" ' +
          (keys.every((k) => hidden.has(k)) ? '' : 'checked') +
          '>' +
          title +
          '</label>'
      )
      .join('') +
    '</div>';
  syncFocus();
  all('[data-sport]').forEach((b) => (b.onclick = () => changeSport(+b.dataset.sport)));
  $('motionSelect').onchange = (e) => focusMotion(e.target.value);
  $('showAll').onclick = () => {
    hidden.clear();
    motionFocus = '';
    showAngle = true;
    display = 'solid';
    solo = false;
    syncFocus();
    updateScene();
  };
  all('[data-set]').forEach(
    (c) =>
      (c.onchange = () => {
        const keys = c.dataset.set.split(',');
        if (!c.checked && new Set([...hidden, ...keys]).size >= meshKeys.length) {
          c.checked = true;
          return;
        }
        keys.forEach((k) => (c.checked ? hidden.delete(k) : hidden.add(k)));
        if (hidden.has(motionFocus)) {
          motionFocus = '';
          showAngle = true;
        }
        solo = false;
        display = 'solid';
        syncFocus();
        updateScene(false);
      })
  );
  $('lockBar').innerHTML = [
    ['world', '随动作', 'Natural'],
    ['tibia', '固定小腿', 'Fix shin'],
    ['femur', '固定大腿', 'Fix thigh'],
  ]
    .map(
      ([k, z, e]) =>
        '<button data-lock="' + k + '" aria-pressed="' + (lock === k) + '">' + tr(z, e) + '</button>'
    )
    .join('');
  all('[data-lock]').forEach(
    (b) =>
      (b.onclick = () => {
        lock = b.dataset.lock;
        all('[data-lock]').forEach((c) => c.setAttribute('aria-pressed', c === b));
        draw();
      })
  );
  $('motion').innerHTML =
    '<div class="playerTop"><button id="play"></button><b id="phaseName"></b><span id="percent"></span><button id="pinFrame"></button><output id="delta"></output><div class="flex">' +
    [0.25, 0.5, 1]
      .map(
        (n, i) =>
          '<button data-speed="' +
          n +
          '" aria-pressed="' +
          (speed === n) +
          '">' +
          ['¼', '½', '1'][i] +
          '×</button>'
      )
      .join('') +
    '</div></div>' +
    '<div class="timeline"><button id="previous" aria-label="' +
    tr('上一帧', 'Previous frame') +
    '">‹</button><input id="phaseSlider" type="range" aria-label="' +
    tr('动作周期', 'Movement cycle') +
    '" min="0" max="1000"><button id="nextFrame" aria-label="' +
    tr('下一帧', 'Next frame') +
    '">›</button></div>' +
    '<div class="cues">' +
    s.cues
      .map(
        (cue, i) =>
          '<button data-time="' +
          cue[0] +
          '" title="' +
          cue[1 + lang] +
          '"><i>' +
          String(i + 1).padStart(2, '0') +
          '</i>' +
          cue[1 + lang] +
          '</button>'
      )
      .join('') +
    '</div>';
  $('play').innerHTML = playing ? icon('pause') + tr('暂停', 'Pause') : icon('play') + tr('播放', 'Play');
  $('play').onclick = () => (playing ? pause() : play());
  const seek = (x) => {
    pause();
    phase = x;
    syncAngles();
    draw();
  };
  $('phaseSlider').oninput = (e) => seek(+e.target.value / 1000);
  $('previous').onclick = () => seek((phase + 0.99) % 1);
  $('nextFrame').onclick = () => seek((phase + 0.01) % 1);
  all('[data-time]').forEach((b) => (b.onclick = () => seek(+b.dataset.time)));
  all('[data-speed]').forEach(
    (b) =>
      (b.onclick = () => {
        speed = +b.dataset.speed;
        all('[data-speed]').forEach((c) => c.setAttribute('aria-pressed', c === b));
      })
  );
  const poly = Array.from(
    { length: 151 },
    (_, i) => i * 2 + ',' + (91 - 0.8 * sampleMotion(s, i / 150)).toFixed(2)
  ).join(' ');
  const values = s.pose.map((p) => p[1]);
  const previousCanvas = athlete ? $('athlete') : null;
  $('detail').innerHTML =
    '<div class="meter"><div><div class="eyebrow">' +
    tr('左膝屈曲角', 'LEFT KNEE FLEXION') +
    '</div><output id="degrees"></output></div><div><span>' +
    t(s.name) +
    '</span><small>' +
    s.period.toFixed(2) +
    ' s / ' +
    tr('周期', 'cycle') +
    '</small></div></div>' +
    '<div class="athleteStage"><canvas id="athlete" aria-label="' +
    tr('运动员全身姿态，可拖动旋转', 'Drag to rotate the athlete') +
    '"></canvas><small>' +
    icon('spin', 13) +
    tr('拖动旋转 · 双击复位', 'Drag to orbit · Double-click to reset') +
    '</small></div>' +
    '<div class="row plotHead"><h3>' +
    tr('屈曲曲线', 'Flexion curve') +
    '</h3><small>' +
    Math.min(...values) +
    '° – ' +
    Math.max(...values) +
    '°</small></div>' +
    '<svg id="plot" viewBox="0 0 300 102" aria-label="' +
    tr('点击曲线定位', 'Seek on curve') +
    '"><defs><linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#67e8d2" stop-opacity=".32"/><stop offset="1" stop-color="#67e8d2" stop-opacity=".015"/></linearGradient></defs>' +
    '<path d="M0 11H300 M0 51H300 M0 91H300" fill="none" stroke="#39505c" stroke-dasharray="3 4"/><polygon points="0,91 ' +
    poly +
    ' 300,91" fill="url(#areaColor)"/><polyline points="' +
    poly +
    '" fill="none" stroke="#81edd8" stroke-width="2.15"/><g id="pinnedLine"></g><g id="curveCursor"><path d="M0 6v87" stroke="#ffba72" stroke-width="1.25"/><circle id="curveDot" r="5" cx="0" fill="#ffb766" stroke="#142631" stroke-width="2"/></g></svg>' +
    '<p id="readCue"></p><div class="row flexControl"><label for="flexion">' +
    tr('手动屈伸', 'Free flexion') +
    '</label><small>0° — 100°</small></div><input id="flexion" aria-label="' +
    tr('屈曲角度', 'Flexion angle') +
    '" type="range" min="0" max="100" step="' +
    1 / DATA.motion.stepsPerDegree +
    '">' +
    '<div class="motionNote">' +
    tr(
      '教学动画。半月板随胫骨移动，韧带用可变形束示意。角度和节奏为预设，不能推算个人受力或安全范围。',
      'Teaching animation. Menisci follow the tibia. Ligaments are fitted bundles. Presets cannot predict individual loads or safe limits.'
    ) +
    '</div>';
  $('pinFrame').onclick = () => {
    pause();
    pinned = pinned ? null : { angle: flex, phase: manual ? null : phase };
    paintPin();
    draw();
  };
  paintPin();
  const plot = $('plot'),
    scrub = (e) => {
      const v = new DOMPoint(e.clientX, e.clientY).matrixTransform(plot.getScreenCTM().inverse());
      seek(limit(v.x / 300, 0, 1));
    };
  plot.onpointerdown = (e) => {
    plot.setPointerCapture(e.pointerId);
    scrub(e);
  };
  plot.onpointermove = (e) => {
    if (plot.hasPointerCapture(e.pointerId)) scrub(e);
  };
  $('flexion').oninput = (e) => {
    pause();
    manual = true;
    flex = verifiedAngle(+e.target.value);
    thigh = flex * 0.64;
    draw();
  };
  if (previousCanvas) $('athlete').replaceWith(previousCanvas);
  else if (renderer) athlete = createAthlete($('athlete'));
}
