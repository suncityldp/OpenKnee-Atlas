"""End-to-end checks for the bundled anatomical atlas and motion workspace."""
import json
from struct import iter_unpack

from smoke import LAYERS, ROOT, SURFACES, anatomy_catalog, layer_tracks, run_offline


PEAKS = [(730, 63), (550, 97), (480, 99), (270, 86)]


def model_frame(p):
    """Compare real WebGL output within a run, independent of GPU and pixel ratio."""
    result = p.locator('#model').evaluate("""canvas => {
        const sample = document.createElement('canvas')
        sample.width = sample.height = 96
        const g = sample.getContext('2d')
        g.drawImage(canvas, 0, 0, 96, 96)
        const pixels = g.getImageData(0, 0, 96, 96).data
        let visible = 0
        for (let i = 3; i < pixels.length; i += 4) visible += pixels[i] > 0
        return visible > 12 ? sample.toDataURL() : ''
    }""")
    assert result, 'Empty model canvas'
    return result


def count(p, expected):
    assert p.locator('#scene').get_attribute('data-count') == str(expected), expected
    if p.locator('#visibleN').count():
        assert p.locator('#visibleN').inner_text().startswith(f'{expected} / {len(SURFACES)}')
        assert p.locator('[data-eye][aria-pressed=true]').count() == expected


def check_atlas(p, anatomy):
    loc = p.locator
    assert loc('#gfx').is_hidden()
    assert loc('#parts [data-key]').count() == len(anatomy)
    assert set(loc('[data-eye]').evaluate_all('a=>a.map(e=>e.dataset.eye)')) == SURFACES
    count(p, len(SURFACES))
    search = loc('#partSearch')
    for term, keys in [('ACL', {'acl'}), ('半月板', {'ml', 'mm'}), ('unknown-example', set())]:
        search.fill(term)
        found = loc('#parts [data-key]:visible').evaluate_all('a=>a.map(e=>e.dataset.key)')
        assert set(found) == keys, (term, found)
        assert loc('#noPart').is_visible() == (not keys)
    search.fill('')
    loc('[data-key=acl]').click()
    loc('[data-eye=femur]').click()
    count(p, len(SURFACES) - 1)
    assert loc('[data-key=acl]').get_attribute('aria-pressed') == 'true'
    assert loc('#labels [data-tag=femur]').count() == 0
    loc('#restoreParts').click()
    count(p, len(SURFACES))
    assert loc('#scene').get_attribute('data-mode') == 'solid'
    for mode in ('xray', 'spread'):
        loc('#mode-' + mode).click()
        assert loc('#scene').get_attribute('data-mode') == mode
        frames = []
        for level in (18, 81):
            loc('#adjustValue').fill(str(level))
            assert loc('#adjustRead').inner_text() == f'{level}%'
            frames.append(model_frame(p))
        assert frames[0] != frames[1], mode

    loc('#mode-cut').click()
    assert loc('#scene').get_attribute('data-mode') == 'cut'
    assert loc('#tags').is_disabled() and loc('#labels [data-tag]').count() == 0
    sections = set()
    for axis in ('x', 'z', 'y'):
        loc('#axis').select_option(axis)
        loc('#adjustValue').fill('0')
        at_center = model_frame(p)
        loc('#adjustValue').fill('8')
        assert loc('#adjustRead').inner_text() == '8 mm'
        shifted = model_frame(p)
        assert at_center != shifted, axis
        loc('#flip').click()
        reverse = model_frame(p)
        assert reverse != shifted, axis
        sections.add(at_center)
    assert len(sections) == 3
    loc('#mode-solid').click()
    assert loc('#tags').is_enabled() and loc('#adjust').is_hidden()
    assert loc('#labels .target').get_attribute('data-tag') == 'acl'
    orientation = loc('#orientation').inner_html()
    loc('#spin').click()
    p.wait_for_function('v=>document.querySelector("#orientation").innerHTML!==v', arg=orientation)
    loc('#reset').click()
    assert loc('#spin').get_attribute('aria-pressed') == 'false'
    loc('#expand').click()
    assert loc('#explore.wide').count() and loc('#expand').get_attribute('aria-pressed') == 'true'
    p.keyboard.press('Escape')
    assert loc('#explore.wide').count() == 0 and loc('#expand').get_attribute('aria-pressed') == 'false'
    print('PASS anatomy search, independent visibility, opacity, separation, three section axes, focus mode')


