"""Offline UI, transport and parser regression checks with synthetic studies."""
from pathlib import Path
import base64
import os
import json

ROOT = Path(__file__).resolve().parents[1]
TMP = ROOT / '.work' / 'tmp'
TMP.mkdir(exist_ok=True, parents=True)
os.environ['TEMP'] = os.environ['TMP'] = os.environ['TMPDIR'] = str(TMP)
from playwright.sync_api import sync_playwright

# Public specimen contract. A landmark referring to a nearby bone does not
# count as a separate 3D structure.
SPECIMEN = {
    'femur', 'tibia', 'fibula', 'patella',
    'ml', 'mm', 'acl', 'pcl', 'mcl', 'lcl',
    'cartFemur', 'cartMed', 'cartLat', 'cartPatella',
}
LAYERS = {'fat', 'capsule', 'synovium'}
SURFACES = SPECIMEN | LAYERS


def layer_tracks():
    """Verify distinct neutral surfaces and complete 0°–100° animation tracks."""
    data = json.loads((ROOT / 'assets/layers.json').read_bytes())
    assert data['step'] == 2 and set(data['parts']) == LAYERS
    result = {}
    for key, layer in data['parts'].items():
        faces = layer['indices']
        assert faces and len(faces) % 3 == 0
        assert all(type(i) is int and i >= 0 for i in faces)
        count = max(faces) + 1
        assert set(faces) == set(range(count))
        frame_size = count * 3 * 2
        raw = base64.b64decode(layer['frames'], validate=True)
        assert len(raw) == 51 * frame_size, key
        frames = [raw[i:i + frame_size] for i in range(0, len(raw), frame_size)]
        assert len(set(frames)) == 51, (key, 'stationary or duplicated poses')
        result[key] = frames
    assert len({frames[0] for frames in result.values()}) == len(LAYERS)
    return result


def anatomy_catalog():
    data = json.loads((ROOT / 'assets/atlas.json').read_bytes())
    parts = data['anatomy']
    assert set(parts) == set(data['refs']) == SURFACES | {'marrow'}
    assert {k for k, item in parts.items() if item['group'] != 4} == SURFACES
    assert parts['cartPatella']['group'] == 3 and parts['fibula']['group'] == 0
    assert {k for k, item in parts.items() if item['group'] == 5} == LAYERS
    tracks = layer_tracks()
    for key in tracks:
        ref = data['refs'][key]
        assert ref['src'] and len(ref['marks']) == 3, key
        assert all(len(mark) == 4 and mark[2] and mark[3] for mark in ref['marks']), key
    meshes = json.loads((ROOT / 'assets/mesh.json').read_bytes())['parts']
    assert set(meshes) == SPECIMEN
    assert not set(meshes).intersection(tracks) and set(meshes) | set(tracks) == SURFACES
    for key, host in [('cartPatella', 'patella'), ('fibula', 'tibia')]:
        assert meshes[key]['positions'] and meshes[key]['indices']
        assert meshes[key]['positions'] != meshes[host]['positions'], key
    return parts


