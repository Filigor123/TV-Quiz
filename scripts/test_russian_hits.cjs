const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const artifacts=process.env.TV_TEST_ARTIFACTS||path.join(process.env.TEMP,'tvquiz-rounds');
fs.mkdirSync(artifacts,{recursive:true});
(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(err,buf)=>{
   if(err)return res.writeHead(404).end();
   const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.mp4':'video/mp4','.mp3':'audio/mpeg'};
   res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(buf);
  });
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  p.setDefaultTimeout(11000);
  p.on('pageerror',e=>errors.push(e.message));
  // Mock only the publisher's iframe. No assertion here implies the live CDN will play.
  await p.route('https://**',r=>r.request().url().startsWith('https://rutube.ru/play/embed/')?
    r.fulfill({contentType:'text/html',body:'<script>parent.postMessage(JSON.stringify({type:"player:ready"}),"*")</script>'}):r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port);
  await p.waitForSelector('.cinema-card.selected');
  await p.evaluate(()=>{
   QuizAudio.setMusicEnabled(false);QuizAudio.setEffectsEnabled(false);
   selectedQuiz=RussianHits.card;selectedDifficulty='multi';makeDeck();
   if(deck.length!==30||Object.keys(RussianHits.tracks).length!==15)throw Error('wrong episode');
   for(const q of deck){
    const packet=hostQuestion(q,false);
    if(packet.correctAnswer||packet.explanation||packet.correct!==undefined||hasIntro(q)&&packet.answers)throw Error(q.id);
   }
   phase='game';document.body.classList.add('standard-show');
   $('setup').style.display='none';$('game').style.display='block';$('questionStage').hidden=false;
   window.jumpTo=i=>{clearTimeout(revealTimeout);round=i;lastPresentedRound=deck[i].roundIndex;roundBreakActive=false;ask()};
   jumpTo(0);
  });
  const player=p.locator('#hostMedia iframe');
  await player.waitFor();
  assert.equal(await p.evaluate(()=>answerWindowOpen||!$('answers').hidden),false);
  const url=new URL(await player.getAttribute('src'));
  assert.equal(+url.searchParams.get('stopTime')-Number(url.searchParams.get('t')),10);
  await p.evaluate(()=>window.postMessage({type:'player:currentTime',data:{time:500}},'*'));
  assert.equal(await player.count(),1);
  await p.frameLocator('#hostMedia iframe').locator('body').evaluate(()=>parent.postMessage(JSON.stringify({type:'player:currentTime',data:{time:59}}),'*'));
  await p.waitForFunction(()=>answerWindowOpen&&!$('answers').hidden);
  assert.equal(await player.count(),0);
  await p.screenshot({path:path.join(artifacts,'ru-hits.png')});
  await p.evaluate(()=>jumpTo(2));
  assert.equal(await player.count(),0);
  await p.evaluate(()=>{reveal();reveal()});await player.waitFor();
  await p.locator('#skipQuestionMediaBtn').click();
  await p.waitForFunction(()=>round===3&&answerWindowOpen);
  await p.evaluate(()=>jumpTo(4));await player.waitFor();
  await p.waitForFunction(()=>answerWindowOpen&&!$('answers').hidden);
  assert.equal(await player.count(),0);
  await p.evaluate(()=>{
   for(const level of ['Лёгкий','Средний','Сложный']){
    selectedQuiz=quizzes.find(q=>q.id==='visual-logic');selectedDifficulty=level;makeDeck();
    const logic=new Set(deck.map(q=>q.text));
    if(logic.size!==30)throw Error('logic repeated');
    for(const q of deck.slice(0,10)){
     const {size,cells}=q.board;
     if(new Set(cells).size!==size*size||new Set(q.answers).size!==4)throw Error(q.id);
    }
    selectedQuiz=quizzes.find(q=>q.id==='logic-numbers');makeDeck();
    if(deck.some(q=>logic.has(q.text)))throw Error('shared logic');
   }
   selectedQuiz=quizzes.find(q=>q.id==='visual-logic');makeDeck();jumpTo(0);
  });
  await p.locator('#hostMedia span').first().waitFor();
  await p.screenshot({path:path.join(artifacts,'field.png')});
  for(const [id,level,i] of [['music-groups','Лёгкий',3],['music-groups','Средний',4],['music-hits','Сложный',5],['pop-hits','Средний',3]]){
   await p.evaluate(([id,level,i])=>{
    selectedQuiz=quizzes.find(q=>q.id===id);selectedDifficulty=level;makeDeck();jumpTo(i);
    const media=$('hostMedia').querySelector('video,audio');media.playbackRate=3;
   },[id,level,i]);
   await p.waitForFunction(()=>answerWindowOpen);
   assert.equal(await p.evaluate(()=>!!deck[round].mediaLoadFailed),false);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: intro, post-answer, skip, timeout, board, 4 offline clips');
 }finally{await b.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