def check_controls(p):
    loc = p.locator
    timeline = loc('#phaseSlider')
    # A running timeline may span a constant-angle interval, e.g. the bottom of the squat.
    for speed in ('0.25', '0.5', '1'):
        button = loc(f'[data-speed="{speed}"]')
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
    for i, (peak, degrees) in enumerate(PEAKS):
        loc(f'[data-sport="{i}"]').click()
        p.wait_for_function('v=>document.querySelector("#phaseSlider").value!==v', arg=timeline.input_value())
        loc('#play').click()
        assert loc('#play').inner_text().strip() == '播放'
        paused = timeline.input_value()
        p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        assert timeline.input_value() == paused
        timeline.fill(str(peak))
        assert loc('#degrees').inner_text() == f'{degrees}°'
        assert loc('#percent').inner_text() == f'{peak // 10}%'
        assert abs(float(loc('#curveDot').get_attribute('cy')) - (91 - degrees * .8)) < .01
        assert loc('#plot polyline').evaluate('e=>e.points.length') > 100
        assert loc('[data-time][aria-pressed=true]').count() == 1
        assert loc('#readCue').inner_text().strip()
        loc('[data-time="0"]').click()
        assert timeline.input_value() == '0'
        loc('#previous').click()
        assert timeline.input_value() == '990'
        loc('#nextFrame').click()
        assert timeline.input_value() == '0'
    plot = loc('#plot')
    box = plot.bounding_box()
    plot.click(position={'x': box['width'] / 2, 'y': box['height'] / 2})
    assert abs(float(timeline.input_value()) - 500) <= 8
    loc('#flexion').fill('22')
    first = loc('#athlete').screenshot()
    loc('#flexion').fill('80')
    assert loc('#degrees').inner_text() == '80°' and loc('#percent').inner_text() == '—'
    assert loc('#curveCursor').is_hidden()
    assert loc('[data-time][aria-pressed=true]').count() == 0
    assert loc('#athlete').screenshot() != first, 'Athlete did not follow manual flexion'
    orientations = set()
    for key in ('tibia', 'femur', 'world'):
        control = loc(f'[data-lock="{key}"]')
        control.click()
        assert control.get_attribute('aria-pressed') == 'true'
        assert loc('#degrees').inner_text() == '80°'
        orientations.add(model_frame(p))
    assert len(orientations) == 3, 'Camera lock did not alter the rendered pose'
    timeline.fill('270')
    assert loc('#curveCursor').is_visible() and loc('#degrees').inner_text() == '86°'
    loc('[data-view="90"]').click()
    assert loc('#angleValue').text_content() == '86°'
    loc('#pinFrame').click()
    assert loc('#baselineRay').count() == 1 and loc('#pinnedLine circle').count() == 1
    timeline.fill('500')
    assert loc('#degrees').inner_text() == '42°'
    assert loc('#delta').inner_text() == 'Δ -44°'
    loc('#angle').click()
    assert loc('#angleValue').count() == 0
    loc('#angle').click()
    assert loc('#angleValue').text_content() == '42°'
    loc('#pinFrame').click()
    assert not loc('#delta').inner_text() and loc('#baselineRay').count() == 0
    timeline.fill('270')
    loc('#athlete').press('ArrowRight')
    assert timeline.input_value() == '270', 'Athlete orbit advanced the paused timeline'
    loc('#athlete').press('Home')
    loc('#play').click()
    p.wait_for_function('()=>document.querySelector("#phaseSlider").value!=="270"')
    loc('#play').click()
    print('PASS playback, speeds, four peak poses, phase cues, chart, manual flexion, athlete and lock modes')