def check_ui(p):
    parts = anatomy_catalog()
    total = str(len(SURFACES))
    p.goto((ROOT / 'tests/importer.html').as_uri())
    p.wait_for_selector('body[data-result]')
    print(p.locator('#status').inner_text().encode('ascii', 'replace').decode())
    assert p.locator('body').get_attribute('data-result') == 'pass'
    fixtures = p.evaluate("""async()=>{
        const {dicom,nifti,raster}=syntheticFixtures;
        const files=[dicom({position:1}),dicom({position:2,instance:2}),await nifti(true),
                     await raster('image/jpeg','#888',1),await raster('image/png','#eee',2)];
        return Promise.all(files.map(async f=>({name:f.name,bytes:[...new Uint8Array(await f.arrayBuffer())]})))
    }""")
    files = [dict(name=f['name'], mimeType='application/octet-stream', buffer=bytes(f['bytes'])) for f in fixtures]
    p.goto((ROOT / 'dist/index.html').as_uri())
    p.wait_for_selector('body[data-ready="1"]')
    loc = p.locator

    def page(k):
        loc('[data-page='+k+']').click()

    def ready(key):
        p.wait_for_selector(key+'[data-ready="1"]')
        assert loc(key+' canvas').evaluate('e=>e.width>0&&e.height>0')

    def pixels():
        return loc('#model').evaluate("""c=>{
            const buf=document.createElement('canvas');buf.width=buf.height=64;
            const g=buf.getContext('2d');g.drawImage(c,0,0,64,64);
            return g.getImageData(0,0,64,64).data.filter((v,i)=>i%4===3&&v>0).length
        }""")

    assert loc('.brand b').inner_text() == '爱膝'
    assert loc('#library').is_visible()
    assert loc('[data-injury]').count() == 37
    p.wait_for_function("""() => [...document.querySelectorAll('#choices .mri')].every(e=>e.dataset.ready==='1')""")
    for key in loc('[data-injury]').evaluate_all('els=>els.map(e=>e.dataset.injury)'):
        loc(f'[data-injury="{key}"]').click()
        loc('#normalView').click()
        for section in ('#landmark', '#example'):
            ready(section)
            assert loc(section+' svg g').count() == 3
        assert loc('.facts p').count() == 2 and loc('.belowCase .source a').count() >= 1
    loc('#libLabels').click()
    assert loc('.libImages svg g').count() == 0
    loc('#libLabels').click()
    loc('#example').click()
    ready('#large')
    loc('#close').click()
    for term, target in [('骨挫伤','bruise'),('打软腿','aclpartial'),('斑点状高信号','ml'),
                         ('骨质边缘稍变尖','oa'),('关节积液','effusion'),('对位关系欠佳','maltracking')]:
        loc('#search').fill(term)
        assert loc(f'[data-injury="{target}"]').count() == 1, term
    loc('#search').fill('unknown-example-123')
    loc('#allAgain').click()
    loc('[data-cat="半月板"]').click()
    assert loc('[data-injury="mmroot"]').count() == 1 and loc('[data-injury="acl"]').count() == 0
    loc('#clearQuery').click()
    loc('[data-injury=ml]').click()
    loc('#openPair').click()
    ready('#frame1')
    page('library')
    loc('#openAnatomy').click()
    loc('#toLibrary').click()
    assert loc('[data-injury=ml]').count() == 1
    loc('.assist').click()
    assert '京通' in loc('#agentText').input_value()
    loc('[data-kind=disk]').click()
    assert '本机' in loc('#agentText').input_value()
    loc('[data-guide=jing]').click()
    assert loc('.guide .source a').count() == 3
    loc('[data-guide=files]').click()
    loc('#goUpload').click()
    original = loc('#refSelect').input_value()
    loc('#demoFiles').click()
    ready('#scan0')
    ready('#scan1')
    assert loc('#demoNotice').is_visible() and loc('#demoFiles').is_disabled()
    loc('#clearAll').click()
    assert loc('.upload').count() == 2 and loc('#refSelect').input_value() == original
    print('PASS all 37 MRI examples, search, labels, anatomy and follow-up links, JingTong and agent guides, practice studies')
    page('atlas')
    ready('#refImg')
    assert pixels() > 150
    assert loc('#labels .tag').count() >= 3
    assert loc('#labels .target').get_attribute('data-tag') == 'ml'
    assert loc('#solo').get_attribute('aria-pressed') == 'false'
    assert loc('#scene').get_attribute('data-count') == total
    assert loc('#partSearch').is_visible()
    assert loc('#gfx').is_hidden()
    for k, item in parts.items():
        loc(f'#parts [data-key="{k}"]').click()
        ready('#refImg')
        assert loc('#refImg svg g').count() == 3
        assert loc('#modelname').inner_text() == item['name'][0]
        assert loc('#labels .target').is_visible()
        if item['group'] != 4:
            assert loc('#labels .target').get_attribute('data-tag') == k
            loc('#solo').click()
            assert loc('#scene').get_attribute('data-count') == '1', k
            tags = loc('#labels [data-tag]').evaluate_all('els=>els.map(e=>e.dataset.tag)')
            assert tags and set(tags) == {k} and pixels() > 8, k
            loc('#solo').click()
            assert loc('#scene').get_attribute('data-count') == total, k
            assert loc('#labels .tag').count() >= 3
        else:
            assert loc('#solo').is_hidden()
    loc('#tags').click()
    assert loc('#labels button').count() == 0
    loc('#tags').click()
    for v in [90, 180, 270, 0]:
        loc(f'[data-view="{v}"]').click()
        assert pixels() > 150
    loc('#plus').click()
    loc('#reset').click()
    loc('[data-key=cartPatella]').click()
    loc('#toStudy').click()
    for i in range(4):
        loc(f'[data-case="{i}"]').click()
        for j in range(3):
            ready(f'#frame{j}')
        assert loc('#studies .mri svg g').count() == 9
        loc('[data-focus="1"]').click()
        assert loc('#studies .mri svg g').count() == 3
        loc('#showmarks').click()
        assert loc('#studies .mri svg g').count() == 0
        loc('#showmarks').click()
        loc('#frame2').click()
        ready('#large')
        loc('#bigToggle').click()
        assert loc('#large svg g').count() == 0
        loc('#close').click()
    print(f'PASS {len(SURFACES)} surfaces, {len(parts)} references, 4 paired comparisons and numbered labels')
    page('motion')
    assert loc('#scene').get_attribute('data-count') == total
    assert loc('#parts [data-sport]').count() == 4
    assert loc('#motionSelect option:not([value=""])').count() == len(SURFACES)
    for i in range(4):
        loc(f'[data-sport="{i}"]').click()
        p.wait_for_function('v=>document.querySelector("#phaseSlider").value!==v',
                            arg=loc('#phaseSlider').input_value())
        loc('#play').click()
        assert loc('#play').inner_text() == '\u64ad\u653e'
    for v in (0, 100):
        loc('#flexion').fill(str(v))
        assert loc('#degrees').inner_text() == str(v)+'\u00b0' and pixels() > 80
    print('PASS 4 motion presets, pause, slider, 0 and 100 degrees')
    page('local')
    loc('#slot0 input[type=file]').set_input_files([dict(name='HIDDEN.txt', mimeType='text/plain', buffer=b'bad data')])
    p.wait_for_selector('#slot0 .alert')
    assert 'HIDDEN' not in loc('body').inner_text()
    loc('#slot0 input[type=file]').set_input_files(files[:2])
    loc('#slot1 input[type=file]').set_input_files(files[2:])
    for i in range(2):
        ready('#scan'+str(i))
    assert loc('#slot0 select option').count() == 1 and loc('#slot1 select option').count() == 2
    assert loc('#ww0').is_visible() and loc('#ww1').is_visible()
    loc('#ww0').fill('2')
    loc('#wc1').fill('1')
    for i in range(2):
        loc(f'#slot{i} [data-pin="2"]').click()
        loc('#scan'+str(i)).click()
        assert loc(f'#scan{i} svg text').text_content() == '3'
    loc('#slot0 .prev').click()
    assert loc('#scan0 svg text').count() == 0
    loc('#slot0 .next').click()
    assert loc('#scan0 svg text').count() == 1
    loc('#slot1 select').select_option('1')
    ready('#scan1')
    assert loc('#slot1 output').inner_text() == '2 / 2'
    assert loc('#scan1 svg text').count() == 0 and loc('#ww1').count() == 0
    loc('#scan1').click()
    assert loc('#bigLocal canvas').evaluate('e=>e.width>0')
    loc('#close').click()
    loc('#lang').click()
    ready('#scan0')
    assert 'HIDDEN' not in loc('body').inner_text()
    loc('#refSelect').select_option('acl')
    assert loc('#scan0 svg g').count() == 0
    loc('#refSelect').select_option('ml')
    ready('#scan0')
    assert loc('#scan0 svg g').count() == 1
    loc('#clearAll').click()
    assert loc('#local .upload').count() == 2 and loc('.userpic').count() == 0
    assert p.evaluate('!localStorage.length&&!sessionStorage.length')
    print('PASS synthetic DICOM/NIfTI.gz/JPEG/PNG, invalid file, slices, windowing, manual labels, clear')
    for width in [390, 1024]:
        p.set_viewport_size({'width': width, 'height': 844})
        for lang in range(2):
            for k in ('library','atlas', 'motion', 'compare', 'local'):
                page(k)
                p.wait_for_timeout(90)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, k, lang)
                if k == 'library' and width < 800:
                    loc('#clearQuery').click()
                    loc('#quickJump').select_option('effusion')
                    p.wait_for_selector('#paired[data-ready="1"]')
                    assert loc('#paired canvas').evaluate_all('a=>a.length===2&&a.every(c=>c.width&&c.height)')
                    loc('#normalView').click()
                    ready('#example')
                    assert loc('#quickJump').input_value() == 'effusion'
                if k == 'atlas':
                    loc('[data-key=acl]').click()
                    assert loc('#labels .target').is_visible()
                    assert loc('#labels button:visible').evaluate_all("""a=>a.every(e=>{
                       let r=e.getBoundingClientRect(),t=document.getElementById('tools').getBoundingClientRect();
                       return r.right<t.left||r.bottom<t.top||r.left>t.right||r.top>t.bottom})""")
            loc('#lang').click()
    loc('#sources').click()
    assert loc('#inside a').count() >= 18
    loc('#close').click()
    print('PASS bilingual layouts, source dialog and mobile toolbar clearance')


def run_offline(check):
    """Run one suite in a fresh browser and fail on errors or attempted network access."""
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv('ATLAS_BROWSER') or None, args=['--enable-unsafe-swiftshader'])
        p = browser.new_page(viewport={'width': 1440, 'height': 914}, offline=True)
        p.set_default_timeout(9000)
        errors, network = [], []
        p.on('pageerror', lambda e: errors.append(str(e)[:140]))
        p.on('console', lambda e: errors.append(e.text[:140]) if e.type == 'error' else None)
        p.on('request', lambda r: network.append(r.url.split(':')[0]) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
        try:
            check(p)
        finally:
            browser.close()
            print('Browser errors:', errors, 'Network requests:', len(network))
        assert not errors and not network


if __name__ == '__main__':
    run_offline(check_ui)
