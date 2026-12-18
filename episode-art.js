(() => {
  'use strict';
  const c = { cream:'#fff3d6', gold:'#ffda45', copper:'#d96139', green:'#06282c', teal:'#357e80', paper:'#dec7a0' };
  const rect=(x,y,w,h,fill=c.green,rx=12,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
  const circle=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const path=(d,fill='none',stroke='none',width=4,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const text=(x,y,value,size=28,fill=c.cream,anchor='middle')=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}" font-weight="700">${value}</text>`;
  const label=(x,y,value,size=26)=>text(x,y,value,size,c.green);
  const outline=(x,y,r)=>circle(x,y,r,'none',`stroke="${c.gold}" stroke-width="6" class="episode-mark"`);
  const note=(x,y,lines,w=340)=>rect(x,y,w,104,c.paper,4)+lines.map((l,i)=>label(x+w/2,y+36+i*35,l,23)).join('');
  const boot=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0 6 Q7 0 42 0 L50 50 Q67 67 110 67 Q132 69 135 94 L135 105 L0 105 Z','#6c402d','#231b16',4)}${path('M0 100 H135 V114 H0Z','#1b2020')}${path('M15 16 L42 17 M17 28 L45 29 M20 40 L48 41','none','#cbac79',4)}</g>`;
  const glove=(x,y,fill='#eee6cf')=>`<g transform="translate(${x} ${y})">${path('M10 100 L4 54 Q2 43 12 41 L27 66 L24 14 Q25 2 34 8 L42 55 L43 5 Q50 -4 57 7 L58 55 L65 11 Q74 1 80 13 L76 63 L89 29 Q98 22 102 35 L91 84 Q84 103 72 112 L72 135 H30 L30 113 Z',fill,'#a69b83',3)}</g>`;
  const keys=(x,y)=>`<g transform="translate(${x} ${y})">${circle(0,0,20,'none','stroke="#dbb774" stroke-width="7"')}${path('M15 13 L75 62 H92 V78 H78 V90 L64 90 L9 23Z','#be9c60')}${path('M-16 17 L-40 83 L-25 91 L-20 79 L-8 84 L7 25Z','#d4c8ad')}</g>`;
  const lamp=(x,y,on=true)=>`<g transform="translate(${x} ${y})">${on?path('M-65 55 L-145 250 H145 L65 55Z','url(#beam)'):''}${path('M0 10 V170 L-65 188 H65 L0 170','none','#bb955c',11)}${path('M-68 0 H68 L98 62 H-98Z',on?'#e7b66a':'#56656a','#c7a264',4)}${rect(-80,185,160,20,'#55432a',8)}</g>`;
  const recorder=(n,active=0)=>rect(100,105,600,330,'#253639',26,'stroke="#927a58" stroke-width="5"')+rect(140,145,520,120,'#101d20',9)+Array.from({length:25},(_,i)=>rect(160+i*19,205-(i%5)*8,10,20+(i%5)*16,i<active?c.gold:'#53686a',2)).join('')+circle(180,340,26,c.copper)+text(400,341,`ЗАПИСЬ ${String(n).padStart(2,'0')}`,30)+text(400,382,'●  АУДИО',22,'#bbad8b');
  const base=(content,defs='')=>`<svg viewBox="0 0 800 520" role="img" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="desk"><stop stop-color="#755142"/><stop offset="1" stop-color="#092a2d"/></radialGradient><linearGradient id="beam" x2="0" y2="1"><stop stop-color="#ffdf93" stop-opacity=".6"/><stop offset="1" stop-color="#ffdf93" stop-opacity="0"/></linearGradient><linearGradient id="glass" x2="1" y2="0"><stop stop-color="#bbf3e8" stop-opacity=".15"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#97e4e6" stop-opacity=".35"/></linearGradient>${defs}</defs>${rect(0,0,800,520,'url(#desk)',0)}${path('M0 470 Q400 430 800 470 V520 H0Z','#112b2a')}${content}</svg>`;
  const tag=(value)=>rect(200,380,400,86,c.paper,8)+label(400,432,value,30);
  function draw(q,state) {
    const r=state==='reveal', b=state==='before';
    let art='';
    switch(q.n) {
      case 1:
        if(state==='intro')return photo('cover');
        return `<div class="episode-photo" style="background-image:url('${QuizEpisode.root}art/cassette.webp')">${r?`<div class="episode-overlay">${base(rect(155,140,490,250,'#2c3936',18)+circle(285,250,70,'#a6a18b')+circle(515,250,70,'#a6a18b')+circle(285,250,34,c.green)+circle(515,250,34,c.green)+path('M266 253 L285 221 L304 253 L285 285 Z',c.gold)+path('M285 251 L424 92 L443 111 L304 270Z','#efb64f','#4e311b',3)+outline(285,250,76)+text(400,430,'Грани цепляют зубцы катушки',26))}</div>`:''}</div>`;
      case 4:
        art=rect(95,105,610,290,'#182729',42,'stroke="#918067" stroke-width="5"')+circle(247,245,102,'#0c191c','stroke="#647575" stroke-width="5"')+circle(555,245,102,'#0c191c','stroke="#647575" stroke-width="5"')+Array.from({length:9},(_,i)=>`<path d="M247 152 V173" stroke="#e9d8b8" stroke-width="5" transform="rotate(${i*30-120} 247 245)"/><path d="M555 152 V173" stroke="#e9d8b8" stroke-width="5" transform="rotate(${i*30-120} 555 245)"/>`).join('')+path('M247 245 L204 182 M555 245 L590 169','none',c.copper,5)+text(247,305,'км/ч',22)+text(555,305,'об/мин',22)+rect(369,205,44,65,'#edebd6',3)+rect(377,213,28,25,'#253639',2)+path('M413 220 Q438 220 438 250 V258 Q438 272 425 267 L425 240','none','#edebd6',7)+path('M362 236 L342 224 V248Z','#edebd6')+(r?outline(352,236,29)+rect(330,402,140,86,'#527a76',18)+rect(350,414,100,26,'#193d3e',4)+rect(350,455,100,22,'#193d3e',4)+rect(325,445,16,20,c.gold,3)+text(400,505,'Лючок слева',25):'');break;
      case 13:
        art=rect(62,65,676,388,'#201f17',20,'stroke="#b59b68" stroke-width="5"')+text(400,112,'ТАБЛО ПРИБЫТИЯ',22,'#a89b77')+['Отправление','В пути','Прибытие'].map((l,i)=>rect(91,140+i*93,618,72,'#151c1c',4)+text(115,185+i*93,l,24,'#c6b99b','start')+text(678,191+i*93,['23:48','37 мин',r?'00:25':'— : —'][i],43,r&&i===2?c.gold:'#e8c67f','end')).join('')+(r?text(400,482,'12 мин до полуночи  +  25 мин после',26,c.gold):'');break;
      case 20:
        if(state==='waiting')return base(text(400,260,'ПРИГОТОВЬТЕСЬ',36,c.gold));
        art=rect(50,45,700,430,'#76513e',15)+lamp(140,83,false)+rect(540,115,74,108,'url(#glass)',10,'stroke="#e5e3d2" stroke-width="4"')+keys(590,330)+path('M115 375 Q235 270 344 375 Q237 340 115 375Z','#874252','#3a2a27',4)+path('M229 375 V452 Q229 470 249 452','none','#c9aa76',6)+circle(430,365,45,'#b74330')+path('M430 324 L439 302','none','#3d5a31',7)+(b||r?glove(340,115):'')+(r?outline(393,183,77)+note(235,390,['Записать шорох куртки.','В кадре дождь, в студии сухо.'],330):'');if(state==='transition')art='';break;
      case 24: {
        const heights=[.9,.6,.8,.3];
        art=heights.map((height,i)=>{const x=37+i*184,y=177,h=201;return rect(x-9,90,175,350,'#102b2d',10)+text(x+78,133,String(i+1),32)+rect(x+29,y,105,h,'url(#glass)',12,'stroke="#e8d8ae" stroke-width="4"')+rect(x+33,y+h-height*h+3,97,height*h-7,'#b46e25',6)+path(`M${x+29} ${y+12} H${x+134}`,'none','#f8e6c6',3)+rect(x+18,y+h,128,14,'#5d4940',6)+(r&&(i===1||i===2)?text(x+81,418,Math.round(height*100)+'%',29,c.gold):'');}).join('');
        if(r)art+=path('M274 257 H501','none',c.gold,4,'stroke-dasharray="11 8"')+path('M501 257 V217 M489 230 L501 217 L513 230','none',c.gold,5)+outline(484,110,30);break;
      }
      case 30:
        if(r)return photo('suitcase-table','ШУМОВИК · звуки для кино');
        if(state==='finale-1')return photo('finale-gravel','Шаги в кадре · ботинок по гравию');
        if(state==='finale-2')return photo('finale-cloth','Дождь в кадре · ткань в студии');
        if(state==='finale-3')return photo('finale-horse','Стук копыт · кокосовые скорлупки');
        if(state==='finale-4')return photo('suitcase-table','Шумовик');
        return photo('suitcase-table','','<div class="episode-clue episode-clue-left">Шаги по дереву — 3 дубля.<br>По гравию — 2.</div><div class="episode-clue episode-clue-right">Записать шорох куртки.<br>В кадре дождь, в студии сухо.</div>');
      default: return drawRemaining(q,state);
    }
    return base(art);
  }

  const photo=(name,caption='',overlay='')=>`<div class="episode-photo episode-full-photo" style="background-image:url('${QuizEpisode.root}art/${name}.webp')">${overlay?'<div class="episode-art-layer">'+overlay+'</div>':''}${caption?'<div class="episode-photo-caption">'+caption+'</div>':''}</div>`;
  const foreground=(content)=>`<svg viewBox="0 0 800 520" class="episode-evidence-overlay" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  function drawRemaining(q,state) {
    const r=state==='reveal', b=state==='before';
    const panel=(x,y,w,h)=>rect(x,y,w,h,'#233c3c',15,'stroke="#9b896d" stroke-width="3"');
    const paper=(x,y,w,h)=>rect(x,y,w,h,c.paper,3,'stroke="#9c815e" stroke-width="3"');
    const diamond=(x,y)=>path('M'+x+' '+(y-45)+' l45 27 -12 54 -33 24 -34 -24 -11 -54Z','#72b5b5',c.cream,3)+path('M'+(x-45)+' '+(y-18)+' H'+(x+45)+' M'+x+' '+(y-45)+' L'+(x-14)+' '+(y-18)+' L'+x+' '+(y+60)+' L'+(x+14)+' '+(y-18)+'Z','none','#e2f5e6',2);
    const bell=(x,y)=>circle(x,y,45,'#9b7955','stroke="#e5c998" stroke-width="6"')+circle(x-9,y-9,23,'#c7a779')+path('M'+(x+42)+' '+y+' h55 v15 h-55Z','#654a36');
    const clock=(x,y)=>circle(x,y,54,'#eee0bc','stroke="#914d36" stroke-width="8"')+path('M'+x+' '+(y-32)+' V'+y+' L'+(x+21)+' '+(y+14),'none','#303c38',5);
    const cup=(x,y)=>rect(x,y,65,95,'#b85c40',11)+circle(x+69,y+35,28,'none','stroke="#b85c40" stroke-width="12"');
    const coconut=(x,y)=>circle(x,y,59,'#795236','stroke="#bea47d" stroke-width="6"')+circle(x,y,42,'#e1cfa6','stroke="#503b2b" stroke-width="5"');
    const foot=(x,y)=>path('M'+x+' '+y+' q-30 -30 -18 -58 q30 -30 59 0 q10 22 -17 47 l-8 26Z','#d4b981');
    let art='';
    switch(q.n) {
      case 2: if(r)return photo('typewriter','Пишущая машинка · каретка и вал');art=recorder(2,18)+(r?rect(215,160,370,230,'#8e9b90',15)+rect(260,104,280,130,'#e2d4b5',3)+rect(238,211,324,20,'#3b4542',4)+Array.from({length:28},(_,i)=>circle(247+(i%7)*50,258+Math.floor(i/7)*30,9,'#292d29')).join('')+text(400,426,'Каретка в конце строки',26):'');break;
      case 3: return '<div class="episode-photo" style="background-image:url('+QuizEpisode.root+'art/cruise.webp)">'+(r?'<div class="episode-overlay">'+base(paper(164,125,472,285)+diamond(400,223)+label(400,349,'Бриллиантовая рука',34))+'</div>':'')+'</div>';
      case 5: return photo('ferry','',r?foreground(paper(180,141,440,203)+path('M400 145 Q355 210 415 245 Q458 285 399 344','none','#39838b',34)+path('M260 247 H530','none','#a64934',5,'stroke-dasharray="12 8"')+label(280,212,'Европа',26)+label(522,212,'Азия',26)): '');
      case 6: return photo('stadium','',r?foreground(rect(74,330,652,143,'#092a2de6',16)+foot(125,408)+text(300,411,'ХЛОП',30,c.gold)+text(478,411,'ХЛОП',30,c.gold)+foot(630,408)): '');
      case 7: art=paper(70,80,660,350)+text(400,260,'ВДНХ',145,'#715c37')+(r?['Выставка','достижений','народного','хозяйства'].map((l,i)=>text(135+i*177,351,l,24,i===2?'#9b4029':c.green)).join(''):'');break;
      case 8: art=paper(45,90,340,295)+paper(415,90,340,295)+path('M110 320 V170 H320 V320 M140 320 V215 H290 V320','none','#634e34',15)+text(215,200,'М',66,'#963e2f')+path('M460 295 H705 M580 155 V330','none','#75634c',45)+rect(565,155,40,107,'#343c37',8)+circle(585,175,10,'#b44c41')+circle(585,207,10,'#d7b257')+circle(585,239,10,'#64845b')+(r?label(215,365,'1935',36)+label(585,365,'1930',36)+text(400,462,'Разница — 5 лет',28,c.gold):'');break;
      case 9: art=[['Орлова',90],['Соколов',280]].map(([n,y])=>paper(85,y,630,145)+label(400,y+36,'РЕЙС ТВ 217  ·  18 МАЯ  ·  КАЗАНЬ',24)+label(275,y+95,n,30)+label(548,y+95,'МЕСТО 12А',30)+(r?outline(605,y+86,45):'')).join('')+(r?text(400,482,'Одно кресло на двоих',31,c.gold):'');break;
      case 10: art=b||r?rect(40,100,720,330,'#775443',18)+keys(100,300)+cup(215,235)+boot(342,240,.85)+clock(530,275)+path('M625 240 H700 V265 H625Z M630 265 V304 M640 265 V304 M650 265 V304 M660 265 V304 M670 265 V304 M680 265 V304 M690 265 V304','none','#d5aa68',6)+(r?note(232,380,['Шаги по дереву — 3 дубля.','По гравию — 2.'],360):''):paper(70,95,660,342)+label(400,270,'КАДР ЗАКРЫТ',46);break;
      case 11: return photo('field','',r?foreground(foot(165,450)+foot(290,386)+foot(402,329)+foot(492,275)): '');
      case 12: if(!r)return photo('truck','','<span class="episode-truck-letter">ЗИЛ</span>');return photo('truck','Завод имени Лихачёва');
      case 14: art=note(70,122,['Он открывает дверь.'],330)+note(400,270,['Он бьёт из-под земли.'],330)+(r?keys(210,330)+path('M470 230 Q530 120 590 230 M500 230 Q530 160 560 230','none','#74c1c3',9)+text(400,254,'КЛЮЧ',36,c.gold):'');break;
      case 15: return photo('street-stage','',r?foreground(rect(190,162,420,189,'#2b261f',20,'stroke="#bca77e" stroke-width="5"')+rect(225,200,350,95,'#b4b1a2',7)+Array.from({length:10},(_,i)=>rect(242+i*33,225,20,37,'#263733',3)).join('')+text(400,337,'Вдох  ↔  Выдох',27,c.gold)): '');
      case 16: if(!r)return photo('bronze-rider','1975');return photo('bronze-rider','1975 · Ленинград → с 1991 · Санкт-Петербург');
      case 17: art=panel(165,45,470,425)+note(200,88,['31 декабря'],300)+path('M330 260 L470 215 L417 265 L470 315 L391 288 L330 310 L348 275Z','#bbd1bc')+rect(250,335,88,110,'#81543a',4)+rect(461,335,88,110,'#81543a',4)+circle(320,390,5,c.gold)+circle(530,390,5,c.gold)+(r?text(400,482,'Москва  →  Ленинград',30,c.gold):'');break;
      case 18: art=r?path('M180 110 H390 L375 155 L397 195 L370 238 L391 270 L366 330 L385 410 H180Z','#f1e2c6')+path('M425 110 H625 V410 H429 L410 330 L435 270 L414 238 L441 195 L419 155Z','#f1e2c6'):paper(220,80,360,360);break;
      case 19: art=paper(90,60,620,390)+Array.from({length:6},(_,i)=>path('M'+(120+i*105)+' 75 V430','none','#9c9472',2)).join('')+Array.from({length:4},(_,i)=>path('M105 '+(95+i*105)+' H690','none','#9c9472',2)).join('')+path('M300 360 V140 M282 163 L300 140 L318 163','none','#416b66',9)+label(300,126,'С',28)+label(400,424,'Ю',28)+label(600,265,'В',28)+label(193,265,'З',28)+(r?path('M300 360 V140 H550 V360 M530 338 L550 360 L570 338','none','#b24b33',8):text(520,175,'↱  ↱',52,c.green));break;
      case 21: art=panel(65,110,670,300)+[1,2,3].map((n,i)=>panel(90+i*215,160,190,170)+text(185+i*215,225,String(n),47,state==='sound-'+n?c.gold:c.cream)+(r?text(185+i*215,280,['Звонок','Клавиатура','Затвор'][i],23):'')).join('')+(r?outline(400,212,87):'');break;
      case 22: return photo('retro-objects',r?'1975 → 2016 · беспроводной наушник':'',r?'<span class="episode-earbud-mark"></span>':'');
      case 23: art=paper(110,55,580,410)+'<image href="'+QuizEpisode.root+'art/italy-outline.svg" x="0" y="0" width="800" height="520"/>'+(r?path('M269 330 L313 312','none','#624b38',2)+label(215,350,'Сардиния',23)+path('M434 420 L435 395','none','#624b38',2)+label(434,445,'Сицилия',23)+boot(535,325,.7):'');break;
      case 25: art=lamp(400,130,state==='lit'||r)+(r?text(400,460,q.correctValue+' с',50,c.gold):'');break;
      case 26: art=rect(0,0,800,520,'#101c30',0)+Array.from({length:40},(_,i)=>circle((i*137)%800,(i*83)%520,1+i%3,'#9fbaad')).join('')+path('M110 280 L260 203 295 235 260 290 110 325Z','#8daba4')+path('M455 230 L620 190 715 260 620 310 455 290Z','#c2b198')+(r?path('M330 260 H470','none','#bd4a3a',5,'stroke-dasharray="6 15"')+text(400,420,'Звук добавлен в студии',30,c.gold):'');break;
      case 27: {const ringCount=state.startsWith('ring-')?Number(state.slice(5)):r?3:0;art=path('M120 405 Q100 200 300 210 H700','none','#b6a48b',24)+bell(410,236)+(ringCount?[70,100,130].slice(0,ringCount).map(rad=>circle(410,236,rad,'none','stroke="#ffda45" stroke-width="4"')).join('')+text(400,460,r?'3 звонка':String(ringCount),36,c.gold):'');break;}
      case 28: if(r)return photo('square','Короткое видеосообщение');art=panel(180,48,440,422)+note(215,135,['Скинь кружок,','где ты стоишь.'],365);break;
      case 29: if(state==='reveal-horse')return photo('finale-horse','Слева — настоящий галоп · справа — скорлупки');return photo('coconut',r?'Звук копыт · кокосовые скорлупки':'');
      default: throw Error('Нет сцены '+q.n);
    }
    return base(art);
  }
  window.EpisodeArt={draw};
})();
