import numpy as np, json
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def bands(n, top=0):
    a=np.asarray(Image.open(f'shots/real-{n}.png').convert('RGB'))[top:, :1440]
    # dominant colour per row, quantised
    q=(a//8).astype(np.int32); key=q[...,0]*1024+q[...,1]*32+q[...,2]
    dom=[]; frac=[]
    for row in key:
        v,c=np.unique(row,return_counts=True); i=c.argmax(); dom.append(v[i]); frac.append(c[i]/len(row))
    dom=np.array(dom); frac=np.array(frac)
    out=[]; y=0
    while y<len(dom):
        s=y; plain = frac[y]>0.6
        while y<len(dom) and (dom[y]==dom[s] if plain else frac[y]<=0.6) and ((frac[y]>0.6)==plain): y+=1
        k=dom[s]; col='#%02x%02x%02x'%((k//1024)*8+4,((k//32)%32)*8+4,(k%32)*8+4)
        out.append(dict(y=s,h=y-s,col=col if plain else 'pic'))
    # merge tiny runs (<24px) into previous
    m=[]
    for b in out:
        if m and (b['h']<24 or (b['col']==m[-1]['col'])): m[-1]['h']+=b['h']
        else: m.append(b)
    return m
r={'apple':bands('apple'),'ivkoni':bands('ivkoni')}
for k,v in r.items():
    print(k, len(v)); [print('  ',b) for b in v]
json.dump(r,open('rhythm.json','w'))
