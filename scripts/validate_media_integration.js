const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const window = {};
const context = vm.createContext({ window });
for (const file of ['media-preview-quiz.js','game-model.js']) vm.runInContext(read(file).toString(),context);

const quiz = window.QUIZ_MEDIA_PREVIEW;
const model = window.QuizGameModel;
const knownAssets = new Map(
  ['content/licensed-media.json','content/verified-sounds.json']
    .flatMap(file=>JSON.parse(read(file).toString()))
    .map(record=>[record.file,record])
);
const creditedFiles = new Set([
  'assets/licensed/cinema-still-01.jpg','assets/licensed/cinema-still-02.webp',
  'assets/licensed/car-01.webp','assets/licensed/planet-01.webp',
  'assets/licensed/location-01.webp','assets/licensed/auto-part-01.webp',
  'assets/licensed/v03.mp4','assets/licensed/v04.mp4','assets/licensed/v05.mp4','assets/licensed/v06.mp4',
  'assets/licensed/a03.mp3','assets/licensed/a04.mp3','assets/licensed/a05.mp3',
  'assets/quiz-media/geo-02.jpg','assets/quiz-media/geo-03.jpg','assets/quiz-media/geo-06.jpg',
  'assets/quiz-media/science-i01.jpg','assets/quiz-media/closest-count.webp'
]);

assert.equal(quiz.previewOnly, true);
assert.deepEqual(Array.from(quiz.rounds, round=>round.questions.length), [10,10,10]);
assert.deepEqual(Array.from(quiz.rounds, round=>round.type), ['choice','free-text','choice']);
const questions = quiz.rounds.flatMap(round=>Array.from(round.questions));
assert.equal(new Set(questions.map(q=>q.id)).size,30);
assert.equal(new Set(questions.map(q=>q.media.src)).size,30);
assert.deepEqual([...new Set(quiz.rounds[2].questions.map(q=>q.type))].sort(),['choice','closest','free-text']);
assert.deepEqual([...new Set(quiz.rounds[2].questions.map(q=>q.media.type))].sort(),['audio','image','video']);

for (const q of questions) {
  const {src,type,endSeconds} = q.media;
  const record = knownAssets.get(src);
  assert.ok(record || creditedFiles.has(src), 'missing rights record: '+src);
  const bytes = read(src);
  if (record) {
    assert.equal(bytes.length,record.bytes);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),record.sha256);
  }
  if (type !== 'image') assert.ok(endSeconds>0,q.id);
  if (q.type === 'choice') {
    assert.equal(new Set(q.answers).size,4,q.id);
    assert.ok(q.answers[q.correct],q.id);
  }
  if (q.type === 'free-text') {
    assert.equal(q.answers,undefined,q.id);
    assert.ok(model.isFreeTextCorrect(q,q.correctAnswer),q.id);
  }
  if (q.type === 'closest') assert.equal(model.answerDistance(q,q.correctValue),0,q.id);
  const playerQuestion = model.toPlayerQuestion(q);
  for (const key of ['correct','correctAnswer','acceptableAnswers','correctValue','explanation','source']) {
    assert.equal(Object.hasOwn(playerQuestion,key),false,q.id+' leaked '+key);
  }
  assert.equal(Object.hasOwn(playerQuestion.media,'src'),false,q.id+' leaked media URL');
}
console.log('PASS: 30 distinct media prompts, source inventory, answer keys and player payloads.');
