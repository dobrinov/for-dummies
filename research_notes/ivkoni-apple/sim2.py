import json
load=lambda n: set(json.loads(json.loads(open(f'tok-{n}.json').read())))
A=load('apple'); sites=['ivkoni','bdz','samsung','stripe','vercel']
T={n:load(n) for n in sites}
for n in sites:
    others=[m for m in sites if m!=n]
    sig={k for k in A if not any(k in T[m] for m in others)}   # Apple fingerprint = not used by any other compared site
    hit=sorted(sig&T[n])
    print(f"{n:12} apple-signature tokens={len(sig)} found={len(hit)} ({len(hit)/len(sig):.0%})", hit if n=='ivkoni' else '')
