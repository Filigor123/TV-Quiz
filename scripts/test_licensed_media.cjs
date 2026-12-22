const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(e,data)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.mp3')?'audio/mpeg':file.endsWith('.mp4')?'video/mp4':file.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');res.end(data)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const create=AudioContext.prototype.createMediaElementSource;
   AudioContext.prototype.createMediaElementSource=function(element){
    const node=create.call(this,element);
    window.testBackground=element;
    const connect=node.connect.bind(node);
    node.connect=volume=>{
     const connectVolume=volume.connect.bind(volume);
     volume.connect=bus=>{window.testBackgroundBus=bus;return connectVolume(bus);};
     return connect(volume);
    };
    return node;
   };
  });
  await page.route('https://unpkg.com/**',r=>r.abort());await page.route('https://cdnjs.cloudflare.com/**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForSelector('.cinema-card.selected');
  assert.equal(await page.evaluate(()=>'speakQuestion' in QuizAudio),false);
  assert.equal(await page.evaluate(()=>Boolean(window.testBackground)),false);
  await page.evaluate(()=>{
   QuizAudio.setEffectsEnabled(false);
   selectedQuiz=quizzes.find(quiz=>quiz.id==='rock-legends');selectedDifficulty='Лёгкий';makeDeck();
   players.set('tv-check',{id:'tv-check',name:'Игрок',avatar:'🎮',color:'#ffffff',ready:true,score:0,correctCount:0,answer:null});
   $('setup').style.display='none';$('lobby').style.display='block';phase='lobby';updateLobby();
  });
  assert.equal(await page.locator('#game .audio-controls,#musicEnabled,#musicVolume,#clipVolume').count(),0);
  await page.locator('#startGame').click();
  await page.waitForFunction(()=>QuizAudio.getSettings().musicTrack==='At The End Of All Things — Scott Buckley'
   &&testBackground.currentTime>0.5&&testBackground.duration>300);
  await page.evaluate(()=>QuizAudio.setMusicVolume(0.23));
  assert.equal(await page.evaluate(()=>QuizAudio.getSettings().musicVolume),0.23);
  const ids=await page.evaluate(()=>[...QUIZ_LICENSED_AUDIO,...QUIZ_LICENSED_VIDEO].map(q=>q.id));
  for(const id of ids){
   await page.evaluate(id=>{
    const raw=[...QUIZ_LICENSED_AUDIO,...QUIZ_LICENSED_VIDEO].find(q=>q.id===id);
    deck=[QuizGameModel.normalizeQuestion({...raw,type:'choice',roundIndex:0,roundQuestionNumber:1,roundQuestionCount:1,media:{...raw.media,timerAfterPlayback:true}})];
    round=0;lastPresentedRound=0;roundBreakActive=false;config={time:40};ask();
    const publicQ=QuizGameModel.toPlayerQuestion(deck[0]);if(publicQ.correct!==undefined||publicQ.source||publicQ.media.src)throw Error('Answer or source leak');
   },id);
   assert.equal(await page.evaluate(()=>answerWindowOpen),false);
   await page.locator('#hostMedia audio,#hostMedia video').evaluate(m=>{if(m.volume!==1)throw Error('Clip volume');m.playbackRate=4});
   await page.waitForFunction(()=>testBackgroundBus.gain.value<0.08&&!testBackground.paused);
   await page.waitForFunction(()=>answerWindowOpen,{}, {timeout:20000});
   await page.waitForFunction(()=>testBackgroundBus.gain.value>0.98&&!testBackground.paused);
   assert.equal(await page.locator('#hostMedia audio,#hostMedia video').evaluate(m=>m.error),null);
   assert(await page.locator('#hostMedia audio,#hostMedia video').evaluate(m=>m.currentTime>0&&m.duration>8));
   await page.evaluate(()=>{reveal();clearTimeout(revealTimeout);clearInterval(timer)});
   assert.equal(await page.locator('#explanation a').getAttribute('href'),'media-credits.html');
   await page.evaluate(()=>{const m=document.querySelector('#hostMedia audio, #hostMedia video');m.dispatchEvent(new Event('ended'));if(answerWindowOpen)throw Error('Late media event reopened answer window')});
   console.log('PASS decoded clip, timer gate, volume, source and late-event guard:',id);
  }
  await page.evaluate(()=>QuizAudio.setMusicEnabled(false));
  await page.waitForFunction(()=>testBackground.paused&&!QuizAudio.getSettings().music);
  assert.equal(await page.evaluate(()=>QuizAudio.getSettings().musicTrack),'');
  assert.deepEqual(errors,[]);
  console.log('PASS: background starts through lobby, plays for a five-minute loop, ducks during clips and stops when disabled.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
