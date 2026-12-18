const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const out = process.env.TV_TEST_ARTIFACTS || path.join(process.env.TEMP, 'tvquiz-episode');
const pilot = process.env.TV_EPISODE_PILOT === '1';
const recordOnly=process.env.TV_EPISODE_RECORD_ONLY==='1';
const qrScript = process.env.TV_TEST_QR_SCRIPT;
const qrDecoder = qrScript ? require(process.env.TV_TEST_QR_DECODER || 'jsqr') : null;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const relay = await (await import('./relay-test-server.mjs')).startRelay();
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + (req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end();
      const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.mp4':'video/mp4', '.m4a':'audio/mp4' };
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      if (file.endsWith('relay-transport.js')) data = data.toString().replace('https://tv-quiz-rooms.cleverpineapple8.chatgpt.site', relay.url);
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel:'msedge', headless:true });
  try {
    const ctx = await browser.newContext({ viewport:{ width:1920, height:1080 }, reducedMotion:'no-preference' });
    await ctx.route('https://unpkg.com/**', route => route.abort());
    await ctx.route('https://cdnjs.cloudflare.com/**', route => route.fulfill({ contentType:'text/javascript', body:qrScript ? fs.readFileSync(qrScript,'utf8') : 'window.QRCode=class {static CorrectLevel={M:0};constructor(el,options){el.dataset.url=options.text}}' }));
    const host = await ctx.newPage();
    // Speed up narration only. Evidence clips and the measured interval run in real time.
    await host.addInitScript(() => {
      const nativePlay = HTMLMediaElement.prototype.play;
      window.episodePlayed = [];
      HTMLMediaElement.prototype.play = function(){
        if(this.src.includes('/voice/'))this.playbackRate=3;
        this.addEventListener('ended',()=>window.episodePlayed.push(this.src),{once:true});
        return nativePlay.call(this);
      };
    });
    const errors = [];
    host.on('pageerror', err => errors.push(err.message));
    await host.goto(base + (pilot ? '/?episodePilot' : '/'));
    await host.waitForFunction(() => document.activeElement.id === 'playEpisode');
    await host.screenshot({path:path.join(out,'poster.png')});
    await host.keyboard.press('Enter');
    await host.waitForFunction(() => peer?.id?.startsWith('r1-') && !$('joinLink').hidden);
    const room = await host.evaluate(() => peer.id);
    let link = base + '/join.html?host=' + room;
    if(qrDecoder){
      const qr=await host.locator('#qr canvas').evaluate(canvas=>({pixels:Array.from(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data),width:canvas.width,height:canvas.height}));
      const decoded=qrDecoder(Uint8ClampedArray.from(qr.pixels),qr.width,qr.height);
      assert(decoded,'QR must decode');
      assert.equal(decoded.data,await host.locator('#joinLink').evaluate(el=>el.href));
      const url=new URL(decoded.data);assert.equal(url.searchParams.get('host'),room);
      link=base+'/'+url.pathname.split('/').pop()+url.search;
    }
    const phones = [];
    for (let i=0; i<2; i++) {
      const p = await ctx.newPage(); phones.push(p);
      p.on('pageerror', err => errors.push(err.message));
      await p.setViewportSize({width:390,height:844});
      await p.goto(link);
      await p.locator('#playerName').fill('Игрок '+i);
      await p.locator('#connectBtn').click();
      await p.locator('#readyBtn').click();
    }
    await host.bringToFront();
    await host.waitForFunction(() => !$('startGame').disabled);
    if(process.env.TV_EPISODE_QR_ONLY==='1'){
      assert(qrDecoder,'A real QR library and decoder are required for this check');
      assert.equal(await host.evaluate(()=>roster().length),2);
      await host.screenshot({path:path.join(out,'lobby-qr.png')});
      console.log('PASS actual QR decoded to room ID; two mobile clients joined and ready');return;
    }
    await host.locator('#startGame').focus();
    await host.keyboard.press('Enter');
    const count = await host.evaluate(() => deck.length);
    assert.equal(count, pilot ? 6 : 30);
    let completed=0, skipped=0, expected=0;
    let recording=false,recordingTask=null;
    async function record(){
      const directory=path.join(out,'interaction-frames');fs.mkdirSync(directory,{recursive:true});let frame=0;
      while(recording){const name=String(frame++).padStart(3,'0')+'.png';await Promise.all([host.screenshot({path:path.join(directory,'host-'+name)}),phones[0].screenshot({path:path.join(directory,'phone-'+name)})]);await new Promise(r=>setTimeout(r,350));}
    }
    for (let i=0;i<count;i++) {
      await host.waitForFunction(i=>round===i,i,{timeout:60000});
      const q = await host.evaluate(i => deck[i],i);
      if (q.roundQuestionNumber===1) {
        await host.locator('#beginRound').waitFor({state:'visible'});
        await host.locator('#beginRound').focus(); await host.keyboard.press('Enter');
      }
      await host.waitForFunction(() => answerWindowOpen || !$('skipQuestionMediaBtn').hidden, null, {timeout:60000});
      const unavailable=await host.evaluate(() => !answerWindowOpen);
      if(recordOnly&&!unavailable){recording=true;recordingTask=record();await host.waitForTimeout(1500)}
      if (unavailable) {
        skipped++;
        await host.evaluate(() => QuizEpisode.prepareScene(deck[round],'question'));
        await host.screenshot({path:path.join(out,`scene-${q.n}-question.png`)});
        await host.locator('#skipQuestionMediaBtn').click();
        await host.evaluate(() => QuizEpisode.prepareScene(deck[round],'reveal'));
        await host.screenshot({path:path.join(out,`scene-${q.n}-reveal.png`)});
      } else {
        const publicData=await host.evaluate(() => QuizEpisode.publicQuestion(deck[round],true));
        for (const key of ['correct','correctAnswer','acceptableAnswers','scene','source','factId','id','targetMs']) assert(!Object.hasOwn(publicData,key));
        for (const p of phones) await p.waitForFunction(text => currentQuestion?.text===text && currentQuestion.answerOpen,q.text);
        if(q.n===4){await host.keyboard.press('Escape');await host.locator('#resumeEpisode').waitFor({state:'visible'});await phones[0].waitForFunction(()=>document.getElementById('phoneTimer').textContent==='Пауза');await host.keyboard.press('Enter');for(const p of phones)await p.waitForFunction(()=>currentQuestion?.answerOpen);}
        const measured=await host.evaluate(()=>deck[round].correctValue);
        if (q.n===13) for(const p of phones) await p.locator('#wagerCheckbox').check();
        for(const p of phones){
          if(q.type==='free-text'){await p.locator('#freeAnswer').fill(q.n===13?'0:25':q.correctAnswer);await p.locator('#sendFreeAnswer').click()}
          else if(q.type==='closest'){await p.locator('#closestValue').fill(measured);await p.locator('#submitClosest').click()}
          else await p.locator('.choice').nth(q.correct).click();
        }
        await host.waitForFunction(()=>roster().every(p=>p.answer!==null));
        if(q.n===13){
          await phones[0].screenshot({path:path.join(out,'phone.png')});
          const before=await host.evaluate(()=>roster().map(p=>[p.id,p.score,p.answer,p.wagerUsed]));
          await phones[0].reload();await phones[0].locator('#playerName').fill('Игрок 0');await phones[0].locator('#connectBtn').click();
          await phones[0].locator('#answerMessage').filter({hasText:'Ответ принят'}).waitFor();
          assert.deepEqual(await host.evaluate(()=>roster().map(p=>[p.id,p.score,p.answer,p.wagerUsed])),before);
          await phones[0].evaluate(()=>send({type:'answer',attempt:currentQuestion.attempt,answer:'неверно',wager:true}));
          assert.deepEqual(await host.evaluate(()=>roster().map(p=>[p.id,p.score,p.answer,p.wagerUsed])),before);
        }
        assert.equal(await host.evaluate(()=>answerWindowOpen),true);
        if(recordOnly)await host.waitForTimeout(1250);
        await host.screenshot({path:path.join(out,`scene-${q.n}-question.png`)});
        await host.evaluate(()=>{episodeDeadline=Date.now();});
        await host.waitForFunction(()=>$('answers').dataset.revealed==='1');
        expected+=q.n===13?2:1;completed++;
        await host.screenshot({path:path.join(out,`scene-${q.n}-reveal.png`)});
        assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),[expected,expected]);
      }
      if(q.n===30){
        await host.waitForFunction(()=>document.getElementById('episodeScene').dataset.state==='reveal');
        await host.screenshot({path:path.join(out,'finale.png')});
        await host.screenshot({path:path.join(out,'scene-30-reveal.png')});
      }
      console.log(unavailable?'SKIP':'PASS',q.n);
      if(recordOnly){await host.waitForTimeout(2500);recording=false;await recordingTask;console.log('PASS recorded host and mobile interaction');return;}
      await host.waitForFunction(i=>round>i||phase==='results',i,{timeout:60000});
    }
    await host.waitForFunction(()=>phase==='results');
    assert.deepEqual(await host.evaluate(()=>roster().map(p=>p.score)),[expected,expected]);
    assert.deepEqual(errors,[]);
    assert.equal(skipped,0,'All mandatory media must play');
    const played=await host.evaluate(()=>episodePlayed);
    if(!pilot){
      for(const src of ['coconut.mp4','square.mp4','finale.mp4']) assert(played.some(url=>url.endsWith(src)),src+' did not finish');
      assert.equal(played.filter(url=>url.includes('/voice/')).length,69,'all narration clips finished');
    }
    await host.screenshot({path:path.join(out,'results.png')}); if(pilot){await host.goto(base);await host.keyboard.press('ArrowDown');await host.keyboard.press('Enter');await host.locator('.catalog-card:not(:disabled)').first().waitFor();await host.keyboard.press('Escape');await host.locator('#playEpisode').waitFor();await host.setViewportSize({width:3840,height:2160});await host.screenshot({path:path.join(out,'poster-4k.png')});}
    console.log(`PASS ${completed} scored, ${skipped} skipped, two clients ${expected}:${expected}`);
  } finally { await browser.close(); server.close(); await relay.close(); }
})().catch(err=>{console.error(err);process.exit(1)});
