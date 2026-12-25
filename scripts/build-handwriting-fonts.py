"""Rebuilds public/fonts/outline/hw-*.json (letter outlines for the Text to Handwriting Pages styles).
Needs fontTools and a sparse checkout of github.com/google/fonts (ofl/kalam ofl/patrickhand ofl/indieflower ofl/handlee ofl/reeniebeanie ofl/shadowsintolight).
Run from the repo root: GOOGLE_FONTS_OFL=/path/to/fonts/ofl/ python3 scripts/build-handwriting-fonts.py
All of them are open fonts under the SIL Open Font Licence; the licence texts sit beside the JSON files."""
import importlib.util, json, os, shutil
spec = importlib.util.spec_from_file_location('outline', os.path.join(os.path.dirname(__file__), 'build-outline-fonts.py'))
src = open(spec.origin).read().split("import os\nG=")[0]  # reuse face() without rebuilding the planner fonts
ns = {}; exec(compile(src, 'outline', 'exec'), ns)
G = os.environ.get('GOOGLE_FONTS_OFL', 'google-fonts/ofl/')
FONTS = {'kalam': ('kalam/Kalam-Regular.ttf', 'OFL-Kalam.txt', 'kalam'), 'patrick': ('patrickhand/PatrickHand-Regular.ttf', 'OFL-PatrickHand.txt', 'patrickhand'),
         'indie': ('indieflower/IndieFlower-Regular.ttf', 'OFL-IndieFlower.txt', 'indieflower'), 'handlee': ('handlee/Handlee-Regular.ttf', 'OFL-Handlee.txt', 'handlee'),
         'beanie': ('reeniebeanie/ReenieBeanie.ttf', 'OFL-ReenieBeanie.txt', 'reeniebeanie'), 'shadows': ('shadowsintolight/ShadowsIntoLight.ttf', 'OFL-ShadowsIntoLight.txt', 'shadowsintolight')}
for name, (ttf, lic, folder) in FONTS.items():
    out = 'public/fonts/outline/hw-%s.json' % name
    data = {'r': ns['face'](G + ttf)}
    json.dump(data, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    shutil.copy(G + folder + '/OFL.txt', 'public/fonts/outline/' + lic)
    print(out, len(open(out).read()) // 1024, 'KB', len(data['r']['g']), 'glyphs')
