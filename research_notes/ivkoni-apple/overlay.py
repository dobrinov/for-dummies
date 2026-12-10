import numpy as np
from PIL import Image, ImageFilter
import sys
O='/Users/deyan.dobrinov/dev/personal/bulgaria-in-numbers/public/ivkoni-apple/'
def mask(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(int)
    q=(a//4); key=q[...,0]*4096+q[...,1]*64+q[...,2]
    v,c=np.unique(key,return_counts=True); bgk=v[c.argmax()]
    bg=np.array([bgk//4096,(bgk//64)%64,bgk%64])*4+2
    m=np.abs(a-bg).sum(2)>24
    d=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))>0
    return m,d
for n in ['ivkoni','vercel']:
    A,Ad=mask('cmp/r-hero2-apple.png'); B,Bd=mask(f'cmp/r-hero2-{n}.png')
    img=np.full(A.shape+(3,),255,dtype=np.uint8)
    img[A&~Bd]=(17,17,17); img[B&~Ad]=(120,150,235)
    img[(A&Bd)|(B&Ad)]=(15,140,60)
    Image.fromarray(img).resize((1000,480),Image.LANCZOS).save(O+f'overlap-hero-{n}.png',optimize=True)
for n in ['ivkoni','vercel']:
    Image.open(f'cmp/diff-hero2-{n}.png').convert('RGB').resize((1000,480),Image.LANCZOS).save(O+f'pixeldiff-hero-{n}.jpg',quality=80,optimize=True)
