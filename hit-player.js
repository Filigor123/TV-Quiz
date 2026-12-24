// Only the TV loads clips. The publisher player is a fallback for failed playback.
window.HitPlayer = (() => {
  'use strict';
  const origin='https://rutube.ru';
  let active=null;
  const files=new Map();
  let playlist=[];
  let preload=null;
  function warm(track){
    if(preload){preload.removeAttribute('src');preload.load();preload=null}
    const url=files.get(track?.id);
    if(!url)return;
    preload=document.createElement(url.endsWith('.mp4')?'video':'audio');
    preload.preload='auto';
    preload.src=url;
  }
  async function prepare(tracks=Object.values(RussianHits.tracks)){
    playlist=tracks;
    files.clear();
    warm(null);
    for(const [key,track] of Object.entries(RussianHits.tracks)){
      files.set(track.id,'assets/ru-hits/'+key+'.mp4');
    }
    const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)||
      new URLSearchParams(location.search).get('localHits')==='1';
    const bundled=tracks.some(track=>files.has(track.id));
    if(local){
      for(const {id} of tracks){
        if(!files.has(id)&&/^[a-f0-9]{32}$/.test(id))files.set(id,'assets/private-hits/live-'+id+'.mp4');
      }
    }
    warm(tracks[0]);
    if(!local||!bundled)return;
    try{
      const response=await fetch('assets/private-hits/index.json',{cache:'no-store'});
      if(!response.ok)return;
      const map=await response.json();
      if(playlist!==tracks)return;
      for(const [key,track] of Object.entries(RussianHits.tracks)){
        const name=map[key];
        if(typeof name==='string'&&name.startsWith(key+'-')&&/^ru-hits-\d+-[a-z0-9]+\.(mp4|mp3)$/.test(name)){
          files.set(track.id,'assets/private-hits/'+name);
        }
      }
      const first=tracks[0];
      if(files.get(first.id)!==preload?.getAttribute('src')&&!active)warm(first);
    }catch{ /* Keep the bundled MP4 files. */ }
  }
  function stop(){
    if(active)active();
  }
  function play(track,done,remoteOnly=false){
    stop();
    const media=document.getElementById('hostMedia');
    const stage=document.getElementById('questionStage');
    const status=document.getElementById('mediaStatus');
    const skip=document.getElementById('skipQuestionMediaBtn');
    const sound=document.getElementById('continueQuestionBtn');
    const defaultSound=sound.textContent;
    const label=skip.textContent;
    const local=remoteOnly?null:files.get(track.id);
    const frame=local?(preload?.getAttribute('src')===local?preload:
      document.createElement(local.endsWith('.mp4')?'video':'audio')):document.createElement('iframe');
    if(frame===preload)preload=null;
    const start=track.at, end=start+10;
    const kind=stage.dataset.kind;
    let timer,limit,ready=false,advert=false,last=start,requested=false;
    function send(type,data={}){
      frame.contentWindow?.postMessage(JSON.stringify({type:'player:'+type,data}),origin);
    }
    function enableSound(){
      if(local){
        arm(15000);
        frame.currentTime=0;
        frame.play().catch(()=>finish('error'));
        return;
      }
      requested=true;
      if(!ready||advert)return;
      send('unMute');
      send('setVolume',{volume:0.75});
      send('setCurrentTime',{time:start});
      send('play');
      requested=false;
      last=start;
      arm(12000);
      status.textContent='Повтор со звуком · RUTUBE';
    }
    function cleanup(){
      clearTimeout(timer);
      clearTimeout(limit);
      window.removeEventListener('message',onMessage);
      if(local){
        frame.onended=frame.onerror=frame.ontimeupdate=null;
        frame.pause();frame.removeAttribute('src');frame.load();
      }
      frame.remove();
      stage.dataset.kind=kind;
      skip.onclick=null;skip.hidden=true;skip.textContent=label;
      sound.hidden=true;sound.onclick=null;sound.textContent=defaultSound;
      status.textContent='';
      QuizAudio.setMusicDucked(false);
      active=null;
    }
    function finish(reason){
      if(active!==cleanup)return;
      const stalled=local&&reason==='timeout'&&frame.readyState<2;
      cleanup();
      if(local&&(reason==='error'||stalled)){
        files.delete(track.id);
        play(track,done,true);
        return;
      }
      const index=playlist.findIndex(t=>t.id===track.id);
      if(index>=0)warm(playlist[index+1]);
      done(reason);
    }
    function arm(ms){
      clearTimeout(timer);
      timer=setTimeout(()=>finish('timeout'),ms);
    }
    function onMessage(event){
      if(event.origin!==origin||event.source!==frame.contentWindow)return;
      let message=event.data;
      if(typeof message==='string'){
        try{message=JSON.parse(message)}catch{return}
      }
      const {type,data}=message||{};
      if(type==='player:ready'){
        if(ready)return;
        ready=true;
        arm(15000);
        if(requested)enableSound();
        else send('play');
      }
      if(type==='player:error')return finish('error');
      const state=type==='player:changeState'?data?.state:null;
      if(type==='player:adStart'||state==='advert'){
        advert=true;
        status.textContent='Ждём начала клипа · RUTUBE';
        arm(30000);
      }
      if(type==='player:adEnd'||state==='playing'){
        advert=false;
        if(requested)enableSound();
      }
      if(type==='player:volumeChange'&&data?.muted===true){
        status.textContent='Для повтора со звуком нажмите ОК';
        window.TVNavigation?.focus(sound);
      }
      if(state==='stopped'&&!advert&&last>start)return finish('ended');
      // The publisher reports the seek position before playback and during preroll.
      // Restart the stall watchdog only on actual progress in this excerpt.
      if(type!=='player:currentTime'||data?.time==null)return;
      const now=Number(data.time);
      if(!Number.isFinite(now)||now<=last||now>end+1)return;
      if(now>=end-0.09)return finish('ended');
      if(now>start+0.02){
        last=now;
        advert=false;
        status.textContent='Фрагмент · '+Math.ceil(end-now)+' сек.';
        arm(9000);
      }
    }
    active=cleanup;
    QuizAudio.setMusicDucked(true,0);
    skip.hidden=false;
    skip.textContent=track.before?'К ответам':'Дальше';
    skip.onclick=()=>finish('skip');
    sound.hidden=false;
    sound.textContent='Повтор со звуком';
    sound.onclick=enableSound;
    if(local){
      stage.dataset.kind=local.endsWith('.mp4')?'video':'audio';
      frame.playsInline=true;
      frame.onended=()=>finish('ended');
      frame.onerror=()=>finish('error');
      frame.ontimeupdate=()=>{if(frame.currentTime>=10)finish('ended')};
      status.textContent='Фрагмент · 10 секунд';
      media.append(frame);
      if(!frame.getAttribute('src'))frame.src=local;
      window.TVNavigation?.focus(sound);
      arm(18000);
      frame.play().catch(e=>{
        if(active!==cleanup)return;
        if(e.name!=='NotAllowedError')return finish('error');
        status.textContent='Нажмите ОК для запуска';
      });
      return;
    }
    frame.title='Музыкальный фрагмент';
    frame.allow='autoplay; fullscreen';
    frame.tabIndex=-1;
    frame.style.cssText='display:block;width:100%;aspect-ratio:16/9;border:0;background:#101114';
    frame.src=origin+'/play/embed/'+track.id+'?t='+start+'&stopTime='+end+'&autoplay=true&autostartmute=false';
    frame.onerror=()=>finish('error');
    window.addEventListener('message',onMessage);
    stage.dataset.kind='video';
    status.textContent='Загружаем фрагмент · RUTUBE';
    media.append(frame);
    window.TVNavigation?.focus(sound);
    limit=setTimeout(()=>finish('timeout'),50000);
    arm(10000);
  }
  return {prepare,play,stop};
})();
