(() => { let n=0; const t=[...document.querySelectorAll('body *')].find(e=>e.children.length===0&&/Избери друга държава|Choose another country/.test(e.textContent));
 let e=t; while(e&&e.parentElement&&e.parentElement!==document.body&&e.parentElement.getBoundingClientRect().height<120) e=e.parentElement;
 if(e){e.remove();n=1} window.scrollTo(0,0); return n; })()
