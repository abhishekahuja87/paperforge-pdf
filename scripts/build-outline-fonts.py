"""Rebuilds public/fonts/outline/*.json (letter outlines for the planner typefaces).
Needs fontTools (pip install fonttools) and a checkout of github.com/google/fonts (sparse: ofl/poppins ofl/playfairdisplay ofl/caveat).
Run from the repo root: GOOGLE_FONTS_OFL=/path/to/fonts/ofl/ python3 scripts/build-outline-fonts.py
The typefaces are open fonts under the SIL Open Font Licence; the licence texts sit beside the JSON files."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib import instancer

class Pen(BasePen):
    def __init__(self, gs): super().__init__(gs); self.out=[]
    def _moveTo(self,p): self.out.append('M%d %d'%(round(p[0]),round(p[1])))
    def _lineTo(self,p): self.out.append('L%d %d'%(round(p[0]),round(p[1])))
    def _curveToOne(self,a,b,c): self.out.append('C%d %d %d %d %d %d'%tuple(round(v) for v in (*a,*b,*c)))
    def _qCurveToOne(self,a,b): self.out.append('Q%d %d %d %d'%tuple(round(v) for v in (*a,*b)))
    def _closePath(self): self.out.append('Z')
    def _endPath(self): self.out.append('Z')

chars=[chr(c) for c in range(32,127)]+[chr(c) for c in range(160,256)]+['–','—','‘','’','“','”','•','…','₹']

def face(path, wght=None):
    f=TTFont(path)
    if wght is not None and 'fvar' in f: f=instancer.instantiateVariableFont(f,{'wght':wght})
    upm=f['head'].unitsPerEm; cmap=f.getBestCmap(); gs=f.getGlyphSet(); hmtx=f['hmtx']
    g={}
    for ch in chars:
        name=cmap.get(ord(ch))
        if not name: continue
        pen=Pen(gs); tp=TransformPen(pen,(1,0,0,-1,0,0)); gs[name].draw(tp)
        g[ch]=[hmtx[name][0],''.join(pen.out)]
    return {'u':upm,'g':g}

def build(out, reg, bold):
    data={'r':face(*reg),'b':face(*bold)}
    json.dump(data,open(out,'w'),ensure_ascii=False,separators=(',',':'))
    print(out,len(open(out).read())//1024,'KB',len(data['r']['g']),'glyphs')

import os
G=os.environ.get('GOOGLE_FONTS_OFL','google-fonts/ofl/')
build('public/fonts/outline/rounded.json',(G+'poppins/Poppins-Regular.ttf',),(G+'poppins/Poppins-Bold.ttf',))
build('public/fonts/outline/elegant.json',(G+'playfairdisplay/PlayfairDisplay[wght].ttf',400),(G+'playfairdisplay/PlayfairDisplay[wght].ttf',700))
build('public/fonts/outline/hand.json',(G+'caveat/Caveat[wght].ttf',400),(G+'caveat/Caveat[wght].ttf',700))
