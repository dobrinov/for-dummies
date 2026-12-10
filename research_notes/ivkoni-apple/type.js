(() => {
 const out={}; const fams={};
 document.querySelectorAll('body *').forEach(e=>{
  const r=e.getBoundingClientRect(); if(!r.width||!r.height) return;
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1)) return;
  const s=getComputedStyle(e); const fs=parseFloat(s.fontSize);
  const ls=s.letterSpacing==='normal'?0:parseFloat(s.letterSpacing);
  const lh=s.lineHeight==='normal'?'normal':(parseFloat(s.lineHeight)/fs).toFixed(3);
  const k=`${fs}px w${s.fontWeight} ls${(ls/fs).toFixed(4)}em lh${lh}`;
  out[k]=(out[k]||0)+1; const f=s.fontFamily.split(',')[0]; fams[f]=(fams[f]||0)+1;
 });
 const loaded=[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight);
 return JSON.stringify({fams, loaded:[...new Set(loaded)], optical:getComputedStyle(document.body).fontOpticalSizing, feat:getComputedStyle(document.body).fontFeatureSettings, scale:Object.entries(out).sort((a,b)=>parseFloat(b[0])-parseFloat(a[0]))});
})()
