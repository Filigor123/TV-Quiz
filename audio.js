(() => {
  'use strict';

  if (window.QuizAudio) return;

  const SETTINGS_KEY = 'tvQuizAudioSettings';
  const SOUND_PATTERNS = {
    start: [
      { frequency: 523.25, offset: 0, duration: 0.13, volume: 0.055 },
      { frequency: 659.25, offset: 0.12, duration: 0.13, volume: 0.06 },
      { frequency: 783.99, offset: 0.24, duration: 0.2, volume: 0.065 },
    ],
    question: [
      { frequency: 587.33, offset: 0, duration: 0.14, volume: 0.045 },
      { frequency: 698.46, offset: 0.12, duration: 0.19, volume: 0.05 },
    ],
    tick: [
      { frequency: 880, offset: 0, duration: 0.07, volume: 0.025 },
    ],
    correct: [
      { frequency: 659.25, offset: 0, duration: 0.16, volume: 0.055 },
      { frequency: 880, offset: 0.1, duration: 0.23, volume: 0.065 },
    ],
    wrong: [
      { frequency: 246.94, offset: 0, duration: 0.16, volume: 0.05, wave: 'triangle' },
      { frequency: 185, offset: 0.13, duration: 0.23, volume: 0.045, wave: 'triangle' },
    ],
    reveal: [
      { frequency: 392, offset: 0, duration: 0.18, volume: 0.05 },
      { frequency: 523.25, offset: 0.14, duration: 0.22, volume: 0.055 },
    ],
    results: [
      { frequency: 392, offset: 0, duration: 0.22, volume: 0.05 },
      { frequency: 493.88, offset: 0.17, duration: 0.22, volume: 0.055 },
      { frequency: 587.33, offset: 0.34, duration: 0.22, volume: 0.06 },
      { frequency: 783.99, offset: 0.51, duration: 0.42, volume: 0.065 },
    ],
  };

  const BACKGROUND_URL = 'assets/licensed/background-ambient.mp3';
  const BACKGROUND_TITLE = 'At The End Of All Things — Scott Buckley';

  function loadSettings() {
    const defaults = { effects: true, music: true, musicVolume: 0.13 };

    try {
      const stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || 'null');
      if (!stored || typeof stored !== 'object') return defaults;
      return {
        effects: typeof stored.effects === 'boolean' ? stored.effects : defaults.effects,
        music: typeof stored.music === 'boolean' ? stored.music : defaults.music,
        musicVolume: Number.isFinite(stored.musicVolume) ? Math.max(0,Math.min(1,stored.musicVolume)) : defaults.musicVolume,
      };
    } catch (_) {
      return defaults;
    }
  }

  const settings = loadSettings();
  let context = null;
  let effectsBus = null;
  let musicBus = null;
  let musicElement = null;
  let musicTrack = '';
  let musicGain = null;
  let musicStopTimer = null;
  let musicStartPromise = null;
  let musicRequestId = 0;
  let userGestureGranted = false;
  let musicDucked = false;
  let musicDuckGain = 0.06;

  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {
      // Settings still work for this page even when storage is unavailable.
    }
  }

  function createAudioContext() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;

    try {
      context = new AudioContextConstructor();
      musicElement = null;
      musicGain = null;
      effectsBus = context.createGain();
      effectsBus.gain.value = settings.effects ? 0.8 : 0;
      effectsBus.connect(context.destination);

      musicBus = context.createGain();
      musicBus.gain.value = musicDucked ? musicDuckGain : 1;
      musicBus.connect(context.destination);
      return context;
    } catch (_) {
      context = null;
      effectsBus = null;
      musicBus = null;
      return null;
    }
  }

  function getContext() {
    if (context && context.state !== 'closed') return context;
    return createAudioContext();
  }

  async function unlock() {
    userGestureGranted = true;
    const audioContext = getContext();
    if (!audioContext) return false;

    try {
      if (audioContext.state === 'suspended') await audioContext.resume();
      return audioContext.state === 'running';
    } catch (_) {
      return false;
    }
  }

  function setBusEnabled(bus, enabled, normalGain) {
    if (!bus || !context || context.state === 'closed') return;

    const now = context.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(enabled ? normalGain : 0, now, 0.025);
    } catch (_) {
      bus.gain.value = enabled ? normalGain : 0;
    }
  }

  function setEffectsEnabled(enabled) {
    settings.effects = Boolean(enabled);
    saveSettings();
    setBusEnabled(effectsBus, settings.effects, 0.8);
    return settings.effects;
  }

  function setMusicEnabled(enabled) {
    settings.music = Boolean(enabled);
    saveSettings();
    setBusEnabled(musicBus, settings.music, musicDucked ? musicDuckGain : 1);
    if (!settings.music) stopMusic();
    return settings.music;
  }

  function setMusicDucked(ducked, gain = 0.06) {
    musicDucked = Boolean(ducked);
    musicDuckGain = Number.isFinite(Number(gain)) ? Math.max(0, Math.min(0.06, Number(gain))) : 0.06;
    setBusEnabled(musicBus, settings.music, musicDucked ? musicDuckGain : 1);
    return musicDucked;
  }

  function scheduleTone(audioContext, note) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const startAt = audioContext.currentTime + note.offset;
    const endAt = startAt + note.duration;
    const peak = Math.max(0.001, note.volume);

    oscillator.type = note.wave || 'sine';
    oscillator.frequency.setValueAtTime(note.frequency, startAt);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(peak, startAt + Math.min(0.025, note.duration / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
    oscillator.connect(envelope);
    envelope.connect(effectsBus);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(startAt);
    oscillator.stop(endAt + 0.015);
  }

  function play(name) {
    const pattern = SOUND_PATTERNS[name];
    if (!settings.effects || !pattern || !userGestureGranted || !context || context.state !== 'running') {
      return false;
    }

    try {
      pattern.forEach((note) => scheduleTone(context, note));
      return true;
    } catch (_) {
      return false;
    }
  }

  function startMusic() {
    if (!settings.music) return Promise.resolve(false);
    if (musicStartPromise) return musicStartPromise;
    if (musicElement && !musicElement.paused && musicStopTimer === null) return Promise.resolve(true);

    const requestId = ++musicRequestId;
    clearTimeout(musicStopTimer);
    musicStopTimer = null;
    const startPromise = (async () => {
      try {
        const unlocked = unlock();
        if (!musicBus) return false;
        if (!musicElement) {
          const element = new Audio();
          element.preload = 'none';
          element.loop = true;
          element.src = BACKGROUND_URL;
          const gain = context.createGain();
          context.createMediaElementSource(element).connect(gain);
          gain.connect(musicBus);
          musicElement = element;
          musicGain = gain;
        }
        const now = context.currentTime;
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(0, now);
        if (musicElement.error) musicElement.load();
        const [ready] = await Promise.all([unlocked,musicElement.play()]);
        if (requestId !== musicRequestId) return false;
        if (!ready) { musicElement.pause(); return false; }
        const startedAt = context.currentTime;
        musicGain.gain.setValueAtTime(0,startedAt);
        musicGain.gain.linearRampToValueAtTime(settings.musicVolume,startedAt+0.8);
        musicTrack = BACKGROUND_TITLE;
        return true;
      } catch (_) {
        if (requestId === musicRequestId) musicElement?.pause();
        return false;
      }
    })();

    musicStartPromise = startPromise;
    startPromise.finally(() => {
      if (musicStartPromise === startPromise) musicStartPromise = null;
    });
    return startPromise;
  }

  function stopMusic() {
    musicRequestId += 1;
    musicStartPromise = null;
    musicTrack = '';
    if (!musicElement || musicElement.paused || musicStopTimer !== null) return false;
    const now = context.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(musicGain.gain.value,now);
    musicGain.gain.linearRampToValueAtTime(0,now+0.08);
    musicStopTimer = setTimeout(()=>{
      musicStopTimer = null;
      musicElement.pause();
      if (musicElement.readyState) musicElement.currentTime = 0;
    },90);
    return true;
  }

  function setMusicVolume(value) {
    if (!Number.isFinite(Number(value))) return settings.musicVolume;
    settings.musicVolume=Math.max(0,Math.min(1,Number(value)));
    saveSettings();
    if(musicGain){musicGain.gain.cancelScheduledValues(context.currentTime);musicGain.gain.setValueAtTime(settings.musicVolume,context.currentTime);}
    return settings.musicVolume;
  }

  window.QuizAudio = Object.freeze({
    unlock,
    play,
    playStart: () => play('start'),
    playQuestion: () => play('question'),
    playTick: () => play('tick'),
    playCorrect: () => play('correct'),
    playWrong: () => play('wrong'),
    playReveal: () => play('reveal'),
    playResults: () => play('results'),
    startMusic,
    stopMusic,
    setEffectsEnabled,
    setMusicEnabled,
    setMusicVolume,
    setMusicDucked,
    getSettings: () => ({ effects: settings.effects, music: settings.music, musicVolume: settings.musicVolume, musicTrack }),
  });
})();
