#!/usr/bin/env python3
"""Turn the masthead lettering into outlines, so the site never ships the font file.

  python3 tools/make_logo.py PATH/TO/PASTOROF.ttf ["Heavy Mental"]

Writes src/data/logo.json ({"vb": viewBox, "d": path}); build.py draws it as an inline SVG
that takes the page's ink color. The font is Pastor of Muppets by Ray Larabie (freeware).
Uppercase letters carry the lightning strokes; lowercase are plain capitals.
"""
import sys, os, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f=TTFont(sys.argv[1]); text=sys.argv[2] if len(sys.argv)>2 else 'Heavy Mental'
gs=f.getGlyphSet(); cmap=f.getBestCmap(); hmtx=f['hmtx']
svg=SVGPathPen(gs); bounds=BoundsPen(gs); x=0
for ch in text:
    g=cmap[ord(ch)]
    for pen in (svg,bounds): gs[g].draw(TransformPen(pen,(1,0,0,-1,x,0)))   # flip y for SVG
    x+=hmtx[g][0]
x0,y0,x1,y1=bounds.bounds; pad=8
vb=f'{round(x0-pad)} {round(y0-pad)} {round(x1-x0+2*pad)} {round(y1-y0+2*pad)}'
json.dump({'text':text,'vb':vb,'d':svg.getCommands()},open(os.path.join(R,'src','data','logo.json'),'w'))
print('wrote src/data/logo.json',vb,len(svg.getCommands()),'chars')
