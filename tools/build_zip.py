"""Makes the zip to upload to the Chrome Web Store: dist/Pixel-Pomodoro-<version>.zip.

Only the extension's own files go in. Docs, store images, tools and notes stay out.
Run from anywhere: python tools/build_zip.py
"""
import json, os, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.impeccable', 'specs', '.git', 'docs', 'store', 'tools', 'tests', 'dist', '.github'}
SKIP_FILES = {'README.md', 'CLAUDE.md', 'INSTALL.txt', '.gitignore', '.gitattributes', 'LICENSE'}

version = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))['version']
out = os.path.join(ROOT, 'dist', f'Pixel-Pomodoro-{version}.zip')
os.makedirs(os.path.dirname(out), exist_ok=True)
if os.path.exists(out):
    os.remove(out)

count = 0
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, dirs, files in os.walk(ROOT):
        rel_base = os.path.relpath(base, ROOT)
        if rel_base != '.' and rel_base.split(os.sep)[0] in SKIP_DIRS:
            continue
        dirs[:] = [d for d in dirs if not (rel_base == '.' and d in SKIP_DIRS)]
        for f in files:
            rel = os.path.normpath(os.path.join(rel_base, f)).replace(os.sep, '/')
            if rel in SKIP_FILES:
                continue
            z.write(os.path.join(base, f), rel)
            count += 1

print(f'{out}  ({count} files, {os.path.getsize(out) // 1024} KB)')
