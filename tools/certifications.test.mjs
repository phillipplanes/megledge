import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';

// Exercise the actual inline question bank and transaction gate, without loading Three.js.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('      const CertificationKnowledge =');
const end = html.indexOf('      /* CERTIFICATION_KNOWLEDGE_END */', start);
assert.ok(start > 0 && end > start);
const context = createContext({});
const knowledge = new Script(html.slice(start, end) + '\nCertificationKnowledge;').runInContext(context);
const certs = ['nitrox', 'deep', 'drysuit', 'rebreather'];
const freshCareer = () => ({ wallet: 1000, spent: 12, certs: [] });
const answersFor = id => Array.from(knowledge.questions(id), q => q.answer);

for (const id of certs) {
  test(`${id}: four complete, well-formed questions`, () => {
    const questions = knowledge.questions(id);
    assert.equal(questions.length, 4);
    for (const question of questions) {
      assert.equal(question.options.length, 3);
      assert.ok(question.prompt && question.explanation);
      assert.ok(Number.isInteger(question.answer));
      assert.ok(question.answer >= 0 && question.answer < question.options.length);
      assert.equal(new Set(question.options).size, question.options.length);
    }
  });
  test(`${id}: exactly one of all 81 possible answer sets passes`, () => {
    let passes = 0;
    for (let combination = 0; combination < 81; combination++) {
      let n = combination;
      const answers = Array.from({ length: 4 }, () => { const a = n % 3; n = Math.floor(n / 3); return a; });
      const career = freshCareer();
      const before = structuredClone(career);
      const result = knowledge.complete(career, id, answers, 270, 100);
      if (result.passed) {
        passes++;
        assert.equal(result.status, 'awarded');
        assert.equal(career.wallet, 730);
        assert.equal(career.spent, 282);
        assert.deepEqual(career.certs, [id]);
      } else {
        assert.equal(result.status, 'retry');
        assert.deepEqual(career, before);
      }
    }
    assert.equal(passes, 1);
  });
  test(`${id}: unanswered or invalid choices cannot pass or charge`, () => {
    for (const answers of [null, [], [null, null, null, null], new Array(4), [0, 1, 2], [0, 1, 2, 3], ['0', 1, 2, 0], [NaN, 1, 2, 0], [0, 1, 2, 0, 1]]) {
      const career = freshCareer();
      const before = structuredClone(career);
      const result = knowledge.complete(career, id, answers, 270, 100);
      assert.equal(result.complete, false);
      assert.equal(result.status, 'retry');
      assert.deepEqual(career, before);
    }
  });
  test(`${id}: insufficient funds preserve the reserve and do not unlock`, () => {
    const career = { wallet: 369, spent: 0, certs: [] };
    const result = knowledge.complete(career, id, answersFor(id), 270, 100);
    assert.equal(result.passed, true);
    assert.equal(result.status, 'funds');
    assert.deepEqual(career, { wallet: 369, spent: 0, certs: [] });
    career.wallet = 370;
    assert.equal(knowledge.complete(career, id, answersFor(id), 270, 100).status, 'awarded');
    assert.equal(career.wallet, 100);
  });
  test(`${id}: retries after failure can earn the unlock once`, () => {
    const career = freshCareer();
    const correct = answersFor(id);
    const incorrect = [...correct]; incorrect[0] = (incorrect[0] + 1) % 3;
    assert.equal(knowledge.complete(career, id, incorrect, 270, 100).status, 'retry');
    assert.equal(knowledge.complete(career, id, correct, 270, 100).status, 'awarded');
    const after = structuredClone(career);
    assert.equal(knowledge.complete(career, id, correct, 270, 100).status, 'owned');
    assert.deepEqual(career, after);
  });
  test(`${id}: existing saved certifications remain free to review`, () => {
    const career = { wallet: 0, spent: 270, certs: [id] };
    const before = structuredClone(career);
    assert.equal(knowledge.complete(career, id, answersFor(id), 270, 100).status, 'owned');
    assert.equal(knowledge.complete(career, id, [null, null, null, null], 270, 100).status, 'retry');
    assert.deepEqual(career, before);
  });
}
test('unknown certification IDs cannot enter the transaction gate', () => {
  for (const id of ['unknown', '__proto__', 'constructor']) {
    const career = freshCareer();
    const before = structuredClone(career);
    assert.throws(() => knowledge.complete(career, id, [0, 0, 0, 0], 270, 100));
    assert.deepEqual(career, before);
  }
});
