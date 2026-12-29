"""Check source boundaries, attribution, private-data patterns and offline output."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import zipfile
from build import ROOT, OUT, approved, html, require, read, JS

CORE = """
.gitattributes .gitignore LICENSE README.md README.en.md NOTICE.md CONTRIBUTING.md SECURITY.md
.github/workflows/ci.yml .github/workflows/pages.yml .github/ISSUE_TEMPLATE/bug_report.yml
.github/pull_request_template.md
tools/register_spl.py docs/REGISTRATION.md docs/SPL-LICENSE.txt tools/layers.py docs/LAYERS.md
docs/PAIRS.md assets/cine/pairs.json tests/pairs.py
docs/CINE.md assets/cine/series.json assets/cine/contrast.json tests/cine.py
assets/SHA256SUMS assets/atlas.json assets/case/cases.json
src/studio.css tools/mesh_shading.py tools/ligaments.py docs/OPENKNEE-LICENSE.txt docs/MOTION.md docs/SHADING.md docs/SECTION.md tests/studio.py tests/sections.cjs
src/ui.css src/library.css src/shell.html
assets/topics.json assets/lesions/soft.json assets/lesions/bone.json assets/lesions/fluid.json
docs/LESIONS-BONE.md docs/LESIONS-SOFT.md docs/LESIONS-FLUID.md docs/AGENT-IMPORT.md docs/JINGTONG.md
tools/agent_import.py tests/agent_import.py tools/build.py tools/check.py tools/mesh_build.py tools/mesh_motion.py
tools/mesh-requirements.txt tests/importer.html tests/importer.js tests/smoke.py tests/release.py
docs/REFERENCES.md docs/MODEL.md docs/CASES.md docs/IMPORT.md
""".split()
PREVIEWS = ('preview', 'motion', 'patellar', 'library', 'fat', 'capsule', 'cine', 'paired')
PATTERNS = [
    r'(?i)(?:[a-z]:[\\/](?:users|ai)[\\/]|file:///(?:[a-z]:|home/)|/[Uu]sers/[^/\s]+/)',
    r'(?i)(?:access[_-]?token|password|api[_-]?key|private[_-]?key)\s*[:=]\s*\S{4,}',
    r'(?i)(?:ghp_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)',
    r'(?<![a-zA-Z0-9])1[3-9]\d{9}(?![a-zA-Z0-9])|(?<![a-zA-Z0-9])\d{17}[\dX](?![a-zA-Z0-9])',
    r'(?:患者姓名|取片码|住院号|就诊卡号|身份证号|检查号|影像号|姓名|密码)\s*[:：=]\s*\S+',
    r'(?i)(?:data:image/[^,]{1,30};base64,[A-Za-z0-9+/]{32}|[?&](?:token|uid|pid|auth|access_code)=)',
]


def source_list():
    media = approved()
    paths = media | set(CORE) | {'src/' + key + '.js' for key in JS}
    snapshots = {f'docs/{key}.png' for key in PREVIEWS}
    paths.update(snapshots)
    for preview in PREVIEWS:
        paths.add(f'docs/{preview}.sha256')
        require(hashlib.sha256((ROOT / f'docs/{preview}.png').read_bytes()).hexdigest() ==
                read(f'docs/{preview}.sha256').strip(), 'Review preview before distribution')
    for rel in sorted(paths):
        p = ROOT / rel
        require(p.resolve() == p and p.is_file(), f'Missing or redirected file {rel}')
        if rel in media or rel in snapshots:
            continue
        require(b'\r\n' not in p.read_bytes(), f'Use LF in source archives: {rel}')
        body = read(rel)
        for pattern in PATTERNS:
            require(not re.search(pattern, body), f'Review possible private information in {rel}')
        if rel.endswith('.md'):
            for target in re.findall(r'\]\(([^) ]+)\)', body):
                if not target.startswith(('https://', '#')):
                    path = (p.parent / target.split('#')[0]).resolve()
                    require(path.is_relative_to(ROOT) and (path.is_dir() or path.relative_to(ROOT).as_posix() in paths
                            or path == OUT), f'Unresolved link in {rel}: {target}')
    # Also check extracted archives with no Git metadata. Ignore only build directories.
    for folder in ('assets', 'src', 'vendor', 'docs', 'tests', 'tools', '.github'):
        for f in (ROOT / folder).rglob('*'):
            if f.is_file() and '__pycache__' not in f.parts:
                require(f.relative_to(ROOT).as_posix() in paths, 'Unexpected file in public source tree')
    if (ROOT / '.git').exists():
        files = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'],
                                        cwd=ROOT).decode().strip('\0').split('\0')
        require(set(files) == paths, 'Unexpected or missing Git files. Review git status before sharing.')
    return sorted(paths)


def check_coverage():
    records = json.loads(read('assets/cine/pairs.json'))
    counts = [sum(len(s['direct']) for s in records if s['sampling'] == kind)
              for kind in ('serial', 'selected')]
    counts.append(sum(len(s['related']) for s in records))
    tracks, steps = len(records), sum(len(s['frames']) for s in records)
    report = read('docs/PAIRS.md')
    totals = re.findall(r'^\| (?:同类连续切片|同类同次选层|相关病例) \| (\d+) \|', report, re.M)
    require(list(map(int, totals)) == counts and f'{tracks} 组，{steps} 对图像' in report,
            f'Update paired MRI report: {tracks} tracks, {steps} pairs, coverage {counts}')
    for path, pattern in [('README.md', r'(\d+) 组真实病例图像和 (\d+) 对层面.*?(\d+) 项有连续切片，(\d+) 项有同次检查选层，(\d+) 项仅有相关病例'),
                          ('README.en.md', r'(\d+) curated sets with (\d+) paired views.*?(\d+) of the \d+ articles have serial panels, (\d+) have same-exam selections.*?and (\d+) offer')]:
        match = re.search(pattern, read(path))
        require(match and list(map(int, match.groups())) == [tracks, steps, *counts],
                f'Update coverage in {path}')


def check_build():
    check_coverage()
    result = OUT.read_bytes()
    require(result == html(), 'Stale or modified bundle. Run tools/build.py first.')
    require(b"connect-src 'none'" in result and b"script-src 'sha256-" in result, 'CSP missing')
    require(b'<script src=' not in result and result.count(b'<script>') == 1, 'Unexpected script')
    for key in JS:
        body = read('src/' + key + '.js')
        require(not re.search(r'\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon|EventSource)\b', body),
                f'Review network or persistence API in {key}')
    print('Offline HTML SHA256', hashlib.sha256(result).hexdigest())


def archive(files):
    path = ROOT / 'dist' / 'OpenKnee-Atlas-source.zip'
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for name in files:
            info = zipfile.ZipInfo('OpenKnee-Atlas/' + name, (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, (ROOT / name).read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(path) as z:
        require(z.testzip() is None and len(z.namelist()) == len(files), 'Corrupt archive')
    print(path.name, path.stat().st_size, 'bytes', hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--zip', action='store_true', help='Build a source-only ZIP from the allowlist')
    args = parser.parse_args()
    paths = source_list()
    check_build()
    print('PASS', len(paths), 'reviewed source paths')
    if args.zip:
        archive(paths)