def check_tracking(p):
    loc = p.locator
    loc('#toMotion').click()
    loc('#phaseSlider').fill('250')
    tracked = loc('#motionSelect')
    assert tracked.input_value() == 'acl'
    assert loc('#scene').get_attribute('data-mode') == 'xray'
    choices = tracked.locator('option').evaluate_all('a=>a.map(e=>e.value)')
    assert len(choices) == len(SURFACES) + 1 and set(choices) == SURFACES | {''}
    for key in sorted(SURFACES):
        tracked.select_option(key)
        assert loc('#labels .target').get_attribute('data-tag') == key
        count(p, len(SURFACES))
        assert loc('#focusExplain').inner_text().strip()
    tracked.select_option('pcl')
    loc('#solo').click()
    count(p, 1)
    assert loc('#labels [data-tag=pcl]').count() == 2
    before = model_frame(p)
    loc('#flexion').fill('89')
    assert model_frame(p) != before, 'Tracked ligament stayed static'
    loc('#solo').click()
    count(p, len(SURFACES))
    cruciate = loc('[data-set="acl,pcl"]')
    cruciate.uncheck()
    count(p, len(SURFACES) - 2)
    assert tracked.input_value() == '' and loc('#solo').is_disabled()
    # Tracking an individually hidden ligament restores just that ligament.
    tracked.select_option('acl')
    count(p, len(SURFACES) - 1)
    assert cruciate.evaluate('c=>c.checked && c.indeterminate')
    loc('#showAll').click()
    assert not cruciate.evaluate('c=>c.indeterminate')
    count(p, len(SURFACES))
    layers = loc('[data-set]').evaluate_all('a=>a.map(e=>e.dataset.set)')
    assert len(layers) == 6 and sorted(','.join(layers).split(',')) == sorted(SURFACES)
    assert any({'fibula', 'tibia', 'patella'} <= set(layer.split(',')) for layer in layers)
    assert any({'cartPatella', 'cartFemur'} <= set(layer.split(',')) for layer in layers)
    assert set(layers[-1].split(',')) == LAYERS
    soft = loc(f'[data-set="{layers[-1]}"]')
    tracked.select_option('capsule')
    soft.uncheck()
    count(p, len(SURFACES) - len(LAYERS))
    assert tracked.input_value() == ''
    tracked.select_option('synovium')
    assert soft.evaluate('c=>c.checked && c.indeterminate')
    count(p, len(SURFACES) - len(LAYERS) + 1)
    loc('#showAll').click()
    count(p, len(SURFACES))
    remaining = len(SURFACES)
    for group in layers[:-1]:
        loc(f'[data-set="{group}"]').uncheck()
        remaining -= len(group.split(','))
        count(p, remaining)
    # The last visible layer cannot be switched off.
    last = loc(f'[data-set="{layers[-1]}"]')
    last.click()
    assert last.is_checked()
    count(p, remaining)
    loc('#showAll').click()
    count(p, len(SURFACES))
    assert loc('[data-set]:checked').count() == len(layers)
    print(f'PASS atlas handoff, tracking for {len(SURFACES)} surfaces, moving PCL and layer safeguards')


def silhouette(p, undo_degrees=0):
    """Read just the isolated WebGL silhouette, ignoring labels, lights and colours."""
    pixels = p.locator('#model').evaluate("""(canvas, degrees) => {
        const image = document.createElement('canvas')
        image.width = image.height = 160
        const ctx = image.getContext('2d')
        const scale = image.width / Math.min(canvas.width, canvas.height)
        ctx.translate(80, 80)
        ctx.rotate(degrees * Math.PI / 180)
        ctx.scale(scale, scale)
        ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
        const data = ctx.getImageData(0, 0, 160, 160).data
        const mask = []
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] >= 128) mask.push((i - 3) / 4)
        }
        return mask
    }""", undo_degrees)
    assert len(pixels) > 100, 'Missing isolated mesh silhouette'
    return set(pixels)


