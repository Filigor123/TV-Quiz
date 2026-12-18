(() => {
  'use strict';
  const root = 'episodes/remember-case-01/';
  const pilot = new URLSearchParams(location.search).has('episodePilot');
  const pilotNumbers = new Set([1, 4, 13, 20, 24, 30]);
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let episode;
  let activeMedia = null;
  let cancelMedia = null;
  let activeTone = null;
  let audioContext = null;
  let narration = true;
  try { narration = localStorage.getItem('tvquiz.episode.narration') !== 'off'; } catch (error) {}

  async function load() {
    if (!episode) {
      const response = await fetch(root + 'episode.json');
      if (!response.ok) throw Error('Не удалось загрузить выпуск');
      episode = await response.json();
      if (episode.rounds.length !== 3 || episode.rounds.some(r => r.questions.length !== 10)) throw Error('Неполный выпуск');
    }
    return episode;
  }
  function deck() {
    return episode.rounds.flatMap(r => {
      const questions = r.questions.filter(q => !pilot || pilotNumbers.has(q.n));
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
    return result;
  }
  function setNarration(enabled) {
    narration = Boolean(enabled);
    try { localStorage.setItem('tvquiz.episode.narration', narration ? 'on' : 'off'); } catch (error) {}
  }
  function unlock() {
    try { audioContext ||= new AudioContext();return audioContext.resume(); } catch (error) { return Promise.reject(error); }
  }
  function stop() {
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
  async function speak(id, fallbackMs = 900) {
    if (!narration) { await wait(fallbackMs);return; }
    try { await clip(root + 'voice/' + id + '.mp3'); } catch (error) { await wait(fallbackMs); }
  }
  function preload(q) {
    if(!q)return;
    const sources=[...(q.scene.audio||[]), ...(q.scene.video?[q.scene.video]:[])];
    if(narration){sources.push(root+'voice/'+voiceId(q,'question')+'.mp3');if(q.before)sources.push(root+'voice/'+voiceId(q,'before')+'.mp3');}
    for(const src of sources)void fetch(src,{cache:'force-cache'}).catch(()=>{});
  }
  function voiceId(q, phase) { return String(q.n).padStart(2, '0') + '-' + phase; }
  function prepareScene(q, state) {
    const container = document.getElementById('episodeScene');
    container.hidden = false;
    container.dataset.state = state;
    container.innerHTML = EpisodeArt.draw(q, state);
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
  async function prepare(q, isCurrent, setText) {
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
    setText(q.before || q.text);
    if (q.before) await speak(voiceId(q,'before'));
    else await speak(voiceId(q,'question'));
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
        show();await speak(voiceId(q,'reveal'), 4500);
        if (!isCurrent()) return;
        if (q.n === 28) {
          await video(q,root+'media/square.mp4','message-playing',true);
        } else if (q.n === 29) {
          await video(q,q.scene.video,'shell-replay');
          if (!isCurrent()) return;
          prepareScene(q,'reveal-horse');await clip('assets/licensed/sounds/s175356.mp3');
        } else if (q.n === 27) {
          let shown = 0;
          prepareScene(q,'ring-0');
          await clip(q.scene.audio[0], t => {
            const rings = [0.09,3.12,6.38].filter(hit => t >= hit).length;
            if (isCurrent() && rings !== shown) { shown = rings;prepareScene(q,'ring-'+rings); }
          });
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
