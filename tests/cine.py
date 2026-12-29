"""Check the public slice stacks, real follow-up panels and offline controls."""
import json
from smoke import ROOT, run_offline


def check_reopen(page):
    # A native close event is queued. Reopen immediately, before it arrives.
    reopened = page.evaluate("""()=>new Promise(resolve=>{
        const modal=document.getElementById('modal');
        modal.addEventListener('close',()=>{
            resolve([modal.open, !!modal.querySelector('#raNormal')]);
        },{once:true});
        document.getElementById('close').click();
        document.getElementById('contrastOpen').click();
    })""")
    assert reopened == [True, True], ('Previous close cleared reopened study', reopened)
    page.wait_for_selector('#raStudy[data-ready="1"]')
    assert page.locator('#raPlay').get_attribute('data-playing') == '1'
    page.click('#close')
    page.wait_for_function("()=>!document.querySelector('#inside').childElementCount")
    print('PASS immediately reopened study survives queued close and cleans up on final close')


def check_cine(page):
    series = json.loads((ROOT / 'assets/cine/series.json').read_bytes())
    atlas = {v['id']: v for v in series}
    page.goto((ROOT / 'dist/index.html').as_uri())
    loc = page.locator
    click = page.click
    click('#normalView')
    page.wait_for_selector('#landmark[data-ready="1"]')
    assert loc('#referenceCard h3').inner_text() == '正常结构参考'
    assert {v['id']: v['frames'] for v in series} == {'axial': 120, 'sagittal': 64, 'coronal': 64}

    def pixels(key):
        return loc(key + ' canvas').evaluate('c=>c.toDataURL()')

    def frame():
        return int(loc('#cineFrame').get_attribute('data-frame'))

    def ready():
        page.wait_for_selector('#cineFrame[data-ready="1"]')
        assert loc('#example').is_visible() and not loc('#landmark').is_visible()

    # The default article and all three reformat directions. Verify actual
    # frame pixels and a matching per-slice contour, not only the text counter.
    click('#cineView')
    ready()
    assert loc('#cinePlay').get_attribute('data-playing') == '1'
    f = frame()
    page.wait_for_function("f=>Number(document.querySelector('#cineFrame').dataset.frame)!==f", arg=f)
    click('#cineHome')
    assert loc('#cinePlay').get_attribute('data-playing') == '0'
    for plane, source in atlas.items():
        page.select_option('#cinePlane', plane)
        ready()
        click('#cineHome')
        i = source['peaks']['acl']
        assert frame() == i and loc('#cineFrame svg path').first.get_attribute('d') == source['tracks']['acl'][i]
        first = pixels('#cineFrame')
        fixed = pixels('#example')
        click('#cineNext')
        assert frame() == i+1 and pixels('#cineFrame') != first and pixels('#example') == fixed
        click('#cinePrev')
        assert frame() == i and pixels('#cineFrame') == first
        click('#libLabels')
        assert not loc('#cineFrame svg path').count() and not loc('#example svg g').count()
        click('#libLabels')
        click('#cineFrame')
        assert pixels('#bigCine') == first and loc('#bigCine svg path').count() == 2
        click('#close')
        # Decode every tile, including both ends of the sprite sheet.
        result = loc('#cineSeek').evaluate("""slider=>{
            const hashes=new Set(), canvas=document.querySelector('#cineFrame canvas');
            for(let i=0;i<=Number(slider.max);i++){
                slider.value=i;
                slider.dispatchEvent(new Event('input'));
                const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
                let h=1,maximum=0;
                for(let k=0;k<pixels.length;k+=148){
                    h=(Math.imul(31,h)+pixels[k])|0;
                    maximum=Math.max(maximum,pixels[k]);
                }
                if(maximum>30)hashes.add(h);
            }
            return hashes.size;
        }""")
        assert result == source['frames'] and loc('#cineNext').is_disabled(), (plane, result)
        page.select_option('#cineRate', '8')
        click('#cinePlay')
        assert loc('#cinePlay').get_attribute('data-playing') == '1'
        click('#cinePlay')
    click('#normalView')
    assert loc('#landmark').is_visible() and not loc('#cineFrame').is_visible()
    print('PASS 248 distinct MRI frames, all three planes, scrub, speed, loop, enlargement and outlines')

    click('#healthyView')
    ready()
    for plane in atlas:
        page.select_option('#cinePlane', plane)
        ready()
        click('#cineHome')
        actual = loc('#cineSeek').evaluate("""s=>{
            const seen=new Set(),c=document.querySelector('#cineFrame canvas');
            for(let i=0;i<=Number(s.max);i++){
                s.value=i;
                s.dispatchEvent(new Event('input'));
                const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                let h=1;
                for(let k=0;k<data.length;k+=148)h=(Math.imul(31,h)+data[k])|0;
                seen.add(h);
            }
            return seen.size;
        }""")
        assert actual == 24, (plane, actual)
    print('PASS 72 distinct healthy-volunteer slices and reformats')
    ids = loc('[data-injury]').evaluate_all('els=>els.map(e=>e.dataset.injury)')
    followups = 0
    for key in ids:
        click('[data-injury=' + key + ']')
        click('#normalView')
        page.wait_for_selector('#example[data-ready="1"]')
        assert loc('#landmark').is_visible()
        if loc('#cycleVisits').count():
            followups += 1
            baseline = pixels('#example')
            click('#cycleVisits')
            page.wait_for_selector('#caseCard[data-visit="1"] #example[data-ready="1"]')
            assert pixels('#example') != baseline
            if followups == 1:
                page.wait_for_selector('#caseCard[data-visit="0"] #example[data-ready="1"]')
                assert pixels('#example') == baseline
            click('#cycleVisits')
        click('#cineView')
        ready()
        click('#cineHome')
        track = loc('#cineCard').get_attribute('data-structure')
        plane = loc('#cinePlane').input_value()
        assert loc('#cineFrame svg path').first.get_attribute('d') == atlas[plane]['tracks'][track][frame()], key
        assert loc('#cineTime').inner_text().endswith(str(atlas[plane]['frames']))
        if key == 'hoffa':
            assert track == 'fat'
        click('#healthyView')
        ready()
        click('#cineHome')
        assert loc('#cinePlane').input_value() == plane
        assert loc('#cineTime').inner_text().endswith('/ 24')
        assert not loc('#cineFrame svg path').count()
        assert '健康志愿者' in loc('#cineTitle').inner_text()
        assert '7034725' in loc('#cineCredit a').first.get_attribute('href')
        still = pixels('#cineFrame')
        click('#cineNext')
        assert pixels('#cineFrame') != still
        if key == 'hoffa':
            click('#openAnatomy')
            assert loc('[data-key=fat]').get_attribute('aria-pressed') == 'true'
            click('[data-page=library]')
    assert len(ids) == 37 and followups == 4
    print('PASS all 37 entry targets and four original two-visit comparisons')

    # A separate rheumatoid arthritis case. Both images must advance when
    # scrubbing, and switch back without changing the selected library entry.
    click('#contrastOpen')
    page.wait_for_selector('#raStudy[data-ready="1"]')
    click('#raPlay')
    def check_play_label():
        assert loc('#raPlay').evaluate("""el=>{
            const range = document.createRange()
            range.selectNodeContents(el.lastChild)
            return range.getClientRects().length === 1
        }""")

    check_play_label()
    assert loc('#raPlay').get_attribute('data-playing') == '0'
    for view in ('raPair', 'raNormal'):
        click('#' + view)
        assert loc('#raNormalCredit').is_visible() == (view == 'raNormal')
        counts = loc('#raSeek').evaluate("""s=>{
            const hashes=[new Set(),new Set()];
            for(let i=0;i<=Number(s.max);i++){
                s.value=i;
                s.dispatchEvent(new Event('input'));
                ['raLeft','raRight'].forEach((id,index)=>{
                    const c=document.getElementById(id);
                    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                    let h=1;
                    for(let k=0;k<data.length;k+=148)h=(Math.imul(31,h)+data[k])|0;
                    hashes[index].add(h);
                });
            }
            return hashes.map(h=>h.size)
        }""")
        assert counts == [24, 24], (view, counts)
        click('#raPrev')
        assert loc('#raStudy').get_attribute('data-frame') == '22'
        click('#raNext')
        assert loc('#raNext').is_disabled()
    click('#raPlay')
    page.wait_for_function("()=>document.querySelector('#raStudy').dataset.frame!=='23'")
    click('#close')
    print('PASS synchronized pre/post contrast and separate healthy-volunteer stacks')

    for width in (390, 320, 1024):
        page.set_viewport_size({'width': width, 'height': 844})
        for _ in range(2):
            click('#lang')
            click('#cineView')
            ready()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            a, b = loc('#example').bounding_box(), loc('#cineFrame').bounding_box()
            assert a['x'] + a['width'] < b['x'] and abs(a['y']-b['y']) < 3, (width,a,b)
            click('#normalView')
            click('#contrastOpen')
            page.wait_for_selector('#raStudy[data-ready="1"]')
            check_play_label()
            click('#raNormal')
            assert loc('#modal').evaluate('d=>d.scrollWidth<=d.clientWidth'), width
            click('#close')
    click('#cineView')
    page.fill('#search', 'unknown-example-123')
    assert loc('#allAgain').is_visible()
    click('#allAgain')
    click('#cineView')
    click('[data-page=atlas]')
    click('[data-page=library]')
    page.wait_for_selector('#paired[data-ready="1"]')
    assert not loc('#cineFrame').is_visible() and loc('#paired').is_visible()
    click('#normalView')
    assert loc('#landmark').is_visible()
    print('PASS offline, bilingual and mobile cine navigation')

    for link, control, structure in [('healthy', 'healthyView', 'acl'), ('hoffa-cine', 'cineView', 'fat'),
                                     ('cine', 'cineView', 'acl')]:
        page.goto((ROOT / 'dist/index.html').as_uri() + '#' + link)
        page.wait_for_selector(f'#{control}[aria-pressed="true"]')
        ready()
        assert loc('#cineCard').get_attribute('data-structure') == structure
    page.goto((ROOT / 'dist/index.html').as_uri() + '#contrast')
    page.wait_for_selector('#raStudy[data-ready="1"]')
    check_reopen(page)
    page.goto((ROOT / 'dist/index.html').as_uri() + '#contrast-healthy')
    page.wait_for_selector('#raStudy[data-ready="1"]')
    assert loc('#raNormal').get_attribute('aria-pressed') == 'true'
    assert '两位受试者' in loc('#raIntro').inner_text()
    click('#close')
    print('PASS MRI deep links')


if __name__ == '__main__':
    run_offline(check_cine)
