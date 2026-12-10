(() => { const fam = window.__FAM;
 const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#1d1d1f';
 const line=(t,s,w,ls)=>{const e=document.createElement('div');e.textContent=t;e.style.cssText=`font-family:${fam};font-size:${s}px;font-weight:${w};letter-spacing:${ls};line-height:1.1`;d.appendChild(e)};
 line('Ivkoni Express.',96,600,'-0.005em'); line('Научи повече · Learn more',40,400,'0'); line('abcdefghij 0123456789',40,400,'0');
 document.body.appendChild(d); return document.fonts.ready.then(()=>getComputedStyle(d.firstChild).fontFamily);
})()
