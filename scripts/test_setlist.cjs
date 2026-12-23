const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const artifacts=process.env.TV_TEST_ARTIFACTS||path.join(process.env.TEMP,'tvquiz-rounds');
const qrScript=process.env.TV_TEST_QR_SCRIPT;
const decodeQR=qrScript?require(process.env.TV_TEST_QR_DECODER||'jsqr'):null;
fs.mkdirSync(artifacts,{recursive:true});
(async()=>{
 const relay=await (await import('./relay-test-server.mjs')).startRelay();
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(e,data)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.mp3')?'audio/mpeg':file.endsWith('.mp4')?'video/mp4':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.png')?'image/png':'application/octet-stream');if(file.endsWith('relay-transport.js'))data=data.toString().replace('https://tv-quiz-rooms.cleverpineapple8.chatgpt.site',relay.url);res.end(data);});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=(process.env.TV_TEST_BASE||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const context=await browser.newContext();
  context.setDefaultTimeout(15000);
  await context.route('https://unpkg.com/**',r=>r.abort());
  await context.route('https://cdnjs.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:qrScript?fs.readFileSync(qrScript,'utf8'):'window.QRCode=class {static CorrectLevel={M:0};constructor(el,options){el.dataset.url=options.text}}'}));
  const host=await context.newPage(),errors=[];host.on('pageerror',e=>errors.push(e.message));
  await host.addInitScript(()=>{document.addEventListener("play",event=>{if(event.target.closest?.("#hostMedia"))event.target.playbackRate=2},true)});
  await host.setViewportSize({width:1920,height:1080});await host.goto(base);await host.waitForSelector('.cinema-card.selected');
  await host.evaluate(()=>{QuizAudio.setMusicEnabled(false);QuizAudio.setEffectsEnabled(false)});
  const stats=await host.evaluate(async()=>{
    const seen=new Set(), sources=new Set(), result=[], prompts=new Map();
    for(const c of cinemaGames().filter(c=>!c.episode)){
      selectedQuiz=quizzes[c.qi];
      selectedDifficulty=selectedQuiz.multiQuiz||selectedQuiz.multiRound?'multi':quizLevels.find(l=>l.color===c.level).legacy;
      if(!makeDeck())throw Error('Missing deck '+c.key);
      for(const q of deck){
        const key=q.text.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
        if(prompts.has(key))throw Error('Duplicate in '+c.key+' and '+prompts.get(key)+' — '+q.text);
        prompts.set(key,c.key);
      }
      if(!deck.some(q=>q.curated))continue;
      if(deck.length!==30||new Set(deck.map(q=>q.text)).size!==30)throw Error('Repeated prompt '+c.key);
      const urls=deck.map(q=>q.media?.src).filter(Boolean);
      if(new Set(urls).size!==urls.length)throw Error('Repeated media '+c.key);
      for(const q of deck.filter(q=>q.curated)){
        seen.add(q.text);
        if(!q.explanation||q.explanation.length<42)throw Error(q.id+' explanation');
        if(q.type==='free-text'){
          for(const key of [q.correctAnswer,...q.acceptableAnswers])if(!QuizGameModel.isFreeTextCorrect(q,key))throw Error(q.id+' alias');
        }else if(new Set(q.answers).size!==4||!q.answers[q.correct])throw Error(q.id+' choices');
        if(q.media){
          const packet=hostQuestion(q,false);
          if('answers' in packet||'correct' in packet||'correctAnswer' in packet||'src' in packet.media||packet.explanation)throw Error('spoiler '+q.id);
          sources.add(q.media.src);
        }
      }
      result.push([c.key,urls.length]);
    }
    const manifest=await fetch('content/setlist.json').then(r=>r.json());
    for(const item of manifest){
      if(!sources.has(item.src))throw Error('unused '+item.src);
      const clip=document.createElement(item.src.endsWith('.mp4')?'video':'audio');
      clip.src=item.src;
      await new Promise((ok,fail)=>{clip.onloadedmetadata=ok;clip.onerror=()=>fail(Error(item.src))});
      if(Math.abs(clip.duration-item.d)>.25)throw Error('duration '+item.src);
      clip.removeAttribute('src');clip.load();
    }
    return {games:result.length,prompts:seen.size,files:manifest.length};
  });
  console.log(stats);
  await host.locator('[data-key=pop-hits-easy]').focus();await host.keyboard.press('Enter');
  await host.waitForFunction(()=>peer?.id?.startsWith('r1-')&&!document.getElementById('joinLink').hidden);
   const room=await host.evaluate(()=>peer.id),phones=[];
   let phoneUrl=base+'/join.html?host='+room;
   if(decodeQR){
    const qr=await host.locator('#qr canvas').evaluate(canvas=>({pixels:Array.from(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data),width:canvas.width,height:canvas.height}));
    const decoded=new URL(decodeQR(Uint8ClampedArray.from(qr.pixels),qr.width,qr.height).data);
    assert.equal(decoded.href,await host.locator('#joinLink').evaluate(link=>link.href));
    assert.equal(decoded.searchParams.get('host'),room);
    phoneUrl=base+'/'+decoded.pathname.split('/').pop()+decoded.search;
   }
   for(let i=0;i<2;i++){
    const phone=await context.newPage();phones.push(phone);phone.on('pageerror',e=>errors.push(e.message));await phone.setViewportSize({width:i?390:320,height:844});await phone.goto(phoneUrl);
    await phone.locator('#playerName').fill('Игрок '+i);await phone.locator('#connectBtn').click();await phone.locator('#readyBtn').waitFor({state:'visible'});await phone.locator('#readyBtn').click();
   }
   await host.waitForFunction(()=>!document.getElementById('startGame').disabled);await host.locator('#startGame').focus();await host.keyboard.press('Enter');

  await host.locator('#beginRound').waitFor();
  const jump=async i=>host.evaluate(i=>{
    clearInterval(timer);clearTimeout(revealTimeout);round=i;lastPresentedRound=deck[i].roundIndex;roundBreakActive=false;ask();
  },i);
  await jump(1);
  await host.waitForFunction(()=>$('hostMedia').querySelector('video')?.currentTime>0.2);
  assert.equal(await host.evaluate(()=>answerWindowOpen||!$('answers').hidden),false);
  for(const p of phones)assert.equal(await p.locator('.choice').count(),0);
  await host.waitForFunction(()=>answerWindowOpen);
  const position=await host.evaluate(()=>$('hostMedia').querySelector('video').currentTime);
  assert(position>=6.8&&position<7.5,'cut before walking on water, got '+position);
  assert.equal(await host.evaluate(()=>$('hostMedia').querySelector('video').paused),true);
  await host.screenshot({path:path.join(artifacts,'music-pause.png')});
  const index=await host.evaluate(()=>deck[round].correct);
  for(const [i,p] of phones.entries()){
    await p.locator('.choice').nth((index+i)%4).click();
  }
  await host.waitForFunction(()=>$('answers').dataset.revealed==='1'&&$('hostMedia').querySelector('video').currentTime>9);
  assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),[1,0]);
  assert.match(await host.locator('#explanation').textContent(),/кеды/);
  assert.equal(await host.evaluate(()=>answerWindowOpen),false);
  await host.screenshot({path:path.join(artifacts,'music-reveal.png')});
  await host.waitForFunction(()=>round===2);
  await jump(10);
  await host.waitForFunction(()=>answerWindowOpen);
  await phones[0].locator('#wagerCheckbox').check();
  for(const [i,p] of phones.entries()){
    await p.locator('#freeAnswer').fill(i?'Другой сериал':'  БУМАЖНЫЙ   ДОМ  ');
    await p.locator('#sendFreeAnswer').click();
  }
  await host.waitForFunction(()=>$('answers').dataset.revealed==='1');
  assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),[3,0]);
  await host.route('**/07.mp3',r=>r.abort());
  await jump(11);await host.locator('#skipQuestionMediaBtn').click();
  assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),[3,0]);
  assert.deepEqual(errors,[]);
  console.log('PASS: prompts, sources, hidden options, clip payoff, two clients, answer aliases, wager and failed media');
 }finally{await browser.close();server.close();await relay.close()}
})().catch(err=>{console.error(err);process.exit(1)});
