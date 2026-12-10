import numpy as np
from PIL import Image, ImageFilter
def prep(path,box,W=360,H=184):
    im=Image.open(path).convert('L').crop(box).resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
    return np.asarray(im,dtype=np.float64)
def boxblur(a,k=7):
    p=k//2; a=np.pad(a,p,mode='edge'); c=a.cumsum(0).cumsum(1); c=np.pad(c,((1,0),(1,0)))
    return (c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k])/(k*k)
def ssim(x,y):
    C1=(0.01*255)**2; C2=(0.03*255)**2
    mx,my=boxblur(x),boxblur(y); sxx=boxblur(x*x)-mx*mx; syy=boxblur(y*y)-my*my; sxy=boxblur(x*y)-mx*my
    return float((((2*mx*my+C1)*(2*sxy+C2))/((mx*mx+my*my+C1)*(sxx+syy+C2))).mean())
A=prep('shots/apple-top.png',(0,70,1440,805))
rows=[('ivkoni','shots/ivkoni-top.png',(0,0,1440,735))]+[(n,f'shots/ctl-{n}.png',(0,0,1440,735)) for n in ['bdz','samsung','googlestore','stripe','vercel']]
for n,p,b in rows: print('hero',n, round(ssim(A,prep(p,b)),3))
# nav strips
An=prep('shots/apple-top.png',(0,70,1440,114),720,22)
print('nav ivkoni', round(ssim(An,prep('shots/ivkoni-top.png',(0,0,1440,44),720,22)),3))
# footer bottom band
Af=prep('shots/ap-footer.png',(0,790,1440,900),720,55); If=prep('shots/iv-footer.png',(0,776,1440,886),720,55)
print('footer ivkoni', round(ssim(Af,If),3))
