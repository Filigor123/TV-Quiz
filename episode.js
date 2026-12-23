(() => {
  'use strict';
  const root = 'episodes/remember-case-01/';
  const pilot = new URLSearchParams(location.search).has('episodePilot');
  const pilotNumbers = new Set([1, 4, 13, 20, 24, 30]);
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let episode;
  let suitcaseEpisode;
  let cancelClicks = null;
  let activeMedia = null;
  let cancelMedia = null;
  let activeTone = null;
  let audioContext = null;
  let cancelSpeech = null;
  let narration = true;
  try { narration = localStorage.getItem('tvquiz.episode.narration') !== 'off'; } catch (error) {}

  async function load(id='remember-case-01') {
    if(id!=='remember-case-01') {episode=await QuizEditorial.load(id);return episode;}
    if (!suitcaseEpisode) {
      const response = await fetch(root + 'episode.json');
      if (!response.ok) throw Error('Не удалось загрузить выпуск');
      suitcaseEpisode = await response.json();
      if (suitcaseEpisode.rounds.length !== 3 || suitcaseEpisode.rounds.some(r => r.questions.length !== 10)) throw Error('Неполный выпуск');
    }
    episode=suitcaseEpisode;return episode;
  }
  function deck() {
    return episode.rounds.flatMap(r => {
      const questions = r.questions.filter(q => episode.editorial || !pilot || pilotNumbers.has(q.n));
      return questions.map((q, i) => QuizGameModel.normalizeQuestion({ ...q,
        episodeId: episode.id, allowWager: r.allowWager, roundIndex: r.roundIndex,
        roundTitle: r.title, roundRules: r.rules, roundQuestionNumber: i + 1,
        roundQuestionCount: questions.length,
        attempt: Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join(''),
      }));
    });
  }
  function publicQuestion(q, open) {
    const result = { episode: true, attempt: q.attempt, roundIndex: q.roundIndex,
      roundTitle: q.roundTitle, roundQuestionNumber: q.roundQuestionNumber,
      roundQuestionCount: q.roundQuestionCount, type: open ? q.type : 'choice',
      text: open ? q.text : (q.before ? 'Запоминайте / слушайте' : 'Смотрите на ТВ'),
      answers: open ? q.answers || [] : [], allowWager: open && q.allowWager };
    if (open && q.type === 'closest') Object.assign(result, { answerMode: 'number', unit: 'с' });
    if(open&&q.numericInput)result.numericInput=true;
    return result;
  }
  function setNarration(enabled) {
    narration = Boolean(enabled);
    try { localStorage.setItem('tvquiz.episode.narration', narration ? 'on' : 'off'); } catch (error) {}
  }
  function unlock() {
    try { const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw Error('Звук недоступен');audioContext ||= new Context();return audioContext.resume(); } catch (error) { return Promise.reject(error); }
  }
  function stop() {
    if (cancelSpeech) cancelSpeech();
    if (cancelClicks) cancelClicks();
    if (cancelMedia) cancelMedia();
    if (activeMedia) { activeMedia.pause();activeMedia.removeAttribute('src');activeMedia.load();activeMedia = null; }
    if (activeTone) { try { activeTone.stop(); } catch (error) {} activeTone = null; }
  }
  async function playMedia(media, onTime, onStart) {
    activeMedia = media;
    try {
      await new Promise((resolve, reject) => {
        let settled = false;
        let timeout = setTimeout(() => end(Error('Запись недоступна')), 30000);
        const end = error => {
          if (settled) return;
          settled = true;clearTimeout(timeout);cancelMedia = null;
          media.onended = null;media.onerror = null;media.ontimeupdate = null;media.onplaying = null;
          error ? reject(error) : resolve();
        };
        cancelMedia = () => end(Error('Запись остановлена'));
        media.onended = () => end();media.onerror = () => end(Error('Запись недоступна'));
        media.ontimeupdate = () => onTime?.(media.currentTime);media.onplaying = () => onStart?.();
        media.play().catch(end);
      });
    } finally { media.pause();if (activeMedia === media) activeMedia = null; }
  }
  function clip(src, onTime, onStart) { return playMedia(new Audio(src), onTime, onStart); }
  async function speakFile(src, fallbackMs=900) {
    if (!narration) { await wait(fallbackMs);return; }
    try { await clip(src); } catch (error) { await wait(fallbackMs); }
  }
  function speak(id,fallbackMs){return speakFile(root+'voice/'+id+'.mp3',fallbackMs);}
  function preload(q) {
    if(!q)return;
    const sources=[...(q.scene.audio||[]), ...(q.scene.video?[q.scene.video]:[])];
    if(q.cut)sources.push(q.cut);
    if(q.afterCut)sources.push(q.afterCut);
    if(q.recording)sources.push(q.recording);
    if(narration&&!q.liveVoice){sources.push(q.editorial?QuizEditorial.voicePath(q):root+'voice/'+voiceId(q,'question')+'.mp3');if(q.before)sources.push(root+'voice/'+voiceId(q,'before')+'.mp3');}
    for(const src of sources)void fetch(src,{cache:'force-cache'}).catch(()=>{});
  }
  function voiceId(q, phase) { return String(q.n).padStart(2, '0') + '-' + phase; }
  function prepareScene(q, state) {
    const container = document.getElementById('episodeScene');
    container.hidden = false;
    container.dataset.state = state;
    if(q.cut){
      // Keep the last frame during voting and reveal. Never fetch the answer into the phone.
      if(container.dataset.cut!==q.id || !container.querySelector('video')){
        const still=document.createElement('video');
        still.className='episode-video';
        still.preload='metadata';still.muted=true;still.playsInline=true;
        if(state!=='reveal')still.src=q.cut;
        container.replaceChildren(still);
        container.dataset.cut=q.id;
      }
      return;
    }
    delete container.dataset.cut;
    container.innerHTML = q.editorial?QuizEditorial.draw(q,state):EpisodeArt.draw(q, state);
  }
  async function video(q, src, state, circular = false, onStart) {
    const container = document.getElementById('episodeScene');
    container.hidden = false;container.dataset.state = state;
    const player = document.createElement('video');
    player.className = circular ? 'episode-circle-video' : 'episode-video';
    player.playsInline = true;player.preload = 'auto';player.muted = circular;player.src = src;
    if (circular) {
      const card = document.createElement('div');card.className = 'episode-video-message';
      const label = document.createElement('p');label.textContent = 'Круглое видеосообщение';
      card.append(player,label);container.replaceChildren(card);
    } else container.replaceChildren(player);
    await playMedia(player, undefined, onStart);
  }
  async function measuredInterval(q, isCurrent) {
    if (!audioContext || audioContext.state !== 'running' || document.hidden) throw Error('Измерение недоступно');
    let interrupted = false;
    const visibility = () => { if (document.hidden) interrupted = true; };
    document.addEventListener('visibilitychange', visibility);
    try {
      prepareScene(q,'lit');
      await new Promise(requestAnimationFrame);
      const startedAt = performance.now();
      const tone = audioContext.createOscillator(), gain = audioContext.createGain();
      tone.connect(gain);gain.connect(audioContext.destination);tone.type = 'square';tone.frequency.value = 980;
      gain.gain.value = .035;
      const when = audioContext.currentTime + q.targetMs / 1000;
      activeTone = tone;tone.start(when);tone.stop(when + .035);
      await new Promise(resolve => tone.onended = resolve);activeTone = null;
      const elapsed = performance.now() - startedAt - 35;
      if (interrupted || document.hidden || audioContext.state !== 'running' || Math.abs(elapsed - q.targetMs) > 220 || !isCurrent()) throw Error('Измерение прервано');
      q.correctValue = (Math.round(elapsed / 100) / 10).toFixed(1);
    } finally { document.removeEventListener('visibilitychange',visibility); }
  }
  async function playClicks(q,isCurrent) {
    await Promise.race([unlock(),wait(1800).then(()=>{throw Error('Не удалось включить звук')})]);
    if(audioContext.state!=='running'||document.hidden||!isCurrent())throw Error('Не удалось начать запись');
    QuizAudio.setMusicDucked(true,0);
    const nodes=[];
    await new Promise((resolve,reject)=>{
      const start=audioContext.currentTime+.12;
      const last=q.clicksMs[q.clicksMs.length-1]/1000;
      let settled=false,timeout;
      const contextChanged=()=>{if(audioContext.state!=='running')end(Error('Звук прерван'))};
      const visibilityChanged=()=>{if(document.hidden)end(Error('Звук прерван'))};
      function end(error){
        if(settled)return;settled=true;clearTimeout(timeout);cancelClicks=null;
        document.removeEventListener('visibilitychange',visibilityChanged);audioContext.removeEventListener('statechange',contextChanged);
        for(const node of nodes){node.onended=null;try{node.stop()}catch(e){}node.disconnect()}
        error?reject(error):resolve();
      }
      cancelClicks=()=>end(Error('Воспроизведение остановлено'));
      document.addEventListener('visibilitychange',visibilityChanged);audioContext.addEventListener('statechange',contextChanged);
      timeout=setTimeout(()=>end(Error('Звук прерван')),(last+1.5)*1000);
      try{
        q.clicksMs.forEach((offset,index)=>{
          const time=start+offset/1000,duration=.06;
          const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
          oscillator.type='sine';oscillator.frequency.value=q.id==='tape-13'&&index===0?380:900;
          gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.18,time+.004);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
          oscillator.connect(gain);gain.connect(audioContext.destination);nodes.push(oscillator);
          if(index===q.clicksMs.length-1)oscillator.onended=()=>{if(!isCurrent()||audioContext.state!=='running'||document.hidden)end(Error('Звук прерван'));else end()};
          oscillator.start(time);oscillator.stop(time+duration);
        });
        q.mediaPlayed=true;
      }catch(error){end(error)}
    });
  }
  // Edited lines must never use the previous question's MP3.
  async function readLine(q, phase='question'){
    if(!q.liveVoice)return q.editorial?speakFile(QuizEditorial.voicePath(q),800):speak(voiceId(q,phase),phase==='reveal'?4500:900);
    const line=phase==='reveal'?q.explanation:q.text;
    const fallback=phase==='reveal'?4800:Math.min(3900,Math.max(1600,line.length*35));
    const synth=window.speechSynthesis;
    const voice=narration&&synth?.getVoices().find(v=>v.localService&&/^ru(-|_)/i.test(v.lang));
    if(!voice)return wait(fallback);
    await new Promise(resolve=>{
      const speech=new SpeechSynthesisUtterance(line);
      speech.lang='ru-RU';speech.voice=voice;
      let done=false;
      function finish(interrupted=false){
        if(done)return;
        done=true;clearTimeout(timeout);cancelSpeech=null;
        speech.onend=speech.onerror=null;
        if(interrupted)synth.cancel();
        resolve();
      }
      const timeout=setTimeout(()=>finish(true),12000);
      cancelSpeech=()=>finish(true);
      speech.onend=()=>finish();
      speech.onerror=()=>{clearTimeout(timeout);setTimeout(()=>finish(),fallback)};
      try{synth.speak(speech)}catch{speech.onerror()}
    });
  }
  async function playCut(q,isCurrent,setText){
    QuizAudio.setMusicDucked(true,0);
    prepareScene(q,'question');setText(q.text);
    await readLine(q);
    if(!isCurrent())return;
    const started=()=>{q.mediaPlayed=true};
    if(q.cut)await video(q,q.cut,'playing',false,started);
    else await clip(q.recording,undefined,started);
    if(isCurrent())prepareScene(q,'question');
  }
  async function prepareEditorial(q,isCurrent,setText){
    q.mediaPlayed=false;
    if(q.n===1){prepareScene(q,'intro');setText(q.episodeIntro);await wait(3000);}
    if(!isCurrent())return;
    if(q.cut||q.recording)return playCut(q,isCurrent,setText);
    prepareScene(q,'question');setText(q.text);
    await readLine(q);
    if(!isCurrent())return;
    if(q.clicksMs){prepareScene(q,'listening');await playClicks(q,isCurrent);if(isCurrent())prepareScene(q,'question');}
    if(isCurrent())await wait(300);
  }
  async function prepare(q, isCurrent, setText) {
    if(q.editorial){await prepareEditorial(q,isCurrent,setText);return;}
    q.mediaPlayed = false;
    prepareScene(q, q.scene.exposureMs ? 'waiting' : q.before ? 'before' : 'question');
    if (q.roundQuestionNumber === 1) {
      if (q.roundIndex === 0) {
        prepareScene(q,'intro');
        setText('Нашли чемодан. В нём один ботинок, кассета и две половинки кокоса. Кто его хозяин?');
        await speak('intro', 1500);
      }
      if (!isCurrent()) return;
      setText(q.roundTitle + '. ' + q.roundRules);
      await speak('round-' + (q.roundIndex + 1), 1200);
    }
    if (!isCurrent()) return;
    prepareScene(q, q.scene.exposureMs ? 'waiting' : q.before ? 'before' : 'question');
    if(q.cut)return playCut(q,isCurrent,setText);
    setText(q.before || q.text);
    if (q.before) await speak(voiceId(q,'before'));
    else await readLine(q);
    if (!isCurrent()) return;
    if (q.scene.exposureMs) { q.mediaPlayed=true;prepareScene(q,'before');await wait(q.scene.exposureMs); }
    for (const [i, src] of q.scene.audio.entries()) {
      if (!isCurrent()) return;
      if (q.n === 21) prepareScene(q, 'sound-' + (i + 1));
      await clip(src,undefined,()=>{q.mediaPlayed=true});
      if (i < q.scene.audio.length - 1) await wait(q.scene.gapMs || 350);
    }
    if (!isCurrent()) return;
    if (q.scene.video) { await video(q,q.scene.video,'playing',false,()=>{q.mediaPlayed=true}); }
    else if (q.n === 25) { q.mediaPlayed = true;await measuredInterval(q,isCurrent); }
    else if (q.scene.createMedia) throw Error('Обязательная запись ещё не подготовлена');
    if (q.n === 20) { prepareScene(q, 'transition');await wait(450); }
    if (!isCurrent()) return;
    prepareScene(q, 'question');setText(q.text);
    if (q.before) await speak(voiceId(q,'question'));
    if (isCurrent()) await wait(400);
  }
  async function revealPresentation(q, isCurrent, showExplanation) {
    const show = () => { if (isCurrent()) { prepareScene(q,'reveal');showExplanation(); } };
    if(q.afterCut && isCurrent()){
      QuizAudio.setMusicDucked(true,0);
      try{await video(q,q.afterCut,'reveal-playing')}catch{/* Explanation also describes the missing shot. */}
      finally{if(isCurrent())QuizAudio.setMusicDucked(false)}
    }
    if(!isCurrent())return;
    if(q.editorial){show();await wait(5000);return;}
    try {
      if (q.n === 30) {
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
          let part=1;prepareScene(q,'finale-1');
          await clip(root+'media/finale-sound.m4a',t=>{
            const next=Math.min(4,Math.floor(t/2)+1);
            if(isCurrent()&&next!==part){part=next;prepareScene(q,'finale-'+part);}
          });
        }else await video(q,root+'media/finale.mp4','finale-playing');
        if (!isCurrent()) return;
        show();await speak(voiceId(q,'reveal'), 5500);
      } else {
        show();await readLine(q,'reveal');
        if (!isCurrent()) return;
        if (q.n === 28) {
          await video(q,root+'media/square.mp4','message-playing',true);
        } else if (q.n === 29) {
          await video(q,q.scene.video,'shell-replay');
          if (!isCurrent()) return;
          prepareScene(q,'reveal-horse');await clip('assets/licensed/sounds/s175356.mp3');
        } else if (q.n === 21) { prepareScene(q,'reveal');await clip(q.scene.audio[1]); }
        else if (q.n === 6) { await clip(q.scene.audio[0]); }
        show();
      }
    } catch (error) { show(); }
    if (isCurrent()) await wait(2300);
  }
  window.QuizEpisode = { root, load, deck, publicQuestion, prepareScene, prepare, revealPresentation, stop, unlock, pilot,
    getNarration: () => narration, setNarration, preload };
})();
