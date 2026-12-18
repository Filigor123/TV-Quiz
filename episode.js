(() => {
  'use strict';
  const root = 'episodes/remember-case-01/';
  const pilot = new URLSearchParams(location.search).has('episodePilot');
  const pilotNumbers = new Set([1, 4, 13, 20, 24, 30]);
  let episode;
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
        roundQuestionCount: questions.length, attempt: Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join(''),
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
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let activeAudio = null, cancelAudio = null, activeTone = null, audioContext = null;
  function unlock(){try {audioContext ||= new AudioContext();return audioContext.resume()}catch(e){return Promise.reject(e)}}
  function stop() { if (cancelAudio) cancelAudio(); if (activeAudio) { activeAudio.pause(); activeAudio.removeAttribute('src'); activeAudio.load(); activeAudio = null; } if(activeTone){try{activeTone.stop()}catch(e){}activeTone=null;} }
  async function clip(src) {
    const audio = new Audio(src); activeAudio = audio;
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => end(Error('Запись недоступна')), 30000);
        let settled=false;const end = error => { if(settled)return;settled=true;clearTimeout(timeout);cancelAudio=null;error ? reject(error) : resolve(); };cancelAudio=()=>end(Error('Запись остановлена'));
        audio.onended = () => end(); audio.onerror = () => end(Error('Запись недоступна'));
        audio.play().catch(end);
      });
    } finally { audio.pause(); if (activeAudio === audio) activeAudio = null; }
  }
  function prepareScene(q, state) {
    const container = document.getElementById('episodeScene');
    container.hidden = false;
    container.dataset.state = state;
    container.innerHTML = EpisodeArt.draw(q, state);
  }
  async function prepare(q, isCurrent, setText) {
    prepareScene(q, q.before ? 'before' : 'question');
    setText(q.before || q.text);
    await wait(1000);
    if (!isCurrent()) return;
    if (q.scene.exposureMs) await wait(q.scene.exposureMs);
    for (const [i, src] of q.scene.audio.entries()) {
      if (!isCurrent()) return;
      if (q.n === 21) { prepareScene(q, 'sound-' + (i + 1)); }
      await clip(src);
      if (i < q.scene.audio.length - 1) await wait(q.scene.gapMs || 350);
    }
    if (!isCurrent()) return;
    if (q.n === 25) {
      if (!audioContext || audioContext.state !== 'running' || document.hidden) throw Error('Измерение недоступно');
      let interrupted = false;
      const visibility = () => { if (document.hidden) interrupted = true; };
      document.addEventListener('visibilitychange', visibility);
      try {
        prepareScene(q,'lit');
        await new Promise(requestAnimationFrame);
        const startedAt = performance.now();
        const tone = audioContext.createOscillator(), gain = audioContext.createGain();
        tone.connect(gain);gain.connect(audioContext.destination);tone.type='square';tone.frequency.value=980;
        gain.gain.value=.035;
        const when=audioContext.currentTime+q.targetMs/1000;
        activeTone=tone;tone.start(when);tone.stop(when+.035);
        await new Promise(resolve=>tone.onended=resolve);activeTone=null;
        const elapsed=performance.now()-startedAt-35;
        if(interrupted||document.hidden||audioContext.state!=='running'||Math.abs(elapsed-q.targetMs)>220||!isCurrent())throw Error('Измерение прервано');
        q.correctValue=(Math.round(elapsed/100)/10).toFixed(1);
      } finally {document.removeEventListener('visibilitychange',visibility)}
    } else if (q.scene.createMedia) throw Error('Обязательная запись ещё не подготовлена');
    if (q.n === 20) { prepareScene(q, 'transition'); await wait(450); }
    if (!isCurrent()) return;
    prepareScene(q, 'question'); setText(q.text);
    await wait(650);
  }
  async function finale(q,isCurrent){
    for (let stage=1;stage<=3;stage++){
      if(!isCurrent())return;prepareScene(q,'finale-'+stage);await wait(2000);
    }
    if(isCurrent())prepareScene(q,'reveal');
  }
  window.QuizEpisode = { root, load, deck, publicQuestion, prepareScene, prepare, stop, unlock, finale, pilot };
})();