def check_companions(p):
    """A nearby bone, a moving camera or a highlight must not impersonate a new surface."""
    loc = p.locator
    p.emulate_media(reduced_motion='reduce')
    patella = json.loads((ROOT / 'assets/mesh-motion.json').read_bytes())['patella']
    for key, host in [('cartPatella', 'patella'), ('fibula', 'tibia')]:
        loc('[data-page=atlas]').click()
        static = {}
        for part in (host, key):
            loc(f'[data-key="{part}"]').click()
            count(p, len(SURFACES))
            assert loc('#labels .target').get_attribute('data-tag') == part
            loc('#solo').click()
            count(p, 1)
            loc('[data-view="90"]').click()
            static[part] = silhouette(p)
            loc('#solo').click()
        assert len(static[key] ^ static[host]) > 0.1 * len(static[key] | static[host]), key
        loc('#toMotion').click()
        assert loc('#motionSelect').input_value() == key
        assert loc('#labels .target').get_attribute('data-tag') == key
        count(p, len(SURFACES))
        loc('[data-lock=femur]').click()
        loc('#solo').click()
        loc('[data-view="90"]').click()
        overlaps = []
        for sport, (peak, degrees) in enumerate(PEAKS):
            loc(f'[data-sport="{sport}"]').click()
            assert loc('#motionSelect').input_value() == key
            assert loc('[data-lock=femur]').get_attribute('aria-pressed') == 'true'
            assert loc('#solo').get_attribute('aria-pressed') == 'true'
            count(p, 1)
            assert set(loc('#labels [data-tag]').evaluate_all('a=>a.map(e=>e.dataset.tag)')) == {key}
            loc('#phaseSlider').fill('0')
            start = int(loc('#degrees').inner_text().rstrip('°'))
            before = silhouette(p)
            loc('#phaseSlider').fill(str(peak))
            assert loc('#degrees').inner_text() == f'{degrees}°'
            after = silhouette(p)
            assert len(after ^ before) > 0.1 * len(after | before), (key, sport, 'stationary')
            # In a lateral, thigh-fixed orthographic view each isolated rigid
            # mesh rotates about the screen centre. Undo its host's rotation.
            turn = patella[degrees][0] - patella[start][0] if host == 'patella' else degrees - start
            restored = silhouette(p, turn)
            overlap = len(before & restored) / len(before | restored)
            assert overlap > 0.90, (key, sport, 'wrong host motion', overlap)
            overlaps.append(overlap)
        loc('#flexion').fill('0')
        neutral = silhouette(p)
        assert len(neutral & static[key]) > 0.95 * len(neutral | static[key]), (key, 'wrong rest mesh')
        print(f'PASS {key} minimum silhouette IoU after undoing host rotation: {min(overlaps):.3f}')
    print('PASS independent patellar cartilage and fibula silhouettes, handoff and four motion trajectories')


