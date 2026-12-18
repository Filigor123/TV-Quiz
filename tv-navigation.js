/* Five-way navigation for the host page, including LG webOS key codes. */
(() => {
  'use strict';
  const controls = 'button, select, input, textarea, a[href], [tabindex="0"]';
  const aliases = {Left:'ArrowLeft', Right:'ArrowRight', Up:'ArrowUp', Down:'ArrowDown', OK:'Enter', Select:'Enter', Accept:'Enter', NumpadEnter:'Enter', BrowserBack:'Back', GoBack:'Back', Escape:'Back', Esc:'Back'};
  const codes = {37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',13:'Enter',23:'Enter',461:'Back',10009:'Back',27:'Back',8:'Back'};
  const navigationKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Back']);
  const editable = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable]:not([contenteditable="false"])';
  let lastCard = null;

  function visible(el) {
    return !!el && !el.disabled && el.getAttribute('aria-disabled') !== 'true' &&
      !el.closest('[hidden], [inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  }
  function scope() {
    if (visible(document.getElementById('setup'))) return document.querySelector('.catalog-step.active');
    return ['lobby','game','results'].map(id => document.getElementById(id)).find(visible);
  }
  function items() { const root = scope(); return root ? Array.from(root.querySelectorAll(controls)).filter(visible) : []; }
  function focus(el) {
    if (!visible(el)) return;
    try { el.focus({preventScroll:true}); } catch (_) { el.focus(); }
    if (document.activeElement !== el) return;
    try { el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'}); } catch (_) { el.scrollIntoView(false); }
  }
  function firstCard(root) {
    const poster=document.getElementById('playEpisode');if(root.id==='catalogHome'&&visible(poster))return poster;
    return Array.from(root.querySelectorAll('.catalog-card')).find(visible);
  }
  function refresh() {
    const root = scope();
    const active = document.activeElement;
    if (!root || (root.contains(active) && (visible(active) || active.matches('.shelf-scroll')) && (active.matches(controls)||active.closest(editable)))) return;
    focus(root.id === 'catalogHome' ? (visible(lastCard) ? lastCard : firstCard(root)) : items()[0]);
  }
  function moveCatalog(root, current, key) {
    if(!document.body.classList.contains('episode-list-open')){
      if(current.id==='playEpisode'&&(key==='ArrowLeft'||key==='ArrowRight')){window.QuizEpisodeSelection?.move(key==='ArrowRight'?1:-1);return;}
      if(current.id==='oldCatalog'&&key==='ArrowDown'){window.QuizEpisodeSelection?.focusSelected();return;}
      if(current.matches('.episode-tab')){
        if(key==='ArrowLeft'||key==='ArrowRight')window.QuizEpisodeSelection?.move(key==='ArrowRight'?1:-1,true);
        else if(key==='ArrowUp')focus(document.getElementById('playEpisode'));
        return;
      }
    }
    if (current.matches('.shelf-scroll')) {
      const row = current.closest('.shelf');
      const track = row.querySelector('.shelf-track');
      const left = track.getBoundingClientRect().left;
      const cards = Array.from(track.querySelectorAll('.catalog-card')).filter(visible);
      const nearest = cards.reduce((best,card) =>
        !best || Math.abs(card.getBoundingClientRect().left-left)<Math.abs(best.getBoundingClientRect().left-left) ? card : best, null);
      focus(nearest || firstCard(root));
      return;
    }
    if(current.id==='staticLightToggle'&&key==='ArrowUp'){focus(document.getElementById('returnEpisodes'));return;} if(current.id==='returnEpisodes'&&key==='ArrowDown'){focus(document.getElementById('staticLightToggle'));return;} if (current.id==='playEpisode'&&key==='ArrowDown'){focus(document.getElementById('oldCatalog'));return;} if(current.id==='oldCatalog'&&key==='ArrowUp'){focus(document.getElementById('playEpisode'));return;} if (!current.matches('.catalog-card')) {
      if (key === 'ArrowDown' || key === 'ArrowRight') focus(visible(lastCard) ? lastCard : firstCard(root));
      return;
    }
    const row = current.closest('.shelf');
    const cards = Array.from(row.querySelectorAll('.catalog-card')).filter(visible);
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      focus(cards[cards.indexOf(current) + (key === 'ArrowRight' ? 1 : -1)]);
      return;
    }
    const rows = Array.from(root.querySelectorAll('.shelf')).filter(firstCard);
    const nextRow = rows[rows.indexOf(row) + (key === 'ArrowDown' ? 1 : -1)];
    if (!nextRow) {
      if (key === 'ArrowUp') focus(document.getElementById('staticLightToggle'));
      return;
    }
    const centerOf = card => { const {left,width}=card.getBoundingClientRect();return left+width/2; };
    const center = centerOf(current);
    const {left,right} = nextRow.querySelector('.shelf-track').getBoundingClientRect();
    const destinations = Array.from(nextRow.querySelectorAll('.catalog-card')).filter(visible);
    const inView = destinations.filter(card => { const x=centerOf(card);return x>=left&&x<=right; });
    const nearest = (inView.length ? inView : destinations).reduce((best,card) =>
      !best || Math.abs(centerOf(card)-center)<Math.abs(centerOf(best)-center) ? card : best, null);
    focus(nearest);
  }
  document.addEventListener('focusin',event=>{
    if(event.target.matches?.('.catalog-card')&&visible(event.target))lastCard=event.target;
  });
  function pointerMode(){delete document.documentElement.dataset.tvInput;}
  document.addEventListener('mousemove',pointerMode,{passive:true});
  document.addEventListener('touchstart',pointerMode,{passive:true});
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (document.activeElement?.closest(editable) || event.target?.closest?.(editable)) return;
    const named = aliases[event.key] || event.key;
    const coded = aliases[event.code] || event.code;
    const key = navigationKeys.has(named) ? named
      : navigationKeys.has(coded) ? coded : codes[event.keyCode || event.which] || (named==='Return'?'Back':null);
    if (!key || !scope()) return;
    document.documentElement.dataset.tvInput='dpad';
    event.preventDefault();
    if ((key === 'Enter' || key === 'Back') && event.repeat) return;
    if (key === 'Back') { document.dispatchEvent(new CustomEvent('tv-back')); return; }
    refresh();
    const current = document.activeElement, list = items();
    if (!list.includes(current) && !current.matches('.shelf-scroll')) return;
    if (key === 'Enter') {
      if (current.tagName === 'SELECT') focus(list[list.indexOf(current) + 1]);
      else if (current.getAttribute('aria-disabled') !== 'true') current.click();
      return;
    }
    const root=scope();
    if (root.id === 'catalogHome') { moveCatalog(root,current,key); return; }
    if (current.tagName === 'SELECT' && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      const step = key === 'ArrowRight' ? 1 : -1;
      let index = current.selectedIndex + step;
      while (current.options[index] && current.options[index].disabled) index += step;
      if (current.options[index]) { current.selectedIndex = index; current.dispatchEvent(new Event('change',{bubbles:true})); }
      return;
    }
    const step = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1;
    focus(list[list.indexOf(current) + step]);
  },true);
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  // Repair focus after asynchronous readiness, screen changes and disappearing controls.
  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; refresh(); });
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','style','class']});
  window.TVNavigation = {focus,refresh};
  refresh();
})();
