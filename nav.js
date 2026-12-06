/* ==========================================================
   nav.js – shared navigation for ALL lecture pages + index
   Lecture page:  <script src="../../nav.js" defer></script>
   Index page:    <script src="nav.js" data-page="index" defer></script>
   ========================================================== */
(function(){
'use strict';
var script=document.currentScript||document.querySelector('script[src*="nav.js"]');
var BASE=new URL('.',script?script.src:location.href).href;      // folder where nav.js lives = folder of index.html
var INDEX_URL=BASE+'index.html';
var IS_INDEX=!!(script&&script.getAttribute('data-page')==='index');
var LAST='lecnav:last',GO='lecnav:go';

function get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function del(k){try{localStorage.removeItem(k)}catch(e){}}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
var ICON={
  home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
  left:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  right:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  up:'<svg viewBox="0 0 24 24"><path d="M12 20V5"/><path d="M5 11l7-7 7 7"/></svg>',
  down:'<svg viewBox="0 0 24 24"><path d="M12 4v15"/><path d="M5 13l7 7 7-7"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>'
};

/* ================= INDEX PAGE: "continue reading" ================= */
function indexMode(){
  document.documentElement.classList.add('nv-index');
  var last=get(LAST);
  if(!last||!last.p)return;
  var host=document.getElementById('continue');
  var pct=Math.max(0,Math.min(100,Math.round((last.pct||0)*100)));
  var box=document.createElement('div');
  box.className='nv-continue'+(host?' nv-inline':'');
  box.innerHTML='<a class="nv-go" target="_blank" rel="noopener" href="'+esc(last.p)+'"><i>'+ICON.play+'</i><span><small>Continue reading · '+pct+'%</small><span class="tt">'+esc(last.t||'Last lecture')+'</span></span></a>'
    +(host?'':'<button class="nv-x" type="button" aria-label="Hide">×</button>');
  (host||document.body).appendChild(box);
  var go=box.querySelector('.nv-go');
  function arm(){put(GO,{p:last.p,ts:Date.now()})}
  go.addEventListener('click',arm);go.addEventListener('auxclick',arm);
  var x=box.querySelector('.nv-x');if(x)x.addEventListener('click',function(){box.remove()});
}

/* ================= LECTURE PAGE ================= */
function lectureMode(){
  /* ---- contents from h2 headings (works with or without the number badges) ---- */
  var h2s=[].slice.call(document.querySelectorAll('h2')),secs=[];
  h2s.forEach(function(h,i){
    if(!h.id)h.id='nv-h'+(i+1);
    var hn=h.querySelector('.hn'),n,t;
    if(hn){n=hn.textContent.trim();t=h.textContent.replace(hn.textContent,'').trim()}
    else{var m=h.textContent.trim().match(/^(\d+)\.\s*(.*)$/);n=m?m[1]:String(i+1);t=m?m[2]:h.textContent.trim()}
    secs.push({id:h.id,n:n,t:t});
  });

  /* ---- progress bar ---- */
  var prog=document.createElement('div');prog.className='nv-prog';document.body.appendChild(prog);

  /* ---- previous / next lecture: pager at the page bottom, else index.html order ---- */
  var prev=null,next=null;
  function fromPager(sel,dir){
    var el=document.querySelector('.pager '+sel);if(!el)return null;
    var b=el.querySelector('b'),s=el.querySelector('span');
    var sub=(b?b.textContent:'').replace(/^Go to /,'');
    return {href:el.getAttribute('href'),small:dir+(sub?' · '+sub:''),title:s?s.textContent:sub};
  }
  prev=fromPager('.prev','Previous');next=fromPager('.next','Next');

  /* ---- dock ---- */
  function row(cls,href,icon,small,text,key){
    return '<a class="nv-row '+cls+'" href="'+esc(href)+'"><i>'+icon+'</i><span>'+(small?'<small>'+esc(small)+'</small>':'')+esc(text)+'</span>'+(key?'<kbd>'+key+'</kbd>':'')+'</a>';
  }
  var html='<button class="nv-tab" type="button" aria-label="Open navigation menu" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>'
   +'<div class="nv-panel"><div class="nv-head">Navigate</div>'
   +row('nv-home',INDEX_URL,ICON.home,'','Lecture index')
   +'<div class="nv-pn"></div>';
  if(secs.length){
    html+='<div class="nv-head nv-gap">Contents</div><nav class="nv-list" aria-label="Contents">';
    secs.forEach(function(s){html+=row('nv-sec','#'+s.id,esc(s.n),'',s.t)});
    html+='</nav>';
  }
  html+='</div>';
  var dock=document.createElement('aside');dock.className='nv-dock';dock.setAttribute('aria-label','Site navigation');dock.innerHTML=html;
  document.body.appendChild(dock);

  var tab=dock.querySelector('.nv-tab'),list=dock.querySelector('.nv-list'),pn=dock.querySelector('.nv-pn');
  var links=[].slice.call(dock.querySelectorAll('.nv-row.nv-sec'));
  function fillPN(){
    pn.innerHTML=(prev?row('nv-prev',prev.href,ICON.left,prev.small,prev.title,'←'):'')+(next?row('nv-next',next.href,ICON.right,next.small,next.title,'→'):'');
  }
  fillPN();

  /* no pager on older pages -> take the order from index.html (works when hosted, e.g. GitHub Pages) */
  if(!prev&&!next&&window.fetch){
    fetch(INDEX_URL).then(function(r){return r.text()}).then(function(txt){
      var doc=new DOMParser().parseFromString(txt,'text/html'),seen={},items=[];
      [].forEach.call(doc.querySelectorAll('a[href]'),function(a){
        var raw=a.getAttribute('href').split('#')[0].split('?')[0];
        if(!/\.html?$/i.test(raw)||/(^|\/)index\.html?$/i.test(raw))return;
        var u=new URL(raw,INDEX_URL),p;try{p=decodeURIComponent(u.pathname)}catch(e){p=u.pathname}
        if(seen[p])return;seen[p]=1;
        items.push({href:u.href,p:p,title:a.textContent.replace(/\s+/g,' ').trim()});
      });
      var here;try{here=decodeURIComponent(location.pathname)}catch(e){here=location.pathname}
      var i=-1;items.forEach(function(it,k){if(it.p===here)i=k});
      if(i<0)return;
      if(i>0)prev={href:items[i-1].href,small:'Previous',title:items[i-1].title};
      if(i<items.length-1)next={href:items[i+1].href,small:'Next',title:items[i+1].title};
      fillPN();
    }).catch(function(){});
  }

  function setOpen(v){dock.classList.toggle('nv-open',v);tab.setAttribute('aria-expanded',v)}
  tab.addEventListener('click',function(e){e.stopPropagation();setOpen(!dock.classList.contains('nv-open'))});
  document.addEventListener('click',function(e){if(!dock.contains(e.target))setOpen(false)});
  dock.addEventListener('click',function(e){if(e.target.closest('a.nv-row'))setOpen(false)});

  /* ---- keyboard: ← → lecture, Esc closes menu ---- */
  addEventListener('keydown',function(e){
    if(e.key==='Escape'){setOpen(false);return}
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    var t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
    if(e.key==='ArrowLeft'&&prev)location.href=prev.href;
    else if(e.key==='ArrowRight'&&next)location.href=next.href;
  });

  /* ---- jump arrows ---- */
  var jump=document.createElement('div');jump.className='nv-jump';
  jump.innerHTML='<button class="nv-jb" id="nv-up" type="button" aria-label="Back to top">'+ICON.up+'</button><button class="nv-jb" id="nv-dn" type="button" aria-label="Jump to bottom">'+ICON.down+'</button>';
  document.body.appendChild(jump);
  var up=document.getElementById('nv-up'),dn=document.getElementById('nv-dn');
  up.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});
  dn.addEventListener('click',function(){scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'})});

  /* ---- remember where you stopped ---- */
  var timer;
  function save(){
    var d=document.documentElement,max=d.scrollHeight-innerHeight;
    if(scrollY<150)return;
    put(LAST,{p:location.pathname,t:document.title,y:Math.round(scrollY),pct:max>0?scrollY/max:0,ts:Date.now()});
  }
  addEventListener('pagehide',save);
  var go=get(GO);
  if(go&&go.p===location.pathname&&Date.now()-go.ts<20000){
    del(GO);var last=get(LAST);
    if(last&&last.p===location.pathname)addEventListener('load',function(){scrollTo({top:last.y,behavior:'instant'})});
  }

  /* ---- scroll: progress, arrows, current heading ---- */
  var active=-2;
  function onScroll(){
    var d=document.documentElement,max=d.scrollHeight-innerHeight;
    prog.style.width=(max>0?scrollY/max*100:0)+'%';
    up.disabled=scrollY<60;dn.disabled=scrollY>max-60;
    var idx=-1;
    for(var i=0;i<h2s.length;i++){if(h2s[i].getBoundingClientRect().top<=150)idx=i;else break}
    if(idx!==active){
      active=idx;
      links.forEach(function(a,i){a.classList.toggle('nv-on',i===idx);if(i===idx)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
      if(idx>=0&&list){var a=links[idx];if(a.offsetTop<list.scrollTop||a.offsetTop+a.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=a.offsetTop-list.clientHeight/2}
    }
    clearTimeout(timer);timer=setTimeout(save,350);
  }
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
}

if(IS_INDEX)indexMode();else lectureMode();
})();
