'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const context = vm.createContext({ cursedHoardSuits: true, playerCount: 4 });
for (const file of ['deck.js', 'discard.js', 'hand.js', 'advisor.js', 'advisor-v2-catalog.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}
const result = vm.runInContext(`(function () {
  deck.enableCursedHoardSuits();
  const replacements = {};
  for (const card of Object.values(cursedHoard)) {
    if (card.replaces) replacements[card.replaces] = card.id;
  }
  const candidates = new Map();
  let tested = 0;
  for (const entry of advisorV2Catalog) {
    const seedCandidates = [];
    const parts = entry[1].split('+');
    const ids = parts[0].split(',').map(id => replacements[id] || id);
    const actions = parts[1] ? parts[1].split(',').map(action => {
      const values = action.split(':');
      values[0] = replacements[values[0]] || values[0];
      values[1] = replacements[values[1]] || values[1];
      return values;
    }) : [];
    for (const added of Object.keys(deck.cards)) {
      if (ids.includes(added)) continue;
      const cards = ids.concat(added);
      const candidate = advisorHand(cards, []);
      if (!advisorValidHand(candidate)) continue;
      for (const action of actions) {
        candidate.getCardById(action[0]).actionData = action.slice(1);
      }
      const score = candidate.score(new Discard());
      tested++;
      if (score < 200) continue;
      const recovery = cards.length > candidate._limitWithoutNecromancer()
        ? cards.find(id => id !== CH_NECROMANCER &&
          candidate.getCardById(CH_NECROMANCER).relatedSuits.includes(deck.cards[id].suit))
        : null;
      const code = candidate.toString();
      const key = cards.slice().sort().join(',') + '+' + code.split('+')[1];
      seedCandidates.push({ key: key, added: added, entry: [score, code, recovery || null] });
    }
    seedCandidates.sort((a, b) => b.entry[0] - a.entry[0] ||
      a.entry[1].localeCompare(b.entry[1]));
    for (const isExpansion of [true, false]) {
      for (const candidate of seedCandidates.filter(value => value.added.startsWith('CH') === isExpansion).slice(0, 4)) {
        candidates.set(candidate.key, candidate.entry);
      }
    }
  }
  for (const entry of advisorV2Catalog) {
    const parts = entry[1].split('+');
    const ids = parts[0].split(',').map(id => replacements[id] || id);
    if (ids.length !== 7) continue;
    const actions = parts[1] ? parts[1].split(',').map(action => {
      const values = action.split(':');
      values[0] = replacements[values[0]] || values[0];
      values[1] = replacements[values[1]] || values[1];
      return values;
    }) : [];
    for (const extra of ['CH06', 'CH09']) {
      if (ids.includes(extra)) continue;
      const choices = [];
      for (const added of Object.keys(deck.cards)) {
        if (ids.includes(added) || added === extra) continue;
        const cards = ids.concat(extra, added);
        const candidate = advisorHand(cards, []);
        if (!advisorValidHand(candidate)) continue;
        for (const action of actions) {
          candidate.getCardById(action[0]).actionData = action.slice(1);
        }
        const score = candidate.score(new Discard());
        tested++;
        if (score < 200) continue;
        const code = candidate.toString();
        const key = cards.slice().sort().join(',') + '+' + code.split('+')[1];
        choices.push({ key: key, entry: [score, code, null] });
      }
      choices.sort((a, b) => b.entry[0] - a.entry[0] ||
        a.entry[1].localeCompare(b.entry[1]));
      for (const candidate of choices.slice(0, 3)) {
        candidates.set(candidate.key, candidate.entry);
      }
    }
  }
  return { entries: Array.from(candidates.values()), tested: tested };
})()`, context);
result.entries.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1]));
context.expansionEntries = result.entries;
const expansionItemResult = vm.runInContext(`(function () {
  deck.enableCursedHoardItems();
  const candidates = new Map();
  for (const entry of expansionEntries.filter(entry => entry[1].split('+')[0].split(',').length === 8).slice(0, 2000)) {
    const parts = entry[1].split('+');
    const ids = parts[0].split(',');
    const actions = parts[1] ? parts[1].split(',').map(action => action.split(':')) : [];
    const choices = [];
    for (const added of Object.keys(deck.cards)) {
      if (ids.includes(added)) continue;
      const cards = ids.concat(added);
      const candidate = advisorHand(cards, ['CH46']);
      if (!advisorValidHand(candidate)) continue;
      for (const action of actions) {
        candidate.getCardById(action[0]).actionData = action.slice(1);
      }
      const score = candidate.score(new Discard());
      if (score < 200) continue;
      const code = cards.join(',') + '+' + candidate.toString().split('+')[1];
      const key = cards.slice().sort().join(',') + '+' + code.split('+')[1];
      choices.push({ key: key, entry: [score, code, null] });
    }
    choices.sort((a, b) => b.entry[0] - a.entry[0] ||
      a.entry[1].localeCompare(b.entry[1]));
    for (const candidate of choices.slice(0, 2)) {
      candidates.set(candidate.key, candidate.entry);
    }
  }
  return Array.from(candidates.values());
})()`, context);
const itemResult = vm.runInContext(`(function () {
  cursedHoardSuits = false;
  deck.disableCursedHoardSuits();
  deck.enableCursedHoardItems();
  const candidates = new Map();
  for (const entry of advisorV2Catalog) {
    const parts = entry[1].split('+');
    const ids = parts[0].split(',');
    if (ids.length !== 7) continue;
    const actions = parts[1] ? parts[1].split(',').map(action => action.split(':')) : [];
    const seedCandidates = [];
    for (const added of Object.keys(deck.cards)) {
      if (ids.includes(added)) continue;
      const cards = ids.concat(added);
      const candidate = advisorHand(cards, ['CH46']);
      if (!advisorValidHand(candidate)) continue;
      for (const action of actions) {
        candidate.getCardById(action[0]).actionData = action.slice(1);
      }
      const score = candidate.score(new Discard());
      if (score < 200) continue;
      const code = cards.join(',') + '+' + candidate.toString().split('+')[1];
      const key = cards.slice().sort().join(',') + '+' + code.split('+')[1];
      seedCandidates.push({ key: key, entry: [score, code, null] });
    }
    seedCandidates.sort((a, b) => b.entry[0] - a.entry[0] ||
      a.entry[1].localeCompare(b.entry[1]));
    for (const candidate of seedCandidates.slice(0, 8)) {
      candidates.set(candidate.key, candidate.entry);
    }
  }
  return Array.from(candidates.values());
})()`, context);
itemResult.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1]));
fs.writeFileSync(path.join(__dirname, 'advisor-expansion-catalog.js'),
  '// Generated by js/generate-advisor-expansion-catalog.js; partial expansion candidates.\n' +
  'var advisorExpansionCatalog = ' + JSON.stringify(result.entries) + ';\n' +
  'var advisorExpansionExtraItemCatalog = ' + JSON.stringify(expansionItemResult) + ';\n' +
  'var advisorExtraItemCatalog = ' + JSON.stringify(itemResult) + ';\n');
console.log(`Tested ${result.tested} expansion candidates; retained ${result.entries.length}. ` +
  `Retained ${itemResult.length} base and ${expansionItemResult.length} expansion extra-item candidates.`);
