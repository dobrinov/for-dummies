(() => {
 const sx=scrollX, sy=scrollY; let small=0;
 document.querySelectorAll('img,picture,video,canvas,svg,iframe,object').forEach(e=>{
   if(e.closest('svg')&&e.tagName!=='svg') return;
   const r=e.getBoundingClientRect();
   if(r.width>0&&r.height>0&&r.height<=48&&r.width<=240&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})){
     const d=document.createElement('div'); const c=getComputedStyle(e).color;
     d.style.cssText=`position:absolute;left:${r.left+sx}px;top:${r.top+sy}px;width:${r.width}px;height:${r.height}px;background:${c};border-radius:2px;z-index:2147483647;pointer-events:none`;
     (e.closest('header,nav,[style*=fixed]')&&getComputedStyle(e.closest('header,nav')||document.body).position==='fixed')? (d.style.position='fixed', d.style.top=r.top+'px', d.style.left=r.left+'px') : 0;
     document.body.appendChild(d); small++;
   }
   e.style.setProperty('visibility','hidden','important');
 });
 const st=document.createElement('style');
 st.textContent='*,*::before,*::after{background-image:none!important;transition:none!important} .__m{background:currentColor!important;-webkit-text-fill-color:transparent!important;border-radius:2px;box-decoration-break:clone;-webkit-box-decoration-break:clone}';
 document.head.appendChild(st);
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.textContent.trim()&&!['SCRIPT','STYLE','NOSCRIPT'].includes(n.parentNode.nodeName)?1:2});
 const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 nodes.forEach(n=>{const s=document.createElement('span');s.className='__m';n.parentNode.insertBefore(s,n);s.appendChild(n);});
 const nav=[...document.querySelectorAll('header,nav')].map(e=>e.getBoundingClientRect()).filter(r=>r.height>30&&r.width>800).sort((a,b)=>a.top-b.top)[0];
 return JSON.stringify({text:nodes.length,small,navTop:nav?Math.round(nav.top+sy):0});
})()
