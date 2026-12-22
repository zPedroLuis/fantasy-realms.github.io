#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourceFiles = ['js/deck.js', 'js/discard.js', 'js/hand.js', 'js/advisor.js'];

function loadEngine() {
  const context = vm.createContext({ cursedHoardSuits: false });
  for (const file of sourceFiles) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  }
  return vm.runInContext(`({
    cards: Object.keys(base),
    necromancer: NECROMANCER,
    eligible: Object.keys(base).filter(id => id !== NECROMANCER &&
      base[NECROMANCER].relatedSuits.includes(base[id].suit)),
    score: (ids, visit) => advisorBestScore(ids, [], [], visit)
  })`, context);
}

function fingerprint() {
  const hash = crypto.createHash('sha256');
  for (const file of [__filename, ...sourceFiles.map(file => path.join(__dirname, file))]) {
    hash.update(fs.readFileSync(file));
  }
  return hash.digest('hex');
}

function firstCombination(n, k) {
  return n < k ? null : Array.from({ length: k }, (_, i) => i);
}

function nextCombination(indices, n) {
  const next = indices.slice();
  for (let i = next.length - 1; i >= 0; i--) {
    if (next[i] < n - next.length + i) {
      next[i]++;
      for (let j = i + 1; j < next.length; j++) {
        next[j] = next[j - 1] + 1;
      }
      return next;
    }
  }
  return null;
}

function createSearch(engine, handSize, signature) {
  return {
    version: 1,
    signature: signature,
    cards: Array.from(engine.cards),
    handSize: handSize,
    phase: 'hand',
    next: firstCombination(engine.cards.length, handSize),
    visited: 0,
    hands: 0,
    variations: 0,
    top: []
  };
}

function recordScore(state, score, candidate, recovery) {
  if (!Number.isFinite(score)) {
    throw new Error('O motor retornou uma pontuação inválida.');
  }
  if (state.top.some(entry => entry.score === score) ||
      (state.top.length === 10 && score <= state.top[state.top.length - 1].score)) {
    return;
  }
  state.top.push({
    score: score,
    cards: candidate.cards().map(card => card.card.name),
    code: candidate.toString(),
    recovery: recovery
  });
  state.top.sort((a, b) => b.score - a.score);
  state.top = state.top.slice(0, 10);
}

function step(state, engine) {
  const otherCards = state.cards.filter(id => id !== engine.necromancer);
  while (state.next === null && state.phase !== 'complete') {
    if (state.phase === 'hand' && state.cards.includes(engine.necromancer)) {
      state.phase = 'necromancer';
      state.next = firstCombination(otherCards.length, state.handSize);
    } else {
      state.phase = 'complete';
    }
  }
  if (state.phase === 'complete') {
    return false;
  }

  const pool = state.phase === 'hand' ? state.cards : otherCards;
  let ids = state.next.map(index => pool[index]);
  let recovery = null;
  if (state.phase === 'necromancer') {
    recovery = ids.find(id => engine.eligible.includes(id)) || null;
    if (recovery !== null) {
      ids = [engine.necromancer, ...ids.filter(id => id !== recovery), recovery];
    }
  }
  if (state.phase === 'hand' || recovery !== null) {
    engine.score(ids, (score, candidate) => {
      state.variations++;
      recordScore(state, score, candidate, recovery);
    });
    state.hands++;
  }
  state.visited++;
  state.next = nextCombination(state.next, pool.length);
  return true;
}

function saveCheckpoint(file, state) {
  const temporary = file + '.tmp-' + process.pid;
  fs.writeFileSync(temporary, JSON.stringify(state, null, 2) + '\n', { flag: 'wx' });
  try {
    fs.renameSync(temporary, file);
  } catch (error) {
    fs.unlinkSync(temporary);
    throw error;
  }
}

function parseArgs(args) {
  let checkpoint;
  let maxHands = Infinity;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--checkpoint' && args[i + 1]) {
      checkpoint = path.resolve(args[++i]);
    } else if (args[i] === '--max-hands' && args[i + 1]) {
      maxHands = Number(args[++i]);
      if (!Number.isSafeInteger(maxHands) || maxHands < 1) {
        throw new Error('--max-hands deve ser um inteiro positivo.');
      }
    } else {
      throw new Error('Argumento inválido: ' + args[i]);
    }
  }
  if (!checkpoint) {
    throw new Error('Informe --checkpoint seguido do caminho do arquivo de progresso.');
  }
  return { checkpoint, maxHands };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const engine = loadEngine();
  const signature = fingerprint();
  const state = fs.existsSync(options.checkpoint)
    ? JSON.parse(fs.readFileSync(options.checkpoint, 'utf8'))
    : createSearch(engine, 7, signature);
  if (state.version !== 1 || state.signature !== signature || state.handSize !== 7 ||
      JSON.stringify(state.cards) !== JSON.stringify(Array.from(engine.cards))) {
    throw new Error('Checkpoint incompatível com esta versão da busca ou do motor.');
  }
  let stopping = false;
  process.on('SIGINT', () => { stopping = true; });
  let processed = 0;
  let lastSave = Date.now();
  while (!stopping && processed < options.maxHands) {
    const batchStart = Date.now();
    do {
      if (!step(state, engine)) {
        break;
      }
      processed++;
    } while (!stopping && processed < options.maxHands && Date.now() - batchStart < 250);
    if (Date.now() - lastSave >= 5000) {
      saveCheckpoint(options.checkpoint, state);
      console.log(`${state.phase}: ${state.hands} mãos, ${state.variations} variações avaliadas`);
      lastSave = Date.now();
    }
    if (state.phase === 'complete') {
      break;
    }
    await new Promise(resolve => setImmediate(resolve));
  }
  saveCheckpoint(options.checkpoint, state);
  console.log(JSON.stringify({
    status: state.phase === 'complete' ? 'concluído' : 'parcial',
    hands: state.hands,
    variations: state.variations,
    top: state.top
  }, null, 2));
}

if (require.main === module) {
  main().catch(error => {
    console.error('Busca interrompida:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { createSearch, firstCombination, loadEngine, nextCombination, recordScore, step };
