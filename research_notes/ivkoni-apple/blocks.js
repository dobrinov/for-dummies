(() => {
 const c=document.createElement('canvas').getContext('2d');
 const hex=v=>{c.fillStyle='#000';c.fillStyle=v;return c.fillStyle};
 const out=[]; const seen=new Set();
 const walk=(el,depth)=>{
   for(const ch of el.children){
     const r=ch.getBoundingClientRect(); if(r.height<60||r.width<300) continue;
     const s=getComputedStyle(ch); if(s.position==='fixed'||s.position==='sticky') { if(r.top<100) out.push({y:Math.round(r.top+scrollY),h:Math.round(r.height),x:Math.round(r.left),w:Math.round(r.width),bg:hex(s.backgroundColor),tag:'nav'}); continue; }
     const bg=s.backgroundColor;
     const leafish = r.height<=900 || depth>6;
     const hasBg = bg!=='rgba(0, 0, 0, 0)' && bg!=='transparent';
     if(hasBg && leafish && r.width>=600){ out.push({y:Math.round(r.top+scrollY),h:Math.round(r.height),x:Math.round(r.left),w:Math.round(r.width),bg:hex(bg),tag:ch.tagName.toLowerCase()}); continue; }
     if(hasBg && r.width>=1400 && !ch.querySelector('section, [class*=tile], [class*=grid] > *')) { out.push({y:Math.round(r.top+scrollY),h:Math.round(r.height),x:0,w:Math.round(r.width),bg:hex(bg),tag:ch.tagName.toLowerCase()}); continue; }
     walk(ch,depth+1);
   }
 };
 walk(document.body,0);
 return JSON.stringify(out.filter(b=>b.w>=600).sort((a,b)=>a.y-b.y||a.x-b.x));
})()
