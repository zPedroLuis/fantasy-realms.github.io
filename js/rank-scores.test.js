'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const vm = require('node:vm');
const { createSearch, loadEngine, step } = require('../rank-scores.js');

function run(state, engine) {
  while (step(state, engine)) {}
  return JSON.parse(JSON.stringify(state));
}

test('enumerates distinct scores and Necromancer hands, including after resuming', () => {
  const engine = loadEngine();
  engine.cards = ['FR01', 'FR02', 'FR21', 'FR28', 'FR55'];
  const state = createSearch(engine, 2, 'test');
  for (let i = 0; i < 4; i++) {
    assert.equal(step(state, engine), true);
  }
  const resumed = JSON.parse(JSON.stringify(state));
  const result = run(resumed, engine);
  const uninterrupted = run(createSearch(engine, 2, 'test'), engine);
  assert.deepEqual(result, uninterrupted);
  assert.equal(result.phase, 'complete');
  assert.equal(result.hands, 15);

  const expected = new Set();
  function score(ids) {
    engine.score(ids, value => expected.add(value));
  }
  for (let i = 0; i < engine.cards.length; i++) {
    for (let j = i + 1; j < engine.cards.length; j++) {
      score([engine.cards[i], engine.cards[j]]);
    }
  }
  const others = engine.cards.filter(id => id !== engine.necromancer);
  for (let i = 0; i < others.length; i++) {
    for (let j = i + 1; j < others.length; j++) {
      const pair = [others[i], others[j]];
      const recovery = pair.find(id => engine.eligible.includes(id));
      if (recovery) {
        score(['FR28', ...pair.filter(id => id !== recovery), recovery]);
      }
    }
  }
  assert.deepEqual(result.top.map(entry => entry.score),
    Array.from(expected).sort((a, b) => b - a).slice(0, 10));
  assert.equal(new Set(result.top.map(entry => entry.score)).size, result.top.length);
  for (const entry of result.top.filter(entry => entry.recovery)) {
    assert.ok(engine.eligible.includes(entry.recovery));
    assert.ok(entry.code.split('+')[0].endsWith(entry.recovery));
  }
});

test('includes action variations and reproduces an eight-card Necromancer hand', () => {
  const engine = loadEngine();
  const ids = ['FR03', 'FR17', 'FR28', 'FR43', 'FR46', 'FR47', 'FR49', 'FR38'];
  const results = new Map();
  engine.score(ids, (score, hand) => {
    if (!results.has(score)) {
      results.set(score, hand.toString());
    }
  });
  assert.ok(results.size > 1);
  assert.equal(results.has(397), true);
  assert.match(results.get(397), /FR49:FR03:leader/);
  const context = vm.createContext({ cursedHoardSuits: false });
  for (const file of ['deck.js', 'discard.js', 'hand.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
  }
  context.code = results.get(397);
  assert.equal(vm.runInContext('hand.loadFromString(code); hand.size()', context), 8);
  assert.equal(vm.runInContext('hand.score()', context), 397);
});

test('includes both Phoenix cards in the same deck', () => {
  const engine = loadEngine();
  assert.equal(engine.cards.length, 56);
  assert.ok(engine.cards.includes('FR55'));
  assert.ok(engine.cards.includes('FR55P'));
  const state = createSearch({ ...engine, cards: ['FR55', 'FR55P'] }, 2, 'test');
  const result = run(state, { ...engine, cards: ['FR55', 'FR55P'] });
  assert.equal(result.hands, 1);
  assert.match(result.top[0].code, /^FR55,FR55P\+/);
});

test('CLI checkpoints can be resumed and reject changed engine signatures', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fantasy-ranking-'));
  const checkpoint = path.join(dir, 'checkpoint.json');
  const script = path.join(__dirname, '..', 'rank-scores.js');
  try {
    for (const count of [7, 2]) {
      const result = spawnSync(process.execPath, [script, '--checkpoint', checkpoint,
        '--max-hands', String(count)], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
    }
    const state = JSON.parse(fs.readFileSync(checkpoint, 'utf8'));
    assert.equal(state.visited, 9);
    state.signature = 'outdated';
    fs.writeFileSync(checkpoint, JSON.stringify(state));
    const result = spawnSync(process.execPath, [script, '--checkpoint', checkpoint,
      '--max-hands', '1'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Checkpoint incompatível/);
    assert.equal(JSON.parse(fs.readFileSync(checkpoint, 'utf8')).signature, 'outdated');
  } finally {
    if (fs.existsSync(checkpoint)) {
      fs.unlinkSync(checkpoint);
    }
    fs.rmdirSync(dir);
  }
});
