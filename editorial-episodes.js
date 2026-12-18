(() => {
  'use strict';
  const root='content/editorial/';
  const themes = {
    garage: { label:'Гараж', art:root+'art/garage.webp', accent:'#e5b55c', color:'#162f30' },
    tape: { label:'Кинозал', art:root+'art/tape.webp', accent:'#e7ba77', color:'#203244' },
    orbit: { label:'Космос', art:root+'art/orbit.webp', accent:'#a9ddf2', color:'#0b2338' }
  };
  let seasonPromise;
  async function loadSeason() {
    if (!seasonPromise) {
      seasonPromise = fetch(root+'season-01.json').then(response=>{
        if(!response.ok)throw Error('Не удалось загрузить редакционный пакет');
        return response.json();
      }).then(data=>{
        const ids=new Set();
        if(!Array.isArray(data.episodes)||data.episodes.length!==3)throw Error('Неполный редакционный пакет');
        for(const episode of data.episodes){
          if(!themes[episode.id]||ids.has(episode.id)||episode.rounds.length!==3||episode.rounds.some(r=>r.questions.length!==10))throw Error('Неверная структура выпуска');
          ids.add(episode.id);
          const questionIds=new Set();
          for(const q of episode.rounds.flatMap(r=>r.questions)){
            if(questionIds.has(q.id)||typeof q.text!=='string'||typeof q.explanation!=='string')throw Error('Неверное задание '+q.id);
            questionIds.add(q.id);
            if(q.type==='choice'||q.type==='true-false'){
              if(!Array.isArray(q.answers)||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.answers.length)throw Error('Неверный ключ '+q.id);
            }else if(q.type==='number'){
              if(typeof q.correctValue!=='string'||!q.correctValue.trim())throw Error('Отсутствует число '+q.id);
            }else if(q.type==='free-text'){
              if(typeof q.correctAnswer!=='string')throw Error('Отсутствует ответ '+q.id);
            }else throw Error('Неизвестный тип '+q.type);
            if(q.clicksMs&&(!q.clicksMs.length||q.clicksMs[0]!==0||q.clicksMs.some((t,i)=>!Number.isInteger(t)||t<0||(i>0&&t<=q.clicksMs[i-1]))))throw Error('Неверная звуковая партитура '+q.id);
          }
        }
        return data;
      }).catch(error=>{seasonPromise=null;throw error});
    }
    return seasonPromise;
  }
  function descriptor(episode) {
    return {id:episode.id,title:episode.title,series:themes[episode.id].label,intro:episode.intro,outro:episode.outro,art:themes[episode.id].art,accent:themes[episode.id].accent,color:themes[episode.id].color};
  }
  function adapt(episode) {
    const theme=themes[episode.id];
    return {...episode,editorial:true,theme,rounds:episode.rounds.map((round,roundIndex)=>({
      ...round,roundIndex,title:round.name,allowWager:roundIndex===1,
      rules:'Выберите вариант либо введите точный ответ на телефоне. В заданиях со звуком дождитесь окончания сигнала.',
      questions:round.questions.map((q,i)=>({
        ...q,n:roundIndex*10+i+1,sourceType:q.type,editorial:true,theme,
        type:q.type==='number'?'free-text':q.type,
        ...(q.type==='number'?{correctAnswer:q.correctValue,numericInput:true}:{}),
        seconds:q.type==='number'||q.type==='free-text'?25:20,
        scene:{audio:[]},episodeIntro:episode.intro,episodeOutro:episode.outro,
      })),
    }))};
  }
  async function list(){return (await loadSeason()).episodes.map(descriptor)}
  async function load(id){const episode=(await loadSeason()).episodes.find(e=>e.id===id);if(!episode)throw Error('Выпуск не найден');return adapt(episode)}
  const escape=(value)=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stroke='stroke="#fff3d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
  const icons={
    battery:'<rect x="16" y="23" width="64" height="46" rx="8" fill="#537d64" '+stroke+'/><path d="M80 37H89V54H80 M29 46H43 M36 39V53 M56 46H70" fill="none" '+stroke+'/>',
    bolt:'<path d="M52 6L22 49H47L38 85L76 35H52L62 6Z" fill="#ffda45" stroke="#d5a548" stroke-width="2"/>',
    car:'<path d="M12 48L19 30Q22 23 30 23H63Q71 23 75 31L82 48 89 56V70H8V55Z" fill="#72a5b2" '+stroke+'/><path d="M22 44L28 30H64L71 44Z" fill="#102d32"/><circle cx="25" cy="72" r="10" fill="#2a2a27"/><circle cx="72" cy="72" r="10" fill="#2a2a27"/>',
    plane:'<path d="M46 8L51 8 56 33 83 48V57L56 49V71L68 80V85L48 79 29 85V80L41 71V49L13 57V48L41 33Z" fill="#b8d5dc" '+stroke+'/>',
    house:'<path d="M10 44L48 13 86 44" fill="none" '+stroke+'/><rect x="20" y="41" width="56" height="42" fill="#d3a75f" '+stroke+'/><rect x="43" y="55" width="17" height="28" fill="#583c2e"/>',
    child:'<circle cx="48" cy="25" r="16" fill="#eac498"/><path d="M34 42Q48 38 62 42L67 72H55V87H42V72H29Z" fill="#5b9e91" '+stroke+'/>',
    family:'<g fill="#dcb993"><circle cx="24" cy="26" r="11"/><circle cx="54" cy="21" r="12"/><circle cx="77" cy="40" r="9"/><circle cx="46" cy="49" r="8"/></g><g stroke="#fff3d6" stroke-width="4" stroke-linejoin="round"><path d="M11 45H37L37 79H11Z" fill="#587a9f"/><path d="M40 39H66L67 79H39Z" fill="#bb7854"/><path d="M68 54H86V79H68Z" fill="#8caa72"/><path d="M37 60H55V85H37Z" fill="#c79d59"/></g>',
    mask:'<circle cx="48" cy="42" r="29" fill="#142a35" '+stroke+'/><rect x="28" y="35" width="40" height="14" rx="5" fill="#edc39b"/><path d="M37 42H42M54 42H59" stroke="#233" stroke-width="3" stroke-linecap="round"/><path d="M30 71L20 85H76L66 71" fill="#142a35" '+stroke+'/>',
    steam:'<path d="M19 48H77L68 80H28Z" fill="#b78451" '+stroke+'/><circle cx="48" cy="33" r="13" fill="#eac498"/><path d="M23 32Q16 22 22 8M48 13Q40 6 46 0M73 33Q66 21 73 9" fill="none" stroke="#d7e2e0" stroke-width="4" stroke-linecap="round"/>',
    city:'<path d="M8 84V38H25V84 M30 84V18H51V84 M56 84V31H72V84 M77 84V49H89V84" fill="#728f9b" '+stroke+'/><path d="M37 32H44 M37 45H44 M37 58H44 M61 44H67 M14 50H20" stroke="#ffda83" stroke-width="4"/>',
    key:'<circle cx="31" cy="33" r="18" fill="none" stroke="#e8b866" stroke-width="9"/><path d="M44 46L83 82 M65 66L75 55 M74 75L85 64" fill="none" stroke="#e8b866" stroke-width="10" stroke-linecap="round"/>',
    bed:'<path d="M9 29V82M87 49V82 M10 67H87" fill="none" '+stroke+'/><rect x="14" y="45" width="68" height="22" rx="4" fill="#a0c4ca" '+stroke+'/><rect x="14" y="36" width="25" height="12" rx="5" fill="#e7dec9"/>',
    pony:'<path d="M24 28L32 10 43 23Q63 20 72 36L85 51Q88 60 76 63L66 65 54 46 49 75H26L25 52 15 38Z" fill="#ba895c" '+stroke+'/><path d="M30 24L24 45L33 59" fill="none" stroke="#533c30" stroke-width="9"/><circle cx="66" cy="40" r="4" fill="#1e2623"/>',
  };
  function pictogram(name){return `<svg viewBox="0 0 96 96" aria-hidden="true">${icons[name]}</svg>`}
  const clueIcons={
    'garage-8':['battery','→','bolt','→','car'],
    'tape-3':[['family','plane'],['child','house'],['mask','mask']],
    'tape-20':['steam','plane','city','key','bed'],
    'orbit-6':['Я +','pony','(пони) + Я'],
  };
  function clue(q){
    if(q.id==='tape-30')return `<div class="editorial-reverse" dir="ltr">${escape(q.visual)}</div>`;
    const parts=clueIcons[q.id];
    return parts?`<div class="editorial-pictograms" role="img" aria-label="${escape(q.visual)}">${parts.map(part=>Array.isArray(part)?`<div class="editorial-pictogram-group">${part.map(pictogram).join('')}</div>`:icons[part]?pictogram(part):`<span>${escape(part)}</span>`).join('')}</div>`:`<div class="editorial-reverse" dir="ltr">${escape(q.visual)}</div>`;
  }
  function draw(q,state){
    const revealed=state==='reveal', theme=q.theme, intro=state==='intro';
    const badge=state==='listening'?'Слушайте сигнал':revealed?'Разбор задания':intro?'Начало выпуска':'';
    const content=intro?'':q.visual?clue(q):q.clicksMs?'<svg class="editorial-headphones" viewBox="0 0 96 96" aria-hidden="true"><path d="M14 54V43a34 34 0 0 1 68 0v11M14 51h11v28H14Q7 79 7 70V60Q7 51 14 51Zm68 0H71v28h11q7 0 7-9V60q0-9-7-9Z" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>':'';
    return `<article class="editorial-scene ${revealed?'editorial-revealed':''} ${q.visual?'editorial-clue':''}" style="--scene-art:url('${theme.art}');--scene-accent:${theme.accent};--scene-color:${theme.color}"><div class="editorial-scene-shade"></div>${badge?`<span class="editorial-scene-badge">${escape(badge)}</span>`:''}<div class="editorial-scene-content">${content}</div></article>`;
  }
  window.QuizEditorial={list,load,draw,voicePath:q=>root+'voice/'+q.id+'.mp3'};
})();
