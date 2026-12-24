// Exercise both bundled MP4 files and the publisher fallback without external traffic.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    for(const local of [false,true]){
      const host='https://tvquiz.test';
      const page=await browser.newPage();
      const errors=[],remote=[],privateFiles=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin==='https://rutube.ru'){
          remote.push(url.pathname);
          // Simulate the publisher's time messages. Do not fetch a stream in CI.
          return route.fulfill({contentType:'text/html',body:`<script>
            parent.postMessage({type:'player:ready'},'*');
            setTimeout(()=>parent.postMessage({type:'player:currentTime',data:{time:+new URLSearchParams(location.search).get('stopTime')}},'*'),120);
          </script>`});
        }
        if(url.origin!==host)return route.abort();
        if(!local&&url.pathname.includes('/music-decks/'))return route.fulfill({status:404});
        if(url.pathname.includes('private-hits'))privateFiles.push(url.pathname);
        const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
        if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});
        return route.fulfill({path:file});
      });
      await page.goto(host);
      await page.waitForSelector('.cinema-card.selected');
      await page.mouse.click(10,10);
      const stats=await page.evaluate(async local=>{
        const assert=(ok,label)=>{if(!ok)throw Error(label)};
        QuizAudio.setMusicEnabled(false);
        QuizAudio.setEffectsEnabled(false);
        phase='game';
        document.body.classList.add('standard-show');
        $('setup').style.display='none';
        $('game').style.display='block';
        $('questionStage').hidden=false;
        const seen=new Set(Object.values(RussianHits.tracks).map(t=>t.id));
        let decks=0,count=0,intros=0;
        for(const c of cinemaGames().filter(c=>/^(music-hits|music-groups|rock-legends)-/.test(c.key))){
          selectedQuiz=quizzes[c.qi];
          selectedDifficulty=quizLevels.find(l=>l.color===c.level).legacy;
          assert(makeDeck(),c.key);
          const tracks=deck.map(questionTrack).filter(Boolean);
          assert(tracks.length,c.key);
          await HitPlayer.prepare(tracks);
          decks++;
          for(const [i,q] of deck.entries()){
            if(!q.track)continue;
            const {id,before,at}=q.track;
            assert(!seen.has(id)&&/^[a-f0-9]{32}$/.test(id)&&Number.isInteger(at)&&at>=0,id);
            seen.add(id);
            count++;
            if(before)intros++;
            for(const open of [false,true]){
              const packet=hostQuestion(q,open);
              assert(!('track' in packet||'correct' in packet||'explanation' in packet),q.id);
              if(before&&!open)assert(!packet.answers,q.id);
            }
            clearTimeout(revealTimeout);
            round=i;
            lastPresentedRound=q.roundIndex;
            roundBreakActive=false;
            ask();
            if(before)assert(!answerWindowOpen&&$('answers').hidden,'early answers '+q.id);
            else {assert(answerWindowOpen,'missing answer window '+q.id);reveal()}
            const media=$('hostMedia');
            if(!local){
              const until=Date.now()+4000;
              while(!media.querySelector('iframe')&&Date.now()<until)await new Promise(r=>setTimeout(r,5));
            }
            const el=media.querySelector(local?'video':'iframe');
            assert(el&&el.src.includes(id),q.id+' player');
            if(local){
              assert(!el.muted&&el.volume>0,id);
              el.playbackRate=3;
            }else{
              const params=new URL(el.src).searchParams;
              assert(+params.get('t')===at&&+params.get('stopTime')===at+10,id);
            }
            let frames=0,last=0;
            const limit=Date.now()+10000;
            while(el.isConnected&&Date.now()<limit){
              if(local){
                frames=Math.max(frames,el.getVideoPlaybackQuality().totalVideoFrames);
                last=Math.max(last,el.currentTime);
              }
              await new Promise(resolve=>setTimeout(resolve,30));
            }
            assert(!el.isConnected&&(!before||answerWindowOpen),q.id+' stalled');
            if(local)assert(frames>=20&&last>9.2,'decode '+q.id);
            clearTimeout(revealTimeout);
            clearInterval(timer);
          }
        }
        return {decks,count,intros};
      },local);
      assert.equal(stats.decks,9);
      assert.equal(stats.count,21);
      assert(stats.intros>0&&stats.intros<stats.count);
      assert.equal(remote.length,local?0:stats.count);
      assert.deepEqual(privateFiles,[]);
      assert.deepEqual(errors,[]);
      console.log(local?'Bundled MP4':'Fallback after 404',stats);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
