"""Exercise the offline CLI with generated data only. Run after tools/build.py."""
import gzip
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import zlib

ROOT = Path(__file__).resolve().parents[1]
BROWSER = os.getenv('ATLAS_BROWSER') or 'chromium'
MARKER = 'SyntheticOnlyName'


def nifti(depth, width=4):
    """Single-file, little-endian NIfTI-1 volume with unsigned byte pixels."""
    header = bytearray(352)
    struct.pack_into('<i', header, 0, 348)
    struct.pack_into('<8h', header, 40, 3, width, 3, depth, 1, 1, 1, 1)
    struct.pack_into('<hh', header, 70, 2, 8)
    struct.pack_into('<8f', header, 76, *([1.0] * 8))
    struct.pack_into('<ff', header, 108, 352, 1)
    header[344:348] = b'n+1\0'
    return bytes(header) + bytes(i % 256 for i in range(width * 3 * depth))


def png():
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    header = struct.pack('>IIBBBBB', 2, 2, 8, 0, 0, 0, 0)
    pixels = zlib.compress(bytes([0, 0, 85, 0, 170, 255]))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', pixels) + chunk(b'IEND', b'')


def invoke(label, *args, reject=None):
    cmd = [sys.executable, '-B', 'tools/agent_import.py', '--check-only', '--browser', BROWSER,
           '--first', *map(str, args)]
    try:
        result = subprocess.run(cmd, cwd=ROOT, capture_output=True, encoding='utf-8',
                                errors='replace', timeout=180)
    except subprocess.TimeoutExpired:
        raise RuntimeError(label + ' timed out') from None
    # Never repeat the command or raw output when a privacy assertion fails.
    output = (result.stdout + result.stderr).casefold()
    if MARKER.casefold() in output or 'traceback' in output:
        raise RuntimeError(label + ' leaked a path, filename or traceback')
    if reject is not None:
        if result.returncode != 2 or result.stdout.strip() or reject not in result.stderr:
            raise RuntimeError(label + ' did not produce the expected safe rejection')
        return
    if result.returncode:
        raise RuntimeError(f'{label} failed with exit {result.returncode}. Check the build and browser.')
    return json.loads(result.stdout)


def check_selection(folder, first):
    invoke('duplicate in A', first, first, reject='Duplicate')
    invoke('duplicate across A and B', first, '--second', first, reject='both studies')
    invoke('local URI', first.as_uri(), reject='local files only')
    invoke('missing file', folder / (MARKER + '-missing.nii'), reject='unavailable')
    # This directory must be refused before enumeration. No repository asset is selected.
    invoke('source boundary', ROOT, reject='outside the source directory')
    batch = folder / (MARKER + '-batch')
    batch.mkdir()
    invoke('empty folder', batch, reject='Empty')
    for index in range(1025):
        (batch / f'{MARKER}-{index}.nii').touch()
    invoke('file count limit', batch, reject='1024')


def check_browser(folder, first):
    later = folder / (MARKER + '-later')
    later.mkdir()
    (later / (MARKER + '-volume.nii.gz')).write_bytes(gzip.compress(nifti(3)))
    (later / (MARKER + '-image.png')).write_bytes(png())
    study_a = {'slot': 'A', 'series': [{'format': 'NIfTI', 'slices': 2}], 'slices': 2}
    study_b = {'slot': 'B', 'series': [{'format': 'NIfTI', 'slices': 3},
                                      {'format': 'Image', 'slices': 1}], 'slices': 4}
    if invoke('single study', first) != {'verified': True, 'studies': [study_a]}:
        raise RuntimeError('Unexpected single-study report')
    if invoke('paired studies', first, '--second', later) != {'verified': True, 'studies': [study_a, study_b]}:
        raise RuntimeError('Unexpected paired-study report')

    # The volume is otherwise valid and only 25 KiB. Reject before image allocation.
    wide = folder / (MARKER + '-wide.nii')
    wide.write_bytes(nifti(1, width=8193))
    invoke('side limit', wide, reject='Study A rejected')
    # Adding a corrupt file must reject all of B without printing a success report for A.
    (later / (MARKER + '-truncated.nii')).write_bytes(nifti(2)[:-1])
    invoke('corrupt second study', first, '--second', later, reject='Study B rejected')


if __name__ == '__main__':
    with TemporaryDirectory(prefix=MARKER + '-', dir=ROOT.parent) as temp:
        folder = Path(temp)
        first = folder / (MARKER + '-volume.nii')
        first.write_bytes(nifti(2))
        check_selection(folder, first)
        check_browser(folder, first)
    print('PASS offline CLI single and paired imports, selection limits and error redaction')
