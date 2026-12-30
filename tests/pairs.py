"""Both images, both pins and both readings must advance on one shared clock."""
from smoke import ROOT, run_offline
import json


def check_pairs(page):
    url = (ROOT / 'dist/index.html').as_uri()
    page.goto(url + '#paired/acl')
    page.wait_for_selector('#paired[data-ready="1"]')
    click, loc = page.click, page.locator
    click('#pairHome')
    sample = """()=>['Case','Normal'].map(s=>{
        const el=document.querySelector('#pair'+s);
        return [el.querySelector('canvas').toDataURL(), el.querySelector('svg').innerHTML,
                document.querySelector('#note'+s).textContent,el.dataset.layer];
    })"""
    base = page.evaluate(sample)
    click('#pairMap summary')
    click('#pairPlay')
    loc('#pairRows button').last.click()
    assert loc('#pairPlay').get_attribute('data-playing') == '0'
    assert loc('#pairNext').is_disabled() and not loc('#pairRows').is_visible()
    assert all(a[0] != b[0] and a[2:] != b[2:] for a,b in zip(base,page.evaluate(sample)))
    click('#pairHome')
    assert page.evaluate(sample) == base
    click('#pairZoom')
    closeup = page.evaluate(sample)
    assert all(a[0] != b[0] and a[1] != b[1] and a[2:] == b[2:] for a,b in zip(base,closeup))
    click('#pairNext')
    assert all(a[0] != b[0] and a[2] != b[2] for a,b in zip(closeup,page.evaluate(sample)))
    click('#pairHome')
    assert page.evaluate(sample) == closeup
    assert loc('#pairZoom').get_attribute('aria-pressed') == 'true'
    click('#pairRaw')
    raw = page.evaluate(sample)
    assert loc('#pairZoom').get_attribute('aria-pressed') == 'false'
    assert raw[0] == base[0] and raw[1][0] != base[1][0] and raw[1][1] != base[1][1]
    assert raw[1][2:] == base[1][2:]
    click('#pairPoints')
    assert loc('#paired svg [data-fit]').count() == 6
    click('#pairAlign')
    click('#pairPoints')
    assert page.evaluate(sample) == base
    click('#pairPlay')
    page.wait_for_function("()=>Number(document.querySelector('#pairSeek').value)>0")
    click('#pairPlay')
    assert all(before[0] != after[0] and before[2] != after[2] for before,after in zip(base,page.evaluate(sample)))
    click('#pairHome')
    assert page.evaluate(sample) == base
    click('#pairFocus')
    assert loc('#reading.focusedPair').count()
    page.keyboard.press('Escape')
    assert not loc('#reading.focusedPair').count()
    click('#libLabels')
    assert not loc('#paired svg [data-pin]').count()
    click('#libLabels')
    click('#pairNormal')
    assert loc('#bigPair canvas').evaluate('e=>e.toDataURL()') == base[1][0]
    click('#close')
    data = json.loads((ROOT / 'assets/cine/pairs.json').read_bytes())
    direct = {key: s for s in data for key in s['direct']}
    linked = {key: s for s in data for key in s['related']}
    ids = loc('[data-injury]').evaluate_all('els=>els.map(e=>e.dataset.injury)')
    assert len(ids) == 37
    tested = set()
    for key in ids:
        click('[data-injury='+key+']')
        assert loc('#localPair').is_visible()
        assert (key in direct) != (key in linked)
        if key not in direct:
            assert loc('#example').is_visible() and loc('#landmark').is_visible()
            assert '相关' in loc('#pairView').inner_text()
            click('#pairView')
        page.wait_for_selector('#paired[data-ready="1"]')
        click('#pairHome')
        s = direct.get(key,linked.get(key))
        assert loc('#paired').get_attribute('data-track') == s['id']
        if s['id'] in tested:
            continue
        tested.add(s['id'])
        assert loc('#paired').get_attribute('data-sampling') == s['sampling']
        assert not loc('#example').is_visible()
        assert loc('#pairPrev').is_disabled()
        seen = [set(),set()]
        assert loc('#pairRows button').count() == len(s['frames'])
        for j, f in enumerate(s['frames']):
            if j:
                click('#pairNext')
            assert loc('#pairRows [aria-current="step"]').count() == 1
            row = loc('#pairRows button').nth(j)
            assert row.get_attribute('aria-current') == 'step'
            assert row.locator('span').all_text_contents() == [
                '原图 '+str(f['label'])+f['caseNote'][0], '参考层 '+str(f['ref']+1)+f['normalNote'][0]]
            for i, (img, pin, note, layer) in enumerate(page.evaluate(sample)):
                assert img not in seen[i] and 'data-pin' in pin
                seen[i].add(img)
                assert note == f[['caseNote','normalNote'][i]][0], (s['id'], j, note)
                assert layer == str([f['label'], f['ref']+1][i])
        assert loc('#pairNext').is_disabled()
        click('#normalView')
        assert not loc('#paired').is_visible() and loc('#landmark').is_visible()
    for s in data:
        if not s.get('extra'):
            continue
        key = s['extra'][0]
        click('[data-injury='+key+']')
        page.wait_for_selector('#paired[data-ready="1"]')
        click('#pairOther')
        page.wait_for_selector('#paired[data-ready="1"][data-track='+s['id']+']')
        click('#pairHome')
        assert ('相关病例' in loc('#pairTitle').inner_text()) == bool(s.get('different'))
        tested.add(s['id'])
        assert loc('#pairRows button').count() == len(s['frames'])
        for j, f in enumerate(s['frames']):
            if j:
                click('#pairNext')
            assert loc('#pairRows [aria-current="step"]').count() == 1
            row = loc('#pairRows button').nth(j)
            assert row.get_attribute('aria-current') == 'step'
            assert row.locator('span').all_text_contents() == [
                '原图 '+str(f['label'])+f['caseNote'][0], '参考层 '+str(f['ref']+1)+f['normalNote'][0]]
            for i, (img, pin, note, layer) in enumerate(page.evaluate(sample)):
                assert 'data-pin' in pin and note == f[['caseNote','normalNote'][i]][0]
                assert layer == str([f['label'], f['ref']+1][i])
        click('#pairOther')
        page.wait_for_selector('#paired[data-ready="1"][data-track='+direct[key]['id']+']')
    assert tested == {v['id'] for v in data}
    assert not (set(direct) & set(linked))
    assert {s['plane'] for s in data} == {'coronal','axial','sagittal'}
    print('PASS 37 coverage states,',len(tested),'tracks,',sum(len(s['frames']) for s in data),'distinct paired steps')
    click('#onlyPairs')
    assert loc('[data-injury]').count() == len(direct)
    click('#onlySerial')
    assert loc('[data-injury]').count() == sum(v['sampling']=='serial' for v in direct.values())
    for width in (320,390,1024):
        page.set_viewport_size({'width':width,'height':844})
        for _ in range(2):
            click('#lang')
            page.wait_for_selector('#paired[data-ready="1"]')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            a,b = [loc('#pair'+s).bounding_box() for s in ('Case','Normal')]
            assert a['x']+a['width'] < b['x'] and abs(a['y']-b['y']) < 3
    click('#clearQuery')
    click('[data-injury=effusion]')
    click('[data-injury=plica]')
    assert loc('#example').is_visible() and not loc('#paired').is_visible()
    page.goto((ROOT / 'tests/importer.html').as_uri())
    page.wait_for_selector('body[data-result="pass"]')
    raw = page.evaluate("""async () => Promise.all([1,2,3].map(async i => {
        const f=syntheticFixtures.dicom({position:i,instance:i,pixels:[i,-1,0,i+1]});
        return Array.from(new Uint8Array(await f.arrayBuffer()));
    }))""")
    page.goto(url + '#paired/acl')
    click('#localPair')
    assert not loc('[data-use-local]').count()
    click('#pairImport')
    loc('#slot0 input[type=file]').set_input_files([
        dict(name=f'synthetic{i}.dcm',mimeType='application/dicom',buffer=bytes(x))
        for i,x in enumerate(raw)])
    page.wait_for_selector('#scan0[data-ready="1"]')
    click('#slot0 [data-pin="1"]')
    click('#scan0')
    click('[data-page=library]')
    click('#localPair')
    click('[data-use-local="0"]')
    page.wait_for_selector('#paired[data-track="local"][data-ready="1"]')
    assert not loc('#pairFit').is_visible()
    a = page.evaluate(sample)
    click('#pairNext')
    b = page.evaluate(sample)
    assert all(a[i][0]!=b[i][0] for i in (0,1))
    assert loc('#pairCase svg text').text_content() == '2' and not loc('#pairNormal svg g').count()
    click('#pairReverse')
    page.wait_for_selector('#pairCase[data-layer="3"]')
    click('#pairNext')
    assert page.evaluate(sample)==b
    click('#pairNext')
    assert page.evaluate(sample)[0][0]==a[0][0]
    click('[data-page=local]')
    click('#clearAll')
    click('[data-page=library]')
    click('#localPair')
    assert not loc('[data-use-local]').count()
    click('#close')
    print('PASS oriented DICOM, shared indexing, manual marks, reverse and clear')
    print('PASS synchronized playback, controls, related-only distinctions, route changes, mobile and language')


if __name__ == '__main__':
    run_offline(check_pairs)
