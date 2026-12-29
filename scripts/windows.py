"""Create and check a portable x64 Windows ZIP from the official Electron runtime."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile, copyfileobj
from subprocess import run
from urllib.request import urlretrieve
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os
import struct

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
BUILD = Path('build')
RELEASE = Path('release')
BUILD.mkdir(exist_ok=True)
RELEASE.mkdir(exist_ok=True)
VERSION = '45.8.2'
RUNTIME = BUILD / f'electron-v{VERSION}-win32-x64.zip'
DIGEST = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'


def digest(path):
    h = sha256()
    with path.open('rb') as src:
        for chunk in iter(lambda: src.read(1048576), b''):
            h.update(chunk)
    return h.hexdigest()


if not RUNTIME.exists():
    urlretrieve(f'https://github.com/electron/electron/releases/download/v{VERSION}/{RUNTIME.name}', RUNTIME)
if digest(RUNTIME) != DIGEST:
    raise RuntimeError('Electron runtime checksum mismatch')
with ZipFile(RUNTIME) as runtime:
    runtime.extract('electron.exe', BUILD)

run(['node', 'scripts/brand.mjs'], check=True)
run(['node', '--import', 'tsx', 'scripts/examples.ts'], check=True)
copyfile('dist/CICS-Studio.html', RELEASE / 'CICS-Studio.html')
target = RELEASE / 'CICS-Studio-Windows-x64.zip'
prefix = 'CICS Studio/'
app = prefix + 'resources/app/'
with ZipFile(RUNTIME) as runtime, ZipFile(target, 'w', ZIP_DEFLATED, compresslevel=6) as out:
    for file in runtime.namelist():
        if file in ('electron.exe','resources/default_app.asar') or file.endswith('/'):
            continue
        with runtime.open(file) as src, out.open(prefix + file, 'w') as dst:
            copyfileobj(src, dst)
    out.write(BUILD / 'CICS Studio.exe', prefix + 'CICS Studio.exe')
    out.write('QUICKSTART.txt', prefix + 'START HERE.txt')
    for f in ('main.cjs', 'preload.cjs', 'package.json'):
        out.write(Path('desktop') / f, app + f)
    out.write(BUILD / 'icon.png', app + 'icon.png')
    out.write('dist/CICS-Studio.html', app + 'CICS-Studio.html')
    for path in (BUILD / 'examples').glob('*.cics.json'):
        out.write(path, prefix + 'Examples/' + path.name)
    out.write(RELEASE / 'CUSTSET-sample.zip', prefix + 'Examples/CUSTSET-sample.zip')
    out.write('dist/Notices.txt', prefix + 'Notices.txt')
with ZipFile(target) as result:
    assert result.testzip() is None
    assert json.loads(result.read(app + 'package.json'))['main'] == 'main.cjs'
    assert result.read(app + 'CICS-Studio.html') == (RELEASE / 'CICS-Studio.html').read_bytes()
    assert result.read(app + 'main.cjs') == Path('desktop/main.cjs').read_bytes()
    assert result.read(app + 'preload.cjs') == Path('desktop/preload.cjs').read_bytes()
    assert prefix + 'resources/default_app.asar' not in result.namelist()
    with result.open(prefix + 'CICS Studio.exe') as exe:
        header = exe.read(4096)
        offset = struct.unpack_from('<I', header, 60)[0]
        assert header[:2] == b'MZ' and header[offset:offset+6] == b'PE\0\0\x64\x86'
    assert result.read(prefix + 'version').decode().strip().lstrip('v') == VERSION
    print('Checked Windows package', len(result.namelist()), 'files,', target.stat().st_size, 'bytes')
print(digest(target), target)
