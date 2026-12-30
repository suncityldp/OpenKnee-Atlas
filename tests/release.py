"""Exercise the distributed ZIP, including rejection of unreviewed material."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.work'
WORK.mkdir(exist_ok=True)


def run(cwd, tool, reject=None):
    p = subprocess.run([sys.executable, '-B', 'tools/' + tool + '.py'], cwd=cwd,
                       capture_output=True, encoding='utf-8', errors='replace')
    if reject:
        if p.returncode == 0 or reject not in p.stderr:
            raise RuntimeError('Missing expected safety check: ' + reject)
    elif p.returncode != 0:
        raise RuntimeError(p.stderr[-1200:])


def verify(folder):
    with zipfile.ZipFile(ROOT / 'dist/OpenKnee-Atlas-source.zip') as z:
        for name in z.namelist():
            path = Path(name)
            if not name.startswith('OpenKnee-Atlas/') or any(
                v in ('.git', '.work', 'dist', '..') for v in path.parts
            ) or not (folder / path).resolve().is_relative_to(folder):
                raise RuntimeError('Unsafe release member')
        z.extractall(folder)
    cwd = folder / 'OpenKnee-Atlas'
    run(cwd, 'build')
    run(cwd, 'check')
    expected = (ROOT / 'dist/index.html').read_bytes()
    if (cwd / 'dist/index.html').read_bytes() != expected:
        raise RuntimeError('Source rebuild differs')
    print('PASS clean source rebuild', hashlib.sha256(expected).hexdigest())
    index = cwd / 'assets/cine/pairs.json'
    original = index.read_bytes()
    for fault in ('Plane mismatch', 'Missing or repeated layer', 'Missing individual layer notes',
                  'Missing paired series', 'Bad layer marker', 'Bad registration landmarks',
                  'Degenerate registration', 'Check registration geometry', 'Unexpected alternate series',
                  'Unreviewed panel order or sampling'):
        tracks = json.loads(original)
        track = next(v for v in tracks if 'acl' in v['direct'])
        first, second = track['frames'][:2]
        if fault == 'Plane mismatch':
            track['plane'] = 'axial'
        elif fault == 'Missing or repeated layer':
            second['ref'] = first['ref']
        elif fault == 'Missing individual layer notes':
            second['normalNote'] = first['normalNote']
        elif fault == 'Missing paired series':
            tracks.remove(track)
        elif fault == 'Bad registration landmarks':
            first.pop('fit')
        elif fault == 'Degenerate registration':
            first['fit']['points'][1] = first['fit']['points'][0]
        elif fault == 'Check registration geometry':
            first['fit']['points'][2][:2] = [99, 2]
        elif fault == 'Unreviewed panel order or sampling':
            first['label'], second['label'] = second['label'], first['label']
        elif fault == 'Unexpected alternate series':
            track['extra'] = ['acl']
        else:
            first['caseAt'] = [-1, 101]
        index.write_bytes(json.dumps(tracks).encode())
        run(cwd, 'build', fault)
    index.write_bytes(original)
    print('PASS rejected mismatched planes, duplicate slices or notes, missing series, bad pins and unsafe registration')
    # Only touch synthetic test artifacts inside this unique temporary directory.
    extra = cwd / 'assets/refs/unreviewed.png'
    extra.write_bytes(b'synthetic')
    run(cwd, 'check', 'Unexpected file in public source tree')
    extra.unlink()
    with (cwd / 'README.md').open('ab') as stream:
        stream.write(b'\n' + b'api' + b'_key=synthetic_example')
    run(cwd, 'check', 'Review possible private information')
    with (cwd / 'assets/mesh-motion.json').open('ab') as stream:
        stream.write(b'\n')
    run(cwd, 'build', 'Unreviewed asset')
    print('PASS blocked unexpected image, mock credential and changed mesh table')


if __name__ == '__main__':
    with TemporaryDirectory(dir=WORK) as temp:
        verify(Path(temp))
