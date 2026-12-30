"""Reproducible offline build. Only include reviewed files of known provenance."""
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist' / 'index.html'
JS = ('importer', 'core', 'tissues', 'section', 'athlete', 'model', 'movement', 'guide', 'pairs', 'library', 'local', 'app')


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')


def data64(b):
    return base64.b64encode(b).decode('ascii')


def approved():
    result = set()
    for line in read('assets/SHA256SUMS').splitlines():
        expected, name = line.split('  ')
        require(re.fullmatch(r'(?:assets/(?:refs|case|lesions|cine)/[\w.-]+\.(?:png|webp|jpg)|assets/(?:mesh(?:-motion)?|shading|ligaments|layers)\.json|vendor/(?:THREE-LICENSE\.txt|three\.min\.js))', name), 'Unexpected media path')
        p = ROOT / name
        require(p.resolve() == p and name not in result, 'Duplicate or redirected asset')
        require(hashlib.sha256(p.read_bytes()).hexdigest() == expected, f'Unreviewed asset {name}')
        result.add(name)
    return result


def verify_marks(p):
    require(len(p['box']) == 4 and all(isinstance(v, int) and v >= 0 for v in p['box']) and min(p['box'][2:]) > 0, 'Invalid viewport')
    require(1 <= len(p['marks']) <= 3, 'Missing labels')
    for x, y, zh, en in p['marks']:
        require(0 <= x <= 100 and 0 <= y <= 100 and zh and en, 'Invalid marker')


def align_panel(frame):
    """Least-squares orientation-preserving similarity, normal to case, in % width."""
    fit = frame.get('fit', {})
    points = fit.get('points', [])
    require(fit.get('type') in {'a','f','c','s','m','j','t','q'} and len(points) == 3 and
            all(len(row) == 4 and all(type(v) in (int, float) and 0 <= v <= 100 for v in row)
                for row in points), 'Bad registration landmarks')
    case, ref = zip(*[(complex(x,y), complex(u,v)) for x,y,u,v in points])
    for values in (case, ref):
        require(len(set(values)) == 3 and abs(values[0]-values[1]) >= 15,
                'Degenerate registration')
    c, r = sum(case)/3, sum(ref)/3
    factor = sum((x-c)*(u-r).conjugate() for x,u in zip(case,ref)) / sum(abs(u-r)**2 for u in ref)
    offset = c - factor*r
    def rms(a,b):
        return (sum(abs(x-y)**2 for x,y in zip(a,b))/len(a))**0.5
    before = rms(case,ref)
    after = rms(case,[factor*u+offset for u in ref])
    pin = complex(*frame['normalAt'])*factor+offset
    require(.45 <= abs(factor) <= 2.7 and factor.real > .84*abs(factor) and
            3 <= pin.real <= 97 and 3 <= pin.imag <= 97 and after <= 8 and after <= before + 1e-6,
            'Check registration geometry')
    fit['matrix'] = [round(v,6) for v in (factor.real,factor.imag,offset.real,offset.imag)]
    fit['error'] = [round(before,3),round(after,3)]


