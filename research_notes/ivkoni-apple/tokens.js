(() => {
 const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true});
 const hex=v=>{x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=v;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;if(d[3]===0)return null;return '#'+[d[0],d[1],d[2]].map(n=>n.toString(16).padStart(2,'0')).join('')+(d[3]<255?'/'+Math.round(d[3]/2.55):'');};
 const set={};const add=(k)=>{set[k]=(set[k]||0)+1};
 const els=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).slice(0,4000);
 for(const e of els){const s=getComputedStyle(e);
  const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(hasText){const cc=hex(s.color);if(cc)add('color:'+cc);add('font-size:'+s.fontSize);add('font-weight:'+s.fontWeight);if(s.letterSpacing!=='normal')add('letter-spacing:'+s.letterSpacing);add('type:'+s.fontSize+'/'+s.lineHeight+'/'+s.letterSpacing);}
  const bg=hex(s.backgroundColor);if(bg)add('bg:'+bg);
  if(s.borderRadius!=='0px')add('radius:'+s.borderRadius);
  if(s.padding!=='0px')add('padding:'+s.padding);
  if(s.backdropFilter!=='none')add('backdrop:'+s.backdropFilter.split(' ').sort().join(' '));
  if(s.maxWidth!=='none'&&s.maxWidth.endsWith('px'))add('max-width:'+s.maxWidth);
  const r=e.getBoundingClientRect(); if(['HEADER','NAV'].includes(e.tagName)&&r.top<120) add('nav-height:'+Math.round(r.height));
 }
 return JSON.stringify(set);
})()
