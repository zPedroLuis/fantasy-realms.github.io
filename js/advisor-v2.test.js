'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { advisorV2Rank, advisorV2Recommend, advisorV2RecommendDraw } = require('./advisor-v2.js');

const low = [260, 'a,b,c,d,e,f,x+', null];
const high = [300, 'a,b,c,d,e,f,y+', null];

test('prefers the stronger related hand until its missing card is known with an opponent', () => {
  const input = { hand: ['a', 'b', 'c', 'd'], table: [], opponents: [] };
  let groups = advisorV2Rank([low, high], input);
  assert.equal(groups[0].primary.score, 300);
  assert.equal(groups[0].alternative.score, 260);
  groups = advisorV2Rank([low, high], { ...input, opponents: ['y'] });
  assert.equal(groups[0].primary.score, 260);
  assert.equal(groups[0].alternative.score, 300);
  assert.deepEqual(groups[0].alternative.opponents, ['y']);
});

test('classifies card locations without double counting and favors table availability', () => {
  const groups = advisorV2Rank([low, high], {
    hand: ['a', 'b', 'c', 'd'],
    table: ['x'],
    opponents: ['y']
  });
  assert.equal(groups[0].primary.score, 260);
  assert.deepEqual(groups[0].primary.held, ['a', 'b', 'c', 'd']);
  assert.deepEqual(groups[0].primary.table, ['x']);
  assert.deepEqual(groups[0].primary.unknown, ['e', 'f']);
  assert.deepEqual(groups[0].primary.opponents, []);
});

test('displays each objective card as held or missing, including a pending draw', () => {
  function element() {
    return {
      children: [], value: '',
      append(child) { this.children.push(child); return this; },
      text(value) { this.value = value; return this; },
      addClass() { return this; },
      ready() {}
    };
  }
  const context = vm.createContext({
    document: {},
    Handlebars: { registerHelper() {} },
    $: element,
    jQuery: { i18n: { prop: key => key } },
    Audio: function () {},
    NONE: 'none'
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'), context);
  context.hand = { faceDownCursedItems: () => [{ id: 'item' }] };
  context.renderAdvisorActions = () => {};
  context.advisorV2Recommend = () => null;
  context.advisorDrawing = true;
  context.advisorDrawnCard = 'drawn';
  const output = element();
  const objective = {
    score: 300, code: 'held,table,opponent,drawn,unknown+',
    cards: ['held', 'table', 'opponent', 'drawn', 'unknown'],
    held: ['held'], table: ['table'], opponents: ['opponent'], unknown: ['drawn', 'unknown']
  };
  context.renderAdvisorV2Objective(output, objective, 'heading', [], { table: [], playableHand: true });
  const section = output.children[0];
  const cards = section.children[1];
  assert.equal(cards.children[1].children[0].value, 'advisor.v2-in-hand (1/5): ');
  assert.equal(cards.children[1].children[1].value, 'held.name');
  const missing = cards.children[2];
  assert.equal(missing.children[0].value, 'advisor.v2-missing (4):');
  assert.deepEqual(missing.children.slice(1).map(row => row.children.map(child => child.value)), [
    ['advisor.v2-drawn-pending: ', 'drawn.name'],
    ['advisor.v2-on-table: ', 'table.name'],
    ['advisor.v2-with-opponents: ', 'opponent.name'],
    ['advisor.v2-unknown: ', 'unknown.name']
  ]);
  assert.equal(section.children[2].children[1].value, 'item.name');

  const complete = element();
  context.renderAdvisorV2Objective(complete, {
    ...objective, cards: ['held'], held: ['held'], table: [], opponents: [], unknown: []
  }, 'heading', [], { table: [], playableHand: true });
  assert.equal(complete.children[0].children[1].children[2].children[1].value, ' advisor.empty');
});

test('favors closer objectives as the end of the game approaches', () => {
  const close = [250, 'a,b,c,d,e,f,g+', null];
  const distant = [380, 'a,b,c,e,f,g,h+', null];
  const input = { hand: ['a', 'b', 'c', 'd'], opponents: [] };
  assert.equal(advisorV2Rank([close, distant], {
    ...input, table: ['1', '2', '3', '4', '5', '6']
  })[0].primary.score, 380);
  assert.equal(advisorV2Rank([close, distant], {
    ...input, table: ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  })[0].primary.score, 250);
});

test('accounts for the extra recovery condition on eight-card hands', () => {
  const seven = [260, 'a,b,c,d,e,f,g+', null];
  const eight = [265, 'a,b,c,d,e,f,g,h+', 'h'];
  const groups = advisorV2Rank([seven, eight], {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], table: ['h'], opponents: []
  });
  assert.equal(groups[0].primary.score, 260);
  assert.equal(groups[0].alternative.recovery, 'h');
});

test('does not repeat an alternative across related groups', () => {
  const catalog = [
    [300, 'a,b,c,d,e,f,g+', null],
    [290, 'a,b,c,d,e,f,h+', null],
    [280, 'a,b,c,d,e,h,i+', null]
  ];
  const groups = advisorV2Rank(catalog, { hand: [], table: [], opponents: [] });
  assert.equal(groups.length, 2);
  assert.equal(groups[0].alternative.score, 290);
  assert.equal(groups[1].alternative, null);
});

test('does not present a higher ranked hand as an alternative to a weaker path', () => {
  const catalog = [
    [300, 'a,b,c,d,e,f,g+', null],
    [290, 'a,b,c,d,e,f,h+', null],
    [280, 'a,b,c,d,e,h,i+', null]
  ];
  const groups = advisorV2Rank(catalog, { hand: [], table: [], opponents: [] });
  assert.ok(groups.every(group => !group.alternative || group.primary.rank >= group.alternative.rank));
});

test('suggests a table card and keeps cards used by other visible objectives', () => {
  const target = { cards: ['a', 'b', 'c', 'd', 'e', 'x', 'y'] };
  const other = { cards: ['a', 'b', 'c', 'f', 'y'] };
  const third = { cards: ['f', 'y'] };
  const input = {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    table: ['x', 'y'],
    playableHand: true,
    canExchange: () => true,
    scoreExchange: () => 0
  };
  assert.deepEqual(advisorV2Recommend(target, [target, other, third], input),
    { incoming: 'y', outgoing: 'g', score: 0 });
});

test('breaks equally useful exchange ties by the immediate resulting score', () => {
  const target = { cards: ['a', 'b', 'c', 'd', 'e', 'x', 'y'] };
  const input = {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], table: ['x'],
    playableHand: true, canExchange: () => true,
    scoreExchange: (incoming, outgoing) => outgoing === 'g' ? 200 : 100
  };
  assert.deepEqual(advisorV2Recommend(target, [target], input),
    { incoming: 'x', outgoing: 'g', score: 200 });
});

