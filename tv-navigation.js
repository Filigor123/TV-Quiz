/* Five-way navigation for the host page, including LG webOS key codes. */
(() => {
  'use strict';
  const controls = 'button, select, input, textarea, a[href]:not([tabindex="-1"]), [tabindex="0"]';
  const aliases = {Left:'ArrowLeft', Right:'ArrowRight', Up:'ArrowUp', Down:'ArrowDown', OK:'Enter', Select:'Enter', Accept:'Enter', NumpadEnter:'Enter', BrowserBack:'Back', GoBack:'Back', Escape:'Back', Esc:'Back'};
  const codes = {37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',13:'Enter',23:'Enter',461:'Back',10009:'Back',27:'Back',8:'Back'};
  const navigationKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Back']);
  const editable = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable]:not([contenteditable="false"])';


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
  function refresh() {
    const root = scope();
    if (!root) return;
    if (root.id === 'catalogHome') { window.cinemaCatalog?.focus(); return; }
    const active = document.activeElement;
    if (root.contains(active) && visible(active) && (active.matches(controls)||active.closest(editable))) return;
    focus(items()[0]);
  }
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
    if (scope().id === 'catalogHome') {
      if (key === 'Enter') window.cinemaCatalog?.current().click();
      else window.cinemaCatalog?.move(key);
      return;
    }
    refresh();
    const current = document.activeElement, list = items();
    if (!list.includes(current)) return;
    if (key === 'Enter') {
      if (current.tagName === 'SELECT') focus(list[list.indexOf(current) + 1]);
      else if (current.getAttribute('aria-disabled') !== 'true') current.click();
      return;
    }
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
