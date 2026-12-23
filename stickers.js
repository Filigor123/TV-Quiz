window.Stickers = (() => {
  'use strict';
  const names = ['Барсик','Зубастик','Гусь','Аксолотль','Царь','Соня','Панк','Гена','Фокси','Хинкали',
    'Пантера','Хомяк','Гость','Капибара','Осьминог','Косой','Авокач','Мышь','Бип','Коржик'];
  const keys = names.map((_,i)=>'sticker-'+i);
  function avatar(key){
    const i=keys.indexOf(key);
    if(i<0){
      const fallback=document.createElement('span');
      fallback.className='legacy-player';
      fallback.textContent=String(key||'').slice(0,6);
      return fallback.outerHTML;
    }
    return '<span class="sticker" aria-hidden="true" style="background-position:'+
      (i%5*25)+'% '+(Math.floor(i/5)*100/3)+'%"></span>';
  }
  function picker(root){
    root.innerHTML=keys.map((key,i)=>'<button type="button" class="avatar'+(i?'':' selected')+
      '" aria-label="'+names[i]+'" aria-pressed="'+(i===0)+'" data-avatar="'+key+'">'+avatar(key)+'</button>').join('');
  }
  return {keys,names,avatar,picker};
})();
