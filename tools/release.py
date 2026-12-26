# 發佈：python tools/release.py
# 1. 把所有網站檔案寫進 sw.js 的離線清單，版本號取自檔案內容  2. 打包成 dist/kakunodate-3d.zip
import hashlib, json, pathlib, re, sys, zipfile
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parent.parent
SKIP_SW = {'icons/cover.jpg', 'icons/shot-wide.jpg', 'icons/shot-narrow.jpg'}
rel = lambda p: p.relative_to(root).as_posix()
site = [root/'index.html', root/'manifest.webmanifest'] + [p for d in ('css', 'js', 'fonts', 'icons', 'vendor') for p in sorted((root/d).rglob('*')) if p.is_file()]
files = [rel(p) for p in site if rel(p) not in SKIP_SW and 'licenses' not in rel(p)]
h = hashlib.sha256()
for f in files: h.update(f.encode()); h.update((root/f).read_bytes())
sw = root/'sw.js'; s = sw.read_text('utf-8')
h.update(re.sub(r"const VERSION = .*|const FILES = \[[^\]]*\];", '', s).encode()); ver = h.hexdigest()[:10]
s = re.sub(r"const VERSION = '.*?';", f"const VERSION = '{ver}';", s); s = re.sub(r"const FILES = \[[^\]]*\];", lambda _: 'const FILES = ' + json.dumps(files, indent=2) + ';', s)
sw.write_text(s, 'utf-8', newline='\n')
out = root/'dist'/'kakunodate-3d.zip'; out.parent.mkdir(exist_ok=True)
allf = site + [sw, root/'README.md', root/'.nojekyll', root/'.gitignore'] + sorted((root/'tools').glob('*.*'))
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in allf: z.write(p, 'kakunodate-3d/' + rel(p))
print(f'版本 {ver}，離線檔案 {len(files)} 個，共 {sum((root/f).stat().st_size for f in files)/1048576:.1f} MB；{rel(out)} {out.stat().st_size/1048576:.1f} MB')