def review_pairs(tracks, ids, references):
    # Reference indices are editorial matches, never a modulo clock or interpolation.
    unique, linked, extras = set(), set(), set()
    for row in tracks:
        key, frames = row['id'], row['frames']
        require(re.fullmatch('[a-z]+', key) and key not in unique, 'Repeated paired series')
        unique.add(key)
        members = row['direct'] + row['related']
        extra = row.get('extra', [])
        require(not extra or (not members and len(extra) == 1 and extra[0] in ids and
                extra[0] not in extras), 'Unexpected alternate series')
        extras.update(extra)
        require((members or extra) and len(members) == len(set(members)) and set(members) <= set(ids)
                and set(members).isdisjoint(linked), 'Ambiguous injury pairing')
        linked.update(members)
        require(row['sampling'] in ('serial', 'selected'), 'Unknown sampling')
        ref = references.get(row['reference'])
        require(ref and ref['id'].startswith('normal') and ref['plane'] == row['plane'], 'Plane mismatch')
        source = row['source']
        is_oa = source['url'] == 'https://commons.wikimedia.org/wiki/File:Knee_MRI_osteoarthritis_t2_tse_fs_cor_320.ogg'
        is_ganglion = source['url'] == 'https://doi.org/10.1186/1752-1947-5-351'
        license_name, license_path = ('CC BY-SA 4.0', 'by-sa/4.0') if is_oa else (
            ('CC BY 2.0', 'by/2.0') if is_ganglion else ('CC BY 4.0', 'by/4.0'))
        require(source['author'] and row['figure'] and type(row['mirrored']) is bool and
                (is_oa or re.fullmatch(r'https://doi\.org/10\.\d+/[\w./-]+', source['url'])) and
                source['license'] == license_name and
                source['licenseUrl'] == 'https://creativecommons.org/licenses/' + license_path + '/',
                'Unreviewed sequence license')
        indices = [f['ref'] for f in frames]
        require(len(indices) >= 2 and all(type(i) is int and 0 <= i < ref['frames'] for i in indices)
                and len(set(indices)) == len(indices) and indices in (sorted(indices), sorted(indices, reverse=True))
                and len({f['label'] for f in frames if f['label']}) == len(frames), 'Missing or repeated layer')
        for f in frames:
            for point in (f['caseAt'], f['normalAt']):
                require(len(point) == 2 and all(type(v) is int and 0 < v < 100 for v in point), 'Bad layer marker')
            align_panel(f)
        for field in ('caseNote', 'normalNote'):
            lines = [f[field] for f in frames]
            require(all(len(line) == 2 and all(isinstance(v, str) and v.strip() for v in line)
                        for line in [row['title'], row['note'], *lines])
                    and all(len(set(column)) == len(lines) for column in zip(*lines)), 'Missing individual layer notes')
    require(extras <= {i for row in tracks for i in row['direct']}, 'No primary series')
    require(linked == set(ids) and len(unique) == len(tracks), 'Missing paired series')
    # The reviewed source table is independent of the UI data. Check every series,
    # including related cases and alternatives that do not affect the headline totals.
    credits = [line.strip('|').split(' | ') for line in read('docs/PAIRS.md').splitlines()
               if line.startswith('| `pair-')]
    expected = {(f"`pair-{r['id']}.webp`", r['sampling'], 'yes' if r['mirrored'] else 'no',
                 ' → '.join(f['label'] for f in r['frames'])) for r in tracks}
    actual = {(v[0].strip(), v[2], v[3], v[5].strip()) for v in credits if len(v) == 6}
    require(len(credits) == len(tracks) and actual == expected, 'Unreviewed panel order or sampling')


