import numpy as np
from PIL import Image, ImageFilter
def mask(path, dil):
    a=np.asarray(Image.open(path).convert('RGB')).astype(int)
    q=(a//4); key=q[...,0]*4096+q[...,1]*64+q[...,2]
    v,c=np.unique(key,return_counts=True); bgk=v[c.argmax()]
    bg=np.array([bgk//4096,(bgk//64)%64,bgk%64])*4+2
    m=np.abs(a-bg).sum(2)>24
    im=Image.fromarray((m*255).astype('uint8'))
    if dil: im=im.filter(ImageFilter.MaxFilter(dil))
    return np.asarray(im)>0, m
for r in ['hero2','nav','foot']:
    out=[]
    for n in ['ivkoni','bdz','samsung','stripe','vercel']:
        Ad,A=mask(f'cmp/r-{r}-apple.png',7); Bd,B=mask(f'cmp/r-{r}-{n}.png',7)
        # tolerant overlap: content pixel counts as matched if the other image has content within 3px
        matched=(A&Bd).sum()+(B&Ad).sum(); total=A.sum()+B.sum()
        out.append(f'{n}={100*matched/total:.0f}%')
    print(r,' '.join(out))