test('does not suggest a trade that loses a card from the selected objective', () => {
  const target = { cards: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'x'] };
  assert.equal(advisorV2Recommend(target, [target], {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], table: ['x'], playableHand: true
  }), null);
});

test('does not suggest a trade without a target card on the table or after the game ends', () => {
  const target = { cards: ['a', 'b', 'c', 'd', 'e', 'f', 'x'] };
  const hand = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  assert.equal(advisorV2Recommend(target, [target], { hand, table: ['z'], playableHand: true }), null);
  assert.equal(advisorV2Recommend(target, [target], {
    hand, table: ['x', '1', '2', '3', '4', '5', '6', '7', '8', '9']
  }), null);
  assert.equal(advisorV2Recommend(target, [target], {
    hand: [...hand, 'h'], table: ['x']
  }), null);
});

test('recommends discarding a bad draw and retaining a useful one', () => {
  const objective = { cards: ['a', 'b', 'c', 'd', 'e', 'f', 'x'] };
  const input = {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], table: ['z'], playableHand: true,
    canExchange: () => true, scoreExchange: () => 100
  };
  assert.equal(advisorV2RecommendDraw('bad', [objective], input).outgoing, 'bad');
  assert.equal(advisorV2RecommendDraw('x', [objective], input).outgoing, 'g');
});

test('skips invalid exchanges and makes no draw recommendation after the game', () => {
  const objective = { cards: ['a', 'b', 'c', 'd', 'e', 'f', 'x'] };
  const input = {
    hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], table: ['x'], playableHand: true,
    canExchange: () => false, scoreExchange: () => 100
  };
  assert.equal(advisorV2Recommend(objective, [objective], input), null);
  assert.equal(advisorV2RecommendDraw('y', [objective], input), null);
  assert.equal(advisorV2RecommendDraw('y', [objective], {
    ...input, table: Array(10).fill('x')
  }), null);
});

test('evaluates catalog entries as valid complete hands with their saved actions', () => {
  const context = vm.createContext({ cursedHoardSuits: false });
  for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js', 'advisor-v2-catalog.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  const issues = vm.runInContext(`advisorV2Catalog.flatMap(function (entry) {
    const candidate = new Hand();
    candidate.loadFromString(entry[1]);
    const ids = entry[1].split('+')[0].split(',');
    const recovery = entry[2];
    if (entry[0] < 250 || candidate.size() !== ids.length || !advisorValidHand(candidate) ||
        (ids.length === 8) !== Boolean(recovery) ||
        candidate.score(new Discard()) !== entry[0] ||
        (recovery && (!ids.includes(recovery) || !candidate.containsId(NECROMANCER, true) ||
          !base[NECROMANCER].relatedSuits.includes(base[recovery].suit)))) {
      return [entry[1]];
    }
    return [];
  })`, context);
  assert.equal(issues.length, 0, JSON.stringify(issues));
});