def dataset():
    media = approved()
    needed = {'assets/layers.json', 'assets/shading.json', 'assets/ligaments.json', 'assets/mesh.json', 'assets/mesh-motion.json', 'vendor/THREE-LICENSE.txt', 'vendor/three.min.js'}
    out = {'mesh': json.loads(read('assets/mesh.json')), 'motion': json.loads(read('assets/mesh-motion.json')),
           'cases': json.loads(read('assets/case/cases.json')), 'atlas': json.loads(read('assets/atlas.json')),
           'images': {}, 'license': read('LICENSE'), 'threeLicense': read('vendor/THREE-LICENSE.txt')}
    out['topics'] = json.loads(read('assets/topics.json'))
    out['lesions'] = [row for group in ('soft', 'bone', 'fluid')
                      for row in json.loads(read(f'assets/lesions/{group}.json'))]
    out['splLicense'] = read('docs/SPL-LICENSE.txt')
    out['layers'] = layers = json.loads(read('assets/layers.json'))
    a = out['atlas']
    require(layers['step'] == 2 and set(layers['parts']) == {'fat', 'capsule', 'synovium'}, 'Missing soft tissues')
    for key, layer in layers['parts'].items():
        count, remainder = divmod(len(base64.b64decode(layer['frames'], validate=True)), 51 * 3 * 2)
        ii = layer['indices']
        require(count > 100 and not remainder and len(ii) % 3 == 0 and max(ii) == count-1 and
                all(type(i) is int and 0 <= i < count for i in ii), 'Invalid soft tissue track ' + key)
        require(len(layer['spread']) == 3 and all(type(x) is int and abs(x)<100 for x in layer['spread']),
                'Invalid soft tissue separation')
    out['contrast'] = contrast = json.loads(read('assets/cine/contrast.json'))
    comparison = {'ra-pre': 'coronal', 'ra-post': 'coronal', 'normal': 'coronal',
                  'normal-sag': 'sagittal', 'normal-ax': 'axial'}
    require([v['id'] for v in contrast] == list(comparison), 'Incorrect comparison order')
    for v in contrast:
        healthy = v['id'].startswith('normal')
        doi = '10.5281/zenodo.7034725' if healthy else '10.17632/425fcppvkn.1'
        require(v['file'] == v['id']+'.webp' and v['plane'] == comparison[v['id']] and
                (v['frames'], v['columns'], v['size']) == (24, 8, 320) and
                v['source']['url'] == 'https://doi.org/'+doi and
                v['source']['license'] == 'CC BY 4.0', 'Review comparison MRI')
        if healthy:
            require(set(v['peaks']) == set(out['mesh']['parts']) | {'fat'} and
                    all(type(pos) is int and 0 <= pos < v['frames'] for pos in v['peaks'].values()),
                    'Missing healthy reference locations')
        needed.add('assets/cine/'+v['file'])
    out['cine'] = cine = json.loads(read('assets/cine/series.json'))
    require(sorted(row['plane'] for row in cine) == ['axial', 'coronal', 'sagittal'], 'Missing SPL plane')
    for row in cine:
        require(row['id'] == row['plane'] and row['file'] == row['plane']+'.webp' and
                row['source']['url'] == 'https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html' and
                row['source']['license'] == '3D Slicer License §B', 'Unexpected cine source')
        needed.add('assets/cine/'+row['file'])
        frames = row['frames']
        require(1 < frames <= 240 and 0 < row['columns'] <= frames and 0 < row['size'] <= 1024, 'Bad film layout')
        require(set(row['tracks']) == set(row['peaks']) == set(out['mesh']['parts']) | {'fat'}, 'Missing cine labels')
        for key, series in row['tracks'].items():
            require(len(series) == frames and 0 <= row['peaks'][key] < frames and series[row['peaks'][key]] and
                    all(re.fullmatch('[MZ0-9, ]*', path) for path in series), 'Invalid cine contour ' + key)
    all_ids = [row['id'] for row in out['cases'] + out['lesions']]
    out['paired'] = paired = json.loads(read('assets/cine/pairs.json'))
    review_pairs(paired, all_ids, {ref['id']: ref for ref in contrast})
    needed.update('assets/cine/pair-' + row['id'] + '.webp' for row in paired)
    topics = out['topics']
    indexed = [k for profile in topics['profiles'] for k in profile['keys']]
    require(len(set(all_ids)) == len(all_ids) and sorted(all_ids) == sorted(indexed), 'Missing or duplicate injury')
    for name, url in topics['sources'].values():
        require(name and url.startswith('https://'), 'Invalid clinical reference')
    for p in topics['profiles']:
        require(p['links'] and all(k in topics['sources'] for k in p['links']), 'Missing source')
        require(p['related'] and all(k in a['anatomy'] for k in p['related']), 'Missing landmark')
        require(p['group'] in ('韧带', '半月板', '骨与软骨', '髌股关节', '滑膜与积液'), 'Unknown chapter')
        for field in ('symptoms', 'caution'):
            require(len(p[field]) == 2 and all(p[field]), 'Missing clinical explanation')
    for item in out['lesions']:
        require(item['part'] in a['anatomy'] and item['plane'] in ('coronal', 'axial', 'sagittal'), 'Invalid MRI label')
        require(re.fullmatch('[A-Za-z0-9]+', item['id']) and item['source']['figure'], 'Missing provenance')
        verify_marks(item)
        require(len(item['marks']) == 3 and len(item['text']) == 2 and all(item['text']), 'Missing MRI caption')
        needed.add('assets/lesions/' + item['file'])
    require(set(a['refs']) == set(a['anatomy']), 'All entries require reference images')
    require({k for k, v in a['anatomy'].items() if v['group'] not in (4, 5)} == set(out['mesh']['parts']), 'Mismatched model identifiers')
    require({k for k,v in a['anatomy'].items() if v['group'] == 5} == set(layers['parts']), 'Mismatched teaching surfaces')
    for key, width in (('translations', 3), ('patella', 4)):
        frames = out['motion'][key]
        require(len(frames) == 101 and all(len(row) == width and
                all(isinstance(x, (float, int)) and abs(x) <= 200 for x in row) for row in frames), 'Invalid motion table')
    require(out['motion']['stepsPerDegree'] == 10, 'Unexpected pose resolution')
    groups = out['motion']['groups']
    require(groups['patellar'] == ['patella', 'cartPatella'] and
            set(groups['tibial']) == {'tibia', 'fibula', 'mm', 'ml', 'cartMed', 'cartLat'} and
            set(groups['fixed']) == {'femur', 'cartFemur'}, 'Incorrect motion groups')
    offsets = out['motion']['spread']
    require(set(offsets) == set(out['mesh']['parts']) and
            all(len(v) == 3 and all(type(n) is int and abs(n) < 100 for n in v) for v in offsets.values()),
            'Invalid separation vectors')
    out['shading'] = shade = json.loads(read('assets/shading.json'))
    require(set(shade) == set(out['mesh']['parts']), 'Missing surface data')
    for key, geom in out['mesh']['parts'].items():
        for channel in ('self', 'contact', 'curve'):
            values = shade[key][channel]
            require(len(values) * 3 == len(geom['positions']) and all(type(x) is int and 0 <= x <= 255 for x in values),
                    'Invalid surface data for ' + key)
    out['ligaments'] = bands = json.loads(read('assets/ligaments.json'))
    ids = [k for g in groups.values() for k in g] + list(bands['frames'])
    require(len(ids) == len(set(ids)) and set(ids) == set(out['mesh']['parts']), 'Untracked or duplicate structure')
    require(set(bands['frames']) == {'acl', 'pcl', 'lcl', 'mcl'} and bands['step'] == 2, 'Missing ligament')
    require(len(bands['indices']) == 3108 and all(type(i) is int and 0 <= i < 520 for i in bands['indices']), 'Invalid faces')
    for track in bands['frames'].values():
        require(len(base64.b64decode(track, validate=True)) == 51 * 520 * 3 * 2, 'Invalid deformation data')
    for source in [*a['sources'].values(), *(v['source'] for v in out['cases'] + out['lesions'])]:
        if source.get('file') in ('spl-fat.webp', 'spl-posterior.webp'):
            require(source['url'] == 'https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html' and
                    source['license'] == '3D Slicer License §B' and
                    source['licenseUrl'] == 'https://www.openanatomy.org/atlas-pages/slicer-license.html',
                    'Review SPL image license')
            continue
        require(source['author'] and source['title'] and source['license'] == 'CC BY 4.0' and
                source['licenseUrl'].rstrip('/') == 'https://creativecommons.org/licenses/by/4.0' and
                re.match(r'https://(?:doi\.org|www\.mdpi\.com|pmc\.ncbi\.nlm\.nih\.gov)/', source['url']), 'Review attribution and redistribution terms')
    for r in [*a['refs'].values(), a['coronalMeniscus']]:
        verify_marks(r)
        needed.add('assets/refs/' + a['sources'][r['src']]['file'])
    for case in out['cases']:
        require(len(case['panels']) == 2 and case['side'] in ('left', 'right', 'unknown'), 'Invalid follow-up')
        ref = a['coronalMeniscus'] if case['id'] == 'ml' else a['refs'][case['id']]
        for panel in case['panels']:
            verify_marks(panel)
            require(len(panel['marks']) == len(ref['marks']), 'Unmatched labels')
            needed.add('assets/case/' + panel['file'])
    require(needed == media, 'Media changed. Review provenance and hashes before building.')
    for path in sorted(media):
        ext = Path(path).suffix
        if ext in ('.jpg', '.png', '.webp'):
            fmt = 'jpeg' if ext == '.jpg' else ext[1:]
            out['images'][path[7:]] = f'data:image/{fmt};base64,' + data64((ROOT / path).read_bytes())
    return out


