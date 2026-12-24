(() => {
 const tableSortScript=document.createElement('script');tableSortScript.src=(window.GB_DATA_BASE||'')+'assets/table-sort.js?v=1';document.head.append(tableSortScript);
 const page=document.currentScript.dataset.page;
 document.body.classList.add('detail-page');
 const root=location.pathname.indexOf('/nel/')!==-1?'../':'';
 const back=page==='breadth'?[root+'regime.html','Regime']:page==='themes'||page==='sectors'?[root+'themes.html','Themes']: [root+'liquid.html','Leaders'];
 const main=document.querySelector('main'), heading=document.createElement('div');heading.className='detail-heading';
 heading.innerHTML='<div><span class="eyebrow">Archive</span><p>Full history, exports and drill-down charts.</p></div><a href="'+back[0]+'">← '+back[1]+'</a>';
 main.prepend(heading);
 if(page==='breadth')return;
 const controls=document.createElement('div');controls.className='detail-controls';
 const isStock=page==='liquid'||page==='super';
 const windows=[['1w','1W'],['1m','1M'],['3m','3M'],['6m','6M'],['1y','1Y'],['all','All windows']];
 controls.innerHTML='<div class="control-group"><span>Ranking horizon</span><div class="segments">'+windows.map(([key,label])=>'<button data-window="'+key+'">'+label+'</button>').join('')+'</div></div>'+(isStock?'<div class="control-group"><span>Show</span><div class="segments">'+[['nel','Non-extended'],['tight','Tight'],['liquid','All leaders'],['leadership','Group leadership'],['all','All sections']].map(([key,label])=>'<button data-section="'+key+'">'+label+'</button>').join('')+'</div></div>':'');
 const top=main.querySelector('.topbar');if(top)top.after(controls);else heading.after(controls);
 let activeWindow='1m', activeSection=location.hash==='#tight'?'tight':'nel';
 function apply(){
   document.body.classList.toggle('show-all-windows',activeWindow==='all');
   main.querySelectorAll('.window-sections>[data-frame],.windows>[data-frame]').forEach(el=>el.classList.toggle('detail-hidden',activeWindow!=='all'&&el.dataset.frame!==activeWindow));
   controls.querySelectorAll('[data-window]').forEach(el=>el.classList.toggle('active',el.dataset.window===activeWindow));
   if(isStock){
     ['leadership','liquid','nel','tight'].forEach(key=>{
       const el=document.getElementById(key+'-sections');if(!el)return;
       const hidden=activeSection!=='all'&&key!==activeSection;el.classList.toggle('detail-hidden',hidden);
       if(el.previousElementSibling?.classList.contains('section-heading'))el.previousElementSibling.classList.toggle('detail-hidden',hidden);
     });
     controls.querySelectorAll('[data-section]').forEach(el=>el.classList.toggle('active',el.dataset.section===activeSection));
   }
 }
 controls.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.window)activeWindow=b.dataset.window;if(b.dataset.section)activeSection=b.dataset.section;apply();window.dispatchEvent(new Event('resize'));});
 const observer=new MutationObserver(apply);main.querySelectorAll('.windows,.window-sections').forEach(el=>observer.observe(el,{childList:true}));
 apply();
})();
