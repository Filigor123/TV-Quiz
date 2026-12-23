const { chromium }=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const out=process.env.TV_TEST_ARTIFACTS||path.join(process.env.TEMP,'tvquiz-editorial');
const pack=require('../content/editorial/season-01.json');
const qrScript=process.env.TV_TEST_QR_SCRIPT;
const decode=qrScript?require(process.env.TV_TEST_QR_DECODER||'jsqr'):null;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const relay=await(await import('./relay-test-server.mjs')).startRelay();
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.mp4':'video/mp4','.m4a':'audio/mp4'};
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(err,data)=>{if(err)return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');if(file.endsWith('relay-transport.js'))data=data.toString().replace('https://tv-quiz-rooms.cleverpineapple8.chatgpt.site',relay.url);res.end(data)})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});
  await ctx.route('https://unpkg.com/**',r=>r.abort());await ctx.route('https://cdnjs.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:qrScript?fs.readFileSync(qrScript,'utf8'):'window.QRCode=class {static CorrectLevel={M:0};constructor(el,options){el.dataset.url=options.text}}'}));
  const host=await ctx.newPage(),errors=[];host.on('pageerror',err=>errors.push(err.message));
  await host.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;window.editorialPlayed=[];window.editorialTones=[];
   HTMLMediaElement.prototype.play=function(){if(this.src.includes('/editorial/voice/'))this.playbackRate=4;this.addEventListener('ended',()=>window.editorialPlayed.push(this.src),{once:true});return play.call(this)};
   const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(when,...args){window.editorialTones.push({when,frequency:this.frequency.value});return start.call(this,when,...args)};
  });
  await host.goto(base);await host.waitForFunction(()=>document.querySelectorAll('.cinema-card[data-episode]').length===4&&document.activeElement.matches('.cinema-card'));
  assert.equal(await host.locator('#cinemaTitle').textContent(),'Кассета без подписи');
  // Every original editorial question is preserved, and all public question packets omit private keys.
  const validation=await host.evaluate(async()=>{const result=[];for(const id of ['garage','tape','orbit']){await QuizEpisode.load(id);const deck=QuizEpisode.deck();result.push({id,questions:deck.map(q=>({id:q.id,text:q.text,answers:q.answers,visual:q.visual,clicks:q.clicksMs,correct:q.correct,correctAnswer:q.correctAnswer,value:q.correctValue,type:q.sourceType,exact:q.numericInput,public:QuizEpisode.publicQuestion(q,true)}))})}return result});
  for(const entry of validation){const source=pack.episodes.find(e=>e.id===entry.id).rounds.flatMap(r=>r.questions);assert.equal(entry.questions.length,30);entry.questions.forEach((q,i)=>{const original=source[i];assert.equal(q.id,original.id);assert.equal(q.text,original.text);assert.deepEqual(q.answers,original.answers);assert.equal(q.visual,original.visual);assert.deepEqual(q.clicks,original.clicksMs);assert.equal(q.correct,original.correct);assert.equal(q.value,original.correctValue);if(original.type==='number')assert.equal(q.correctAnswer,original.correctValue);else assert.equal(q.correctAnswer,original.correctAnswer);for(const field of ['correct','correctAnswer','correctValue','acceptableAnswers','explanation','visual','clicksMs','sourceIndex','source','scene','theme','cut','recording','afterCut'])assert(!Object.hasOwn(q.public,field),field)})}
  console.log('PASS all 90 original questions, keys, order, TV clues and private fields');
  // Restore normal launch by selecting the episode from the remote control.
  async function open(id){
   await host.locator('[data-episode="'+id+'"]').focus();
   await host.waitForFunction(id=>document.activeElement.dataset.episode===id,id);
   await host.screenshot({path:path.join(out,id+'-poster.png')});await host.keyboard.press('Enter');
   await host.waitForFunction(()=>peer?.id?.startsWith('r1-')&&!$('joinLink').hidden);
   const room=await host.evaluate(()=>peer.id);let link=base+'/join.html?host='+room;
   if(decode){const qr=await host.locator('#qr canvas').evaluate(canvas=>({pixels:Array.from(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data),w:canvas.width,h:canvas.height}));const decoded=decode(Uint8ClampedArray.from(qr.pixels),qr.w,qr.h);assert(decoded);assert.equal(new URL(decoded.data).searchParams.get('host'),room);assert.equal(decoded.data,await host.locator('#joinLink').evaluate(el=>el.href));}
   const phones=[];
   for(let i=0;i<2;i++){const p=await ctx.newPage();phones.push(p);p.on('pageerror',err=>errors.push(err.message));await p.setViewportSize({width:i===0?390:320,height:844});await p.goto(link);await p.locator('#playerName').fill('Игрок '+i);await p.locator('#connectBtn').click();await p.locator('#readyBtn').click();}
   await host.bringToFront();await host.waitForFunction(()=>roster().length===2&&!$('startGame').disabled);
   await host.screenshot({path:path.join(out,id+'-lobby.png')});await host.locator('#startGame').focus();await host.keyboard.press('Enter');return phones;
  }
  async function beginRoundIfNeeded(q){if(q.roundQuestionNumber===1){await host.locator('#beginRound').waitFor({state:'visible'});assert((await host.locator('#roundHeading').textContent()).includes(q.roundTitle));await host.locator('#beginRound').focus();await host.keyboard.press('Enter')}}
  async function answer(q,phones,expected,wrong=false){
   await host.waitForFunction(()=>answerWindowOpen||!$('skipQuestionMediaBtn').hidden,null,{timeout:45000});
   assert(await host.evaluate(()=>answerWindowOpen),'media failed '+q.id);
   if(q.visual){assert(await host.locator('.editorial-clue').isVisible());if(q.id==='tape-30')assert.equal(await host.locator('.editorial-reverse').textContent(),'ОЛАЧАН');}
   for(const p of phones)await p.waitForFunction(text=>currentQuestion?.text===text&&currentQuestion.answerOpen,q.text);
   for(const [index,p] of phones.entries()){
    if(q.type==='free-text'){
     assert.equal(await p.locator('#freeAnswer').getAttribute('inputmode'),q.numericInput?'numeric':'text');
     await p.locator('#freeAnswer').fill(wrong&&index===1?'0'+q.correctAnswer:q.correctAnswer);await p.locator('#sendFreeAnswer').click();
    }else await p.locator('.choice').nth(wrong&&index===1?(q.correct+1)%q.answers.length:q.correct).click();
   }
   await host.waitForFunction(()=>roster().every(p=>p.answer!==null));
   assert(await host.evaluate(()=>answerWindowOpen));
   if(q.answers?.length) for(const p of phones){
     assert.equal(await p.locator('.choice.chosen').count(),1);
     assert.equal(await p.locator('.choice.correct,.choice.wrong').count(),0);
   }
   if(q.clicksMs){const tones=await host.evaluate(n=>window.editorialTones.slice(-n),q.clicksMs.length);assert.equal(tones.length,q.clicksMs.length);assert.deepEqual(tones.map(t=>Math.round((t.when-tones[0].when)*1000)),q.clicksMs);if(q.id==='tape-13')assert(tones[0].frequency<tones[1].frequency);else assert(tones.every(t=>t.frequency===tones[0].frequency));}
   if(q.cut||q.recording||q.visual||q.clicksMs||q.roundQuestionNumber===1){await host.screenshot({path:path.join(out,q.id+'-question.png')});await phones[1].screenshot({path:path.join(out,q.id+'-phone.png')});}
   if(q.id==='garage-6'){await host.keyboard.press('Escape');await host.locator('#resumeEpisode').waitFor();await host.keyboard.press('Enter');await phones[0].waitForFunction(()=>currentQuestion?.answerOpen&&answered)}
   await host.evaluate(()=>{episodeDeadline=Date.now()});await host.waitForFunction(()=>$('answers').dataset.revealed==='1');
   expected[0]+=1;expected[1]+=wrong?0:1;assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),expected);
   if(q.cut||q.recording||q.visual||q.clicksMs||q.roundQuestionNumber===1)await host.screenshot({path:path.join(out,q.id+'-reveal.png')});
   console.log('PASS',q.id);
  }
  if(process.env.TV_EDITORIAL_TARGET_ONLY==='1'){
   const phones=await open('garage');
   await host.locator('#beginRound').waitFor({state:'visible'});
   await host.route('**/service.mp4',r=>r.abort());
   await host.evaluate(()=>{round=1;lastPresentedRound=0;roundBreakActive=false;ask()});
   await host.locator('#continueQuestionBtn').waitFor({state:'visible',timeout:45000});
   assert.deepEqual(await host.evaluate(()=>roster().map(p=>[p.score,p.wagerUsed,p.answer])),[[0,false,null],[0,false,null]]);
   await host.unroute('**/service.mp4');
   await host.locator('#continueQuestionBtn').click();
   await host.waitForFunction(()=>answerWindowOpen,null,{timeout:45000});
   assert(await host.evaluate(()=>document.querySelector('#episodeScene video').ended));
   await host.evaluate(()=>{clearInterval(timer);round=10;ask()});
   for(const p of phones){await p.locator('#roundWait').waitFor();assert.equal(await p.locator('.choice').count(),0)}
   await host.evaluate(()=>{round=12;lastPresentedRound=1;roundBreakActive=false;ask()});
   for(const [i,p] of phones.entries()){
    await p.waitForFunction(()=>currentQuestion?.answerOpen&&currentQuestion.numericInput);
    await p.locator('#wagerCheckbox').check();await p.locator('#freeAnswer').fill(i===0?'6':'4');await p.locator('#sendFreeAnswer').click();
   }
   await host.waitForFunction(()=>roster().every(p=>p.answer!==null));
   await host.evaluate(()=>episodeDeadline=Date.now());await host.waitForFunction(()=>$('answers').dataset.revealed==='1');
   assert.deepEqual(await host.evaluate(()=>roster().map(p=>[p.score,p.wagerUsed])),[[2,true],[-1,true]]);
   assert.deepEqual(errors,[]);console.log('PASS video retry, phone reset and numeric wagers +2/-1');return;
  }
  if(process.env.TV_CUTS==='1'){
   await host.evaluate(()=>QuizEpisode.setNarration(false));
   const phones=await open('garage');
   await host.locator('#beginRound').waitFor();
   const expected=[0,0];
   for(const id of ['garage','tape','orbit','remember-case-01']){
    const cases=await host.evaluate(async id=>{
     clearTimeout(revealTimeout);clearInterval(timer);QuizEpisode.stop();
     await QuizEpisode.load(id);buildEpisodeDeck();
     return deck.map((q,i)=>({q,i})).filter(({q})=>q.cut||q.recording);
    },id);
    assert(cases.length&&cases[0].i<=2);
    for(const {q,i} of cases){
     await host.evaluate(i=>{clearTimeout(revealTimeout);clearInterval(timer);QuizEpisode.stop();round=i;lastPresentedRound=deck[i].roundIndex;roundBreakActive=false;ask()},i);
     if(q.cut){
      await host.waitForFunction(()=>{const v=document.querySelector('#episodeScene video');return v&&!v.paused&&v.currentTime>0});
      assert(!await host.evaluate(()=>answerWindowOpen));
      for(const p of phones)assert.equal(await p.locator('.choice').count(),0);
     }
     await answer(q,phones,expected,true);
     assert(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+q.id);
     assert(await host.evaluate(src=>window.editorialPlayed.some(s=>s.endsWith(src)),q.cut||q.recording));
     if(q.afterCut)await host.waitForFunction(src=>window.editorialPlayed.some(s=>s.endsWith(src)),q.afterCut);
    }
   }
   assert.deepEqual(errors,[]);console.log('PASS all cuts, reveal, two phones and scoring');return;
  }
  const garage=await open('garage'),expected=[0,0];
  for(let i=0;i<30;i++){
   await host.waitForFunction(i=>round===i,i,{timeout:20000});const q=await host.evaluate(i=>deck[i],i);
   await beginRoundIfNeeded(q);await answer(q,garage,expected,q.id==='garage-6'||q.id==='garage-30');
  }
  await host.waitForFunction(()=>phase==='results');assert.equal(await host.locator('#episodeOutro').textContent(),pack.episodes[0].outro);assert.deepEqual(expected,[30,28]);await host.screenshot({path:path.join(out,'garage-results.png')});console.log('PASS full garage, 30:28');
  for(const phone of garage)await phone.close();
  await host.locator('#results button').filter({hasText:'К каталогу'}).click();await host.waitForFunction(()=>document.querySelectorAll('.cinema-card[data-episode]').length===4&&document.activeElement.matches('.cinema-card'));
  // Additional prepared sets use the same flow. Jump only to particular editorial acceptance cases after opening the normal room.
  for(const [id,indices] of [['tape',[0,2,7,12,15,19,26,27,29]],['orbit',[0,1,5,12,29]]]){
   const phones=await open(id);const score=[0,0];
   for(const index of indices){
    const q=await host.evaluate(i=>deck[i],index);
    if(index===0)await beginRoundIfNeeded(q);
    else await host.evaluate(i=>{clearTimeout(revealTimeout);clearInterval(timer);QuizEpisode.stop();round=i;lastPresentedRound=deck[i].roundIndex;roundBreakActive=false;ask()},index);
    await answer(q,phones,score,q.id==='orbit-30'||q.id==='tape-8');
   }
   await host.waitForFunction(()=>phase==='results');assert.equal(await host.locator('#episodeOutro').textContent(),pack.episodes.find(e=>e.id===id).outro);for(const phone of phones)await phone.close();
   await host.locator('#results button').filter({hasText:'К каталогу'}).click();await host.waitForFunction(()=>document.querySelectorAll('.cinema-card[data-episode]').length===4&&document.activeElement.matches('.cinema-card'));
  }
  await host.locator('[data-episode=remember-case-01]').focus();  await host.keyboard.press('Enter');await host.waitForFunction(()=>peer?.id&&!$('joinLink').hidden);assert.equal(await host.evaluate(()=>deck[0].episodeId),'remember-case-01');assert.equal(await host.evaluate(()=>deck.length),30);await host.keyboard.press('Escape');await host.locator('.cinema-card.selected').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);console.log('PASS suitcase available, no browser exceptions, all editorial acceptance cases');
 }finally{await browser.close();server.close();await relay.close()}
})().catch(err=>{console.error(err);process.exit(1)});