test('expansion candidates contain active cards and reproduce their recorded scores', () => {
  const context = vm.createContext({ cursedHoardSuits: true, playerCount: 4 });
  for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js', 'advisor-expansion-catalog.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  const issues = vm.runInContext(`(function () {
    deck.enableCursedHoardSuits();
    return advisorExpansionCatalog.flatMap(function (entry) {
      const parts = entry[1].split('+');
      const ids = parts[0].split(',');
      if (ids.some(id => !deck.cards[id])) return [entry[1]];
      const candidate = advisorHand(ids, []);
      if (parts[1]) for (const action of parts[1].split(',')) {
        const values = action.split(':');
        candidate.getCardById(values[0]).actionData = values.slice(1);
      }
      if (!advisorValidHand(candidate) || candidate.score(new Discard()) !== entry[0] ||
          (entry[2] && (!ids.includes(entry[2]) || !ids.includes(CH_NECROMANCER)))) {
        return [entry[1]];
      }
      return [];
    });
  })()`, context);
  assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 5)));
});

test('extra-item catalogs represent valid hands with the portal item', () => {
  const context = vm.createContext({ cursedHoardSuits: false, playerCount: 4 });
  for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js', 'advisor-expansion-catalog.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  const issues = vm.runInContext(`(function () {
    deck.enableCursedHoardItems();
    const invalid = [];
    for (const expanded of [false, true]) {
      cursedHoardSuits = expanded;
      if (expanded) deck.enableCursedHoardSuits();
      const entries = expanded ? advisorExpansionExtraItemCatalog : advisorExtraItemCatalog;
      for (const entry of entries) {
        const parts = entry[1].split('+');
        const ids = parts[0].split(',');
        if (ids.length !== (expanded ? 9 : 8) || ids.some(id => !deck.cards[id])) {
          invalid.push(entry[1]); continue;
        }
        const candidate = advisorHand(ids, ['CH46']);
        if (parts[1]) for (const action of parts[1].split(',')) {
          const values = action.split(':');
          candidate.getCardById(values[0]).actionData = values.slice(1);
        }
        if (!advisorValidHand(candidate) || candidate.score(new Discard()) !== entry[0]) {
          invalid.push(entry[1]);
        }
      }
    }
    return invalid;
  })()`, context);
  assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 5)));
});

test('playing limit excludes end-of-game extra cards but includes the portal', () => {
  const context = vm.createContext({
    document: {},
    Handlebars: { registerHelper() {} },
    $: () => ({ ready() {} }),
    Audio: function () {}
  });
  for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js',
    'advisor-v2-catalog.js', 'advisor-expansion-catalog.js', 'advisor-v2.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  const limits = vm.runInContext(`(function () {
    cursedHoardSuits = true;
    deck.enableCursedHoardSuits();
    deck.enableCursedHoardItems();
    hand = advisorHand(['CH09', 'CH06'], []);
    const regular = advisorV2PlayingLimit();
    hand = advisorHand(['CH09', 'CH06'], ['CH46']);
    return [regular, advisorV2PlayingLimit()];
  })()`, context);
  assert.deepEqual(Array.from(limits), [8, 9]);
});

test('expansion objective scores react to the discard and stay separate from the base catalog', () => {
  const context = vm.createContext({
    document: {},
    Handlebars: { registerHelper() {} },
    $: () => ({ ready() {} }),
    Audio: function () {}
  });
  for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js',
    'advisor-v2-catalog.js', 'advisor-expansion-catalog.js', 'advisor-v2.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  const result = vm.runInContext(`(function () {
    const baseOnly = advisorV2ActiveCatalog() === advisorV2Catalog;
    cursedHoardSuits = true;
    deck.enableCursedHoardSuits();
    const candidates = advisorExpansionCatalog.filter(entry =>
      entry[1].split('+')[0].split(',').includes('CH12'));
    for (const entry of candidates) {
      advisorExpansionCatalog = [entry];
      const ids = entry[1].split('+')[0].split(',');
      advisorTable = [];
      const before = advisorV2ActiveCatalog();
      advisorTable = Object.keys(deck.cards).filter(id =>
        !ids.includes(id) && deck.cards[id].suit === 'army').slice(0, 5);
      const after = advisorV2ActiveCatalog();
      if (before.length && after.length && after[0][0] > before[0][0]) {
        return { baseOnly: baseOnly, before: before[0][0], after: after[0][0] };
      }
    }
    return { baseOnly: baseOnly };
  })()`, context);
  assert.equal(result.baseOnly, true);
  assert.ok(result.after > result.before);
});
