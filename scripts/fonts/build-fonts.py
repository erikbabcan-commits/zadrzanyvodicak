"""Zmenší písma portálu na používané znaky a ikony. Výsledok patrí do public/fonts.

pip install fonttools brotli
python3 build-fonts.py <výstupný priečinok>

V aktuálnom priečinku musia byť zdrojové súbory z Google Fonts:
gs.ttf (Google Sans), inter.ttf (Inter), jb.ttf (JetBrains Mono), mi.ttf (Material Icons).
Po zmene písma zvýšte číslo verzie v názve súboru, prehliadače si ho pamätajú rok.
"""
import sys,re,os,io
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
U=list(range(0x20,0x7f))+list(range(0xa0,0x180))+[0x2c6,0x2c7,0x2d8,0x2d9,0x2da,0x2db,0x2dc,0x2dd,0x218,0x219,0x21a,0x21b,0x1e9e]+list(range(0x2010,0x2016))+[0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x2030,0x2032,0x2033,0x2039,0x203a,0x20ac,0x2116,0x2122,0x2190,0x2191,0x2192,0x2193,0x2212,0x2248,0x2260,0x2264,0x2265,0xfeff]
def sub(f,uni,feat):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=feat; o.name_IDs=['*']; o.notdef_outline=True; o.hinting=False
    s=subset.Subsetter(o); s.populate(unicodes=uni); s.subset(f); f.flavor='woff2'; return f
L=['kern','mark','mkmk','ccmp','locl','liga','calt','tnum','lnum']
for src,name,lim in [('gs.ttf','google-sans',{'GRAD':0,'opsz':18,'wght':(500,700)}),('inter.ttf','inter',{'opsz':14,'wght':(400,700)}),('jb.ttf','jetbrains-mono',{'wght':(400,600)})]:
    f=TTFont(src); miss=[hex(u) for u in U if u not in f.getBestCmap()]
    list(f['gvar'].variations.items())
    sub(f,U,L); f.flavor=None; b=io.BytesIO(); f.save(b); b.seek(0); f=TTFont(b)
    f=instancer.instantiateVariableFont(f,lim); f.flavor='woff2'; f.save(f'{out}/{name}.woff2'); print(name,os.path.getsize(f'{out}/{name}.woff2'),'chýba',miss,flush=True)
ICONS=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'icons.txt')).read().split()
f=TTFont('mi.ttf'); cm=f.getBestCmap(); found=set()
for lk in f['GSUB'].table.LookupList.Lookup:
    for st in lk.SubTable:
        if hasattr(st,'ExtSubTable'): st=st.ExtSubTable
        if not hasattr(st,'ligatures'): continue
        rev={g:chr(u) for u,g in cm.items()}
        for first in list(st.ligatures):
            keep=[]
            for l in st.ligatures[first]:
                n=rev.get(first,'?')+''.join(rev.get(c,'?') for c in l.Component)
                if n in ICONS: keep.append(l); found.add(n)
            if keep: st.ligatures[first]=keep
            else: del st.ligatures[first]
print('ikony',len(ICONS),'chýbajú',set(ICONS)-found)
sub(f,sorted({ord(c) for n in ICONS for c in n}),['liga','rlig','clig','calt']).save(out+'/material-icons.woff2'); print('ikony',os.path.getsize(out+'/material-icons.woff2'))
