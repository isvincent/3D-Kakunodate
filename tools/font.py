# 重建標題字型子集：python tools/font.py C:/Windows/Fonts/NotoSerifTC-VF.ttf
import sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
root = pathlib.Path(__file__).resolve().parent.parent
text = ''.join(p.read_text('utf-8') for p in [root/'index.html', *root.glob('js/**/*.js')])
chars = {c for c in text if ord(c) > 31} | {chr(c) for c in range(32, 127)}
f = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 600})
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt']; o.name_IDs = ['*']
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
out = root/'fonts'/'kn-serif.woff2'; out.parent.mkdir(exist_ok=True); subset.save_font(f, str(out), o)
have = set(TTFont(str(out)).getBestCmap()); print(len(chars), 'chars', out.stat().st_size//1024, 'KB; missing:', ''.join(sorted(c for c in chars if ord(c) not in have)))
