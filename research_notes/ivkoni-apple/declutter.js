(() => { let n=0;
 document.querySelectorAll('body *').forEach(e=>{ const s=getComputedStyle(e); if(s.position!=='fixed'&&s.position!=='sticky') return;
   const r=e.getBoundingClientRect(); const t=(e.innerText||'').slice(0,4000);
   const isNav = r.top<=1 && r.height<=130 && !/cookie|бисквит|consent|поверителност/i.test(t);
   if(isNav) return;
   if(/cookie|бисквит|consent|поверителност|privacy/i.test(t) || (r.width>=innerWidth*0.9&&r.height>=innerHeight*0.9&&t.trim().length<20)) { e.remove(); n++; }
 });
 document.documentElement.style.overflow='auto'; document.body.style.overflow='auto';
 return n; })()
