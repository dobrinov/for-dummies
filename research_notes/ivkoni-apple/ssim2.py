import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
def arr(im,W=360,H=208): return np.asarray(im.convert('L').resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)),dtype=np.float64)
def boxblur(a,k=7):
    p=k//2; a=np.pad(a,p,mode='edge'); c=a.cumsum(0).cumsum(1); c=np.pad(c,((1,0),(1,0)))
    return (c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k])/(k*k)
def ssim(x,y):
    C1=(0.01*255)**2; C2=(0.03*255)**2
    mx,my=boxblur(x),boxblur(y); sxx=boxblur(x*x)-mx*mx; syy=boxblur(y*y)-my*my; sxy=boxblur(x*y)-mx*my
    return float((((2*mx*my+C1)*(2*sxy+C2))/((mx*mx+my*my+C1)*(sxx+syy+C2))).mean())
A=arr(Image.open('shots/skc-apple.png'))
for n in ['ivkoni','bdz','samsung','stripe','vercel']:
    print('first screen', n, round(ssim(A,arr(Image.open(f'shots/skc-{n}.png'))),3))
# footer: bottom 330px of each full skeleton
def foot(n,h=330):
    im=Image.open(f'shots/skf-{n}.png'); return arr(im.crop((0,im.height-h,1440,im.height)),360,82)
F=foot('apple')
for n in ['ivkoni','bdz','stripe','vercel']: print('footer', n, round(ssim(F,foot(n)),3))