def check_layer_extent(mask, frames, angle, key):
    """Compare a thigh-fixed lateral view to the independent packed geometry."""
    # In this view z is horizontal and y vertical. Uniform zoom and the packed
    # hundredths of a millimetre cancel in the ratio of projected extents.
    lo = min(int(angle // 2), len(frames) - 2)
    t = angle / 2 - lo
    a, b = (iter_unpack('<hhh', frame) for frame in frames[lo:lo + 2])
    y, z = zip(*[(v[1] * (1-t) + w[1] * t, v[2] * (1-t) + w[2] * t) for v, w in zip(a, b)])
    ratio = (max(z) - min(z)) / (max(y) - min(y))
    x_pixels, y_pixels = zip(*[(i % 160, i // 160) for i in mask])
    width, height = max(x_pixels) - min(x_pixels) + 1, max(y_pixels) - min(y_pixels) + 1
    # Allow for antialiasing and the small camera elevation at the lateral preset.
    assert abs(width - ratio * height) <= 3 * (1 + ratio), (key, angle, width, height, ratio)


def check_soft_layers(p):
    loc = p.locator
    p.emulate_media(reduced_motion='reduce')
    for key, frames in layer_tracks().items():
        loc('[data-page=atlas]').click()
        loc(f'[data-key="{key}"]').click()
        count(p, len(SURFACES))
        assert loc('#labels .target').get_attribute('data-tag') == key
        p.wait_for_selector('#refImg[data-ready="1"]')
        assert loc('#refImg svg g').count() == 3
        loc('#solo').click()
        count(p, 1)
        loc('[data-view="90"]').click()
        static = silhouette(p)
        check_layer_extent(static, frames, 0, key)
        loc('#solo').click()
        loc('#toMotion').click()
        count(p, len(SURFACES))
        assert loc('#motionSelect').input_value() == key
        loc('[data-lock=femur]').click()
        loc('#solo').click()
        loc('[data-view="90"]').click()
        for sport, (peak, degrees) in enumerate(PEAKS):
            loc(f'[data-sport="{sport}"]').click()
            assert loc('#motionSelect').input_value() == key
            assert loc('[data-lock=femur]').get_attribute('aria-pressed') == 'true'
            count(p, 1)
            loc('#phaseSlider').fill('0')
            before = silhouette(p)
            loc('#phaseSlider').fill(str(peak))
            assert loc('#degrees').inner_text() == f'{degrees}°'
            assert set(loc('#labels [data-tag]').evaluate_all('a=>a.map(e=>e.dataset.tag)')) == {key}
            peak_mask = silhouette(p)
            assert len(peak_mask ^ before) > 0.1 * len(peak_mask | before), (key, sport, 'stationary')
            check_layer_extent(peak_mask, frames, float(loc('#scene').get_attribute('data-angle')), key)
        for angle in (100, 37.5, 0):
            loc('#flexion').fill(str(angle))
            check_layer_extent(silhouette(p), frames, angle, key)
        rest = silhouette(p)
        assert len(rest & static) > 0.95 * len(rest | static), (key, 'neutral pose differs from atlas')
    print('PASS fat body, posterior capsule and synovium in the atlas, all sports and manual poses')


def check_patellar_view(p):
    loc = p.locator
    url = (ROOT / 'dist/index.html').as_uri()
    p.emulate_media(reduced_motion='reduce')
    p.goto(url + '#patella-cartilage')
    p.wait_for_selector('#parts [data-key=cartPatella][aria-pressed=true]')
    loc('#mode-glide').click()
    count(p, len(SURFACES))
    assert set(loc('#labels [data-tag]').evaluate_all('a=>a.map(e=>e.dataset.tag)')) == {
        'patella', 'cartPatella', 'cartFemur'
    }
    loc('#toMotion').click()
    assert loc('#scene').get_attribute('data-mode') == 'glide'
    p.goto(url + '#patella-motion')
    p.wait_for_selector('#mode-glide[aria-pressed=true]')
    assert loc('#motionSelect').input_value() == 'cartPatella'
    loc('#flexion').fill('76.4')
    assert loc('#scene').get_attribute('data-angle') == '76.4'
    p.set_viewport_size({'width': 390, 'height': 844})
    for t in (0, 173, 490, 770, 1000):
        loc('#phaseSlider').fill(str(t))
        assert loc('#labels .target').is_visible()
        assert loc('#scene').evaluate('s=>Number.isInteger(Math.round(+s.dataset.angle*10)) && Math.abs(+s.dataset.angle*10-Math.round(+s.dataset.angle*10))<1e-7')
        assert p.evaluate('()=>document.documentElement.scrollWidth<=innerWidth')
    print('PASS patellofemoral close-up, deep links, motion grid and mobile tracking')


def check_layer_links(p):
    url = (ROOT / 'dist/index.html').as_uri()
    p.emulate_media(reduced_motion='reduce')
    loc = p.locator
    for key in ('fat', 'synovium', 'capsule'):
        p.goto(url + '#' + key)
        p.wait_for_selector(f'[data-key={key}][aria-pressed=true]')
        p.wait_for_selector('#refImg[data-ready="1"]')
        count(p, len(SURFACES))
        if key != 'fat':
            assert loc('#scene').get_attribute('data-mode') == 'wall'
            assert loc('#labels [data-tag=synovium]').is_visible()
            assert loc('#labels [data-tag=capsule]').is_visible()
            loc('#mode-solid').click()
            assert loc('#scene').get_attribute('data-mode') == 'solid'
            loc('#mode-wall').click()
        loc('#mode-cut').click()
        loc('#mode-spread').click()
        loc('#mode-solid').click()
        p.goto(url + '#' + key + '-motion')
        p.wait_for_selector(f'#labels .target[data-tag={key}]')
        assert loc('#motionSelect').input_value() == key
        assert loc('#scene').get_attribute('data-mode') == ('solid' if key == 'fat' else 'wall')
        for t in (0, 480, 950):
            loc('#phaseSlider').fill(str(t))
            assert loc('#labels .target').is_visible()
            assert p.evaluate('()=>document.documentElement.scrollWidth <= innerWidth')
    print('PASS soft tissue links, cutaway, section, separation and mobile tracking')


def check_studio(p):
    anatomy = anatomy_catalog()
    p.emulate_media(reduced_motion='no-preference')
    p.goto((ROOT / 'dist/index.html').as_uri() + '#atlas')
    p.wait_for_selector('body[data-ready="1"]')
    check_atlas(p, anatomy)
    check_tracking(p)
    check_controls(p)
    check_companions(p)
    check_soft_layers(p)
    check_patellar_view(p)
    check_layer_links(p)


if __name__ == '__main__':
    run_offline(check_studio)
