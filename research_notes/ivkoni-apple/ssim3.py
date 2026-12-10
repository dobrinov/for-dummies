import numpy as np
from PIL import Image
def g(p): return np.asarray(Image.open(p).convert('L'),dtype=np.float64)
def boxblur(a,k=7):
    p=k//2; a=np.pad(a,p,mode='edge'); c=a.cumsum(0).cumsum(1); c=np.pad(c,((1,0),(1,0)))
    return (c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k])/(k*k)
def ssim(x,y):
    C1=(0.01*255)**2; C2=(0.03*255)**2
    mx,my=boxblur(x),boxblur(y); sxx=boxblur(x*x)-mx*mx; syy=boxblur(y*y)-my*my; sxy=boxblur(x*y)-mx*my
    return float((((2*mx*my+C1)*(2*sxy+C2))/((mx*mx+my*my+C1)*(sxx+syy+C2))).mean())
for r in ['hero2','nav','foot']:
    A=g(f'cmp/r-{r}-apple.png')
    print(r,' '.join(f"{n}={100*ssim(A,g(f'cmp/r-{r}-{n}.png')):.0f}%" for n in ['ivkoni','bdz','samsung','stripe','vercel']))
