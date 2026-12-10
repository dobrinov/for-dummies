import numpy as np, json
from PIL import Image
def segs(path, navbottom, heroend):
    a=np.asarray(Image.open(path).convert('RGB')).astype(int)[navbottom:heroend]
    bg=np.array([245,245,247]); diff=np.abs(a-bg).sum(2)>18
    rows=diff.any(1); out=[]; y=0; n=len(rows)
    while y<n:
        if rows[y]:
            s=y
            while y<n and rows[y]: y+=1
            # allow small gaps (<6px) inside an element
            out.append([s,y])
        y+=1
    merged=[]
    for s,e in out:
        if merged and s-merged[-1][1]<6: merged[-1][1]=e
        else: merged.append([s,e])
    res=[]
    for s,e in merged:
        if e-s<4: continue
        cols=np.where(diff[s:e].any(0))[0]
        res.append(dict(y=int(s),h=int(e-s),x=int(cols[0]),w=int(cols[-1]-cols[0]+1),cx=int((cols[0]+cols[-1])/2)))
    return res
r={'apple':segs('shots/apple-top.png',114,805),'ivkoni':segs('shots/ivkoni-top.png',44,767)}
for k,v in r.items():
    print(k); [print('  ',x) for x in v]
json.dump(r,open('ink.json','w'))
