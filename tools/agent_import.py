"""Open authorized local studies in an offline viewer. No credentials or URLs."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from build import ROOT, OUT, html

EXTENSIONS = ('.dcm', '.dicom', '.ima', '.nii', '.nii.gz', '.png', '.jpg', '.jpeg')


class SelectionError(Exception):
    """An input could not be admitted without guessing."""


class QuietParser(argparse.ArgumentParser):
    def error(self, message):
        self.exit(2, 'Invalid arguments. Use --help for supported options.\n')


def identity(p):
    st = Path(p).stat()
    return st.st_dev, st.st_ino


def selection(names):
    items = []
    seen = set()
    for name in names:
        if '://' in name or name.startswith(('\\\\', '//')):
            raise SelectionError('Select local files only. No links or network shares.')
        base = Path(name).expanduser()
        if any(p.is_symlink() or getattr(p, 'is_junction', lambda: False)() or
               getattr(p.lstat(), 'st_file_attributes', 0) & 0x400 for p in (base, *base.parents)):
            raise SelectionError('Select a local file or directory directly.')
        path = base.resolve(strict=True)
        if path.is_relative_to(ROOT):
            raise SelectionError('Keep personal studies outside the source directory.')
        folder = path.is_dir()
        for p in path.iterdir() if folder else (path,):
            if folder and (p.name.startswith('.') or not p.name.lower().endswith(EXTENSIONS)):
                continue
            if p.is_symlink() or not p.is_file() or p.resolve() != p:
                raise SelectionError('Unexpected entry. Select individual local files.')
            if identity(p) in seen:
                raise SelectionError('Duplicate path in one selection.')
            seen.add(identity(p))
            items.append(str(p))
            if len(items) > 1024:
                raise SelectionError('More than 1024 files. Select one series.')
    if not items or sum(Path(p).stat().st_size for p in items) > 256 * 1024 * 1024:
        raise SelectionError('Empty or oversized selection. Select at most 256 MiB.')
    return sorted(items)


def load_view(page, batches):
    page.set_default_timeout(90000)
    page.goto(OUT.as_uri() + '#local')
    page.wait_for_selector('body[data-ready="1"]')
    if not page.locator('#local').is_visible():
        page.locator('[data-page=local]').click()
    results = []
    for i, batch in enumerate(batches):
        slot = page.locator('#slot' + str(i))
        if slot.get_attribute('data-state') != 'empty':
            raise SelectionError('Existing study preserved. Open a new viewer.')
        slot.locator('input[type=file]').set_input_files(batch)
        page.wait_for_selector(f'#slot{i}[data-state=error], #scan{i}[data-ready="1"]')
        if slot.get_attribute('data-state') != 'ready':
            raise SelectionError('Study ' + 'AB'[i] + ' rejected. ' + slot.locator('.alert').inner_text())
        series = slot.locator('select option').evaluate_all(
            'opts => opts.map(o=>({format:o.dataset.format, slices:Number(o.dataset.count)}))'
        )
        # Check a real displayed slice for every series. Return to the first for the reader.
        for j in [*range(len(series)), 0]:
            slot.locator('select').select_option(str(j))
            page.wait_for_selector(f'#scan{i}[data-ready="1"]')
            if not slot.locator('canvas').evaluate('c=>c.width>0&&c.height>0'):
                raise SelectionError('A series failed to render.')
        results.append({'slot': 'AB'[i], 'series': series, 'slices': sum(s['slices'] for s in series)})
    return results


def run(args):
    batches = [selection(args.first)]
    if args.second:
        batches.append(selection(args.second))
        if set(map(identity, batches[0])).intersection(map(identity, batches[1])):
            raise SelectionError('The same file was selected in both studies.')
    if not OUT.is_file() or OUT.read_bytes() != html():
        raise SelectionError('Missing or stale viewer. Build and verify this trusted source first.')
    temp_root = ROOT.parent / '.aixi-runtime'
    temp_root.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=temp_root) as temp:
        for name in ('TMP', 'TMPDIR', 'TEMP'):
            os.environ[name] = temp
        for name in ('DEBUG', 'PWDEBUG'):
            os.environ.pop(name, None)
        from playwright.sync_api import sync_playwright
        with sync_playwright() as driver:
            browser = driver.chromium.launch(channel=None if args.browser == 'chromium' else args.browser,
                                             headless=args.check_only, args=['--disable-background-networking'])
            try:
                page = browser.new_page(offline=True, accept_downloads=False, service_workers='block')
                page.context.route('https://**/*', lambda route: route.abort())
                page.context.route('http://**/*', lambda route: route.abort())
                report = load_view(page, batches)
                print(json.dumps({'verified': True, 'studies': report}), flush=True)
                if not args.check_only:
                    print('Offline viewer open. Close the window to release the studies.', flush=True)
                    try:
                        page.wait_for_event('close', timeout=0)
                    except Exception:
                        if not page.is_closed() and browser.is_connected():
                            raise
            finally:
                if browser.is_connected():
                    browser.close()


def main():
    parser = QuietParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('--first', required=True, nargs='+', help='Earlier exam. Files or one-level folder.')
    parser.add_argument('--second', nargs='+', help='Optional later exam.')
    parser.add_argument('--browser', choices=['chromium', 'chrome', 'msedge'], default='chromium')
    parser.add_argument('--check-only', action='store_true', help='Verify decoding without keeping a window open.')
    args = parser.parse_args()
    try:
        run(args)
    except SelectionError as exc:
        print(str(exc).encode('ascii', 'backslashreplace').decode(), file=sys.stderr)
        return 2
    except (FileNotFoundError, PermissionError):
        print('Selection or viewer unavailable. Check local paths and permissions.', file=sys.stderr)
        return 2
    except ImportError:
        print('Install the optional Playwright dependency. See docs/AGENT-IMPORT.md.', file=sys.stderr)
        return 2
    except Exception:
        # Browser automation errors can contain full study paths. Keep them out of logs.
        print('Import failed. Check browser installation, build checks and supported formats.', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