def three_bundle():
    # Convert the pinned single-file module to a local namespace for file://.
    code, block = read('vendor/three.min.js').split('export{')
    names, tail = block.split('}')
    require(tail.strip() == ';', 'Review new Three.js format')
    pairs = [name.split(' as ') for name in names.split(',')]
    return 'const THREE=(()=>{' + code + 'return {' + ','.join(p[-1] + ':' + p[0] for p in pairs) + '};})();'


def html():
    payload = json.dumps(dataset(), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    script = '\n'.join(["(()=>{\n'use strict';", three_bundle(), 'const DATA=' + payload + ';',
                        *(read('src/' + file + '.js') for file in JS), '})();'])
    script = re.sub(r'</script', r'<\\/script', script, flags=re.I)
    digest = data64(hashlib.sha256(script.encode()).digest())
    return read('src/shell.html').replace('@@CSS@@', read('src/ui.css') + '\n' + read('src/library.css') + '\n' + read('src/studio.css')).replace('@@HASH@@', digest).replace('@@JS@@', script).encode()


if __name__ == '__main__':
    result = html()
    OUT.parent.mkdir(exist_ok=True)
    tmp = OUT.with_suffix('.tmp')
    tmp.write_bytes(result)
    tmp.replace(OUT)
    print('dist/index.html', len(result), 'bytes', hashlib.sha256(result).hexdigest())
