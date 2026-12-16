"""Fonts and icons. Run once; results are committed in public/."""
import glob, os, math, subprocess, shutil
from fontTools import subset
from fontTools.ttLib import TTFont
R='node_modules/@expo-google-fonts/'; os.makedirs('public/fonts',exist_ok=True); os.makedirs('public/icons',exist_ok=True)
LAT='U+0020-007E,U+00A0-024F,U+02BB-02BC,U+2010-2026,U+2032,U+2033,U+20AC,U+2122,U+2190-2193,U+2212'
def go(src,dst,uni,flavor=None):
    a=[src,f'--unicodes={uni}',f'--output-file={dst}','--layout-features=*','--no-hinting']
    if flavor:a.append(f'--flavor={flavor}')
    subset.main(a); print(dst, os.path.getsize(dst)//1024,'KB')
f=lambda p,w:glob.glob(f'{R}{p}/{w}/*.ttf')[0]
go(f('el-messiri','600SemiBold'),'public/fonts/ElMessiri.woff2',LAT,'woff2')
go(f('el-messiri','600SemiBold'),'public/fonts/ElMessiri-600.ttf',LAT)
for w,n in (('400Regular',400),('500Medium',500),('600SemiBold',600)): go(f('ibm-plex-sans',w),f'public/fonts/Plex-{n}.woff2',LAT,'woff2')
go(f('ibm-plex-sans','400Regular'),'public/fonts/Plex-400.ttf',LAT); go(f('ibm-plex-sans','600SemiBold'),'public/fonts/Plex-600.ttf',LAT)
go(f('ibm-plex-sans-arabic','400Regular'),'public/fonts/PlexAr-400.woff2','U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+0020,U+00AB,U+00BB','woff2')
go(glob.glob(f'{R}amiri-quran/400Regular/*.ttf')[0],'public/fonts/AmiriQuran.woff2','U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF,U+0020,U+200C-200F','woff2')
