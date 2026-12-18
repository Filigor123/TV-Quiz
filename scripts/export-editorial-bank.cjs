// Read-only export of the actual catalogue. Run only on a trusted checkout.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const ctx = vm.createContext({}, {codeGeneration: {strings:false, wasm:false}});
const run = (js, filename) => vm.runInContext(js, ctx, {filename, timeout:5000});
run('window = globalThis', 'globals');
for (const name of [
  "questions.js",
  "game-model.js",
  "slang-quiz.js",
  "scrambled-words.js",
  "audio-quiz.js",
  "facts-quiz.js",
  "media-preview-quiz.js",
  "closest-quiz.js",
  "catalog-collections.js",
  "question-review.js",
  "finale-extras.js",
  "bank-supplements.js",
  "licensed-media.js",
  "written-questions.js",
  "expert-questions.js",
  "round-plans.js"
]) run(read(name), name);

function section(start, stop) {
  const pos = html.indexOf(start), end = html.indexOf(stop, pos + start.length);
  assert(pos >= 0 && end > pos, 'Catalogue changed. Check ' + start);
  return html.slice(pos, end);
}
run(section('const topics=', 'function showStep') +
    section('const quizLevels=', 'function catalogArtwork'), 'catalogue');
const cards = JSON.parse(run(`JSON.stringify(shelves.flatMap(shelf =>
  catalogEntries(shelf).map(({q, level}) => {
    const plan = quizPlan(q, level.legacy), counts = QuizRoundPlans.counts(plan);
    const playable = !q.media && counts.length === 3 && counts.every(n => n > 0);
    const rounds = playable ? QuizRoundPlans.select(plan).map((questions, i) =>
      questions.map(item => ({...item, type:item.type || plan[i].type || 'choice'}))) : [];
    return {family:q.id, title:q.title, level:level.label, key:q.id + '/' + level.color,
      category:q.category, playable, counts, rounds};
  })))`, 'select'));
const normalize = x => String(x ?? '').toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ');
const answer = q => q.correctAnswer ?? q.correctValue ?? q.answers?.[q.correct];
const signature = q => JSON.stringify([normalize(q.text), q.media?.src || '', normalize(answer(q))]);
const hash = q => createHash('sha256').update(signature(q)).digest('hex').slice(0,20);
const pilot = JSON.parse(read('episodes/remember-case-01/episode.json')).rounds.flatMap(r => r.questions);
const reserved = new Set(pilot.flatMap(q => q.scene.audio || []));
const byKey = new Map(), groups = new Map(), positions = [];
for (const {rounds, ...card} of cards) {
  assert(!byKey.has(card.key), card.key);
  const keys = [];
  if (card.playable) assert.deepEqual(rounds.map(r => r.length), card.counts);
  rounds.forEach((items, r) => items.forEach((q, i) => {
    const id = hash(q), ref = card.key + '/' + (keys.length+1);
    keys.push(id);
    const src = q.media?.src;
    const flags = [];
    if (!q.id) flags.push('missing-id');
    if (!q.explanation?.trim()) flags.push('check-reveal');
    if (q.type === 'free-text' && !q.acceptableAnswers?.length) flags.push('check-aliases');
    if (reserved.has(src)) flags.push('pilot-audio');
    if (q.media && !src) flags.push('missing-path');
    if (!src && /слушай|прослуш|в записи|на фото|в этом фрагменте|на снимке|на изображении/i.test(q.text))
      flags.push('check-cue');
    if (answer(q) == null || !q.text?.trim()) flags.push('check-key');
    if (!groups.has(id)) groups.set(id, {id, sample:q, refs:[]});
    const group = groups.get(id);
    assert.equal(signature(group.sample),signature(q));
    group.refs.push(ref);
    positions.push({ref, round:r+1, number:i+1, id, type:q.type, format:q.format || q.media?.type || q.type,
      media:q.media?.type || 'none', flags, question:q});
  }));
  byKey.set(card.key, {...card, keys});
}
const repeatedTails = [];
for (const card of byKey.values()) {
  if (card.level !== 'Лёгкий' || card.keys.length !== 30) continue;
  const tail = card.keys.slice(10).join(',');
  if (['medium','hard'].every(level =>
    byKey.get(card.family+'/'+level)?.keys.slice(10).join(',') === tail)) repeatedTails.push(card.family);
}
const tally = list => list.reduce((out,k) => {out[k]=(out[k]||0)+1;return out;}, {});
const summary = {cards:cards.length, playable:cards.filter(c=>c.playable).length,
  slots:positions.length, signatures:groups.size, repeatSlots:positions.length-groups.size,
  media:tally(positions.map(p=>p.media)), flags:tally(positions.flatMap(p=>p.flags)), repeatedTails};
const bank = {summary, catalogue:[...byKey.values()], groups:[...groups.values()].map(({id, refs}) =>
  ({id, refs})), positions};
const mode = process.argv[2] || 'summary';
if (mode === 'bank') process.stdout.write(JSON.stringify(bank,null,2)+'\n');
else if (mode === 'summary') console.log(JSON.stringify(summary,null,2));
else if (mode === 'drafts') {
  const plan = JSON.parse(read('content/editorial-selection.json'));
  const unique = new Set(), sources = new Set(), media = new Set(), ids = new Set();
  const lookup = new Map(positions.map(p=>[p.ref,p]));
  const drafts = plan.map(({rounds, ...episode}) => {
    assert.equal(rounds.length,3);
    return {...episode, status:'editorial-draft', rounds:rounds.map(({title, picks},r) => {
      assert.equal(picks.length,10);
      return {title, roundIndex:r, allowWager:r===1, questions:picks.map(({ref, fingerprint, replace, ...notes},i) => {
        const original = lookup.get(ref);
        assert.equal(original?.id, fingerprint,'Review source change at '+ref);
        assert(!sources.has(fingerprint),ref);
        sources.add(fingerprint);
        const q = replace || original.question;
        const id = episode.id+'-'+String(10*r+i+1).padStart(2,'0');
        const src = q.media?.src;
        assert(!ids.has(id) && !unique.has(signature(q)),id);
        ids.add(id);
        unique.add(signature(q));
        assert(q.text && answer(q) != null && q.explanation,id);
        if (q.type === 'free-text') assert(q.correctAnswer,id);
        else if (q.type === 'closest') assert(q.correctValue != null,id);
        else assert(Number.isInteger(q.correct) && q.answers?.[q.correct] && new Set(q.answers).size===q.answers.length,id);
        if (src) {
          assert(!reserved.has(src) && !media.has(src),src);
          media.add(src);
        }
        const type = ['closest','free-text'].includes(q.type) ? q.type : 'choice';
        return {...q, ...notes, type, originalType:q.type, id, n:10*r+i+1, sourceRef:ref, sourceId:original.question.id || null,
          sourceFingerprint:fingerprint, rewritten:!!replace};
      })};
    })};
  });
  process.stdout.write(JSON.stringify(drafts,null,2)+'\n');
} else throw Error('Use summary, bank or drafts');
