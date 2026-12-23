// The TV alone embeds the original publisher's player. No media URLs go to phones.
window.HitPlayer = (() => {
  'use strict';
  const origin='https://rutube.ru';
  let active=null;
  function stop(){
    if(active)active();
  }
  function play(track,done){
    stop();
    const media=document.getElementById('hostMedia');
    const stage=document.getElementById('questionStage');
    const status=document.getElementById('mediaStatus');
    const skip=document.getElementById('skipQuestionMediaBtn');
    const label=skip.textContent;
    const frame=document.createElement('iframe');
    const start=track.at, end=start+10;
    const kind=stage.dataset.kind;
    let timer,started=false;
    function cleanup(){
      clearTimeout(timer);
      window.removeEventListener('message',onMessage);
      frame.remove();
      stage.dataset.kind=kind;
      skip.onclick=null;skip.hidden=true;skip.textContent=label;
      status.textContent='';
      QuizAudio.setMusicDucked(false);
      active=null;
    }
    function finish(reason){
      if(active!==cleanup)return;
      cleanup();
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
        frame.contentWindow.postMessage(JSON.stringify({type:'player:play',data:{}}),origin);
      }
      if(type==='player:error'||(type==='player:changeState'&&data?.state==='stopped'))finish('ended');
      if(type!=='player:currentTime'||!Number.isFinite(data?.time))return;
      if(data.time>=end)return finish('ended');
      if(!started&&data.time>=start&&data.time<end){
        started=true;
        status.textContent='Фрагмент · RUTUBE';
        arm(11500);
      }
    }
    active=cleanup;
    QuizAudio.setMusicDucked(true,0);
    frame.title='Музыкальный фрагмент';
    frame.allow='autoplay; fullscreen';
    frame.tabIndex=-1;
    frame.style.cssText='display:block;width:100%;aspect-ratio:16/9;border:0;background:#101114';
    frame.src=origin+'/play/embed/'+track.id+'?t='+start+'&stopTime='+end+'&autoplay=true&autostartmute=false';
    frame.onerror=()=>finish('error');
    window.addEventListener('message',onMessage);
    stage.dataset.kind='video';
    status.textContent='Загружаем фрагмент · RUTUBE';
    skip.hidden=false;
    skip.textContent=track.before?'К ответам':'Дальше';
    skip.onclick=()=>finish('skip');
    media.append(frame);
    window.TVNavigation?.focus(skip);
    arm(8000);
  }
  return {play,stop};
})();
