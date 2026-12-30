// A published run of panels has one index, including both pointers and captions.
// A related example requires an explicit click and keeps its own diagnosis.
const directPair = (id) => DATA.paired.find((s) => s.direct.includes(id));
const pairedTrack = (id) => directPair(id) || DATA.paired.find((s) => s.related.includes(id));
const pairCount = DATA.paired.reduce((n, s) => n + s.direct.length, 0);
const serialCount = DATA.paired.reduce((n, s) => n + (s.sampling==='serial' ? s.direct.length : 0), 0);
const sampleName = s => s.sampling==='serial' ? tr('连续切片','Serial') : tr('同次选层','Selected');
function pairMode(e) {
  if (!pairedTrack(e.id)) return '';
  return `<button id="pairView" aria-pressed="false">${icon('compare',16)}${directPair(e.id)
    ? tr('同步 · ', 'Paired · ') + sampleName(directPair(e.id)) : tr('相关病例同步', 'Related cine')}</button>`;
}
function pairTools(e) {
  const card = (key) => `<article class="panel">
    <div class="row"><h3 id="title${key}"></h3><small id="layer${key}"></small></div>
    <p id="note${key}"></p>
    <button class="mri" id="pair${key}" aria-label="${tr('放大查看','Enlarge slice')}">
      <canvas></canvas><svg viewBox="0 0 100 100" aria-hidden="true"></svg>
    </button>
    <div class="figurelabel" id="credit${key}"></div>
  </article>`;
  return `<div class="pairState"><small id="pairStateText">${directPair(e.id)
    ? tr('同步组与下方静态图可来自不同病例。', 'Paired and still examples may use different cases.')
    : tr('本分型只有静态图。', 'Only stills for this subtype.')}
    ${!directPair(e.id) && pairedTrack(e.id) ? tr('另可对照','Related example') + ' · ' + esc(t(pairedTrack(e.id).title)) : ''}</small>
    <button id="localPair" class="quiet">${tr('配对本机序列', 'Pair local scan')}</button></div>
    <section id="paired" hidden>
      <div id="pairTop"><b id="pairTitle"></b><span id="pairPlane"></span>
        <button id="pairFocus">${icon('focus',15)}${tr('专注阅片','Focus')}</button></div>
      <p id="pairWarning"></p>
      <div id="pairDeck">
        <div class="cineBar">
          <button id="pairPlay" class="primary"></button>
          <button id="pairHome">${tr('首层','First')}</button>
          <select id="pairRate" aria-label="${tr('同步速度','Paired speed')}">
            ${[0.5,1,2,4].map(v=>`<option value="${v}" ${v === 1?'selected':''}>${v}${tr(' 层/秒',' fps')}</option>`).join('')}
          </select>
          <button id="pairReverse" hidden>${tr('反转本机层序','Reverse local order')}</button>
        </div>
        <div class="cineBar cineTimeline">
          <button id="pairPrev" aria-label="${tr('同步上一层','Previous pair')}">${icon('next')}</button>
          <input id="pairSeek" type="range" min="0" value="0" aria-label="${tr('同步层面','Paired layer')}">
          <button id="pairNext" aria-label="${tr('同步下一层','Next pair')}">${icon('next')}</button>
          <output id="pairIndex" for="pairSeek"></output>
        </div>
      </div>
      <div id="pairFit" hidden>
        <div role="group" aria-label="${tr('参考图显示方式','Reference view')}">
          <button id="pairAlign" aria-pressed="true">${tr('解剖对齐','Align')}</button>
          <button id="pairRaw" aria-pressed="false">${tr('看原图','Original')}</button>
        </div>
        <button id="pairPoints" aria-pressed="false">${tr('显示配准点','Landmarks')}</button>
        <button id="pairZoom" aria-pressed="false">${tr('双侧局部放大','Zoom both')}</button>
        <small id="pairError"></small>
        <button id="pairOther" hidden></button>
      </div>
      <details id="pairMap" hidden>
        <summary>${tr('逐层差异与图号','Compare individual layers')}</summary>
        <div id="pairRows"></div>
      </details>
      <div id="pairCards" class="libImages">${card('Case')}${card('Normal')}</div>
      <small id="pairFoot"></small>
    </section>`;
}
function pairPointer([x,y],color) {
  const dx=x>60?-1:1, dy=y>50?-1:1;
  const d=`M${x+dx*2} ${y+dy*2}l${dx*10} ${dy*10}h${dx*6}`;
  return `<g data-pin="1" fill="none" stroke-linecap="round">
    <path d="${d}" stroke="#001422" stroke-width="1.4"/><path d="${d}" stroke="${color}" stroke-width=".74"/>
    <circle cx="${x}" cy="${y}" r="2.1" stroke="#07141c" stroke-width="1.25"/>
    <circle cx="${x}" cy="${y}" r="2.1" stroke="${color}" stroke-width=".65"/>
  </g>`;
}
// Matrix coefficients in percent of tile width. Never transform the entire contact sheet.
function mapNormal([x,y], [a,b,tx,ty]) {
  return [a*x-b*y+tx,b*x+a*y+ty];
}
// Use one fixed window for the whole run. Following the pin independently
// on each side would conceal residual offsets and make anatomy jump during playback.
function pairWindow(frames) {
  const pins = frames.flatMap(f=>[f.caseAt, mapNormal(f.normalAt, f.fit.matrix)]);
  const bounds = [0,1].map(i=>[Math.min(...pins.map(p=>p[i])),Math.max(...pins.map(p=>p[i]))]);
  const side = Math.min(100, Math.max(46,...bounds.map(([lo,hi])=>hi-lo+16)));
  const scale = 100/side;
  return [scale,0,...bounds.map(([lo,hi])=>-scale*Math.max(0,Math.min(100-side,(lo+hi-side)/2)))];
}
function fitMarker(point,i) {
  const [x,y]=point;
  return `<g data-fit="${i+1}" transform="translate(${x},${y})" stroke="#e4f7ff" stroke-width=".42">
    <circle r="1.1" fill="#0c2234"/><path d="M-3 0h2M1 0h2M0-3v2M0 1v2"/>
    <text x="${x>91?-6:3}" y="-1.2" fill="white" stroke="#0c2234" stroke-width="1.1" paint-order="stroke" font-size="4">${i+1}</text></g>`;
}
function bindPairs(e, enter) {
  const main = pairedTrack(e.id);
  const choices = [main, ...DATA.paired.filter(s=>s.extra?.includes(e.id))];
  const buffer = document.createElement('canvas');
  let aligned=true, points=false, zoom=false, crop;
  const panel = $('paired'), range = $('pairSeek'), play = $('pairPlay');
  const sides = ['Case','Normal'];
  const reader = $('reading');
  const focus = $('pairFocus');
  const escapeFocus = (event) => {
    if (event.key === 'Escape' && !$('modal').open) focus.click();
  };
  focus.onclick = () => {
    const active = reader.classList.toggle('focusedPair');
    if (active) document.addEventListener('keydown', escapeFocus);
    else document.removeEventListener('keydown', escapeFocus);
    focus.textContent = active ? tr('退出专注','Exit focus') : tr('专注阅片','Focus');
    focus.setAttribute('aria-pressed',active);
    reader.scrollIntoView({block:'start'});
  };
  let timer = 0, version = 0, track, ref, sheets, index = 0, local, reversed = false;
  function run(on) {
    clearInterval(timer);
    timer = 0;
    if (on && sheets && !panel.hidden) {
      timer = setInterval(() => {
        if (document.hidden || $('modal').open || !panel.isConnected) return run(false);
        draw((index+1)%track.frames.length);
      },1000/Number($('pairRate').value));
    }
    play.dataset.playing = timer ? '1' : '0';
    play.innerHTML = icon(timer?'pause':'play',15) + (timer
      ? tr('暂停','Pause') : tr('同步播放','Play both'));
  }
  function hide() {
    ++version;
    run(false);
    document.removeEventListener('keydown', escapeFocus);
    reader.classList.remove('focusedPair');
    focus.textContent=tr('专注阅片','Focus');
    focus.setAttribute('aria-pressed','false');
    panel.hidden = true;
    panel.dataset.ready = '0';
    for (const side of sides) {
      const host = $('pair'+side);
      host.querySelector('canvas').width = 0;
      host.querySelector('svg').replaceChildren();
      delete host.dataset.layer;
    }
    local = null;
    sheets = null;
    $('pairView')?.setAttribute('aria-pressed','false');
    $('localPair').setAttribute('aria-pressed','false');
    $('pairStateText').hidden = false;
    $('libHintText').parentElement.hidden = false;
    $('stills').hidden = false;
    if ($('cycleVisits')) $('cycleVisits').hidden = false;
  }
  function draw(i) {
    if (!sheets) return;
    const f = track.frames[i];
    index = i;
    range.value = i;
    $('pairIndex').value = (i+1) + ' / ' + track.frames.length;
    $('pairPrev').disabled = !i;
    $('pairNext').disabled = i === track.frames.length-1;
    if (!local) {
      $('pairRows').querySelector('[aria-current]')?.removeAttribute('aria-current');
      $('pairRows').children[i].setAttribute('aria-current','step');
    }
    const matrix = !local && aligned ? f.fit.matrix : null;
    const windowFit = matrix && zoom ? crop : null;
    if (!local) {
      $('pairZoom').setAttribute('aria-pressed',!!windowFit);
      $('pairZoom').textContent = windowFit
        ? tr('还原全图','Full field')+' · '+windowFit[0].toFixed(1)+'×' : tr('双侧局部放大','Zoom both');
      const [raw,fit]=f.fit.error;
      $('pairError').textContent = aligned
        ? tr('三点拟合误差 ', 'Landmark RMS ') + raw.toFixed(1)+'% → '+fit.toFixed(1)+'%' + tr(' 画宽',' of width')
        : tr('原图 · 未对齐','Original · unaligned');
      $('pairError').classList.toggle('coarse',aligned && fit>4);
      $('pairAlign').setAttribute('aria-pressed',aligned);
      $('pairRaw').setAttribute('aria-pressed',!aligned);
      $('pairPoints').setAttribute('aria-pressed',points);
      $('pairPoints').textContent=points ? tr('隐藏配准点','Hide points') : tr('显示配准点','Landmarks');
    }
    sides.forEach((key,j) => {
      const host = $('pair'+key), canvas = host.querySelector('canvas');
      const pos = j ? f.ref : i;
      const layer = j ? f.ref+1 : f.label;
      host.dataset.layer = layer;
      $('layer'+key).textContent = j ? tr('参考层 ','Ref ') + layer : local ? tr('本机层 ','Slice ') + layer : frameLabel(f);
      if (!j && local) {
        const buf = sheets[0][pos], side = Math.max(buf.width,buf.height);
        canvas.width = canvas.height = side;
        canvas.getContext('2d').drawImage(buf,(side-buf.width)/2,(side-buf.height)/2);
      } else if ((j && matrix) || windowFit) {
        drawSlice(buffer,sheets[j],j ? ref : {size:320,columns:track.frames.length},pos);
        canvas.width = canvas.height = ref.size;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#000';
        ctx.fillRect(0,0,ref.size,ref.size);
        ctx.save();
        for (const transform of [windowFit,j && matrix]) {
          if (!transform) continue;
          const [a,b,tx,ty]=transform;
          ctx.transform(a,b,-b,a,tx*ref.size/100,ty*ref.size/100);
        }
        ctx.drawImage(buffer,0,0);
        ctx.restore();
      } else drawSlice(canvas,sheets[j],j ? ref : {size:320,columns:track.frames.length},pos);
      const position = p => {
        const q = j && matrix ? mapNormal(p,matrix) : p;
        return windowFit ? mapNormal(q,windowFit) : q;
      };
      const point = j ? f.normalAt : f.caseAt;
      const label = !showPins ? '' : point ? pairPointer(position(point),colors[j])
          : (!j && local ? markerSvg(f.pins) : '');
      const marks = !local && points ? f.fit.points.map((v,n)=>fitMarker(position(v.slice(j*2,j*2+2)),n)).join('') : '';
      host.querySelector('svg').innerHTML = label + marks;
      $('note'+key).textContent = t(j ? f.normalNote : f.caseNote);
    });
    panel.dataset.ready='1';
  }
  function seek(i) {
    run(false);
    draw(Math.min(Math.max(0,i),track.frames.length-1));
  }
  function frameLabel(frame) {
    return tr('原图 ','Panel ') + frame.label;
  }
  function populateMap(frames) {
    $('pairRows').replaceChildren(...frames.map((f,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      for (const [heading, note] of [[frameLabel(f),f.caseNote],[tr('参考层 ','Ref ')+(f.ref+1),f.normalNote]]) {
        const side = document.createElement('span'), title = document.createElement('b');
        title.textContent = heading;
        side.append(title,t(note));
        button.append(side);
      }
      button.onclick = () => {
        seek(i);
        $('pairMap').open = false;
        $('pairMap').querySelector('summary').focus({preventScroll:true});
        $('pairMap').scrollIntoView({block:'nearest'});
      };
      return button;
    }));
    $('pairMap').hidden = false;
  }
  async function start(s, slot) {
    enter();
    const ticket = ++version;
    panel.dataset.ready = '0';
    $('pairMap').hidden = true;
    $('pairMap').open = false;
    $('pairRows').replaceChildren();
    $('pairFit').hidden = true;
    $('pairOther').hidden = !!slot || choices.length < 2;
    if (!slot && choices.length > 1) {
      const alt = choices[(choices.indexOf(s)+1)%choices.length];
      $('pairOther').textContent = (alt.different ? tr('相关病例 · ','Related · ') : tr('换看 ','Switch to ')) + planeName(alt.plane) + ' · ' + sampleName(alt);
      $('pairOther').onclick = () => start(alt);
    }
    local = slot;
    track = s;
    zoom = false;
    crop = local ? null : pairWindow(s.frames);
    ref = DATA.contrast.find(v=>v.id===track.reference);
    panel.dataset.track = track.id;
    panel.hidden = false;
    $('pairStateText').hidden = true;
    $('libHintText').parentElement.hidden = true;
    $('stills').hidden = true;
    if ($('cycleVisits')) $('cycleVisits').hidden = true;
    $('normalView').setAttribute('aria-pressed','false');
    $(local?'localPair':'pairView').setAttribute('aria-pressed','true');
    $('pairReverse').hidden = !local;
    $('pairCards').hidden = $('pairDeck').hidden = true;
    $('pairFoot').hidden = false;
    $('pairTitle').textContent = (!local && (s.different || s.related.includes(e.id)) ? tr('相关病例 · ','Related case · ') : '') + t(s.title);
    panel.dataset.sampling = local ? 'local' : s.sampling;
    $('pairPlane').textContent = (local ? '' : sampleName(s) + ' · ') + planeName(s.plane) + ' · ' + s.frames.length + tr(' 组',' pairs');
    $('pairWarning').textContent = (s.sampling==='selected' ? tr('同一次检查，未确认层层相邻。','Same examination. Adjacency unconfirmed. ') : '') + t(s.note);
    $('pairFoot').textContent = tr('正在读取两组图像…','Reading both series…');
    $('titleCase').textContent = local ? tr('本机影像','Local MRI') : tr('病例 MRI','Case MRI');
    $('titleNormal').textContent = ref.id==='aclref' ? tr('健康 ACL 参考','Healthy ACL') : tr('健康志愿者','Healthy volunteer');
    $('creditCase').innerHTML = local ? esc(s.figure) : credit(s.source,s.figure);
    $('creditNormal').innerHTML = credit(ref.source,ref.id==='aclref' ? 'ROI' : t(ref.order));
    range.max = s.frames.length-1;
    try {
      const result = await Promise.all([
        local ? localFrames(slot,s) : fetchImage('cine/pair-'+s.id+'.webp'),
        fetchImage('cine/'+ref.file)
      ]);
      if (ticket !== version || !panel.isConnected) return;
      if ((!local && (result[0].width!==320*s.frames.length || result[0].height!==320)) ||
          result[1].width!==ref.columns*ref.size || result[1].height!==Math.ceil(ref.frames/ref.columns)*ref.size)
        throw Error('Incorrect paired MRI dimensions');
      sheets = result;
      if (!local) populateMap(s.frames);
      $('pairFit').hidden = !!local;
      $('pairCards').hidden = $('pairDeck').hidden = false;
      $('pairFoot').textContent = (s.mirrored ? tr('病例已水平镜像以统一方向。','Case mirrored horizontally. ') : '') +
        (local ? tr('按相对层序配对，位置未经配准。仅显示你在本机添加的标记。','Matched by relative order only. Only your own markers are shown.')
          : tr('两人来自不同检查。按三处解剖标志平移、旋转和等比缩放参考图，边缘可能裁切。误差仅表示三点的拟合残差，不能据此测量病灶。图中原有箭头保留。',
               'Different exams. A three-point similarity fit moves, rotates and scales the reference only. Edges may be cropped. RMS describes these points, not clinical accuracy. Original arrows remain.'));
      draw(0);
      run(!local && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (err) {
      if (ticket !== version || !panel.isConnected) return;
      $('pairFoot').textContent = tr('序列未能完整解码。请切回静态对照。','Series could not be decoded. Return to stills.');
      console.warn('Pair decoding failed',s.id,err.name);
    }
  }
  if ($('pairView')) $('pairView').onclick = () => start(pairedTrack(e.id));
  $('pairAlign').onclick = () => { aligned=true; draw(index); };
  $('pairRaw').onclick = () => { aligned=false; zoom=false; draw(index); };
  $('pairZoom').onclick = () => { zoom=!zoom; aligned=true; points=false; draw(index); };
  $('pairPoints').onclick = () => { points=!points; zoom=false; draw(index); };
  play.onclick = () => run(!timer);
  $('pairHome').onclick = () => seek(0);
  $('pairNext').onclick = () => seek(index+1);
  $('pairPrev').onclick = () => seek(index-1);
  range.oninput = () => seek(+range.value);
  $('pairRate').onchange = () => run(!!timer);
  for (const key of sides) {
    const el = $('pair'+key);
    el.onclick = () => {
      run(false);
      const canvas = el.querySelector('canvas');
      dialog($('pairTitle').textContent+' · '+$('layer'+key).textContent,
        '<div class="big"><div class="mri" id="bigPair"><canvas></canvas>'+el.querySelector('svg').outerHTML+
        '</div><p>'+esc($('note'+key).textContent)+'</p><small>'+$('credit'+key).innerHTML+'</small></div>');
      const zoom = $('bigPair').querySelector('canvas');
      zoom.width = zoom.height = canvas.width;
      zoom.getContext('2d').drawImage(canvas,0,0);
    };
  }
  // Use only explicitly selected, oriented volumes. No automatic diagnosis,
  // order inferred from file names or transfer of published pins onto local data.
  async function localFrames(slot,s) {
    const v = slot.series[slot.index], frames = [];
    for (const f of s.frames) {
      const buf = document.createElement('canvas');
      await v.draw(buf,Number(f.label)-1,slot.ww,slot.wc);
      const side = Math.max(buf.width,buf.height);
      if (side > 768) {
        const small = document.createElement('canvas');
        small.width=Math.max(1,Math.round(buf.width*768/side));
        small.height=Math.max(1,Math.round(buf.height*768/side));
        small.getContext('2d').drawImage(buf,0,0,small.width,small.height);
        frames.push(small);
      } else frames.push(buf);
    }
    return frames;
  }
  function useLocal(slot) {
    const v = slot.series[slot.index];
    const r = DATA.contrast.find(a=>a.id.startsWith('normal') && a.plane===v.plane);
    const count = Math.min(r.frames,v.count);
    const first = Math.max(0,Math.min(v.count-count,slot.at-Math.floor(count/2)));
    const refFirst = Math.max(0,Math.min(r.frames-count,(r.peaks[e.part] ?? 12)-Math.floor(count/2)));
    const frames = Array.from({length:count},(_,i)=>{
      const pos = first+(reversed?count-1-i:i);
      const pins = slot.marks.get([e.part,slot.index,pos].join('/')) || [];
      return {label:String(pos+1),ref:refFirst+i,pins,
        caseNote:pins.some(Boolean) ? ['本层有手动标记。','Your manual pins on this slice.'] : ['本层无手动标记。','No manual pins here.'],
        normalNote:r.order};
    });
    start({id:'local',title:['本机序列对照','Local comparison'],plane:v.plane,reference:r.id,figure:v.kind,frames,
      note:[(reversed?'逆序':'正序')+' · 从本机当前层附近取连续片。请核对侧别与方向，选中的条目不代表本机诊断。',
            (reversed?'Reverse':'Forward')+' · Consecutive slices near your current layer. Check side and direction. No diagnosis is implied.']},slot);
  }
  $('pairReverse').onclick = () => {reversed = !reversed; useLocal(local);};
  $('localPair').onclick = () => {
    run(false);
    const choices = slots.map((slot,i)=>{
      const v=slot.series[slot.index];
      if (!v || slot.training || v.count<2 || !['sagittal','coronal','axial'].includes(v.plane)) return '';
      return `<button data-use-local="${i}">${tr('序列 ','Scan ')}${i+1} · ${planeName(v.plane)} · ${v.count}</button>`;
    }).join('');
    dialog(tr('与健康志愿者同切面对照','Compare with a healthy volunteer'),
      '<p>'+tr('在“我的 MRI”导入带方向的多层 DICOM 或 NIfTI，选好序列和中心层，再回到本条目。可逐层添加手动标记。截图、方向未知或单张图无法同步。',
      'Import an oriented DICOM or NIfTI stack in My MRI. Select a series and center slice, add pins, then return here. Single images and unknown planes are excluded.')+
      '</p><div class="flex">'+choices+'<button id="pairImport" class="primary">'+tr('导入我的 MRI','Import my MRI')+'</button></div>');
    $('pairImport').onclick = () => {$('modal').close(); $('readLocal').click();};
    all('[data-use-local]').forEach(b=>b.onclick=()=>{
      $('modal').close();
      reversed = false;
      useLocal(slots[+b.dataset.useLocal]);
    });
  };
  return {hide, paint:()=>{if (sheets) draw(index);}, pause:()=>run(false)};
}
