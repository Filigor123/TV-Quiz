/* One browse surface. The host owns the deck, room and score logic. */
(() => {
  'use strict';
  const lineup = window.CinemaLineup;
  const covers = new Map();
  lineup.sheets.forEach((ids, sheet) => {
    const n = Math.sqrt(ids.length);
    ids.forEach((id, index) => {
      covers.set(id, {sheet, n, x:index%n, y:Math.floor(index/n)});
    });
  });
  const taglines = {
    'remember-case-01':'Кассета, ботинок и две половинки кокоса. Кто забыл чемодан на вокзале?',
    garage:'До закрытия гаража час. Узнай машины и подбери код к воротам.',
    tape:'Видеопрокат закрывается. Узнай кино и музыку по обрывкам записей.',
    orbit:'Навигатор сбился. Восстанови маршрут с Земли на орбиту и обратно.',
    'slang-chat-medium':'Кто в компании говорит на одном языке с зумерами?',
    'rock-legends-easy':'Узнай группы, альбомы и голоса, которые собирали стадионы.',
    'world-travel-easy':'От горных перевалов до столиц. Куда нас занесло на этот раз?',
    'pop-hits-easy':'Поп и соул. Чей голос ты узнаешь с первых секунд?',
    'closest-numbers-easy':'Выигрывает тот, чей ответ ближе к правильному числу.'
  };
  const mod = (x, n) => (x%n+n)%n;
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if(text)el.textContent = text;
    return el;
  };
  function artwork(card) {
    const art = node('span','cinema-art');
    art.dataset.art=card.key;
    art.setAttribute('aria-hidden','true');
    const tile = covers.get(card.key);
    if(!tile){
      // A new level can be made playable before its poster is delivered.
      art.style.backgroundImage = 'url("'+card.original+'")';
      return art;
    }
    const {sheet,n,x,y} = tile;
    const wide = sheet<2;
    const aim = {'slang-chat-medium':.81,'world-travel-easy':.83,'pop-hits-easy':.76,'rock-legends-easy':.69};
    const center = wide ? aim[card.key] || .6 : .5;
    const scale = wide ? 1.59 : 1.07;
    // The clipping surface is square. Keep a safe margin inside the tile.
    const left = Math.min(scale-.52,Math.max(.52,scale*center));
    art.style.backgroundImage = 'url("assets/cinema/'+sheet+'.webp")';
    art.style.backgroundSize = 100*n*scale+'% auto';
    const px = (x*scale+left-.5)/(n*scale-1);
    const sy = wide ? scale/1.5 : scale;
    const py = ((y+.5)*sy-.5)/(n*sy-1);
    art.style.backgroundPosition = (100*px)+'% '+(100*py)+'%';
    return art;
  }
  function arrange(cards) {
    const pending = new Map(cards.map(c=>[c.key,c]));
    const rows = lineup.rows.map(keys=>keys.map(key=>{
      const c = pending.get(key);
      pending.delete(key);
      return c;
    }).filter(Boolean)).filter(row=>row.length);
    if(!rows.length)rows.push([]);
    for(const c of pending.values()){
      const short = rows.reduce((a,b)=>a.length<=b.length?a:b);
      short.push(c);
    }
    return rows;
  }
  function theme(key=''){
    if(/^(ru-hits|tape)/.test(key))return 'tape';
    if(/^(film|big-cinema|soviet|screen|remember)/.test(key))return 'film';
    if(/^(rock|music-groups|queen)/.test(key))return 'rock';
    if(/^(music|pop|audio)/.test(key))return 'mic';
    if(/^(space|science|orbit)/.test(key))return 'space';
    if(/^(geo|world)/.test(key))return 'travel';
    if(/^(auto|garage)/.test(key))return 'motor';
    return 'logic';
  }
  function background(key){return 'url("assets/studio/'+theme(key)+'.webp")'}
  function mount(cards, launch) {
    const root = document.getElementById('cinema');
    const rail = document.getElementById('cinemaRail');
    const rows = arrange(cards);
    const starts = rows.map(r=>r.length>5?1:0);
    const layers = root.querySelectorAll('.cinema-scene');
    const compact = matchMedia('(max-aspect-ratio: 4/5)');
    const lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let top = 0, row = 0, col = 0, current, layer=0, timer, lastArt;
    const columns = ()=>compact.matches ? 2 : 5;
    const visibleRows = ()=>compact.matches ? 3 : 2;
    const wrap = (r,c)=>mod(c-starts[r]+1,rows[r].length)-1;
    const at = (r,c)=>rows[r][mod(starts[r]+c,rows[r].length)];
    function restore() {
      let key = 'tape';
      try{key=sessionStorage.getItem('tvquiz.cinema.focus')||key}catch{}
      if(location.hash==='#hits')key=cards.find(c=>c.key.startsWith('ru-hits-'))?.key||key;
      const target = rows.findIndex(r=>r.some(c=>c.key===key));
      if(target<0)return;
      row = target;
      const x = rows[row].findIndex(c=>c.key===key);
      if(wrap(row,x)<0||wrap(row,x)>=columns())starts[row]=x;
      col=wrap(row,x);
      top=Math.max(0,Math.min(row,rows.length-visibleRows()));
    }
    function showArt(card) {
      clearTimeout(timer);
      if(lastArt===card.key)return;
      const swap=()=>{
        layer=1-layer;
        layers[layer].style.backgroundImage=background(card.key);
        layers[layer].classList.add('show');
        layers[1-layer].classList.remove('show');
        lastArt=card.key;
      };
      if(!lastArt || lowMotion.matches || document.documentElement.classList.contains('static-light'))swap();
      else timer=setTimeout(swap,160);
    }
    function activate(card) {
      if(current!==card){
        if(current){
          current.button.classList.remove('selected');
          current.button.removeAttribute('aria-current');
          current.button.tabIndex=-1;
        }
        current=card;
        card.button.classList.add('selected');
        card.button.tabIndex=0;
        card.button.setAttribute('aria-current','true');
        document.getElementById('cinemaTitle').textContent=card.title;
        document.getElementById('cinemaDescription').textContent=taglines[card.key]||card.desc.replace(/ · небольшой набор$/,'');
        showArt(card);
      }
      if(document.body.classList.contains('catalog-mode')&&document.activeElement!==card.button){
        card.button.focus({preventScroll:true});
      }
    }
    function render() {
      const w=columns(), h=visibleRows();
      rail.style.transform='translate3d(0,'+(-top*100)+'%,0)';
      rows.forEach((line,r)=>line.forEach((c,x)=>{
        const offset=wrap(r,x);
        const shown=offset>=0&&offset<w&&r>=top&&r<top+h;
        const b=c.button;
        if(Math.abs(offset-Number(b.dataset.slot))>1){
          // Recycle a card across the off-screen edge without sweeping across the TV.
          b.style.transition='none';
          requestAnimationFrame(()=>{b.style.transition=''});
        }
        b.dataset.slot=offset;
        b.style.transform='translate3d('+(offset*100)+'%,0,0)';
        b.classList.toggle('cinema-side',offset<0||offset>=w);
        b.classList.toggle('cinema-preview',r>=top+h);
        b.setAttribute('aria-hidden',String(!shown));
      }));
      activate(at(row,col));
    }
    function move(key){
      const w=columns(),h=visibleRows();
      if(key==='ArrowRight'||key==='ArrowLeft'){
        const step=key==='ArrowRight'?1:-1;
        if(col+step>=0&&col+step<Math.min(w,rows[row].length))col+=step;
        else starts[row]=mod(starts[row]+step,rows[row].length);
      }else if(key==='ArrowUp'||key==='ArrowDown'){
        row=Math.max(0,Math.min(rows.length-1,row+(key==='ArrowUp'?-1:1)));
        top=Math.max(row-h+1,Math.min(top,row));
        col=Math.min(col,rows[row].length-1);
      }
      render();
    }
    function choose(r,x,start){
      const slot=wrap(r,x);
      const side=slot<0||slot>=columns();
      if(side)starts[r]=mod(x-(slot<0?0:columns()-1),rows[r].length);
      row=r;
      col=Math.min(columns()-1,Math.max(0,wrap(r,x)));
      top=Math.max(row-visibleRows()+1,Math.min(top,row));
      render();
      if(start){
        try{sessionStorage.setItem('tvquiz.cinema.focus',current.key)}catch{}
        launch(current);
      }
    }
    const fragment=document.createDocumentFragment();
    rows.forEach((items,r)=>{
      const line=node('div','cinema-row');
      items.forEach((c,x)=>{
        const b=node('button','cinema-card');
        b.type='button';b.tabIndex=-1;
        b.dataset.key=c.key;b.dataset.cardId=c.id;b.dataset.levelKey=c.level;
        if(c.episode)b.dataset.episode=c.key;
        else b.dataset.qi=c.qi;
        b.setAttribute('aria-label',[c.title,c.label,c.completed?'пройден':''].filter(Boolean).join(', '));
        const face=node('span','cinema-face');
        const label=node('span','cinema-level',c.label+(c.completed?'  ✓':''));
        face.append(artwork(c),label,node('strong','cinema-name',c.title));
        b.append(face);
        b.addEventListener('click',()=>choose(r,x,b.getAttribute('aria-hidden')!=='true'));
        b.addEventListener('mousedown',e=>e.preventDefault());
        b.addEventListener('focus',()=>{if(current&&current!==c)choose(r,x,false)});
        c.button=b;
        line.append(b);
      });
      fragment.append(line);
    });
    rail.replaceChildren(fragment);
    restore();render();
    let touch;
    root.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
    root.addEventListener('touchend',e=>{
      if(!touch)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      if(Math.max(Math.abs(dx),Math.abs(dy))>30){
        e.preventDefault();
        move(Math.abs(dx)>Math.abs(dy)?dx>0?'ArrowLeft':'ArrowRight':dy>0?'ArrowUp':'ArrowDown');
      }
      touch=null;
    },{passive:false});
    root.addEventListener('wheel',e=>{
      if(!e.deltaY&&!e.deltaX)return;
      e.preventDefault();
      if(root.wheelLocked)return;
      root.wheelLocked=true;setTimeout(()=>{root.wheelLocked=false},210);
      move(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY>0?'ArrowDown':'ArrowUp':e.deltaX>0?'ArrowRight':'ArrowLeft');
    },{passive:false});
    function reflow(){
      const x=rows[row].indexOf(current);
      col=Math.min(col,columns()-1);starts[row]=mod(x-col,rows[row].length);
      top=Math.min(top,Math.max(0,rows.length-visibleRows()));
      render();
    }
    if(compact.addEventListener)compact.addEventListener('change',reflow);
    else compact.addListener(reflow);
    return {move,focus:()=>activate(current),current:()=>current.button};
  }
  window.QuizCinema={mount,background,theme};
})();
